import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const ids = {
  admin: '00000000-0000-4000-8000-000000000001',
  teacher: '00000000-0000-4000-8000-000000000002',
  student: '00000000-0000-4000-8000-000000000003',
  a: '00000000-0000-4000-8000-000000000004',
  b: '00000000-0000-4000-8000-000000000005',
};
test('PostgreSQL: migration, idempotent seed, iki okul RLS ve tam üretim/yayın akışı', async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role service_role bypassrls;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
    );
    const migration = readFileSync('supabase/migrations/001_core.sql', 'utf8').replace(
      'create extension if not exists pgcrypto;',
      '',
    );
    await db.exec(migration);
    await db.exec(readFileSync('supabase/migrations/002_resource_assets.sql', 'utf8'));
    // Reproduce a project whose SQL Editor does not grant service_role table access.
    await db.exec('set role service_role');
    await assert.rejects(db.query('select id from profiles'), /permission denied/);
    await db.exec('reset role');
    const serviceGrants = readFileSync('supabase/migrations/003_service_role_grants.sql', 'utf8');
    await db.exec(serviceGrants);
    await db.exec(serviceGrants); // Repair migration is safe to rerun.

    const seed = readFileSync('supabase/seed.sql', 'utf8');
    await db.exec(seed);
    await db.exec(seed);
    assert.equal(
      (await db.query<{ count: number }>('select count(*)::int count from schools')).rows[0].count,
      17,
    );
    const schools = (await db.query<{ id: string }>('select id from schools order by code limit 2'))
      .rows;
    for (const [name, id] of Object.entries(ids)) {
      await db.query('insert into auth.users values($1)', [id]);
      await db.query(
        'insert into profiles(id,username,email,full_name,role,school_id) values($1,$2,$3,$2,$4,$5)',
        [
          id,
          'user_' + name,
          name + '@example.test',
          name === 'a' || name === 'b' ? 'representative' : name,
          schools[name === 'b' ? 1 : 0].id,
        ],
      );
    }
    await db.exec('set role service_role');
    assert.equal(
      (await db.query<{ count: number }>('select count(*)::int count from profiles')).rows[0].count,
      5,
    );
    await db.query("insert into history(actor,action) values($1,'Backend erişim testi')", [
      ids.admin,
    ]);
    await db.query('update profiles set full_name=full_name where id=$1', [ids.admin]);
    await db.exec('reset role');
    async function as(name: keyof typeof ids) {
      await db.exec('reset role');
      await db.query("select set_config('test.uid',$1,false)", [ids[name]]);
      await db.exec('set role authenticated');
    }
    async function op(action: string, payload: Record<string, unknown>) {
      return (
        await db.query<{ result: { id: string; version_id?: string } }>(
          'select perform_action($1,$2::jsonb) result',
          [action, JSON.stringify(payload)],
        )
      ).rows[0].result;
    }
    const details = {
      level: 'Ortaokul',
      grade: '6. sınıf',
      subject: 'Matematik',
      outcome: 'Alan korunumu',
      difficulty: 'Alan ilişkisi',
      activity: 'Parçaları taşıma',
      quantity: 1,
      size: '8 cm',
      color: 'Turkuaz',
      accessibility: 'Kabartma',
      needed_on: '2027-01-15',
      conditions: 'Öğretmen gözetimi',
    };
    await as('a');
    const r = await op('request', {
      title: 'Parçalı alan seti',
      details,
      school_id: schools[1].id,
    });
    assert.equal(
      (await db.query<{ school_id: string }>('select school_id from requests')).rows[0].school_id,
      schools[0].id,
    );
    await op('status', { request_id: r.id, status: 'Gönderildi' });
    await as('b');
    assert.equal((await db.query('select * from requests')).rows.length, 0);
    await assert.rejects(op('comment', { request_id: r.id, content: 'izinsiz' }));
    await assert.rejects(db.query("update profiles set role='admin'"));
    await assert.rejects(
      db.query("insert into tasks(request_id,assigned_to,assigned_by,brief) values($1,$2,$2,'x')", [
        r.id,
        ids.b,
      ]),
    );
    await as('student');
    assert.equal((await db.query('select * from requests')).rows.length, 0);
    await as('teacher');
    await op('status', { request_id: r.id, status: 'İncelemede' });
    await assert.rejects(op('status', { request_id: r.id, status: 'Tasarım ekibine atandı' }));
    await op('assign', {
      request_id: r.id,
      assigned_to: ids.student,
      brief: '80×40 mm, 3 mm; parçaları alan korunacak şekilde ayır.',
    });
    await op('status', { request_id: r.id, status: 'Tasarım ekibine atandı' });
    await as('student');
    assert.equal((await db.query('select * from requests')).rows.length, 1);
    await op('status', { request_id: r.id, status: 'Model hazırlanıyor' });
    const fid = (
      await db.query<{ id: string }>(
        "select reserve_file($1,'set.stl','application/octet-stream',100,'model') id",
        [r.id],
      )
    ).rows[0].id;
    await db.exec('reset role');
    await db.query('update files set verified=true where id=$1', [fid]);
    await as('student');
    const v = await op('version', {
      request_id: r.id,
      file_id: fid,
      notes: 'İlk sürüm',
      print_settings: 'PLA 0.2 mm',
      duration_minutes: 30,
      filament_grams: 10,
    });
    await assert.rejects(
      op('publish', {
        request_id: r.id,
        version_id: v.version_id,
        rights_confirmed: true,
        license: 'CC BY 4.0',
      }),
    );
    await as('teacher');
    await op('status', { request_id: r.id, status: 'Prototip hazır' });
    await op('status', { request_id: r.id, status: 'Sınıfta deneniyor' });
    await assert.rejects(op('status', { request_id: r.id, status: 'Onaylandı' }));
    await op('review', {
      request_id: r.id,
      version_id: v.version_id,
      kind: 'safety',
      content: 'Kontroller tamam',
      checks: { safe: true, age: true, dimensions: true, function: true },
    });
    await as('a');
    await op('review', {
      request_id: r.id,
      version_id: v.version_id,
      kind: 'pilot',
      content: 'Öğrenciler alan korunumunu açıkladı.',
    });
    await assert.rejects(op('comment', { request_id: r.id, content: 'x', internal: true }));
    await as('teacher');
    await op('comment', { request_id: r.id, content: 'Yalnız ekip', internal: true });
    await as('a');
    assert.equal((await db.query('select * from comments')).rows.length, 0);
    await as('teacher');
    await op('status', { request_id: r.id, status: 'Onaylandı' });
    await op('publish', {
      request_id: r.id,
      version_id: v.version_id,
      rights_confirmed: true,
      license: 'CC BY 4.0',
      attribution: 'EĞİTİM3D',
      teacher_guide: 'Yönerge',
      student_task: 'Görev',
      rubric: 'Rubrik',
    });
    await op('status', { request_id: r.id, status: 'Teslime hazır' });
    await op('status', { request_id: r.id, status: 'Teslim edildi', sets: 2, date: '2026-12-08' });
    await db.exec('reset role;set role anon');
    assert.equal((await db.query('select * from resources where published')).rows.length, 1);
    await assert.rejects(db.query('select * from requests'));
    await assert.rejects(db.query('select consume_ai(20)'));
    await as('a');
    for (let i = 0; i < 5; i++)
      await db.query("select reserve_file($1,$2,'image/png',100,'image')", [r.id, `ref${i}.png`]);
    await assert.rejects(
      db.query("select reserve_file($1,'six.png','image/png',100,'image')", [r.id]),
    );
    assert.equal((await db.query<{ ok: boolean }>('select consume_ai(20) ok')).rows[0].ok, true);
    assert.equal((await db.query<{ ok: boolean }>('select consume_ai(20) ok')).rows[0].ok, false);
    await as('admin');
    await op('revoke', { id: ids.a });
    await as('a');
    assert.equal((await db.query('select * from requests')).rows.length, 0);
    await assert.rejects(op('request', { title: 'Yeni talep', details }));
  } finally {
    await db.close();
  }
});
