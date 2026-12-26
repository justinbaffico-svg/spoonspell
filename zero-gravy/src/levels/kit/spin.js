// Parts for The Spin Cycle: the rolling school corridor, loose furniture, swinging lamps, drums, bubbles, steam and tracks.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { block } from '../../game/set/kit.js';
import { input } from '../../engine/input.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { abs, max, min, sqrt, hypot, sin, cos, PI, floor } = Math;
export const C = {
  chrome: '#cbd8e4', steel: '#93a9bd', dark: '#48617a', mint: '#9fe3cf', deep: '#3fa796', soap: '#7fd4f5', foam: '#f3fcff', blue: '#3f8fc4',
  wood: '#8c4f2b', oak: '#b9743d', walnut: '#5b3020', plank: '#a4683a', carpet: '#b5334a', carpet2: '#96263f', gold: '#e8b04a', paper: '#2f8f86', paper2: '#38a096', cream: '#f6e6c4', brick: '#b65a45', brick2: '#a44c3c', slate: '#575a86',
  grime: '#5d5a35', slime: '#8a9a3c', rust: '#a4592f', murk: '#3a3d2c',
};

// ---- shapes ----------------------------------------------------------------
const flat = (x, y, h, r) => { const X = abs(x) - h + r, Y = abs(y) - h + r, a = X > 0 ? X : 0, b = Y > 0 ? Y : 0; return sqrt(a * a + b * b) + min(max(X, Y), 0) - r; };

// Square tunnel with soft corners, open at both ends, running along Z. half: centre to wall. holes: [{ side, s, z, w, d }] cut right through
// (s and w across the side, z and d along the tunnel). Collision only: it is drawn with skin() so every plank can have its own colour.
export function tunnel(half, round, len, t, holes = []) {
  const cuts = holes.map(h => { const wide = [h.w / 2, t + 2], q = h.side % 2 ? { x: (h.side === 1 ? 1 : -1) * half, y: h.s, a: wide[1], b: wide[0] } : { x: h.s, y: (h.side === 2 ? 1 : -1) * half, a: wide[0], b: wide[1] }; return { ...q, z: h.z, c: h.d / 2 }; });
  return {
    type: 'tunnel', half, round, len, t, R: hypot(half + t, half + t, len / 2),
    d(x, y, z) {
      const X = max(-flat(x, y, half, round), flat(x, y, half + t, round + t)), Z = abs(z) - len / 2, ox = X > 0 ? X : 0, oz = Z > 0 ? Z : 0; let d = min(max(X, Z), 0) + sqrt(ox * ox + oz * oz);
      for (const c of cuts) { const a = abs(x - c.x) - c.a, b = abs(y - c.y) - c.b, e = abs(z - c.z) - c.c; d = max(d, -(a > 0 || b > 0 || e > 0 ? hypot(max(a, 0), max(b, 0), max(e, 0)) : max(a, b, e))); }
      return d;
    },
    geo: () => skin(half, round, slices(len, 4), () => '#ffffff'),
  };
}
const slices = (len, step) => { const n = max(1, Math.round(len / step)); return Array.from({ length: n + 1 }, (_, i) => -len / 2 + len * i / n); };

// Walks round a soft square: points with normals, which side they belong to and how far across it they are.
function outline(half, round, cuts) {
  const k = half - round, pts = [], turn = 5;
  for (let side = 0; side < 4; side++) {
    const a = side * PI / 2 - PI / 2, n = [cos(a), sin(a)], t = [-n[1], n[0]], flip = side >= 2 ? -1 : 1; // t runs anticlockwise; s is measured so that +s is +x or +y
    const list = [-k, ...cuts.map(v => v * flip).filter(v => abs(v) < k), k].sort((p, q) => p - q);
    for (const s of list) pts.push({ x: n[0] * half + t[0] * s, y: n[1] * half + t[1] * s, nx: n[0], ny: n[1], side, s: s * flip });
    for (let i = 1; i < turn; i++) { const b = a + PI / 2 * i / turn, cx = n[0] * k + t[0] * k, cy = n[1] * k + t[1] * k; pts.push({ x: cx + cos(b) * round, y: cy + sin(b) * round, nx: cos(b), ny: sin(b), side: -1, s: i / turn }); }
  }
  return pts;
}
// The skin of a soft square tunnel. color(side, s, z, i) names each tile's colour or returns null for no tile. out: seen from outside.
export function skin(half, round, zs, color, { cuts = [], out = false } = {}) {
  const P = outline(half, round, cuts), pos = [], nor = [], col = [], c = new THREE.Color(), k = out ? 1 : -1;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], side = a.side === b.side ? a.side : -1, s = side < 0 ? a.s : (a.s + b.s) / 2;
    for (let j = 0; j < zs.length - 1; j++) {
      const z0 = zs[j], z1 = zs[j + 1], name = color(side, s, (z0 + z1) / 2, i); if (!name) continue; c.set(name);
      const q = [[a, z0], [b, z0], [b, z1], [a, z0], [b, z1], [a, z1]]; if (!out) q.reverse();
      for (const [p, z] of q) { pos.push(p.x, p.y, z); nor.push(p.nx * k, p.ny * k, 0); col.push(c.r, c.g, c.b); }
    }
  }
  return geometry(pos, nor, col);
}
function geometry(pos, nor, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }

// A pose on one side of a tunnel: side 0 floor, 1 right, 2 ceiling, 3 left; s across it, z along it. `up` points into the tunnel.
export function onSide(half, side, s, z, lift = 0) {
  const a = side * PI / 2, up = V(-Math.round(sin(a)), Math.round(cos(a)), 0), p = side % 2 ? V((half - lift) * (side === 1 ? 1 : -1), s, z) : V(s, (half - lift) * (side === 2 ? 1 : -1), z);
  return { pos: p, up, rot: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a) };
}

// ---- the rolling corridor ----------------------------------------------------
export const HALF = 5.5, ROUND = 1.7;
// Turning that lingers whenever a side is flat underfoot, so there is always a good moment to run.
export const linger = (t, w, k = .62) => { const a = w * t; return a - k * sin(4 * a) / 4; };

