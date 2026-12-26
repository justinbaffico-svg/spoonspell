// The brolly. Hides behind its own canopy, which small zaps cannot get through, then folds up and pokes.
// Its canopy also makes a fine trampoline.
import { Vector3, SphereGeometry } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';
import { bits } from './bits.js';

const a = new Vector3(), COAT = ['#4a2a78', '#8a5fc0'], REDS = ['#c23350', '#f26a78'], CREAM = ['#f2dcb8', '#fff6e4'], N = 8; let told = false;
const make = blueprint(k => {
  const body = k.joint('body', 0, 0, 0, { mat: 'cloth' }); body.lathe(COAT, [[.0001, .16], [.3, .16], [.37, .24], [.34, .44], [.24, .7], [.2, .78], [.0001, .8]]).ball('#ffcf5a', 0, .56, .25, .09, .09, .05, { mat: 'brass' }).ball('#ffcf5a', 0, .4, .31, .09, .09, .05, { mat: 'brass' });
  const head = body.joint('head', 0, .92, .02); head.ball(['#b98adf', '#d9b8f2'], 0, 0, 0, .56, .5, .52).ball('#f48aa8', 0, -.06, .27, .11, .1, .09, { mat: 'glaze' }); face(head, { y: .07, z: .2, gap: .13, s: .2, brow: '#4a2a78' });
  for (const s of [-1, 1]) { body.joint('hand' + (s < 0 ? 'R' : 'L'), s * .32, .62, .12).ball(CREAM, 0, 0, 0, .17); k.joint('foot' + (s < 0 ? 'R' : 'L'), s * .17, .1, .05, { mat: 'glaze' }).ball(['#c98a2e', '#ffcf5a'], 0, 0, .02, .24, .22, .36); }
  // Shaft, ribs and eight curved panels, opening upward from the hand.
  const br = k.joint('brolly', .2, .7, .16, { mat: 'cloth' }); br.cyl('#7a4526', 0, .3, 0, .05, 1.3, .05, { mat: 'wood' }).wire('#7a4526', [[0, -.35, 0], [0, -.46, .02], [0, -.52, .1], [0, -.46, .18], [0, -.38, .18]], .035, { mat: 'wood' }).cone('#ffd77a', 0, 1.06, 0, .08, .26, .08, { mat: 'brass' });
  const top = br.joint('canopy', 0, .95, 0); for (let i = 0; i < N; i++) { const p = i / N * Math.PI * 2, g = new SphereGeometry(.86, 6, 8, p, Math.PI * 2 / N, 0, 1.22); top.add(g, i % 2 ? CREAM : REDS, 0, -.8, 0, 1, .92, 1); const inner = new SphereGeometry(.84, 6, 8, p, Math.PI * 2 / N, 0, 1.22); flipped(inner); top.add(inner, i % 2 ? '#d9b98f' : '#8a2440', 0, -.8, 0, 1, .92, 1); const x = -Math.cos(p) * Math.sin(1.22) * .86, z = Math.sin(p) * Math.sin(1.22) * .86; top.ball('#ffd77a', x, -.8 + Math.cos(1.22) * .8, z, .09, .09, .09, { mat: 'brass' }); }
});
function flipped(g) { const n = g.attributes.normal.array, ix = g.index.array; for (let i = 0; i < n.length; i++) n[i] *= -1; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } }

export class Brolly extends Creature {
  static kind = 'brolly';
  constructor(G, o) { super(G, o, { make, scale: 1.2, r: .5, h: 1.65, size: .36, hp: 2, coins: 7, pace: 1.7, see: 12, hurts: ['poke'], fidgets: ['twirl', 'peek', 'drip'], loose: ['brolly', 'head', 'footL', 'footR'], crumbs: [{ shape: 'box', mat: 'cloth', colors: ['#f26a78', '#fff6e4', '#8a5fc0'], n: 14, size: .32 }], spark: '#ffd3da', end: 'pop' }); this.has = true; this.inside = 0; this.shut = 0; this.tilt = 0; this.twirl = 0; this.ping = 0; }
  get up_() { return this.has && this.inside <= 0 && this.shut < .4; } // canopy open and in the way
  think(dt) {
    if ((this.inside -= dt) > -dt && this.inside <= 0 && this.has) { this.sqv = 6; this.sound('pop'); } if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') { w.face(this.toH, damp(6, dt)); if (this.flat > 2.6) this.travel(this.toH, this.up_ ? 2.2 : 3, dt); else this.brake(dt); if (this.cd < 0 && this.flat < 3.8 && w.grounded) { this.enter('furl', .8); this.sound('furl'); } }
    else if (this.st === 'furl') { this.brake(dt); w.face(this.toH, damp(7, dt)); if (this.done) { this.enter('poke', .45); this.sound('swish'); } }
    else if (this.st === 'poke') { if (this.lookDown(dt, 1.4)) this.brake(dt); else this.drive(w.fwd, 9, 14, dt); if (this.done) this.enter('puffed', 1.4); }
    else if (this.st === 'puffed') { this.brake(dt, 7); if (this.done) { this.enter('hunt'); this.cd = rand(1.2, 2); this.sound('furl'); } }
  }
  // An open brolly comes down slowly.
  move(dt) { this.body.gScale = this.up_ && this.body.climb() < -1.5 ? .18 : 1; super.move(dt); if (this.body.gScale < 1 && this.body.climb() < -3.5) this.body.setClimb(-3.5); }
  block(i) {
    if (!this.up_ || ['flip', 'roll', 'over', 'whisk'].includes(i.kind) || ['over', 'flat', 'stun', 'dizzy', 'yank'].includes(this.st)) return false; if (['mega', 'boom', 'slam'].includes(i.kind)) { this.lose(); this.G.cam.shake(.15); return false; } if (i.kind !== 'zap' || this.kick.dot(this.body.fwd) > .1) return false;
    this.ping = .4; this.sqv = -4; this.sound('ping'); this.heart(a).addScaledVector(this.body.fwd, .8); this.G.fx.burst(a, { color: ['#f26a78', '#fff6e4', '#cfd8ff'], n: 12, speed: 5 }); this.body.vel.addScaledVector(this.kick, 1.5); if (this.st === 'idle') this.notice(); if (!told) { told = true; this.G.say('Its brolly shrugs off small zaps. Get close, or hold {zap} for a big one.'); } return true;
  }
  // Pops off and flutters away for good.
  lose() { if (!this.has) return; this.has = false; bits(this.G).part(this.m.brolly, this.up, 8, this.kick); this.sound('furl'); }
  onFork() { this.lose(); }
  onWhisk() { if (this.has) this.inside = 6; } // blown inside out
  bopped(p) { if (this.up_ && !p.slam) { if (this.time - (this.bopT ?? -9) < .25) return; this.bopT = this.time; p.bounce(15); this.sqv = -12; this.ping = .5; this.sound('boing'); return; } super.bopped(p); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, f = this.fidT, g = this.gait * 5, going = this.body.grounded && this.body.vel.length() > .5, calm = ['idle', 'home', 'sulk', 'asleep'].includes(st); let tilt = calm ? -.42 : 1.12, shut = 0; this.ping = Math.max(0, this.ping - dt);
    if (going) { w.roll = Math.sin(g) * .07; m.footL.position.y = .1 + Math.max(0, Math.sin(g)) * .13; m.footR.position.y = .1 + Math.max(0, -Math.sin(g)) * .13; } else m.footL.position.y = m.footR.position.y = .1; if (!this.body.grounded && this.up_ && this.body.climb() < 0) tilt = 0;
    if (st === 'furl') { shut = 1; tilt = 1.35; w.lean = -.28; w.roll = Math.sin(t * 46) * .05; } if (st === 'poke') { shut = 1; tilt = 1.4; w.lean = .4; } if (st === 'puffed') { shut = .85; tilt = 2.2; w.sy = .9 + Math.sin(this.t * 13) * .06; w.lean = .15; } if (this.inside > 0) { shut = .3; tilt = .3 + Math.sin(t * 7) * .3; } if (st === 'asleep') tilt = .5; if (this.fid === 'peek') { tilt = 1.1 + Math.sin(f * 3) * .6; }
    this.twirl += dt * (this.fid === 'twirl' ? 9 : this.ping > 0 ? 18 : st === 'hunt' ? 1.2 : 0); this.tilt = glide(this.tilt, tilt, 11, dt); this.shut = glide(this.shut, shut, 13, dt); if (this.has) { m.brolly.rotation.x = this.tilt; m.brolly.position.x = .2 * (1 - Math.min(1, Math.max(0, this.tilt))); m.brolly.position.z = .16 + Math.max(0, Math.min(1, this.tilt)) * .22; m.canopy.rotation.y = this.twirl; const s = 1 - this.shut * .8, out = this.inside > 0; m.canopy.scale.set(s, (1 + this.shut * .35) * (out ? -.75 : 1) + this.ping * .3 * Math.sin(t * 40), s); }
    const hold = this.has ? Math.max(0, Math.min(1.2, this.tilt)) : 0; m.handL.position.set(.3 - hold * .16, .62, .16 + hold * .22); m.handR.position.set(-.3 + hold * .16, .62, .16 + hold * .22); if (!this.has && st === 'hunt') { m.handL.position.y = .8 + Math.sin(t * 20) * .1; m.handR.position.y = .8 - Math.sin(t * 20) * .1; } m.head.rotation.x = st === 'puffed' ? .3 : 0;
  }
  mood() { return !this.has && this.st === 'hunt' ? 'scared' : this.st === 'puffed' ? 'dizzy' : super.mood(); }
}
