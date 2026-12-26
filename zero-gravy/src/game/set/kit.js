// The toy-maker's bench: cheap, soft-looking geometry plus a context that set pieces are written with.
// A piece is written once in metres at scale 1. The context scales solids and visuals together,
// so a fork at scale 12 is a proper bridge with exact collision.
import * as THREE from '../../../vendor/three.module.min.js';
import * as SDF from '../../engine/sdf.js';
const { PI, sin, cos, hypot, min, max, abs, round } = Math, TAU = PI * 2, V3 = THREE.Vector3;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// One shared palette keeps pieces from different levels looking like one toy box.
export const P = {
  cream: '#fff1d6', milk: '#fffaf0', brass: '#e2a63a', gold: '#ffc94d', ink: '#33264f', plum: '#6d4a9e', lilac: '#b9a6ff', teal: '#2a9d94', mint: '#8fdcc4', sky: '#6fb6e8', navy: '#2f3f78',
  coral: '#ec6a50', rose: '#d1496b', pink: '#f7a3ba', butter: '#ffd865', honey: '#f0a836', leaf: '#6cae48', moss: '#46803f', lime: '#a9d158', toast: '#d9974a', crust: '#a5602a', crumb: '#f3cd8c',
  wood: '#b06f3c', oak: '#c98d4f', walnut: '#74442b', stone: '#b9b0cd', slate: '#6a6390', brick: '#c9694f', steel: '#c9d2e3', iron: '#4a4663', char: '#2c2638', glow: '#ffd98a', ember: '#ff9340',
};
export const BRIGHT = [P.coral, P.teal, P.butter, P.plum, P.sky, P.rose, P.leaf, P.honey];
const C0 = new THREE.Color();
// Mixes two colours; k = 0 gives a, 1 gives b.
export const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(C0.set(b), k).getHexString();
export const dark = (a, k = .3) => mix(a, '#2a1640', k), light = (a, k = .3) => mix(a, '#fff6e0', k);

// Repeatable random numbers, so the same seed always builds the same piece.
export function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- geometry --------------------------------------------------------------
function build(pos, nor, idx, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); if (!nor) g.computeVertexNormals(); return g; }

