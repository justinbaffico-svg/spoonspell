// Folding streets. A Plate is a slab you can stand on with its own "down". A Strip is a chain of plates,
// each a Body parented to the one before, joined by hinges at pavement level. A Fold is the clock that
// drives any number of hinges from 0 (open) to 1 (folded), with a rumble before and a settle after.
//
// Two ideas make creases safe to walk over at any angle, while still or while moving:
//  1. Each plate's pull fills only its own side of the mitre between it and its neighbour, so two plates never argue.
//  2. Near a crease "down" leans toward the neighbour, and both sides agree on the lean exactly at the mitre.
// Bodies here also set carryAir, so somebody in mid-jump travels with the street instead of being hit by it.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { matFor } from '../../engine/materials.js';
const { abs, min, max, sin, cos, tan, PI, hypot } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
export const ease = t => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
// Progress of one part of a longer movement: 0 before `a`, 1 after `b`, smooth between.
export const span = (k, a, b) => ease((k - a) / (b - a));
const V = () => new THREE.Vector3(), v1 = V(), v2 = V(), v3 = V(), qa = new THREE.Quaternion();

// ---- the clock -------------------------------------------------------------
export class Fold {
  // o: { time, warn: seconds of rumble first, k: starting value, dust: colour, quiet, onStart(goal), onDone(goal) }
  constructor(L, o = {}) { this.G = L.G; this.time = o.time ?? 4; this.warn = o.warn ?? .7; this.k = this.goal = this.from = o.k ?? 0; this.t = 1e9; this.seen = -1; this.seams = []; this.dust = o.dust || ['#e8dcc8', '#b9a6ff', '#ffe2a8']; this.quiet = !!o.quiet; this.onStart = o.onStart; this.onDone = o.onDone; this.moving = false; this.still = 0; }
  // Starts moving toward goal. Ignored while already moving, unless now is true.
  to(goal, now = false) { if ((this.moving && !now) || (goal === this.goal && !this.moving)) return false; this.from = this.k; this.goal = goal; this.t = now ? 0 : -this.warn; this.moving = true; if (!this.quiet) this.G.emit('fold', this.middle(v3)); this.onStart?.(goal); return true; }
  toggle() { return this.to(this.goal > .5 ? 0 : 1); }
  set(k) { this.k = this.goal = this.from = k; this.moving = false; this.t = 1e9; }
  middle(out) { const s = this.seams[this.seams.length >> 1]; return s ? s(.5, out) : out.copy(this.G.p?.pos || v1.set(0, 0, 0)); }
  // Safe to call from several bodies in the same step; only the first call counts.
  tick(time, dt) {
    if (time === this.seen) return; this.seen = time; if (this.t > this.time + 2) return; this.t += dt; const d = this.goal - this.from, t = this.t;
    if (t < 0) this.k = this.from - d * .004 * sin(PI * (1 + t / this.warn)) * sin(t * 40); // a shiver before it goes
    else if (t < this.time) this.k = this.from + d * ease(t / this.time);
    else { if (this.moving) { this.moving = false; if (!this.quiet) { this.G.emit('land', this.middle(v3)); this.bump(.35); } this.onDone?.(this.goal); if (this.t < this.time) return; } const s = t - this.time; this.k = s > 1.4 ? this.goal : this.goal - d * .004 * Math.exp(-3.5 * s) * abs(sin(9 * s)); }
    if (this.moving && !this.quiet) this.crumble(dt);
  }
  near() { const p = this.G.p; if (!p) return 0; let m = 1e9; for (const s of this.seams) m = min(m, s(.5, v3).distanceTo(p.pos)); return clamp(1.3 - m / 70, 0, 1); }
  bump(k) { this.G.cam?.shake?.(k * this.near()); }
  crumble(dt) { // grit falls from the seams and the camera hums
    const G = this.G; if (!G.fx || !this.seams.length) return; if (G.cam.trauma < .3 * this.near()) G.cam.shake(dt * 4);
    let n = dt * (this.t < 0 ? 110 : 60); while (n > 0) { if (Math.random() < n) { const p = this.seams[Math.random() * this.seams.length | 0](Math.random(), v3); if (G.p && p.distanceTo(G.p.pos) < 90) G.fx.add(p, v2.set(Math.random() - .5, Math.random() - .2, Math.random() - .5).multiplyScalar(2.4), this.dust, .5 + Math.random() * .5, .9, { drag: 1.2 }); } n--; }
  }
}

