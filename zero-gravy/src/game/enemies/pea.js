// Peas. Individually, nothing. In a pod ({ n: 5 }), a stampede. Send one into the rest and they go down like skittles.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';

const a = new Vector3(), PEA = ['#4f9a34', '#b4e25a'], POD = ['#2f7a3a', '#6cc04a'];
const sculpt = boss => blueprint(k => {
  const ball = k.joint('ball', 0, .36, 0, { mat: 'glaze' }); ball.ball(PEA, 0, 0, 0, .74).ball('#e4f7a0', -.13, .2, .2, .14, .09, .06).ball('#7a3a2a', 0, -.12, .35, .12, .06, .04); face(ball, { y: .05, z: .29, gap: .13, s: .19, brow: boss ? '#2f7a3a' : null });
  const top = ball.joint('top', 0, .34, 0, { mat: 'toy' }); if (boss) { top.cyl('#ffcf5a', 0, .05, 0, .3, .1, .3, { mat: 'brass' }); for (let i = 0; i < 5; i++) { const t = i * 1.257; top.cone('#ffcf5a', Math.sin(t) * .12, .16, Math.cos(t) * .12, .1, .16, .06, { mat: 'brass' }); } } else { for (let i = 0; i < 4; i++) { const t = i * 1.571 + .4; top.ball(POD, Math.sin(t) * .11, .01, Math.cos(t) * .11, .13, .05, .26, { rot: [.25, t, 0] }); } top.wire(POD[1], [[0, 0, 0], [.02, .12, 0], [.1, .17, 0], [.13, .1, 0], [.08, .08, 0]], .02); }
  for (const s of [-1, 1]) k.joint('foot' + (s < 0 ? 'R' : 'L'), s * .13, .04, .06).ball(POD, 0, 0, 0, .15, .09, .22);
});
const pea = sculpt(false), chief = sculpt(true);

export class Pea extends Creature {
  static kind = 'pea';
  constructor(G, o) { super(G, o, { make: o.pack || !(o.n > 1) ? pea : chief, r: .36, h: .74, size: .34, hp: 1, coins: 2, pace: 2.4, see: 12, heavy: 1.3, hurts: ['charge'], fidgets: ['bounce', 'giggle', 'look'], loose: ['top', 'footL', 'footR'], crumbs: [{ shape: 'ball', mat: 'glaze', colors: ['#b4e25a', '#7cc040'], n: 6, size: .2 }, { shape: 'shard', mat: 'glaze', colors: ['#6cc04a'], n: 5, size: .24 }], spark: '#d8ff9a', end: 'pop' }); this.lead = o.lead || null; this.n = o.place || 0; this.spin = 0; this.legs = 1; }
  // The pack does things together, one beat after another down the line.
  think(dt) {
    const L = this.lead && !this.lead.dead ? this.lead : null, w = this.body; if (!L && this.lead) this.lead = null;
    if (L && L.st === 'notice' && this.st === 'idle') this.enter('notice', .4 + this.n * .07); if (L && this.st === 'idle' && L.st === 'idle') { const d = this.toward(L.pos, a); if (d > 1.1 + this.n * .35) { this.travel(a, 2.8, dt); return; } } if (this.calm(dt)) return;
    if (this.st === 'hunt') { if (this.flat > 5) this.travel(this.toH, 3.6, dt); else { this.brake(dt); w.face(this.toH, damp(9, dt)); } const go = L ? L.st === 'jig' && L.t > .05 + this.n * .09 : this.cd < 0; if (go && this.flat < 7.5 && w.grounded) { this.enter('jig', .85); if (!L) this.sound('peas'); } else if (L && L.st === 'hunt' && this.cd < -4) this.enter('jig', .85); }
    else if (this.st === 'jig') { this.brake(dt); w.face(this.toH, damp(8, dt)); if (w.grounded && this.t < .7) this.jump(0, 3.2); if (this.done && w.grounded) { this.enter('charge', 1.15); this.sound('roll_small'); } }
    else if (this.st === 'charge') { w.face(this.toH, damp(.9, dt)); if (this.lookDown(dt, 1.4)) { this.brake(dt); this.enter('puffed', 1); } else this.drive(w.fwd, 7.6, 7, dt); if (this.done || (w.wall && w.wallN.dot(w.fwd) < -.5)) { if (w.wall) this.jump(-3, 4); this.enter('puffed', 1.1); } }
    else if (this.st === 'puffed') { this.brake(dt, 4); if (this.done) { this.enter('hunt'); this.cd = rand(.9, 1.6); } }
  }
  // Popping one makes the neighbours jump.
  farewell() { for (const o of this.G.actors) if (o instanceof Pea && o !== this && !o.dead && o.body.grounded && o.pos.distanceTo(this.pos) < 2.2 && (o.st === 'hunt' || o.st === 'idle')) { o.toward(this.pos, a); o.body.face(a.negate(), 1); o.jump(3, 4.5); o.enter('stun', .5); } }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, f = this.fidT, v = this.body.grounded ? this.body.vel.dot(this.body.fwd) : 0, rolling = Math.abs(v) > 1.4 || st === 'charge';
    if (rolling) this.spin += v / (.36 * this.k) * dt; else { this.spin = Math.atan2(Math.sin(this.spin), Math.cos(this.spin)); this.spin = glide(this.spin, 0, 9, dt); } m.ball.rotation.x = this.spin; this.legs = glide(this.legs, rolling ? 0 : 1, 18, dt); m.footL.scale.setScalar(Math.max(.01, this.legs)); m.footR.scale.copy(m.footL.scale); m.ball.position.y = .36 + this.legs * .04;
    if (!this.body.grounded) w.sy = 1.14; if (st === 'puffed') { w.sy = .88 + Math.sin(this.t * 14) * .08; m.ball.rotation.z = Math.sin(this.t * 7) * .2; } else m.ball.rotation.z = glide(m.ball.rotation.z, 0, 9, dt); if (this.fid === 'bounce') w.sy = 1 + Math.sin(f * 14) * .16; else if (this.fid === 'giggle') w.roll = Math.sin(f * 26) * .12; else if (this.fid === 'look') w.twist = Math.sin(f * 3) * .8; m.top.rotation.z = Math.sin(t * 7 + this.n) * .1; m.footL.rotation.x = st === 'over' ? Math.sin(t * 24) * .8 : 0; m.footR.rotation.x = -m.footL.rotation.x;
  }
  mood() { return this.st === 'puffed' ? 'dizzy' : this.st === 'jig' ? 'happy' : this.fid === 'giggle' ? 'happy' : super.mood(); }
}
