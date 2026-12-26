// Building kit for the Department of Stairs: a "turtle" that lays walkways through space. It knows which way is up for the
// walker, so flights, landings, curls and edges always join, the carpet always has the colour of its gravity,
// and the trail it leaves behind is used for buttons, commuters and the test route.
//
//   const w = new Way(L, body, { p: [0, 0, 0], f: [0, 0, 1], u: [0, 1, 0] });
//   w.flat(6).stairs(20).curl(4).turn('L').over(3).stairs(12, -1);
//
// flat(len)        level walkway            stairs(n, 1 | -1)  n steps up or down
// curl(r)          floor bends up into a wall, and the wall becomes the floor
// over(r)          walk over a rounded edge onto the face beyond it
// turn('L' | 'R')  square landing with a corner in it
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), vec = p => (p.isVector3 ? p.clone() : V(...p)), { abs, max, min, hypot } = Math;
export const RISE = .3, RUN = .6, THICK = 1, TALL = 7.5;
const SLOPE = RISE / RUN, LEAN = Math.atan(SLOPE);

// One colour per direction of down, used for carpets, doors, signs and lamps alike.
export const DOWN = {
  '-y': { name: 'red', color: '#b3152f', dark: '#650c24' }, '+y': { name: 'blue', color: '#1f78d6', dark: '#153f88' },
  '+x': { name: 'yellow', color: '#dcb600', dark: '#846000' }, '-x': { name: 'green', color: '#1c9257', dark: '#0e5236' },
  '+z': { name: 'purple', color: '#7a3fc8', dark: '#41207a' }, '-z': { name: 'orange', color: '#ce6c00', dark: '#7c3400' },
};
export const STONE = '#ece2d2', SHADE = '#a88a86', BRASS = '#e2a83c', WOOD = '#8a4f33';
export function downOf(u) { const a = [u.x, u.y, u.z], i = [0, 1, 2].reduce((m, k) => (abs(a[k]) > abs(a[m]) ? k : m), 0); return DOWN[(a[i] > 0 ? '-' : '+') + 'xyz'[i]]; }