// ---- one slab --------------------------------------------------------------
// Local space: the pavement is y = 0, the slab runs from z = 0 (its hinge) to z = len, and x is across.
export class Plate {
  // o: { parent, pos, rot, w, len, thick, tall: how high the pull reaches, side: how far past the edges, color, mat, priority, update, solid }
  constructor(L, o) {
    this.L = L; this.w = o.w; this.len = o.len; this.thick = o.thick ?? 1; this.tall = o.tall ?? 14; this.side = o.side ?? .8; this.deep = o.deep ?? 4; this.blend = o.blend ?? 2.6; this.joints = [];
    this.body = L.body({ parent: o.parent, pos: o.pos, rot: o.rot, update: o.update, carryAir: true, name: o.name || 'plate' }); this.body.plate = this;
    if (o.slab !== false) this.body.add(S.box(this.w, this.thick, this.len, .04), { pos: [0, -this.thick / 2, this.len / 2], color: o.color || '#8c86b8', mat: o.mat || 'stone', surface: o.surface });
    if (o.gravity !== false) this.field = this.body.gravity({ kind: 'fn', shape: this.volume(), pos: [0, 0, this.len / 2], fn: (p, out) => this.down(p, out), priority: o.priority ?? 1 });
  }
  // Marks an edge as hinged. (nx, nz) points out of the plate, `at` is how far along that direction the edge is.
  joint(nx, nz, at, j) { this.joints.push({ nx, nz, at, j, b: min(this.blend, (nz ? this.len : this.w) / 2) }); return j; }
  edge(name) { return { N: [0, 1, this.len], S: [0, -1, 0], E: [1, 0, this.w / 2], W: [-1, 0, this.w / 2] }[name]; }
  hinged(nx, nz) { return this.joints.some(q => q.nx === nx && q.nz === nz && !q.j.off); }
  // How far a point is beyond the mitre at a joint (negative: on our side). z is measured from the hinge.
  past(q, x, y, z) { const o = x * q.nx + z * q.nz - q.at, h = q.j.a / 2; return o * cos(h) + y * sin(h); }
  volume() {
    const P = this, hw = this.w / 2 + this.side, e = this.side, half = this.len / 2, free = {};
    return { type: 'plate', R: hypot(hw, this.len / 2 + e, this.tall) * 1.25, geo: () => S.box(1, 1, 1).geo(),
      d(x, y, z) { z += half; free.N = !P.hinged(0, 1); free.S = !P.hinged(0, -1); free.E = !P.hinged(1, 0); free.W = !P.hinged(-1, 0); let d = max(y - P.tall, -P.deep - y); if (free.E) d = max(d, x - hw); if (free.W) d = max(d, -x - hw); if (free.N) d = max(d, z - P.len - e); if (free.S) d = max(d, -z - e); for (const q of P.joints) if (!q.j.off) d = max(d, P.past(q, x, y, z)); return d; } };
  }
  down(p, out) {
    const z = p.z + this.len / 2; out.set(0, -1, 0);
    for (const q of this.joints) { const a = q.j.a; if (!a || q.j.off) continue; const near = 1 + this.past(q, p.x, p.y, z) / q.b; if (near <= 0) continue; const k = tan(clamp(a / 2, -1.2, 1.2) * min(1, near)); out.x += q.nx * k; out.z += q.nz * k; }
    return out.normalize();
  }
  at(x, y, z) { return this.body.toWorld([x, y, z]); }
  // Seam points for dust, across the hinge.
  seam() { return (u, out) => out.set((u - .5) * this.w, .1, 0).applyMatrix4(this.body.group.matrixWorld); }
  setOn(v) { this.body.setEnabled(v); }
}

