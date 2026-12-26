// The utensils. The spoon always works on "zap"; the selected utensil works on "tool" and may be held.
import * as THREE from '../../vendor/three.module.min.js';
import { input, rumble } from '../engine/input.js';
import { Mover } from '../engine/space.js';
import { Actor, basis } from './actor.js';
import * as P from './parts.js';
import { aside } from './things.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), down = V(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ease = (r, dt) => 1 - Math.exp(-r * dt), clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)), smooth = k => k * k * (3 - 2 * k);
export const TOOLS = { spatula: { name: 'Spatula of Flipping', tip: '{tool} to flip things over' }, fork: { name: 'Grappling Fork', tip: '{tool} to grab a meatball ring' }, pin: { name: 'Rolling Pin', tip: 'Hold {tool} to ride' }, whisk: { name: 'Whisk of Weather', tip: '{tool} to stir up a whirlwind' } };
export const ORDER = ['spatula', 'fork', 'pin', 'whisk'];
const REACH = 22, TOP = 17;

export class Tools {
  constructor(G, p) {
    this.G = G; this.p = p; this.cd = 0; this.charge = 0; this.chain = 0; this.chainT = 0; this.bolts = []; this.toolCd = 0; this.want = 0; this.queued = 0; this.whirls = [];
    this.spot = P.marker('#ffe9a0'); this.grab = P.marker('#ff9a3c'); G.scene.add(this.spot, this.grab); this.scan = 0; this.catch_ = null; this.fork = null; this.rollV = 0; this.wobble = 0; this.bumped = new Map();
  }
  // ---- choosing ------------------------------------------------------------
  get owned() { return ORDER.filter(t => this.G.save.tools.includes(t)); }
  get current() { const s = this.G.save, list = s.tools; return list.includes(s.tool) ? s.tool : ORDER.find(t => list.includes(t)) || null; }
  select(t) { if (!this.G.save.tools.includes(t)) return; const was = this.current; this.G.save.tool = t; if (t !== was) { this.drop(); this.G.emit('ui'); this.G.ui.tool?.(t, this.G); } }
  choose() { const I = input, L = this.owned; if (!L.length) return; const i = L.indexOf(this.current); if (I.hit.next) this.select(L[(i + 1) % L.length]); if (I.hit.prev) this.select(L[(i + L.length - 1) % L.length]); ['one', 'two', 'three', 'four'].forEach((k, n) => { if (I.hit[k]) this.select(ORDER[n]); }); }
  // Lets go of whatever the utensil was doing.
  drop() { if (this.p.rolling) this.endRoll(); if (this.fork) this.endFork(); }

  // ---- each step -------------------------------------------------------------
  update(dt) {
    this.cd -= dt; this.toolCd -= dt; this.want -= dt; this.chainT -= dt; this.wobble = Math.max(0, this.wobble - dt); this.mark = this.aim(); this.choose(); this.spoon(dt); this.utensil(dt); for (const s of this.bolts) if (s.on) this.fly(s, dt); this.marks(dt);
  }
  // While the hero is being carried (whisk, bubble, zip): spells already in the air carry on, nothing new starts.
  coast(dt) { this.spot.visible = this.grab.visible = false; for (const s of this.bolts) if (s.on) this.fly(s, dt); if (this.p.rolling) this.endRoll(); if (this.fork && this.p.mode !== 'zip') this.endFork(); this.charge = 0; this.ready = false; }
  utensil(dt) {
    const { p, G } = this, I = input, t = this.current; if (I.hit.tool) this.want = .16; if (this.fork) this.moveFork(dt); if (p.rolling && (!I.on.tool || t !== 'pin')) this.endRoll();
    if (t === 'fork') { if ((this.scan -= dt) < 0) { this.scan = .08; this.catch_ = this.seek(); } } else this.catch_ = null;
    if (t === 'pin' && I.on.tool && !p.rolling && p.grounded && p.busy <= 0 && this.toolCd <= 0) this.startRoll(); if (this.want <= 0 || !t || this.toolCd > 0 || p.busy > 0) return;
    if (t === 'spatula') { this.want = 0; this.flip(); } else if (t === 'fork' && !this.fork) { this.want = 0; this.throwFork(); } else if (t === 'whisk') { this.want = 0; this.stir(); }
  }
  // Shows what a spell (gold) and the fork (orange) would go for.
  marks(dt) {
    const { p, G } = this, cam = G.view.cam, put = (m, o, col, k) => { const on = !!o && !o.dead; m.visible = on; if (!on) { m.k = 0; return; } o.heart(b); m.k = (m.k || 0) + (1 - (m.k || 0)) * ease(12, dt); if (m.last !== o) { m.last = o; m.k = 0; } if (m.col !== col) m.paint(m.col = col); m.position.copy(b).addScaledVector(a.copy(cam.position).sub(b).normalize(), o.r); m.quaternion.copy(cam.quaternion); m.rotateZ(G.time * 1.4); m.scale.setScalar(Math.max(o.r * .8, b.distanceTo(cam.position) * .028) * k * (2.2 - m.k * 1.2)); };
    const t = this.mark, close = t && (p.aiming || (t.foe && t.heart(b).distanceTo(p.pos) < 12)); put(this.spot, close ? t : null, p.aiming ? '#ffd35c' : '#8ff5e2', p.aiming ? 1 : .8); const f = this.fork ? null : this.catch_; put(this.grab, f, f?.isHook ? '#ff9a3c' : '#ff7fa8', 1.15);
  }