// One carriage of corridor turning round its long axis while down stays down. o: { len, speed, phase, holes, windows, ribs, theme }
export function carriage(L, at, o) {
  const len = o.len, car = L.body({ name: 'corridor', pos: at, update(b, t) { b.angle = (o.phase || 0) + linger(t, o.speed); b.group.rotation.z = b.angle; } }), holes = o.holes || [], wins = o.windows || [];
  car.angle = o.phase || 0; car.group.rotation.z = car.angle; car.unsafe = true; car.len = len; car.add(tunnel(HALF, ROUND, len, .7, holes), { visible: false });
  const cuts = [-3.6, -2.7, -2.4, -1.6, -1.3, 2.4, 2.7, 3.6], edges = []; for (const h of [...holes, ...wins]) { cuts.push(h.s - h.w / 2, h.s + h.w / 2); edges.push(h.z - h.d / 2, h.z + h.d / 2); }
  const zs = [...new Set([...slices(len, 1), ...edges].map(v => +v.toFixed(3)))].sort((a, b) => a - b), uniq = [...new Set(cuts)], open = (side, s, z) => [...holes, ...wins].some(h => h.side === side && abs(s - h.s) < h.w / 2 && abs(z - h.z) < h.d / 2);
  const th = o.theme || {}, wall = th.wall || [C.paper, C.paper2], rug = th.rug || [C.carpet, C.carpet2];
  car.deco(skin(HALF, ROUND, zs, (side, s, z) => {
    if (open(side, s, z)) return null; const n = floor(z + 100);
    if (side < 0) return C.walnut; if (side === 0) return abs(s) < 2.4 ? rug[n & 1] : abs(s) < 2.7 ? C.gold : n % 2 ? C.plank : C.oak;
    if (side === 2) return n % 4 === 0 ? C.walnut : abs(s) < 2.4 ? '#d9bd8c' : '#c9a873'; return s < -1.6 ? C.wood : s < -1.3 ? C.gold : s > 3.6 ? C.cream : s > 2.4 && s < 2.7 ? C.gold : wall[(n >> 1) & 1];
  }, { cuts: uniq }), { mat: 'toy', shadow: false });
  car.deco(skin(HALF + .7, ROUND + .7, zs, (side, s, z) => { if (open(side, s, z)) return null; const n = floor(z + 100); return side === 2 ? (n % 2 ? C.slate : '#646796') : side === 0 ? '#8f86a6' : side < 0 ? '#cbbfd6' : n % 2 ? C.brick : C.brick2; }, { cuts: uniq, out: true }), { mat: 'toy', shadow: false });
  for (const h of holes) opening(car, h, false); for (const h of wins) opening(car, h, true);
  // chrome bearings where the carriage rides in its rings
  for (const z of [-len / 2 + .3, len / 2 - .3]) car.deco(skin(HALF + 1.1, ROUND + 1.1, [z - .4, z + .4], () => C.gold, { out: true }), { mat: 'brass', shadow: false });
  for (const z of o.ribs || []) rib(car, z, z in (o.tall || {}) ? .8 : .36);
  return car;
}
// Frame round a gap in the wall; windows get a pane you can stand on.
function opening(car, h, glass) {
  const q = onSide(HALF, h.side, h.s, h.z, -.35), t = .28, bar = (w, d, x, z) => car.deco(S.box(w, 1.05, d, .08), { pos: V(x, 0, z).applyQuaternion(q.rot).add(q.pos), rot: q.rot, color: C.cream, mat: 'glaze' });
  bar(h.w + t * 2, t, 0, -h.d / 2 - t / 2); bar(h.w + t * 2, t, 0, h.d / 2 + t / 2); bar(t, h.d, -h.w / 2 - t / 2, 0); bar(t, h.d, h.w / 2 + t / 2, 0);
  if (glass) { car.deco(S.box(h.w, .12, h.d, .02), { pos: q.pos, rot: q.rot, color: C.soap, mat: 'glass', shadow: false }); for (const f of [-1 / 6, 1 / 6]) bar(.12, h.d, h.w * f, 0); bar(h.w, .12, 0, 0); }
}
// Door frame running all the way round. Low ones are a step, tall ones a hop.
export function rib(car, z, high, color = C.walnut) {
  const inner = HALF - high; car.add(tunnel(inner, max(.6, ROUND - high), .9, high + .3), { pos: [0, 0, z], visible: false, cam: false }); const face = (dir) => ringFace(inner, max(.6, ROUND - high), HALF + .1, ROUND, z + dir * .45, dir, color);
  car.deco(skin(inner, max(.6, ROUND - high), [z - .45, z - .3, z + .3, z + .45], (s, k, zz) => (abs(zz - z) < .3 ? C.gold : color)), { mat: 'glaze' }); car.deco(face(1), { mat: 'glaze' }); car.deco(face(-1), { mat: 'glaze' });
}
function ringFace(h0, r0, h1, r1, z, dir, color) {
  const A = outline(h0, r0, []), B = outline(h1, r1, []), pos = [], nor = [], col = [], c = new THREE.Color(color);
  for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, q = [A[i], B[i], B[j], A[i], B[j], A[j]]; if (dir > 0) q.reverse(); for (const p of q) { pos.push(p.x, p.y, z); nor.push(0, 0, dir); col.push(c.r, c.g, c.b); } } return geometry(pos, nor, col);
}
// Wall across the carriage with doorways on the listed sides.
export function partition(car, z, doors, o = {}) {
  const w = o.w || 3.6, h = o.h || 4.3, t = .7, H = HALF, wall = (x0, x1, y0, y1) => { if (x1 - x0 < .05 || y1 - y0 < .05) return; car.add(S.box(x1 - x0, y1 - y0, t, .05), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z], color: o.color || C.wood, mat: 'wood' }); };
  const D = [0, 1, 2, 3].map(s => (doors.includes(s) ? h : 0)); // how far each doorway reaches in from its side
  // The square is cut into a middle block, four arms and four corners; an arm is shortened or missing where a doorway is.
  const m = H - h; wall(-m, m, -m, m);
  for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x0 = sx > 0 ? w / 2 : -H, x1 = sx > 0 ? H : -w / 2, y0 = sy > 0 ? w / 2 : -H, y1 = sy > 0 ? H : -w / 2; wall(x0, x1, y0, y1); }
  if (!D[0]) wall(-w / 2, w / 2, -H, -m); if (!D[2]) wall(-w / 2, w / 2, m, H); if (!D[1]) wall(m, H, -w / 2, w / 2); if (!D[3]) wall(-H, -m, -w / 2, w / 2);
  for (const side of doors) { const q = onSide(H, side, 0, z, h / 2), bar = (bw, bh, x, y) => car.deco(S.box(bw, bh, t + .3, .08), { pos: V(x, y, 0).applyQuaternion(q.rot).add(q.pos), rot: q.rot, color: C.cream, mat: 'glaze' }); bar(.35, h, -w / 2, 0); bar(.35, h, w / 2, 0); bar(w + .35, .35, 0, h / 2); }
}

