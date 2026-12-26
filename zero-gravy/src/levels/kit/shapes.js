// Extra shapes for organic worlds: blends of simple shapes, bendy tubes, and patterned skins.
// They follow the same contract as engine/sdf.js, so they collide, pull and draw like everything else.
import * as THREE from '../../../vendor/three.module.min.js';
import { gradient } from '../../engine/sdf.js';

const { min, max, sqrt, hypot, abs, floor, ceil } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const Y = new THREE.Vector3(0, 1, 0);

// Rotation that points a thing's own up along `up`, then turns it about that axis.
export function upTo(up, turn = 0) {
  const u = up.isVector3 ? up.clone() : new THREE.Vector3(...up);
  return new THREE.Quaternion().setFromUnitVectors(Y, u.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Y, turn));
}

// A bendy tube through points, thick or thin as `radii` says. Spouts, handles, noodles.
export function limb(pts, radii) {
  const n = pts.length - 1, seg = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = pts[i], q = pts[i + 1], dx = q[0] - x, dy = q[1] - y, dz = q[2] - z;
    seg.push({ x, y, z, dx, dy, dz, l: dx * dx + dy * dy + dz * dz || 1e-9, r: radii[i], dr: radii[i + 1] - radii[i] });
  }
  const shape = {
    type: 'limb', R: max(...pts.map((p, i) => hypot(...p) + radii[i])),
    d(x, y, z) {
      let m = Infinity;
      for (const s of seg) {
        const a = x - s.x, b = y - s.y, c = z - s.z, t = clamp((a * s.dx + b * s.dy + c * s.dz) / s.l, 0, 1);
        const ex = a - s.dx * t, ey = b - s.dy * t, ez = c - s.dz * t, d = sqrt(ex * ex + ey * ey + ez * ez) - s.r - s.dr * t;
        if (d < m) m = d;
      }
      return m;
    },
  };
  shape.geo = () => skin(shape, clamp(min(...radii) * .35, .12, .5));
  return shape;
}

// Points along a smooth curve through a few guide points, for limb().
export function curve(pts, n = 10) {
  return new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))).getPoints(n).map(p => p.toArray());
}

// Several shapes melted together. parts: [{ shape, pos, rot, cut }]; `k` is how softly they melt (metres).
// cut: true carves that part away instead. cell: mesh detail. color(x, y, z) -> css colour of the skin there.
export function blob(parts, k = 1, { cell = .45, color } = {}) {
  const list = parts.map(o => {
    const pos = new THREE.Vector3(...(o.pos || [0, 0, 0]));
    const m = new THREE.Matrix4().compose(pos, o.rot?.isQuaternion ? o.rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)).invert();
    return { s: o.shape, e: m.elements, cut: !!o.cut, k: o.k ?? k, reach: o.shape.R + pos.length() };
  });
  const shape = {
    type: 'blob', R: max(...list.filter(o => !o.cut).map(o => o.reach)),
    d(x, y, z) {
      let m = Infinity;
      for (const o of list) {
        const e = o.e, v = o.s.d(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        if (m === Infinity) { m = v; continue; }
        const w = o.cut ? -v : v, h = max(o.k - abs(m - w), 0) / o.k, soft = h * h * o.k * .25;
        m = o.cut ? max(m, w) + soft : min(m, w) - soft;
      }
      return m;
    },
  };
  shape.geo = () => skin(shape, cell, color);
  return shape;
}

// The same solid with a colour chosen for every point of its mesh.
export function tint(shape, color) { return { ...shape, geo: () => stain(shape.geo(), color) }; }
export function stain(geo, color) {
  const P = geo.attributes.position, c = new THREE.Color(), out = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { c.set(color(P.getX(i), P.getY(i), P.getZ(i))); c.toArray(out, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3)); return geo;
}

