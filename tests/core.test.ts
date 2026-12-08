import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { canTransition, imageType } from '../src/lib/workflow';
import { detailsSchema } from '../src/lib/validation';
import { sampleInfo, scormPackage, sourcePackage } from '../src/lib/packages';
import schools from '../src/lib/schools.json';
test('Başlangıç verisi 17 benzersiz kurum kodu içerir', () => {
  assert.equal(schools.length, 17);
  assert.equal(new Set(schools.map((s) => s.code)).size, 17);
  assert.ok(schools.every((s) => /^\d{6}$/.test(s.code)));
  assert.ok(!schools.some((s) => s.name.includes('Gökkaya')));
});
test('Öğrenci yayın/teslim onay aşamalarına geçemez', () => {
  assert.equal(canTransition('Sınıfta deneniyor', 'Onaylandı', 'student'), false);
  assert.equal(canTransition('İncelemede', 'Teslim edildi', 'teacher'), false);
  assert.equal(canTransition('Sınıfta deneniyor', 'Onaylandı', 'teacher'), true);
  assert.equal(canTransition('Taslak', 'Gönderildi', 'representative'), true);
  assert.equal(canTransition('Revizyonda', 'Model hazırlanıyor', 'student'), true);
});
test('Görsel içerik imzası uzantıdan bağımsız doğrulanır', () => {
  assert.equal(imageType(new Uint8Array([255, 216, 255, 0])), 'image/jpeg');
  assert.equal(imageType(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])), 'image/png');
  assert.equal(imageType(new TextEncoder().encode('RIFF1234WEBP')), 'image/webp');
  assert.equal(imageType(new TextEncoder().encode('<script>')), null);
});
test('Talep şeması eksik alan, tarih ve negatif adedi reddeder', () => {
  assert.equal(detailsSchema.safeParse({ quantity: -1, needed_on: 'yarın' }).success, false);
});
test('Gerçek kaynak arşivi model, metadata, lisans ve yönerge içerir', () => {
  const f = unzipSync(sourcePackage(sampleInfo, { 'model.stl': new Uint8Array([1]) }));
  for (const name of [
    'model.stl',
    'metadata.json',
    'LISANS.txt',
    'ATIF.txt',
    'ogretmen-yonergesi.txt',
    'ogrenci-gorevi.txt',
    'rubrik.txt',
  ])
    assert.ok(f[name]);
  assert.equal(JSON.parse(strFromU8(f['metadata.json'])).version, '1.0');
});
test('SCORM ZIP kök manifest, yerel SCO ve LMS puan/bitirme API çağrılarını içerir', () => {
  const f = unzipSync(scormPackage(sampleInfo, true));
  const xml = strFromU8(f['imsmanifest.xml']);
  const html = strFromU8(f['ders.html']);
  assert.match(xml, /adlcp:scormtype="sco"/);
  assert.match(xml, /href="ders.html"/);
  assert.match(xml, /<schemaversion>1.2<\/schemaversion>/);
  for (const api of ['LMSInitialize', 'LMSSetValue', 'LMSCommit', 'LMSFinish'])
    assert.ok(html.includes(api));
  assert.ok(html.includes('translateX(240px)'));
  assert.ok(!html.includes('<script src='));
});
test('Üretilen STL kapalı, pozitif hacimli iki katı içerir', () => {
  const stl = readFileSync('public/resources/parcali-alan/parcali-alan.stl', 'utf8');
  const vertices = [...stl.matchAll(/vertex ([-\d.]+) ([-\d.]+) ([-\d.]+)/g)].map((m) =>
    m.slice(1).map(Number),
  );
  const edges = new Map<string, number>();
  let volume = 0;
  for (let i = 0; i < vertices.length; i += 3) {
    const [a, b, c] = vertices.slice(i, i + 3);
    volume +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6;
    for (let j = 0; j < 3; j++) {
      const pair = [vertices[i + j].join(','), vertices[i + ((j + 1) % 3)].join(',')]
        .sort()
        .join('|');
      edges.set(pair, (edges.get(pair) || 0) + 1);
    }
  }
  assert.ok([...edges.values()].every((n) => n === 2));
  assert.equal(Math.round(volume), 7200);
});
test('İstek kaynağı kontrolü localhost normalizasyonunu kabul eder, dış origin reddedilir', async () => {
  const { checkOrigin } = await import('../src/lib/http');
  assert.doesNotThrow(() =>
    checkOrigin(
      new Request('http://localhost:3000/api/actions', {
        headers: { Origin: 'http://127.0.0.1:3000', Host: '127.0.0.1:3000' },
      }),
    ),
  );
  assert.throws(() =>
    checkOrigin(
      new Request('http://localhost:3000/api/actions', {
        headers: { Origin: 'https://attack.example', Host: 'localhost:3000' },
      }),
    ),
  );
});