// Furniture that has come loose: slides down whatever is steepest and settles on its nearest side. Rides inside a carriage.
export function loose(L, car, o) {
  const r = o.r || .9, K = HALF - r, st = { x: o.x ?? 0, y: o.y ?? -K, vx: 0, vy: 0, a: 0 }, slip = o.slip ?? .5;
  const b = L.body({ name: 'loose', parent: car, pos: [st.x, st.y, o.z], update(b, t, dt) {
    dt = min(dt, .05); const th = car.angle, gx = -sin(th), gy = -cos(th); st.vx += gx * 26 * dt; st.vy += gy * 26 * dt; st.x += st.vx * dt; st.y += st.vy * dt; b.unsafe = true;
    const d = flat(st.x, st.y, K, max(.3, ROUND - r)); if (d > 0) { const e = .01, nx = flat(st.x + e, st.y, K, max(.3, ROUND - r)) - d, ny = flat(st.x, st.y + e, K, max(.3, ROUND - r)) - d, l = hypot(nx, ny) || 1, X = nx / l, Y = ny / l; st.x -= X * d; st.y -= Y * d; const vn = st.vx * X + st.vy * Y; if (vn > 0) { st.vx -= X * vn; st.vy -= Y * vn; }
      const gn = max(0, gx * X + gy * Y), sp = hypot(st.vx, st.vy), stop = slip * gn * 26 * dt; if (sp <= stop) st.vx = st.vy = 0; else { const k = (sp - stop) / sp * Math.exp(-.5 * dt); st.vx *= k; st.vy *= k; }
      const lie = Math.atan2(-X, Y) + PI, q = PI / 2, want = lie + Math.round((st.a - lie) / q) * q; st.a += (want - st.a) * (1 - Math.exp(-9 * dt)); }
    else st.a += (st.vx > 0 ? -1 : 1) * min(2.4, hypot(st.vx, st.vy) * .4) * dt;
    b.group.position.set(st.x, st.y, o.z); b.group.rotation.z = st.a;
  } });
  b.r = r; return b;
}
// Lamp on a chain that always hangs toward the real down, wherever its ceiling has got to.
export function lamp(L, car, side, z, o = {}) {
  const q = onSide(HALF, side, o.s || 0, z), len = o.len || 3, base = Math.atan2(-q.up.x, q.up.y); let a = base, w = 0;
  const b = L.body({ name: 'lamp', parent: car, pos: q.pos, update(b, t, dt) {
    dt = min(dt, .05); let want = PI - car.angle; want -= base; want = Math.atan2(sin(want), cos(want)); let d = a - base; const pull = -sin(d - want) * 9; w += pull * dt; w *= Math.exp(-.9 * dt); d += w * dt; const lim = 1.25; if (abs(d) > lim) { d = lim * Math.sign(d); w *= -.35; } a = base + d; b.group.rotation.z = a;
  } });
  b.group.rotation.z = base; b.unsafe = true; if (!o.grand) b.deco(S.cyl(.05, len), { pos: [0, len / 2, 0], color: C.gold, mat: 'brass' }); b.deco(S.cyl(.5, .2), { pos: [0, .08, 0], color: C.gold, mat: 'brass' });
  if (o.grand) { b.add(S.egg(1.3, .8), { pos: [0, len + .3, 0], visible: false, cam: false }); L.set('chandelier', b, { pos: [0, 0, 0], up: [0, -1, 0], scale: len / 2.4, solid: false }); }
  else { b.add(S.cone(1, .45, .8, .1), { pos: [0, len, 0], rot: [PI, 0, 0], color: o.color || '#ffd98a', mat: 'glaze', cam: false }); b.deco(S.sphere(.42), { pos: [0, len + .35, 0], color: '#fff0b0', mat: 'glow', shadow: false }); }
  L.G.view.lamps?.add?.({ body: b, pos: [0, len + .8, 0], color: '#ffc37a', radius: 10, power: o.power ?? .32, halo: .5 }); return b;
}

