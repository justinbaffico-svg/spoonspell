// Workshop for the cast: joins coloured shapes into few meshes, bends tubes, and swings loose things
// (scarves, capes, plaits, hat tails). Everything loose is simulated in the owner's own space, where
// "up" is always +Y, so it hangs correctly on any planet, wall or ceiling.
import * as THREE from '../../../vendor/three.module.min.js';
import { merge, roundedBox, cyl, cone } from '../../engine/sdf.js';
import { matFor } from '../../engine/materials.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const ramp = (v, a, b) => smooth((v - a) / (b - a));
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

// ---- colours ---------------------------------------------------------------
const colours = new Map();
export function rgb(hex) { if (hex.isColor) return hex; if (!colours.has(hex)) colours.set(hex, new THREE.Color(hex)); return colours.get(hex); }
export function mix(a, b, k) { return new THREE.Color().copy(rgb(a)).lerp(rgb(b), k); }
export const shade = (c, k) => (k < 0 ? mix(c, '#1c0f33', -k) : mix(c, '#fff6e0', k));

// ---- shapes ----------------------------------------------------------------
export const ball = (rx, ry = rx, rz = rx, n = 20) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)); return squashed(g, rx, ry, rz); };
export const dome = (rx, ry = rx, rz = rx, n = 28, from = 0, to = Math.PI / 2) => squashed(new THREE.SphereGeometry(1, n, Math.round(n * .5), 0, TAU, from, to - from), rx, ry, rz);
export const box = (w, h, d, r = .03, s = 2) => roundedBox(w, h, d, Math.min(r, w / 2, h / 2, d / 2), s);
export const can = (r, h, round = .02) => cyl(r, h, round).geo();
export const horn = (r0, r1, h, round = .02) => cone(r0, r1, h, round).geo();
export const ring = (R, r, n = 32, arc = TAU, sides = 10) => new THREE.TorusGeometry(R, r, sides, n, arc);
export const pill = (r, h, n = 10) => new THREE.CapsuleGeometry(r, h, 5, n);
// Normals of a stretched ball need the inverse stretch, which applyMatrix4 takes care of.
function squashed(g, x, y, z) { return g.applyMatrix4(M.makeScale(x, y, z)); }

// A turned shape through soft points [radius, height], bottom to top.
export function turned(pts, seg = 32, n = pts.length * 4) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal');
  return new THREE.LatheGeometry(c.getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), seg);
}
// A surface of revolution whose radius may depend on the angle too: at(v 0..1, angle, out Vector3).
export function wrap(at, seg = 48, rows = 14) {
  const pos = [], idx = [], p = V();
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { at(j / rows, i / seg * TAU, p); pos.push(p.x, p.y, p.z); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return soften(g);
}
// Recomputes normals, treating points in the same place as one so that seams stay invisible.
export function soften(g) {
  g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, sums = new Map();
  const key = i => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), s = sums.get(k) || V(); s.x += N.getX(i); s.y += N.getY(i); s.z += N.getZ(i); sums.set(k, s); }
  for (const s of sums.values()) s.normalize();
  for (let i = 0; i < P.count; i++) { const s = sums.get(key(i)); N.setXYZ(i, s.x, s.y, s.z); }
  return g;
}
// Pushes every point through fn(point) and repairs the normals.
export function warp(g, fn) { const P = g.attributes.position, p = V(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); fn(p); P.setXYZ(i, p.x, p.y, p.z); } return soften(g); }
// A bent rod through points. r: radius, or a function of 0..1 giving [across, thick].
export function rod(pts, r = .03, o = {}) {
  const n = new Noodle({ rings: o.rings || pts.length * 5, sides: o.sides || 8, r, closed: o.closed, color: o.color });
  n.bend(pts.map(p => (p.isVector3 ? p : V(...p))), o.side || V(1, 0, 0), 1); return n.geo;
}

