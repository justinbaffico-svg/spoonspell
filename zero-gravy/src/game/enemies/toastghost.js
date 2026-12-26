// The toast ghost. Pops up out of a slot in the floor, drifts about being sad at people, and says "boo" politely in advance.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Actor, stand } from '../actor.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';

const a = new Vector3(), b = new Vector3(), CRUST = ['#8a4f2a', '#b8703a'], CRUMB = ['#fff0d0', '#ffd08a'];
// A slice of bread with a ragged ghostly hem.
const slice = k => { const p = [[-.46, -.42], [-.33, -.6], [-.2, -.42], [-.07, -.64], [.07, -.42], [.2, -.6], [.33, -.42], [.46, -.58], [.45, .2], [.54, .3], [.55, .46], [.44, .6], [.2, .68], [-.2, .68], [-.44, .6], [-.55, .46], [-.54, .3], [-.45, .2]]; return p.map(([x, y]) => [x * k, y * k + (1 - k) * .02]); };
const make = blueprint(k => {
  const body = k.joint('body', 0, .66, 0, { mat: 'crumb' }); body.slab(CRUST, slice(1), .16, 0, 0, 0, { bevel: .05 }).slab(CRUMB, slice(.8), .25, 0, .03, 0, { bevel: .03 });
  body.box(['#ffd23d', '#fff0a0'], .12, .5, .15, .3, .24, .09, { mat: 'glaze', rot: [0, 0, .25] }).ball('#ffe26a', .2, .36, .17, .1, .22, .06, { mat: 'glaze' });
  face(body, { y: .2, z: .13, gap: .19, s: .25, white: '#4a2338', pupil: '#fff4d0', brow: '#8a4f2a' }); body.joint('mouth', 0, -.08, .16, { mat: 'glaze' }).ball('#4a2338', 0, 0, 0, .2, .2, .06).ball('#e86a7a', 0, -.05, .025, .11, .07, .03);
  for (const s of [-1, 1]) body.joint('arm' + (s < 0 ? 'R' : 'L'), s * .47, .02, .04).ball(CRUST, s * .1, -.06, .02, .3, .17, .17, { rot: [0, 0, s * -.5] });
});
const makeSlot = blueprint(k => { k.mat = 'metal'; const c = k.joint('case', 0, 0, 0); c.box(['#8f9ab5', '#eef3ff'], 0, .12, 0, 1.6, .3, .8).box('#2a1c2c', 0, .262, 0, 1.24, .03, .3, { mat: 'toy' }).box('#4a3a58', .86, .16, 0, .14, .1, .16, { mat: 'toy' }).cyl('#c8536b', -.6, .285, .3, .12, .04, .12, { mat: 'glaze' }); k.joint('coil', 0, .262, 0, { mat: 'glow' }).box('#ff7a2e', 0, .012, .07, 1.16, .02, .035).box('#ff7a2e', 0, .012, -.07, 1.16, .02, .035); });

// The slot stays in the floor after the toast has gone.
class Slot extends Actor {
  constructor(G, o) { super(G, { ...o, r: .8 }); this.m = makeSlot(); this.root.add(this.m.root); this.fwd = o.fwd.clone(); this.lf = this.on ? this.fwd.clone().transformDirection(this.on.inv) : null; this.heat = 0; this.shake = 0; }
  update(dt) { this.time += dt; this.follow(); if (this.on?.dynamic) this.fwd.copy(this.lf).transformDirection(this.on.group.matrixWorld); if (this.pos.distanceTo(this.G.p.pos) > 60) return; stand(this.root, this.pos, this.up, this.fwd); this.heat = glide(this.heat, this.shake ? 1 : 0, 5, dt); this.m.coil.visible = this.heat > .05; this.m.coil.scale.set(1, 1, .4 + this.heat); this.m.case.rotation.z = Math.sin(this.time * 55) * .03 * this.heat; this.m.root.scale.y = 1 + Math.sin(this.time * 40) * .08 * this.heat; }
}