// ---- drums, discs and tracks ---------------------------------------------------
// Flat round slab (axis Y) with holes: { x, z, r } round or { x, z, w, d } square. Holes must not touch the rim.
export function disc(r, h, holes = []) {
  return {
    type: 'disc', r, h, R: hypot(r, h / 2),
    d(x, y, z) {
      let q = sqrt(x * x + z * z) - r; for (const o of holes) { if (o.r) q = max(q, o.r - hypot(x - o.x, z - o.z)); else { const a = abs(x - o.x) - o.w / 2, b = abs(z - o.z) - o.d / 2; q = max(q, -(a > 0 || b > 0 ? hypot(max(a, 0), max(b, 0)) : max(a, b))); } }
      const Y = abs(y) - h / 2, ox = q > 0 ? q : 0, oy = Y > 0 ? Y : 0; return min(max(q, Y), 0) + sqrt(ox * ox + oy * oy);
    },
    geo() {
      const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, PI * 2);
      for (const o of holes) { const p = new THREE.Path(); if (o.r) p.absarc(o.x, -o.z, o.r, 0, PI * 2, true); else { const a = o.w / 2, b = o.d / 2; p.moveTo(o.x - a, -o.z - b); p.lineTo(o.x - a, -o.z + b); p.lineTo(o.x + a, -o.z + b); p.lineTo(o.x + a, -o.z - b); p.closePath(); } sh.holes.push(p); }
      return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -h / 2).rotateX(-PI / 2);
    },
  };
}
// Tiled tube along Z, for drums. color(angle index, slice index) or null for a gap. out: seen from outside.
export function drumSkin(r, len, around, along, color, out = false) {
  const pos = [], nor = [], col = [], c = new THREE.Color(), k = out ? 1 : -1;
  for (let i = 0; i < around; i++) for (let j = 0; j < along; j++) { const name = color(i, j); if (!name) continue; c.set(name); const a = i / around * PI * 2, b = (i + 1) / around * PI * 2, x0 = -len / 2 + len * j / along, x1 = x0 + len / along, q = [[a, x0], [a, x1], [b, x1], [a, x0], [b, x1], [b, x0]]; if (!out) q.reverse(); for (const [t, x] of q) { pos.push(sin(t) * r, cos(t) * r, x); nor.push(sin(t) * k, cos(t) * k, 0); col.push(c.r, c.g, c.b); } }
  return geometry(pos, nor, col);
}
const LAY = [PI / 2, 0, 0], ZED = V(0, 0, 1); // LAY turns an upright shape so that its axis runs along Z
// A drum turning about its long local Z axis (o.rot points that axis elsewhere). o: { r, len, speed, pull: whether its own outward gravity is on, paddles, skin(i, j) }
export function drum(L, at, o) {
  const { r, len } = o, b = L.body({ name: 'drum', pos: at, rot: o.rot, update(b, t, dt) { b.angle += b.speed * dt; b.group.quaternion.setFromAxisAngle(ZED, b.angle).premultiply(b.homeQ); } }); b.angle = o.phase || 0; b.speed = o.speed; b.radius = r; b.group.quaternion.setFromAxisAngle(ZED, b.angle).premultiply(b.homeQ); b.r = r; b.len = len;
  b.add(S.pipe(r, len, .8), { rot: LAY, visible: false }); const n = o.around || 48, m = Math.round(len / 2);
  b.deco(drumSkin(r, len, n, m, o.skin || ((i, j) => ((i + j) & 1 ? C.chrome : '#b9cadb'))), { mat: o.mat || 'metal', shadow: false }); b.deco(drumSkin(r + .8, len, n, m, (i, j) => (j % 5 === 0 ? C.steel : i % 6 === 0 ? C.mint : C.chrome), true), { mat: 'metal', shadow: false });
  for (const x of [-len / 2, len / 2]) b.deco(S.pipe(r - .02, .7, 1.3), { pos: [0, 0, x - Math.sign(x) * .36], rot: LAY, color: o.trim || C.gold, mat: 'brass', shadow: false });
  if (o.pull) b.pull = b.gravity({ kind: 'axis', shape: S.cyl(r + .3, len), rot: LAY, priority: 2 }); return b;
}
// A pose on the inside of a drum, in its local space: z along it, a its angle (0 = top at rest), up pointing at the axis.
export function onDrum(d, z, a, lift = 0) { const up = V(-sin(a), -cos(a), 0); return { pos: V(sin(a) * (d.r - lift), cos(a) * (d.r - lift), z), up, rot: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up) }; }

// Round plate standing or lying as a solid with painted rings. Axis Y.
export function plate(body, r, t, o = {}) {
  const at = { pos: o.pos, rot: o.rot }, ink = o.ink || '#2f6fb0', white = o.color || '#f7f4ec', q = new THREE.Quaternion(); if (o.rot) q.setFromEuler(new THREE.Euler(...o.rot)); const base = V(...(o.pos || [0, 0, 0]));
  body.add(S.cyl(r, t, min(.45, t * .3)), { ...at, color: white, mat: 'glaze', surface: o.surface }); if (o.fancy) for (const side of [-1, 1]) { const up = V(0, side, 0).applyQuaternion(q); o.fancy.set('plate', body, { pos: up.clone().multiplyScalar(t / 2 - .12).add(base), up, scale: r / 2.3, trim: ink, solid: false }); }
  let k = 1; if (!o.fancy) for (const [f, c] of [[.94, ink], [.88, white], [.66, ink], [.62, white], [.3, ink], [.2, '#f2b84b']]) body.deco(S.cyl(r * f - .3, t + .03 * k++, .01), { ...at, color: c, mat: 'glaze' });
  const n = Math.round(r * 2.4); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a); body.deco(S.box(r * 1.1, t * .4, .06, .02), { pos: V(sin(a) * (r - .01), 0, cos(a) * (r - .01)).applyQuaternion(q).add(base), rot: q.clone().multiply(turn), scale: [1.6 / r, 1, 1], color: i % 2 ? ink : '#f2b84b', mat: 'glaze' }); }
}
// Smooth banked road through points, in short solid chunks. Returns { at(k) } for placing things along it (k from 0 to 1).
export function track(body, pts, o = {}) {
  const w = o.w || 8, th = o.thick || .8, rail = o.rail ?? 1.1, curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = Math.round(curve.getLength() / 2), F = [];
  for (let i = 0; i <= n; i++) { const u = i / n, c = curve.getPointAt(u), t = curve.getTangentAt(u), t2 = curve.getTangentAt(min(1, u + .02)), t1 = curve.getTangentAt(max(0, u - .02)), lat = V(0, 1, 0).cross(t).normalize(), bend = t1.cross(t2).y * (o.bank ?? .9); lat.applyAxisAngle(t, -max(-.32, min(.32, bend))); F.push({ c, t, lat, up: t.clone().cross(lat).normalize() }); }
  const step = 5; for (let i = 0; i < n; i += step) { const f = F.slice(i, min(n, i + step) + 1), mid = f[f.length >> 1].c.clone(); body.add(road(f, mid, w, th, rail, i === 0, i + step >= n), { pos: mid, visible: false, surface: o.surface }); }
  body.deco(roadGeo(F, w, th, rail, o.colors || [C.chrome, C.mint, C.gold]), { mat: 'glaze' });
  return { len: n * 2, frames: F, at: (k, s = 0, lift = 0) => { const f = F[Math.round(max(0, min(1, k)) * n)]; return f.c.clone().addScaledVector(f.lat, s).addScaledVector(f.up, lift); }, dir: k => F[Math.round(k * n)].t.clone() };
}
function road(F, mid, w, th, rail, first, last) {
  const f = F.map(q => ({ x: q.c.x - mid.x, y: q.c.y - mid.y, z: q.c.z - mid.z, l: q.lat, u: q.up })), box2 = (u, v, cu, cv, a, b) => { const X = abs(u - cu) - a, Y = abs(v - cv) - b; return min(max(X, Y), 0) + hypot(max(X, 0), max(Y, 0)); };
  return {
    type: 'road', R: max(...f.map(p => hypot(p.x, p.y, p.z))) + w / 2 + 2, geo: () => new THREE.BufferGeometry(),
    d(x, y, z) {
      let best = Infinity, bi = 0, bt = 0, end = 0; for (let i = 0; i < f.length - 1; i++) { const a = f[i], b = f[i + 1], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, raw = ((x - a.x) * ex + (y - a.y) * ey + (z - a.z) * ez) / (ex * ex + ey * ey + ez * ez), t = min(1, max(0, raw)), q = hypot(x - a.x - ex * t, y - a.y - ey * t, z - a.z - ez * t); if (q < best) { best = q; bi = i; bt = t; end = (raw - t) * hypot(ex, ey, ez); } }
      const a = f[bi], b = f[bi + 1], k = 1 - bt, px = x - a.x * k - b.x * bt, py = y - a.y * k - b.y * bt, pz = z - a.z * k - b.z * bt, u = px * (a.l.x * k + b.l.x * bt) + py * (a.l.y * k + b.l.y * bt) + pz * (a.l.z * k + b.l.z * bt), v = px * (a.u.x * k + b.u.x * bt) + py * (a.u.y * k + b.u.y * bt) + pz * (a.u.z * k + b.u.z * bt);
      const d = min(box2(u, v, 0, -th / 2, w / 2 + .5, th / 2), rail ? min(box2(u, v, w / 2 + .25, rail / 2 - th / 2, .25, (rail + th) / 2), box2(u, v, -w / 2 - .25, rail / 2 - th / 2, .25, (rail + th) / 2)) : Infinity); return end && d < abs(end) ? (d > 0 ? hypot(d, end) : abs(end)) : d;
    },
  };
}
function roadGeo(F, w, th, rail, [a, b, trim]) {
  const pos = [], nor = [], col = [], c = new THREE.Color(), W = w / 2, prof = [[-W - .5, -th], [-W - .5, rail], [-W, rail], [-W, 0], [-W * .55, 0], [-.35, 0], [.35, 0], [W * .55, 0], [W, 0], [W, rail], [W + .5, rail], [W + .5, -th]], p = V(), q = V();
  for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < prof.length; j++) { const A = prof[j], B = prof[(j + 1) % prof.length], du = B[0] - A[0], dv = B[1] - A[1], l = hypot(du, dv) || 1; c.set(j === 5 ? (i % 4 < 2 ? '#ffffff' : a) : j > 2 && j < 8 ? (i % 2 ? a : b) : trim); for (const [f, P] of [[F[i], A], [F[i + 1], A], [F[i + 1], B], [F[i], A], [F[i + 1], B], [F[i], B]]) { p.copy(f.c).addScaledVector(f.lat, P[0]).addScaledVector(f.up, P[1]); q.set(0, 0, 0).addScaledVector(f.lat, -dv / l).addScaledVector(f.up, du / l); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); col.push(c.r, c.g, c.b); } }
  return geometry(pos, nor, col);
}

