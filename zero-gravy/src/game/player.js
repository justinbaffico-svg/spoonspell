// The hero: running, jumping, spinning, gliding, slamming, climbing ledges and flying between planets.
//
// For the character model (makeHero().pose(p, dt)), these say what the hero is doing:
//   mode      'walk' | 'fly' (whisk flight) | 'zip' (pulled by the fork) | 'ride' (inside a bubble) | 'hold' (standing by for a scene)
//   run       distance run so far; vel, grounded, gliding, aiming, tidying, dashT > 0, slam > 0, squint > 0 (hurt)
//   stretch   1 long and thin (take-off) .. -1 squashed (landing); spin 1..0 one whole turn; swing 1..0 spoon arm; combo 0, 1, 2: which blow
//   flipSwing 1..0 the spatula's big overhead slap;  tumble 1..0 somersault while changing ceilings (the root is already being rolled for you)
//   rolling   standing on the rolling pin (rollT: its angle; the root is already raised to its top);  tools.wobble > 0 after a bounce
//   windup    0..1 crouched and coiled inside a launcher;  mantle 1..0 scrambling up a ledge;  skid 0..1 turning hard at speed
//   lean      -1..1 into a turn;  holdUp 1 while showing off a new utensil;  still: seconds without moving;  fallT: seconds falling
//   lifted    0..1 carried up by steam or a whirlwind;  tools.current 'spatula' 'fork' 'pin' 'whisk' or null
import * as THREE from '../../vendor/three.module.min.js';
import { Mover } from '../engine/space.js';
import { input, rumble } from '../engine/input.js';
import { makeHero } from './models.js';
import { basis } from './actor.js';
import { Tools } from './tools.js';
import { Helper } from './helper.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), before = V(), q = new THREE.Quaternion(), ease = (r, dt) => 1 - Math.exp(-r * dt), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const RUN = 8.4, JUMP = 12.6, HOP = 10;
const COYOTE = .14, BUFFER = .16, X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);

export class Player extends Mover {
  constructor(G, o) {
    super(G.space, { ...o, r: .4, h: 1.7 }); this.G = G; this.mode = 'walk'; this.maxHp = G.save.hero === 'clank' ? 5 : 4; this.hp = this.maxHp; this.inv = 0; this.shield = 0; this.dead = 0; this.coyote = 0; this.buffer = 0; this.jumping = false; this.hops = 0; this.gliding = false; this.slam = 0; this.dashT = 0; this.dashCd = 0; this.aiming = false; this.busy = 0; this.speedK = 1; this.bottled = 0;
    this.stretch = 0; this.spin = 0; this.swing = 0; this.combo = 0; this.run = 0; this.lean = 0; this.leanTo = 0; this.squint = 0; this.flipSwing = 0; this.tumble = 0; this.flipT = 0; this.rolling = false; this.rollT = 0; this.windup = 0; this.mantle = 0; this.skid = 0; this.holdUp = 0; this.still = 0; this.fallT = 0; this.lifted = 0; this.tidying = false; // read by the model for animation
    this.carry = null; this.slapped = false; this.rider = null; this.offset = 0; this.tooClose = false;
    this.settle(); this.dress(); this.safe = null; this.safeT = 0; this.check = { body: null, pos: this.pos.clone(), fwd: this.fwd.clone(), up: this.up.clone() }; this.tools = new Tools(G, this); this.look = new THREE.Quaternion().copy(basis(this.up, this.fwd)); this.helper = G.add(new Helper(G)); // the second player's goose, if that option is on
  }
  dress() { const was = this.model; this.model = makeHero(this.G.save.hero, this.G.save.hat); this.G.scene.add(this.model.root); this.model.root.visible = !this.dead; was?.root.removeFromParent(); was?.dispose?.(); }
  heart(out = V()) { return out.copy(this.pos).addScaledVector(this.up, .85); }

