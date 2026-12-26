// The gumshoe: a detective with something sticky on its sole. It tails you along the ceiling, quite sure you
// have not noticed, and comes down hard when you pass underneath. Needs a ceiling; without one it hops and stomps.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, bent, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';
import { Target } from './marks.js';
import { overhead, Pin, Thread } from './ceiling.js';

const a = new Vector3(), b = new Vector3(), HIDE = ['#7a3f24', '#d08a4c'], SOLE = ['#3a2438', '#5a3a50'], GUM = '#ff86b8', FELT = ['#3f4a6a', '#6f7ea8'];
const make = blueprint(k => {
  k.mat = 'toy'; k.joint('gum', 0, 0, 0, { mat: 'jelly' }).ball(GUM, 0, .02, .1, .8, .16, 1.1).ball(GUM, .22, .02, -.3, .4, .2, .4).ball(GUM, -.2, .03, .45, .36, .16, .36);
  const shoe = k.joint('shoe', 0, 0, 0); shoe.box(SOLE, 0, .12, .16, .66, .14, 1.02).box(SOLE, 0, .15, -.34, .56, .24, .36).ball(HIDE, 0, .32, .36, .7, .52, .74).ball(HIDE, 0, .36, -.18, .62, .6, .72).cyl(HIDE, 0, .62, -.24, .5, .5, .5).ring('#f2c28a', .24, .045, 0, .86, -.24, { rot: [Math.PI / 2, 0, 0] }).ball('#f2c28a', 0, .5, .62, .26, .12, .12);
  for (let i = 0; i < 3; i++) shoe.wire('#fff3d6', [[-.17, .55 + i * .08, .16 - i * .06], [0, .62 + i * .08, .22 - i * .07], [.17, .55 + i * .08, .16 - i * .06]], .03, { seg: 8 }); for (const s of [-1, 1]) shoe.wire('#fff3d6', [[0, .72, .12], [s * .16, .82, .2], [s * .26, .7, .24], [s * .06, .7, .14]], .026, { seg: 12 });
  face(shoe, { y: .47, z: .62, gap: .17, s: .23, brow: '#3a2438' }); const hat = k.joint('hat', 0, .92, -.2, { mat: 'cloth' }); hat.cyl(FELT, 0, .02, .03, 1, .06, .95).lathe(FELT, [[.0001, 0], [.33, 0], [.31, .22], [.24, .32], [.08, .27], [.0001, .27]]).cyl('#c8536b', 0, .09, 0, .67, .09, .67);
  const glass = k.joint('lens', .46, .42, .5, { mat: 'brass' }); glass.ring('#ffd77a', .17, .035, 0, .2, 0).cyl('#7a3f24', 0, -.08, 0, .06, .26, .06, { mat: 'wood' }).cyl('#cfeaff', 0, .2, 0, .3, .02, .3, { mat: 'glass', rot: [Math.PI / 2, 0, 0] });
});