// ---- moving air and water --------------------------------------------------------
const tmp = V(), tmp2 = V();
// Column of steam that carries the hero up. at is its foot; o: { r, h, lift, on(time) -> bool }
export function steam(L, at, o = {}) {
  const r = o.r || 2, h = o.h || 14, lift = o.lift || 11, base = V(...at), G = L.G; L.every((dt, time) => {
    const p = G.p, live = o.on ? o.on(time) : true, near = p.pos.distanceToSquared(base) < 90 * 90; if (live && near) for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const a = Math.random() * 6.28, q = sqrt(Math.random()) * r * .8; tmp.set(base.x + cos(a) * q, base.y + Math.random() * h * .5, base.z + sin(a) * q); G.fx.add(tmp, tmp2.set(0, lift * .9, 0), i ? '#bfeeff' : '#ffffff', 1.1, h / lift * .8, { drag: .2 }); }
    if (!live || p.mode !== 'walk' || (p.grounded && p.ground?.body.name === 'arm')) return; const y = p.pos.y - base.y; if (y < -.5 || y > h || hypot(p.pos.x - base.x, p.pos.z - base.z) > r + .3) return; if (p.grounded && y < 1) p.leave(); const c = p.vel.y, want = lift * min(1, (h - y) / 3 + .25); if (c < want) { p.vel.y += (want - c) * (1 - Math.exp(-6 * dt)); p.slam = 0; p.hops = 0; }
  });
}
// Soap bubble that drifts round a loop and carries whoever floats into it, until they jump out. path: list of points.
export function bubble(L, path, o = {}) {
  const r = o.r || 2, curve = new THREE.CatmullRomCurve3(path.map(p => V(...p)), !!o.loop), len = curve.getLength(), G = L.G, b = L.body({ name: 'bubble', pos: path[0], dynamic: true }), v = V(), was = V(...path[0]); b.deco(S.sphere(r), { color: o.color || '#d6f6ff', mat: 'glass', shadow: false }); let k = o.phase || 0, held = false, rest = 0;
  L.every((dt, time) => {
    const p = G.p, speed = o.speed || 4; rest -= dt; if (o.loop) k = (k + speed * dt / len) % 1; else if (held) k = min(1, k + speed * dt / len); else k = max(0, k - speed * 1.5 * dt / len);
    curve.getPointAt(k, v); b.group.position.copy(v); b.group.scale.setScalar(1 + sin(time * 2.3 + r) * .03); if (dt <= 0) return; tmp.copy(v).sub(was).divideScalar(dt); was.copy(v); p.heart(tmp2); const d = tmp2.distanceTo(v), was2 = held; held = p.mode === 'walk' && !p.dead && rest <= 0 && d < r + (held ? .8 : 0);
    if (held && was2 && input.hit.jump) { held = false; rest = 2.5; p.vel.addScaledVector(p.up, 7); G.emit('pop', v); G.fx.burst(v, { color: '#d6f6ff', n: 24, speed: 6 }); }
    if (held) { if (!was2) { G.emit('bounce', v); G.fx.burst(v, { color: '#d6f6ff', n: 16, speed: 4 }); } tmp2.subVectors(v, tmp2).multiplyScalar(5); p.vel.lerp(tmp.add(tmp2), 1 - Math.exp(-7 * dt)); if (!o.loop && k >= 1) { held = false; rest = 3; G.emit('pop', v); G.fx.burst(v, { color: ['#ffffff', '#bfeeff', '#f7c8ff'], n: 40, speed: 7 }); p.vel.copy(curve.getTangentAt(1, tmp)).multiplyScalar(o.fling || 9); } }
  }); return b;
}