// ---- shapes ------------------------------------------------------------------
// A plain box mesh, much lighter than a rounded one. For the thousands of small parts.
export const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rod = (r, h, n = 5) => new THREE.CylinderGeometry(r, r, h, n);
// A box that leans: its floor climbs by `slope` along Z.
export function lean(w, h, d, slope) { const b = S.box(w, h, d, .01), k = 1 / hypot(1, slope); return { type: 'lean', R: hypot(w, h + abs(slope) * d, d) / 2, d: (x, y, z) => b.d(x, y - max(-d / 2, min(d / 2, z)) * slope, z) * k, geo: b.geo }; }
// Quarter of a ring, axis X, from straight below (or above, for side = 1) the axis round to +Z.
export function arc(w, r0, r1, side = -1) {
  const mid = (r0 + r1) / 2, half = (r1 - r0) / 2;
  return { type: 'arc', R: hypot(w / 2, r1), d: (x, y, z) => { const q = hypot(y, z), A = max(abs(q - mid) - half, abs(x) - w / 2), Y = y * side; return Y >= -.001 && z >= -.001 ? A : max(A, -Y, -z); }, geo: () => arcGeo(w, r0, r1, side) };
}
function arcGeo(w, r0, r1, side, n = 12) {
  const P = [], N = [], I = [], at = (x, r, t) => [x, side * Math.cos(t) * r, Math.sin(t) * r];
  const quad = (a, b, c, d, na, nb, nc, nd) => { const i = P.length / 3; P.push(...a, ...b, ...c, ...d); N.push(...na, ...nb, ...nc, ...nd); const e = V(...b).sub(V(...a)), f = V(...c).sub(V(...a)); if (e.cross(f).dot(V(...na)) > 0) I.push(i, i + 1, i + 2, i, i + 2, i + 3); else I.push(i, i + 2, i + 1, i, i + 3, i + 2); };
  for (let k = 0; k < n; k++) {
    const t = k / n * Math.PI / 2, s = (k + 1) / n * Math.PI / 2; for (const [r, g] of [[r1, 1], [r0, -1]]) if (r > .01) quad(at(-w / 2, r, t), at(w / 2, r, t), at(w / 2, r, s), at(-w / 2, r, s), at(0, g, t), at(0, g, t), at(0, g, s), at(0, g, s));
    for (const x of [-1, 1]) quad(at(x * w / 2, r0, t), at(x * w / 2, r1, t), at(x * w / 2, r1, s), at(x * w / 2, r0, s), [x, 0, 0], [x, 0, 0], [x, 0, 0], [x, 0, 0]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); return g;
}

// ---- the turtle ------------------------------------------------------------------
export class Way {
  // o: { p, f, u: starting pose in the body's space, w: width, color: carpet if not the usual one, rails: true,
  //      guard: how high the handrails stop people (more than they look, where a hop over the side would be no fun) }
  constructor(L, body, o = {}) { this.L = L; this.body = body; this.p = vec(o.p || [0, 0, 0]); this.f = vec(o.f || [0, 0, 1]); this.u = vec(o.u || [0, 1, 0]); this.w = o.w || 5; this.rails = o.rails !== false; this.pull = o.pull !== false; this.solid = o.solid !== false; this.fixed = o.color; this.guard = o.guard || 1.1; this.trail = [{ p: this.p.clone(), u: this.u.clone(), f: this.f.clone() }]; this.pose(); }
  pose() { this.r = V().crossVectors(this.f, this.u); this.q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(this.u, this.f), this.u, this.f)); this.paint = this.fixed || downOf(this.u); return this; }
  // A point right, above and ahead of the turtle.
  at(r, y, z) { return this.p.clone().addScaledVector(this.r, r).addScaledVector(this.u, y).addScaledVector(this.f, z); }
  spin(x, y = 0, z = 0) { return this.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))); }
  add(shape, r, y, z, o = {}) { return this.body.add(shape, { pos: this.at(r, y, z), rot: o.turn || this.q, solid: this.solid, ...o }); }
  deco(shape, r, y, z, o = {}) { this.body.deco(shape, { pos: this.at(r, y, z), rot: o.turn || this.q, ...o }); return this; }
  // Set dressing standing here, facing `face` radians to the left of straight ahead.
  set(name, r, z, o = {}) { const base = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), this.u), f = this.f.clone().applyAxisAngle(this.u, o.face || 0).applyQuaternion(base.invert()); this.L.set(name, this.body, { ...o, pos: this.at(r, o.y || 0, z), up: this.u.toArray(), turn: Math.atan2(f.x, f.z) }); return this; }
  field(shape, y, z, o = {}) { if (this.pull) this.body.gravity({ kind: 'dir', shape, pos: this.at(0, y, z), rot: this.q, ...o }); }
  step(p, f, u) { this.p.copy(p); if (f) this.f.copy(f); if (u) this.u.copy(u); this.pose(); this.trail.push({ p: this.p.clone(), u: this.u.clone(), f: this.f.clone() }); return this; }
  here() { return { p: this.p.clone(), f: this.f.clone(), u: this.u.clone(), r: this.r.clone() }; }

  flat(len, o = {}) {
    const w = o.w || this.w; this.slab(w, len, 0, len / 2); if (o.carpet !== false) this.carpet(len, 0, len / 2, o.runner || this.w * .62); const R = o.rails ?? this.rails; if (R) for (const s of [-1, 1]) if (R === true || R === s) this.rail(s * (w / 2 - .22), 0, len);
    this.field(S.box(w + 1.6, TALL + 1, len + .02, .01), TALL / 2 - .5, len / 2); return this.step(this.at(0, 0, len));
  }
  slab(w, len, r, z) { this.add(S.box(w, THICK, len, .06), r, -THICK / 2, z, { color: STONE, mat: 'stone' }); this.deco(block(w - .7, .22, len - .5), r, -THICK - .1, z, { color: SHADE, mat: 'stone' }); }
  carpet(len, r, z, w) { this.deco(block(w, .05, len), r, .012, z, { color: this.paint.color, mat: 'cloth', shadow: false }); for (const s of [-1, 1]) this.deco(block(.12, .06, len), r + s * (w / 2 - .18), .016, z, { color: BRASS, mat: 'brass', shadow: false }); }
  // Handrail on slim posts. x is how far to the right.
  rail(x, z0, z1, slope = 0) {
    const len = z1 - z0, n = max(1, Math.round(len / 1.2)), y = z => z * slope, tilt = this.spin(-Math.atan(slope)), L = len * hypot(1, slope), m = (z0 + z1) / 2;
    this.deco(block(.17, .13, L), x, 1.02 + y(m), m, { turn: tilt, color: WOOD, mat: 'wood' }); this.deco(block(.07, .06, L), x, .3 + y(m), m, { turn: tilt, color: BRASS, mat: 'brass' });
    for (let i = 0; i <= n; i++) { const z = z0 + .12 + (len - .24) * i / n; this.deco(rod(.045, .98), x, .5 + y(z), z, { color: BRASS, mat: 'brass' }); }
    if (this.solid) this.body.add(slope ? lean(.24, this.guard, len, slope) : S.box(.24, this.guard, len, .05), { pos: this.at(x, this.guard / 2 + y(m), m), rot: this.q, visible: false, cam: false });
  }
  post(x, z, h = 1.25) { this.add(S.box(.42, h, .42, .06), x, h / 2, z, { color: STONE, mat: 'stone', cam: false }); this.deco(new THREE.SphereGeometry(.24, 10, 7), x, h + .16, z, { color: BRASS, mat: 'brass' }); return this; }

  stairs(n, up = 1, o = {}) {
    const w = o.w || this.w, len = n * RUN, high = n * RISE * up, L = hypot(len, high), tilt = this.spin(-LEAN * up), k = up * SLOPE, sink = THICK / 2 / Math.cos(LEAN);
    this.add(S.box(w - .3, THICK, L, .02), 0, high / 2 - sink, len / 2, { turn: tilt, color: SHADE, mat: 'stone', visible: false, surface: o.surface });
    this.deco(block(w - .5, .7, L), 0, high / 2 - sink - .28, len / 2, { turn: tilt, color: SHADE, mat: 'stone' });
    if (o.tread !== false) this.treads(n, up, w);
    for (const s of [-1, 1]) this.deco(block(.3, .95, L + .1), s * (w / 2 - .1), high / 2 - .32, len / 2, { turn: tilt, color: STONE, mat: 'stone' });
    const R = o.rails ?? this.rails; if (R) for (const s of [-1, 1]) if (R === true || R === s) this.rail(s * (w / 2 - .12), 0, len, k);
    this.field(lean(w + 1.6, TALL + 1, len + .02, k), high / 2 + TALL / 2 - .5, len / 2); return this.step(this.at(0, high, len));
  }
  // Tread tops wander half a step above and below the smooth slope the feet use.
  treads(n, up = 1, w = this.w) { for (let i = 0; i < n; i++) { const y = (up > 0 ? i + .5 : -i - .5) * RISE, z = (i + .5) * RUN; this.deco(block(w - .1, .62, RUN), 0, y - .31, z, { color: STONE, mat: 'stone' }); this.deco(block(this.w * .62, .05, RUN + .02), 0, y + .012, z, { color: this.paint.color, mat: 'cloth', shadow: false }); const e = up > 0 ? z - RUN / 2 : z + RUN / 2; this.deco(block(this.w * .62, .3, .04), 0, y - .15, e, { color: this.paint.dark, mat: 'cloth', shadow: false }); this.deco(block(this.w * .66, .045, .07), 0, y + .02, e, { color: BRASS, mat: 'brass', shadow: false }); } return this; }
  // A hole to jump over. The pull carries on across it.
  gap(len) { this.field(S.box(this.w + 1.6, TALL + 4, len + .02, .01), TALL / 2 - 2, len / 2); this.trail.at(-1).gap = true; return this.step(this.at(0, 0, len)); }
  // The floor bends up in front of you.
  curl(r = 4, o = {}) { return this.bend(r, 1, o); }
  // The floor bends away below you.
  over(r = 3, o = {}) { return this.bend(r, -1, o); }
  bend(r, up, o) {
    const w = o.w || this.w, y = r * up, side = -up, inner = up > 0 ? r : r - THICK, outer = up > 0 ? r + THICK : r, face = (h, t) => (up > 0 ? [r - h - t, r - h] : [r + h, r + h + t]), next = downOf(this.f.clone().multiplyScalar(-up));
    this.add(arc(w, max(.02, inner), outer, side), 0, y, 0, { color: STONE, mat: 'stone' }); const strip = (W, x, h, t, color, mat) => this.deco(arcGeo(W, ...face(h, t), side, 14), x, y, 0, { color, mat, shadow: false });
    // The carpet changes colour half way round, exactly where the walker does.
    const g = arcGeo(this.w * .62, ...face(0, .04), side, 14), a = new THREE.Color(this.paint.color), b = new THREE.Color(next.color), P = g.attributes.position, c = new Float32Array(P.count * 3), mix = new THREE.Color(); for (let i = 0; i < P.count; i++) { const t = Math.atan2(P.getZ(i), abs(P.getY(i))) / (Math.PI / 2); mix.copy(a).lerp(b, max(0, min(1, (t - .32) * 2.8))); c.set([mix.r, mix.g, mix.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.deco(g, 0, y, 0, { mat: 'cloth', shadow: false });
    for (const s of [-1, 1]) { strip(.12, s * (this.w * .31 - .18), .005, .05, BRASS, 'brass'); if ((o.rails ?? this.rails) === false) continue; const x = s * (w / 2 - .22); strip(.17, x, .96, .13, WOOD, 'wood'); strip(.07, x, .27, .06, BRASS, 'brass'); const n = max(2, Math.round((r - up * .5) * 1.57 / 1.1)); for (let i = 1; i < n; i++) { const t = i / n * Math.PI / 2, R = r - up * .5; this.deco(rod(.045, .98), x, y + side * Math.cos(t) * R, Math.sin(t) * R, { turn: this.spin(side * t), color: BRASS, mat: 'brass' }); } if (this.solid) this.body.add(arc(.24, up > 0 ? r - this.guard : r, up > 0 ? r : r + this.guard, side), { pos: this.at(x, y, 0), rot: this.q, visible: false, cam: false }); }
    // Down swings smoothly from the old direction to the new one with the angle around the bend.
    const T = TALL, box = up > 0 ? S.box(w + 1.6, r + 1, r + 1, .01) : S.box(w + 1.6, r + T, r + T, .01), oy = up > 0 ? (r - 1) / 2 : (T - r) / 2, oz = up > 0 ? (r + 1) / 2 : (r + T) / 2;
    if (this.pull) this.body.gravity({ kind: 'fn', shape: box, pos: this.at(0, oy, oz), rot: this.q, priority: 1, fn: (p, out) => { const Y = p.y + oy - y, Z = max(0, p.z + oz); if (up > 0) out.set(0, min(Y, -.02), Z); else out.set(0, -max(Y, .02), -Z); out.normalize(); } });
    // Just past an upward bend the old floor is right behind you, so the camera looks from higher up for a moment.
    if (up > 0 && this.pull && !this.body.dynamic) this.L.G.views.push({ shape: S.box(w + 2, 8, r + 6, .1), m: new THREE.Matrix4().compose(this.at(0, r + 2.4, r / 2 - 1.5), this.q, V(1, 1, 1)).invert(), o: { dist: 9, pitch: .8, upRate: 4.5 } });
    const mid = this.at(0, y + side * Math.SQRT1_2 * r, Math.SQRT1_2 * r), f1 = this.u.clone().multiplyScalar(up), u1 = this.f.clone().multiplyScalar(-up); this.trail.push({ p: mid, u: this.u.clone().add(u1).normalize(), f: this.f.clone().add(f1).normalize() }); return this.step(this.at(0, y, r), f1, u1);
  }
  // Square landing; leaves to the left or right, straight on ('S'), or ends here (null). open: extra sides without a rail;
  // gate: { R: 4 } leaves only a walkway's width open on that side, its middle 4 m along.
  turn(dir, size = 6, o = {}) {
    const s = max(size, this.w), k = dir === 'R' ? 1 : dir === 'L' ? -1 : 0, c = this.at(0, 0, s / 2), q = this.q.clone(); this.slab(s, s, 0, s / 2); this.deco(block(s * .74, .05, s * .74), 0, .014, s / 2, { color: this.paint.color, mat: 'cloth', shadow: false }); for (const a of [0, 1, 2, 3]) this.deco(block(s * .74, .06, .12), 0, .02, s / 2, { turn: this.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a * Math.PI / 2, 0))), color: BRASS, mat: 'brass', shadow: false, ...this.edge(a, s * .37 - .2, s / 2) });
    this.carpet(s * .13 + .02, 0, s * .065, this.w * .62); const open = o.open || ''; if (this.rails && o.rails !== false) { if (k !== 1 && !open.includes('R')) this.rail(s / 2 - .22, 0, s); if (k !== -1 && !open.includes('L')) this.rail(-s / 2 + .22, 0, s); if (dir !== 'S' && !open.includes('S')) this.across(s, s - .22); }
    for (const [side, mid] of Object.entries(o.gate || {})) { const x = (side === 'R' ? 1 : -1) * (s / 2 - .22), lo = mid - this.w / 2 + .1, hi = mid + this.w / 2 - .1; if (lo > .4) this.rail(x, 0, lo); if (hi < s - .4) this.rail(x, hi, s); }
    this.field(S.box(s + 1.6, TALL + 1, s + (o.reach || .02), .01), TALL / 2 - .5, s / 2); if (o.posts !== false) for (const x of [-1, 1]) for (const z of [.22, s - .22]) this.post(x * (s / 2 - .22), z);
    if (dir === 'S') return this.step(this.at(0, 0, s)); if (!k) { this.trail.push({ p: c, u: this.u.clone(), f: this.f.clone() }); return this; }
    const f = this.r.clone().multiplyScalar(k); this.trail.push({ p: c.clone(), u: this.u.clone(), f: f.clone() }); this.step(c.addScaledVector(f, s / 2), f); const back = this.p.clone(); this.p.addScaledVector(this.f, -s * .13); this.carpet(s * .13 + .02, 0, s * .065, this.w * .62); this.p.copy(back); return this;
  }
  edge(a, d, mid) { return { pos: this.at([0, d, 0, -d][a], .02, mid + [d, 0, -d, 0][a]) }; }
  across(s, z) { const p = this.p.clone(), f = this.f.clone(); this.p = this.at(-s / 2, 0, z); this.f = this.r.clone(); this.pose(); this.rail(0, 0, s); this.p = p; this.f = f; this.pose(); }
}

// Evenly spaced points along a trail, following its bends. Returns [{ p, u, f }].
export function along(trail, gap) {
  const out = []; let left = gap / 2; for (let i = 1; i < trail.length; i++) { const a = trail[i - 1], b = trail[i], d = a.p.distanceTo(b.p); while (left < d) { const k = left / d; out.push({ p: a.p.clone().lerp(b.p, k), u: a.u.clone().lerp(b.u, k).normalize(), f: b.p.clone().sub(a.p).normalize() }); left += gap; } left -= d; } return out;
}