  // ---- being carried -------------------------------------------------------
  // Launches along a path. path: { at(t 0..1, out) -> point, up: final up or () => up, time, done(), keep, quiet }
  // Optional wind-up first: { pre: seconds, windup(t, dt) moves the hero, begin() as the flight starts, dir: the way it will go }
  fly(path) { this.leave(); this.mode = 'fly'; this.windup = 0; this.path = path; this.pathT = 0; this.preT = path.pre ? 0 : -1; this.slam = 0; this.gliding = false; this.dashT = 0; this.vel.set(0, 0, 0); if (!path.pre && !path.quiet) this.G.emit('launch'); }
  bounce(v, dir = this.up) { this.leave(); const k = this.vel.dot(dir); this.vel.addScaledVector(dir, v - k); this.jumping = false; this.slam = 0; this.hops = 0; this.slapped = false; this.stretch = 1; this.air = 0; this.coyote = 0; this.G.emit('bounce'); }
  // Climbs into something that carries the hero: rider.ride(player, dt) then sets pos each step.
  board(rider) { this.leave(); this.mode = 'ride'; this.rider = rider; this.slam = 0; this.gliding = false; this.dashT = 0; this.hops = 0; }
  leaveRide(vel) { this.mode = 'walk'; this.rider = null; this.field = null; this.vel.copy(vel); this.grounded = false; this.ground = null; this.air = .2; this.hops = 0; this.slapped = false; this.lost = 0; }
  // Rising air. Carries the hero up to `height` above `base` along `up` and lets them bob there. Returns true if it has hold of them.
  lift(base, up, radius, height, power, dt) {
    if (this.mode !== 'walk' || this.dead || this.slam) return false; a.copy(this.pos).sub(base); const h = a.dot(up), off = a.addScaledVector(up, -h).length(); if (h < -.6 || h > height + 1.5 || off > radius + .45) return false;
    const left = height - h, want = left > 0 ? Math.min(power, Math.sqrt(2 * 24 * left) * .8 + .6) : left * 3; if (this.grounded) { this.leave(); this.stretch = 1; this.G.emit('hop'); } const v = this.vel.dot(up); if (v < want) this.vel.addScaledVector(up, (want - v) * ease(12, dt) + this.g * dt); this.hops = 0; this.slapped = false; this.jumping = false; this.lifted = 1; this.air = Math.max(this.air, .2); this.spin = Math.max(this.spin, left > 2 ? .4 : 0); return true;
  }
  leave(dt) { if (this.grounded && this.ground?.body.moving && !this.ground.body.carryAir) this.carry = { body: this.ground.body, t: 0 }; else if (this.grounded) this.carry = null; super.leave(dt); }