  // ---- spoon -----------------------------------------------------------------
  // Best thing to aim at: near, in front, in sight. Returns an actor or null.
  aim(range = 15, cone = .35) { const { p, G } = this; let best = null, bs = Infinity; const eye = p.heart(a), dir = p.aiming ? G.cam.f : p.fwd; for (const o of G.actors) { if (o.dead || !o.target) continue; o.heart(b).sub(eye); const d = b.length(); if (d > range) continue; const k = b.dot(dir) / (d || 1); if (d > 2.4 && k < (p.aiming ? .85 : cone)) continue; const s = d * (1.9 - k) - (o.foe ? 4 : 0) - (o === this.mark ? .6 : 0); if (s < bs) { bs = s; best = o; } } return best; }
  spoon(dt) {
    const { p, G } = this, I = input; this.queued -= dt; if (I.hit.zap) this.queued = .2; if (p.rolling) { this.charge = 0; this.ready = false; return; }
    if (I.on.zap) { this.charge += dt; if (this.charge > .75 && !this.ready) { this.ready = true; G.emit('charged'); rumble(.1, .5, 60); } if (this.charge > .3) G.fx.swirl(p.heart(b), p.up, this.charge, this.ready ? '#ffb35c' : '#8ff5e2'); }
    if (this.queued > 0 && this.cd <= 0 && p.busy <= 0) { this.queued = 0; const near = G.actors.some(o => !o.dead && o.target && o.heart(b).distanceTo(p.heart(a)) < 2.1 + o.r); if (near && p.grounded) this.whack(); else this.zap(); }
    if (!I.on.zap) { if (this.ready) this.zap(true); this.ready = false; this.charge = 0; }
  }
  zap(mega = false) {
    const { p, G } = this, t = this.mark; if (t) p.face(b.copy(t.pos).sub(p.pos), 1); let s = this.bolts.find(s => !s.on); if (!s) { s = { m: G.fx.orb('#fff0a8'), pos: V(), dir: V(), up: V() }; this.bolts.push(s); }
    Object.assign(s, { on: true, t: 1.5, mega, target: t, field: p.field }); p.heart(s.pos).addScaledVector(p.fwd, .6); s.dir.copy(p.aiming && !t ? G.cam.cam.getWorldDirection(b) : p.fwd); s.free = p.aiming && !t; s.up.copy(p.up); s.m.visible = true; s.m.scale.setScalar(mega ? 1 : .34); this.cd = .24; p.swing = 1; if (mega) p.vel.addScaledVector(p.fwd, p.grounded ? -5 : -2); G.emit(mega ? 'mega' : 'zap'); rumble(.1, mega ? .8 : .25, mega ? 140 : 50);
  }
  // Bolts hug the ground they were cast from, so on a small planet they go all the way round.
  fly(s, dt) {
    const G = this.G, sp = 24; s.t -= dt; if (s.target && !s.target.dead) { s.target.heart(b).sub(s.pos).normalize(); s.dir.lerp(b, 1 - Math.exp(-14 * dt)).normalize(); } else if (!s.free) { const f = G.space.gravity(s.pos, down, s.field); if (f && f.g) { s.field = f; if (G.p.flipped && f.flip) down.negate(); b.copy(down).negate(); s.dir.applyQuaternion(Q.setFromUnitVectors(s.up, b)); s.up.copy(b); s.dir.addScaledVector(b, -s.dir.dot(b)).normalize(); } }
    const ahead = G.space.sweep(s.pos, s.dir, sp * dt, .12); if (ahead) s.pos.copy(ahead.point); else s.pos.addScaledVector(s.dir, sp * dt); /* half a metre a step would jump clean over a thin panel */ s.m.position.copy(s.pos); G.fx.trail(s.pos, Math.random() < .5 ? '#ffd77a' : '#8ff5e2', s.mega ? .9 : .45);
    const info = { at: s.pos, r: s.mega ? .8 : .35, dmg: s.mega ? 3 : 1, dir: s.dir, force: s.mega ? 13 : 5, kind: s.mega ? 'mega' : 'zap', from: G.p }; const hit = G.strike(info, true), wall = !hit && (ahead || G.space.touch(s.pos, .15));
    if (hit || wall || s.t < 0) { if (s.mega) { if (hit) G.freeze(.05); G.strike({ ...info, r: 2.6, dmg: 2, kind: 'boom' }); G.cam.shake(.2); } if (wall) wall.c.surface?.onZap?.(info, wall.c); G.fx.burst(s.pos, { color: '#fff0b8', n: s.mega ? 26 : 9, speed: s.mega ? 7 : 4 }); G.emit('zapHit', s.pos); s.on = false; s.m.visible = false; }
  }
  whack() { const { p, G } = this, n = this.chain = this.chainT > 0 ? (this.chain + 1) % 3 : 0, end = n === 2, t = this.mark; this.chainT = .7; this.cd = end ? .4 : .2; p.swing = 1; p.combo = n; if (end) p.spin = 1; if (t) p.face(b.copy(t.pos).sub(p.pos), 1); const gap = t ? t.heart(b).distanceTo(p.pos) - t.r : 0; p.vel.addScaledVector(p.fwd, 2.5 + clamp(gap, 0, 2.5) * 2.4); p.heart(a).addScaledVector(p.fwd, end ? 0 : .9); const any = G.strike({ at: a, r: end ? 2.6 : 1.7, dmg: end ? 2 : 1, dir: end ? null : p.fwd, force: end ? 15 : 5, kind: 'whack', from: p }); G.emit(any ? 'whack' : 'swish'); if (any) { rumble(.3, .6, 70); G.freeze(end ? .07 : .025); if (end) G.cam.shake(.25); } for (let i = 0; i < 10; i++) G.fx.ring(p.heart(b), p.up, i / 10, 2.5, end ? '#ffb35c' : '#8ff5e2'); }

