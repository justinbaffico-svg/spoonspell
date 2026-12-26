// Shared parts for bosses: model building, the fight script runner, weak spots and shock waves.
import { intensity } from '../../engine/audio.js';
import * as THREE from '../../../vendor/three.module.min.js';
import { merge, box } from '../../engine/sdf.js';
import { matFor } from '../../engine/materials.js';
import { quat } from '../../engine/space.js';
import { input } from '../../engine/input.js';
import { Actor } from '../actor.js';
import { Ladle } from '../things.js';
import { music } from '../../engine/audio.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const a = V(), b = V(), one = V(1, 1, 1);

// ---- models ----------------------------------------------------------------
// A shape or geometry, posed and painted. p: { pos, rot, scale (number or [x, y, z]), color }
function painted(p) {
  const g = p.s.isBufferGeometry ? p.s.clone() : p.s.geo(), k = p.scale ?? 1, n = g.attributes.position.count, c = new THREE.Color(p.color || '#ffffff'), col = new Float32Array(n * 3);
  g.applyMatrix4(new THREE.Matrix4().compose(V(...(p.pos || [0, 0, 0])), quat(p.rot), Array.isArray(k) ? V(...k) : V(k, k, k)));
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// Builds a group from [{ s: shape, pos, rot, scale, color, mat }], one mesh per material to keep drawing cheap.
// `own` maps a material name to a private copy, for parts that must glow or flash.
export function sculpt(parts, own = {}) {
  const g = new THREE.Group(), by = {}; for (const p of parts) (by[p.mat || 'toy'] ||= []).push(painted(p));
  for (const [name, list] of Object.entries(by)) { const geo = merge(list), m = new THREE.Mesh(geo, own[name] || matFor(name)); for (const x of list) x.dispose(); m.castShadow = m.receiveShadow = !m.material.userData.noShadow; g.add(m); }
  return g;
}
// Mirrors parts left and right.
export const both = parts => parts.flatMap(p => [p, { ...p, pos: [-p.pos[0], p.pos[1], p.pos[2]], rot: p.rot ? [p.rot[0], -p.rot[1], -p.rot[2]] : p.rot }]);
// A private copy of a named material, so one boss can heat up without everything else doing so.
export function ownMat(name) { const m = matFor(name), c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = { ...m.userData }; return c; }
// A lamp whose colour can be changed: lamp.glow('#ff8800', 1.8)
export function lamp(shape, color, k = 1.4) { const m = new THREE.Mesh(shape.isBufferGeometry ? shape : shape.geo(), new THREE.MeshBasicMaterial()); m.glow = (c, s = 1.4) => { m.material.color.set(c).multiplyScalar(s); return m; }; return m.glow(color, k); }
export function at(o, x, y, z) { o.position.set(x, y, z); return o; }
// A pair of googly eyes that can look at things, squint, close and go dizzy. Returns { root, update(dt, target), mood }
export function eyes(r, gap, { white = '#fff6e4', iris = '#2b1a3d', lid = '#c8536b' } = {}) {
  const root = new THREE.Group(), ball = new THREE.SphereGeometry(r, 32, 24), half = new THREE.SphereGeometry(r * 1.09, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), E = { root, shut: 0, want: 0, angry: 0, dizzy: 0, t: 0, list: [] };
  for (const s of [-1, 1]) {
    const g = new THREE.Group(), w = sculpt([{ s: ball, color: white, mat: 'glaze' }]), p = new THREE.Group(), L = sculpt([{ s: half, color: lid, mat: 'glaze' }]), U = sculpt([{ s: half, color: lid, mat: 'glaze' }]);
    p.add(sculpt([{ s: new THREE.SphereGeometry(r * .52, 24, 16), color: iris, mat: 'glaze', scale: [1, 1, .4] }]), at(lamp(new THREE.SphereGeometry(r * .13, 10, 8), '#ffffff', 1.3), r * .18, r * .2, r * .17));
    g.position.x = s * gap; g.add(w, p, L, U); root.add(g); E.list.push({ s, g, p, L, U, x: 0, y: 0 });
  }
  E.update = (dt, target) => {
    E.t += dt; E.shut += (E.want - E.shut) * ease(12, dt); const blink = E.t % 3.7 < .13 ? 1 : 0, shut = Math.max(E.shut, blink);
    for (const e of E.list) {
      if (target) { e.g.worldToLocal(a.copy(target)).normalize(); } else a.set(0, 0, 1);
      if (E.dizzy > 0) a.set(Math.cos(E.t * 9 + e.s), Math.sin(E.t * 9 + e.s), 1.1).normalize();
      e.x += (clamp(a.x, -.62, .62) - e.x) * ease(10, dt); e.y += (clamp(a.y, -.55, .55) - e.y) * ease(10, dt); b.set(e.x, e.y, 0); b.z = Math.sqrt(Math.max(.2, 1 - e.x * e.x - e.y * e.y)); e.p.position.copy(b).multiplyScalar(r * .86); e.p.rotation.set(-e.y, e.x, 0);
      e.L.rotation.set(-.55 + shut * 1.95 + E.angry * .35, 0, e.s * E.angry * .42); e.U.rotation.set(Math.PI + .5 - shut * .4, 0, 0);
    }
  }; E.update(0); return E;
}

// ---- the fight -------------------------------------------------------------
// Boss behaviour is written as generator functions: `yield seconds` waits, `yield 0` waits one step.
export class Boss extends Actor {
  constructor(G, o, { name, r = 4, floors = [6, 3, 0], max = 9 }) { super(G, { ...o, body: null, r }); this.o = o; this.name = o.name || name; this.floors = floors; this.max = max; this.hp = this.max; this.dt = 0; this.wait = 0; this.script = null; this.spots = []; this.awake = false; this.flash = 0; this.kids = []; this.quips = new Set(); this.soft = 1; this.lastHint = -99; this.nags = 0; G.on('faint', () => this.awake && this.pity()); }
  get phase() { return Math.min(2, this.floors.filter(f => this.hp <= f).length); } // 0, 1, 2: each ends when health reaches the next floor
  // A lamp that travels with the boss so its face can be read on the dark side too. Made at level load, never later.
  glowLamp(color = '#ffe6c4', reach = 34) {
    // The real light stays in the scene for the whole level. If it came and went with the boss, every material
    // would have to be rebuilt at that moment, which freezes the picture. The seat below is what the boss carries.
    const seat = this.lampLight = new THREE.Object3D(), light = new THREE.PointLight(color, 0, reach, 1.2); seat.intensity = 0; this.root.add(seat); this.G.scene.add(light);
    this.G.ticks.push(() => { let o = seat; while (o && o.visible && o !== this.G.scene) o = o.parent; light.intensity = o === this.G.scene ? seat.intensity : 0; if (light.intensity) seat.getWorldPosition(light.position); }); return seat;
  }
  play(script) { this.script = script; this.wait = 0; }
  run(dt) { this.dt = dt; this.airs(dt); this.wait -= dt; if (this.wait > 0 || !this.script) return; const s = this.script, r = s.next(); if (this.script !== s) return; if (r.done) this.script = null; else this.wait = r.value || 0; }
  // Runs fn(0..1) every step for some seconds.
  *over(secs, fn) { let t = 0; while (t < secs) { t += this.dt; fn(Math.min(1, t / secs), this.dt); yield 0; } }
  say(text) { if (this.quips.has(text)) return; this.quips.add(text); this.G.say(text); }
  // The bar is marked in thirds, so each phase empties exactly one third however much health it has.
  bar() { const i = this.phase, top = i ? this.floors[i - 1] : this.max; this.G.ui.boss(this.name, this.hp <= 0 ? 0 : (2 - i + (this.hp - this.floors[i]) / (top - this.floors[i])) / 3); }
  // Advice for somebody who has missed the point, or just the chance. Takes turns through the lines and never nags twice in a row.
  hint(...lines) { if (this.G.time - this.lastHint < 9 || this.ending) return; this.lastHint = this.G.time; this.G.say(lines[this.nags++ % lines.length]); }
  // Every faint makes the rest of the fight a little slower and the openings a little longer. Nothing already won is lost.
  pity() { this.soft = Math.max(.55, this.soft - .15); this.G.after(2.4, () => { if (this.awake && !this.ending) this.hint('It remembers every knock you gave it. Carry on where you left off.', 'You have a dent. It has several. Back you go.', 'I have asked it to slow down a little. It owes me a favour.'); }); }
  // ---- showmanship
  // Slows the world for a moment of real time, then lets go. For blows that deserve a second look.
  slowmo(k, secs) { this.G.slow = this.slowK = k; this.slowT = secs; }
  // The colour of the light: (sky light, key light, strength). Call with nothing to go back to the level's own.
  mood(sky, sun, k = 1) { const v = this.G.view, B = this.base ||= { h: v.hemi.color.clone(), s: v.sun.color.clone(), hi: v.hemi.intensity, si: v.sun.intensity }; this.air = { h: sky ? new THREE.Color(sky) : B.h, s: sun ? new THREE.Color(sun) : B.s, hi: B.hi * (sky ? k : 1), si: B.si * (sky ? k : 1) }; }
  airs(dt) {
    if (this.slowT > 0 && (this.slowT -= dt / Math.max(.05, this.G.slow)) <= 0 && this.G.slow === this.slowK) this.G.slow = 1; const A = this.air, v = this.G.view; if (A) { const e = ease(1.6, dt); v.hemi.color.lerp(A.h, e); v.sun.color.lerp(A.s, e); v.hemi.intensity += (A.hi - v.hemi.intensity) * e; v.sun.intensity += (A.si - v.sun.intensity) * e; }
    for (const s of this.spots) s.point?.(dt);
  }
  // A weak spot has just opened: everybody should look at it. Big ones slow time for a blink and ring like a bell.
  opened(s) { const G = this.G; s.heart(a); G.fx.shock(a, G.p.up, '#ffe28a', s.big ? 9 : 5); G.fx.burst(a, { color: ['#ffe28a', '#ffffff'], n: s.big ? 40 : 16, speed: s.big ? 11 : 6 }); G.emit(s.big ? 'built' : 'ding', a); if (s.big && !(this.slowT > 0)) this.slowmo(.4, .35); }
  // A blow that counted. `last`: it finished a phase.
  blow(at, n = 1, last = false) { const G = this.G, up = G.p.up; G.p.heal(1); /* every good knock earns a biscuit back */ G.freeze(last ? .16 : .08 + n * .015); G.cam.shake(last ? .9 : .45 + n * .1); G.cam.fov -= last ? 12 : 4 + n * 2; G.view.post.warp(last ? .9 : .3 + n * .12); if (last) G.view.post.flash('#fff3d0', .45); G.fx.shock(at, up, '#ffe28a', last ? 14 : 5 + n * 2); G.fx.confetti(at, up, { n: last ? 60 : 8 + n * 6, speed: last ? 12 : 8 }); this.slowmo(last ? .22 : .4, last ? .75 : .16 + n * .05); }
  // A short scene between phases: the hero stands still while the camera looks the boss in the eye. fn(0..1) runs throughout.
  *close(secs, { side = 13, up = 3.5, high = 3, swing = 5, fov = 48, over = null } = {}, fn = () => {}) {
    const G = this.G, p = G.p, U = (over || p.up).clone(), out = V().copy(p.pos).sub(this.pos); out.addScaledVector(U, -out.dot(U)); if (out.lengthSq() < 1) out.copy(p.fwd).negate(); out.normalize(); const across = V().crossVectors(U, out), at = this.pos.clone(), eye = V(), look = V(); this.hold(true); p.inv = Math.max(p.inv, secs + .6);
    G.cam.cut({ time: secs, blend: .5, fov, up: U, pos: t => eye.copy(at).addScaledVector(out, side - t * 1.2).addScaledVector(across, swing * (1 - t / secs)).addScaledVector(U, up + t * .3), look: () => look.copy(at).lerp(this.pos, .5).addScaledVector(U, high) }); yield* this.over(secs, fn); this.hold(false);
  }
  // Stops the hero during a scene, and lets go again.
  hold(on) { const p = this.G.p; if (on && p.mode === 'walk') { p.mode = 'hold'; p.inv = Math.max(p.inv, .2); } else if (!on && p.mode === 'hold') p.mode = 'walk'; }
  add(o) { this.kids.push(o); return this.G.add(o); }
  sweep() { for (const k of this.kids) if (!k.dead) k.remove(); this.kids = []; }
  // Every fight starts here: the boss music, the hero held still, the entrance scene.
  wake() { if (this.awake || this.dead) return; this.awake = true; const p = this.G.p, B = p.ground?.body; p.heal(9); if (p.mode === 'walk' && !p.dead) p.setCheck(p.pos, p.fwd, B?.dynamic ? B : null); /* full biscuits, and a faint brings you back to this very spot */ music(this.o.song || 'boss'); this.hold(true); this.play(this.enter()); }
  // The end of the fight: tells the level, and leaves a ladle if the level asked for one with { prize: 0 }.
  finish(pos, up, body = null) { const o = this.o, G = this.G; this.awake = false; G.ui.boss(null); music(G.level.song || 'space'); if (o.prize !== undefined) { const l = G.add(new Ladle(G, { index: o.prize, pos, up, body })); G.fx.burst(l.heart(a), { n: 50, speed: 9 }); G.emit('built', pos); } o.onDead?.(); this.remove(); }
  // Weak spots are what the hero aims at; where they are is a point on the model.
  spot(anchor, r, o = {}) { const s = this.G.add(new Spot(this.G, anchor, r, { boss: this, ...o })); this.spots.push(s); return s; }
  // Which live weak spot a blow reaches, or null.
  reached(i, extra = .4) { for (const s of this.spots) if (s.target && s.heart(a).distanceTo(i.at) < i.r + s.r + extra) return s; return null; }
  // Removes health. Returns true if that finished the current phase. Damage never spills into the next one.
  harm(n) { const floor = this.floors[this.phase]; this.hp = Math.max(floor, this.hp - n); this.flash = 1; this.bar(); intensity(.45 + this.phase * .27); // the music heats up with each phase
    if (this.hp <= floor) this.G.p.heal(9); return this.hp === floor; } // a phase won fills the hero's biscuits
  remove() { if (this.slowT > 0) { this.slowT = 0; this.G.slow = 1; } if (this.base) { const v = this.G.view, B = this.base; v.hemi.color.copy(B.h); v.sun.color.copy(B.s); v.hemi.intensity = B.hi; v.sun.intensity = B.si; } this.sweep(); for (const s of this.spots) if (!s.dead) s.remove(); if (this.awake) this.G.ui.boss(null); if (this.view) { const i = this.G.views.indexOf(this.view); if (i >= 0) this.G.views.splice(i, 1); } super.remove(); }
  // A wide view that keeps the boss in frame, unless the player is steering the camera.
  frame(shape, o, matrix) { this.view = { shape, m: matrix, o: { dist: 12, pitch: .5, ...o, dir: null }, dir: V() }; this.G.views.push(this.view); }
  watch(point) { const v = this.view; if (!v) return; v.dir.copy(point).sub(this.G.p.pos); v.o.dir = this.awake && input.looked > 1.1 && this.G.p.mode !== 'fly' ? v.dir : null; }
}
// The marker over a weak spot: a fat golden arrow that bobs above it, a beam of light, and pulses on the ground. It says
// "here, now" without a word. Drawn on top of everything, so the boss can never hide its own answer.
const ARROW = new THREE.CylinderGeometry(0, .95, 1.25, 4, 1).rotateX(Math.PI).translate(0, .62, 0), SHAFT = new THREE.BoxGeometry(.62, .95, .62).translate(0, 1.7, 0);
function arrow() { const g = new THREE.Group(), put = (geo, c, k, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false })); m.scale.setScalar(k); m.renderOrder = o; geo.userData.shared = true; g.add(m); return m; }; for (const geo of [ARROW, SHAFT]) { const e = put(geo, '#4a1a3a', 1.22, 20); e.position.y = geo === ARROW ? -.16 : -.37; put(geo, '#ffd23c', 1, 21).material.color.multiplyScalar(1.5); } g.visible = false; return g; }
export class Spot extends Actor {
  // o: { boss, big: an opening worth stopping for, quiet: no arrow }
  constructor(G, anchor, r, o = {}) { super(G, { r, foe: true, target: true }); this.anchor = anchor; this.target = false; this.foe = false; this.hides = true; Object.assign(this, { boss: o.boss, big: !!o.big, quiet: !!o.quiet }); if (!o.quiet) { this.arrow = arrow(); this.root.add(this.arrow); } }
  set live(v) { const was = this.target; this.target = this.foe = v; if (v && !was) { this.k = 0; this.pulse = 0; if (!this.quiet) this.boss?.opened(this); } if (!v && this.arrow) this.arrow.visible = false; }
  // Keeps the arrow bobbing over the spot, square to the camera, about the same size near and far.
  point(dt) {
    if (!this.arrow || !this.target) return; const G = this.G, up = G.p.up, cam = G.view.cam; this.heart(a); this.k = Math.min(1, (this.k || 0) + dt * 5); const bob = Math.abs(Math.sin(this.time * 5.5)), size = clamp(a.distanceTo(cam.position) * .055, .5, 1.6) * this.k; this.time += dt; this.arrow.visible = !G.cam.shot; this.arrow.position.copy(a).addScaledVector(up, this.r * .55 + size * (.5 + bob * .9)); this.arrow.quaternion.setFromUnitVectors(UP, up); this.arrow.rotateY(this.time * 2.4); this.arrow.scale.setScalar(size);
    if (this.big) G.fx.beam(a, b.copy(a).addScaledVector(up, 22), '#ffd77a', { width: .28 }); if ((this.pulse -= dt) < 0) { this.pulse = .85; G.fx.shock(a, up, '#ffd77a', this.r * 2.2 + 1); }
  }
  get live() { return this.target; }
  heart(out = V()) { return this.anchor.getWorldPosition(out); }
  update() { this.anchor.getWorldPosition(this.pos); this.up.copy(this.G.p.up); }
}

