// Every shape's mesh must lie on its own collision surface, with normals and winding facing out.
import * as THREE from '../vendor/three.module.min.js'; import * as S from '../src/engine/sdf.js';
const list = { sphere: S.sphere(3), box: S.box(2, 1, 4, .1), planetBox: S.box(10, 10, 10, 2), cyl: S.cyl(1, 2), capsule: S.capsule(.5, 1), torus: S.torus(4, 1), cone: S.cone(2, .5, 2), egg: S.egg(2, 3), shell: S.shell(5, 1), pipe: S.pipe(3, 6, .5), bowl: S.bowl(4, .4, 1), room: S.room(8, 6, 8, 1, 1), ramp: S.ramp(4, 2, 3), prism: S.prism([[0, 0], [2, 0], [2, 1], [1, 2], [0, 1]], 1), union: S.union([{ shape: S.sphere(1) }, { shape: S.sphere(1), pos: [3, 0, 0] }]) };
let bad = 0; const v = new THREE.Vector3(), n = new THREE.Vector3(), g = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
for (const [k, s] of Object.entries(list)) {
  const G = s.geo(), P = G.attributes.position, N = G.attributes.normal; let off = 0, nb = 0, wb = 0, wt = 0;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); off = Math.max(off, Math.abs(s.d(v.x, v.y, v.z))); }
  const idx = G.index ? G.index.array : Array.from({ length: P.count }, (_, i) => i);
  for (let i = 0; i < idx.length; i += 3) { A.fromBufferAttribute(P, idx[i]); B.fromBufferAttribute(P, idx[i + 1]); C.fromBufferAttribute(P, idx[i + 2]); B.sub(A); C.sub(A); B.cross(C); if (B.length() < 1e-7) continue; n.fromBufferAttribute(N, idx[i]).add(v.fromBufferAttribute(N, idx[i + 1])).add(v.fromBufferAttribute(N, idx[i + 2])); wt++; if (B.dot(n) < 0) wb++; v.copy(A).multiplyScalar(3).add(g.fromBufferAttribute(P, idx[i + 1]).sub(A)).add(g.fromBufferAttribute(P, idx[i + 2]).sub(A)).divideScalar(3); S.gradient(s, v.x, v.y, v.z, g); if (n.normalize().dot(g) < .8) nb++; }
  const ok = off < .06 && nb === 0 && wb === 0; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', k, 'off', off.toFixed(4), 'normals', nb, 'winding', wb, '/', wt, 'R', s.R.toFixed(2));
}
process.exitCode = bad ? 1 : 0;