// ---- dressing -------------------------------------------------------------------
const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * .7));
// Floor of glazed tiles with a bright edge. pos is the middle of its top.
export function tiled(L, body, [x, y, z], [w, h, d], o = {}) {
  const t = o.tile || 2, nx = max(1, Math.round((w - .8) / t)), nz = max(1, Math.round((d - .8) / t)), tw = (w - .8) / nx, td = (d - .8) / nz, cs = o.colors || [C.foam, '#bfe9e2'];
  body.add(S.box(w, h, d, .2), { pos: [x, y - h / 2 - .02, z], color: o.edge || C.gold, mat: o.edgeMat || 'glaze' });
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) body.deco(block(tw - .07, .1, td - .07, .035), { pos: [x - (w - .8) / 2 + tw * (i + .5), y - .045, z - (d - .8) / 2 + td * (j + .5)], color: o.pattern ? o.pattern(i, j, nx, nz) : cs[(i + j) % cs.length], mat: 'glaze' });
}
// A heap of soap foam.
export function foam(L, body, [x, y, z], size = 3, n = 9) { for (let i = 0; i < n; i++) { const a = L.rnd() * 6.28, q = sqrt(L.rnd()) * size, r = size * (.28 + L.rnd() * .3) * (1.15 - q / size * .5); body.deco(ball(r, 14), { pos: [x + cos(a) * q, y + r * .25 - .1, z + sin(a) * q], color: L.pick(['#ffffff', '#f1fbff', '#e3f6ff', '#fbeefc']), mat: 'glaze', shadow: false }); } }
// A pose on a side wall of a carriage as if hung there: x along the corridor, y up at rest, z out into the room.
function onWall(side, y, z, lift = 0) { const n = V(side === 1 ? -1 : 1, 0, 0), x = V(0, 1, 0).cross(n), m = new THREE.Matrix4().makeBasis(x, V(0, 1, 0), n); return { pos: V((HALF - lift) * -n.x, y, z), rot: new THREE.Quaternion().setFromRotationMatrix(m), turn: side === 1 ? -PI / 2 : PI / 2 }; }
const hang = (car, q) => (geo, p, color, mat = 'glaze', rot = null, scale = 1) => car.deco(geo, { pos: V(...p).applyQuaternion(q.rot).add(q.pos), rot: rot ? q.rot.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))) : q.rot, color, mat, scale });