// ---- joining ---------------------------------------------------------------
// Collects shapes and bakes them into one mesh per material.
export class Kit {
  constructor() { this.lists = new Map(); }
  // color: a hex string, or fn(point, Color) for painted detail (point is before pos/rot are applied).
  add(geo, color, pos, rot, o = {}) {
    if (geo.index === undefined) throw new Error('not a geometry'); if (color || !geo.attributes.color) paintGeo(geo, color || '#ffffff');
    if (pos || rot || o.scale) geo.applyMatrix4(M.compose(pos ? V(...pos) : V(), rot ? (rot.isQuaternion ? rot : Q.setFromEuler(E.set(...rot))) : Q.identity(), V(1, 1, 1).multiplyScalar(o.scale || 1)));
    const mat = o.mat || 'toy'; if (!this.lists.has(mat)) this.lists.set(mat, []); this.lists.get(mat).push(geo); return this;
  }
  bake(group = new THREE.Group()) {
    for (const [mat, list] of this.lists) group.add(solid(merge(list), mat));
    this.lists.clear(); return group;
  }
}
export function solid(geo, mat = 'toy') { const m = new THREE.Mesh(geo, mat === 'cloth' ? fineCloth() : matFor(mat)), lit = !m.material.userData.noShadow; m.castShadow = m.receiveShadow = lit; return m; }
export function paintGeo(geo, color) {
  const P = geo.attributes.position, a = new Float32Array(P.count * 3), p = V();
  for (let i = 0; i < P.count; i++) { if (typeof color === 'function') { p.fromBufferAttribute(P, i); C.set('#ffffff'); const c = color(p, C) || C; C.copy(rgb(c)); } else C.copy(rgb(color)); C.toArray(a, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
// The cast is small, so its cloth is woven finer than a tablecloth's.
let fine = null;
function fineCloth() {
  if (fine) return fine; const base = matFor('cloth'), hook = base.onBeforeCompile; fine = base.clone();
  fine.onBeforeCompile = function (s, r) { hook.call(this, s, r); s.vertexShader = s.vertexShader.replace('vObj = position;', 'vObj = position * 3.;'); };
  return fine;
}
// Cloth for things that bend. The weave is drawn from where each point sits in the flat cloth (attribute `rest`)
// rather than where it is now, otherwise the pattern would swim as the cloth moves.
let bendy = null;
function bendyCloth() {
  if (bendy) return bendy; const base = matFor('cloth'); bendy = base.clone(); const hook = base.onBeforeCompile;
  bendy.onBeforeCompile = function (s, r) { hook.call(this, s, r); if (s.vertexShader.includes('vObj = position; vObjN = normal;')) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest;').replace('vObj = position; vObjN = normal;', 'vObj = rest; vObjN = vec3(0., 0., 1.);'); };
  return bendy;
}
export function group(...kids) { const g = new THREE.Group(); if (kids.length) g.add(...kids); return g; }

// ---- bendy tubes -----------------------------------------------------------
const c0 = V(), tan = V(), side = V(), nor = V(), prevT = V(), turn = new THREE.Quaternion(), S1 = V();
// A tube that follows a handful of control points. Used for arms, legs, necks, plaits, scarves and hats.
// o: { rings, sides, r: radius | t => [across, thick], color: hex | (t, angle, stripe) => hex, stripes, mat, closed }
export class Noodle {
  constructor(o) {
    this.o = o; const n = this.sides = o.sides || 10, list = [];
    if (o.stripes) for (let s = 0; s < o.stripes; s++) { const m = o.per || 3; for (let k = 0; k < m; k++) list.push({ t: (s + k / (m - 1)) / o.stripes, s }); } // doubled rings keep stripe edges crisp
    else for (let i = 0, m = o.rings || 12; i < m; i++) list.push({ t: i / (m - 1), s: 0 });
    if (!o.closed) { list.unshift({ ...list[0], cap: -1 }, { ...list[0], cap: -1, full: true }); const e = list[list.length - 1]; list.push({ ...e, cap: 1, full: true }, { ...e, cap: 1 }); }
    const rad = typeof o.r === 'function' ? o.r : () => [o.r, o.r], count = list.length * (n + 1); this.list = list;
    for (const q of list) { const [a, b] = rad(q.t), h = .01, r1 = rad(Math.max(0, q.t - h)), r2 = rad(Math.min(1, q.t + h)); q.a = a; q.b = b; q.slope = (r2[0] - r1[0]) / ((Math.min(1, q.t + h) - Math.max(0, q.t - h)) || 1); }
    this.pos = new Float32Array(count * 3); this.nor = new Float32Array(count * 3); const col = new Float32Array(count * 3), idx = []; let i = 0;
    for (const q of list) for (let k = 0; k <= n; k++) { const ang = k / n * TAU; C.copy(rgb(typeof o.color === 'function' ? o.color(q.t, ang, q.s) : o.color || '#ffffff')).toArray(col, i++ * 3); }
    for (let j = 0; j < list.length - 1; j++) for (let k = 0; k < n; k++) { const a = j * (n + 1) + k, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    this.cos = Array.from({ length: n + 1 }, (_, k) => Math.cos(k / n * TAU)); this.sin = Array.from({ length: n + 1 }, (_, k) => Math.sin(k / n * TAU));
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  }
  // The mesh form, for things that move every frame.
  mesh(mat = this.o.mat || 'cloth') { const m = solid(this.geo, mat); if (mat === 'cloth') { m.material = bendyCloth(); this.rest = new Float32Array(this.pos.length); this.geo.setAttribute('rest', new THREE.BufferAttribute(this.rest, 3)); } for (const k of ['position', 'normal']) this.geo.attributes[k].setUsage(THREE.DynamicDrawUsage); this.geo.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3.5); return this.m = m; }
  // Lays the tube along control points. `across` is the direction of the first radius at the start; k scales the thickness.
  bend(pts, across, k = 1) {
    const n = this.sides, P = this.pos, N = this.nor, L = this.list, last = pts.length - 1, closed = this.o.closed; let i = 0, len = 0;
    for (let j = 0; j < last; j++) len += pts[j].distanceTo(pts[j + 1]);
    for (let j = 0; j < L.length; j++) {
      const q = L[j]; along(pts, q.t, closed, c0, tan); if (this.rest && !this.laid) for (let s = 0; s <= n; s++) { this.rest[i + s * 3] = s / n * 9.4 * (q.a + q.b); this.rest[i + s * 3 + 1] = q.t * len * 3; }
      if (j === 0) { side.copy(across).addScaledVector(tan, -across.dot(tan)); if (side.lengthSq() < 1e-6) side.set(tan.y, tan.z, tan.x).cross(tan); side.normalize(); }
      else { turn.setFromUnitVectors(prevT, tan); side.applyQuaternion(turn); side.addScaledVector(tan, -side.dot(tan)).normalize(); }
      prevT.copy(tan); nor.crossVectors(tan, side); const rim = q.cap && !q.full ? 0 : k, a = q.a * rim, b = q.b * rim, sl = -q.slope * k / (len || 1);
      for (let s = 0; s <= n; s++, i += 3) {
        const c = this.cos[s], z = this.sin[s]; P[i] = c0.x + side.x * c * a + nor.x * z * b; P[i + 1] = c0.y + side.y * c * a + nor.y * z * b; P[i + 2] = c0.z + side.z * c * a + nor.z * z * b;
        let x, y, w; if (q.cap) { x = tan.x * q.cap; y = tan.y * q.cap; w = tan.z * q.cap; }
        else { const u = c * (q.b || .001), v = z * (q.a || .001), l = 1 / Math.hypot(u, v); S1.copy(side).multiplyScalar(u * l).addScaledVector(nor, v * l).addScaledVector(tan, sl).normalize(); x = S1.x; y = S1.y; w = S1.z; }
        N[i] = x; N[i + 1] = y; N[i + 2] = w;
      }
    }
    if (this.rest && !this.laid) { this.laid = true; this.geo.attributes.rest.needsUpdate = true; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; return this;
  }
}
// Point and direction on a smooth curve through control points.
export function along(pts, t, closed, out, dir) {
  const n = pts.length, m = closed ? n : n - 1, f = clamp(t) * m, i = Math.min(m - 1, Math.floor(f)), u = f - i;
  const at = j => (closed ? pts[(j + n) % n] : pts[clamp(j, 0, n - 1)]), a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), u2 = u * u, u3 = u2 * u;
  const wa = -.5 * u3 + u2 - .5 * u, wb = 1.5 * u3 - 2.5 * u2 + 1, wc = -1.5 * u3 + 2 * u2 + .5 * u, wd = .5 * u3 - .5 * u2;
  out.set(a.x * wa + b.x * wb + c.x * wc + d.x * wd, a.y * wa + b.y * wb + c.y * wc + d.y * wd, a.z * wa + b.z * wb + c.z * wc + d.z * wd);
  if (dir) { const da = -1.5 * u2 + 2 * u - .5, db = 4.5 * u2 - 5 * u, dc = -4.5 * u2 + 4 * u + .5, dd = 1.5 * u2 - u; dir.set(a.x * da + b.x * db + c.x * dc + d.x * dd, a.y * da + b.y * db + c.y * dc + d.y * dd, a.z * da + b.z * db + c.z * dc + d.z * dd); if (dir.lengthSq() < 1e-10) dir.copy(c).sub(b); if (dir.lengthSq() < 1e-10) dir.set(0, 1, 0); dir.normalize(); }
  return out;
}

// ---- loose things ----------------------------------------------------------
const p1 = V(), p2 = V(), d1 = V(), w1 = V();
// A few linked beads. Pinned beads follow a bone; the rest have weight, catch the wind and spring toward a rest shape.
// beads: [{ at: Vector3 in bone space, pin, k: springiness toward rest }], links: [[i, j, stretch 0..1]]
export class Soft {
  constructor(beads, links, o = {}) { this.b = beads.map(b => ({ rest: b.at, pin: !!b.pin, k: b.k || 0, x: b.at.clone(), v: V(), o: V() })); this.links = links.map(([i, j]) => ({ i: this.b[i], j: this.b[j], d: beads[i].at.distanceTo(beads[j].at) })); this.drag = o.drag ?? 4; this.g = o.g ?? 16; this.r = o.r ?? .03; this.fresh = true; }
  get points() { return this.pts ||= this.b.map(b => b.x); }
  // bone: matrix from bone space to owner space. env: { wind, turn, balls: [{ c, r }], flutter, time }
  step(dt, bone, env) {
    if (this.fresh) { this.fresh = false; for (const b of this.b) { b.x.copy(b.rest).applyMatrix4(bone); b.v.set(0, 0, 0); } }
    const n = dt > .012 ? 2 : 1, h = Math.max(1e-4, dt / n);
    for (const b of this.b) if (!b.pin) { b.x.applyQuaternion(env.turn); b.v.applyQuaternion(env.turn); }
    for (let s = 0; s < n; s++) {
      const air = 1 - Math.exp(-this.drag * h); let i = 0;
      for (const b of this.b) {
        i++; p1.copy(b.rest).applyMatrix4(bone); if (b.pin) { b.x.lerp(p1, (s + 1) / n); continue; }
        b.o.copy(b.x); b.v.y -= this.g * h; const f = env.flutter; w1.copy(env.wind); if (f) w1.set(w1.x + Math.sin(env.time * 9 + i * .9) * f, w1.y + Math.sin(env.time * 11 + i * 1.7) * f * .7, w1.z);
        b.v.lerp(w1, air); if (b.k) b.v.addScaledVector(p1.sub(b.x), b.k * h); b.v.multiplyScalar(Math.exp(-1.2 * h)); b.x.addScaledVector(b.v, h);
      }
      for (let it = 0; it < 4; it++) {
        for (const l of this.links) { d1.copy(l.j.x).sub(l.i.x); const len = d1.length() || 1e-5, e = (len - l.d) / len, a = l.i.pin ? 0 : l.j.pin ? 1 : .5, b = l.j.pin ? 0 : l.i.pin ? 1 : .5; if (a) l.i.x.addScaledVector(d1, e * a); if (b) l.j.x.addScaledVector(d1, -e * b); }
        if (env.balls && it > 1) for (const b of this.b) if (!b.pin) for (const c of env.balls) { p2.copy(b.x).sub(c.c); const l = p2.length(), R = c.r + this.r; if (l < R && l > 1e-4) b.x.addScaledVector(p2, (R - l) / l); }
      }
      for (const b of this.b) if (!b.pin) { b.v.copy(b.x).sub(b.o).divideScalar(h); const sp = b.v.length(); if (sp > 20) b.v.multiplyScalar(20 / sp); }
    }
  }
}
// A hanging string of beads from `at`, along `dir`. Returns a Soft.
export function strand(at, dir, n, len, o = {}) {
  const beads = Array.from({ length: n }, (_, i) => ({ at: at.clone().addScaledVector(dir, len * i / (n - 1)), pin: i === 0 || i < (o.pins || 1), k: (o.k || 0) * (1 - (o.fade ?? .5) * i / (n - 1)) }));
  const links = []; for (let i = 0; i < n - 1; i++) links.push([i, i + 1]); return new Soft(beads, links, o);
}

// A small cape: a grid of beads pinned along its collar, drawn with two sides and a soft hem.
export class Cape {
  // at(u -1..1, v 0..1) gives the rest shape in bone space. color(u, v, outside) paints it.
  constructor(o) {
    const w = this.w = o.w || 7, h = this.h = o.h || 6, beads = [], links = []; this.o = o; this.fine = o.fine || 3;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) beads.push({ at: o.at(i / (w - 1) * 2 - 1, j / (h - 1)), pin: j === 0, k: (o.k ?? 14) * (1 - .6 * j / (h - 1)) });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i; if (i < w - 1) links.push([a, a + 1]); if (j < h - 1) links.push([a, a + w]); if (i < w - 1 && j < h - 1) links.push([a, a + w + 1], [a + 1, a + w]); }
    this.soft = new Soft(beads, links, o); const W = this.W = (w - 1) * this.fine + 1, H = this.H = (h - 1) * this.fine + 1, n = W * H, idx = []; this.n = n;
    this.pos = new Float32Array(n * 6); this.nor = new Float32Array(n * 6); const col = new Float32Array(n * 6);
    for (let s = 0; s < 2; s++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) C.copy(rgb(o.color(i / (W - 1) * 2 - 1, j / (H - 1), !s))).toArray(col, (s * n + j * W + i) * 3);
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b, n + a, n + b, n + a + 1, n + a + 1, n + b, n + b + 1); }
    const g = this.geo = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.pos], ['normal', this.nor], ['color', col]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3.5);
    const rest = new Float32Array(n * 6), size = (o.size || 1) * 3; for (let a = 0; a < n; a++) for (const s of [0, n]) { rest[(s + a) * 3] = (a % W) / (W - 1) * size; rest[(s + a) * 3 + 1] = Math.floor(a / W) / (H - 1) * size; } g.setAttribute('rest', new THREE.BufferAttribute(rest, 3));
    this.m = solid(g, 'cloth'); this.m.material = bendyCloth(); this.grid = new Float32Array(n * 3);
  }
  step(dt, bone, env) { this.soft.step(dt, bone, env); this.draw(); }
  // Smooths the beads into a finer sheet, works out its normals and gives it a little thickness.
  draw() {
    const { w, h, W, H, fine, n, grid: G, pos: P, nor: N } = this, b = this.soft.b, thick = this.o.thick ?? .014; let i = 0;
    for (let J = 0; J < H; J++) for (let I = 0; I < W; I++, i += 3) {
      const fx = I / fine, fy = J / fine, x0 = Math.min(w - 2, fx | 0), y0 = Math.min(h - 2, fy | 0), u = weights(fx - x0, WU), v = weights(fy - y0, WV); let x = 0, y = 0, z = 0;
      for (let q = 0; q < 4; q++) { const row = clamp(y0 - 1 + q, 0, h - 1) * w; for (let r = 0; r < 4; r++) { const k = u[r] * v[q], e = b[row + clamp(x0 - 1 + r, 0, w - 1)].x; x += e.x * k; y += e.y * k; z += e.z * k; } } G[i] = x; G[i + 1] = y; G[i + 2] = z;
    }
    for (let J = 0, a = 0; J < H; J++) for (let I = 0; I < W; I++, a++) {
      const l = (a - (I > 0 ? 1 : 0)) * 3, r = (a + (I < W - 1 ? 1 : 0)) * 3, t = (a - (J > 0 ? W : 0)) * 3, d = (a + (J < H - 1 ? W : 0)) * 3;
      p1.set(G[r] - G[l], G[r + 1] - G[l + 1], G[r + 2] - G[l + 2]); p2.set(G[d] - G[t], G[d + 1] - G[t + 1], G[d + 2] - G[t + 2]); d1.crossVectors(p2, p1).normalize();
      const e = I === 0 || J === 0 || I === W - 1 || J === H - 1 ? 0 : thick;
      for (let s = 0; s < 2; s++) { const f = s ? -1 : 1, k = (s * n + a) * 3; P[k] = G[a * 3] + d1.x * e * f; P[k + 1] = G[a * 3 + 1] + d1.y * e * f; P[k + 2] = G[a * 3 + 2] + d1.z * e * f; N[k] = d1.x * f; N[k + 1] = d1.y * f; N[k + 2] = d1.z * f; }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
const WU = [0, 0, 0, 0], WV = [0, 0, 0, 0];
function weights(u, o) { const a = u * u, b = a * u; o[0] = -.5 * b + a - .5 * u; o[1] = 1.5 * b - 2.5 * a + 1; o[2] = -1.5 * b + 2 * a + .5 * u; o[3] = .5 * b - .5 * a; return o; }