  // ---- hearts, falls and checkpoints -----------------------------------------
  hurt(from, n = 1) {
    if (this.inv > 0 || this.shield > 0 || this.dead || this.mode === 'fly' || this.mode === 'zip' || this.mode === 'hold' || this.G.over) return false; const G = this.G; if (this.mode === 'ride') { this.rider?.pop?.(); this.leaveRide(this.vel); } if (this.rolling) this.tools.endRoll(); if (from) { a.copy(this.pos).sub(from).addScaledVector(this.up, -a.dot(this.up)); if (a.lengthSq() < .01) a.copy(this.fwd).negate(); a.normalize(); this.leave(); this.vel.copy(a).multiplyScalar(9).addScaledVector(this.up, 7); }
    this.inv = 1.6; this.slam = 0; this.squint = .6; G.emit('hurt'); G.freeze(.05); G.cam.shake(.45); rumble(.9, .6, 220); if (G.save.opts.cozy) return true; this.hp = Math.max(0, this.hp - n); G.ui.hearts(this); if (this.hp <= 0) this.faint(); return true;
  }
  faint() { this.dead = 1.7; this.tools.coast(0); this.model.root.visible = false; this.G.emit('faint'); this.G.fx.burst(this.heart(), { color: ['#1f8f88', '#ffd77a', '#c98a5e'], n: 40, speed: 7 }); }
  heal(n = 1) { this.hp = Math.min(this.maxHp, this.hp + n); this.G.ui.hearts(this); }
  // Back to the last safe footing (after a fall) or the checkpoint (after fainting).
  respawn(toCheck) {
    if (toCheck || (this.safe && (!this.stood || ++this.safe.uses > 3))) this.safe = null; /* that footing has gone, or will not hold: do not send them back there for ever */ const s = this.safe || this.check; this.stood = false; this.tools.drop(); this.pos.copy(s.pos); this.fwd.copy(s.fwd); a.copy(s.up); if (s.body) { const w = s.body.group.matrixWorld; this.pos.applyMatrix4(w); this.fwd.transformDirection(w); a.transformDirection(w); } this.flipped = !!s.flipped; this.field = null; this.vel.set(0, 0, 0); this.mode = 'walk'; this.rider = null; this.carry = null; this.lost = 0; this.dead = 0; this.inv = 2; this.slam = 0; this.grounded = false; this.ground = null; this.windup = 0; this.stand(a); this.pos.addScaledVector(this.up, .3); this.look.copy(basis(this.up, this.fwd)); this.model.root.visible = true; if (toCheck) { this.hp = this.maxHp; this.G.ui.hearts(this); } this.G.cam.snap(this); this.G.fx.burst(this.heart(), { color: '#9ff5e6', n: 30, speed: 5 }); this.G.emit('respawn');
  }
  // Upright for the pull at the feet. `up` is the way up remembered with the place: on a ceiling, measuring from an ordinary up would look inside the stone.
  stand(up) { for (const u of [up, UP]) { this.up.copy(u); const f = this.space.gravity(this.mid(b), c); if (f && f.g && c.dot(u) * (this.flipped && f.flip ? -1 : 1) < -.3) break; } this.settle(); this.square(); }
  setCheck(pos, fwd, body = null, up = this.up) { this.check = body ? { body, pos: body.toLocal(pos), fwd: fwd.clone().transformDirection(body.inv), up: up.clone().transformDirection(body.inv) } : { body: null, pos: pos.clone(), fwd: fwd.clone(), up: up.clone() }; this.check.flipped = this.flipped && up.dot(this.up) > 0; this.safe = null; }
  // Remembers the last spot with solid ground all around it.
  markSafe() { const g = this.ground; if (!this.grounded || this.lost > 0 /* standing on scenery that has no pull of its own: nobody could walk home from there */ || !g || g.surface?.hurt || g.surface?.tag === 'unsafe' || g.body.unsafe || this.mode !== 'walk') return; c.copy(this.up).negate(); for (const [f, r] of [[.9, 0], [-.9, 0], [0, .9], [0, -.9]]) { a.copy(this.pos).addScaledVector(this.up, .7).addScaledVector(this.fwd, f).addScaledVector(b.crossVectors(this.up, this.fwd), r); const h = this.space.sweep(a, c, 1.6, .05); if (!h || h.c.surface?.hurt) return; } const B = g.body.dynamic ? g.body : null; this.safe = { body: B, flipped: this.flipped, pos: B ? B.toLocal(this.pos) : this.pos.clone(), fwd: B ? this.fwd.clone().transformDirection(B.inv) : this.fwd.clone(), up: B ? this.up.clone().transformDirection(B.inv) : this.up.clone(), uses: 0 }; }

