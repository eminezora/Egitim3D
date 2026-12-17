import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { requestStatusMail } from '../src/lib/mail';
test('Talep e-postası doğru olay, takip numarası ve özel panel bağlantısı taşır; başlık HTML olarak çalışmaz', () => {
  const r = { id: 'request-id', title: '<img src=x onerror=evil>', tracking: 'E3D-000001' };
  const received = requestStatusMail(
    'rep@example.test',
    r,
    'request_received',
    'https://egitim3d.example',
  );
  const review = requestStatusMail(
    'rep@example.test',
    r,
    'request_review',
    'https://egitim3d.example',
  );
  assert.equal(received.to, 'rep@example.test');
  assert.match(received.subject, /Talebiniz alındı/);
  assert.match(review.subject, /incelemeye alındı/);
  assert.match(received.text, /E3D-000001/);
  assert.match(received.text, /https:\/\/egitim3d.example\/panel\/talepler\/request-id/);
  assert.ok(received.html.includes('&lt;img'));
  assert.ok(!received.html.includes('<img'));
});
test('PostgreSQL: gönderim ve inceleme, tam birer panel bildirimi ve e-posta işi oluşturur; eski kayıt ve tekrarlar güvenlidir', async () => {
  const db = new PGlite();
  const uid = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  try {
    await db.exec(
      `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
    );
    const latest = '20261217205137_request_status_notifications.sql';
    for (const file of readdirSync('supabase/migrations')
      .filter((f) => f.endsWith('.sql') && f !== latest)
      .sort())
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
      "insert into auth.users values($1,'rep@example.test'),($2,'admin@example.test')",
      [uid(1), uid(2)],
    );
    await db.query(
      "insert into profiles(id,username,email,full_name,role,school_id) values($1,'ayse.bingol','rep@example.test','Ayşe Bingöl','representative',$3),($2,'admin','admin@example.test','Yönetici','admin',null)",
      [uid(1), uid(2), school],
    );
    await db.query(
      "insert into requests(id,school_id,created_by,title,status) values($1,$2,$3,'Eski deneme','İncelemede')",
      [uid(3), school, uid(1)],
    );
    await db.exec(readFileSync('supabase/migrations/' + latest, 'utf8'));
    assert.equal(
      (await db.query('select * from notifications where request_id=$1', [uid(3)])).rows.length,
      2,
    );
    await db.exec('set role service_role');
    await db.query("select enqueue_request_notice($1,'request_received')", [uid(3)]);
    assert.equal(
      (await db.query('select * from mail_jobs where request_id=$1', [uid(3)])).rows.length,
      2,
    );
    await db.exec('reset role');
    async function as(id: string) {
      await db.exec('reset role');
      await db.query("select set_config('test.uid',$1,false)", [id]);
      await db.exec('set role authenticated');
    }
    async function op(action: string, payload: Record<string, unknown>) {
      return (
        await db.query<{ result: { id: string } }>('select perform_action($1,$2::jsonb) result', [
          action,
          JSON.stringify(payload),
        ])
      ).rows[0].result;
    }
    await as(uid(1));
    const r = await op('request', {
      title: 'Şekil eşleştirme',
      details: {
        grade: '5 yaş',
        subject: 'Matematik',
        difficulty: 'Dokunsal şekil seti gerekli',
        quantity: 1,
      },
    });
    assert.equal(
      (await db.query('select * from notifications where request_id=$1', [r.id])).rows.length,
      0,
    );
    await op('status', { request_id: r.id, status: 'Gönderildi' });
    let notices = (
      await db.query<{ content: string }>('select content from notifications where request_id=$1', [
        r.id,
      ])
    ).rows;
    assert.equal(notices.length, 1);
    assert.match(notices[0].content, /Talebiniz alındı/);
    await as(uid(2));
    await op('status', { request_id: r.id, status: 'İncelemede' });
    await as(uid(1));
    notices = (
      await db.query<{ content: string }>('select content from notifications where request_id=$1', [
        r.id,
      ])
    ).rows;
    assert.equal(notices.length, 2);
    assert.ok(notices.some((n) => n.content.includes('incelemeye alındı')));
    assert.equal((await db.query('select * from mail_jobs')).rows.length, 0);
    await assert.rejects(db.query('select * from claim_request_mail_jobs($1,2)', [r.id]));
    await db.exec('reset role;set role service_role');
    const jobs = (
      await db.query<{ id: string; lock_token: string; recipient: string }>(
        'select * from claim_request_mail_jobs($1,2)',
        [r.id],
      )
    ).rows;
    assert.equal(jobs.length, 2);
    assert.ok(jobs.every((j) => j.recipient === 'rep@example.test'));
    assert.equal(
      (await db.query('select * from claim_request_mail_jobs($1,2)', [r.id])).rows.length,
      0,
    );
    for (const j of jobs)
      await db.query('select finish_mail_job($1,$2,true,null)', [j.id, j.lock_token]);
    assert.equal(
      (await db.query("select * from mail_jobs where request_id=$1 and status='sent'", [r.id])).rows
        .length,
      2,
    );
    await db.exec('reset role;set role anon');
    await assert.rejects(db.query('select * from mail_jobs'));
  } finally {
    await db.close();
  }
});
