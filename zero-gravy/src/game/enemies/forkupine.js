// The forkupine. Forks on top, custard underneath. Nobody has ever hugged it, and it shows.
import { Vector3, Euler } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';

const a = new Vector3(), FUR = ['#5c3a3a', '#a8694a'], STEEL = ['#8f9ab5', '#f2f6ff'];
// One fork, handle at the origin, tines pointing along +Y then turned to `rot`.
const fork = (j, x, y, z, rx, rz, s) => { const e = [rx, 0, rz], turn = new Euler(rx, 0, rz), up = new Vector3(0, 1, 0).applyEuler(turn), side = new Vector3(1, 0, 0).applyEuler(turn), at = (h, w = 0) => [x + (up.x * h + side.x * w) * s, y + (up.y * h + side.y * w) * s, z + (up.z * h + side.z * w) * s]; j.cyl(STEEL, ...at(.2), .06 * s, .44 * s, .05 * s, { rot: e }).box(STEEL, ...at(.44), .25 * s, .1 * s, .06 * s, { rot: e }); for (const w of [-.1, 0, .1]) j.cone(STEEL, ...at(.6, w), .065 * s, .3 * s, .06 * s, { rot: e }); };
const make = blueprint(k => {
  k.mat = 'cloth'; const body = k.joint('body', 0, 0, 0); body.ball(FUR, 0, .46, -.06, 1.06, .84, 1.16).ball(['#ffb3c0', '#ffd9cf'], 0, .33, .02, .84, .62, .98).ball(FUR, 0, .46, .44, .66, .56, .5).cone(['#a8694a', '#ffd9cf'], 0, .4, .78, .4, .52, .34, { rot: [Math.PI / 2 - .08, 0, 0] }).ball('#2b1a2e', 0, .4, 1.02, .16, .15, .14, { mat: 'glaze' }).ball('#ff9aa8', 0, .25, .74, .16, .05, .1);
  for (const s of [-1, 1]) body.ball(FUR, s * .36, .72, .3, .17, .19, .1).ball('#ffb3c0', s * .36, .72, .35, .1, .12, .05);
  const q = k.joint('quills', 0, .5, -.1, { mat: 'metal' }); for (const [rx, n, s] of [[-.1, 3, 1.05], [-.6, 5, 1.1], [-1.1, 5, 1.05], [-1.6, 4, .9]]) for (let i = 0; i < n; i++) { const w = n > 1 ? (i / (n - 1) - .5) * 2 : 0; fork(q, w * .3, .22 + Math.cos(rx) * .1 - Math.abs(w) * .08, Math.sin(rx) * .32 + .12, rx, -w * .85, s); }
  face(k, { y: .62, z: .6, gap: .17, s: .2, brow: '#3b2436' }); for (const [n, x, z] of [['fl', 1, 1], ['fr', -1, 1], ['bl', 1, -1], ['br', -1, -1]]) k.joint(n, x * .3, .09, z * .3 - .02).ball(['#3b2436', '#6a4238'], 0, 0, .03, .23, .2, .3);
});