// Bevelled box in 44 triangles. Flat faces keep flat normals and the bevels blend between them, so it reads as rounded.
export function block(w, h, d, r) {
  r = min(r, w / 2.001, h / 2.001, d / 2.001); const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [], at = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[b] = u * (H[b] - r); p[c] = v * (H[c] - r); n[a] = s; const sg = [0, 0, 0]; sg[a] = s; sg[b] = u; sg[c] = v; at[a + ':' + sg] = pos.length / 3; pos.push(...p); nor.push(...n); }
  const A = new V3(), B = new V3(), C = new V3(), N = new V3(), v = i => new V3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  // Adds a triangle facing away from the middle of the box, whatever order it is given in.
  const tri = (i, j, k) => { A.copy(v(i)); B.copy(v(j)); C.copy(v(k)); N.copy(B).sub(A).cross(C.clone().sub(A)); if (N.dot(A.add(B).add(C)) < 0) idx.push(i, k, j); else idx.push(i, j, k); };
  const id = (a, s) => at[a + ':' + s];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, q = (u, w2) => { const t = [0, 0, 0]; t[a] = s; t[b] = u; t[c] = w2; return id(a, t); }; tri(q(-1, -1), q(1, -1), q(1, 1)); tri(q(-1, -1), q(1, 1), q(-1, 1)); }
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [-1, 1]) for (const t of [-1, 1]) { const q = (f, e) => { const z = [0, 0, 0]; z[b] = s; z[c] = t; z[a] = e; return id(f, z); }; tri(q(b, -1), q(b, 1), q(c, 1)); tri(q(b, -1), q(c, 1), q(c, -1)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(id(0, [x, y, z]), id(1, [x, y, z]), id(2, [x, y, z]));
  return build(pos, nor, idx);
}
// Chooses how finely to round a box from how big the bevel is on screen (px = metres in the world).
export const softBox = (w, h, d, r, k = 1) => { if (!r) return new THREE.BoxGeometry(w, h, d); const q = min(r, w / 2, h / 2, d / 2) * k; return q < .062 ? block(w, h, d, r) : SDF.roundedBox(w, h, d, min(r, w / 2, h / 2, d / 2), q < .45 ? 1 : q < 1 ? 2 : 4); };

// Spins an outline [[radius, height, colour?], ...] (bottom to top along the outside) round the Y axis.
// Long stretches keep their own shading and short ones blend, which makes small bevels look soft. sweep: part turn.
export function turn(pts, seg = 24, o = {}) {
  const n = pts.length, sn = [], sl = [], sweep = o.sweep ?? TAU; for (let i = 0; i < n - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = hypot(dx, dy) || 1e-9; sn.push([dy / l, -dx / l]); sl.push(l); }
  const joint = (i, side) => { const j = side ? i + 1 : i - 1; let [x, y] = sn[i]; if (j >= 0 && j < n - 1 && x * sn[j][0] + y * sn[j][1] > .35) { const a = sl[i], b = sl[j]; x = x * a + sn[j][0] * b; y = y * a + sn[j][1] * b; } const l = hypot(x, y) || 1; return [x / l, y / l]; };
  const pos = [], nor = [], idx = [], col = [], useC = pts.some(p => p[2]) || o.paint, c = new THREE.Color(); let last = pts[0][2] || o.color || '#ffffff';
  for (let i = 0; i < n - 1; i++) {
    last = pts[i][2] || last; const base = pos.length / 3, na = joint(i, 0), nb = joint(i, 1);
    for (let j = 0; j <= seg; j++) { const a = sweep * j / seg, S = sin(a), K = cos(a); for (const [p, m] of [[pts[i], na], [pts[i + 1], nb]]) { const R = p[0] * (o.wave ? o.wave(a, p[1]) : 1); pos.push(R * S, p[1], R * K); nor.push(m[0] * S, m[1], m[0] * K); if (useC) { c.set(o.paint?.(a, i, p) || last); col.push(c.r, c.g, c.b); } } }
    for (let j = 0; j < seg; j++) { const q = base + j * 2; if (pts[i][0] > 1e-6) idx.push(q, q + 2, q + 1); if (pts[i + 1][0] > 1e-6) idx.push(q + 1, q + 2, q + 3); }
  }
  const g = build(pos, nor, idx, useC ? col : null); if (!o.wave) return g;
  // A wavy outline needs measured normals; then bands that should flow into each other, and the closing seam, are averaged.
  g.computeVertexNormals(); const N = g.attributes.normal, row = (seg + 1) * 2, same = (i, j) => { const x = N.getX(i) + N.getX(j), y = N.getY(i) + N.getY(j), z = N.getZ(i) + N.getZ(j), l = hypot(x, y, z) || 1; for (const v of [i, j]) N.setXYZ(v, x / l, y / l, z / l); };
  for (let i = 0; i < n - 1; i++) { if (i && sn[i][0] * sn[i - 1][0] + sn[i][1] * sn[i - 1][1] > .35) for (let j = 0; j <= seg; j++) same((i - 1) * row + j * 2 + 1, i * row + j * 2); if (sweep === TAU) for (const e of [0, 1]) same(i * row + e, i * row + seg * 2 + e); } return g;
}
// Rounds off a hand-drawn outline: gentle joints become curves, sharp corners (over about 40 degrees) stay. Colours keep their place.
export function soft(pts, most = 4, step = .11) {
  const n = pts.length, out = [], len = i => hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) || 1e-9, dir = i => { const l = len(i); return [(pts[i + 1][0] - pts[i][0]) / l, (pts[i + 1][1] - pts[i][1]) / l]; };
  const lean = (j, own) => { if (j <= 0 || j >= n - 1) return own; const a = dir(j - 1), b = dir(j); if (a[0] * b[0] + a[1] * b[1] < .76) return own; const x = pts[j + 1][0] - pts[j - 1][0], y = pts[j + 1][1] - pts[j - 1][1], l = hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < n - 1; i++) { out.push(pts[i]); const l = len(i), m = min(most, Math.ceil(l / step)), own = dir(i), a = lean(i, own), b = lean(i + 1, own); if (a === own && b === own) continue; for (let q = 1; q < m; q++) { const t = q / m, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2]; out.push([0, 1].map(e => h[0] * pts[i][e] + h[1] * l * a[e] + h[2] * pts[i + 1][e] + h[3] * l * b[e])); out.at(-1)[0] = max(0, out.at(-1)[0]); } }
  out.push(pts[n - 1]); return out;
}
// Outline of a plain drum with soft rims, for turn().
export const drum = (r0, r1, h, b = .05, n = 2) => { b = min(b, h / 2, max(r0, r1)); const p = [[0, -h / 2]]; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI / 2 * i / n; p.push([max(0, r0 - b + cos(a) * b), -h / 2 + b + sin(a) * b]); } for (let i = 0; i <= n; i++) { const a = PI / 2 * i / n; p.push([max(0, r1 - b + cos(a) * b), h / 2 - b + sin(a) * b]); } p.push([0, h / 2]); return p; };
// Outline of a thin-walled vessel from its outside outline: goes up the outside, over a rounded lip and back down inside.
export const vessel = (out, t, inner) => { const top = out[out.length - 1], down = out.filter(p => p[1] > out[0][1] + t * .9).map(p => [max(0, p[0] - t), p[1]]).reverse(), lip = [[top[0] - t * .15, top[1] + t * .35], [top[0] - t * .5, top[1] + t * .5], [top[0] - t * .85, top[1] + t * .35]]; const r = [...out, ...lip.map((p, i) => (i ? p : [...p, inner])), ...down, [0, out[0][1] + t]]; return r; };

