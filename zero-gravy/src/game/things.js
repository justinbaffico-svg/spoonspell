// Pickups and machinery: buttons, ladles, launchers, clutter, plates, switches, doors and rides.
// Models are in parts.js. Levels place these through builder.js.
import * as THREE from '../../vendor/three.module.min.js';
import { Actor, basis } from './actor.js';
import { input, rumble } from '../engine/input.js';
import { matFor } from '../engine/materials.js';
import { LEVELS } from '../levels/index.js';
import * as S from '../engine/sdf.js';
import * as P from './parts.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), O = new THREE.Object3D(), C = new THREE.Color();
const COLORS = ['#ffcf5a', '#ff9a5a', '#7fe3d4', '#f7a8c0', '#b9a6ff'], T = Math.PI * 2;
const vec = p => (p?.isVector3 ? p.clone() : new THREE.Vector3(...p)), clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)), smooth = k => k * k * (3 - 2 * k), ease = (r, dt) => 1 - Math.exp(-r * dt);

// Any steady direction square to `up`.
export function aside(up, out = V()) { if (Math.abs(up.y) < .95) out.set(0, 1, 0); else out.set(0, 0, 1); return out.addScaledVector(up, -out.dot(up)).normalize(); }

// Something set on the ground (or on a moving body) that keeps its heading.
// o: { pos, up, body, fwd: [x, y, z] world direction to face, turn: extra radians round `up` }
export class Fixture extends Actor {
  constructor(G, o = {}) {
    super(G, o); this.fwd = o.fwd ? vec(o.fwd) : aside(this.up); this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)); if (this.fwd.lengthSq() < 1e-6) aside(this.up, this.fwd); this.fwd.normalize();
    if (o.turn) this.fwd.applyAxisAngle(this.up, o.turn); if (this.on) this.lfwd = this.fwd.clone().transformDirection(this.on.inv); this.plant();
  }
  // Puts the model where the actor is. Cheap to call every step: still things are only placed once.
  plant() { if (this.on?.dynamic) { this.follow(); this.fwd.copy(this.lfwd).transformDirection(this.on.group.matrixWorld); } else if (this.planted) return; this.planted = true; this.root.position.copy(this.pos); basis(this.up, this.fwd, this.root.quaternion); }
  // Adds something you can bump into and stand on, riding on the same body.
  makeSolid(shape, lift, surface = null) {
    const sp = this.G.space, B = this.on?.dynamic ? this.on : (sp.fixtures ||= sp.body({ name: 'fixtures' })), at = B.toLocal(a.copy(this.pos).addScaledVector(this.up, lift)), turn = basis(this.up, this.fwd, new THREE.Quaternion()).premultiply(B.group.getWorldQuaternion(q2).invert());
    this.solid = B.add(shape, { pos: at, rot: turn, visible: false, cam: false, surface });
  }
  dropSolid() { if (this.solid) { this.G.space.removeCollider(this.solid); this.solid = null; } }
  remove() { this.dropSolid(); super.remove(); }
}

// All loose buttons (the currency) in one instanced mesh.
export class Buttons {
  constructor(G, cap = 1200) {
    this.G = G; this.list = []; this.cap = cap; this.chain = 0; this.chainT = 0;
    this.m = new THREE.InstancedMesh(buttonGeo(), new THREE.MeshStandardMaterial({ roughness: .3, emissive: '#5a3510' }), cap); this.m.frustumCulled = false; this.m.count = 0; this.m.setColorAt(0, C.set('#fff')); G.scene.add(this.m);
  }
  // A resting button, placed by a level.
  put(pos, up, body = null) { if (this.list.length < this.cap) this.list.push({ p: pos.clone(), up: up.clone(), v: null, t: Math.random() * 9, c: COLORS[Math.random() * 5 | 0], body, l: body ? body.toLocal(pos) : null, lu: body ? up.clone().transformDirection(body.inv) : null }); }
  // Buttons that spill out of something.
  spill(pos, up, n) { for (let i = 0; i < n && this.list.length < this.cap; i++) { a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5); a.addScaledVector(up, -a.dot(up)).normalize().multiplyScalar(1.5 + Math.random() * 3).addScaledVector(up, 5 + Math.random() * 4); this.list.push({ p: pos.clone(), up: up.clone(), v: a.clone(), t: 0, c: COLORS[Math.random() * 5 | 0], life: 14 }); } }
  // Sends one button to the hero, from anywhere (the goose helper uses this).
  call(i) { const o = this.list[i]; if (o && !o.fly) { o.fly = .01; o.body = null; } }
  update(dt) {
    const G = this.G, p = G.p, heart = p.heart(c), L = this.list; this.chainT -= dt; if (this.chainT < 0) this.chain = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i]; o.t += dt; if (o.body?.dynamic) { o.p.copy(o.l).applyMatrix4(o.body.group.matrixWorld); o.up.copy(o.lu).transformDirection(o.body.group.matrixWorld); }
      if (o.v && !o.fly) { if (o.t > o.life) { L.splice(i, 1); continue; } if (!o.rest) this.fall(o, dt); }
      if (p.dead) continue; const far = o.p.distanceTo(heart);
      // Magnet: buttons lean in from a distance, then leap at the hero.
      if (!o.fly && far < 3.1 && (!o.v || o.t > .35)) { o.fly = .01; o.body = null; o.v = null; }
      if (o.fly) { o.fly += dt; a.copy(heart).sub(o.p); const s = Math.min(far, (3 + o.fly * 70) * dt); o.p.addScaledVector(a, s / (far || 1)); if (far < .55 || o.fly > 1.5) { L.splice(i, 1); this.take(o); } }
    }
    this.draw();
  }
  fall(o, dt) { o.v.addScaledVector(o.up, -24 * dt); o.p.addScaledVector(o.v, dt); if (o.v.dot(o.up) < 0 && this.G.space.touch(o.p, .25)) { o.v.reflect(o.up).multiplyScalar(.45); o.p.addScaledVector(o.up, .06); if (o.v.dot(o.up) < 1.2) o.rest = true; } if (o.t > 4) o.rest = true; }
  take(o) { this.chain++; this.chainT = .8; this.G.gain(1, o.p, this.chain); for (let k = 0; k < 3; k++) this.G.fx.trail(o.p, o.c, .4); }
  draw() {
    const m = this.m, L = this.list, eye = this.G.p.pos; let i = 0; // far-off ones are specks, so they are not drawn
    for (const o of L) { if (o.p.distanceToSquared(eye) > 6400) continue; const left = o.life ? o.life - o.t : 9, s = left < 3 && Math.sin(o.t * 22) < -.2 ? .001 : o.fly ? Math.max(.5, 1 - o.fly * .8) : 1; basis(o.up, aside(o.up, a), O.quaternion); O.rotateY(o.t * (o.fly ? 14 : 2.6)); O.position.copy(o.p); if (!o.v && !o.fly) O.position.addScaledVector(o.up, Math.sin(o.t * 2.4) * .07); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(o.c)); i++; }
    m.count = i; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }
}
// A chunky coat button: soft rim, four holes and a thread cross.
function buttonGeo() {
  const s = new THREE.Shape().absarc(0, 0, .27, 0, T); for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) s.holes.push(new THREE.Path().absarc(x * .075, y * .075, .042, 0, T, true));
  const disc = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .02, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -.025), rim = new THREE.TorusGeometry(.25, .05, 6, 18);
  const g = S.merge([disc, rim]); disc.dispose(); rim.dispose(); return g;
}

