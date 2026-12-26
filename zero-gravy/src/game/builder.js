// The kit levels are written with. A level module exports { id, name, sub, look, song, build(L) }.
import * as THREE from '../../vendor/three.module.min.js';
import * as S from '../engine/sdf.js';
import { Ladle, Whisk, Checkpoint, Prop, Plate, Switch, Heap, Gift, Hook, Vent, Bubble, Door } from './things.js';
import { rail, turntable } from './rides.js';
import { dress, sceneKit } from './set.js';
import { BOSSES } from './bosses/index.js';
import { ENEMIES } from './enemies/index.js';
import { addPortal } from '../engine/portals.js';
const vec = p => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

export class Builder {
  constructor(G) { this.G = G; this.space = G.space; this.S = S; this.THREE = THREE; let s = 1234; this.rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; this.later = []; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  body(o) { return this.space.body(o); }
  // Ball world with pull toward its centre.
  planet(pos, r, o = {}) { const b = this.body({ pos, ...o.body }), sh = S.sphere(r); b.add(sh, { color: o.color, mat: o.mat, surface: o.surface }); b.gravity({ kind: 'point', shape: sh, range: o.range ?? Math.max(10, r * 1.2), g: o.g, priority: o.priority }); b.r = r; return b; }
  // Any shape whose whole skin can be walked on (box with generous rounding, ring, capsule).
  land(pos, shape, o = {}) { const b = this.body({ pos, rot: o.rot, ...o.body }); b.add(shape, { color: o.color, mat: o.mat, surface: o.surface }); b.gravity({ kind: 'surface', shape, range: o.range ?? 10, g: o.g, priority: o.priority }); return b; }
  // Ordinary floor with ordinary down. size [w, h, d]; top surface is at the body's origin; `tall` is how high the pull reaches.
  floor(pos, size, o = {}) { const [w, h, d] = size, b = this.body({ pos, rot: o.rot, ...o.body }), t = o.tall ?? 16; b.add(S.box(w, h, d, o.round ?? .15), { pos: [0, -h / 2, 0], color: o.color, mat: o.mat, surface: o.surface }); if (o.gravity !== false) b.gravity({ kind: 'dir', shape: S.box(w + 6, t + 14, d + 6), pos: [0, t / 2 - 7, 0], priority: o.priority, flip: o.flip, g: o.g }); return b; }

  // Finds a spot on the ground: returns { pos, up }. `from` is a point near the surface (world space).
  spot(from, lift = 0) { const p = vec(from), down = new THREE.Vector3(), f = this.space.gravity(p, down); if (!f?.g) return { pos: p, up: new THREE.Vector3(0, 1, 0) }; const up = down.clone().negate(), h = this.space.sweep(p.clone().addScaledVector(up, 3), down, 40, .02), body = h?.c.body; return { pos: h ? h.point.addScaledVector(up, lift) : p, up, body: body?.dynamic ? body : null }; }
  // Point on a ball planet from latitude and longitude in degrees (lat 90 = north pole, +Y).
  on(planet, lat, lon, lift = .1) { const a = lat * Math.PI / 180, o = lon * Math.PI / 180, d = new THREE.Vector3(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)); return planet.toWorld(d.multiplyScalar(planet.r + lift)); }

