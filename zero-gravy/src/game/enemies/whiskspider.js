// The whiskspider. Hangs about on ceilings and drops in. Cut its thread and it is only a cross little whisk with legs.
// Where there is no ceiling it brings its own cloud (o.high: how far up, default 6.5).
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide, clamp } from './base.js';
import { blueprint, face } from './sculpt.js';
import { Target } from './marks.js';
import { overhead, Pin, Thread, makeCloud } from './ceiling.js';

const a = new Vector3(), b = new Vector3(), down = new Vector3(), STEEL = ['#8d9bb8', '#f4f8ff'], GRIP = ['#8f2440', '#e8506a'], LEGS = 6;
const make = blueprint(k => {
  k.mat = 'metal'; const body = k.joint('body', 0, 0, 0); for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI, x = Math.cos(t), z = Math.sin(t); body.wire(STEEL, [[x * .07, .86, z * .07], [x * .26, .66, z * .26], [x * .41, .4, z * .41], [x * .26, .16, z * .26], [0, .1, 0], [-x * .26, .16, -z * .26], [-x * .41, .4, -z * .41], [-x * .26, .66, -z * .26], [-x * .07, .86, -z * .07]], .026, { seg: 30 }); }
  body.cyl(GRIP, 0, 1.12, 0, .2, .5, .2, { mat: 'glaze' }).ball(GRIP, 0, 1.38, 0, .23, .16, .23, { mat: 'glaze' }).cyl('#ffd77a', 0, .88, 0, .24, .07, .24, { mat: 'brass' }).ball(['#6a3f9a', '#b98adf'], 0, .42, 0, .6, .56, .6, { mat: 'cloth' }); for (const s of [-1, 1]) body.cone('#fffaf0', s * .07, .27, .29, .06, .11, .05, { mat: 'glaze', rot: [Math.PI, 0, 0] }); face(body, { y: .47, z: .27, gap: .15, s: .24, brow: '#3b2458' });
  for (let i = 0; i < LEGS; i++) { const t = (i + .5) / LEGS * Math.PI * 2, leg = k.joint('leg' + i, 0, .84, 0, { rot: [0, t, 0] }), bend = leg.joint('bend' + i, 0, 0, 0); bend.wire(STEEL, [[0, 0, .08], [0, .2, .32], [0, .16, .58], [0, -.3, .78], [0, -.8, .86]], .035, { seg: 16 }).ball(GRIP, 0, -.8, .86, .13, .09, .16, { mat: 'glaze' }); }
});