export class ToastGhost extends Creature {
  static kind = 'toastghost';
  // o.slot: false for one that is already out and about.
  constructor(G, o) { super(G, o, { make, scale: 1.15, r: .55, h: 1.32, size: .32, hp: 2, coins: 5, see: 9, pace: 1.8, leash: 14, heavy: 1.25, overLean: Math.PI / 2, overLift: -.5, overFor: 4, hurts: ['swoop'], loose: ['armL', 'armR', 'eyeL', 'eyeR'], crumbs: [{ shape: 'box', mat: 'crumb', colors: ['#f2bf78', '#b8703a', '#ffe9c0'], n: 15, size: .34 }, { shape: 'box', mat: 'glaze', colors: ['#ffd23d'], n: 1, size: .5 }], spark: '#ffe0a0', end: 'crunch' }); this.boos = 0; this.vel2 = new Vector3(); this.pale = 0; if (o.slot !== false) { this.slot = G.add(new Slot(G, { pos: this.pos, up: this.up, fwd: this.body.fwd, body: this.base })); this.hide(); } }
  quiet() { if (this.slot) this.slot.shake = 0; } // too far off to matter
  hide() { this.enter('hidden'); this.target = false; this.m.root.visible = false; this.body.floating = false; this.cd = 1; }
  think(dt) {
    const w = this.body;
    if (this.st === 'hidden') { this.brake(dt); this.homeAt(a); if (this.pos.distanceTo(a) > .4) this.pos.copy(a); this.root.visible = false; if (this.cd < 0 && this.wants()) { this.enter('warm', .95); this.slot.shake = 1; this.sound('rattle'); } return; }
    if (this.st === 'warm') { this.brake(dt); if (this.done) { this.slot.shake = 0; this.target = true; this.m.root.visible = true; this.enter('popup', .5); w.face(this.toH, 1); w.leave(); w.setClimb(12); this.sqv = 14; this.sound('ding'); this.G.fx.burst(this.pos, { color: ['#ff9a3d', '#ffe28a'], n: 18, speed: 5 }); } return; }
    if (this.st === 'popup') { this.twist += dt * 25; if (this.done) { this.twist = 0; this.enter('hunt'); this.cd = 1; } return; }
    if (this.st === 'hunt' && !this.wants(true)) this.enter('home', 8); if (this.st === 'idle' && this.slot) this.enter('home', 8);
    if (this.st === 'idle' || this.st === 'asleep' || this.st === 'notice') { if (this.st === 'notice') { if (this.done) this.enter('hunt'); } else if (this.wants() && (this.st === 'idle' || this.dist < 3)) this.notice(); a.copy(this.way).multiplyScalar(this.st === 'idle' ? 1 : 0); if ((this.leg -= dt) < 0) { this.leg = 2; if (this.homeward(this.way) < 3) this.way.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); } w.face(this.st === 'notice' ? this.toH : this.way, damp(3, dt)); this.waft(dt, a); }
    else if (this.st === 'home') { const d = this.homeward(a); if (d < .5 && this.slot || this.done) { if (!this.slot) this.enter('idle'); else { this.pos.copy(this.homeAt(b)); this.hide(); this.sound('plop'); this.boos = 0; } return; } w.face(a, damp(5, dt)); a.multiplyScalar(Math.min(4, 1 + d * 2)); this.waft(dt, a); if (!this.slot && this.wants()) this.notice(); }
    else if (this.st === 'hunt') { w.face(this.toH, damp(5, dt)); a.copy(this.toH).multiplyScalar(this.flat > 2.4 ? 2.7 : this.flat < 1.6 ? -1 : 0); this.waft(dt, a); if (this.cd < 0 && this.flat < 4.6) { this.enter('boo', .8); this.sound('boo'); } }
    else if (this.st === 'boo') { w.face(this.toH, damp(8, dt)); this.waft(dt, a.copy(this.toH).multiplyScalar(-1.4)); if (this.done) { this.enter('swoop', .65); this.vel2.copy(w.fwd).multiplyScalar(8.5); this.sound('swish'); } }
    else if (this.st === 'swoop') this.done ? (this.enter('sigh', 1.3), this.boos++) : this.waft(dt, this.vel2, .45, 12);
    else if (this.st === 'sigh') { this.waft(dt, a.set(0, 0, 0), .35); if (this.done) { this.cd = rand(.8, 1.6); this.enter(this.boos >= 4 && this.slot ? 'home' : 'hunt', this.boos >= 4 ? 8 : Infinity); } }
  }
  waft(dt, vel, h = .75, rate = 4) { this.hover(dt, h + Math.sin(this.time * 2.4) * .18, vel, rate); if (this.dist < 30 && Math.random() < dt * 9) this.G.fx.trail(this.pos, '#bfe3ff', .6); }
  move(dt) { if (this.st === 'hidden' || this.st === 'warm') { const w = this.body; if (!w.grounded || w.ground?.body.moving) super.move(dt); return; } super.move(dt); }
  hit(i) { return this.target ? super.hit(i) : false; }
  touch(p) { if (this.target) super.touch(p); }
  recover() { super.recover(); if (this.st === 'home') this.dur = 9; }
  onFlip() { this.sound('splat'); } // butter side down, naturally
  show(dt) { if (this.st === 'hidden' || this.st === 'warm') { this.root.visible = false; return; } super.show(dt); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, v = this.body.vel, up = this.body.climb(), pace = Math.min(1, v.dot(this.body.fwd) / 6); let arms = .3 + Math.sin(t * 2.6) * .25, gape = .45 + Math.sin(t * 2.2) * .12; w.lean = pace * .3; w.roll = Math.sin(t * 1.9) * .1; m.body.rotation.y = Math.sin(t * 1.3) * .12;
    if (st === 'boo') { const k = Math.min(1, this.t * 3); w.lean = -.5 * k; w.sy = 1 + .22 * k; arms = 1.5 * k; gape = 1.6 * k + Math.sin(t * 40) * .08; w.roll = Math.sin(t * 38) * .05; } if (st === 'swoop') { w.lean = .75; arms = 1.7; gape = 1.9; } if (st === 'sigh') { w.sy = .84; w.lean = .2; arms = -.5; gape = .25; } if (st === 'popup') { w.sy = 1 + Math.max(-.1, up * .02); arms = 1.6; gape = 1; } if (st === 'over') { arms = Math.sin(t * 18) * 1.1; gape = .7; w.roll = Math.sin(t * 9) * .1; }
    m.armL.rotation.z = glide(m.armL.rotation.z, arms, 12, dt); m.armR.rotation.z = -m.armL.rotation.z; const g = glide(m.mouth.scale.y, gape, 14, dt); m.mouth.scale.set(.6 + g * .5, g, 1);
  }
  mood() { return this.st === 'sigh' || this.st === 'hunt' ? 'ok' : this.st === 'boo' || this.st === 'swoop' ? 'cross' : super.mood(); }
}