  // ---- each step ---------------------------------------------------------------
  update(dt) {
    const G = this.G; this.inv -= dt; this.shield -= dt; this.squint = Math.max(0, this.squint - dt); if (this.dead) { this.dead -= dt; this.tools.coast(dt); if (this.dead <= 0) this.respawn(true); return; }
    if (this.mode === 'walk') this.walk(dt); else { if (this.mode === 'fly') this.flight(dt); else if (this.mode === 'zip') this.tools.pullStep(dt); else if (this.mode === 'ride') this.rider.ride(this, dt); else { this.vel.multiplyScalar(Math.exp(-6 * dt)); this.step(dt); } this.tools.coast(dt); }
    if (this.lost > 1.6 && this.mode === 'walk') this.fallOff(); if ((this.safeT -= dt) < 0) { this.safeT = .25; this.markSafe(); } this.pose(dt); this.tidying = false;
  }
  fallOff() { const G = this.G; G.emit('fall'); const n = Math.min(5, G.buttons); G.buttons -= n; G.ui.buttons(G); this.lost = 0; if (!G.save.opts.cozy && --this.hp <= 0) { G.ui.hearts(this); this.respawn(true); } else { G.ui.hearts(this); this.respawn(false); } }
  walk(dt) {
    const G = this.G, I = input; this.busy -= dt; this.dashCd -= dt; this.coyote -= dt; this.buffer -= dt; this.flipT -= dt; this.aiming = I.on.aim && this.grounded && !this.rolling;
    const want = G.cam.steer(I.mx, I.my, this.up, a).clone(), push = Math.min(1, want.length()), floaty = this.g === 0; if (push > .05) want.normalize(); this.floating = floaty; if (this.grounded) { this.coyote = COYOTE; this.hops = 0; this.slam = 0; this.slapped = false; }
    if (this.rolling) this.tools.ride(dt, want, push); else this.travel(dt, want, push, floaty); this.jumps(floaty); this.dashes(want, push, floaty, dt); this.tools.update(dt); if (this.mode !== 'walk') return; // a utensil may have carried the hero off
    if (!this.grounded && !this.rolling && push > .3) this.ledge(want);
    const wasSlam = this.slam > .3, fall = -this.climb(), was = this.grounded; if (fall > 30 && !this.slam) this.setClimb(-30); this.gScale = this.lifted > .5 ? 1 : this.climb() < 0 && !this.slam ? 1.18 : 1; before.copy(this.vel); // falls a little faster than it rises, which feels crisper
    this.step(dt); if (this.feel(was)) return; if (this.rolling) this.tools.rollHits(before, dt);
    if (this.grounded && !was) { this.carry = null; if (wasSlam) this.boom(); else if (fall > 5) { this.stretch = -Math.min(1, fall / 18); G.emit('land'); G.fx.puff(this.pos, this.up); if (fall > 22) { G.cam.shake(.15); rumble(.3, .2, 80); } } }
  }
  // Running and air steering. Speed is measured against whatever the hero stands on, or has just jumped from.
  travel(dt, want, push, floaty) {
    const G = this.G, up = this.up, climb = this.climb(), top = RUN * push * this.speedK * (this.aiming ? .45 : this.tidying ? .2 : 1) * (G.save.hero === 'wren' ? 1.08 : 1);
    if (floaty) { b.copy(want).multiplyScalar(top * .8).addScaledVector(up, (input.on.jump ? 5 : 0) - (input.on.dash ? 5 : 0)); this.vel.lerp(b, ease(2, dt)); this.face(want, ease(4, dt)); return; }
    if (this.dashT > 0) { this.dashT -= dt; this.vel.copy(this.fwd).multiplyScalar(19).addScaledVector(up, this.grounded ? climb : Math.max(climb, 0)); G.fx.trail(this.heart(b), '#b9a6ff'); return; }
    const drift = this.drift(dt); b.copy(this.vel).addScaledVector(up, -climb).sub(drift); const s = b.length(), against = push > .05 && s > 4 ? -b.dot(want) / s : -1, ice = this.grounded && this.ground?.surface?.ice;
    this.skid += ((this.grounded && against > .2 ? 1 : 0) - this.skid) * ease(14, dt); if (this.skid > .5 && Math.random() < dt * 40) G.fx.trail(this.pos, '#d9cfff', .5);
    let rate = this.grounded ? (push > .05 ? (against > .2 ? 15 : 11) : 15) : push > .05 ? 4.6 : 1.6; if (ice) rate = 1.6;
    if (this.grounded || s <= top || push < .05 || want.dot(b) < 0) b.lerp(c.copy(want).multiplyScalar(top), ease(s > RUN + 2.5 && this.grounded && !ice ? 7 : rate, dt)); // over top speed (after a dash or a ride) it slows gently
    else { b.lerp(c.copy(want).multiplyScalar(s), ease(3, dt)); b.setLength(Math.max(top, s - 6 * dt)); }
    this.vel.copy(b).add(drift).addScaledVector(up, climb);
    if (this.aiming) this.face(G.cam.f, ease(16, dt)); else if (push > .05 && this.busy <= 0) { this.leanTo = this.grounded ? clamp(c.crossVectors(want, this.fwd).dot(up) * 1.4, -1, 1) * Math.min(1, s / 8) : 0; this.face(want, ease(this.grounded ? 15 : 8, dt)); } else this.leanTo = 0;
  }
  // Velocity of the thing the hero last jumped from, so that a hop on a moving tray lands back on the tray.
  drift(dt) { const k = this.carry; if (this.grounded || !k || !k.body.enabled) return c2.set(0, 0, 0); k.t += dt; const fade = clamp(2.2 - k.t, 0, 1); k.body.velocityAt(this.pos, dt, c2).multiplyScalar(fade); if (c2.lengthSq() > 900) c2.setLength(30); return c2.addScaledVector(this.up, -c2.dot(this.up)); }
  // Jump, then a whisk-hop in the air, then glide on the hat.
  jumps(floaty) {
    const G = this.G, I = input, up = this.up; if (I.hit.jump) this.buffer = BUFFER; if (floaty) { this.gliding = false; return; }
    if (this.buffer > 0 && this.coyote > 0) { this.leave(); this.setClimb(Math.max(0, this.climb()) * .35 + JUMP); this.buffer = this.coyote = 0; this.jumping = true; this.dashT = 0; this.stretch = 1; G.emit('jump'); G.fx.puff(this.pos, up); }
    else if (I.hit.jump && !this.grounded && this.hops < 1 && !this.slam && !this.rolling) { this.hops++; this.buffer = 0; this.setClimb(Math.max(HOP, this.climb())); this.spin = 1; this.jumping = false; G.emit('hop'); G.strike({ at: this.heart(b), r: 1.7, dmg: 1, force: 7, kind: 'whack', from: this }); for (let i = 0; i < 16; i++) G.fx.ring(this.heart(b), up, i / 16, 1, '#8ff5e2'); }
    if (this.jumping && !I.on.jump && this.climb() > 5) { this.setClimb(this.climb() * .55); this.jumping = false; } if (this.climb() < 0) this.jumping = false;
    this.gliding = !this.grounded && !this.slam && !this.rolling && I.on.jump && this.climb() < -2 && this.air > .25; if (this.gliding) this.setClimb(Math.max(this.climb(), -3.6));
  }
  // Dash on the ground, slam in the air.
  dashes(want, push, floaty, dt) {
    const G = this.G; if (input.hit.dash && this.busy <= 0 && !floaty && !this.rolling) { if (this.grounded || this.coyote > 0) { if (this.dashCd <= 0) { this.dashT = .2; this.dashCd = .55; this.shield = Math.max(this.shield, .28); if (push > .1) { this.fwd.copy(want); this.square(); } this.stretch = .4; G.emit('dash'); rumble(.2, .4, 80); } } else if (!this.slam) { this.slam = .16; this.vel.multiplyScalar(.1); this.setClimb(4); this.spin = 1; this.carry = null; G.emit('slamStart'); } }
    if (this.slam > 0 && !this.grounded) { this.slam += dt; if (this.slam > .34) { this.setClimb(-32); G.fx.trail(this.heart(b), '#ffd77a', .6); } }
  }
  // Just missed the top of a ledge: scramble up instead of sliding off.
  ledge(want) {
    if (!this.wall || this.climb() > 4 || this.slam || this.mantle > .4 || this.lifted > .3 || this.wall.surface?.bounce || this.wall.surface?.hurt || want.dot(this.wallN) > -.4 || Math.abs(this.wallN.dot(this.up)) > .35) return; const into = b.copy(this.wallN).multiplyScalar(-(this.r + .3)), top = 1.5; a.copy(this.pos).add(into).addScaledVector(this.up, top + .3); c.copy(this.up).negate(); if (this.space.touch(a, .2)) return;
    const h = this.space.sweep(a, c, top + .2, .1); if (!h || h.n.dot(this.up) < .7) return; const rise = b.copy(h.point).sub(this.pos).dot(this.up) - .1; if (rise < .12 || rise > top) return; a.copy(h.point).addScaledVector(this.up, 1.2); if (this.space.touch(a, .35)) return;
    this.setClimb(Math.sqrt(2 * this.g * (rise + .22))); this.vel.addScaledVector(this.wallN, -2); this.mantle = 1; this.jumping = false; this.gliding = false; this.G.emit('hop'); this.G.fx.puff(a, this.up);
  }
  // What the hero is touching: hot, bouncy, sticky, moving. Returns true if it threw them.
  feel(was) {
    const G = this.G; for (const col of this.touches) { const s = col.surface; if (!s) continue; s.onTouch?.(this, col); if (s.hurt) this.hurt(b.copy(this.pos).addScaledVector(this.fwd, .3), s.hurt); if (s.bounce && this.touches.includes(this.ground) && !was) { this.bounce(this.slam ? s.bounce * 1.25 : s.bounce); G.fx.puff(this.pos, this.up); return true; } }
    if (this.grounded && this.ground?.surface?.conveyor) { const s = this.ground.surface.conveyor; this.pos.addScaledVector(this.ground.body.dirToWorld(s, b), Math.hypot(...s) * this.dt); } return false;
  }
  step(dt) { this.dt = dt; const g = super.step(dt); if (g) this.stood = true; if (this.carry && !this.grounded && this.carry.t > 3) this.carry = null; return g; }
  boom() { const G = this.G; this.slam = 0; this.busy = .22; this.stretch = -1; this.shield = Math.max(this.shield, .3); G.emit('slam'); G.cam.shake(.5); rumble(1, .5, 160); for (let i = 0; i < 30; i++) G.fx.ring(this.pos, this.up, i / 30, 11, i % 2 ? '#ffd77a' : '#f7a8c0'); if (G.strike({ at: this.pos, r: 3.2, dmg: 2, force: 12, kind: 'slam', from: this })) G.freeze(.06); this.ground?.surface?.onSlam?.(this, this.ground); }

