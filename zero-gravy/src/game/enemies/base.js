// What every creature has in common: noticing, chasing, giving up and going home, and all the ways of being
// knocked about. A creature file only adds a model, a way of moving and an attack.
//
// Never assume which way is up: `this.up` is the creature's own, and all steering is square to it.
// Options (from L.enemy(type, at, o)): sleepy, patrol: [points], guard: radius, small, n: pack size, onDead(),
// face: [x, y, z] heading, buttons: how many it drops.
import * as THREE from '../../../vendor/three.module.min.js';
import { Walker } from '../actor.js';
import { Face } from './sculpt.js';
import { Marks } from './marks.js';
import { bits } from './bits.js';
import { noise } from './noises.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), side = V(), STILL = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), FAR = 45, PI = Math.PI;
const WHITE = new THREE.MeshBasicMaterial({ color: '#fff6e0' });
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt), rand = (lo, hi) => lo + Math.random() * (hi - lo), clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const glide = (v, to, rate, dt) => v + (to - v) * damp(rate, dt);

// States in which the creature is not in charge of itself. Everyone shares these.
const HELPLESS = { stun: 1, fly: 1, flat: 1, over: 1, lift: 1, yank: 1, dizzy: 1 };

export class Creature extends Walker {
  // d (the kind's own numbers): { make, r, h, hp, coins, size, scale, turn, see, leash, pace, crumbs, loose, hurts, n, heavy }
  constructor(G, o, d) {
    const k = (d.scale || 1) * (o.small ? .62 : 1); super(G, { ...o, r: d.r * k, size: (d.size ?? d.r) * k, h: d.h * k, turn: d.turn ?? 7, foe: true });
    this.o = o; this.d = d; this.k = k; this.tall = d.h * k; this.hp = o.small ? 1 : d.hp; this.m = d.make(); this.pivot = new THREE.Group(); this.pivot.position.y = d.h / 2; this.m.root.position.y = -d.h / 2; this.pivot.add(this.m.root); this.root.add(this.pivot); this.face = this.m.eyeL ? new Face(this.m) : null; this.marks = new Marks(this.root, d.h + .3);
    this.st = 'idle'; this.t = 0; this.dur = 0; this.cd = rand(.2, .8); this.dist = 99; this.flat = 99; this.high = 0; this.toH = V(); this.air = V(); this.floor = this.body.ground?.body || null; this.riding = false; this.lx = this.ly = 0; this.way = V(); this.kick = V(); this.sq = .01; this.sqv = 0; this.lean = this.roll = this.twist = this.lift = 0; this.want = { lean: 0, roll: 0, twist: 0, lift: 0, sy: 1 }; this.gait = Math.random() * 9; this.edgeT = 0; this.atEdge = false; this.flash = 0; this.doomed = false; this.fid = null; this.fidT = 0; this.gap = 0; this.gapT = 0; this.lastKind = null; this.lastT = -9; this.leg = 0;
    this.settleHome(this.body.ground?.body); this.path = o.patrol?.map(p => { const q = p.isVector3 ? p.clone() : new THREE.Vector3(...p); return this.base ? this.base.toLocal(q) : q; });
    if (o.face) a.set(...(o.face.toArray?.() || o.face)); else a.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); this.body.face(a, 1); if (o.sleepy) this.enter('asleep');
    this.pack = o.pack || { left: 1, onDead: o.onDead }; const n = o.pack ? 1 : o.n ?? d.n ?? 1; for (let i = 1; i < n; i++) this.friend(i, { ...o });
  }
  // Another of the same kind close by. A pack reports onDead once, when the last of them has gone.
  friend(i, o) { this.pack.left++; const w = i * 2.4, R = this.r * 2.3 * Math.sqrt(i) + .2; side.crossVectors(this.up, this.body.fwd); const at = V().copy(this.pos).addScaledVector(this.body.fwd, Math.cos(w) * R).addScaledVector(side, Math.sin(w) * R).addScaledVector(this.up, .5); return this.G.spawn(this.constructor.kind, at, { ...o, n: 1, pack: this.pack, lead: this, place: i }); }
  // Home is kept in the moving body's own space, so it folds and spins along with the floor.
  settleHome(B) { this.base = B?.dynamic ? B : null; this.lhome = this.base ? this.base.toLocal(this.pos) : this.pos.clone(); }
  homeAt(out) { return this.base ? this.base.toWorld(this.lhome, out) : out.copy(this.lhome); }
  heart(out = V()) { return out.copy(this.pos).addScaledVector(this.up, this.tall * .5); }
  enter(st, dur = Infinity) { this.st = st; this.t = 0; this.dur = dur; this.fid = null; this.marks.show(st === 'notice' ? 'bang' : st === 'dizzy' ? 'stars' : st === 'asleep' ? 'zed' : null); }
  get done() { return this.t > this.dur; }
  sound(name) { if (this.dist < 32) noise(this.G, name, this.pos); }

  // ---- each step ---------------------------------------------------------
  update(dt) {
    this.time += dt; this.sense(); if (this.dist > FAR && !HELPLESS[this.st] && (this.body.grounded || this.body.floating)) return this.nap(); this.napping = null;
    if (this.G.time !== crowd.at) crowd(this.G, dt); this.t += dt; this.cd -= dt;
    if (HELPLESS[this.st]) this.helpless(dt); else this.think(dt); if (this.dead) return; this.move(dt); if (!this.dead) this.show(dt);
  }
  // Where the hero is, seen from here.
  sense() {
    const p = this.G.p, up = this.up, f = this.body.fwd; a.copy(p.pos).sub(this.pos); this.dist = a.length(); this.high = a.dot(up); a.addScaledVector(up, -this.high); this.flat = a.length(); if (this.flat > .05) this.toH.copy(a).divideScalar(this.flat);
    if (this.dist < 16) { side.crossVectors(up, f); const ahead = this.toH.dot(f); this.lx = ahead > -.3 ? clamp(this.toH.dot(side) * 1.2, -1, 1) : 0; this.ly = clamp((this.high + .9 - this.tall * .7) / (this.dist + .5), -1, 1); } else this.lx = this.ly = 0;
  }
  // Too far away to matter: only ride along with moving ground.
  nap() {
    let n = this.napping; if (!n) { const B = this.body.ground?.body || this.base, m = B?.dynamic ? B : null; n = this.napping = { m, p: m && m.toLocal(this.pos), u: m && V().copy(this.up).transformDirection(m.inv), f: m && V().copy(this.body.fwd).transformDirection(m.inv) }; this.quiet?.(); if (this.st !== 'asleep' && this.st !== 'idle') this.enter('idle'); this.body.vel.set(0, 0, 0); this.place(1); }
    if (n.m?.moving) { const w = n.m.group.matrixWorld; this.pos.copy(n.p).applyMatrix4(w); this.up.copy(n.u).transformDirection(w); this.body.fwd.copy(n.f).transformDirection(w); this.place(1); } this.root.visible = this.dist < 95;
  }
  move(dt) {
    const w = this.body, was = w.grounded, fall = -w.climb(); if (fall > 26) w.setClimb(-26); this.sway(dt); w.step(dt); this.heed(dt); if (w.lost > 2) return this.drift(); if (!w.grounded) return;
    if (!was && fall > 2) this.landed(fall); const s = w.ground?.surface; if (!s || this.dead) return; if (s.hurt) { this.hp = 0; this.shatter(); } else if (s.bounce && !was) { w.leave(); w.setClimb(s.bounce * .7); this.sqv = 6; }
  }
  // A hop on ground that is folding or spinning goes up and down with that ground, or every bunny would be left behind
  // by its own street (bodies with carryAir already do this for everyone). `air` is how fast the ground was moving under us last step; we keep our speed relative to it.
  sway(dt) { const w = this.body, B = this.floor; if (!this.riding || !B?.moving || w.grounded) return; w.vel.sub(this.air).applyQuaternion(Q.setFromRotationMatrix(M.extractRotation(B.step))).add(B.velocityAt(this.pos, dt, a)); }
  heed(dt) { const w = this.body; if (w.grounded) { this.floor = w.ground.body; this.riding = false; return; } this.riding = !!this.floor?.moving && !this.floor.carryAir && !w.floating && this.st !== 'fly' && this.st !== 'lift' && w.air < 1.6; if (this.riding) this.floor.velocityAt(this.pos, dt, this.air); }
  landed(fall) { this.sqv -= Math.min(9, fall * .7); if (fall > 7 && this.dist < 30) this.G.fx.puff(this.pos, this.up); }
  place(k) { const f = this.body.fwd, up = this.up; side.crossVectors(up, f).normalize(); c.crossVectors(side, up); M.makeBasis(side, up, c); Q.setFromRotationMatrix(M); this.root.position.copy(this.pos); if (this.placed) this.root.quaternion.slerp(Q, k); else { this.root.quaternion.copy(Q); this.placed = true; } }
  // Squash, lean and expression. `want` is filled in by the kind's own pose() every frame, then eased toward.
  show(dt) {
    this.place(damp(20, dt)); const far = this.dist > 70, w = this.want, cam = this.G.view.cam; this.root.visible = !far; if (far) return; if (this.dist > 14) { a.copy(this.pos).sub(cam.position); if (a.dot(cam.getWorldDirection(b)) < -2) return; }
    w.lean = w.roll = w.twist = w.lift = 0; w.sy = 1; this.pose(dt); this.struck(dt); this.sqv += ((w.sy - this.sq) * 260 - this.sqv * 15) * dt; this.sq = clamp(this.sq + this.sqv * dt, .1, 1.7); const s = this.sq, k = this.k, x = k / Math.sqrt(Math.max(s, .36)), e = damp(14, dt); this.root.scale.set(x, k * s, x);
    if (this.st !== 'fly' && this.st !== 'lift') { this.lean += (w.lean - this.lean) * e; this.roll += (w.roll - this.roll) * e; this.twist += (w.twist - this.twist) * e; } this.lift += (w.lift - this.lift) * e; this.pivot.rotation.set(this.lean, this.twist, this.roll, 'YXZ'); this.pivot.position.y = this.d.h / 2 + this.lift;
    this.face?.update(dt, this.mood(), this.lx, this.ly); this.marks.y = this.d.h + .25 + this.lift; this.marks.update(dt); if (this.flash > 0 && (this.flash -= dt) <= 0) for (const m of this.m.meshes) m.material = m.userData.mat;
  }
  blink() { if (this.flash <= 0) for (const m of this.m.meshes) { m.userData.mat = m.material; m.material = WHITE; } this.flash = .06; }
  pose(dt) {}
  // How the shared mishaps look, on top of the kind's own pose.
  struck(dt) { const w = this.want, t = this.time; if (this.st === 'flat') w.sy = this.t > this.dur - .45 && !this.doomed ? .5 + Math.sin(this.t * 40) * .25 : .13 + Math.max(0, Math.sin(t * 7)) * .03; else if (this.st === 'over') { w.lean = this.d.overLean ?? PI; w.lift = this.d.overLift || 0; w.roll = Math.sin(this.t * 6) * .22; } else if (this.st === 'dizzy') { w.roll = Math.sin(t * 6) * .22; w.lean = Math.cos(t * 6) * .16; } else if (this.st === 'stun') w.lean = -.3; else if (this.st === 'asleep') w.sy = .9 + Math.sin(t * 2.2) * .05; else if (this.st === 'sulk') w.twist = Math.sin(this.t * 14) * .5 * Math.max(0, 1 - this.t); }
  mood() { switch (this.st) { case 'asleep': return 'asleep'; case 'stun': case 'flat': return 'ouch'; case 'fly': case 'yank': return 'scared'; case 'dizzy': case 'lift': return 'dizzy'; case 'over': return 'scared'; case 'notice': return 'scared'; case 'hunt': return 'cross'; case 'idle': return this.fid === 'happy' ? 'happy' : 'ok'; } return this.d.hurts?.includes(this.st) ? 'cross' : 'ok'; }

  // ---- manners: idling, noticing, giving up ------------------------------
  // Handles every peaceful state. Returns true if there is nothing for the kind's own think() to do.
  calm(dt) {
    switch (this.st) {
      case 'asleep': this.brake(dt); if (this.dist < 4 && this.G.p.vel.length() > 3.5 && !this.G.p.dead) this.notice(); return true; // tiptoeing past is allowed
      case 'idle': if (this.wants()) this.notice(); else if (this.path) this.beat(dt); else this.potter(dt); return true;
      case 'notice': this.brake(dt); this.body.face(this.toH, damp(10, dt)); if (this.done) { this.enter('hunt'); this.cd = Math.max(this.cd, .25); } return true;
      case 'hunt': if (this.wants(true)) return false; this.enter('sulk', 1); this.sound('sulk'); return true;
      case 'sulk': this.brake(dt); if (this.done) this.enter('home', 9); return true;
      case 'home': if (this.wants()) this.notice(); else { const d = this.homeward(a); if (d < 1.3 || this.done) this.enter(this.o.sleepy ? 'asleep' : 'idle'); else this.travel(a, this.d.pace || 2, dt); } return true;
    } return false;
  }
  // Is the hero worth bothering? Once chasing, a creature holds on a little longer.
  wants(already = false) { const p = this.G.p; if (p.dead || p.mode === 'hold' || this.G.over || Math.abs(this.high) > (this.d.reach || 7)) return false; const g = this.o.guard; if (g) return p.pos.distanceTo(this.homeAt(b)) < g + (already ? 1.5 : 0); if (this.dist > (this.d.see || 12) * (already ? 1.45 : 1)) return false; return this.pos.distanceTo(this.homeAt(b)) < (this.d.leash || 18) * (already ? 1 : .8); }
  notice() { this.enter('notice', .5); this.sound('notice'); if (this.body.grounded) { this.body.leave(); this.body.setClimb(3.6); } }
  homeward(out) { return this.toward(this.homeAt(b), out); }
  // Heading along the ground to a point, written to out. Returns how far it is.
  toward(point, out) { out.copy(point).sub(this.pos); out.addScaledVector(this.up, -out.dot(this.up)); const l = out.length(); if (l > 1e-4) out.divideScalar(l); return l; }
  // Potters about near home, stopping to fidget.
  potter(dt) {
    if ((this.leg -= dt) < 0) { this.strolling = !this.strolling; this.leg = this.strolling ? rand(.8, 1.8) : rand(1.6, 3.4); if (this.strolling) { if (this.homeward(this.way) < (this.o.guard ? this.o.guard * .5 : 4)) this.way.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); } else if (this.d.fidgets) { this.fid = this.d.fidgets[Math.random() * this.d.fidgets.length | 0]; this.fidT = 0; } }
    this.fidT += dt; if (this.strolling && !this.atEdge) this.travel(this.way, (this.d.pace || 2) * .7, dt); else { this.brake(dt); if (this.strolling) { this.way.negate(); this.body.face(this.way, damp(6, dt)); this.lookDown(dt); if (this.atEdge) this.way.negate(); } }
  }
  // Walks its rounds.
  beat(dt) { this.at ||= 0; if (this.leg > 0) { this.leg -= dt; this.fidT += dt; this.brake(dt); return; } b.copy(this.path[this.at]); if (this.base) b.applyMatrix4(this.base.group.matrixWorld); this.legT = (this.legT || 0) + dt; if (this.toward(b, a) < .7 || this.legT > 14) { this.at = (this.at + 1) % this.path.length; this.leg = this.d.halt ?? .8; this.legT = 0; this.fid = this.d.fidgets?.[0]; this.fidT = 0; } else this.travel(a, this.d.pace || 2, dt); }

  // ---- getting about -------------------------------------------------------
  // Goes along the ground in a direction, stopping at edges. Kinds that hop, roll or float replace this.
  travel(dir, speed, dt, rate = 9) { this.lookDown(dt); this.body.face(dir, damp(this.d.wheel || 8, dt)); if (!this.body.grounded) return; if (this.atEdge) return this.brake(dt); this.drive(this.body.fwd, speed * Math.max(.15, this.body.fwd.dot(dir)), rate, dt); this.gait += speed * dt; }
  brake(dt, rate = 12) { if (this.body.grounded) this.drive(STILL, 0, rate, dt); } // not a scratch vector: a hopper brakes while still holding the direction it was asked to go in
  // Worlds you can walk all the way round have no edges to fall off.
  lookDown(dt, ahead = this.r + .8) { if ((this.edgeT -= dt) > 0) return this.atEdge; this.edgeT = .1; const k = this.body.field?.kind; return this.atEdge = this.body.grounded && k !== 'point' && k !== 'surface' && this.ledgeAhead(ahead); }
  // Is there a drop just behind? Ask before being thrown backward by your own sneeze.
  dropBehind(far = 1.8) { const f = this.body.fwd; f.negate(); const e = this.lookDown(9, far) || this.lookDown(9, far * .6); f.negate(); this.edgeT = 0; return e; }
  jump(fwd, up) { const w = this.body; w.leave(); w.vel.copy(w.fwd).multiplyScalar(fwd).addScaledVector(w.up, up); this.sqv = 5; }
  // Floats at a height over the ground, moving by `vel` along it. Over nothing at all it keeps its height and sets `void`.
  hover(dt, height, vel, rate = 5) {
    const w = this.body, S = this.G.space; w.floating = true; if (w.grounded) w.leave(dt); if ((this.gapT -= dt) < 0) { this.gapT = .07; a.copy(this.pos).addScaledVector(w.up, .3); b.copy(w.up).negate(); const h = S.sweep(a, b, height + 7, .08); this.void = !h; this.gap = h ? h.t - .22 : height; this.under = h ? h.c.body : this.base; } else this.gap += w.climb() * dt;
    const climb = clamp((height - this.gap) * 4, -5, 5); a.copy(vel).addScaledVector(w.up, climb - vel.dot(w.up)); if (this.under?.moving && !this.under.carryAir) a.add(this.under.velocityAt(this.pos, dt, b)); w.vel.lerp(a, damp(rate, dt));
  }

  // ---- being hit -----------------------------------------------------------
  // Kinds override block(i) (return true to shrug it off) and the hooks onFlip, onFork, onRoll, onWhisk.
  hit(i) {
    if (this.dead || this.doomed) return false; const kind = i.kind || 'zap', again = kind === this.lastKind ? this.time - this.lastT : 9; if (kind === 'boom' && this.time - (this.megaT ?? -9) < .12) return true;
    if ((kind === 'roll' || kind === 'flip' || kind === 'fork') && again < .5) return true; this.lastKind = kind; this.lastT = this.time; if (kind === 'mega') this.megaT = this.time; this.napping = null;
    this.shove(i, a); this.kick.copy(a); if (kind !== 'whisk' && this.block(i)) return true; if (kind === 'whisk') return this.whisked(i, again); this.blink(); this.sqv -= 7; this.G.fx.burst(this.heart(b), { color: this.d.spark || '#fff0b8', n: 6, speed: 4 });
    const down = this.st === 'over' || this.st === 'flat'; if (!down) { if (kind === 'flip') return this.flipped(i); if (kind === 'fork') return this.forked(i); if (kind === 'roll') return this.rolled(i); }
    this.wound((i.dmg || 1) * (this.st === 'over' ? 2 : 1), i); return true;
  }
  block(i) { return false; }
  // Which way a blow sends us, along our own ground.
  shove(i, out) { if (i.dir) out.copy(i.dir); else out.copy(this.pos).sub(i.at || this.G.p.pos); out.addScaledVector(this.up, -out.dot(this.up)); if (out.lengthSq() < .01) out.copy(this.body.fwd).negate(); return out.normalize(); }
  wound(n, i = {}) { this.hp -= n; const hard = (i.force || 0) >= 10; if (this.hp <= 0 && !hard) return this.shatter(this.kick); this.doomed = this.hp <= 0; this.throwBack(i.force || 4, hard); this.sound('bonk'); }
  throwBack(force, hard) { const w = this.body; w.floating = false; w.leave(); w.vel.copy(this.kick).multiplyScalar(force * (this.d.heavy ?? 1)).addScaledVector(w.up, hard ? 6.5 : 3.5); if (hard) { this.bowled = new Set([this]); this.enter('fly', 1.5); } else this.enter('stun', .45); }
  // Spatula: over it goes, legs in the air. The first flip never finishes a creature; what you do next might.
  flipped(i) { this.hp = Math.max(1, this.hp - (i.dmg || 0)); const w = this.body; w.floating = false; w.leave(); w.vel.copy(this.kick).multiplyScalar(2.5).addScaledVector(w.up, 6.5); this.lean = -PI; this.enter('over', this.d.overFor ?? 3.2); this.sound('flip'); this.onFlip?.(i); return true; }
  // Fork: reeled in to the hero's feet, losing whatever it was hiding behind.
  forked(i) { const w = this.body, p = this.G.p; a.copy(p.pos).sub(this.pos); const d = a.length(); a.addScaledVector(w.up, -a.dot(w.up)).normalize(); w.floating = false; w.leave(); w.vel.copy(a).multiplyScalar(clamp((d - 1.6) * 1.7, 0, 16)).addScaledVector(w.up, 5); this.enter('yank', 1.2); this.sound('whack'); this.onFork?.(i); return true; }
  // Rolling pin: flat as a biscuit. Small ones pop; tough ones peel themselves off the floor.
  rolled(i) { this.hp -= Math.max(1, i.dmg || 1); this.doomed = this.hp <= 0; this.body.floating = false; this.body.vel.set(0, 0, 0); this.sqv = -14; this.enter('flat', this.doomed ? .8 : 2); this.sound('squash'); this.onRoll?.(i); return true; }
  // Whisk: carried round for as long as the wind keeps touching it. i.at is the middle of the whirlwind.
  whisked(i, again) { this.eye ||= V(); this.eye.copy(i.at || this.pos); if (this.st !== 'lift') { this.enter('lift', .9); this.sound('swish'); this.onWhisk?.(i); this.rise = 0; } this.dur = Math.max(this.dur, this.t + .5); return true; }

  // ---- helpless states -----------------------------------------------------
  stun(dt) { this.brake(dt, 6); if (this.done && this.body.grounded) this.recover(); }
  dizzy(dt) { this.brake(dt, 5); if (this.done) this.recover(); }
  flat_(dt) { this.brake(dt, 20); if (!this.done) return; if (this.doomed) return this.shatter(); this.sqv = 12; this.jump(0, 5); this.sound('peel'); this.recover(); }
  over(dt) { this.brake(dt, 4); if (this.done) { this.jump(0, 5.5); this.lean -= PI * 2; this.recover(); } }
  yank(dt) { if ((this.body.grounded && this.t > .15) || this.done) this.enter('dizzy', 1.3); }
  // Tumbling through the air like a skittle, and knocking over the other skittles.
  fly(dt) {
    const w = this.body, G = this.G; this.lean -= dt * 13; this.roll += dt * 5; if (this.dist < 40 && Math.random() < dt * 40) G.fx.trail(this.heart(a), '#ffe2a0', .5); const sp = w.vel.length();
    if (sp > 4) this.skittle();
    if (this.doomed && this.t > .12 && (w.grounded || w.wall || w.ceil || this.t > .75)) return this.shatter(a.copy(w.vel).normalize()); if (w.wall) w.vel.addScaledVector(w.wallN, 3);
    if (w.grounded) { this.brake(dt, 3); if (!this.skipped && sp > 4) { this.skipped = true; const f = w.vel; w.leave(); f.addScaledVector(w.up, 4); } else if (sp < 3 || this.done) this.settle_(); } else if (this.t > 4) this.settle_();
  }
  // Anything that can be hit and is in the way goes over too.
  skittle() { const w = this.body; for (const o of this.G.actors) { if (o.dead || !o.target || this.bowled.has(o) || o.heart(a).distanceTo(this.heart(b)) > o.r + this.r + .35) continue; this.bowled.add(o); if (o.hit({ at: this.pos, r: this.r, dmg: 1, dir: a.copy(w.vel).normalize().clone(), force: 11, kind: 'throw', from: this })) this.sound('whack'); } }
  settle_() { this.skipped = false; this.lean = Math.atan2(Math.sin(this.lean), Math.cos(this.lean)); this.roll = Math.atan2(Math.sin(this.roll), Math.cos(this.roll)); this.enter('dizzy', 1.5); }
  lift_(dt) {
    const w = this.body; w.floating = true; if (w.grounded) w.leave(dt); this.rise = Math.min(2.4, (this.rise || 0) + dt * 3.4); this.twist += dt * 15; this.roll = Math.sin(this.time * 7) * .5; const t = this.time * 8; side.crossVectors(w.up, w.fwd);
    a.copy(this.eye).addScaledVector(w.up, this.rise - .4).addScaledVector(w.fwd, Math.cos(t) * .9).addScaledVector(side, Math.sin(t) * .9).sub(this.pos).multiplyScalar(7); if (a.length() > 16) a.setLength(16); w.vel.lerp(a, damp(12, dt)); if (this.done) { w.floating = false; this.twist %= PI * 2; this.enter('dizzy', 2); }
  }
  // Back in charge of itself, and rather put out.
  recover() { this.lean = Math.atan2(Math.sin(this.lean), Math.cos(this.lean)); this.body.floating = false; this.enter(this.wants() ? 'hunt' : 'home', 9); if (this.st === 'hunt') this.dur = Infinity; this.cd = Math.max(this.cd, .5); }

  // ---- meeting the hero ----------------------------------------------------
  // Only an attack hurts. Landing on a creature's head bops it, unless it is the prickly sort.
  touch(p) {
    if (this.doomed || p.mode === 'hold') return; a.copy(p.pos).sub(this.pos); const above = a.dot(this.up) > this.tall * .5, fall = -p.vel.dot(this.up); if (above && fall > 3 && !p.grounded) return this.bopped(p);
    if (this.harmful()) p.hurt(this.pos);
  }
  harmful() { return !!this.d.hurts?.includes(this.st); }
  bopped(p) { if (this.time - (this.bopT ?? -9) < .25) return; this.bopT = this.time; if (p.slam) { this.hit({ at: p.pos, r: 1, dmg: 2, force: 12, kind: 'slam', from: p }); return; } p.bounce(10.5); this.hit({ at: p.pos, r: 1, dmg: 1, force: 3, kind: 'whack', from: p }); }

  // ---- the end ---------------------------------------------------------------
  // Comes apart into its own ears, lids and crumbs, which fall whichever way is down here.
  shatter(dir) {
    if (this.dead) return; const G = this.G, d = this.d, box = bits(G), at = this.heart(V()), up = this.up; for (const m of this.m.meshes) if (m.userData.mat) m.material = m.userData.mat;
    if (this.dist < 60) { this.root.updateWorldMatrix(true, true); for (const n of d.loose || []) { const o = this.m[n]; if (o?.visible && o.parent) box.part(o, up, 5, dir); } for (const s of d.crumbs || []) box.crumbs(at, up, { ...s, size: s.size * this.k, spread: this.r * 1.2, dir }); G.fx.burst(at, { color: d.spark || '#fff0b8', n: 16, speed: 6 }); G.fx.puff(this.pos, up); }
    this.sound(d.end || 'pop'); G.spill(at, up, this.o.buttons ?? Math.ceil(d.coins * (this.o.small ? .5 : 1))); this.farewell?.(); this.leave();
  }
  // Knocked clean off the world: a twinkle in the sky, and the buttons come back to the hero.
  drift() { const G = this.G, p = G.p; G.fx.burst(this.pos, { color: ['#ffffff', '#ffe28a'], n: 20, speed: 9, size: 1.2 }); if (this.lastKind) { G.spill(p.heart(a).addScaledVector(p.up, 1.5), p.up, this.o.buttons ?? this.d.coins); noise(G, 'twinkle', this.pos); } this.leave(); }
  leave() { if (this.dead) return; this.remove(); if (--this.pack.left <= 0) this.pack.onDead?.(this); }
}
// `flat` and `lift` are also numbers on the creature (distance along the ground, pose height), so the step table names their functions apart.
const run = { stun: 'stun', fly: 'fly', flat: 'flat_', over: 'over', lift: 'lift_', yank: 'yank', dizzy: 'dizzy' };
Creature.prototype.helpless = function (dt) { this[run[this.st]](dt); };