// Broken bits. They fall toward whatever is down where they are.
class Debris extends Actor {
  constructor(G) { super(G, {}); this.bits = Array.from({ length: 220 }, () => ({ t: 0, p: V(), v: V(), d: V(), q: new THREE.Quaternion(), w: V(), s: V(), c: new THREE.Color() })); this.i = 0; this.m = new THREE.InstancedMesh(P.chipGeo(), matFor('toy'), 220); this.m.frustumCulled = false; this.m.castShadow = true; for (let i = 0; i < 220; i++) { this.m.setMatrixAt(i, ZERO); this.m.setColorAt(i, C.set('#fff')); } this.root.add(this.m); this.live = false; }
  throw(at, up, colors, n, speed, size) { at = V().copy(at); /* our own copy: callers in this file pass the scratch vector used below */ for (let i = 0; i < n; i++) { const o = this.bits[this.i], k = size * (.5 + Math.random()); o.at = this.i; this.i = (this.i + 1) % 220; o.t = 1.5 + Math.random() * .7; o.p.copy(at).add(a.randomDirection().multiplyScalar(.4)); o.v.randomDirection().multiplyScalar(speed * (.4 + Math.random() * .7)).addScaledVector(up, speed * .8); o.d.copy(up).negate(); o.s.set(k, k * (.25 + Math.random() * .4), k * (.5 + Math.random() * .5)); o.w.randomDirection(); o.q.random(); this.m.setColorAt(o.at, C.set(colors[i % colors.length])); } this.m.instanceColor.needsUpdate = true; this.live = true; }
  update(dt) {
    if (!this.live) return; let any = false; const sp = this.G.space; this.tick = (this.tick || 0) + 1;
    this.bits.forEach((o, i) => {
      if (o.t <= 0) return; any = true; o.t -= dt; if ((this.tick + i) % 8 === 0) sp.gravity(o.p, o.d); o.v.addScaledVector(o.d, 24 * dt); o.p.addScaledVector(o.v, dt);
      if ((this.tick + i) % 2 === 0) { const h = sp.touch(o.p, .1); if (h) { h.c.normal(o.p.x, o.p.y, o.p.z, a); o.p.addScaledVector(a, .1 - h.d); const into = o.v.dot(a); if (into < 0) o.v.addScaledVector(a, -1.4 * into).multiplyScalar(.6); } }
      o.q.premultiply(q.setFromAxisAngle(o.w, Math.min(14, o.v.length() * 1.6) * dt)); O.position.copy(o.p); O.quaternion.copy(o.q); O.scale.copy(o.s).multiplyScalar(Math.min(1, Math.max(.001, o.t * 3))); O.updateMatrix(); this.m.setMatrixAt(i, o.t > 0 ? O.matrix : ZERO);
    }); this.m.instanceMatrix.needsUpdate = true; this.live = any;
  }
  remove() { this.m.geometry.dispose(); this.m.dispose(); super.remove(); }
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
// Throws chunks about. Anyone may call this: debris(G, point, up, ['#c98a4e', ...], 12)
export function debris(G, at, up, colors, n = 10, speed = 5, size = .3) { if (!G.space.debris || G.space.debris.dead) G.space.debris = G.add(new Debris(G)); G.space.debris.throw(at, up, Array.isArray(colors) ? colors : [colors], n, speed, size); }

// The big prize. index 0..2 in each level.
export class Ladle extends Fixture {
  constructor(G, o) {
    super(G, { ...o, r: 1.1 }); this.index = o.index; this.had = G.had(o.index); const color = this.had ? '#7f9be0' : '#ffc94a'; this.spinner = new THREE.Group(); this.spinner.add(P.ladleModel(this.had)); this.spinner.rotation.order = 'YXZ'; this.root.add(this.spinner);
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(1.15, .035, 8, 64), new THREE.MeshBasicMaterial({ color })); this.halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.4, .018, 8, 64), this.halo.material); this.beam = P.beam(color, o.beam ?? 46); this.root.add(this.halo, this.halo2, this.beam);
  }
  update(dt) {
    this.time += dt; this.plant(); const t = this.time, bob = .35 + Math.sin(t * 2) * .13; this.spinner.position.y = bob; this.spinner.rotation.set(.16, t * 1.7, 0);
    this.halo.position.y = this.halo2.position.y = 1.35 + bob * .6; this.halo.rotation.set(Math.PI / 2 + Math.sin(t * 1.3) * .22, Math.cos(t * 1.1) * .22, 0); this.halo2.rotation.set(Math.PI / 2 - Math.sin(t) * .3, Math.sin(t * 1.4) * .3, 0);
    const far = this.G.view.cam.position.distanceTo(this.pos); this.beam.material.uniforms.k.value = (this.had ? .25 : .55) * clamp((far - 5) / 18, .12, 1); this.beam.scale.set(1 + far * .012, 1, 1 + far * .012);
    if (Math.random() < dt * 14) { a.randomDirection().multiplyScalar(1.1).add(this.heart(b)); this.G.fx.trail(a, this.had ? '#9fb4d8' : '#ffe28a', .5); }
  }
  touch() { this.G.ladle(this); this.remove(); }
}