// ---- a chain of slabs ------------------------------------------------------
export class Strip {
  // o: { base: Plate to grow from, edge: 'N' 'S' 'E' 'W', shift: sideways offset, or parent / pos / rot for a free start,
  //      w, lens: [plate lengths], bend(i): radians of hinge i now (positive folds up toward you), folds: [Fold],
  //      thick, tall, side, color: string or (i) => string, mat, hinge: brass knuckles, tick(time, dt), dress(plate, i), each(i): options for one plate }
  constructor(L, o) {
    this.L = L; this.o = o; this.bend = o.bend; this.folds = o.folds || []; this.plates = []; this.starts = []; let s = 0, prev = null, joint; const base = o.base, yaw = new THREE.Quaternion();
    let pos = o.pos || [0, 0, 0]; if (base) { const [nx, nz, at] = base.edge(o.edge || 'N'); yaw.setFromAxisAngle(Y, Math.atan2(nx, nz)); pos = nx ? [nx * at, 0, o.shift || 0] : [o.shift || 0, 0, nz > 0 ? at : 0]; joint = { a: 0 }; base.joint(nx, nz, at, joint); } else if (o.rot) yaw.copy(o.rot.isQuaternion ? o.rot : qa.setFromEuler(new THREE.Euler(...o.rot)));
    this.yaw = yaw; this.joints = [];
    o.lens.forEach((len, i) => {
      const a = o.bend(i), j = i || base ? (i ? { a } : joint) : { a: 0, free: true }; j.a = a; const rot = new THREE.Quaternion().setFromAxisAngle(X, -a); if (!i) rot.premultiply(yaw);
      const p = new Plate(L, { ...o, ...(o.each?.(i) || {}), base: null, rot, len, color: typeof o.color === 'function' ? o.color(i) : o.color, parent: prev ? prev.body : base ? base.body : o.parent, pos: prev ? [0, 0, prev.len] : pos, name: (o.name || 'strip') + i, update: i ? null : (b, time, dt) => this.tick(time, dt) });
      if (i || base) p.joint(0, -1, 0, j); if (prev) prev.joint(0, 1, prev.len, j); this.joints.push(j); this.plates.push(p); this.starts.push(s); s += len; prev = p; if (o.hinge) knuckle(p); if (o.shuts && i && Math.abs(a) > 2.2) { j.off = true; p.field.on = false; }
      for (const f of (Array.isArray(o.dusty) ? (o.dusty.includes(i) ? this.folds : []) : this.folds)) f.seams.push(p.seam());
    });
    this.length = s; if (o.dress) this.plates.forEach((p, i) => o.dress(p, i));
  }
  tick(time, dt) { for (const f of this.folds) f.tick(time, dt); this.o.tick?.(time, dt); this.pose(); }
  pose() { this.plates.forEach((p, i) => { const a = this.bend(i); if (a === this.joints[i].a) return; this.joints[i].a = a; const g = p.body.group; g.quaternion.setFromAxisAngle(X, -a); if (!i) g.quaternion.premultiply(this.yaw); }); if (this.o.shuts) this.shut(); }
  // Option `shuts`: a plate folded flat against the one before it stops pulling, and its hinge counts as a plain edge until it opens.
  shut() { for (let i = 1; i < this.plates.length; i++) { const j = this.joints[i], closed = Math.abs(j.a) > 2.2; if (closed === !!j.off) continue; j.off = closed; this.plates[i].field.on = !closed; } }
  get last() { return this.plates[this.plates.length - 1]; }
  // World point on the strip: s metres along it, x across, y above.
  at(s, x = 0, y = 0) { let i = this.starts.length - 1; while (i > 0 && s < this.starts[i]) i--; return this.plates[i].at(x, y, s - this.starts[i]); }
  // Points along the strip for L.buttons and friends.
  line(s0, s1, n, x = 0, y = .5) { return Array.from({ length: n }, (_, i) => this.at(s0 + (s1 - s0) * (n > 1 ? i / (n - 1) : 0), x, y)); }
}
const BEAM = new THREE.BoxGeometry(1, 1, 1), PIN = new THREE.CylinderGeometry(1, 1, 1, 14).rotateZ(PI / 2), KNOB = new THREE.SphereGeometry(1, 10, 8); // plain and cheap: there are hundreds of them
// Big brass hinge pins at both ends of a seam: they hide the gap under a fold and explain the joke.
function knuckle(p) {
  const r = p.thick * .5; p.body.deco(PIN, { pos: [0, -r - .02, 0], scale: [p.w - .1, r * .98, r * .98], color: '#5a5078', mat: 'stone' });
  // joists and a pipe on the underside, because these streets are seen from behind
  const t = p.thick, l = p.len - .5; if (l > 1) { for (const x of [-.36, -.12, .12, .36]) p.body.deco(BEAM, { pos: [x * p.w, -t - .14, p.len / 2], scale: [.5, .3, l], color: '#6b4038', mat: 'wood' }); p.body.deco(BEAM, { pos: [0, -t - .1, p.len / 2], scale: [p.w * .94, .24, .5], color: '#8a5444', mat: 'wood' }); p.body.deco(BEAM, { pos: [p.w * .24, -t - .3, p.len / 2], scale: [.34, .34, p.len + .3], color: '#d9824a', mat: 'brass' }); }
  for (const s of [-1, 1]) { p.body.deco(PIN, { pos: [s * (p.w / 2 + .3), -r, 0], scale: [.7, r * 1.15, r * 1.15], color: '#d9a24a', mat: 'brass' }); p.body.deco(KNOB, { pos: [s * (p.w / 2 + .7), -r, 0], scale: r * .55, color: '#ffd98a', mat: 'brass' }); }
}