  // ---- spatula ---------------------------------------------------------------
  flip() {
    const { p, G } = this; this.toolCd = .42; p.flipSwing = 1; p.swing = 1; if (p.field?.flip && p.field.g && this.ceiling()) { this.turnOver(); return; }
    if (!p.grounded && !p.slapped) { p.slapped = true; p.setClimb(Math.max(p.climb(), 5)); } // a flap in the air buys a little height, once per jump
    p.busy = .12; p.heart(a).addScaledVector(p.fwd, 1.1); const any = G.strike({ at: a, r: 1.7, dmg: 1, dir: b.copy(p.fwd).multiplyScalar(.55).addScaledVector(p.up, .95).normalize().clone(), force: 13, kind: 'flip', from: p }); G.emit(any ? 'flip' : 'swish'); if (any) { G.freeze(.06); G.cam.shake(.25); rumble(.6, .5, 110); }
    for (let i = 0; i < 12; i++) { const k = i / 11; G.fx.add(c.copy(p.heart(b)).addScaledVector(p.fwd, .7 + Math.sin(k * 3) * .7).addScaledVector(p.up, -.7 + k * 2), b.copy(p.up).multiplyScalar(5), i % 2 ? '#ffe28a' : '#fff6e6', .5, .3); }
  }
  // Is there anything overhead to land on? Looks a little to each side as well, because players are rarely exactly under it.
  ceiling() { const { p, G } = this; p.heart(c); for (const [f, r] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) { a.copy(c).addScaledVector(p.fwd, f).addScaledVector(b.crossVectors(p.up, p.fwd), r); if ((f || r) && G.space.touch(a, .1)) continue; if (G.space.sweep(a, p.up, 60, .2)) return true; } return false; }
  turnOver() {
    const { p, G } = this, up = p.up.clone(); p.leave(); p.flipped = !p.flipped; p.flipT = .75; p.tumble = 1; p.hops = 0; p.slam = 0; p.jumping = false; p.dashT = 0; p.setClimb(Math.max(p.climb(), 7));
    p.down.copy(up); Q.setFromAxisAngle(p.fwd, .12); p.pos.addScaledVector(up, p.h / 2); p.up.applyQuaternion(Q); p.square(); p.pos.addScaledVector(p.up, -p.h / 2); // a nudge to one side keeps the heading the same all the way over
    G.emit('flip'); rumble(.5, .7, 200); for (let i = 0; i < 24; i++) G.fx.ring(p.pos, up, i / 24, 6, i % 2 ? '#ffe28a' : '#b9a6ff'); this.toolCd = .5;
  }