// Smooth tube through points. r is a number or r(t) with t 0..1. Round ends. closed: joins into a loop.
export function tube(points, r, around = 8, along = 16, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new V3(...p)), closed, 'centripetal'), f = curve.computeFrenetFrames(along, closed), R = typeof r === 'function' ? r : () => r, pos = [], nor = [], idx = [], v = new V3(); let rows = 0;
  const row = (c, i, rad, lean) => { for (let j = 0; j < around; j++) { const a = TAU * j / around, x = cos(a), y = sin(a); v.copy(f.normals[i]).multiplyScalar(x).addScaledVector(f.binormals[i], y); pos.push(c.x + v.x * rad, c.y + v.y * rad, c.z + v.z * rad); v.multiplyScalar(sqrt1(lean)).addScaledVector(f.tangents[i], lean).normalize(); nor.push(v.x, v.y, v.z); } rows++; };
  const ends = closed ? 0 : 2, p = new V3();
  for (let e = 0; e < ends; e++) { const a = PI / 2 * e / ends, rad = R(0); p.copy(curve.getPointAt(0)).addScaledVector(f.tangents[0], -cos(a) * rad); row(p, 0, max(1e-4, sin(a) * rad), -cos(a)); }
  for (let i = 0; i <= along; i++) row(curve.getPointAt(i / along), i, R(i / along), 0);
  for (let e = ends - 1; e >= 0; e--) { const a = PI / 2 * e / ends, rad = R(1); p.copy(curve.getPointAt(1)).addScaledVector(f.tangents[along], cos(a) * rad); row(p, along, max(1e-4, sin(a) * rad), cos(a)); }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + (j + 1) % around; idx.push(a, b, a + around, b, b + around, a + around); } return build(pos, nor, idx);
}
const sqrt1 = x => Math.sqrt(max(0, 1 - x * x));

// Skin over cross-sections along Z: [{ z, y = 0, x = 0, w, t, dish }]. w wide, t thick, dish bends the sides up. For cutlery and leaves.
export function loft(secs, around = 12, square = .75) {
  const pos = [], idx = [], n = secs.length, push = (x, y, z) => pos.push(x, y, z);
  for (const s of secs) for (let j = 0; j < around; j++) { const a = TAU * j / around, c = cos(a), q = sin(a), x = Math.sign(c) * abs(c) ** square * s.w / 2; push((s.x || 0) + x, (s.y || 0) + Math.sign(q) * abs(q) ** square * s.t / 2 + (s.dish || 0) * (2 * x / s.w) ** 2, s.z); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + (j + 1) % around; idx.push(a, b, a + around, b, b + around, a + around); }
  for (const [i, s] of [[0, 1], [n - 1, -1]]) { const c = pos.length / 3; push(secs[i].x || 0, secs[i].y || 0, secs[i].z); for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + (j + 1) % around; if (s > 0) idx.push(c, b, a); else idx.push(c, a, b); } }
  return build(pos, null, idx);
}

// Lumpy ball. amt 0..1 is how lumpy, freq how many lumps, flat squashes the underside.
const icos = new Map();
function ico(d) { if (!icos.has(d)) { const g = new THREE.IcosahedronGeometry(1, d), a = g.attributes.position, m = new Map(), pos = [], idx = []; for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => round(v * 1e4)).join(); if (!m.has(k)) { m.set(k, pos.length / 3); pos.push(a.getX(i), a.getY(i), a.getZ(i)); } idx.push(m.get(k)); } icos.set(d, { pos, idx }); } return icos.get(d); }
export function blob(r, { detail = 3, amt = .12, freq = 2.2, seed = 1, flat = 0, facet = false } = {}) {
  const { pos, idx } = ico(detail), out = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], n = lumps(x * freq, y * freq, z * freq, seed), k = r * (1 + n * amt); out[i] = x * k; out[i + 1] = y * k * (y < 0 ? 1 - flat : 1); out[i + 2] = z * k; }
  const g = build(out, null, [...idx]); if (!facet) return g; const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
}
export const lumps = (x, y, z, s = 0) => (sin(x * 1.7 + s * 3.1) * cos(y * 1.3 - s * 1.7) + sin(y * 2.1 + z * 1.1 + s * 5.3) * .7 + cos(z * 1.9 - x * 1.2 + s * 2.3) * .7) / 2;