// Bends for common shapes. Each returns bend(i) reading a value 0..1 from get().
// A curl: hinges first..last share `total` radians evenly.
export const curl = (get, first, last, total) => i => (i >= first && i <= last ? total * get() / (last - first + 1) : 0);
export const both = (...f) => i => { let a = 0; for (const g of f) a += g(i); return a; };

// ---- ready-made folds ------------------------------------------------------
// A leaf that turns like the page of a book: one plate on one hinge, from angle `a0` to `a1`.
export function page(L, o) { const f = o.fold, a0 = o.a0 ?? 0, a1 = o.a1 ?? PI; return new Strip(L, { ...o, lens: [o.len], folds: [f], bend: () => a0 + (a1 - a0) * f.k }); }

// A paper building that stands up when get() goes from 0 to 1. Lives on a body; turn is which way it falls flat.
// make(body) adds the parts with its base at the origin. Solid only once it is nearly up, so nothing is swatted.
export function popup(L, parent, o) {
  const yaw = new THREE.Quaternion().setFromAxisAngle(Y, o.turn || 0), flat = o.flat ?? -PI / 2 + .04; let last = -1;
  const b = L.body({ parent, pos: o.pos, rot: yaw, carryAir: true, name: 'popup', update: () => { const k = clamp(o.get(), 0, 1); if (k === last) return; last = k; const spring = k + sin(k * PI) * .12; b.group.quaternion.copy(yaw).multiply(qa.setFromAxisAngle(X, flat * (1 - spring))); const s = max(.02, k); b.group.scale.setScalar(.35 + .65 * s); b.group.visible = k > .01; const on = k > .93; if (on !== b.solidNow) { b.solidNow = on; for (const c of b.colliders) c.on = on; } } });
  o.make(b); return b;
}