// The same world with some of its pulls bent, for creatures that disagree about down. bend(point, out, field) edits `out`.
export function bent(space, bend) { const s = Object.create(space); s.gravity = (p, out, now) => { const f = space.gravity(p, out, now); if (f?.g) bend(p, out, f); return f; }; return s; }

// Once per step: awake creatures (and the hero) politely make room for each other.
const mob = [];
function crowd(G, dt) {
  crowd.at = G.time; mob.length = 0; for (const o of G.actors) if (o instanceof Creature && !o.dead && o.dist < FAR && !o.d.ghostly) mob.push(o); const k = Math.min(1, dt * 7);
  for (let i = 0; i < mob.length; i++) { const x = mob[i]; if (x.flat < x.r + .3 && x.dist < x.r + 1 && !HELPLESS[x.st] && !x.harmful()) x.pos.addScaledVector(x.toH, -(x.r + .3 - x.flat) * k); for (let j = i + 1; j < mob.length; j++) { const y = mob[j], R = x.r + y.r; a.copy(x.pos).sub(y.pos); const d2 = a.lengthSq(); if (d2 > R * R || d2 < 1e-6) continue; const d = Math.sqrt(d2), s = (R - d) * k * .5 / d; a.multiplyScalar(s); a.addScaledVector(x.up, -a.dot(x.up)); x.pos.add(a); y.pos.sub(a); } }
}
