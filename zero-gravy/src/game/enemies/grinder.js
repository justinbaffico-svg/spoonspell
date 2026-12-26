// The grinder: a pepper mill with a cold. Up close it winds itself up and spins; further off, it sneezes.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide, clamp } from './base.js';
import { blueprint, face } from './sculpt.js';
import { lob } from './shots.js';

const a = new Vector3(), b = new Vector3(), side = new Vector3(), WOOD = ['#5a2a2a', '#a8552f'], DARK = ['#3d1c26', '#74382a'], BRASS = ['#c98a2e', '#ffd77a'];
const make = blueprint(k => {
  const body = k.joint('body', 0, 0, 0, { mat: 'wood' }); body.lathe(WOOD, [[.0001, 0], [.4, 0], [.47, .06], [.46, .16], [.36, .24], [.41, .34], [.37, .5], [.25, .72], [.21, .82], [.3, .9], [.33, .97], [.0001, 1]], 0, 0, 0, { seg: 28 }).ring(BRASS[1], .4, .035, 0, .25, 0, { rot: [Math.PI / 2, 0, 0], mat: 'brass' }).ring(BRASS[1], .23, .03, 0, .8, 0, { rot: [Math.PI / 2, 0, 0], mat: 'brass' });
  for (const s of [-1, 1]) body.box(s < 0 ? '#ffd77a' : '#ffcf5a', s * .14, .42, .34, .1, .16, .06, { mat: 'brass', rot: [-.15, s * .3, 0] });
  const head = k.joint('head', 0, 1, 0, { mat: 'wood' }); head.lathe(DARK, [[.0001, 0], [.33, 0], [.4, .1], [.42, .26], [.35, .45], [.18, .56], [.0001, .58]], 0, 0, 0, { seg: 28 }).ball(['#ff7a6a', '#ff9d86'], 0, .16, .45, .22, .2, .22, { mat: 'glaze' });
  const crank = head.joint('crank', 0, .56, 0, { mat: 'brass' }); crank.ball(BRASS, 0, .06, 0, .2, .18, .2).wire(BRASS[1], [[0, .1, 0], [.2, .17, 0], [.4, .15, 0], [.44, .22, 0]], .035).ball('#c8536b', .44, .34, 0, .17, .24, .17, { mat: 'glaze' });
  face(head, { y: .33, z: .35, gap: .17, s: .22, brow: '#2b1420' }); head.joint('mouth', 0, .02, .42, { mat: 'glaze' }).ball('#2b1420', 0, 0, 0, .2, .2, .08);
});