// A flat square whose four sides fold up around you. sides: { N: { lens, w }, ... }. Returns { base, sides, fold }.
export function boxSquare(L, o) {
  const base = o.base, sides = {}; for (const e of ['N', 'E', 'S', 'W']) { const q = o.sides[e]; if (!q) continue; sides[e] = new Strip(L, { base, edge: e, w: q.w ?? (e === 'N' || e === 'S' ? base.w : base.len), shift: e === 'E' || e === 'W' ? base.len / 2 : 0, folds: [o.fold, ...(q.folds || [])], bend: q.bend || (i => (i ? 0 : PI / 2 * o.fold.k)), thick: o.thick, tall: o.tall, side: q.side ?? 0, color: o.color, mat: o.mat, hinge: o.hinge, ...q, base });
  }
  // Once the box is shut, neighbouring walls count as hinged to each other, so you can walk on round the corners.
  const ring = ['N', 'E', 'S', 'W'], pairs = []; ring.forEach((e, i) => { const a = sides[e]?.plates[0], b = sides[ring[(i + 1) % 4]]?.plates[0]; if (!a || !b) return; const j = { a: PI / 2, off: true }; a.joint(1, 0, a.w / 2, j); b.joint(-1, 0, b.w / 2, j); pairs.push({ j, a: sides[e].joints[0], b: sides[ring[(i + 1) % 4]].joints[0] }); });
  L.body({ name: 'corners', update: () => { for (const p of pairs) p.j.off = p.a.a < 1.54 || p.b.a < 1.54; } });
  return { base, sides, fold: o.fold };
}

// A tower that is really a street folded up like a map. n storeys, each len long and thick deep.
// Hinges alternate between the top and bottom edge, so it stacks with no gaps and opens into a straight path.
export class MapTower {
  // o: { parent, pos, rot, w, len, thick, n, fold, tall, color(i), mat, dress(body, i) }
  constructor(L, o) {
    this.fold = o.fold; this.plates = []; this.n = o.n; const bend = i => { const lead = (o.n - 1 - i) / o.n; return (i % 2 ? 1 : -1) * -PI * (1 - span(this.fold.k, lead * .62, lead * .62 + .38)); };
    this.bend = bend; const yaw = new THREE.Quaternion(); if (o.rot) yaw.setFromEuler(new THREE.Euler(...o.rot)); let prev = null;
    for (let i = 0; i < o.n; i++) {
      // odd hinges sit on the pavement edge, even hinges on the underside, so the plate hangs from a pivot body
      const y = i % 2 ? 0 : -o.thick, a = i ? bend(i) : 0, rot = new THREE.Quaternion().setFromAxisAngle(X, -a); if (!i) rot.copy(yaw);
      const piv = L.body({ parent: prev || o.parent, pos: i ? [0, y - (prev.offY || 0), o.len] : o.pos, rot, carryAir: true, name: 'map' + i, update: i ? null : (b, time, dt) => { this.fold.tick(time, dt); this.pose(); } }); const oy = i ? -y : 0; piv.offY = i ? y : 0; piv.oy = oy;
      piv.add(S.box(o.w, o.thick, o.len, .12), { pos: [0, oy - o.thick / 2, o.len / 2], color: o.color?.(i) || '#a59cc9', mat: o.mat || 'stone' });
      const f = piv.gravity({ kind: 'dir', shape: S.box(o.w + 1, (o.tall ?? 10) + 2, o.len + .1), pos: [0, oy + (o.tall ?? 10) / 2 - 1, o.len / 2], priority: 1 }); this.plates.push({ body: piv, oy, field: f, at: (x, yy, z) => piv.toWorld([x, yy + oy, z]) }); o.dress?.(piv, i, oy); this.fold.seams.push((u, out) => out.set((u - .5) * o.w, 0, 0).applyMatrix4(piv.group.matrixWorld)); prev = piv;
    }
    this.length = o.n * o.len; this.len = o.len;
  }
  pose() { const open = this.fold.k > .97; this.plates.forEach((p, i) => { p.field.on = open || i === 0; if (i) p.body.group.quaternion.setFromAxisAngle(X, -this.bend(i)); }); }
  at(s, x = 0, y = 0) { const i = clamp(Math.floor(s / this.len), 0, this.n - 1); return this.plates[i].at(x, y, s - i * this.len); }
}