  // ---- fork ------------------------------------------------------------------
  // Hooks and light creatures near the middle of the view, that nothing is in the way of.
  seek() {
    const { p, G } = this, cam = G.view.cam, eye = cam.position, dir = cam.getWorldDirection(c), list = []; p.heart(a);
    for (const o of G.actors) { if (o.dead || !(o.isHook || o.needs === 'fork' || o.forkable || (o.foe && o.r < 1.3 && !o.noFork))) continue; const d = o.heart(b).distanceTo(a); if (d > REACH + (o.isHook ? 2 : 0) || d < (o.isHook ? 2.6 : 1.6) || o === this.last) continue; const k = this.offCentre(b.sub(eye).normalize(), dir); if (k > (o.isHook ? .75 : .5)) continue; list.push({ o, s: k + d / REACH * .35 + (o.isHook ? 0 : p.aiming ? .15 : .45) - (o === this.catch_ ? .12 : 0) }); }
    list.sort((x, y) => x.s - y.s); for (const { o } of list.slice(0, 4)) if (this.clear_(o)) return o; return null;
  }
  // How far from the middle of the view, in radians. Up and down count for much less than side to side,
  // since hooks hang high and players look at the ground.
  offCentre(to, dir) { const { p } = this, u1 = to.dot(p.up), u2 = dir.dot(p.up), x = V().copy(to).addScaledVector(p.up, -u1), y = V().copy(dir).addScaledVector(p.up, -u2); if (x.length() < .25) return .3 + Math.abs(Math.asin(clamp(u1, -1)) - Math.asin(clamp(u2, -1))) * .15; return x.angleTo(y) + Math.abs(Math.asin(clamp(u1, -1)) - Math.asin(clamp(u2, -1))) * (p.aiming ? .7 : .28); }
  clear_(o) { const { p, G } = this, from = p.heart(V()), to = o.heart(V()).sub(from), d = to.length(), hit = G.space.sweep(from, to.divideScalar(d), d, .08); return !hit || hit.t > d - o.r - .7; }
  throwFork() {
    const { p, G } = this, t = this.catch_ && !this.catch_.dead ? this.catch_ : null; this.toolCd = .25; p.swing = 1; if (t) p.face(b.copy(t.heart(b)).sub(p.pos), 1); if (!this.string) { this.string = makeString(); this.head = P.toolModel('fork'); this.head.scale.setScalar(.8); } G.scene.add(this.string, this.head);
    this.fork = { phase: 'out', t: 0, target: t, pos: p.heart(V()).addScaledVector(p.fwd, .5), dir: t ? V() : G.cam.cam.getWorldDirection(V()).lerp(p.fwd, p.aiming ? 0 : .6).normalize(), gone: 0 }; G.emit('hook'); rumble(.2, .4, 60);
  }
  moveFork(dt) {
    const { p, G } = this, f = this.fork, hand = p.heart(b).addScaledVector(p.fwd, .4).clone(); f.t += dt;
    if (f.phase === 'out') {
      const t = f.target; if (t) { if (t.dead) f.target = null; else t.heart(a).sub(f.pos).normalize(), f.dir.copy(a); } const s = 62 * dt; f.gone += s; f.pos.addScaledVector(f.dir, s);
      if (f.target && f.pos.distanceTo(t.heart(a)) < s + .5) this.bite(t); else if (!f.target && (f.gone > 15 || G.space.touch(f.pos, .15))) { if (f.gone < 15) G.emit('land', f.pos); G.strike({ at: f.pos, r: .8, dmg: 1, dir: f.dir, force: 4, kind: 'fork', from: p }); f.phase = 'back'; }
    } else if (f.phase === 'held') f.target.heart(f.pos);
    else { if (f.target && !f.target.dead) f.target.heart(f.pos); else f.pos.lerp(hand, ease(14, dt)); if (f.pos.distanceTo(hand) < 1.3 || f.t > 1.1) return this.endFork(); }
    if (this.fork) { drawString(this.string, hand, f.pos, p.up, f.phase === 'out' ? 1 - f.gone / 26 : f.phase === 'held' ? .06 : .5, G.time); this.head.position.copy(f.pos); a.copy(f.pos).sub(hand).normalize(); this.head.quaternion.setFromUnitVectors(Y, a); this.head.position.addScaledVector(a, -1.1); }
  }
  bite(t) {
    const { p, G } = this, f = this.fork; t.heart(f.pos); G.fx.burst(f.pos, { color: ['#ffe28a', '#ff9a3c'], n: 18, speed: 5 }); G.emit('whack', f.pos); rumble(.4, .6, 90);
    if (t.isHook) { f.phase = 'held'; f.t = 0; t.kick = 1; this.zipTo(t); return; }
    f.phase = 'back'; f.t = 0; a.copy(p.pos).sub(t.heart(b)); const d = a.length(); a.normalize(); t.hit({ at: b.clone(), r: .5, dmg: 0, dir: a.clone(), force: clamp(4 + d * 1.5, 7, 22), kind: 'fork', from: p }); // the pull grows with distance so that it lands near the hero
  }
  // Swings the hero to a hook along a shallow arc. The hook, its body and its gravity may all be moving.
  zipTo(t) { const { p, G } = this, d = p.pos.distanceTo(t.heart(a)); p.leave(); p.mode = 'zip'; p.slam = 0; p.gliding = false; p.dashT = 0; p.jumping = false; this.zip = { t: 0, time: clamp(d / 30, .26, .75), from: p.pos.clone(), up: p.up.clone(), hook: t, d }; if (p.flipped) p.flipped = !!G.space.gravity(a, down, p.field)?.flip && p.flipped; }
  pullStep(dt) {
    const { p, G } = this, z = this.zip, h = z.hook; if (h.dead) return this.letGo(); z.t += dt; const k = clamp(z.t / z.time), s = k * k * (1.6 - .6 * k); h.heart(a); const f = G.space.gravity(a, down); if (f && f.g) { if (p.flipped && f.flip) down.negate(); b.copy(down).negate(); } else b.copy(z.up);
    if (p.up.angleTo(b) > 3) p.up.applyAxisAngle(p.fwd, .1); p.up.lerp(b, ease(3 + k * 9, dt)).normalize(); c.copy(a).addScaledVector(p.up, -1.5); const was = V().copy(p.pos); p.pos.lerpVectors(z.from, c, s).addScaledVector(z.up, Math.sin(s * Math.PI) * z.d * .07); p.vel.copy(p.pos).sub(was).divideScalar(dt); p.square(); p.face(p.vel, ease(14, dt)); G.fx.trail(p.heart(b), Math.random() < .5 ? '#ffb35c' : '#ffe28a', .5); this.moveFork(dt); if (k >= 1) this.letGo(true);
  }
  letGo(there) {
    const { p, G } = this, h = this.zip.hook; this.zip = null; this.endFork(); this.last = h; G.after(.45, () => { if (this.last === h) this.last = null; }); p.mode = 'walk'; p.field = null; p.air = .2; p.hops = 0; p.slapped = false; p.lost = 0; h.kick = 1; if (!there) return;
    if (h.land) { const from = p.pos.clone(), to = h.land.clone(), up = p.up.clone(), tu = G.space.gravity(to, down)?.g ? down.clone().negate() : up; const d = from.distanceTo(to); p.fly({ time: clamp(d / 17, .45, 1.6), up: tu, quiet: true, keep: .25, at: (t, out) => out.lerpVectors(from, to, t).addScaledVector(up, Math.sin(t * Math.PI) * (1.5 + d * .16)) }); G.emit('hop'); return; }
    a.copy(p.vel).addScaledVector(p.up, -p.vel.dot(p.up)); const s = Math.min(8.5, a.length()); if (a.lengthSq() < 4) a.copy(p.fwd); a.setLength(Math.max(5.5, s)); p.vel.copy(a).addScaledVector(p.up, 11.5); p.spin = 1; G.emit('hop'); for (let i = 0; i < 16; i++) G.fx.ring(p.heart(b), p.up, i / 16, 3, '#ffb35c');
  }
  endFork() { this.fork = null; this.string?.removeFromParent(); this.head?.removeFromParent(); if (this.p.mode === 'zip') { this.p.mode = 'walk'; this.zip = null; } }