export class Whiskspider extends Creature {
  static kind = 'whiskspider';
  constructor(G, o) {
    super(G, o, { make, scale: 1.05, r: .5, h: 1.4, size: .36, hp: 2, coins: 6, pace: 2.6, see: 13, reach: 22, hurts: ['plunge', 'pounce'], loose: ['leg0', 'leg1', 'leg2', 'leg3', 'leg4', 'leg5', 'eyeL', 'eyeR'], crumbs: [{ shape: 'ball', mat: 'cloth', colors: ['#b98adf', '#6a3f9a'], n: 7, size: .28 }, { shape: 'box', mat: 'metal', colors: ['#dfe7f7', '#e8506a'], n: 7, size: .22 }], spark: '#e4d4ff', end: 'clang' });
    this.thread = new Thread(G, '#e9f0ff', .022); this.mark = new Target(G); const c = overhead(G.space, this.pos, this.up, o.high ? o.high + 1 : 17); if (!c) { this.cloud = makeCloud().root; G.scene.add(this.cloud); } this.pin = new Pin(c ? c.point : a.copy(this.pos).addScaledVector(this.up, o.high || 6.5).clone(), c ? c.body : this.base); this.first = this.pin; this.hang(.12); this.pos.copy(this.spot(b)); this.body.grounded = false; this.legs = 0; this.afoot = 0;
  }
  hang(len) { this.hung = true; this.len = len; this.body.floating = true; }
  // Where the feet are when hanging `len` below the pin.
  spot(out) { return this.pin.at(out).addScaledVector(this.up, -this.len - this.tall); }
  drop() { this.pin.at(a); down.copy(this.up).negate(); a.addScaledVector(down, this.tall * .4); const h = this.G.space.sweep(a, down, 24, .1); return h ? h.t + this.tall * .4 : 8; }
  think(dt) {
    const w = this.body; if (!this.hung) return this.onFoot(dt); if (this.st === 'hunt' || this.st === 'home' || this.st === 'notice' || this.st === 'sulk') this.enter('idle');
    if (this.st === 'asleep') { if (this.flat < 1.6) this.enter('idle'); }
    else if (this.st === 'idle') { if (this.cd < 0 && this.flat < 2.1 && this.high < 0 && this.wants()) { this.enter('aim', .85); this.sound('creak'); this.far = this.drop(); down.copy(this.up).negate(); this.under = this.pin.at(new Vector3()).addScaledVector(down, this.far); } }
    else if (this.st === 'aim') { this.mark.put(this.under, this.up, 1.05, Math.min(1, this.t / .8)); if (this.done) { this.enter('plunge', 1.5); this.sound('whee'); } }
    else if (this.st === 'plunge') { const end = this.far - this.tall - .18; this.len = Math.min(end, this.len + (3 + this.t * 46) * dt); if (this.len >= end) { this.mark.hide(); this.enter('dangle', 2.1); this.sqv = -13; this.sound('boing'); this.G.fx.puff(this.under, this.up); } }
    else if (this.st === 'dangle') { this.len = this.far - this.tall - .3 - Math.abs(Math.sin(this.t * 4)) * .35 * Math.max(0, 1.4 - this.t); if (this.done) { this.enter('climb'); this.sound('ratchet'); } }
    else if (this.st === 'climb') { this.len -= dt * 4.2; if (this.len < .12) { this.len = .12; this.enter('idle'); this.cd = rand(.8, 1.5); } }
    this.spot(b); const fast = this.st === 'plunge' ? 60 : 14; w.floating = true; if (w.grounded) w.leave(dt); w.vel.copy(b).sub(this.pos).multiplyScalar(Math.min(1 / dt, fast)); if (w.vel.length() > 40) w.vel.setLength(40); if (this.flat < 14) w.face(this.toH, damp(4, dt));
  }
  // On the floor with nothing to hang from: scuttle about, nip a bit, and get back up as soon as possible.
  onFoot(dt) {
    const w = this.body; w.floating = false; this.afoot += dt; if (this.st === 'idle' || (this.st === 'hunt' && this.afoot > 6)) { const c = overhead(this.G.space, this.pos, this.up, 17, this.tall + .3), near = this.homeward(a) < 1.6; if (c || near) { this.pin = c ? new Pin(c.point, c.body) : this.first; this.enter('hook', .55); this.sound('swish'); return; } if (this.st !== 'idle') this.enter('home', 9); else { this.travel(a, 3, dt); return; } }
    if (this.st === 'hook') { this.brake(dt); if (this.done) { this.pin.at(a).sub(this.pos); const l = a.dot(this.up); this.hang(Math.max(.2, l - this.tall)); this.afoot = 0; this.enter('climb'); } return; }
    if (this.calm(dt)) return; if (this.st === 'hunt') { a.copy(this.toH).applyAxisAngle(this.up, this.flat < 2.2 ? 2.4 : 1); this.travel(a, 3.8, dt); if (this.cd < 0 && this.flat < 3.6) { this.enter('crouch', .55); this.sound('windup'); } } else if (this.st === 'crouch') { this.brake(dt); w.face(this.toH, damp(9, dt)); if (this.done) { this.enter('pounce', 1); this.jump(this.lookDown(9, 2.4) ? 1 : 5.5, 5.5); this.sound('pounce'); } } else if (this.st === 'pounce') { if (w.grounded && this.t > .15) { this.enter('hunt'); this.cd = 1.4; } } else this.enter('hunt');
  }
  shake() { this.hung = false; this.mark.hide(); this.thread.hide(); }
  // Any proper knock cuts the thread.
  hit(i) { const had = this.hung, ok = super.hit(i); if (ok && had && !this.dead) { this.shake(); this.sound('snap'); } return ok; }
  quiet() { this.mark.hide(); }
  show(dt) { super.show(dt); const near = this.dist < 70; if (this.hung && near) { this.heart(a).addScaledVector(this.up, this.tall * .48); this.thread.span(a, this.pin.at(b)); } else if (this.st === 'hook') { this.heart(a).addScaledVector(this.up, this.tall * .48); this.pin.at(b); b.lerp(a, 1 - Math.min(1, this.t / .4)); this.thread.span(a, b); } else this.thread.hide(); if (this.cloud) { this.first.at(this.cloud.position); this.cloud.quaternion.copy(this.root.quaternion); this.cloud.position.addScaledVector(this.up, .34 + Math.sin(this.time * 1.4) * .08); this.cloud.visible = near; } }
  nap() { super.nap(); this.thread.hide(); }
  remove() { this.thread.remove(); this.mark.remove(); this.cloud?.removeFromParent(); super.remove(); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, walk = this.gait * 7, going = !this.hung && this.body.grounded && this.body.vel.length() > .6; let curl = 0, wig = 0; if (this.hung) { curl = st === 'idle' || st === 'asleep' ? 1.15 : st === 'aim' ? 1.3 : st === 'plunge' ? -.75 : st === 'climb' ? .6 : -.1; wig = st === 'dangle' ? .3 : st === 'climb' ? .35 : 0; w.roll = Math.sin(t * 1.6) * (st === 'dangle' ? .16 : .05); if (st === 'aim') { w.roll = Math.sin(t * 48) * .09; w.sy = .86; if (Math.random() < dt * 14) this.G.fx.trail(this.pos, '#d9cfee', .5); } if (st === 'plunge') w.sy = 1.2; }
    if (!this.hung) { if (!this.body.grounded) { curl = -.35; w.sy = 1.08; } if (st === 'crouch') { w.sy = .66; w.roll = Math.sin(t * 44) * .06; } if (st === 'hook') w.sy = .85; } if (st === 'over') { curl = .5; wig = .55; } this.legs = glide(this.legs, curl, 11, dt);
    for (let i = 0; i < LEGS; i++) { const o = m['bend' + i], ph = i * 2.1; o.rotation.x = -this.legs + Math.sin(t * 15 + ph) * wig + (going ? Math.max(0, Math.sin(walk + (i % 2) * 3.14)) * -.38 : 0); m['leg' + i].rotation.y = (i + .5) / LEGS * 6.283 + (going ? Math.cos(walk + (i % 2) * 3.14) * .3 : 0); } if (st === 'plunge') m.body.rotation.y += dt * 24; else m.body.rotation.y = glide(m.body.rotation.y % 6.283, 0, 8, dt);
  }
  mood() { const s = this.st; return s === 'aim' || s === 'plunge' || s === 'pounce' || s === 'crouch' ? 'cross' : s === 'dangle' ? (this.t < .8 ? 'dizzy' : 'scared') : super.mood(); }
}