// A giant whisk that flings the hero along an arc to somewhere else.
// The hero drops in, the whisk winds back, whips round once and lets go.
const HOP_IN = .3, WIND_UP = .4, WHIP = .3;
export class Whisk extends Fixture {
  constructor(G, o) {
    super(G, { ...o, r: 1.5, fwd: o.to ? b.copy(o.to).sub(o.pos) : null }); this.to = o.to; this.toUp = o.toUp; this.toBody = o.toBody; this.lto = o.toBody?.dynamic ? o.toBody.toLocal(o.to) : null; this.arc = o.arc ?? .5; this.secs = o.time; this.auto = !!o.auto; this.on_ = o.on !== false; this.spinS = 1; this.wound = 0;
    this.cage = P.whiskCage(); this.cage.position.y = .55; this.wind = P.wind('#ffcf7a', 1.1, 1.7, 3.6, 2); this.root.add(P.whiskBase(), this.cage, this.wind); this.setOn(this.on_);
  }
  setOn(v) { if (v && this.on_ === false && this.planted) { this.G.fx.burst(this.heart(a), { n: 40, speed: 8 }); this.G.emit('open', this.pos); this.grow = 0; } this.on_ = v; this.root.visible = v; }
  update(dt) {
    this.time += dt; this.plant(); if (this.busy && (this.G.p.mode !== 'fly' || this.G.p.path !== this.path)) { this.busy = false; this.wound = 0; } /* something cut the flight short: be ready for the next one */ if (!this.on_) return; const G = this.G, p = G.p; if (this.grow !== undefined && this.grow < 1) { this.grow = Math.min(1, this.grow + dt * 2.2); const k = this.grow; this.root.scale.setScalar(Math.max(.01, 1 + 1.7 * (k - 1) ** 3 + .7 * (k - 1) ** 2)); }
    this.near = p.mode === 'walk' && !p.dead && p.pos.distanceTo(this.pos) < 2.1;
    if (!this.busy) { this.spinS += ((this.near ? 4 : 1) - this.spinS) * ease(4, dt); this.cage.rotation.y += this.spinS * 2 * dt; this.cage.scale.lerp(ONE, ease(6, dt)); } this.wind.material.uniforms.k.value = .22 + this.spinS * .1; this.wind.rotation.y = this.cage.rotation.y;
    if (this.near && !this.busy) { G.prompt('{use} Whisk away', this); if (this.auto || input.hit.use || input.hit.dash) this.go(); }
    if (Math.random() < dt * 9) G.fx.swirl(a.copy(this.pos).addScaledVector(this.up, .4 + Math.random() * 2.6), this.up, this.time, '#ffe28a');
  }
  go() {
    const G = this.G, p = G.p, me = this, start = p.pos.clone(), from = V(), up = V(), tu = V(); this.busy = true; let whipped = false;
    const end = out => (this.lto ? this.toBody.toWorld(this.lto, out) : out.copy(this.to)), dist = this.pos.distanceTo(end(V())), k = Math.max(4, dist * this.arc);
    p.fly(this.path = {
      time: this.secs || Math.max(1.1, Math.min(3.6, .8 + dist / 34)), dir: end(V()).sub(this.pos).normalize(), up: () => tu, wide: Math.min(1, dist / 40),
      pre: HOP_IN + WIND_UP + WHIP,
      // Anticipation, in seconds since the hero climbed in.
      windup(t, dt) {
        up.copy(me.up); p.up.lerp(up, ease(12, dt)).normalize(); p.square(); a.copy(me.pos).addScaledVector(up, .75);
        if (t < HOP_IN) { const s = t / HOP_IN; p.pos.lerpVectors(start, a, smooth(s)).addScaledVector(up, Math.sin(s * Math.PI) * 1.1); p.face(b.copy(end(b)).sub(me.pos), ease(10, dt)); p.windup = 0; return; }
        if (t < HOP_IN + WIND_UP) { const s = smooth((t - HOP_IN) / WIND_UP); if (!me.wound) { me.wound = 1; G.emit('slamStart', me.pos); rumble(.1, .3, 300); } p.windup = s; p.pos.copy(a).addScaledVector(up, -.25 * s); p.fwd.applyAxisAngle(up, 2.6 * dt / WIND_UP); me.cage.rotation.y += 2.6 * dt / WIND_UP; me.cage.scale.set(1 + s * .12, 1 - s * .16, 1 + s * .12); return; }
        const s = (t - HOP_IN - WIND_UP) / WHIP; if (!whipped) { whipped = true; G.emit('swish', me.pos); } p.windup = 1 - s; p.fwd.applyAxisAngle(up, -(T + 2.6) * dt / WHIP); me.cage.rotation.y -= (T + 2.6) * dt / WHIP; me.cage.scale.set(1.12 - s * .22, .84 + s * .4, 1.12 - s * .22); p.pos.copy(a).addScaledVector(p.fwd, .45 * Math.sin(s * Math.PI)).addScaledVector(up, s * 1.2);
        for (let i = 0; i < 2; i++) G.fx.swirl(p.heart(b), up, t * 2 + i, '#ffe28a');
      },
      begin() { from.copy(p.pos); up.copy(me.up); p.windup = 0; me.busy = false; me.wound = 0; me.spinS = 9; p.stretch = 1.4; G.cam.shake(.3); rumble(.8, .8, 200); G.fx.burst(me.heart(a), { n: 50, speed: 11 }); for (let i = 0; i < 24; i++) G.fx.ring(me.pos, up, i / 24, 9, '#ffe28a', .9); },
      at(t, out) { const e = end(c), u = 1 - t, s = t; if (me.toUp) tu.copy(me.toUp); else tu.copy(up); return out.set(0, 0, 0).addScaledVector(from, u * u * u).addScaledVector(d.copy(from).addScaledVector(up, k), 3 * u * u * s).addScaledVector(d.copy(e).addScaledVector(tu, k), 3 * u * s * s).addScaledVector(e, s * s * s); },
    });
  }
}
const ONE = new THREE.Vector3(1, 1, 1);