  // ---- rolling pin -------------------------------------------------------------
  startRoll() { const { p, G } = this; p.rolling = true; if (!this.pin) { this.pin = new THREE.Group(); this.pin.add(this.pinM = P.rideModel()); } G.scene.add(this.pin); a.copy(p.vel).addScaledVector(p.up, -p.climb()); this.rollV = Math.max(6, a.dot(p.fwd)); this.wobble = 0; p.dashT = 0; p.rollLift = 0; G.emit('roll'); rumble(.3, .3, 100); this.hum = .3; }
  endRoll() { const { p, G } = this; p.rolling = false; this.pin?.removeFromParent(); this.toolCd = .2; G.fx.puff(p.pos, p.up, '#ffe0b0'); if (p.grounded) { p.stretch = .5; } }
  // Steering while riding: always rolling forward, turning widely, gathering speed down slopes and round falling ground.
  ride(dt, want, push) {
    const { p, G } = this, up = p.up, climb = p.climb(); p.shield = .1; let v = this.rollV;
    if (this.wobble > 0) { a.copy(p.vel).addScaledVector(up, -climb).multiplyScalar(Math.exp(-2.5 * dt)); p.vel.copy(a).addScaledVector(up, climb); this.rollV = Math.max(3, Math.abs(v)); return; }
    let gain = 0; if (push > .05) { const along = want.dot(p.fwd), side = a.crossVectors(p.fwd, want).dot(up), ang = Math.atan2(side, along), rate = (p.grounded ? 2.9 : 1.6) * (1.35 - clamp(v / TOP) * .45); p.fwd.applyAxisAngle(up, clamp(ang, -rate * dt, rate * dt)); p.square(); p.leanTo = clamp(-ang * 1.2, -1, 1) * push; gain = along < -.4 && Math.abs(v) > 7 ? -16 : v < TOP * push ? 13 : 0; } else p.leanTo = 0;
    if (v > TOP) gain -= (v - TOP) * .9; else if (push < .05) gain += v > 9 ? -4 : 5; // coasts along by itself at a gentle pace
    if (p.grounded) { a.copy(p.down).addScaledVector(p.groundN, -p.down.dot(p.groundN)); gain += a.dot(p.fwd) * 26; if (p.ground?.surface?.ice) gain *= .6; } v = clamp(v + gain * dt, 3, 27); this.rollV = v; p.vel.copy(p.fwd).multiplyScalar(v).addScaledVector(up, climb);
    if (p.grounded && Math.random() < v * dt * 1.6) G.fx.add(c.copy(p.pos).addScaledVector(b.crossVectors(up, p.fwd), (Math.random() - .5) * 1.8).addScaledVector(up, .15), b.copy(up).multiplyScalar(2 + Math.random() * 2).addScaledVector(p.fwd, -v * .2), '#ffe0b0', .5, .35); if ((this.hum -= dt) < 0 && p.grounded) { this.hum = .34; G.emit('roll'); }
  }
  // After the hero has moved: squash what is in front, then bounce off what would not break.
  rollHits(before, dt) {
    const { p, G } = this, now = G.time; p.heart(a).addScaledVector(p.fwd, .75).addScaledVector(p.up, -.35); let any = 0;
    for (const o of [...G.actors]) { if (o.dead || (this.bumped.get(o) || 0) > now || o.heart(b).distanceTo(a) > 1.15 + o.r) continue; if (o.hit({ at: a.clone(), r: 1.15, dmg: 2, dir: p.fwd.clone(), force: 6 + this.rollV * .5, kind: 'roll', from: p })) { this.bumped.set(o, now + .45); any++; } } if (any) { G.emit('whack', a); rumble(.6, .4, 80); if (this.rollV > 10) G.freeze(.03); G.cam.shake(.12); if (this.bumped.size > 60) this.bumped.clear(); }
    if (!p.wall || this.wobble > 0) return; const into = -before.dot(p.wallN); if (into < 4.5) return; if (p.wall.surface?.onRoll?.(p, p.wall) || !p.wall.on) { p.vel.copy(before); return; } // it broke, so carry straight on
    p.vel.copy(before).addScaledVector(p.wallN, into * 1.62).addScaledVector(p.up, -p.climb()).multiplyScalar(.62); p.leave(); p.setClimb(4.5); a.copy(p.vel).addScaledVector(p.up, -p.climb()); if (a.lengthSq() > 1) p.fwd.copy(a).normalize(); p.square(); this.wobble = .42; this.rollV = Math.max(4, a.length()); p.stretch = -.6; G.emit('bounce', p.pos); G.cam.shake(clamp(into * .025, 0, .4)); rumble(.8, .4, 140); G.fx.burst(p.heart(b), { color: '#ffe0b0', n: 18, speed: 5 });
  }
  posePin(dt) { const { p } = this; if (!p.rolling) return; this.pinM.rotation.x += this.rollV * dt / .42; const w = this.wobble, s = Math.sin(this.G.time * 34) * w * .5; this.pin.position.copy(p.pos).addScaledVector(p.up, .42 + Math.abs(s) * .3); this.pin.quaternion.copy(p.look).multiply(Q.setFromAxisAngle(Z, s + (p.lean || 0) * .16)); p.rollT = this.pinM.rotation.x; }

