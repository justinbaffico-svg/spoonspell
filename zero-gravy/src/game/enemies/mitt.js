// The mitt: an oven glove that likes to help. Grabs you, swings you round and throws you somewhere else.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';

const a = new Vector3(), b = new Vector3(), side = new Vector3(), QUILT = ['#1f7f86', '#4fc2b4'], TRIM = ['#e0a53c', '#ffd77a'], PALM = ['#ffe3b0', '#fff3d6'];
const make = blueprint(k => {
  k.mat = 'cloth'; const cuff = k.joint('cuff', 0, 0, 0); cuff.lathe(TRIM, [[.0001, 0], [.4, 0], [.46, .07], [.42, .14], [.46, .21], [.42, .28], [.44, .35], [.34, .4], [.0001, .4]], 0, 0, 0, { seg: 26 }).ring('#c8536b', .13, .04, .44, .12, 0, {});
  const palm = k.joint('palm', 0, .36, 0); palm.ball(['#1f7f86', '#38a39f'], 0, .28, 0, .92, .96, .56).ball(PALM, 0, .27, .12, .74, .76, .42); for (const [x, y] of [[-.24, .12], [.24, .12], [0, .3], [-.24, .48], [.24, .48]]) palm.ball('#e0a53c', x, y, -.27 + Math.abs(x) * .16, .08, .08, .06);
  const tips = palm.joint('tips', 0, .5, 0); tips.ball(['#38a39f', '#5fd0c0'], 0, .3, 0, .86, 1.16, .5).ball(['#fff3d6', '#fff8e6'], 0, .2, .1, .68, 1.0, .4).ball('#e0a53c', 0, .5, .275, .07, .07, .05).ball('#e0a53c', -.17, .3, .275, .07, .07, .05).ball('#e0a53c', .17, .3, .275, .07, .07, .05); const thumb = palm.joint('thumb', .38, .16, .03); thumb.ball(QUILT, .16, .18, 0, .34, .62, .36, { rot: [0, 0, -.55] }).ball(PALM, .13, .18, .1, .22, .46, .22, { rot: [0, 0, -.55] });
  face(palm, { y: .4, z: .32, gap: .17, s: .24, brow: '#125a62' }); palm.joint('smile', 0, .17, .345, { mat: 'glaze' }).ring('#7a2a44', .13, .028, 0, .06, 0, { arc: Math.PI, rot: [0, 0, Math.PI], seg: 12 });
});