// Rounds the shading wherever faces meet gently (under about 50 degrees); big faces have the most say, so flats stay flat.
export function creased(g, limit = .64) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count / 3, face = [], unit = [], at = new Map(), out = new Float32Array(p.count * 3), a = new V3(), b = new V3(), c = new V3(), key = i => round(p.getX(i) * 2e3) + ',' + round(p.getY(i) * 2e3) + ',' + round(p.getZ(i) * 2e3);
  for (let f = 0; f < n; f++) { a.fromBufferAttribute(p, f * 3); b.fromBufferAttribute(p, f * 3 + 1).sub(a); c.fromBufferAttribute(p, f * 3 + 2).sub(a); const m = b.clone().cross(c); face.push(m); unit.push(m.clone().normalize()); for (let j = 0; j < 3; j++) { const k = key(f * 3 + j); at.has(k) ? at.get(k).push(f) : at.set(k, [f]); } }
  for (let i = 0; i < p.count; i++) { const f = Math.floor(i / 3); a.set(0, 0, 0); for (const o of at.get(key(i))) if (unit[o].dot(unit[f]) > limit) a.add(face[o]); a.normalize().toArray(out, i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}

// Flat outline pushed out along Z with a soft edge. holes: more outlines. curve: smoothness of the outline.
export function extrude(pts, depth, bevel = .03, holes = [], segs = 1) { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); const b = min(bevel, depth / 2 - 1e-3); return creased(new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: segs, curveSegments: 1 }).translate(0, 0, -depth / 2 + b)); }
export const arc = (cx, cy, rx, ry, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + cos(a) * rx, cy + sin(a) * ry]; });
export const archTop = (w, h, n = 10) => [[-w / 2, 0], [w / 2, 0], ...arc(0, h - w / 2, w / 2, w / 2, 0, PI, n)]; // door outline, h to the crown
// The same outline as a frame of thickness t round a w x h opening, open at the floor.
export const archFrame = (w, h, t, n = 10) => [[w / 2, 0], [w / 2 + t, 0], ...arc(0, h - w / 2, w / 2 + t, w / 2 + t, 0, PI, n), [-w / 2 - t, 0], [-w / 2, 0], ...arc(0, h - w / 2, w / 2, w / 2, PI, 0, n)];
export const boxFrame = (w, h, t) => [[w / 2, 0], [w / 2 + t, 0], [w / 2 + t, h + t], [-w / 2 - t, h + t], [-w / 2 - t, 0], [-w / 2, 0], [-w / 2, h], [w / 2, h]];
export const star = (r0, r1, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + PI * i / n, r = i % 2 ? r1 : r0; return [cos(a) * r, sin(a) * r]; });

// ---- solids that scale -------------------------------------------------------
// Same makers as engine/sdf.js, but every length is multiplied by k.
export function scaled(k) {
  const pts = a => a.map(p => [p[0] * k, p[1] * k]);
  return {
    sphere: r => SDF.sphere(r * k), box: (w, h, d, r = .06) => SDF.box(w * k, h * k, d * k, r * k), cyl: (r, h, b = .05) => SDF.cyl(r * k, h * k, b * k), capsule: (r, h) => SDF.capsule(r * k, h * k), torus: (R, r) => SDF.torus(R * k, r * k), cone: (a, b, h, r = .05) => SDF.cone(a * k, b * k, h * k, r * k),
    egg: (x, y, z = x) => SDF.egg(x * k, y * k, z * k), shell: (r, t) => SDF.shell(r * k, t * k), pipe: (r, h, t) => SDF.pipe(r * k, h * k, t * k), bowl: (r, t, lip = 0) => SDF.bowl(r * k, t * k, lip * k), room: (w, h, d, t, r) => SDF.room(w * k, h * k, d * k, t * k, r * k), prism: (p, d, r = 0) => SDF.prism(pts(p), d * k, r * k), ramp: (w, h, d) => SDF.ramp(w * k, h * k, d * k),
    // Any of the above squashed along an axis. Distances come out slightly short, which is safe.
    stretch: (s, x, y, z) => { const m = min(x, y, z); return { type: 'stretch', R: s.R * max(x, y, z), d: (a, b, c) => s.d(a / x, b / y, c / z) * m, geo: () => s.geo().scale(x, y, z) }; },
    // Ring lying flat but hollow like a thin-walled cone: outer wall of a flared cup. r0 bottom and r1 top inner radius.
    flare: (r0, r1, h, t) => { r0 *= k; r1 *= k; h *= k; t *= k; const dx = r1 - r0, L = dx * dx + h * h; return { type: 'flare', R: hypot(max(r0, r1) + t, h / 2 + t), d(x, y, z) { const q = Math.sqrt(x * x + z * z), u = clamp(((q - r0) * dx + (y + h / 2) * h) / L, 0, 1); return hypot(q - r0 - dx * u, y + h / 2 - h * u) - t / 2; }, geo: () => SDF.lathe([[r0, -h / 2], [r1, h / 2]], 32) }; },
  };
}