// Bends for an alley that breathes in and out in zigzags. squeeze() is the current half-angle in radians.
// Use an even number of zigzag plates and give the strip one more plate at the end, which stays level.
export const zigzag = (squeeze, n) => i => { const a = squeeze(); return i === 0 ? a : i === n ? (n % 2 ? -a : a) : i < n ? (i % 2 ? -2 * a : 2 * a) : 0; };

// A street that turns itself over behind you like a tank track: it curls up at the front line, comes over your head
// and races ahead, upside down. The chain is rooted at the finish and grows back toward the start, so plate 0 is
// nearest the finish and the last plate goes first. Set `front` (metres from the start) to move the curl.
export class RollUp {
  // o: Strip options, plus arc: metres of street in the curl (a multiple of soft / 2), soft: metres over which a hinge
  // closes and opens again, drop(): radians the whole street hangs down from its root (a drawbridge)
  constructor(L, o) {
    this.front = 0; this.arc = o.arc ?? 30; this.soft = o.soft ?? 10; this.z = []; this.total = 0; for (const l of o.lens) { this.z.push(this.total); this.total += l; } const turn = PI * o.lens[0] / this.arc;
    this.strip = new Strip(L, { ...o, dusty: [], bend: i => { const d = this.front - (this.total - this.z[i]); return turn * clamp(d / this.soft, 0, 1) * (1 - clamp((d - this.arc) / this.soft, 0, 1)) - (i ? 0 : o.drop?.() || 0); } });
  }
  // Radians the street has turned over by plate i, counted from the finish.
  over(i) { let sum = 0; for (let k = 0; k <= i; k++) sum += this.strip.joints[k].a; return sum; }
  // Metres from the start of the run -> world point on the pavement.
  at(s, x = 0, y = 0) { return this.strip.at(this.total - s, x, y); }
}

// Two shapes melted together, for a pull that turns smoothly where a wall meets a floor. parts: [{ shape, pos }]
export function melt(parts, k = 3) {
  const p = parts.map(o => ({ s: o.shape, x: o.pos?.[0] || 0, y: o.pos?.[1] || 0, z: o.pos?.[2] || 0 })), u = S.union(parts);
  return { type: 'melt', parts, R: u.R, geo: u.geo, d(x, y, z) { let m = Infinity; for (const o of p) { const v = o.s.d(x - o.x, y - o.y, z - o.z); if (m === Infinity) { m = v; continue; } const h = max(k - abs(m - v), 0) / k; m = min(m, v) - h * h * k * .25; } return m; } };
}