// A napkin flag on a pole. Touching it moves the restart point here and gives back one biscuit.
export class Checkpoint extends Fixture {
  constructor(G, o) {
    super(G, { ...o, r: 1.2 }); this.open = 0; this.off = P.lamp(false); this.lit = P.lamp(true); this.off.position.y = this.lit.position.y = 2.95; this.lit.visible = false; this.root.add(P.checkBase(), this.off, this.lit);
    this.geo = new THREE.PlaneGeometry(1.3, .85, 10, 5).translate(.65, 0, 0); this.base = this.geo.attributes.position.array.slice(); this.cloth = new THREE.Mesh(this.geo, P.flagCloth()); this.cloth.material.color.set('#8d7fa8'); this.cloth.castShadow = true; this.cloth.position.set(.08, 2.1, 0); this.root.add(this.cloth);
  }
  update(dt) {
    this.time += dt; this.plant(); this.open += ((this.done ? 1 : 0) - this.open) * ease(5, dt); const p = this.geo.attributes.position, k = this.open; // hangs limp until reached, then streams out
    if (Math.abs(k - (this.was ?? -1)) < .001 && this.G.p.pos.distanceTo(this.pos) > 40) return; this.was = k;
    for (let i = 0; i < p.count; i++) { const x = this.base[i * 3], y = this.base[i * 3 + 1], out = .28 + k * .72; p.setXYZ(i, x * out, y - x * (1 - k) * .85, Math.sin(x * 4.5 - this.time * (2 + k * 5)) * (.04 + x * .17 * (.3 + k)) + Math.sin(x * 9) * (1 - k) * .08); } p.needsUpdate = true; this.geo.computeVertexNormals();
  }
  touch(p) {
    if (this.done) return; const G = this.G; for (const o of G.actors) if (o instanceof Checkpoint && o.done) o.dim(); this.done = true; this.lit.visible = true; this.off.visible = false; this.cloth.material.color.set('#ffffff'); this.cloth.material.emissiveIntensity = .35;
    p.setCheck(this.beside(p, V()), p.fwd, this.on?.dynamic ? this.on : null, this.up); p.heal(1); G.reached(this); G.emit('check', this.pos); G.fx.burst(a.copy(this.pos).addScaledVector(this.up, 2.6), { n: 34, speed: 6 }); for (let i = 0; i < 20; i++) G.fx.ring(this.pos, this.up, i / 20, 5, '#ffcf5a');
  }
  // Where the hero comes back: a step past the pole the way they were going, or to some other side if that would be over a drop or in a wall.
  beside(p, out) {
    const S = this.G.space, up = this.up, down = c.copy(up).negate(), f = d.copy(p.fwd).addScaledVector(up, -p.fwd.dot(up)); if (f.lengthSq() < .01) aside(up, f); f.normalize();
    for (let i = 0; i < 4; i++) { let ok = true; for (const far of [.9, 1.35]) { a.copy(this.pos).addScaledVector(up, .7).addScaledVector(f, far); const h = S.sweep(a, down, 1.6, .05); if (!h || h.c.surface?.hurt || (far < 1 && S.touch(a, .35))) ok = false; } if (ok) return out.copy(this.pos).addScaledVector(up, .2).addScaledVector(f, .9); f.applyAxisAngle(up, i === 1 ? Math.PI / 2 : Math.PI); }
    return out.copy(this.pos).addScaledVector(up, .2);
  }
  dim() { this.done = false; this.lit.visible = false; this.off.visible = true; this.cloth.material.color.set('#8d7fa8'); this.cloth.material.emissiveIntensity = .05; }
}