  // Everything below is placed after the solids exist, by dropping it onto the ground at `at`.
  start(at, fwd = [0, 0, 1]) { this.G.startAt = { pos: at, fwd }; }
  actor(make) { this.later.push(make); }
  enemy(type, at, o = {}) { this.actor(() => { const s = this.spot(at, .05); return this.G.spawn(type, s.pos, { up: s.up, ...o }); }); }
  ladle(index, at, o = {}) { this.actor(() => { const s = this.spot(at); return this.G.add(new Ladle(this.G, { index, ...s, body: s.body, ...o })); }); }
  check(at) { this.actor(() => { const s = this.spot(at); return this.G.add(new Checkpoint(this.G, s)); }); }
  // Launcher at `at` that flies the hero to `to`. Returns a handle: handle.actor.setOn(true) to reveal a hidden one.
  whisk(at, to, o = {}) { const h = {}; this.actor(() => { const s = this.spot(at), e = this.spot(to, .4); return h.actor = this.G.add(new Whisk(this.G, { ...s, to: e.pos, toUp: e.up, toBody: e.body, ...o })); }); return h; }
  place(Kind, at, o) { const h = {}; this.actor(() => { const s = this.spot(at); return h.actor = this.G.add(new Kind(this.G, { ...s, ...o })); }); return h; }
  prop(kind, at, o = {}) { return this.place(Prop, at, { kind, ...o }); }
  plate(at, onChange, o = {}) { return this.place(Plate, at, { onChange, ...o }); }
  switch(at, onHit, o = {}) { return this.place(Switch, at, { onHit, ...o }); }
  heap(at, onBuilt, o = {}) { return this.place(Heap, at, { onBuilt, ...o }); }
  // The hero gains a utensil here ('spatula', 'fork', 'pin', 'whisk').
  grant(tool, at, o = {}) { return this.place(Gift, at, { tool, ...o }); }
  // Grapple anchor hanging at an exact point (not dropped to the ground). o.body makes it ride along.
  hook(at, o = {}) { const h = {}; this.actor(() => h.actor = this.G.add(new Hook(this.G, { pos: vec(at), ...o }))); return h; }
  // Steam that lifts the hero. o: { height: 9, power, pulse: [seconds on, seconds off], on }. handle.actor.setOn(false) shuts it.
  vent(at, o = {}) { return this.place(Vent, at, o); }
  // A bubble at an exact point that carries the hero along `pts` and pops at the end. o: { speed }
  bubble(at, pts, o = {}) { const h = {}; this.actor(() => h.actor = this.G.add(new Bubble(this.G, { pos: vec(at), pts, ...o }))); return h; }
  // Serving hatch to another level. o: { fwd: [x, y, z] it faces, color, label, locked: () => true or 'reason' }
  door(at, id, o = {}) { return this.place(Door, at, { id, ...o }); }
  // Breakable wall: only the rolling pin, a slam, a big zap or a fizz gets through. size [w, h, thick]; o: { fwd, color, buttons, onSmash }
  wall(at, size, o = {}) { return this.prop('wall', at, { size, ...o }); }
  // Something that travels through pts ([x, y, z], world, top centre). Returns its body, to dress and stand things on.
  // o: { size: [w, h, d] or shape, speed: 4, pause: 1, loop: true goes round (default there and back), face, color, mat, gravity, on, onArrive(i) }. body.ride.on = false stops it.
  mover(pts, o = {}) { return rail(this, pts, o); }
  // A serving tray that goes back and forth between two points.
  tray(from, to, o = {}) { return rail(this, [from, to], { size: [4, .35, 4], tray: true, color: '#dfe6f2', mat: 'metal', ...o }); }
  // A turning disc or anything you add to it. o: { r: 5, h: .6, speed: radians a second, axis: [0, 1, 0], rot, color, shape, gravity }. body.spin changes the speed.
  spinner(pos, o = {}) { return turntable(this, pos, o); }
  // A see-through, walk-through doorway between two places. See the top of engine/portals.js.
  portal(o) { return addPortal(this.G, o); }
  // Bouncy jelly on a body. pos and up in the body's local space. power 18 is about 5.5 m high.
  jelly(body, pos, o = {}) { const S = this.S, r = o.r || 1.3, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec(o.up || [0, 1, 0]).normalize()); return body.add(S.cyl(r, r * .8, r * .3), { pos: vec(pos).add(new THREE.Vector3(0, r * .4, 0).applyQuaternion(q)), rot: q, color: o.color || '#e0486a', mat: 'jelly', surface: { bounce: o.power || 18, tag: 'unsafe' } }); }
  // Set dressing from set.js, e.g. L.set('teapot', body, { pos, up, turn, scale }).
  set(name, body, o = {}) { return dress(name, body, o, this.rnd, this.G); }
  // Whole arrangements: L.scene.streetFront / scatter / brickRing / gardenPatch / tableSetting / studyNook (body, options). See set/scenes.js.
  get scene() { return sceneKit(this.G); }
  // A boss. o: { body, onDead }. Returns a handle; handle.actor.wake() starts the fight.
  boss(type, at, o = {}) { const h = {}; this.actor(() => { const s = this.spot(at); return h.actor = this.G.add(new BOSSES[type](this.G, { ...s, ...o })); }); return h; }
  // Resting buttons. pts: list of points, or use line() / circle() to make them.
  buttons(pts, lift = .6) { this.actor(() => { for (const p of pts) { const s = this.spot(p, lift); this.G.coins.put(s.pos, s.up, s.body); } }); }
  line(a, b, n) { a = vec(a); b = vec(b); return Array.from({ length: n }, (_, i) => a.clone().lerp(b, n > 1 ? i / (n - 1) : 0)); }
  circle(planet, lat, n, from = 0, to = 360) { return Array.from({ length: n }, (_, i) => this.on(planet, lat, from + (to - from) * i / n, .5)); }
  // Runs fn once when the hero comes within r of a point; or every time with { again: true }.
  near(at, r, fn, o = {}) { this.G.zones.push({ p: vec(at), r, fn, again: o.again, body: o.body, l: o.body ? o.body.toLocal(vec(at)) : null }); }
  say(at, r, text) { this.near(at, r, () => this.G.say(text)); }
  // Camera rules while the hero is inside a volume. o: { dist, pitch, fov, dir: [x,y,z], lift, lead, upRate }
  cam(shape, pos, o, rot) { const m = new THREE.Matrix4().compose(vec(pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)).invert(); this.G.views.push({ shape, m, o: { ...o, dir: o.dir ? new THREE.Vector3(...o.dir) : null } }); }
  every(fn) { this.G.ticks.push(fn); } // fn(dt, time) each step
}
