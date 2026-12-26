// A short, stout, furious kettle. Boils over from a distance; lift its lid and it goes off the boil.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide, clamp } from './base.js';
import { blueprint, face } from './sculpt.js';
import { lob } from './shots.js';
import { bits } from './bits.js';

const a = new Vector3(), b = new Vector3(), COPPER = ['#a8482c', '#f09a5c'], BRASS = ['#c98a2e', '#ffd77a'];
const make = blueprint(k => {
  k.mat = 'metal'; const body = k.joint('body', 0, .12, 0); body.lathe(COPPER, [[0, 0], [.44, 0], [.6, .1], [.64, .28], [.58, .52], [.42, .7], [.34, .74], [0, .75]]).ring(BRASS[1], .6, .035, 0, .16, 0, { rot: [Math.PI / 2, 0, 0], seg: 32 });
  body.wire('#4a2f55', [[-.42, .62, 0], [-.52, 1, 0], [-.3, 1.32, 0], [0, 1.4, 0], [.3, 1.32, 0], [.52, 1, 0], [.42, .62, 0]], .05, { mat: 'toy', seg: 28 }).cyl('#c8536b', 0, 1.4, 0, .17, .46, .17, { mat: 'toy', rot: [0, 0, Math.PI / 2] });
  const spout = k.joint('spout', 0, .4, .5); spout.wire(BRASS, [[0, -.04, 0], [0, 0, .2], [0, .12, .34], [0, .26, .4]], .11, { seg: 16 }).cyl(BRASS[1], 0, .28, .41, .3, .09, .3, { rot: [.35, 0, 0] }).cyl('#3a1c22', 0, .33, .43, .2, .02, .2, { rot: [.35, 0, 0], mat: 'toy' });
  const lid = k.joint('lid', 0, .86, 0); lid.lathe(BRASS, [[0, -.02], [.36, -.02], [.37, .03], [.24, .13], [0, .17]]).ball('#4a2f55', 0, .24, 0, .17, .17, .17, { mat: 'glaze' });
  face(k, { y: .67, z: .5, gap: .23, s: .25, brow: '#4a2f55' }); for (const s of [-1, 1]) { k.joint('cheek' + (s < 0 ? 'R' : 'L'), s * .4, .47, .43, { mat: 'glow' }).ball('#ff5a3a', 0, 0, 0, .2, .16, .1); k.joint('foot' + (s < 0 ? 'R' : 'L'), s * .27, .07, .06).ball(BRASS, 0, 0, 0, .27, .17, .36); }
});

export class Kettle extends Creature {
  static kind = 'kettle';
  constructor(G, o) { super(G, o, { make, scale: 1.15, r: .58, h: 1.15, size: .45, hp: 2, coins: 6, pace: 1.6, see: 14, heavy: .8, fidgets: ['simmer', 'peek', 'happy'], loose: ['lid', 'spout', 'footL', 'footR', 'eyeL', 'eyeR'], crumbs: [{ shape: 'shard', mat: 'metal', colors: ['#f09a5c', '#c9683c', '#ffd77a'], n: 12, size: .36 }], spark: '#ffd9a0', end: 'clang' }); this.heat = 0; this.pop = this.popV = 0; this.cold = 0; }
  think(dt) {
    this.cold -= dt; if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') {
      if (this.cold > 0) { this.travel(a.copy(this.toH).negate(), 2.8, dt); return; } // no lid, no water, no dignity
      if (this.flat < 3) { a.copy(this.toH).negate(); w.face(this.toH, damp(8, dt)); if (!this.dropBehind()) { this.drive(a, 1.9, 8, dt); this.gait += 2 * dt; } else this.brake(dt); } else if (this.flat > 8.5) this.travel(this.toH, 2.1, dt); else { this.brake(dt); w.face(this.toH, damp(6, dt)); }
      if (this.cd < 0 && this.flat > 2 && this.flat < 12 && w.grounded) { this.enter('boil', 1); this.sound('whistle'); }
    } else if (this.st === 'boil') { this.brake(dt); w.face(this.toH, damp(8, dt)); if (this.dist < 30 && Math.random() < dt * 30) this.G.fx.trail(this.mouth(b), '#fff0e0', .5); if (this.done) this.blow(); }
    else if (this.st === 'blow') { this.brake(dt); if (this.done) { this.enter('hunt'); this.cd = rand(1.8, 2.8); } }
    else this.enter('hunt');
  }
  mouth(out) { return out.copy(this.pos).addScaledVector(this.up, .82 * this.k).addScaledVector(this.body.fwd, .95 * this.k); }
  blow() { const p = this.G.p, secs = clamp(this.flat / 7.5, .85, 1.4); a.copy(p.pos).addScaledVector(p.vel, .3).addScaledVector(p.up, .3); lob(this.G, this, 'steam', this.mouth(b), a, secs); this.enter('blow', .5); this.sqv = 7; this.popV = 9; const kick = this.dropBehind() ? 0 : -2.5; this.body.leave(); this.body.vel.copy(this.body.fwd).multiplyScalar(kick).addScaledVector(this.up, 2.5); this.sound('spit'); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, walk = Math.sin(this.gait * 5), going = this.body.vel.length() > .6 && this.body.grounded, boil = st === 'boil' ? Math.min(1, this.t) : 0; this.heat = glide(this.heat, st === 'boil' ? 1 : this.cold > 0 ? -.2 : .15, st === 'boil' ? 3 : 5, dt);
    this.popV += (-this.pop * 190 - this.popV * 9) * dt; this.pop = Math.max(-.02, this.pop + this.popV * dt); if (st === 'boil' && Math.random() < dt * 24) this.popV = 1.5 + boil * 2.5; else if (this.fid === 'simmer' && Math.random() < dt * 9) this.popV = 1.2; if (this.fid === 'peek') this.pop = Math.max(this.pop, .12);
    m.lid.position.y = .86 + this.pop; m.lid.rotation.z = Math.sin(t * 31) * this.pop * .9; m.cheekL.scale.setScalar(Math.max(.02, this.heat * 1.35 + Math.sin(t * 30) * .12 * boil)); m.cheekR.scale.copy(m.cheekL.scale);
    if (boil) { w.sy = .84 + Math.sin(t * 60) * .05 * boil; w.lean = -.28 * boil; w.roll = Math.sin(t * 47) * .07 * boil; } if (st === 'blow') w.lean = .3; if (going) { w.roll = walk * .13; m.footL.position.y = .07 + Math.max(0, walk) * .14; m.footR.position.y = .07 + Math.max(0, -walk) * .14; } else m.footL.position.y = m.footR.position.y = .07; if (st === 'over') m.footL.position.y = .07 - Math.sin(t * 20) * .1; m.spout.rotation.x = glide(m.spout.rotation.x, boil ? -.35 : st === 'blow' ? .3 : this.cold > 0 ? .7 : Math.sin(t * 2) * .05, 14, dt);
    if (this.cold > 0 && this.st === 'hunt') w.sy = 1 + Math.sin(t * 24) * .03;
  }
  mood() { return this.cold > 0 && this.st === 'hunt' ? 'scared' : this.st === 'boil' ? 'cross' : super.mood(); }
  // The lid comes off, or the tea falls out: no boiling for a while.
  onFork() { if (!this.m.lid.parent || this.lidless) return; this.lidless = true; bits(this.G).part(this.m.lid, this.up, 6, this.kick); this.cold = 7; }
  onFlip() { this.cold = Math.max(this.cold, 6); this.G.fx.burst(this.heart(b), { color: ['#b5703a', '#e8a860'], n: 24, speed: 5 }); this.sound('splash'); }
}
