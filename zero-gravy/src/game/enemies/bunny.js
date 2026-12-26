// The dust bunny: what lives under the wardrobe. The big one is several of them in a coat of lint.
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';

const FUR = ['#7f6fa3', '#a99bc9'], PALE = ['#a99bc9', '#d9cfee'];
const puffs = (b, big) => { // tufts all round the outline, so it reads as fluff and not as a ball
  b.ball(FUR, 0, .44, 0, .92, .82, .88); const n = big ? 22 : 15; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.75, r = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.4, x = Math.cos(t) * r, z = Math.sin(t) * r; if (z > .4 && y > -.8) continue; const s = .24 + (i % 3) * .07; b.ball(i % 2 ? FUR : PALE, x * .4, .43 + y * .33, z * .39, s); }
};
const sculpt = big => b => {
  b.mat = 'cloth'; const body = b.joint('body', 0, 0, 0); puffs(body, big); body.ball('#ffd9e2', 0, .37, .43, .15, .11, .1, { mat: 'glaze' }).box('#fffaf0', -.045, .235, .43, .08, .15, .05, { mat: 'glaze' }).box('#fffaf0', .045, .235, .43, .08, .15, .05, { mat: 'glaze' }); for (const s of [-1, 1]) body.ball('#f4a9c0', s * .3, .33, .36, .15, .1, .08);
  if (big) body.cyl('#ffcf5a', .4, .55, .1, .26, .07, .26, { mat: 'glaze', rot: [.2, 0, -1.2] }).box('#e0486a', -.36, .62, -.12, .3, .12, .22, { rot: [.3, .4, .7] }).cyl('#ffb03a', .12, .78, -.28, .06, .5, .06, { rot: [-.7, 0, .3] }).cone('#fff0cf', .06, 1, -.47, .07, .12, .07, { rot: [-.7, 0, .3] });
  face(body, { y: .52, z: .36, gap: .19, s: .25, brow: '#6a5a90' }); body.joint('tail', 0, .34, -.47).ball(PALE, 0, 0, 0, .34).ball('#ffffff', .05, .07, -.06, .2);
  for (const s of [-1, 1]) { const e = body.joint('ear' + (s < 0 ? 'R' : 'L'), s * .19, .78, -.04); e.ball(FUR, 0, .2, 0, .2, .52, .14).ball('#f4a9c0', 0, .2, .05, .1, .36, .07); const t = e.joint('tip' + (s < 0 ? 'R' : 'L'), 0, .4, 0); t.ball(PALE, 0, .13, 0, .18, .36, .13); }
  for (const s of [-1, 1]) b.joint('foot' + (s < 0 ? 'R' : 'L'), s * .22, .07, .12).ball(PALE, 0, 0, 0, .24, .15, .42);
};
const CRUMBS = [{ shape: 'ball', mat: 'cloth', colors: ['#8d7fa8', '#b9adcf', '#d9cfee'], n: 9, size: .3 }], LOOSE = ['earL', 'earR', 'tail'];

