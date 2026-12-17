import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const admin = '00000000-0000-4000-8000-000000000001',
  rep = '00000000-0000-4000-8000-000000000002',
  newcomer = '00000000-0000-4000-8000-000000000003';
test('PostgreSQL: başvuru bildirimi, tek onay, kilitler, posta yeniden denemesi ve yetki sınırları', async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
    );
    for (const file of [
      '001_core.sql',
      '002_resource_assets.sql',
      '003_service_role_grants.sql',
      '004_membership_workflow.sql',
    ])
      await db.exec(
        readFileSync('supabase/migrations/' + file, 'utf8').replace(
          'create extension if not exists pgcrypto;',
          '',
        ),
      );
    await db.exec(readFileSync('supabase/seed.sql', 'utf8'));
    const school = (await db.query<{ id: string }>("select id from schools where code='971906'"))
      .rows[0].id;
    await db.query(
      "insert into auth.users values($1,'admin@example.test'),($2,'rep@example.test')",
      [admin, rep],
    );
    await db.query(
      "insert into profiles(id,username,email,full_name,role,school_id) values($1,'admin','admin@example.test','Admin','admin',null),($2,'rep','rep@example.test','Temsilci','representative',$3)",
      [admin, rep, school],
    );
    async function rpc<T = unknown>(name: string, args: unknown[]) {
      const q = args.map((_, i) => '$' + (i + 1)).join(',');
      return (await db.query<{ result: T }>(`select ${name}(${q}) result`, args)).rows[0].result;
    }
    const payload = {
      school_id: school,
      school_name: 'Ahmetli Anaokulu',
      province: 'Manisa',
      district: 'Ahmetli',
      level: 'Okul öncesi',
      code: '971906',
      website: 'https://ahmetlianaokulu.meb.k12.tr',
      email: 'new@example.test',
      full_name: 'Ayşe Bingöl',
    };
    await db.exec('set role authenticated');
    await assert.rejects(rpc('submit_membership_application', [JSON.stringify(payload)]));
    await db.exec('reset role;set role service_role');
    const aid = await rpc<string>('submit_membership_application', [JSON.stringify(payload)]);
    assert.equal((await db.query('select * from mail_jobs')).rows.length, 1);
    assert.equal(
      (await db.query('select * from notifications where user_id=$1', [admin])).rows.length,
      1,
    );
    assert.equal(
      (await db.query("select * from profiles where email='new@example.test'")).rows.length,
      0,
    );
    await assert.rejects(
      rpc('submit_membership_application', [
        JSON.stringify({ ...payload, email: 'NEW@example.test' }),
      ]),
    );
    await assert.rejects(rpc('claim_membership_approval', [aid, rep, school, payload.website]));
    await assert.rejects(rpc('claim_membership_approval', [aid, admin, school, null]));
    const first = await rpc<{ claimed: boolean; claim_token: string }>(
      'claim_membership_approval',
      [aid, admin, school, payload.website],
    );
    assert.equal(first.claimed, true);
    await assert.rejects(rpc('claim_membership_approval', [aid, admin, school, payload.website]));
    await assert.rejects(rpc('reject_membership_application', [aid, admin]));
    await db.query(
      "update applications set approval_started_at=now()-interval '6 minutes' where id=$1",
      [aid],
    );
    const claim = await rpc<{ claimed: boolean; claim_token: string }>(
      'claim_membership_approval',
      [aid, admin, school, payload.website],
    );
    assert.notEqual(claim.claim_token, first.claim_token);
    await db.exec('reset role');
    await db.query("insert into auth.users values($1,'new@example.test')", [newcomer]);
    await db.exec('set role service_role');
    await assert.rejects(
      rpc('remember_membership_user', [aid, first.claim_token, newcomer, 'ayse.bingol']),
    );
    await assert.rejects(
      rpc('remember_membership_user', [aid, claim.claim_token, admin, 'ayse.bingol']),
    );
    await rpc('remember_membership_user', [aid, claim.claim_token, newcomer, 'ayse.bingol']);
    await rpc('prepare_membership_account', [aid, claim.claim_token, admin]);
    const p = (
      await db.query<{ role: string; school_id: string; active: boolean }>(
        'select role,school_id,active from profiles where id=$1',
        [newcomer],
      )
    ).rows[0];
    assert.equal(p.role, 'representative');
    assert.equal(p.school_id, school);
    assert.equal(p.active, true);
    const repeat = await rpc<{ claimed: boolean }>('claim_membership_approval', [
      aid,
      admin,
      school,
      payload.website,
    ]);
    assert.equal(repeat.claimed, false);
    assert.equal(
      (await db.query('select * from invitations where application_id=$1', [aid])).rows.length,
      1,
    );
    assert.equal(
      (await db.query('select * from mail_jobs where application_id=$1', [aid])).rows.length,
      2,
    );
    await assert.rejects(rpc('reject_membership_application', [aid, admin]));
    type Job = { id: string; kind: string; lock_token: string };
    const jobs = (await db.query<Job>('select * from claim_mail_jobs(1,$1)', [aid])).rows;
    assert.equal(jobs[0].kind, 'member_activation');
    const job = jobs[0];
    const other = (await db.query<Job>('select * from claim_mail_jobs(5,$1)', [aid])).rows;
    assert.equal(other.length, 1);
    assert.equal(other[0].kind, 'admin_application');
    await rpc('finish_mail_job', [job.id, admin, true, null]);
    assert.equal(
      (await db.query<{ status: string }>('select status from mail_jobs where id=$1', [job.id]))
        .rows[0].status,
      'processing',
    );
    await rpc('finish_mail_job', [job.id, job.lock_token, false, 'SMTP bağlantısı kurulamadı']);
    assert.equal(
      (
        await db.query<{ invitation_state: string }>(
          'select invitation_state from applications where id=$1',
          [aid],
        )
      ).rows[0].invitation_state,
      'failed',
    );
    assert.equal((await db.query('select * from claim_mail_jobs(5,$1)', [aid])).rows.length, 0);
    await assert.rejects(rpc('retry_membership_mail', [aid, rep]));
    await rpc('retry_membership_mail', [aid, admin]);
    const retry = (await db.query<Job>('select * from claim_mail_jobs(1,$1)', [aid])).rows[0];
    await rpc('finish_mail_job', [retry.id, retry.lock_token, true, null]);
    assert.equal(
      (
        await db.query<{ invitation_state: string }>(
          'select invitation_state from applications where id=$1',
          [aid],
        )
      ).rows[0].invitation_state,
      'sent',
    );
    assert.equal((await db.query('select * from profiles where id=$1', [newcomer])).rows.length, 1);
    // An existing administrator must never be re-bound as an applicant's school representative.
    const collision = await rpc<string>('submit_membership_application', [
      JSON.stringify({ ...payload, email: 'admin@example.test' }),
    ]);
    await assert.rejects(
      rpc('claim_membership_approval', [collision, admin, school, payload.website]),
    );
    const rejected = await rpc<string>('submit_membership_application', [
      JSON.stringify({ ...payload, email: 'rejected@example.test' }),
    ]);
    await rpc('reject_membership_application', [rejected, admin]);
    await assert.rejects(
      rpc('claim_membership_approval', [rejected, admin, school, payload.website]),
    );
    // The old generic action cannot mark a pending application approved without an account.
    const pending = await rpc<string>('submit_membership_application', [
      JSON.stringify({ ...payload, email: 'legacy@example.test' }),
    ]);
    await db.exec('reset role');
    await db.query("select set_config('test.uid',$1,false)", [admin]);
    await db.exec('set role authenticated');
    await assert.rejects(
      rpc('perform_action', [
        'approve_application',
        JSON.stringify({ id: pending, status: 'approved' }),
      ]),
    );
    await db.query("select set_config('test.uid',$1,false)", [rep]);
    assert.equal((await db.query('select * from mail_jobs')).rows.length, 0);
    await assert.rejects(rpc('claim_mail_jobs', [5, null]));
    await db.exec('reset role;set role anon');
    await assert.rejects(db.query('select * from mail_jobs'));
  } finally {
    await db.close();
  }
});