// Smashable clutter. kind: 'crate' 'barrel' 'pot' 'books' 'crockery' 'fizz' (explodes, and sets off others)
// 'trunk' (tough, many buttons) 'wall' (o.size [w, h, thick], o.color; only the rolling pin, a slam, a big zap or a fizz breaks it).
// Solid: they can be stood on and stacked (place two at the same spot). o.onSmash() runs when it breaks.
const HEAVY_BLOWS = ['roll', 'slam', 'mega', 'boom'];
export class Prop extends Fixture {
  constructor(G, o) {
    const kind = o.kind || 'crate', K = P.PROPS[kind] || P.PROPS.crate, size = o.size || [4, 3, .8]; super(G, { ...o, r: kind === 'wall' ? Math.hypot(size[0], size[1]) / 2 : .7, target: true }); this.kind = kind; this.K = K; this.isWall = kind === 'wall'; this.size = size; this.h = this.isWall ? size[1] : K.h; this.hp = this.isWall ? 1 : o.hp ?? K.hp ?? 1; this.n = o.buttons ?? (kind === 'trunk' ? 12 : this.isWall ? 6 : 3); this.onSmash = o.onSmash; this.shake = 0; this.color = o.color || '#c98a6e'; this.bits = this.isWall ? [this.color, '#fff0cf', '#7a4a5a'] : K.bits; this.heavy = this.isWall || !!K.heavy; this.vel = null; this.spin = V();
    this.box = new THREE.Group(); this.box.add(this.isWall ? P.model(`wall${size}${this.color}`, g => P.drawWall(g, ...size, this.color)) : P.model('prop:' + kind, K.draw)); this.root.add(this.box); this.settleHere();
  }
  heart(out = V()) { return out.copy(this.pos).addScaledVector(this.up, this.h / 2); }
  settleHere() { this.vel = null; this.planted = false; this.plant(); this.box.quaternion.identity(); this.box.position.set(0, 0, 0); this.makeSolid(this.isWall ? S.box(...this.size, .06) : this.K.solid(), this.h / 2, { tag: 'unsafe' }); }
  update(dt) {
    if (this.fuse !== undefined && (this.fuse -= dt) <= 0) return this.explode(); if (this.vel) return this.tumble(dt); this.plant();
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); const s = Math.sin(this.shake * 60) * this.shake * .28; this.box.rotation.set(s, 0, s * .7); this.box.scale.setScalar(this.fuse !== undefined ? 1.18 - this.fuse * .5 : 1); }
  }
  hit(i) {
    if (this.dead) return false; const G = this.G;
    if (this.isWall) { if (this.solid && this.solid.d(i.at.x, i.at.y, i.at.z) > i.r + .5) return false; this.shake = .4; if (!HEAVY_BLOWS.includes(i.kind)) { G.emit('land', i.at); G.fx.burst(i.at, { color: '#fff0cf', n: 6, speed: 3, size: .3 }); return true; } this.smash(i.dir); return true; }
    if (i.kind === 'whisk') return false; if (i.kind === 'fork' || (i.kind === 'flip' && !this.heavy)) { this.toss(a.copy(i.dir || this.up).multiplyScalar(i.force).addScaledVector(this.up, 4)); this.thrown = true; return true; }
    this.hp -= i.kind === 'flip' ? 2 : i.dmg; if (this.kind === 'fizz') { this.light(i.kind === 'boom' ? .16 : .4); return true; } if (this.hp > 0) { this.shake = .5; G.emit('land', this.pos); return true; } this.smash(i.dir); return true;
  }
  light(t) { if (this.fuse !== undefined) return; this.fuse = t; this.shake = t; this.G.emit('charged', this.pos); }
  explode() { const G = this.G, p = G.p, at = this.heart(V()), up = this.up.clone(); this.remove(); G.emit('smash', at); G.emit('mega', at); debris(G, at, up, this.bits, 14, 9, .26); G.fx.burst(at, { color: ['#ffd9e2', '#ff8fb0', '#fff6e6'], n: 60, speed: 12, size: .9 }); for (let i = 0; i < 24; i++) G.fx.ring(this.pos, up, i / 24, 12, '#ff8fb0', .9); G.spill(at, up, this.n); G.strike({ at, r: 3.4, dmg: 3, force: 14, kind: 'boom', from: this }); this.neighbours(at); const near = p.pos.distanceTo(this.pos); G.cam.shake(clamp(.7 - near * .04)); if (near < 3.2 && p.mode === 'walk') p.bounce(13); this.onSmash?.(this); } // the hero is only popped into the air, never hurt
  smash(dir) { const G = this.G, at = this.heart(V()), up = this.up.clone(); this.remove(); G.emit('smash', at); if (this.isWall) { for (let i = 0; i < 6; i++) { a.copy(this.pos).addScaledVector(up, this.size[1] * (.2 + (i / 6) * .7)).addScaledVector(b.crossVectors(up, this.fwd), (Math.random() - .5) * this.size[0] * .8); debris(G, a, dir || up, this.bits, 7, 7, .55); } G.cam.shake(.45); rumble(1, .7, 180); } else debris(G, at, up, this.bits, this.kind === 'trunk' ? 16 : 10, 5, .32); G.fx.burst(at, { color: this.bits, n: 16, speed: 5 }); if (this.n) G.spill(at, up, this.n); this.neighbours(at); this.onSmash?.(this); }
  // Whatever was stacked on a broken thing falls down.
  neighbours(at) { for (const o of this.G.actors) if (o !== this && o instanceof Prop && !o.dead && !o.vel && !o.isWall && o.pos.distanceTo(at) < 2.6) { a.copy(o.pos).addScaledVector(o.up, .1); b.copy(o.up).negate(); if (!this.G.space.sweep(a, b, .3, .08, {}) || o.pos.distanceTo(at) < .9) o.toss(a.set(0, 0, 0)); } }
  // Sends it flying. It breaks if it lands hard, and hurts any creature it lands on.
  toss(v) { if (this.isWall) return; this.dropSolid(); this.on = null; if (!this.vel) this.vel = V(); this.vel.copy(v); this.airT = 0; this.spin.randomDirection().multiplyScalar(Math.min(6, v.length() * .6)); this.down ||= this.up.clone().negate(); }
  tumble(dt) {
    const G = this.G, sp = G.space; this.airT += dt; const mid = this.heart(d), f = sp.gravity(mid, a), floats = f && !f.g; /* weightless places give no direction */ if (f) { if (!floats) this.down.copy(a); } else if (this.airT > 6) return this.remove(); if (!this.held && !floats) this.vel.addScaledVector(this.down, 26 * dt); this.held = false; this.pos.addScaledVector(this.vel, dt); this.root.position.copy(this.pos);
    if (this.spin.lengthSq()) { q.setFromAxisAngle(a.copy(this.spin).normalize(), this.spin.length() * dt); this.box.position.set(0, this.h / 2, 0).applyQuaternion(this.box.quaternion.premultiply(q)).multiplyScalar(-1).add(a.set(0, this.h / 2, 0)); }
    const t = sp.touch(this.heart(d), this.h * .45); if (!t || this.vel.dot(this.down) < -1) { if (this.thrown && this.airT > .1 && G.actors.some(o => o.foe && !o.dead && o.heart(a).distanceTo(d) < o.r + .7)) this.land(); return; } const into = this.vel.length(); if (into > 7 || this.thrown) return this.land(); this.up.copy(this.down).negate(); const h = sp.sweep(d, this.down, 2, .05); if (h) this.pos.copy(h.point); aside(this.up, this.fwd); this.on = h?.c.body.dynamic ? h.c.body : null; if (this.on) { this.ride(this.on); this.lfwd = this.fwd.clone().transformDirection(this.on.inv); } this.settleHere(); this.shake = .25; G.emit('land', this.pos);
  }
  land() { if (this.kind === 'fizz') return this.explode(); const at = this.heart(V()); this.up.copy(this.down).negate(); this.smash(); this.G.strike({ at, r: 1.6, dmg: 2, force: 8, kind: 'throw', from: this }); }
}

