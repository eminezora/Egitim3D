import { mkdirSync, writeFileSync } from 'node:fs';
import { sampleInfo, sourcePackage, scormPackage, lesson, manifest } from '../src/lib/packages';
import { strToU8 } from 'fflate';
type P = [number, number];
type V = [number, number, number];
function stl() {
  let text = 'solid egitim3d_alan\n';
  function tri(a: V, b: V, c: V) {
    const u = b.map((x, i) => x - a[i]),
      v = c.map((x, i) => x - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n) || 1;
    text += `facet normal ${n.map((x) => x / l).join(' ')}\n outer loop\n${[a, b, c].map((p) => '  vertex ' + p.join(' ')).join('\n')}\n endloop\nendfacet\n`;
  }
  function prism(poly: P[]) {
    const top = poly.map(([x, y]) => [x, y, 3] as V),
      bottom = poly.map(([x, y]) => [x, y, 0] as V);
    for (let i = 1; i < poly.length - 1; i++) {
      tri(top[0], top[i], top[i + 1]);
      tri(bottom[0], bottom[i + 1], bottom[i]);
    }
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      tri(bottom[i], bottom[j], top[j]);
      tri(bottom[i], top[j], top[i]);
    }
  }
  prism([
    [20, 0],
    [80, 0],
    [60, 40],
    [20, 40],
  ]);
  prism([
    [90, 0],
    [90, 40],
    [70, 40],
  ]);
  return text + 'endsolid egitim3d_alan\n';
}
const dir = 'public/resources/parcali-alan';
mkdirSync(dir, { recursive: true });
const model = strToU8(stl());
writeFileSync(dir + '/parcali-alan.stl', model);
writeFileSync(dir + '/metadata.json', JSON.stringify(sampleInfo, null, 2));
writeFileSync(dir + '/ders.html', lesson(sampleInfo, true));
writeFileSync(dir + '/imsmanifest.xml', manifest(sampleInfo.title));
writeFileSync(dir + '/kaynak.zip', sourcePackage(sampleInfo, { 'parcali-alan.stl': model }));
writeFileSync(dir + '/scorm.zip', scormPackage(sampleInfo, true));
console.log('STL, kaynak arşivi ve SCORM 1.2 paketi üretildi.');