// Letters as strokes on a 2 x 4 grid: pairs of digits are x, y; commas lift the pen.
const FONT = { A: '0003142320,0222', B: '000414231202,12211000', C: '231403011021', D: '00041423211000', E: '24040020,0212', F: '240400,0212', G: '2314030110212212', H: '0004,2024,0222', I: '1014', J: '24211001', K: '0004,240220', L: '040020', M: '0004122420', N: '00042024', O: '14030110212314', P: '000414231202', Q: '14030110212314,1120', R: '000414231202,1220', S: '23140312211001', T: '0424,1410', U: '0401102124', V: '041024', W: '0400122024', X: '0024,0420', Y: '041224,1210', Z: '04240020', 0: '14030110212314', 1: '031410', 2: '0314230020', 3: '031423122110,1001', 4: '20240121', 5: '24040212211000', 6: '2314030110211202', 7: '042410', 8: '140312211001122314', 9: '0110212314031223', '.': '1010', '!': '1412,1010', '?': '0314231211,1010', '+': '1113,0222', '-': '0222', '=': '0121,0323', "'": '1413', '/': '0024', ':': '1111,1313', '>': '0222,132211', '<': '2202,130211', '&': '20031423001021' };

// ---- the context a piece is written with ---------------------------------------
// p (options of every part): { pos | base, rot, scale, color, mat, solid, b: bevel, flat: no shading, cam, surface, shadow }
//   pos is the part's middle, base the middle of its underside. solid: true adds matching collision.
export function bench({ body, o, k, q, base, seed, lamp }) {
  const S = scaled(k), rnd = rng(seed), pose = new THREE.Matrix4(), one = new V3(1, 1, 1), wob = o.wonk ?? .014 / max(1, k ** .7), wx = rnd() * 9, wz = rnd() * 9, col = new THREE.Color(), hsl = {};
  const spin = r => (!r ? new THREE.Quaternion() : r.isQuaternion ? r : new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))), out = p => new V3(...p).multiplyScalar(k).applyQuaternion(q).add(base);
  const c = { S, SDF, THREE, k, o, rnd, body, seed, q, base, P, ink: o.color };
  c.pick = a => a[Math.floor(rnd() * a.length)]; c.rand = (a = 0, b = 1) => a + (b - a) * rnd(); c.chance = v => rnd() < v;
  c.n = (r, lo = 9, hi = 60) => round(clamp(8 + 20 * Math.sqrt(r * k), lo, hi)); // how many sides something of radius r needs
  c.main = (...list) => o.color || c.pick(list);
  c.lamp = (at, color = P.glow, r = 6, power = .5, more) => (o.lamp === false ? null : lamp?.({ pos: out(at), color, radius: r * max(.6, Math.sqrt(k)), power, body, ...more })); // lamp: false on a piece keeps it dark
  // Collision only.
  c.hit = (shape, p = {}) => (o.solid === false ? null : body.add(shape, { visible: false, pos: out(p.pos || [0, 0, 0]), rot: q.clone().multiply(spin(p.rot)), cam: p.cam ?? o.cam, surface: p.surface ?? o.surface }));
  // Visual only. Colours are baked per vertex with soft shade toward the floor and under overhangs.
  c.deco = (geo, p = {}) => {
    const shape = !geo.isBufferGeometry; if (shape) { geo = geo.geo(); geo.scale(1 / k, 1 / k, 1 / k); }
    pose.compose(new V3(...(p.pos || [0, 0, 0])), spin(p.rot), Array.isArray(p.scale) ? new V3(...p.scale) : one.clone().multiplyScalar(p.scale || 1)); geo.applyMatrix4(pose);
    const a = geo.attributes.position, m = geo.attributes.normal, own = geo.attributes.color, top = p.top ? new THREE.Color(p.top) : null, arr = new Float32Array(a.count * 3), glow = p.mat === 'glow'; col.set(p.color ?? '#ffffff'); if (!glow && !own) { col.getHSL(hsl); col.setHSL((hsl.h + (rnd() - .5) * .012 + 1) % 1, hsl.s, clamp(hsl.l * (1 + (rnd() - .5) * .07), 0, 1)); }
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i); let v = 1; if (!glow && !p.flat) { const u = clamp(y / .9, 0, 1), ny = m.getY(i); v = (.8 + .2 * u * (2 - u)) * (ny < 0 ? 1 + ny * .22 : 1 + ny * .05); }
      const u = top ? clamp(m.getY(i) * .5 + .5, 0, 1) ** 1.6 : 0; // top: colour of the upward-facing side
      arr[i * 3] = (own ? own.getX(i) : top ? col.r + (top.r - col.r) * u : col.r) * v; arr[i * 3 + 1] = (own ? own.getY(i) : top ? col.g + (top.g - col.g) * u : col.g) * v; arr[i * 3 + 2] = (own ? own.getZ(i) : top ? col.b + (top.b - col.b) * u : col.b) * v;
      if (wob && p.wonk !== false) a.setXYZ(i, x + wob * (sin(y * 1.9 + wx) + sin(z * 1.3 + wx) * .5) * min(1, y * 2 + .2), y, z + wob * (sin(y * 1.6 + wz) + sin(x * 1.2 + wz) * .5) * min(1, y * 2 + .2));
    }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); body.deco(geo, { pos: base, rot: q, scale: k, mat: p.mat, shadow: p.shadow ?? o.shadow }); geo.dispose(); return c;
  };
  const both = (geo, shape, h, p) => { if (p.base) p = { ...p, pos: [p.base[0], p.base[1] + h / 2, p.base[2]] }; if (p.solid) c.hit(shape(), p); if (geo) c.deco(geo, p); return c; };
  c.box = (w, h, d, p = {}) => both(softBox(w, h, d, p.b ?? .05, k), () => S.box(w, h, d, p.b ?? .05), h, p);
  c.cyl = (r, h, p = {}) => both(turn(drum(r, r, h, p.b ?? .04), p.n || c.n(r)), () => S.cyl(r, h, p.b ?? .04), h, p);
  c.cone = (r0, r1, h, p = {}) => both(turn(drum(r0, r1, h, p.b ?? .04), p.n || c.n(max(r0, r1))), () => S.cone(r0, r1, h, p.b ?? .04), h, p);
  c.ball = (r, p = {}) => { const n = p.n || c.n(r, 8, 48), s = p.scale; return both(new THREE.SphereGeometry(r, n, max(6, round(n * .65))), () => (Array.isArray(s) ? S.egg(r * s[0], r * s[1], r * s[2]) : S.sphere(r * (s || 1))), r * 2 * (Array.isArray(s) ? s[1] : s || 1), p); };
  c.ring = (R, r, p = {}) => both(new THREE.TorusGeometry(R, r, p.m || clamp(round(6 + r * k * 14), 6, 20), p.n || c.n(R, 14, 64)).rotateX(PI / 2), () => S.torus(R, r), r * 2, p);
  c.turn = (pts, p = {}) => c.deco(turn(p.soft === false ? pts : soft(pts, 4, .11 / k), p.n || c.n(max(...pts.map(v => v[0]))), p), p);
  c.tube = (pts, r, p = {}) => c.deco(tube(pts, r, p.m || clamp(round(6 + (typeof r === 'number' ? r : .1) * k * 12), 6, 16), p.n || clamp(pts.length * 5, 8, 48), p.closed), p);
  // Big copies get in-between sections, so a fork at scale 12 still bends smoothly.
  c.loft = (secs, p = {}) => { const m = p.sub ?? clamp(round(Math.sqrt(k)), 1, 4), more = []; if (m > 1) { const get = (i, f) => secs[clamp(i, 0, secs.length - 1)][f] || 0; for (let i = 0; i < secs.length - 1; i++) for (let q = 0; q < m; q++) { const t = q / m, s = {}; for (const f of ['x', 'y', 'z', 'w', 't', 'dish']) { const a = get(i - 1, f), b = get(i, f), d = get(i + 1, f), e = get(i + 2, f), v = b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); s[f] = f === 'w' || f === 't' ? clamp(v, min(b, d), max(b, d)) : f === 'z' ? b + (d - b) * t : v; } more.push(s); } more.push(secs.at(-1)); } return c.deco(loft(m > 1 ? more : secs, p.n || 12, p.square), p); };
  c.blob = (r, p = {}) => c.deco(blob(r, { seed: rnd() * 40, ...p }), p);
  c.ext = (pts, depth, p = {}) => { if (p.solid) c.hit(S.prism(pts, depth), p); return c.deco(extrude(pts, depth, p.b ?? .03, p.holes, p.segs), p); };
  // Paper label bent round a pot: r radius, w width along the curve, y middle, a direction (0 = front).
  c.label = (r, y, w, h, p = {}) => c.deco(turn([[r, y - h / 2], [r + .025, y - h / 2 + .01], [r + .025, y + h / 2 - .01], [r, y + h / 2]], max(3, round(w / r / .22)), { sweep: w / r }), { color: P.cream, ...p, rot: [0, (p.a || 0) - w / r / 2, 0] });
  // Runs fn with every part moved and turned: c.at([x, y, z], turnY or [rx, ry, rz], fn). Nests.
  c.at = (pos, turned, fn) => { const h0 = c.hit, d0 = c.deco, l0 = c.lamp, r = spin(typeof turned === 'number' ? [0, turned, 0] : turned), move = p => ({ ...p, pos: new V3(...(p.pos || [0, 0, 0])).applyQuaternion(r).add(new V3(...pos)).toArray(), rot: r.clone().multiply(spin(p.rot)) }); c.hit = (s, p = {}) => h0(s, move(p)); c.deco = (g, p = {}) => { d0(g, move(p)); return c; }; c.lamp = (a, ...x) => l0(move({ pos: a }).pos, ...x); fn(c); c.hit = h0; c.deco = d0; c.lamp = l0; return c; };
  // Lays walkable collision along a bent strip: pts [[z, y], ...], width w (number or list), thickness t.
  c.strip = (pts, w, t, p = {}) => { for (let i = 0; i < pts.length - 1; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], W = Array.isArray(w) ? (w[i] + w[i + 1]) / 2 : w; c.hit(S.box(W, t, hypot(z1 - z0, y1 - y0) + t * .5, t * .3), { ...p, pos: [p.x || 0, (y0 + y1) / 2, (z0 + z1) / 2], rot: [-Math.atan2(y1 - y0, z1 - z0), 0, 0] }); } return c; };
  // Another whole piece as part of this one: c.sub(teapot, { pos, turn, scale, ...its options }).
  c.sub = (make, p = {}) => { const t = p.rot ? spin(p.rot) : new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), p.turn || 0), inner = bench({ body, o: { solid: o.solid, cam: o.cam, ...p }, k: k * (p.scale || 1), q: q.clone().multiply(t), base: out(p.pos || [0, 0, 0]), seed: p.seed ?? (rnd() * 1e9 | 0), lamp }); make(inner, inner.o); return c; };
  // Painted capital letters, two triangles a stroke. Middle of the text sits at pos, reading along x and facing +z; size is the letter height.
  c.write = (text, pos, size = .3, p = {}) => { const w = p.w || size * .15, step = size * .72, P2 = [], pos3 = [], idx = []; [...String(text).toUpperCase()].forEach((ch, i, all) => { for (const line of (FONT[ch] || '').split(',')) for (let j = 0; j + 3 < line.length; j += 2) P2.push([line[j], line[j + 1], line[j + 2], line[j + 3]].map((d, e) => (e % 2 ? (d - 2) * size * .25 : (d - 1) * size * .25 + (i - (all.length - 1) / 2) * step))); }); for (const [x0, y0, x1, y1] of P2) { const l = hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l || (l === 1 && x0 === x1 && y0 === y1 ? 1 : 0), uy = (y1 - y0) / l, a = w * .42, b = w * .5, n = pos3.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos3.push((s < 0 ? x0 : x1) + ux * a * s - uy * b * t, (s < 0 ? y0 : y1) + uy * a * s + ux * b * t, 0); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } return pos3.length ? c.deco(build(pos3, null, idx), { color: P.ink, flat: true, shadow: false, mat: 'chalk', ...p, pos }) : c; };
  // Sleepy little face looking along +Z. s: distance between the eyes.
  c.face = (pos, s = .3, p = {}) => { const [x, y, z] = pos, ink = p.color || '#2a1838', shut = p.shut; for (const e of [-1, 1]) { if (shut) c.tube([[x + e * s * .5 - s * .16, y, z], [x + e * s * .5, y - s * .1, z + .01], [x + e * s * .5 + s * .16, y, z]], s * .035, { color: ink, m: 5, n: 6, flat: true }); else { c.ball(s * .15, { pos: [x + e * s * .5, y, z], scale: [.85, 1.2, .5], color: ink, mat: 'glaze', n: 12, flat: true }); c.ball(s * .05, { pos: [x + e * s * .5 + s * .05, y + s * .08, z + s * .065], color: '#ffffff', mat: 'glow', n: 6 }); } if (p.cheeks !== false) c.ball(s * .13, { pos: [x + e * s * .82, y - s * .28, z - s * .03], scale: [1.2, .8, .35], color: p.cheek || '#f58a92', n: 10, flat: true }); } c.tube([[x - s * .2, y - s * .26, z], [x, y - s * .38, z + .01], [x + s * .2, y - s * .26, z]], s * .04, { color: ink, m: 5, n: 8, flat: true }); return c; };
  return c;
}