// ---- hoses -----------------------------------------------------------------
// A ribbed, stripy tube through five moving points. Set `goal[i]`, call update; `at(k)` gives a point along it.
// profile(k, angle, time) replaces the ribs with any outline (radius multiplier), for necks, arms and whole gravy monsters.
const T0 = V(), T1 = V(), T2 = V();
export class Hose {
  constructor({ r = .5, colors = ['#ff6f4f', '#fff0d2'], tip = null, mat = 'glaze', profile = null, N = 46, RING = 10, band = 4 } = {}) {
    this.r = r; this.profile = profile; this.N = N; this.RING = RING; this.time = 0; this.pts = Array.from({ length: 5 }, () => V()); this.goal = Array.from({ length: 5 }, () => V()); this.root = new THREE.Group(); this.fat = 1; const n = (N + 1) * RING, g = this.g = new THREE.BufferGeometry(), idx = [], col = new Float32Array(n * 3), C = colors.map(c => new THREE.Color(c)); this.P = new Float32Array(n * 3); this.Q = new Float32Array(n * 3);
    for (let i = 0; i < N; i++) for (let j = 0; j < RING; j++) { const a0 = i * RING + j, b0 = i * RING + (j + 1) % RING; idx.push(a0, a0 + RING, b0, b0, a0 + RING, b0 + RING); } for (let i = 0; i <= N; i++) for (let j = 0; j < RING; j++) C[Math.floor(i / band) % C.length].toArray(col, (i * RING + j) * 3);
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.m = new THREE.Mesh(g, matFor(mat)); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.root.add(this.m); this.tip = tip || new THREE.Group(); this.root.add(this.tip);
  }
  // Smooth curve through the five points.
  at(k, out) { const s = clamp(k, 0, 1) * 4, i = Math.min(3, Math.floor(s)), t = s - i, P = this.pts, a0 = P[Math.max(0, i - 1)], b0 = P[i], c0 = P[i + 1], d0 = P[Math.min(4, i + 2)], t2 = t * t, t3 = t2 * t; return out.set(0, 0, 0).addScaledVector(a0, (-t3 + 2 * t2 - t) / 2).addScaledVector(b0, (3 * t3 - 5 * t2 + 2) / 2).addScaledVector(c0, (-3 * t3 + 4 * t2 + t) / 2).addScaledVector(d0, (t3 - t2) / 2); }
  update(dt, rate = 6, first = 40) {
    for (let i = 0; i < 5; i++) this.pts[i].lerp(this.goal[i], ease(i ? rate : first, dt)); const side = T2.set(.31, .62, .72), { N, RING, profile } = this; this.time += dt; this.at(0, T0);
    for (let i = 0; i <= N; i++) { const k = i / N; this.at(k, p1); this.at(Math.min(1, k + .02), T1); if (k > .99) { this.at(.97, T0); T1.copy(p1).sub(T0); } else T1.sub(p1); T1.normalize(); p2.crossVectors(T1, side).normalize(); p3.crossVectors(p2, T1); side.copy(p3); const R0 = this.r * this.fat * (profile ? 1 : (1 - k * .28) * (i % 2 ? 1.12 : .94)); for (let j = 0; j < RING; j++) { const A = j / RING * 6.28318, c = Math.cos(A), q = Math.sin(A), R = profile ? R0 * profile(k, A, this.time) : R0, o = (i * RING + j) * 3, x = p2.x * c + p3.x * q, y = p2.y * c + p3.y * q, z = p2.z * c + p3.z * q; this.P[o] = p1.x + x * R; this.P[o + 1] = p1.y + y * R; this.P[o + 2] = p1.z + z * R; this.Q[o] = x; this.Q[o + 1] = y; this.Q[o + 2] = z; } }
    if (profile) this.bend(); this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.at(1, this.tip.position); this.tip.quaternion.setFromUnitVectors(UP, T1);
  }
  // True normals from neighbouring rings, for outlines that swell and pinch.
  bend() { const { N, RING, P, Q } = this; for (let i = 0; i <= N; i++) for (let j = 0; j < RING; j++) { const o = (i * RING + j) * 3, u = (Math.min(N, i + 1) * RING + j) * 3, w = (Math.max(0, i - 1) * RING + j) * 3, l = (i * RING + (j + RING - 1) % RING) * 3, r = (i * RING + (j + 1) % RING) * 3; p1.set(P[u] - P[w], P[u + 1] - P[w + 1], P[u + 2] - P[w + 2]); p2.set(P[r] - P[l], P[r + 1] - P[l + 1], P[r + 2] - P[l + 2]); p2.cross(p1); if (p2.lengthSq() < 1e-10) continue; p2.normalize(); if (p2.x * Q[o] + p2.y * Q[o + 1] + p2.z * Q[o + 2] < 0) p2.negate(); Q[o] = p2.x; Q[o + 1] = p2.y; Q[o + 2] = p2.z; } }
  jump() { for (let i = 0; i < 5; i++) this.pts[i].copy(this.goal[i]); }
}
const UP = V(0, 1, 0);