  // ---- whisk -------------------------------------------------------------------
  stir() { const { p, G } = this; this.toolCd = .9; p.swing = 1; p.spin = Math.max(p.spin, .6); G.emit('swish'); G.emit('launch', p.pos); rumble(.2, .6, 160); this.whirls = this.whirls.filter(w => !w.dead); if (this.whirls.length > 1) this.whirls.shift().fade(); this.whirls.push(G.add(new Whirl(G, { pos: a.copy(p.pos).addScaledVector(p.up, .25).addScaledVector(p.fwd, 1.9).clone(), up: p.up, fwd: p.fwd, flipped: p.flipped, held: true }))); }
  clear() { this.drop(); for (const s of this.bolts) { s.on = false; s.m.removeFromParent(); } this.bolts = []; this.spot.removeFromParent(); this.grab.removeFromParent(); this.string?.geometry.dispose(); this.string?.dispose(); this.string = null; }
}
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

// ---- the fork's string: a strand of spaghetti --------------------------------
const LINKS = 22, PASTA = new THREE.MeshStandardMaterial({ color: '#ffe08a', roughness: .5, emissive: '#6a4a10' });
function makeString() { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .045, 1, 6), PASTA, LINKS); m.frustumCulled = false; return m; }
const s0 = V(), s1 = V(), s2 = V(), sq = new THREE.Quaternion(), ss = new THREE.Vector3(1, 1, 1);
// slack 0..1: how much it sags and wriggles.
function drawString(m, from, to, up, slack, time) { const L = from.distanceTo(to), point = (k, out) => { const w = Math.sin(k * Math.PI); return out.lerpVectors(from, to, k).addScaledVector(up, (Math.sin(k * 16 - time * 30) * .3 - .5) * w * slack * Math.min(1.6, L * .15)); }; point(0, s0); for (let i = 0; i < LINKS; i++) { point((i + 1) / LINKS, s1); s2.copy(s1).sub(s0); const l = s2.length() || .001; sq.setFromUnitVectors(Y, s2.divideScalar(l)); ss.set(1, l * 1.08, 1); M.compose(s2.copy(s0).lerp(s1, .5), sq, ss); m.setMatrixAt(i, M); s0.copy(s1); } m.instanceMatrix.needsUpdate = true; }