  // ---- flight --------------------------------------------------------------------
  flight(dt) {
    const P = this.path; if (this.preT >= 0) { this.preT += dt; if (this.preT < P.pre) { P.windup(this.preT, dt); this.square(); return; } this.preT = -1; P.begin?.(); this.G.emit('launch'); }
    this.pathT += dt / P.time; const t = Math.min(1, this.pathT); P.at(t, a); P.at(Math.min(1, t + .02), b); this.vel.copy(b).sub(P.at(Math.min(.98, t), c)).divideScalar(.02 * P.time); if (P.up) { const u = typeof P.up === 'function' ? P.up() : P.up; if (this.up.dot(u) < -.98) this.up.applyAxisAngle(this.fwd, .12); this.up.lerp(u, ease(t > .55 ? 7 : .8, dt)).normalize(); } this.pos.copy(a); this.square(); this.face(this.vel, ease(8, dt)); this.spin = Math.max(this.spin, t < .75 && !P.quiet ? 1 : 0); this.G.fx.trail(this.heart(b), t < .5 ? '#ffe28a' : '#8ff5e2');
    if (t >= 1) { this.mode = 'walk'; this.field = null; this.grounded = false; this.ground = null; this.carry = null; this.air = .2; this.hops = 0; this.lost = 0; this.vel.multiplyScalar(P.keep ?? .18); this.settle(); P.done?.(); this.G.emit('arrive'); }
  }