const DOORS = ['#c8536b', '#2f6fb0', '#e0953a', '#6d4a9e', '#3f8f5a'];
function classDoor(car, words, side, z, o) {
  const q = onWall(side, -5, z), put = hang(car, q), col = o.color || DOORS[(o.text || '').length % 5]; put(block(3.5, 6.1, .3, .1), [0, 2.9, .05], C.walnut, 'wood'); put(block(2.8, 5.5, .3, .08), [0, 2.75, .16], col);
  for (const [x, y, w, h] of [[-.62, 1.5, .95, 1.7], [.62, 1.5, .95, 1.7]]) { put(block(w, h, .12, .05), [x, y, .33], '#ffffff', 'glaze'); put(block(w - .18, h - .18, .12, .04), [x, y, .36], col); } put(block(2, 1.7, .1, .05), [0, 3.9, .32], C.gold, 'brass'); put(block(1.75, 1.45, .1, .04), [0, 3.9, .35], '#bfeeff', 'glow'); put(block(.1, 1.45, .1, .03), [0, 3.9, .4], C.gold, 'brass');
  put(ball(.2), [1.12, 2.55, .48], C.gold, 'brass'); put(block(3.9, .4, .6, .12), [0, 6.1, .16], C.gold, 'brass'); if (o.text) { const at = V(0, 6.95, .22).applyQuaternion(q.rot).add(q.pos); words.add(car, { text: o.text, small: o.small, pos: at.toArray(), rot: q.rot, w: 3, h: 1.3, bg: '#fff3d6', ink: '#7a2436' }); }
}
const FACES = [['#f3c9a0', '#6d4a9e', '#33264f'], ['#d9a06a', '#c8536b', '#fff1d6'], ['#e8d9c0', '#2f6fb0', '#8a4b2a'], ['#fff1d6', '#3f8f5a', '#e2a63a']];
// Past headteachers, in oils. They follow you with their eyes, and lately with the rest of them too.
function portrait(car, side, z, i = 0) {
  const put = hang(car, onWall(side, .9, z)), [skin_, coat, hat] = FACES[i % 4]; put(block(2.6, 3.2, .3, .12), [0, 0, .1], C.gold, 'brass'); put(block(2.1, 2.7, .2, .05), [0, 0, .2], i % 2 ? '#3b5a4a' : '#5a3b52', 'toy');
  put(ball(1), [0, -1, .3], coat, 'cloth', null, [.85, .62, .16]); put(ball(1), [0, .05, .34], skin_, 'toy', null, [.52, .62, .16]); for (const x of [-.18, .18]) { put(ball(.13), [x, .15, .48], '#ffffff', 'glaze'); put(ball(.07), [x, .15, .59], '#20152e', 'glaze'); }
  put(ball(.12), [0, -.05, .52], '#e8836a', 'toy'); if (i % 2) { put(new THREE.CylinderGeometry(.38, .44, .6, 16), [0, .82, .36], hat, 'cloth', null, [1, 1, .4]); put(new THREE.CylinderGeometry(.72, .72, .1, 16), [0, .54, .36], hat, 'cloth', null, [1, 1, .4]); } else { put(ball(1), [0, .5, .33], hat, 'cloth', null, [.6, .36, .15]); put(new THREE.TorusGeometry(.17, .03, 6, 16), [.18, .15, .6], C.gold, 'brass'); } put(ball(1), [0, -.32, .47], hat, 'cloth', null, [.3, .08, .06]);
}
function pigeonholes(L, car, side, z) {
  const q = onWall(side, -1, z), put = hang(car, q), W = 5.4, H = 4.6, nx = 6, ny = 5; car.add(S.box(W, H, .9, .06), { pos: V(0, 0, .3).applyQuaternion(q.rot).add(q.pos), rot: q.rot, visible: false }); put(block(W, H, .2, .04), [0, 0, .1], C.walnut, 'wood');
  for (let i = 0; i <= nx; i++) put(block(.12, H, .7, .03), [(i / nx - .5) * (W - .1), 0, .4], C.oak, 'wood'); for (let j = 0; j <= ny; j++) put(block(W, .12, .7, .03), [0, (j / ny - .5) * (H - .1), .4], C.oak, 'wood');
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (L.rnd() < .72) put(block(.62, .14 + L.rnd() * .4, .5, .03), [((i + .5) / nx - .5) * W, ((j + .12 + L.rnd() * .2) / ny - .5) * H + .12, .42], L.pick(['#fff6e0', '#f7d38a', '#bfe0ff', '#ffc4cf', C.cream]), 'toy');
}
function lockers(L, car, side, z, count = 4) { const s = side === 1 ? 1 : -1; for (let i = 0; i < count; i++) L.set('locker', car, { pos: [s * (HALF - .72), -HALF + .1, z + (i - (count - 1) / 2) * 1.5], turn: side === 1 ? -PI / 2 : PI / 2, scale: 1.7, color: ['#3f8fc4', '#2f9a86'][i % 2], open: i === 2 }); }
// Furnishes a carriage. plan: [[kind, side, z, options]]
export function furnish(L, car, words, plan) {
  for (const [kind, side, z, o = {}] of plan) { if (kind === 'door') classDoor(car, words, side, z, o); else if (kind === 'face') portrait(car, side, z, o.i || 0); else if (kind === 'post') pigeonholes(L, car, side, z); else if (kind === 'lockers') lockers(L, car, side, z, o.count); else if (kind === 'sign') { const q = onWall(side, o.y ?? 1.4, z, .06); words.add(car, { w: 3.4, h: 1.7, ...o, pos: q.pos.toArray(), rot: q.rot }); } }
  // panelled dado along both walls, plaster roses on the ceiling, and a sill of brass studs
  for (const side of [1, 3]) for (let z = -car.len / 2 + 1.6; z < car.len / 2 - 1; z += 1.9) { if (plan.some(p => (p[0] === 'door' || p[0] === 'post' || p[0] === 'lockers') && p[1] === side && abs(p[2] - z) < (p[0] === 'door' ? 2.6 : 4))) continue; const put = hang(car, onWall(side, -2.75, z)); put(block(1.6, 1.7, .16, .06), [0, 0, .03], C.oak, 'wood'); put(block(1.15, 1.25, .16, .05), [0, 0, .08], C.wood, 'wood'); }
  for (let z = -car.len / 2 + 3.5; z < car.len / 2 - 2; z += 7) { car.deco(new THREE.TorusGeometry(1.1, .12, 8, 32), { pos: [0, HALF - .02, z], rot: [PI / 2, 0, 0], color: '#fff6e0', mat: 'glaze' }); car.deco(new THREE.TorusGeometry(.6, .1, 8, 24), { pos: [0, HALF - .02, z], rot: [PI / 2, 0, 0], color: C.gold, mat: 'brass' }); }
}
// Bricks, chimneys and gutters on the outside of a carriage, so that from afar it is plainly a slice of school.
export function outside(L, car, words, text) {
  const O = HALF + .7, len = car.len; for (const z of [-len * .28, len * .24]) { car.deco(block(1.7, 2.6, 1.5, .08), { pos: [z > 0 ? 2.4 : -2.4, O + 1.2, z], color: C.brick, mat: 'stone' }); car.deco(block(2, .3, 1.8, .08), { pos: [z > 0 ? 2.4 : -2.4, O + 2.5, z], color: C.cream, mat: 'stone' }); for (const x of [-.4, .4]) car.deco(new THREE.CylinderGeometry(.24, .32, .9, 12), { pos: [(z > 0 ? 2.4 : -2.4) + x, O + 3, z], color: '#d9824f', mat: 'stone' }); }
  for (const s of [-1, 1]) { car.deco(block(.4, .4, len - .4, .1), { pos: [s * (O - .1), O - 1.2, 0], color: C.cream, mat: 'glaze' }); for (let z = -len / 2 + 2; z < len / 2; z += 3.4) for (const y of [-3.6, 3.2]) car.deco(block(.14, .5, 1.1, .05), { pos: [s * (O + .02), y, z], color: C.cream, mat: 'stone' }); if (text) words.add(car, { text, pos: [s * (O + .12), -1.7, 0], rot: [0, s * PI / 2, 0], w: 9, h: 2.6, bg: '#2f5f8a', ink: '#fff3d6' }); }
}
// Standing ring that a carriage or drum turns in. Axis along Z unless rot is given.
export function bearing(body, pos, r, o = {}) { body.deco(S.pipe(r, o.w || 1.2, .7), { pos, rot: o.rot || LAY, color: C.chrome, mat: 'metal' }); const n = 14, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || LAY))); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; body.deco(new THREE.CylinderGeometry(.28, .28, (o.w || 1.2) + .3, 10), { pos: V(cos(a) * (r + .35), 0, sin(a) * (r + .35)).applyQuaternion(q).add(V(...pos)), rot: q, color: C.gold, mat: 'brass' }); } }
// Rows of drain holes painted round the inside of a drum.
export function pierce(d, rows, around, r = .32, color = '#2c5872') { const g = new THREE.CircleGeometry(r, 12); for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) { const q = onDrum(d, (j + .5) / rows * d.len - d.len / 2, (i + (j % 2) * .5) / around * PI * 2, .02); d.deco(g, { pos: q.pos, rot: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), q.up), color, mat: 'toy', shadow: false }); } }