// ---- a small travelling whirlwind ----------------------------------------------
// Waits in front of the hero while {tool} is held, then wanders off along the ground, gathering whatever is loose.
export class Whirl extends Actor {
  constructor(G, o) {
    super(G, { ...o, r: .9 }); this.m = new Mover(G.space, { pos: o.pos, r: .35, h: .9, snap: 1.2 }); this.m.up.copy(o.up); this.m.fwd.copy(o.fwd); this.m.flipped = !!o.flipped; this.m.settle(); this.pos = this.m.pos; this.up = this.m.up; this.life = 4.5; this.held = o.held; this.speed = 0; this.load = new Map(); this.k = 0; this.lifted = 0;
    this.air = P.wind('#a6f0e2', .35, 1.25, 3.1, 3); this.air2 = P.wind('#fff3c4', .2, .8, 2.6, 5); this.root.add(this.air, this.air2);
  }
  fade() { this.life = Math.min(this.life, .3); }
  update(dt) {
    const G = this.G, p = G.p, m = this.m; this.time += dt; this.life -= dt; if (this.life < 0) return this.end(); if (this.held && (!input.on.tool || this.time > 3)) this.held = false; this.k += ((this.life < .35 ? 0 : 1) - this.k) * ease(9, dt);
    const go = this.held || this.lifted ? 0 : Math.min(7.5, 1.5 + this.time * 5); this.speed += (go - this.speed) * ease(4, dt); const climb = m.climb(); m.vel.copy(m.fwd).multiplyScalar(this.speed).addScaledVector(m.up, climb); m.step(dt); if (m.lost > .8) return this.end(); if (m.wall) { a.copy(m.fwd).addScaledVector(m.wallN, -2 * m.fwd.dot(m.wallN)); if (m.fwd.dot(m.wallN) < 0) { m.fwd.copy(a); m.square(); } }
    this.root.position.copy(m.pos); basis(m.up, m.fwd, this.root.quaternion); const tall = this.lifted ? 2.9 : 1, w = this.k * (1 + (this.held ? this.time * .12 : 0)); this.high = (this.high || 1) + (tall - (this.high || 1)) * ease(8, dt); this.root.scale.set(w, Math.max(.01, this.k) * this.high, w); this.air2.rotation.y = this.time * 3;
    if (Math.random() < dt * 40) G.fx.swirl(a.copy(m.pos).addScaledVector(m.up, Math.random() * 3 * this.high), m.up, this.time + Math.random(), Math.random() < .5 ? '#a6f0e2' : '#fff3c4');
    if (p.lift(m.pos, m.up, this.lifted ? 1.6 : .7, 9, 16, dt)) { if (!this.lifted) { this.lifted = 1; this.held = false; this.life = Math.min(this.life, 1.25); G.emit('bounce', m.pos); } a.copy(p.pos).sub(m.pos).addScaledVector(m.up, -a.dot(m.up)); m.pos.addScaledVector(a, ease(6, dt)); }
    this.gather(dt);
  }
  // Loose clutter and small creatures go round and round until it dies down.
  gather(dt) {
    const G = this.G, m = this.m; for (const o of G.actors) { if (o === this || o.dead || this.load.has(o) || this.load.size > 5) continue; const prop = !!o.toss && !o.heavy, foe = o.foe && o.r < 1.1 && !o.noWhirl && o.body?.vel; if (!prop && !foe) continue; if (o.heart(a).distanceTo(b.copy(m.pos).addScaledVector(m.up, .8)) > 1.2 + o.r) continue; this.load.set(o, { ang: Math.random() * 6.28, h: .2, poke: 0 }); if (prop) { if (o.kind === 'fizz') o.light?.(1.6); o.toss(a.set(0, 0, 0)); } G.emit('swish', o.pos); }
    aside(m.up, c); for (const [o, s] of this.load) { if (o.dead) { this.load.delete(o); continue; } s.ang += dt * 7; s.h += (1.9 + (s.ang % 1) * .4 - s.h) * ease(2, dt); a.copy(c).applyAxisAngle(m.up, s.ang).multiplyScalar(1.25 * this.k).add(m.pos).addScaledVector(m.up, s.h).sub(o.pos).multiplyScalar(9); const v = o.toss ? o.vel : o.body.vel; if (!v) { this.load.delete(o); continue; }
      if (o.toss) o.held = true; else { const at = V().copy(o.pos).addScaledVector(a, 1 / 9); if ((s.poke -= dt) < 0) { s.poke = .1; o.hit({ at: m.pos, r: 1, dmg: 0, dir: m.up, force: 1, kind: 'whisk', from: G.p }); } if (o.st === 'lift') continue; /* most creatures circle by themselves */ o.body.leave(); a.copy(at).sub(o.pos).multiplyScalar(9); } v.copy(a).clampLength(0, 22); }
  }
  end() { for (const [o] of this.load) { if (o.dead) continue; a.copy(o.pos).sub(this.pos).addScaledVector(this.up, -a.dot(this.up)).normalize().multiplyScalar(4).addScaledVector(this.up, 3); if (o.toss) { o.vel?.copy(a); o.thrown = true; } else if (o.st !== 'lift') o.body.vel.copy(a); } this.load.clear(); this.G.fx.burst(this.pos, { color: ['#a6f0e2', '#fff3c4'], n: 20, speed: 4 }); this.remove(); }
}