export class Gumshoe extends Creature {
  static kind = 'gumshoe';
  constructor(G, o) {
    super(G, o, { make, scale: 1.25, r: .52, h: 1.15, size: .4, hp: 2, coins: 8, pace: 1.6, see: 15, reach: 20, leash: 16, hurts: ['stomp'], fidgets: ['clue', 'tiptoe', 'look'], loose: ['hat', 'lens', 'gum', 'eyeL', 'eyeR'], crumbs: [{ shape: 'shard', mat: 'toy', colors: ['#d08a4c', '#7a3f24', '#5a3a50'], n: 9, size: .36 }, { shape: 'ball', mat: 'jelly', colors: [GUM], n: 7, size: .24 }], spark: '#ffc2dc', end: 'squelch' });
    this.mark = new Target(G); this.string = new Thread(G, GUM, .1); const w = this.body, c = overhead(G.space, this.pos, this.up, 20, 1.6); this.stuck = !!c; if (!c) return;
    w.space = bent(G.space, (p, down) => down.negate()); this.pos.copy(c.point).addScaledVector(this.up, -.1); w.field = null; w.grounded = false; w.ground = null; w.up.negate(); w.settle(); w.snapDown(3); w.square(); this.settleHome(w.ground?.body || c.body);
  }
  think(dt) {
    const w = this.body; if (this.calm(dt)) return;
    if (this.st === 'hunt') { w.floating = false; if (this.flat > .55) this.travel(this.toH, this.flat > 3 ? 3.6 : 2.4, dt); else this.brake(dt); if (this.cd < 0 && w.grounded && this.flat < (this.stuck ? 1.1 : 4)) { const far = this.stuck ? this.G.space.sweep(this.heart(a), b.copy(this.up), 24, .1) : null; if (this.stuck && !far) return; this.spotP = far ? far.point.clone() : this.G.p.pos.clone(); this.spotN = far ? this.up.clone().negate() : this.up.clone(); this.enter('aim', .9); this.sound('stretch'); } }
    else if (this.st === 'aim') { this.brake(dt, 20); this.mark.put(this.spotP, this.spotN, 1.15, Math.min(1, this.t / .85)); if (this.done) { this.enter('stomp', 1.6); this.sound('whee'); this.pin = new Pin(this.pos, w.ground?.body.dynamic ? w.ground.body : null); w.leave(dt); if (this.stuck) { w.floating = true; w.vel.copy(this.up).multiplyScalar(6); } else { const far = this.toward(this.spotP, a); w.face(a, 1); this.jump(far * 1.35, 11); } } }
    else if (this.st === 'stomp') { if (this.stuck) w.vel.addScaledVector(this.up, 60 * dt); if (this.t > .1 && (this.stuck ? w.ceil || w.wall : w.grounded) || this.done) { this.mark.hide(); w.vel.set(0, 0, 0); this.enter('squelch', 1.4); this.sqv = -16; this.sound('squelch'); this.G.cam.shake(Math.max(0, .35 - this.flat * .04)); this.G.fx.puff(this.spotP, this.spotN, '#ffc2dc'); } }
    else if (this.st === 'squelch') { if (this.stuck) { w.floating = true; w.vel.set(0, 0, 0); } else this.brake(dt); if (this.done) { this.enter('reel', 3); this.sound('boing'); } }
    else if (this.st === 'reel') { if (this.stuck) { w.floating = false; w.vel.addScaledVector(this.up, -10 * dt); } if (w.grounded || this.done) { this.enter('hunt'); this.cd = rand(1, 1.8); } }
  }
  landed(fall) { super.landed(fall); if (this.stuck) this.sound('squelch'); }
  hit(i) { const ok = super.hit(i); if (ok && this.st !== 'aim') this.mark.hide(); return ok; }
  // For a creature on the ceiling the floor is overhead, so being squashed or flipped still leaves it on its feet up there.
  quiet() { this.mark.hide(); }
  remove() { this.mark.remove(); this.string.remove(); super.remove(); }
  show(dt) { super.show(dt); const out = this.stuck && this.pin && ['stomp', 'squelch', 'reel'].includes(this.st); if (!out) return this.string.hide(); this.pin.at(b); this.heart(a); const l = a.distanceTo(b); this.string.span(b, a, .2 / (1 + l * .45) + .035); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, g = this.gait * 3.2, f = this.fidT, going = this.body.grounded && this.body.vel.length() > .5; let hat = Math.sin(t * 2) * .04, gum = 1; if (going) { w.lean = Math.sin(g) * .24; w.lift = Math.max(0, Math.sin(g)) * .08; w.roll = Math.cos(g) * .06; gum = 1 + Math.max(0, Math.sin(g)) * .8; }
    if (st === 'aim') { const k = Math.min(1, this.t * 2.2); w.lean = -.5 * k; w.lift = .22 * k; w.roll = Math.sin(t * 44) * .06; gum = 2.6; hat = .3; } if (st === 'stomp' || st === 'squelch') { w.lean = this.stuck ? Math.PI : 0; if (st === 'stomp') w.sy = 1.2; else w.sy = .88 + Math.sin(this.t * 11) * .06; } if (st === 'reel') { w.lean = Math.sin(t * 12) * .3; w.sy = 1.12; } if (st === 'notice') w.sy = 1.14;
    m.lens.position.set(.46, .42, .5); if (this.fid === 'clue') { m.lens.position.set(glide(m.lens.position.x, .17, 60, dt), .32, .86); w.lean = .16; w.twist = Math.sin(f * 2) * .5; } else if (this.fid === 'look') w.twist = Math.sin(f * 2.4) * .9; else if (this.fid === 'tiptoe') w.sy = 1 + Math.abs(Math.sin(f * 6)) * .1; m.hat.rotation.x = glide(m.hat.rotation.x, hat, 12, dt); m.hat.position.y = .92 + (st === 'stomp' ? .1 : 0); m.gum.scale.set(1, gum, 1);
  }
  mood() { return this.st === 'squelch' ? 'dizzy' : this.st === 'aim' || this.st === 'stomp' ? 'cross' : super.mood(); }
}