// Pressed by the hero's weight, or for good if `once` (the default). onChange(down). o.stay: seconds it stays down after the hero steps off.
export class Plate extends Fixture {
  constructor(G, o) { super(G, { ...o, r: 1.1 }); this.once = o.once !== false && !o.stay; this.stay = o.stay || 0; this.onChange = o.onChange; this.down = false; this.left = 0; this.y = .24; this.cap = new THREE.Group(); this.capUp = P.plateCap(false); this.capOn = P.plateCap(true); this.capOn.visible = false; this.cap.add(this.capUp, this.capOn); this.root.add(P.plateBase(), this.cap); }
  update(dt) {
    this.time += dt; this.plant(); const p = this.G.p, on = p.grounded && !p.dead && p.pos.distanceTo(this.pos) < 1.3; if (on) this.left = this.stay; else this.left -= dt; const want = on || (this.down && this.left > 0);
    if (want !== this.down && !(this.once && this.down)) { this.down = want; this.capUp.visible = !want; this.capOn.visible = want; this.G.emit('plate', this.pos); if (want) { rumble(.3, .3, 60); for (let i = 0; i < 16; i++) this.G.fx.ring(this.pos, this.up, i / 16, 4, '#7fe3a4'); } this.onChange?.(want); }
    this.y += ((this.down ? .12 : .24 + Math.sin(this.time * 3) * .02) - this.y) * ease(18, dt); this.cap.position.y = this.y;
  }
  setDown(v) { this.down = v; this.capUp.visible = !v; this.capOn.visible = v; }
}
// A target that answers to spells. needs: null for anything, a kind such as 'flip', or a list of kinds. onHit(times)
export class Switch extends Fixture {
  constructor(G, o) { super(G, { ...o, r: .8, target: true }); this.needs = o.needs || null; this.onHit = o.onHit; this.count = 0; this.ring = 0; this.no = 0; this.turn = 0; const key = Array.isArray(this.needs) ? this.needs[0] : this.needs; this.a = P.switchTop(key, false); this.b = P.switchTop(key, true); this.b.visible = false; this.bell = new THREE.Group(); this.bell.position.y = .28; this.bell.add(this.a, this.b); this.root.add(P.switchBase(), this.bell); }
  wants(kind) { return !this.needs || (Array.isArray(this.needs) ? this.needs.includes(kind) : this.needs === kind); }
  update(dt) {
    this.time += dt; this.plant(); this.ring = Math.max(0, this.ring - dt); this.no = Math.max(0, this.no - dt); this.b.visible = this.ring > 0 || !!this.stayLit; this.a.visible = !this.b.visible;
    this.turn += (0 - this.turn) * ease(5, dt); this.bell.rotation.set(this.turn, 0, Math.sin(this.no * 50) * this.no * .4); const s = Math.sin(this.ring * 30) * this.ring; this.bell.scale.set(1 + s * .25, 1 - s * .3, 1 + s * .25);
  }
  hit(i) { if (!this.wants(i.kind)) { if (i.kind !== 'zap' || this.no <= 0) this.G.emit('land', this.pos); this.no = .35; return true; } if (this.ring > 0) return true; this.ring = .5; this.count++; if (i.kind === 'flip') this.turn = -T; this.G.emit('ding', this.pos); this.G.fx.burst(this.heart(a), { color: ['#7fe3a4', '#fff0a8'], n: 20, speed: 5 }); this.onHit?.(this.count); return true; }
}

// A muddle of parts that the hero tidies into something useful by holding {use}. onBuilt() runs at the end.
// o.into: a finished body; it is hidden at first, its solid parts lie in the pile and fly to their places, then it is switched on.
// o.build: [{ shape, pos, rot, color, mat, surface }] parts to make instead; positions are local to `into`, or to the pile itself.
// With neither, the pile whirls together and onBuilt() should enable something.
export class Heap extends Fixture {
  constructor(G, o) {
    super(G, { ...o, r: 1.6 }); this.need = o.need || 1.6; this.t = 0; this.onBuilt = o.onBuilt; this.label = o.label || 'Tidy'; this.into = o.into || null; this.build = o.build || null; this.pieces = []; const list = this.build || (this.into ? this.into.colliders.filter(c => c.look?.visible !== false).slice(0, 40).map(c => ({ c })) : null);
    if (this.into && !this.build) this.into.setEnabled(false);
    if (list) for (const p of list) this.addPiece(p.c ? { shape: p.c.shape, m: p.c.m.clone(), color: p.c.look?.color, mat: p.c.look?.mat } : { shape: p.shape, m: new THREE.Matrix4().compose(vec(p.pos || [0, 0, 0]), p.rot?.isQuaternion ? p.rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot || [0, 0, 0]))), ONE), color: p.color, mat: p.mat });
    else for (let i = 0; i < 10; i++) this.addPiece({ shape: [S.box(.9, .22, .4, .06), S.cyl(.3, .3, .08), S.box(.5, .5, .5, .08), S.cyl(.09, 1, .04)][i % 4], color: ['#c98a4e', '#c8536b', '#2fb3a4', '#ffcf5a'][i % 4] });
  }
  addPiece({ shape, m, color = '#c98a4e', mat = 'toy' }) {
    const geo = shape.geo(), n = geo.attributes.position.count, k = new THREE.Color(color), arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = k.r; arr[i * 3 + 1] = k.g; arr[i * 3 + 2] = k.b; } geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    const mesh = new THREE.Mesh(geo, matFor(mat)); mesh.castShadow = true; mesh.receiveShadow = true; this.G.scene.add(mesh); const i = this.pieces.length, ang = i * 2.4, rad = .35 + Math.sqrt(i) * .42, s = Math.min(1, .75 / shape.R); // big parts wait in the pile as small toys of themselves
    this.pieces.push({ mesh, m, s, rest: new THREE.Vector3(Math.cos(ang) * rad, .28 + (i % 3) * .24, Math.sin(ang) * rad), rq: new THREE.Quaternion().random(), hop: Math.random() * 9, k: 0, spin: Math.random() * T });
  }
  update(dt) {
    this.time += dt; this.plant(); const G = this.G, p = G.p, near = p.grounded && !p.dead && p.pos.distanceTo(this.pos) < 3.2; this.held = near && input.on.use;
    if (near) G.prompt('Hold {use} to ' + this.label.toLowerCase(), this);
    if (this.held) { this.t += dt * (G.save.hero === 'moss' ? 1.45 : 1); p.tidying = true; p.face(b.copy(this.pos).sub(p.pos), ease(8, dt)); G.fx.swirl(a.copy(this.pos), this.up, this.t, '#ffe28a'); if ((this.tock = (this.tock || 0) - dt) < 0) { this.tock = .16; G.emit('swish', this.pos); } }
    const n = this.pieces.length, done = this.t / this.need; this.pieces.forEach((o, i) => this.move(o, clamp(done * (n * .6 + 3) / 2 - i * .3, 0, 1), dt));
    if (this.t > this.need && this.pieces.every(o => o.k > .98)) this.finish();
  }
  move(o, want, dt) {
    o.k += (want - o.k) * ease(12, dt); const k = o.k, e = smooth(clamp(k)); o.hop -= dt; if (o.hop < 0) o.hop = 1.2 + Math.random() * 3; const hop = o.hop < .4 && k < .02 ? Math.sin(o.hop / .4 * Math.PI) * .35 : 0;
    a.copy(o.rest).applyQuaternion(this.root.quaternion).add(this.pos).addScaledVector(this.up, hop); q.copy(this.root.quaternion).multiply(o.rq); if (hop) q.multiply(q2.setFromAxisAngle(Y, Math.sin(o.hop * 30) * .15)); let s = o.s;
    if (o.m) { m4.multiplyMatrices(this.into ? this.into.group.matrixWorld : this.root.matrixWorld, o.m).decompose(b, q2, c); a.lerp(b, e).addScaledVector(this.up, Math.sin(e * Math.PI) * 1.8); q.slerp(q2, e); s += (c.x - s) * e; } else { b.copy(this.pos).addScaledVector(this.up, 1.2 + e); o.spin += dt * 9 * e; c.copy(this.fwd).applyAxisAngle(this.up, o.spin).multiplyScalar(1.1 * (1 - e * .6)); b.add(c); a.lerp(b, e); s *= 1 - e * .35; }
    if (e > .03 && e < .97 && Math.random() < dt * 20) this.G.fx.trail(a, '#ffe28a', .4); o.mesh.position.copy(a); o.mesh.quaternion.copy(q); o.mesh.scale.setScalar(s);
  }
  finish() { const G = this.G; if (this.build) { const B = this.into || G.space.body({ pos: this.pos, rot: this.root.quaternion.clone() }); for (const p of this.build) B.add(p.shape, p); this.made = B; } else if (this.into) this.into.setEnabled(true); G.emit('built', this.pos); G.cam.shake(.15); rumble(.5, .7, 160); G.fx.burst(this.heart(a), { n: 50, speed: 9 }); this.remove(); this.onBuilt?.(this.made); }
  remove() { for (const o of this.pieces) { o.mesh.removeFromParent(); o.mesh.geometry.dispose(); } super.remove(); }
}
const Y = new THREE.Vector3(0, 1, 0);