export class DustBunny extends Creature {
  static kind = 'bunny';
  constructor(G, o, d) { super(G, o, d || { make: small, r: .48, h: 1, size: .38, hp: 1, coins: 3, pace: 3, see: 11, hurts: ['pounce'], fidgets: ['scratch', 'sniff', 'sneeze', 'happy'], loose: LOOSE, crumbs: CRUMBS, spark: '#d9cfee' }); this.flop = this.flopV = 0; this.hopT = 0; }
  // Gets everywhere by hopping.
  travel(dir, speed, dt) { this.body.face(dir, damp(7, dt)); if (!this.body.grounded) return; this.brake(dt); if ((this.hopT -= dt) > 0) return; if (this.lookDown(9, 1.7) && this.body.fwd.dot(dir) > .7) { this.hopT = .4; return; } this.jump(speed * 1.1, 5.4); this.hopT = rand(.12, .3); this.sound('hop_small'); }
  think(dt) {
    if (this.calm(dt)) return; const b = this.body, big = this.big;
    if (this.st === 'hunt') { if (this.flat < (big ? 5 : 4) && this.cd < 0 && b.grounded) { this.enter('crouch', big ? .7 : .5); this.sound('windup'); } else if (this.flat > 1.6) this.travel(this.toH, big ? 3.4 : 4, dt); else this.brake(dt); }
    else if (this.st === 'crouch') { this.brake(dt); b.face(this.toH, damp(9, dt)); if (this.done) { this.enter('pounce', 1.2); if (this.lookDown(9, 2.6)) this.jump(1.5, 7); else this.jump(Math.min(big ? 6.5 : 6, 2 + this.flat * 1.5), big ? 8 : 6.6); this.sound('pounce'); } }
    else if (this.st === 'pounce') { if (b.grounded && this.t > .15) { this.enter('puffed', big ? 1.3 : .9); if (big) { this.G.cam.shake(Math.max(0, .3 - this.dist * .02)); this.G.fx.puff(this.pos, this.up); this.sound('thud'); } } }
    else { this.brake(dt); if (this.done) { this.enter('hunt'); this.cd = rand(.3, .9); } } // out of breath: a good moment to zap
  }
  pose(dt) {
    const m = this.m, w = this.want, b = this.body, st = this.st, t = this.time, air = !b.grounded, up = b.climb(); let ear = -.1 + Math.sin(t * 1.7) * .05, splay = .2, feet = 0;
    if (air) { w.sy = 1.12; ear = up > 0 ? -.9 : .5; feet = .5; } if (st === 'crouch') { w.sy = .72; w.lean = .12; w.twist = Math.sin(this.t * 34) * .12; ear = -1.25; } if (st === 'pounce') w.lean = .35; if (st === 'puffed') { w.sy = .86 + Math.sin(this.t * 13) * .08; ear = .9; splay = .8; } if (st === 'asleep') { ear = .7; splay = 1; } if (st === 'notice') { ear = .05; splay = .05; w.sy = 1.18; } if (st === 'over') feet = Math.sin(t * 22) * .8;
    const f = this.fidT; m.footL.rotation.x = 0; if (this.fid === 'scratch') { w.roll = .25; m.footL.rotation.x = Math.sin(f * 40) * .5; splay = .5; } else if (this.fid === 'sniff') { w.lean = Math.sin(f * 16) * .05 + .1; w.twist = Math.sin(f * 2.4) * .6; } else if (this.fid === 'sneeze') { w.lean = f < .8 ? -.35 * f : .3; if (f > .8 && f - dt <= .8) { this.sqv = -9; this.G.fx.burst(this.heart(), { color: '#d9cfee', n: 12, speed: 2.5 }); this.sound('sneeze_small'); } }
    this.flopV += ((ear - this.flop) * 120 - this.flopV * 9) * dt; this.flop += this.flopV * dt; m.earL.rotation.set(this.flop, 0, -splay); m.earR.rotation.set(this.flop * .9, 0, splay); m.tipL.rotation.x = m.tipR.rotation.x = this.flop * .8 + this.flopV * .03; m.tail.rotation.y = Math.sin(t * (st === 'idle' ? 4 : 20)) * .35;
    m.footL.position.z = glide(m.footL.position.z, .12 - feet * .4, 14, dt); m.footR.position.z = glide(m.footR.position.z, .12 - (st === 'over' ? -feet : feet) * .4, 14, dt);
  }
  // Turned over by the spatula, a bunny lands as a pancake.
  onFlip() { this.enter('flat', 2.4); this.sound('squash'); }
  mood() { return this.st === 'puffed' ? 'dizzy' : this.st === 'crouch' || this.st === 'pounce' ? 'cross' : super.mood(); }
}

// Falls apart into two ordinary bunnies. onDead waits for all of them.
export class BigBunny extends DustBunny {
  static kind = 'bigbunny';
  constructor(G, o) { super(G, o, { make: large, scale: 2.1, r: .47, h: 1, size: .42, hp: 4, coins: 6, pace: 3, see: 13, heavy: .55, hurts: ['pounce'], fidgets: ['scratch', 'sneeze', 'sniff'], loose: [...LOOSE], crumbs: [{ ...CRUMBS[0], n: 12 }, { shape: 'disc', mat: 'glaze', colors: ['#ffcf5a', '#7fe3d4', '#f7a8c0'], n: 5, size: .16 }], spark: '#d9cfee', end: 'smash' }); this.big = true; }
  farewell() { const s = this.k > 1.5 ? 2 : 1; for (let i = 0; i < s; i++) { const p = this.heart(); p.addScaledVector(this.body.fwd, i ? .7 : -.7); this.pack.left++; const b = this.G.spawn('bunny', p, { pack: this.pack, guard: this.o.guard, small: this.o.small, buttons: 2 }); b.base = this.base; b.lhome.copy(this.lhome); b.body.leave(); b.body.vel.copy(this.body.fwd).multiplyScalar(i ? 4 : -4).addScaledVector(this.up, 7); b.enter('stun', .5); } }
  onFlip() {}
}
const small = blueprint(sculpt(false)), large = blueprint(sculpt(true));