// A lost teaspoon: citizen of the filter. Bobs, and turns to look at the hero.
export function teaspoon(L, at, o = {}) {
  const k = o.scale || 1, b = L.body({ name: 'teaspoon', pos: at, update(b, t, dt) { const p = L.G.p; b.group.position.y = at[1] + abs(sin(t * 3 + at[0])) * .16 * k; if (p) { const want = Math.atan2(p.pos.x - at[0], p.pos.z - at[2]); b.face += Math.atan2(sin(want - b.face), cos(want - b.face)) * (1 - Math.exp(-4 * dt)); b.group.rotation.set(0, b.face, sin(t * 2.2 + at[2]) * .09); } } }), metal = o.color || '#d6e1ea'; b.face = 0;
  b.deco(ball(1, 20), { pos: [0, 1.75 * k, 0], scale: [.42 * k, .58 * k, .2 * k], color: metal, mat: 'metal' }); b.deco(new THREE.CapsuleGeometry(.07 * k, 1.05 * k, 6, 10), { pos: [0, .68 * k, 0], color: metal, mat: 'metal' }); b.deco(ball(.16 * k), { pos: [0, .12 * k, 0], scale: [1.4, .6, 1], color: metal, mat: 'metal' });
  for (const s of [-1, 1]) { b.deco(ball(.12 * k), { pos: [s * .15 * k, 1.85 * k, .19 * k], color: '#ffffff', mat: 'glaze' }); b.deco(ball(.06 * k), { pos: [s * .15 * k, 1.85 * k, .29 * k], color: '#20152e', mat: 'glaze' }); } b.deco(new THREE.TorusGeometry(.12 * k, .025 * k, 6, 12, PI), { pos: [0, 1.6 * k, .2 * k], rot: [0, 0, o.sad ? 0 : PI], color: '#5a2a3a', mat: 'toy' });
  if (o.hat) { b.deco(new THREE.ConeGeometry(.3 * k, .5 * k, 14), { pos: [0, 2.5 * k, 0], color: o.hat, mat: 'cloth' }); b.deco(ball(.09 * k), { pos: [0, 2.78 * k, 0], color: '#fff3d6', mat: 'cloth' }); } return b;
}
// Footholds in the cutlery basket: the bowl of a spoon, or a fork held flat, with its handle hooked over the wall.
export function cutleryStep(body, kind, [x, y, z], turn, color) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn), put = (g, p, mat = 'metal', scale = 1, rot = null) => body.deco(g, { pos: V(...p).applyQuaternion(q).add(V(x, y, z)), rot: rot ? q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))) : q, color, mat, scale });
  body.add(S.box(4.6, .5, 4.6, .25), { pos: [x, y - .25, z], rot: q, visible: false }); if (kind === 'spoon') { put(ball(1, 28), [0, -.3, 0], 'metal', [2.5, .36, 2.6]); put(ball(1, 28), [0, -.17, 0], 'glaze', [1.95, .2, 2.1]); }
  else if (kind === 'fork') { for (let i = 0; i < 4; i++) put(new THREE.CapsuleGeometry(.32, 2.9, 6, 12), [-1.6 + i * 1.07, -.26, -.5], 'metal', 1, [PI / 2, 0, 0]); put(block(4.3, .5, 1.7, .24), [0, -.26, 1.2]); } else { put(block(4.6, .5, 4.6, .22), [0, -.25, 0], 'glaze'); }
  put(new THREE.CapsuleGeometry(.24, 9, 6, 12), [0, 4, 2.5], kind === 'sponge' ? 'glaze' : 'metal', 1, [.06, 0, 0]);
}
// The tub: chrome walls, rails, the giant door, and last night's crockery looming in the haze.
export function tub(L, words) {
  const b = L.body({ name: 'tub', pos: [0, -20, 80] }), H = 150, cuts = [], len = 460; for (let k = -90; k <= 90; k += 30) cuts.push(k - .7, k + .7); const zs = []; for (let z = -len / 2; z <= len / 2; z += 46) zs.push(z - .7, z + .7);
  b.deco(skin(H, 50, zs, (side, s, z, i) => { const seam = (side >= 0 && abs(((s + 105) % 30) - 15) < .71) || abs(((z + len / 2 + 23) % 46) - 23) < .71; return seam ? '#4f8299' : side < 0 ? '#a5cddb' : (floor((s + 200) / 30) + floor((z + 500) / 46)) % 2 ? '#8fbccd' : '#9cc8d8'; }, { cuts }), { mat: 'metal', shadow: false });
  for (const s of [-1, 1]) { b.deco(new THREE.PlaneGeometry(H * 2, H * 2), { pos: [0, 0, s * len / 2], rot: [0, s > 0 ? PI : 0, 0], color: '#86b6c8', mat: 'metal', shadow: false }); for (const y of [30, 78]) for (const k of [0, 1]) b.deco(new THREE.CylinderGeometry(2.4, 2.4, len, 14), { pos: [s * (H - 7 - k), y + k * 7, 0], rot: [PI / 2, 0, 0], color: k ? '#e6f4fa' : '#5f8ba0', mat: 'metal', shadow: false }); }
  // the door, with its drawer and its rules
  const z = -len / 2 + 4; b.deco(S.box(190, 170, 8, 6), { pos: [0, 55, z], color: C.mint, mat: 'glaze', shadow: false }); b.deco(S.box(164, 60, 6, 5), { pos: [0, 88, z + 4], color: '#c9f0e4', mat: 'glaze', shadow: false }); words.add(b, { text: 'DO NOT OPEN\nDURING LESSONS', small: 'or during water', pos: [0, 90, z + 7.6], w: 110, h: 46, bg: '#fff3d6', ink: '#1f6b78' });
  for (const x of [-52, 0, 52]) { b.deco(new THREE.CylinderGeometry(15, 16, 6, 40), { pos: [x, 30, z + 6], rot: [PI / 2, 0, 0], color: x ? C.chrome : '#ffcf5a', mat: 'metal', shadow: false }); b.deco(block(3, 24, 3, 1), { pos: [x, 30, z + 10], rot: [0, 0, x * .03], color: '#33506a', mat: 'glaze', shadow: false }); }
  // the drying fan at the far end
  b.deco(new THREE.TorusGeometry(48, 5, 12, 60), { pos: [0, 60, len / 2 - 3], color: C.gold, mat: 'brass', shadow: false }); for (let i = 0; i < 7; i++) b.deco(new THREE.TorusGeometry(7 + i * 6, .9, 6, 48), { pos: [0, 60, len / 2 - 3], color: '#e6f4fa', mat: 'metal', shadow: false });
  // big quiet shapes in the haze
  for (const [n, x, y, zz, k, up, c] of [['plate', 134, 14, -40, 13, [-1, .12, .25]], ['plate', 134, 14, -10, 13, [-1, .12, .25]], ['plate', 134, 14, 20, 13, [-1, .12, .25]], ['plate', 134, 14, 50, 13, [-1, .12, .25]], ['teacup', -112, 74, -30, 17, [0, -1, 0]], ['teacup', -112, 74, 40, 17, [0, -1, 0]], ['teapot', 112, 70, 130, 17, [.2, 1, 0]], ['fork', -118, -12, 150, 26, [1, 0, 0]], ['whiskbig', 90, -14, 175, 24, [.2, 1, .1]], ['stockpot', -40, -14, 205, 26, [0, 1, 0]], ['teacup', 60, -8, -125, 18, [.3, 1, 0]]]) L.set(n, b, { pos: [x, y, zz], up, scale: k, color: c, solid: false });
}