export class Mitt extends Creature {
  static kind = 'mitt';
  // o.throw: [x, y, z] turns it into a (rude) lift that always throws the hero to that spot.
  constructor(G, o) { super(G, o, { make, scale: 1.2, r: .5, h: 1.65, size: .42, hp: 2, coins: 6, pace: 2, see: 11, fidgets: ['wave', 'clap', 'stretch'], loose: ['tips', 'thumb', 'eyeL', 'eyeR'], crumbs: [{ shape: 'ball', mat: 'cloth', colors: ['#ffffff', '#fff3d6'], n: 10, size: .3 }, { shape: 'box', mat: 'cloth', colors: ['#4fc2b4', '#ffd77a'], n: 7, size: .32 }], spark: '#c9fff2', end: 'pop' }); this.holding = false; this.grip = 0; this.hopT = 0; if (o.throw) { this.spotL = o.throw.isVector3 ? o.throw.clone() : new Vector3(...o.throw); if (this.base) this.base.toLocal(this.spotL.clone(), this.spotL); } }
  // Shuffles along in inchworm hops on its cuff.
  travel(dir, speed, dt) { const w = this.body; w.face(dir, damp(7, dt)); if (!w.grounded) return; this.brake(dt, 9); if ((this.hopT -= dt) > 0) return; if (this.lookDown(9, 1.5) && w.fwd.dot(dir) > .6) { this.hopT = .4; return; } this.jump(speed * 1.7, 3.6); this.hopT = .42; }
  think(dt) {
    if (this.holding) return this.hold(dt); if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') { if (this.flat > 3) this.travel(this.toH, 2.6, dt); else { this.brake(dt); w.face(this.toH, damp(9, dt)); } if (this.cd < 0 && this.flat < 4.4 && w.grounded) { this.enter('open', .85); this.sound('windup'); } }
    else if (this.st === 'open') { this.brake(dt); w.face(this.toH, damp(8, dt)); if (this.done) { this.enter('lunge', .75); this.jump(this.lookDown(9, 2.4) ? 2 : 7.5, 5); this.sound('pounce'); } }
    else if (this.st === 'lunge') { if (this.t > .2 && w.grounded || this.done) { this.enter('flop', 1.5); this.sound('splat'); } }
    else if (this.st === 'flop' || this.st === 'smug') { this.brake(dt, 7); if (this.done) { const was = this.st; this.enter('hunt'); this.cd = was === 'smug' ? 2.6 : rand(.6, 1.2); } }
  }
  touch(p) { if (this.st === 'lunge' && !this.holding && p.mode === 'walk' && p.inv <= 0 && !(p.shield > 0) && !p.rolling && !p.dead) return this.grab(p); super.touch(p); }
  grab(p) { this.holding = true; this.enter('swing', 1.05); p.mode = 'hold'; p.vel.set(0, 0, 0); p.slam = 0; p.gliding = false; this.body.vel.set(0, 0, 0); this.sqv = -8; this.sound('grab'); }
  hold(dt) {
    const p = this.G.p, w = this.body; this.brake(dt, 14); if (p.dead || p.mode !== 'hold' || this.G.over) { this.holding = false; this.enter('smug', .8); return; } if (this.st !== 'swing') return this.release();
    w.face(side.crossVectors(this.up, w.fwd), damp(this.t * 13, dt)); p.pos.copy(this.pos).addScaledVector(this.up, 1.15 * this.k + Math.sin(this.t * 9) * .1).addScaledVector(w.fwd, .42); p.fwd.copy(w.fwd); p.up.lerp(this.up, damp(10, dt)).normalize(); p.square(); p.vel.set(0, 0, 0); if (this.done) this.release(true);
  }
  release(thrown = false) {
    const p = this.G.p, w = this.body; this.holding = false; if (p.mode === 'hold') p.mode = 'walk'; p.shield = Math.max(p.shield || 0, .7); if (!thrown) return; this.enter('smug', 1.4); this.sound('throw');
    if (this.spotL) { const to = this.base ? this.base.toWorld(this.spotL, new Vector3()) : this.spotL, from = p.pos.clone(), up = this.up.clone(), d = from.distanceTo(to), h = Math.max(3, d * .35), base = this.base, l = this.spotL; p.fly({ time: Math.max(.9, .6 + d / 24), at(t, out) { const e = base ? base.toWorld(l, b) : to; return out.copy(from).lerp(e, t).addScaledVector(up, 4 * h * t * (1 - t)); } }); return; }
    this.aim(a); w.face(a, 1); p.leave(); p.vel.copy(a).multiplyScalar(9).addScaledVector(this.up, 11.5); p.air = .2; this.sound('launch');
  }
  // Chooses a way to throw where there is still a floor. It is rude, not wicked.
  aim(out) { const S = this.G.space, up = this.up, down = b.copy(up).negate().clone(), best = new Vector3(); this.homeward(best); for (let i = 0; i < 8; i++) { const w = i * .785 + this.time; side.crossVectors(up, this.body.fwd); out.copy(this.body.fwd).multiplyScalar(Math.cos(w)).addScaledVector(side, Math.sin(w)); const from = this.pos.clone().addScaledVector(out, 7).addScaledVector(up, 2.5); const h = S.sweep(from, down, 9, .2); if (h && !h.c.surface?.hurt) return out; } return out.copy(best); }
  hit(i) { const r = super.hit(i); if (this.holding) this.release(); return r; }
  remove() { if (this.holding) this.release(); super.remove(); }
  quiet() { if (this.holding) this.release(); } // the hero was whisked far away (a doorway will do it): let go before dozing off, or they would hang there for ever
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, f = this.fidT, air = !this.body.grounded; let bend = Math.sin(t * 1.9) * .08 + .06, thumb = Math.sin(t * 2.3) * .08; if (air && st !== 'lunge') { w.sy = 1.1; bend = -.15; } else if (this.hopT > 0 && this.hopT < .16) w.sy = .85;
    if (st === 'open') { const k = Math.min(1, this.t * 4); w.lean = -.35 * k; w.sy = 1 + .15 * k; bend = -.55 * k + Math.sin(t * 34) * .12; thumb = -.6 * k + Math.sin(t * 34 + 1) * .15; } if (st === 'lunge') { w.lean = .8; bend = this.t < .35 ? -.4 : .9; thumb = -.5; } if (st === 'flop') { w.lean = 1.45; w.lift = -.45; bend = Math.sin(this.t * 9) * .12; } if (st === 'swing') { w.lean = -.15; bend = 1.05; thumb = .6; w.sy = 1 + Math.sin(this.t * 18) * .06; } if (st === 'smug') { w.twist = Math.sin(this.t * 9) * .4; w.sy = 1 + Math.abs(Math.sin(this.t * 9)) * .08; thumb = -.7; bend = .1; }
    if (this.fid === 'wave') { w.roll = Math.sin(f * 8) * .16; bend = Math.sin(f * 8) * .12; } else if (this.fid === 'clap') { bend = Math.max(0, Math.sin(f * 14)) * 1.1; thumb = -bend * .4; } else if (this.fid === 'stretch') { w.sy = 1 + Math.sin(Math.min(1, f) * 3.14) * .22; bend = -.3 * Math.sin(Math.min(1, f) * 3.14); } if (st === 'over') { bend = Math.sin(t * 17) * .4; thumb = Math.cos(t * 17) * .5; }
    m.tips.rotation.x = glide(m.tips.rotation.x, bend, 18, dt); m.thumb.rotation.z = glide(m.thumb.rotation.z, thumb, 18, dt); m.palm.rotation.x = m.tips.rotation.x * .25;
  }
  mood() { return this.st === 'smug' || this.st === 'swing' ? 'happy' : this.st === 'flop' ? 'dizzy' : this.st === 'open' || this.st === 'lunge' ? 'cross' : super.mood(); }
}