// ---- a paper dart ----------------------------------------------------------
// A flat roof that folds along its middle into a dart and flies. The hero rides on the spine.
// o: { pos, rot, size, fold, path(u, outPos, outQuat), color }. k 0: flat sheet, 1: dart.
export function dart(L, o) {
  const s = o.size ?? 9, th = .3, b = L.body({ pos: o.pos, rot: o.rot, carryAir: true, name: 'dart', update: (body, t, dt) => { o.fold.tick(t, dt); o.move?.(body, t, dt); } });
  b.add(S.box(1.6, th, s * 2, .1), { pos: [0, -th / 2, 0], color: o.color || '#f3e9d6', mat: 'cloth' }); b.gravity({ kind: 'dir', shape: S.box(s * 2.4, 9, s * 2.4), pos: [0, 3.5, 0], priority: 3 });
  const wings = [-1, 1].map(side => { const w = L.body({ parent: b, pos: [side * .7, 0, 0], carryAir: true, name: 'wing', update: body => { body.group.rotation.set(0, 0, side * .42 * span(o.fold.k, .55, 1)); } });
    const tri = S.prism(side > 0 ? [[0, -s], [s * .8, -s], [.9, s], [0, s]] : [[0, -s], [0, s], [-.9, s], [-s * .8, -s]], th); w.add(tri, { pos: [0, -th / 2, 0], rot: [PI / 2, 0, 0], color: o.color || '#f3e9d6', mat: 'cloth' });
    const flap = L.body({ parent: w, pos: [side * .45, .02, s], rot: [0, 0, 0], carryAir: true, name: 'flap', update: body => { const hinge = v1.set(side * (s * .8 - .9), 0, -2 * s).normalize(); body.group.quaternion.setFromAxisAngle(hinge, side * -PI * .97 * span(o.fold.k, 0, .55)); } });
    flap.add(S.prism(side > 0 ? [[0, 0], [s * .75, -2 * s], [s * .75, 0]] : [[0, 0], [-s * .75, 0], [-s * .75, -2 * s]], th * .5), { pos: [0, 0, 0], rot: [PI / 2, 0, 0], color: '#ffd9a0', mat: 'cloth', solid: false }); return w; });
  return { body: b, wings, size: s };
}

// ---- fewer, bigger drawings -------------------------------------------------
// Every plate is a body of its own, and each would otherwise cost one draw call per material. This joins the pictures
// of neighbouring plates into one skin per material, with the plates as its bones, so a street of twenty-three plates
// folds exactly as before for the price of three. Call it once a strip is finished. size: plates to a skin.
const skins = new Map(), ONE = new THREE.Matrix4(), box = new THREE.Box3(), ball = new THREE.Sphere();
function skinFor(name) { if (!skins.has(name)) { const m = matFor(name), k = m.clone(); k.userData = m.userData; if (Object.hasOwn(m, 'onBeforeCompile')) k.onBeforeCompile = m.onBeforeCompile; skins.set(name, k); } return skins.get(name); }
export function weld(L, plates, size = 8) {
  L.actor(() => {
    for (let at = 0; at < plates.length; at += size) {
      const bones = plates.slice(at, at + size).map(p => p.body), groups = new Map(), skeleton = new THREE.Skeleton(bones.map(b => b.group), bones.map(() => ONE)); let reach = 0;
      bones.forEach((b, i) => { for (const m of b.baked.splice(0)) { const k = m.material.name + m.castShadow; if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ m, i }); m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere; reach = max(reach, s.center.length() + s.radius); m.removeFromParent(); } });
      const all = []; for (const list of groups.values()) {
        const g = S.merge(list.map(o => o.m.geometry)), n = g.attributes.position.count, index = new Uint16Array(n * 4), weight = new Float32Array(n * 4); let v = 0;
        for (const { m, i } of list) { for (let k = m.geometry.attributes.position.count; k > 0; k--, v++) { index[v * 4] = i; weight[v * 4] = 1; } m.geometry.dispose(); }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4)); const mesh = new THREE.SkinnedMesh(g, skinFor(list[0].m.material.name)); mesh.name = 'welded'; mesh.castShadow = list[0].m.castShadow; mesh.receiveShadow = list[0].m.receiveShadow; mesh.boundingSphere = ball.clone(); mesh.bind(skeleton, ONE); L.G.space.root.add(mesh); all.push(mesh); g.addEventListener('dispose', () => skeleton.dispose());
      }
      // The outline used for skipping what is off screen follows the bones.
      const fit = () => { box.makeEmpty(); for (const b of bones) box.expandByPoint(v1.setFromMatrixPosition(b.group.matrixWorld)); box.getBoundingSphere(ball); ball.radius += reach; for (const m of all) m.boundingSphere.copy(ball); }; fit(); L.every(fit);
    }
  });
}