// Gives the hero a utensil for good. tool: 'spatula' 'fork' 'pin' 'whisk'
export class Gift extends Fixture {
  constructor(G, o) { super(G, { ...o, r: 1.2 }); this.tool = o.tool; this.item = P.toolModel(this.tool); this.item.scale.setScalar(1.15); this.beam = P.beam('#ffe9b0', 9, 1); this.beam.position.y = .9; this.halo = new THREE.Mesh(new THREE.TorusGeometry(1, .03, 8, 48), new THREE.MeshBasicMaterial({ color: '#ffe9b0' })); this.halo.rotation.x = Math.PI / 2; this.root.add(P.platter(), this.item, this.beam, this.halo); this.got = -1; }
  update(dt) {
    this.time += dt; this.plant(); this.item.rotation.y += dt * (this.got >= 0 ? 5 : 1.6); this.halo.position.y = 1.5 + Math.sin(this.time * 1.6) * .35;
    if (this.got < 0) { this.item.position.y = 1.35 + Math.sin(this.time * 2) * .1; if (Math.random() < dt * 8) this.G.fx.trail(a.randomDirection().add(this.heart(b)), '#ffe9b0', .5); return; }
    // The moment: the utensil sails up over the hero's raised hand while the camera swings round to the front.
    const p = this.G.p; this.got += dt; const k = smooth(clamp(this.got / .5)); a.copy(p.pos).addScaledVector(p.up, 2.1 + Math.sin(this.got * 3) * .06); this.root.worldToLocal(a); this.item.position.lerpVectors(b.set(0, 1.35, 0), a, k).y += Math.sin(k * Math.PI) * .8; this.item.scale.setScalar(1.15 * (1 - smooth(clamp((this.got - .4) / .22)))); /* it lands in the raised hand, where the model draws it */ p.holdUp = 1; p.face(this.look, ease(12, dt)); if (Math.random() < dt * 40) this.G.fx.trail(b.randomDirection().multiplyScalar(1.4).addScaledVector(p.up, 2.4).add(p.pos), ['#ffe28a', '#fff6e6'], .7); if (this.got > 2.5) this.end();
  }
  touch(p) {
    if (this.got >= 0 || p.mode !== 'walk') return; this.got = 0; const G = this.G, t = G.save.tools; if (!t.includes(this.tool)) t.push(this.tool); p.tools.select(this.tool); this.r = 0; p.mode = 'hold'; p.vel.set(0, 0, 0); G.emit('gift', this.pos); rumble(.4, .7, 400);
    this.look = G.cam.f.clone().negate().addScaledVector(p.up, 0); const eye = p.pos.clone().addScaledVector(p.up, 2.1).addScaledVector(this.look, 6.4).addScaledVector(V().crossVectors(p.up, this.look), 1.4), at = p.pos.clone().addScaledVector(p.up, 2); if (!G.space.sweep(at, V().copy(eye).sub(at).normalize(), eye.distanceTo(at), .3, { cam: true })) G.cam.cut({ pos: eye, look: at, up: p.up.clone(), time: 2.6, blend: .45, fov: 46 }); G.ui.gift?.(this.tool);
  }
  end() { const p = this.G.p; if (p.mode === 'hold' && !this.G.over) p.mode = 'walk'; p.holdUp = 0; this.G.ui.store(); this.G.fx.burst(p.heart(a), { n: 30, speed: 6 }); this.remove(); }
}

// Anchor for the grappling fork. Stays where it is put (not dropped to the ground).
// o.land: [x, y, z] swings the hero on to that exact spot instead of just hopping off.
export class Hook extends Actor {
  constructor(G, o) { super(G, { ...o, r: .7 }); this.isHook = true; this.land = o.land ? vec(o.land) : null; this.ringM = P.hookModel(); this.root.add(this.ringM, P.meatball()); this.kick = 0; }
  heart(out = V()) { return out.copy(this.pos); }
  update(dt) { this.time += dt; this.follow(); this.kick *= Math.exp(-3 * dt); this.root.position.copy(this.pos); this.root.quaternion.slerp(this.G.view.cam.quaternion, ease(6, dt)); this.ringM.rotation.z += dt * (.8 + this.kick * 14); this.root.scale.setScalar(1 + this.kick * .35 + Math.sin(this.time * 2.4) * .04); }
}