  // ---- the model --------------------------------------------------------------------
  pose(dt) {
    const s = this.vel.length(), R = this.model.root, down = (v, r) => Math.max(0, v - dt * r); this.run += (this.grounded && !this.rolling ? s : 0) * dt; this.stretch *= Math.exp(-9 * dt); this.spin = down(this.spin, 2.6); this.swing = down(this.swing, 4.5); this.flipSwing = down(this.flipSwing, 3.2); this.tumble = down(this.tumble, 1.75); this.mantle = down(this.mantle, 3); this.lifted = down(this.lifted, 5); this.lean += (this.leanTo - this.lean) * ease(9, dt); this.still = s > .4 || !this.grounded ? 0 : this.still + dt; this.fallT = !this.grounded && this.climb() < -3 ? this.fallT + dt : 0; if (!this.grounded) this.skid *= Math.exp(-9 * dt);
    basis(this.up, this.fwd, q); this.look.slerp(q, ease(this.flipT > 0 ? 60 : 22, dt)); this.offset += ((this.rolling ? .84 : 0) - this.offset) * ease(this.rolling ? 26 : 16, dt); R.position.copy(this.pos).addScaledVector(this.up, this.offset); R.quaternion.copy(this.look);
    if (this.tumble > 0) { const k = 1 - this.tumble, t = k * k * (3 - 2 * k); a.set(0, .85, 0).applyQuaternion(R.quaternion); R.position.add(a); R.quaternion.multiply(q.setFromAxisAngle(X, t * Math.PI * 2)); a.set(0, .85, 0).applyQuaternion(R.quaternion); R.position.sub(a); } // a whole forward somersault about the middle
    R.visible = !this.tooClose && (this.inv <= 0 || this.squint > 0 || Math.sin(this.inv * 40) > -.4); this.tools.posePin(dt); this.model.pose(this, dt);
  }
}
const c2 = V();