export class Forkupine extends Creature {
  static kind = 'forkupine';
  constructor(G, o) { super(G, o, { make, scale: 1.15, r: .56, h: .98, size: .45, hp: 2, coins: 6, pace: 1.5, see: 11, hurts: ['roll'], heavy: .8, fidgets: ['shake', 'sniff', 'happy'], loose: ['quills', 'eyeL', 'eyeR', 'fl', 'br'], crumbs: [{ shape: 'ball', mat: 'cloth', colors: ['#a8694a', '#5c3a3a', '#ffb3c0'], n: 9, size: .32 }, { shape: 'box', mat: 'metal', colors: ['#dfe7f7'], n: 7, size: .2 }], spark: '#ffd9cf', end: 'clang' }); this.spin = 0; this.brist = 0; }
  think(dt) {
    if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') { if (this.flat > 5.5) this.travel(this.toH, 2.4, dt); else { this.brake(dt); w.face(this.toH, damp(7, dt)); } if (this.cd < 0 && this.flat < 7 && w.grounded) { this.enter('bristle', .85); this.sound('rattle'); } }
    else if (this.st === 'bristle') { this.brake(dt); w.face(this.toH, damp(5, dt)); if (this.done) { this.enter('roll', 1.35); this.spin = 0; this.sound('dash'); } }
    else if (this.st === 'roll') { w.face(this.toH, damp(.7, dt)); const v = 8.2; if (this.lookDown(dt, 1.5)) this.tired(1.5); else { if (w.grounded) this.drive(w.fwd, v, 9, dt); this.spin += dt * v / .5; if (w.wall && this.t > .1 && w.wallN.dot(w.fwd) < -.5) { this.sound('clang'); this.jump(-3, 4); this.tired(2.2); } else if (this.done) this.tired(1.6); } }
    else if (this.st === 'unroll') { this.brake(dt); if (this.done) { this.enter('hunt'); this.cd = rand(.8, 1.6); } }
  }
  // Sits back with its tummy out until the world stops turning.
  tired(t) { this.enter('unroll', t); this.marks.show('stars'); this.spin = 0; this.lean %= Math.PI * 2; if (this.lean > Math.PI) this.lean -= Math.PI * 2; }
  soft() { return this.st === 'unroll' || this.st === 'over' || this.st === 'stun' || this.st === 'dizzy' || this.st === 'yank' || this.st === 'flat'; }
  // Forks stop anything from above or behind. Zaps go for the nose.
  block(i) {
    if (this.soft() || !['slam', 'whack', 'throw'].includes(i.kind)) return false; if (i.kind !== 'slam' && this.kick.dot(this.body.fwd) < -.25 && this.st !== 'roll') return false; const p = this.G.p; this.sound('clang'); this.brist = 1.4; this.G.fx.burst(this.heart(a), { color: '#eaf1ff', n: 10, speed: 5 });
    if (i.from === p) { if (i.kind === 'slam') p.bounce(8); else { a.copy(this.kick).negate(); p.vel.addScaledVector(a, 7); } } if (this.st !== 'roll') this.jump(0, 2.5); return true;
  }
  bopped(p) { if (this.soft()) return super.bopped(p); this.brist = 1.4; this.sound('clang'); p.hurt(this.pos); }
  onFlip() { this.sound('giggle'); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, walk = this.gait * 6, going = this.body.vel.length() > .5 && st !== 'roll', f = this.fidT; this.brist = glide(this.brist, st === 'bristle' || st === 'roll' ? 1 : st === 'notice' ? .8 : this.soft() ? -.5 : 0, 9, dt); m.quills.scale.set(1 + this.brist * .16, 1 + this.brist * .4, 1 + this.brist * .16); m.quills.rotation.x = -.12 + this.brist * .4 + (st === 'bristle' ? Math.sin(t * 55) * .06 : 0);
    if (st === 'bristle') { w.sy = .84; w.lean = -.1; w.roll = Math.sin(t * 50) * .06; w.twist = Math.sin(t * 43) * .05; } if (st === 'roll') { w.lean = this.spin; w.sy = 1.1; } if (st === 'unroll') { w.lean = -.95; w.lift = .12; w.roll = Math.sin(this.t * 5) * .16; } if (this.fid === 'shake') { w.twist = Math.sin(f * 40) * .3 * Math.max(0, 1 - f); this.brist = Math.max(this.brist, .5 - f); } else if (this.fid === 'sniff') w.lean = .1 + Math.sin(f * 15) * .04;
    const tuck = st === 'roll' ? 0 : 1, wave = st === 'over' || st === 'unroll'; for (const [n, ph] of [['fl', 0], ['fr', 3.14], ['bl', 3.14], ['br', 0]]) { const o = m[n], s = Math.sin(walk + ph); o.scale.setScalar(Math.max(.01, glide(o.scale.x, tuck, 16, dt))); o.position.y = .09 + (going ? Math.max(0, s) * .12 : 0); o.rotation.x = wave ? Math.sin(t * 13 + ph) * .7 : 0; }
  }
  mood() { return this.st === 'over' ? 'happy' : this.st === 'unroll' ? 'dizzy' : this.st === 'bristle' ? 'cross' : super.mood(); } // ticklish
}