// ---- small shared ornaments ----------------------------------------------------
const Z = new V3(0, 0, 1);
export const facing = n => new THREE.Quaternion().setFromUnitVectors(Z, new V3(...n).normalize());
// Point and outward direction on a turned outline at angle a (0 = front) and height y.
export function skin(pts, a, y, lift = 0) { pts = soft(pts); for (let i = 0; i < pts.length - 1; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1]; if (y1 > y0 && y >= y0 && y <= y1) { const u = (y - y0) / (y1 - y0), l = hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / l, ny = -(r1 - r0) / l, r = r0 + (r1 - r0) * u + lift * nr; return { pos: [r * sin(a), y + lift * ny, r * cos(a)], n: [nr * sin(a), ny, nr * cos(a)] }; } } return { pos: [0, y, 0], n: [0, 0, 1] }; }
// Painted flower on a surface.
export function bloom(c, at, s = .15, color = P.rose, mid = P.butter, petals = 5) { const pts = Array.from({ length: petals * 4 }, (_, i) => { const a = TAU * i / (petals * 4), r = s * (.72 + .28 * cos(a * petals)); return [cos(a) * r, sin(a) * r]; }), rot = facing(at.n); c.ext(pts, .03, { pos: at.pos, rot, color, b: 0, flat: true }); c.ball(s * .3, { pos: at.pos.map((v, i) => v + at.n[i] * .015), rot, scale: [1, 1, .5], color: mid, n: 6, flat: true }); }
export function dot(c, at, s = .06, color = P.butter, o = {}) { c.ball(s, { pos: at.pos, rot: facing(at.n), scale: [1, 1, .35], color, n: 8, flat: true, ...o }); }
// Leaf painted on a surface, growing from the point; spin turns it round.
export function sprig(c, at, s = .16, color = P.leaf, spin = 0) { const ca = cos(spin), sa = sin(spin), pts = [[0, 0], [.2, .2], [.24, .45], [.15, .75], [0, 1], [-.15, .75], [-.24, .45], [-.2, .2]].map(([x, y]) => [x * s, y * s]); c.ext(pts.map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]), .024, { pos: at.pos, rot: facing(at.n), color, b: 0, flat: true }); }
// The Clatterby crest: a shield with crossed spoons.
export function crest(c, at, s = .4, a = P.plum, b = P.gold) {
  const rot = facing(at.n), sh = k => [[0, -s * .62 * k], [s * .34 * k, -s * .3 * k], [s * .46 * k, s * .1 * k], [s * .46 * k, s * .5 * k], [-s * .46 * k, s * .5 * k], [-s * .46 * k, s * .1 * k], [-s * .34 * k, -s * .3 * k]], up = d => at.pos.map((v, i) => v + at.n[i] * d);
  c.ext(sh(1), .06, { pos: up(.01), rot, color: b, mat: 'brass', b: .012 }); c.ext(sh(.82), .06, { pos: up(.03), rot, color: a, b: .01 });
  for (const e of [-1, 1]) { const q = rot.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z, e * .6)), off = new V3(0, s * .24, .062).applyQuaternion(q); c.box(s * .07, s * .62, .03, { pos: up(.062), rot: q, color: b, mat: 'brass', b: .008 }); c.ball(s * .13, { pos: at.pos.map((v, i) => v + off.getComponent(i)), rot: q, scale: [.85, 1.2, .3], color: b, mat: 'brass', n: 10 }); }
}
// Raised patch hugging a ball of radius r (continents, craters, spots). s is its half-width, bumpy 0..1 how ragged. Centred on +Y.
export function cap(r, s, bumpy = 0, seed = 0, raise = .012, n = 16) { const pos = [0, r + raise, 0], idx = []; for (const [k, q] of [[.55, raise], [.93, raise], [1, -raise]]) for (let j = 0; j < n; j++) { const a = TAU * j / n, w = s / r * k * (1 + bumpy * (sin(a * 2 + seed) * .5 + sin(a * 3 + seed * 2.3) * .35 + sin(a * 5 + seed * 4.1) * .2)), R = r + q; pos.push(sin(w) * sin(a) * R, cos(w) * R, sin(w) * cos(a) * R); } for (let j = 0; j < n; j++) { const b = (j + 1) % n; idx.push(0, 1 + j, 1 + b); for (let q = 0; q < 2; q++) { const A = 1 + q * n; idx.push(A + j, A + n + j, A + b, A + b, A + n + j, A + n + b); } } return build(pos, null, idx); }
export const upTo = n => new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(...n).normalize());
// Flat ribbon-like leaf, for plants and carrot tops. from the origin outwards along +Z, then posed by p.
export const frond = (len, w, lift = .3, n = 6) => loft(Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return { z: len * t, y: sin(t * PI * .8) * lift, w: max(.004, w * sin(PI * min(1, t * .93 + .07))), t: .02, dish: w * .12 }; }), 6, 1);