// Steam that lifts the hero. height: how far up it carries. on/pulse: steady, or [seconds on, seconds off].
export class Vent extends Fixture {
  constructor(G, o) { super(G, { ...o, r: 1.2 }); this.height = o.height ?? 9; this.power = o.power ?? 15; this.pulse = o.pulse || null; this.open = o.on !== false; this.k = this.open ? 1 : 0; this.air = P.wind('#e6f2ff', 1.05, 1.5, this.height + 1.5, 1); this.root.add(P.ventModel(), this.air); }
  setOn(v) { this.open = v; }
  get blowing() { return this.open && (!this.pulse || this.time % (this.pulse[0] + this.pulse[1]) < this.pulse[0]); }
  update(dt) {
    this.time += dt; this.plant(); const on = this.blowing, p = this.G.p; if (on && !this.was) this.G.emit('splash', this.pos); this.was = on; this.k += ((on ? 1 : .06) - this.k) * ease(6, dt); this.air.material.uniforms.k.value = this.k * .8; this.air.scale.y = .15 + this.k * .85;
    if (Math.random() < this.k * dt * 26) { a.randomDirection().multiplyScalar(.7).add(this.pos); this.G.fx.add(a, b.copy(this.up).multiplyScalar(9 + Math.random() * 5), '#8fa6c4', .9, this.height / 13, { drag: .4 }); }
    if (on) p.lift(this.pos, this.up, 1.55, this.height, this.power, dt);
  }
}

// A bubble that picks the hero up and floats along pts ([x, y, z] list) to the end. Pops on a jump, or if it bumps something.
export class Bubble extends Actor {
  constructor(G, o) { super(G, { ...o, r: 1.1 }); this.pts = [this.pos.clone(), ...o.pts.map(vec)]; this.curve = new THREE.CatmullRomCurve3(this.pts, false, 'centripetal'); this.len = this.curve.getLength(); this.speed = o.speed ?? 5; this.home = this.pos.clone(); this.skin = P.bubbleSkin(1.45); this.root.add(this.skin); this.s = 0; this.wait = 0; this.size = 0; }
  heart(out = V()) { return out.copy(this.pos); }
  update(dt) {
    this.time += dt; const p = this.G.p; if (this.wait > 0) { this.wait -= dt; this.root.visible = this.wait <= 0; this.size = 0; return; } this.size += (1 - this.size) * ease(4, dt); const w = Math.sin(this.time * 3) * .035 + (this.jig || 0) * Math.sin(this.time * 25) * .12; this.jig = (this.jig || 0) * Math.exp(-4 * dt); this.root.scale.set(this.size * (1 + w), this.size * (1 - w), this.size * (1 + w));
    if (!this.rider) { this.root.position.copy(this.pos).addScaledVector(p.up, Math.sin(this.time * 1.5) * .15); return; }
    if (p.mode !== 'ride' || p.rider !== this) { this.rider = false; this.pop(); return; } this.root.position.copy(this.pos);
  }
  touch(p) { if (this.wait > 0 || this.rider || p.mode !== 'walk') return; this.rider = true; this.jig = 1; p.board(this); this.G.emit('boil', this.pos); }
  // Called by the hero each step while inside.
  ride(p, dt) { const was = this.pos.clone(); this.s = Math.min(this.len, this.s + this.speed * dt * Math.min(1, .25 + this.s * .4)); this.curve.getPointAt(this.s / this.len, this.pos); p.vel.copy(this.pos).sub(was).divideScalar(dt); if (this.G.space.gravity(this.pos, a)?.g && a.lengthSq() > .5) p.up.lerp(a.negate(), ease(2.5, dt)).normalize(); p.square(); p.face(p.vel, ease(4, dt)); p.pos.copy(this.pos).addScaledVector(p.up, -.85 + Math.sin(this.time * 2) * .08); if (input.hit.jump) { this.pop(); p.leaveRide(p.vel.multiplyScalar(.7).addScaledVector(p.up, 11)); } else if (this.s >= this.len || (this.s > 2.5 && this.G.space.touch(this.pos, 1))) { this.pop(); p.leaveRide(p.vel.multiplyScalar(.6).addScaledVector(p.up, 5)); } }
  pop() { this.rider = false; this.G.emit('pop', this.pos); this.G.fx.burst(this.pos, { color: ['#bfefff', '#ffd9f2', '#e6ffd9'], n: 40, speed: 6 }); this.pos.copy(this.home); this.s = 0; this.wait = 2; this.root.visible = false; }
}

// A serving hatch to another level. o: { color, locked: () => bool, label }. Walk in and press {use}.
export class Door extends Fixture {
  constructor(G, o) {
    super(G, { ...o, r: 1.6 }); this.id = o.id; const meta = LEVELS.find(l => l.id === o.id) || { name: o.id }; this.name = o.label || meta.name; this.locked = o.locked || (() => false); const color = o.color || '#c8536b'; this.view = P.wind(o.glow || '#ffd76a', .9, .9, .02, 2); this.pane = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), new THREE.MeshBasicMaterial({ color: o.glow || '#ffd76a' })); this.pane.position.set(0, 1.6, -.05); this.pane.scale.set(1, 1.55, 1);
    this.shut = P.model('doorShut' + color, g => { for (let i = 0; i < 6; i++) g.add(S.box(1.96, .36, .12, .05), { pos: [0, .5 + i * .42, 0], color: i % 2 ? '#8f5a32' : '#a86c3b', mat: 'wood' }); g.add(S.sphere(.12), { pos: [0, .5, .12], color: '#ffd35c', mat: 'brass' }); }); this.k = 0; this.card = P.sign(this.name); this.card.position.set(0, 4.35, 0); this.root.add(P.doorFrame(color), this.pane, this.shut, this.card);
  }
  heart(out = V()) { return out.copy(this.pos).addScaledVector(this.up, 1.2); }
  update(dt) {
    this.time += dt; this.plant(); const G = this.G, p = G.p, shut = this.locked(), near = p.mode === 'walk' && p.pos.distanceTo(this.pos) < 2.4; this.k += ((near && !shut ? 1 : 0) - this.k) * ease(7, dt); this.shut.position.y = this.k * 2.3; this.shut.scale.y = 1 - this.k * .75; this.pane.material.color.set('#ffd76a').multiplyScalar(.8 + this.k * .8 + Math.sin(this.time * 3) * .1);
    if (near && !this.gone) { if (shut) G.prompt(typeof shut === 'string' ? shut : 'This hatch is shut', this); else { G.prompt('{use} ' + this.name, this); if (input.hit.use) this.enter(); } }
  }
  enter() { this.gone = true; const G = this.G, p = G.p; p.mode = 'hold'; G.emit('portal', this.pos); G.fx.burst(this.heart(a), { n: 50, speed: 7 }); G.ui.wipe?.(); G.after(.55, () => G.start(this.id, G.level.id)); }
}