export class Grinder extends Creature {
  static kind = 'grinder';
  constructor(G, o) { super(G, o, { make, scale: 1.15, r: .48, h: 1.6, size: .42, hp: 3, coins: 7, pace: 1.5, see: 13, heavy: .7, hurts: ['spin'], fidgets: ['itch', 'crank', 'look'], loose: ['head', 'crank', 'eyeL', 'eyeR'], crumbs: [{ shape: 'shard', mat: 'wood', colors: ['#a8552f', '#74382a'], n: 11, size: .4 }, { shape: 'ball', colors: ['#33272e', '#77604f'], n: 12, size: .14 }], spark: '#ffcf9a', end: 'smash' }); this.whirl = 0; this.speed = 0; this.puffT = 0; }
  think(dt) {
    if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') { if (this.flat > 6.5) this.travel(this.toH, 2.2, dt); else { this.brake(dt); w.face(this.toH, damp(6, dt)); } if (this.cd < 0 && this.flat < 10 && w.grounded) { if (this.flat < 3.6) { this.enter('wind', .85); this.sound('ratchet'); } else { this.enter('inhale', 1.1); this.sound('ahh'); } } }
    else if (this.st === 'wind') { this.brake(dt); if (this.done) { this.enter('spin', 1.7); this.sound('spin'); } }
    else if (this.st === 'spin') { w.face(this.toH, damp(2.2, dt)); this.lookDown(dt, 1.3) ? this.brake(dt) : this.drive(w.fwd, 5.4, 5, dt); if (this.dist < 30 && Math.random() < dt * 30) this.G.fx.trail(this.pos, '#a8856a', .5); if (this.done) this.enter('giddy', 1.8); }
    else if (this.st === 'inhale') { this.brake(dt); w.face(this.toH, damp(6, dt)); if (this.done) this.choo(); }
    else if (this.st === 'sniff' || this.st === 'giddy') { this.brake(dt, 4); if (this.done) { this.enter('hunt'); this.cd = rand(.8, 1.7); } }
  }
  // Three peppercorns in a fan: stand still between two of them, or walk out of the way.
  choo() { const p = this.G.p, w = this.body; this.heart(b).addScaledVector(this.up, .45 * this.k).addScaledVector(w.fwd, .6); side.crossVectors(this.up, this.toH); const secs = clamp(this.flat / 8, .7, 1.2); for (const s of [-1, 0, 1]) { a.copy(p.pos).addScaledVector(side, s * 2.3).addScaledVector(p.up, .2); lob(this.G, this, 'pepper', b, a, secs + Math.abs(s) * .1); } this.G.fx.burst(b, { color: ['#d9b48a', '#8a6f5a'], n: 24, speed: 6 }); this.enter('sniff', 1.2); this.sqv = -9; const kick = this.dropBehind(3.6) ? -.5 : -6; w.leave(); w.vel.copy(w.fwd).multiplyScalar(kick).addScaledVector(this.up, 4); this.sound('sneeze'); }
  throwBack(force, hard) { if (this.st === 'inhale') this.sound('hiccup'); super.throwBack(force, hard); }
  onFlip() { this.G.fx.burst(this.heart(b), { color: ['#33272e', '#8a6f5a'], n: 26, speed: 4 }); }
  // Walks the way you walk a heavy wardrobe: one side, then the other.
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, f = this.fidT, going = this.body.grounded && this.body.vel.length() > .5; let head = 0, gape = .25, tilt = 0; if (going && st !== 'spin') { const s = Math.sin(this.gait * 4.5); w.roll = s * .16; w.twist = Math.cos(this.gait * 4.5) * .45; }
    this.speed = glide(this.speed, st === 'spin' ? 19 : 0, st === 'spin' ? 5 : 3, dt); this.whirl += this.speed * dt; if (st === 'wind') { m.head.rotation.y -= dt * (3 + this.t * 16); w.sy = 1 - .16 * Math.min(1, this.t * 1.4); w.roll = Math.sin(t * 50) * .05; } else if (st === 'spin') m.head.rotation.y = glide(m.head.rotation.y, 0, 9, dt); else { m.head.rotation.y %= 6.283; m.head.rotation.y = glide(m.head.rotation.y, head, 9, dt); }
    if (this.speed > 1) { m.body.rotation.y = this.whirl; m.head.rotation.y = this.whirl * .8; w.roll = Math.sin(t * 9) * .14; w.lean = Math.cos(t * 9) * .14; } else if (st !== 'wind') { m.body.rotation.y = glide(m.body.rotation.y % 6.283, 0, 6, dt); }
    if (st === 'inhale') { const k = Math.min(1, this.t), gasp = Math.sin(Math.min(1, this.t * 2.2) * 1.57); tilt = -.55 * gasp - Math.max(0, Math.sin(this.t * 11)) * .14; gape = .4 + k * 1.1; w.lean = -.2 * k; w.sy = 1 + .14 * k; } if (st === 'sniff') { tilt = Math.max(0, .7 - this.t * 1.6) + Math.sin(t * 20) * .04; gape = this.t < .3 ? 1.4 : .2; } if (st === 'giddy') { w.roll = Math.sin(this.t * 6) * .25; gape = .7; }
    if (this.fid === 'itch') { tilt = Math.sin(f * 17) * .07; w.roll = Math.sin(f * 17) * .05; } if (this.fid === 'look') m.head.rotation.y = Math.sin(f * 2) * 1.1; m.crank.rotation.y += dt * (st === 'wind' ? 26 : st === 'spin' ? -30 : this.fid === 'crank' ? 6 : 0); m.head.rotation.x = glide(m.head.rotation.x, tilt, 18, dt); const g = glide(m.mouth.scale.y, gape, 16, dt); m.mouth.scale.set(.6 + g * .4, g, 1); const hs = glide(m.head.scale.x, st === 'inhale' ? 1 + Math.min(.28, this.t * .28) : 1, 20, dt); m.head.scale.setScalar(hs);
  }
  mood() { return this.st === 'giddy' ? 'dizzy' : this.st === 'inhale' ? 'asleep' : this.st === 'sniff' ? (this.t < .4 ? 'ouch' : 'scared') : this.st === 'wind' ? 'cross' : super.mood(); }
}