// ---- shock waves -----------------------------------------------------------
// A front of glowing tiles that travels over the ground and must be jumped. `map` describes the ground in body space:
//   { len(d): length of the front, lay(d, k, pos, up, along): the point k (0..1) along it, dist(local): { d, h } of the hero }
const tile = box(1, 1, 1, .22), O = new THREE.Object3D(), M = new THREE.Matrix4(), p1 = V(), p2 = V(), p3 = V();
export class Wave extends Actor {
  constructor(G, o) {
    super(G, { r: .1 }); Object.assign(this, { body: o.body, map: o.map, speed: o.speed ?? 9, end: o.end, tall: o.tall ?? .9, d: o.from ?? 0, color: o.color || '#ff9a3c', n: 60, hurts: o.hurts }); this.hot = new THREE.MeshStandardMaterial({ color: this.color, emissive: this.color, emissiveIntensity: .3, roughness: .35 }); const geo = tile.geo();
    this.m = new THREE.InstancedMesh(geo, this.hot, this.n * 2); this.m.frustumCulled = false; this.root.add(this.m); this.G.emit('gate', this.G.p.pos); this.update(0);
  }
  heart(out = V()) { return out.set(1e6, 0, 0); }
  update(dt) {
    this.time += dt; this.d += this.speed * dt; if (this.d >= this.end) return this.remove(); const { n, map, d } = this, mat = this.body.group.matrixWorld, rise = Math.min(1, this.time * 4) * Math.min(1, (this.end - d) * .7);
    for (let row = 0; row < 2; row++) { const D = Math.max(.01, d - row * .9), L = map.len(D) / n; for (let i = 0; i < n; i++) { map.lay(D, (i + .5) / n, p1, p2, p3); O.up.copy(p2); O.matrix.identity(); a.crossVectors(p3, p2).normalize(); M.makeBasis(p3, p2, a); O.quaternion.setFromRotationMatrix(M); const h = (map.ok && !map.ok(p1) ? 0 : 1) * this.tall * rise * (row ? .55 : 1) * (.86 + .14 * Math.sin(i * 2.4 + this.time * 14)); O.position.copy(p1).addScaledVector(p2, h / 2 - .12); O.scale.set(L * 1.02 + .02, h ? h + .24 : 0, .8); O.updateMatrix(); this.m.setMatrixAt(row * n + i, M.multiplyMatrices(mat, O.matrix)); } }
    this.m.instanceMatrix.needsUpdate = true; const p = this.G.p, at = map.dist(this.body.toLocal(p.pos, p1)), due = at ? (at.d - d) / this.speed : 9; if (due > .25 && due < 1.1 && p.grounded && (this.tick = (this.tick || 0) - dt) < 0) { this.tick = .22; for (let i = 0; i < 12; i++) this.G.fx.ring(p.pos, p.up, i / 12, 2.6, this.color, .5); } /* hop when the ground under you starts to pulse */ if (at && !p.dead && Math.abs(at.d - d + .3) < .6 && at.h < this.tall * .6 && rise > .6) { map.lay(Math.max(.01, d - 2), at.k ?? 0, p1, p2, p3); if (at.k === undefined) p.hurt(null); else p.hurt(this.body.toWorld(p1, a)); }
  }
  remove() { this.hot.dispose(); this.m.dispose(); super.remove(); }
}
// Ground maps. Around a ball from the direction n; around a point on flat ground; round the inside of a drum.
export function ballMap(R, n) {
  const up = n.clone().normalize(), x = V(up.y, up.z, up.x).cross(up).normalize(), z = V().crossVectors(up, x);
  return { len: d => 2 * Math.PI * R * Math.max(.02, Math.sin(d / R)), lay(d, k, p, u, t) { const s = k * 6.28318, c = Math.cos(s), q = Math.sin(s), A = d / R; t.copy(x).multiplyScalar(-q).addScaledVector(z, c); u.copy(x).multiplyScalar(c).addScaledVector(z, q).multiplyScalar(Math.sin(A)).addScaledVector(up, Math.cos(A)); p.copy(u).multiplyScalar(R); }, dist(l) { const r = l.length(); let k = Math.atan2(l.dot(z), l.dot(x)) / 6.28318; if (k < 0) k++; return { d: Math.acos(clamp(l.dot(up) / r, -1, 1)) * R, h: r - R, k }; } };
}
export function flatMap(o, up = V(0, 1, 0)) {
  const u0 = up.clone().normalize(), x = V(u0.y, u0.z, u0.x).cross(u0).normalize(), z = V().crossVectors(u0, x), v = V();
  return { len: d => 2 * Math.PI * d, lay(d, k, p, u, t) { const s = k * 6.28318, c = Math.cos(s), q = Math.sin(s); t.copy(x).multiplyScalar(-q).addScaledVector(z, c); u.copy(u0); p.copy(o).addScaledVector(x, c * d).addScaledVector(z, q * d); }, dist(l) { v.copy(l).sub(o); const h = v.dot(u0); v.addScaledVector(u0, -h); let k = Math.atan2(v.dot(z), v.dot(x)) / 6.28318; if (k < 0) k++; return { d: v.length(), h, k }; } };
}