// Meshes any shape by finding where its distance crosses zero on a grid (surface nets),
// then nudging each vertex onto the true skin so feet and mesh agree.
export function skin(shape, cell = .45, color = null) {
  const R = shape.R + cell * 2, n = ceil(R * 2 / cell), N = n + 1, val = new Float32Array(N * N * N), at = (x, y, z) => x + N * (y + N * z);
  // Blocks of the grid that are clearly far from the skin get one value for all their points, which saves most of the work.
  const B = 5, far = B * cell * .87 + cell;
  for (let bz = 0; bz < N; bz += B) for (let by = 0; by < N; by += B) for (let bx = 0; bx < N; bx += B) {
    const h = (B - 1) / 2, m = shape.d((bx + h) * cell - R, (by + h) * cell - R, (bz + h) * cell - R), skip = abs(m) > far * 1.15;
    for (let z = bz; z < min(N, bz + B); z++) for (let y = by; y < min(N, by + B); y++) for (let x = bx; x < min(N, bx + B); x++) val[at(x, y, z)] = skip ? m : shape.d(x * cell - R, y * cell - R, z * cell - R);
  }
  const vert = new Int32Array(N * N * N).fill(-1), pos = [], nor = [], idx = [], g = new THREE.Vector3();
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sx = 0, sy = 0, sz = 0, hits = 0;
    for (const [a, b] of EDGES) {
      const va = val[at(x + (a & 1), y + (a >> 1 & 1), z + (a >> 2))], vb = val[at(x + (b & 1), y + (b >> 1 & 1), z + (b >> 2))];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb); hits++;
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
    }
    if (!hits) continue;
    let px = (x + sx / hits) * cell - R, py = (y + sy / hits) * cell - R, pz = (z + sz / hits) * cell - R;
    for (let i = 0; i < 3; i++) { const d = clamp(shape.d(px, py, pz), -cell / 2, cell / 2); gradient(shape, px, py, pz, g); px -= g.x * d; py -= g.y * d; pz -= g.z * d; }
    gradient(shape, px, py, pz, g); vert[at(x, y, z)] = pos.length / 3; pos.push(px, py, pz); nor.push(g.x, g.y, g.z);
  }
  // One quad around every grid edge that passes through the skin.
  for (let z = 1; z < n; z++) for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) {
    const v0 = val[at(x, y, z)] < 0;
    if (v0 !== val[at(x + 1, y, z)] < 0) quad(vert[at(x, y - 1, z - 1)], vert[at(x, y, z - 1)], vert[at(x, y, z)], vert[at(x, y - 1, z)], !v0);
    if (v0 !== val[at(x, y + 1, z)] < 0) quad(vert[at(x - 1, y, z - 1)], vert[at(x - 1, y, z)], vert[at(x, y, z)], vert[at(x, y, z - 1)], !v0);
    if (v0 !== val[at(x, y, z + 1)] < 0) quad(vert[at(x - 1, y - 1, z)], vert[at(x, y - 1, z)], vert[at(x, y, z)], vert[at(x - 1, y, z)], !v0);
  }
  function quad(a, b, c, d, turn) { if (turn) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  return color ? stain(geo, color) : geo;
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// A ball covered in crisp square checks, like a tablecloth. colors: [plain, stripe, crossing].
export function checkBall(r, n, colors) {
  const base = { type: 'sphere', r, R: r, d: (x, y, z) => sqrt(x * x + y * y + z * z) - r };
  base.geo = () => {
    const pos = [], nor = [], col = [], c = new THREE.Color(), v = new THREE.Vector3(), fine = 2, m = n * fine;
    const faces = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(f => { const w = new THREE.Vector3(...f), u = new THREE.Vector3(f[1], f[2], f[0]); return [w, u, new THREE.Vector3().crossVectors(w, u)]; });
    const corner = ([w, u, s], i, j) => v.copy(w).addScaledVector(u, Math.tan((i / m * 2 - 1) * Math.PI / 4)).addScaledVector(s, Math.tan((j / m * 2 - 1) * Math.PI / 4)).normalize();
    for (const f of faces) for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      c.set(colors[(floor(i / fine) & 1) + (floor(j / fine) & 1)]);
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { corner(f, i + a, j + b); nor.push(v.x, v.y, v.z); pos.push(v.x * r, v.y * r, v.z * r); col.push(c.r, c.g, c.b); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  };
  return base;
}

// Icing for a ring of radius R and thickness r: a raised skin over its top (+Y) side with drips round both edges.
export function icing(R, r, thick = .16, drips = 11) {
  const around = 180, across = 26, pos = [], idx = [], { PI, sin, cos } = Math;
  for (let i = 0; i <= around; i++) {
    const a = i / around * PI * 2, wave = k => sin(a * drips + k) * .5 + sin(a * (drips * 2 + 3) + k * 2) * .22, m0 = -.02 - wave(0) * .3, m1 = PI + .02 + wave(2) * .34;
    for (let j = 0; j <= across; j++) { const t = j / across, m = m0 + (m1 - m0) * t, edge = min(1, min(t, 1 - t) * across / 2.5), h = r - .06 + (thick + .06) * sqrt(edge * (2 - edge)), q = R + cos(m) * h; pos.push(cos(a) * q, sin(m) * h, sin(a) * q); }
  }
  for (let i = 0; i < around; i++) for (let j = 0; j < across; j++) { const p = i * (across + 1) + j, q = p + across + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= across; j++) { const e = around * (across + 1) + j; N.setXYZ(e, N.getX(j), N.getY(j), N.getZ(j)); } return g;
}
// n points spread evenly over a ball, as unit vectors.
export function spread(n) { return Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) * 2 / n, r = sqrt(1 - y * y), a = i * 2.399963; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); }); }
