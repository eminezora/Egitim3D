import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { detailsSchema, passwordSchema } from '../src/lib/validation';
const essential = {
  grade: '5 yaş',
  subject: 'Matematik',
  difficulty: 'Şekilleri eşleştirme materyali gerekiyor.',
  quantity: 1,
};
test('Temel talep alanları yeterlidir; isteğe bağlı tarih verilirse geçerli olmalı; parola 8 karakterdir', () => {
  assert.equal(detailsSchema.safeParse(essential).success, true);
  assert.equal(detailsSchema.safeParse({ ...essential, needed_on: '' }).success, true);
  assert.equal(detailsSchema.safeParse({ ...essential, needed_on: 'yarın' }).success, false);
  assert.equal(detailsSchema.safeParse({ ...essential, difficulty: '' }).success, false);
  assert.equal(detailsSchema.safeParse({ ...essential, quantity: 0 }).success, false);
  assert.equal(passwordSchema.safeParse('abcdefgh').success, true);
  assert.equal(passwordSchema.safeParse('abcdefg').success, false);
});
test('PostgreSQL: temel alanlarla gönderim, eski adları sadeleştirme, çakışma ve bekleyen ad rezervasyonu', async () => {
  const db = new PGlite();
  const uid = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key,email text); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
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
    for (let n = 1; n <= 4; n++)
      await db.query('insert into auth.users values($1,$2)', [uid(n), `rep${n}@example.test`]);
    await db.query(
      "insert into profiles(id,username,email,full_name,role,school_id) values($1,'ayse.bingol','rep1@example.test','Ayşe Bingöl','representative',$3),($2,'ayse.bingol.fcc2961b41c3','rep2@example.test','Ayşe Bingöl','representative',$3)",
      [uid(1), uid(2), school],
    );
    const file = readdirSync('supabase/migrations').find((f) =>
      f.endsWith('_simplify_requests_and_usernames.sql'),
    )!;
    const sql = readFileSync('supabase/migrations/' + file, 'utf8');
    await db.exec(sql);
    await db.exec(sql);
    assert.equal(
      (await db.query<{ username: string }>('select username from profiles where id=$1', [uid(2)]))
        .rows[0].username,
      'ayse.bingol.2',
    );
    await db.query("select set_config('test.uid',$1,false)", [uid(1)]);
    await db.exec('set role authenticated');
    async function op(action: string, payload: Record<string, unknown>) {
      return (
        await db.query<{ result: { id: string } }>('select perform_action($1,$2::jsonb) result', [
          action,
          JSON.stringify(payload),
        ])
      ).rows[0].result;
    }
    const r = await op('request', { title: 'Temel şekil seti', details: essential });
    await op('status', { request_id: r.id, status: 'Gönderildi' });
    assert.equal(
      (await db.query<{ status: string }>('select status from requests where id=$1', [r.id]))
        .rows[0].status,
      'Gönderildi',
    );
    const incomplete = await op('request', {
      title: 'Eksik talep',
      details: { ...essential, difficulty: '' },
    });
    await assert.rejects(
      op('status', { request_id: incomplete.id, status: 'Gönderildi' }),
      /ihtiyaç açıklaması/,
    );
    await db.exec('reset role');
    for (let n = 3; n <= 4; n++) {
      const app = (
        await db.query<{ id: string }>(
          `insert into applications(school_id,school_name,province,district,level,website,email,full_name,approval_token) values($1,'Anaokulu','Manisa','Ahmetli','Okul öncesi','https://example.test',$2,'Ayşe Bingöl',$3) returning id`,
          [school, `rep${n}@example.test`, uid(n + 10)],
        )
      ).rows[0].id;
      await db.exec('set role service_role');
      await db.query('select remember_membership_user($1,$2,$3,$4)', [
        app,
        uid(n + 10),
        uid(n),
        'ayse.bingol',
      ]);
      const username = (
        await db.query<{ invite_username: string }>(
          'select invite_username from applications where id=$1',
          [app],
        )
      ).rows[0].invite_username;
      assert.equal(username, 'ayse.bingol.' + n);
      await db.exec('reset role');
    }
    assert.equal(
      (
        await db.query<{ ok: boolean }>(
          "select has_function_privilege('anon','remember_membership_user(uuid,uuid,uuid,text)','execute') ok",
        )
      ).rows[0].ok,
      false,
    );
  } finally {
    await db.close();
  }
});
