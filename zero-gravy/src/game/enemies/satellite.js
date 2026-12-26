// The satellite dish. A dinner plate that has found its calling: round and round a small world, beeping, and
// dropping olives on anyone underneath. Whack it hard and it goes right round the planet, bowling everyone over.
// o.high: how high it flies (2.6). o.orbit: radius of its circle on flat ground (5).
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';
import { lob } from './shots.js';

const a = new Vector3(), b = new Vector3(), CHINA = ['#cfdcf5', '#ffffff'], BLUE = '#3f6fc4', WAFFLE = ['#c9853a', '#f2bf6a'];
const make = blueprint(k => {
  const dish = k.joint('dish', 0, .5, 0, { mat: 'glaze' }); dish.lathe(CHINA, [[.0001, -.16], [.3, -.16], [.34, -.1], [.62, .02], [.78, .1], [.8, .15], [.76, .17], [.6, .1], [.4, .02], [.0001, 0]], 0, 0, 0, { seg: 36 }).ring(BLUE, .7, .03, 0, .15, 0, { rot: [Math.PI / 2, 0, 0], seg: 36 });
  const dome = dish.joint('dome', 0, .02, 0, { mat: 'metal' }); dome.dome(['#9aa8c8', '#f4f8ff'], 0, 0, 0, 1, 1.06, 1).ball('#ffd77a', 0, .58, 0, .16, .16, .16, { mat: 'brass' }); face(dome, { y: .2, z: .43, gap: .17, s: .24, brow: '#2d4a8a' });
  const aerial = dome.joint('aerial', -.18, .5, -.1, { mat: 'metal' }); aerial.wire('#dfe7f7', [[0, 0, 0], [-.05, .2, 0], [.03, .3, 0], [-.04, .42, 0]], .02).ball('#ff4a5a', -.04, .48, 0, .14, .14, .14, { mat: 'glow' });
  for (const s of [-1, 1]) { const p = dish.joint('panel' + (s < 0 ? 'R' : 'L'), s * .74, .08, 0, { mat: 'metal' }); p.cyl('#dfe7f7', s * .16, 0, 0, .05, .34, .05, { rot: [0, 0, Math.PI / 2] }); p.box(WAFFLE, s * .66, 0, 0, .74, .08, .56, { mat: 'crumb' }); for (let i = -1; i <= 1; i++) p.box('#a8642a', s * .66 + i * .2, .035, 0, .04, .06, .54, { mat: 'crumb' }).box('#a8642a', s * .66, .035, i * .17, .72, .06, .04, { mat: 'crumb' }); }
  k.joint('beam', 0, .3, 0, { mat: 'glow' }).cyl('#ffb35c', 0, 0, 0, .22, .06, .22);
});

export class Satellite extends Creature {
  static kind = 'satellite';
  constructor(G, o) { super(G, o, { make, scale: 1.1, r: .66, h: 1.1, size: .4, hp: 2, coins: 8, see: 9, reach: 9, ghostly: true, heavy: 1.2, loose: ['dish', 'panelL', 'panelR', 'dome', 'aerial'], crumbs: [{ shape: 'shard', mat: 'glaze', colors: ['#ffffff', '#cfdcf5', '#3f6fc4'], n: 12, size: .34 }, { shape: 'box', mat: 'crumb', colors: ['#f2bf6a'], n: 8, size: .2 }], spark: '#d6e6ff', end: 'smash' }); this.high_ = o.high || 2.6; this.R = o.orbit || Math.max(4, Math.min(o.guard || 5, 9)); this.pos.addScaledVector(this.up, this.high_ * .8); this.body.floating = true; this.body.grounded = false; this.beepT = 0; this.hue = 1; }
  // The way round: straight on for a small world, a circle about home everywhere else.
  course(out) { const w = this.body, k = w.field?.kind; if (this.void) { this.homeward(out); return out; } if (k === 'point' || k === 'surface' || k === 'axis') return out.copy(w.fwd).applyAxisAngle(this.up, .05); this.homeward(b); const d = this.pos.distanceTo(this.homeAt(a)); out.crossVectors(b, this.up); /* not through `a`, because `out` is usually `a` itself */ const err = Math.max(-1, Math.min(1, (Math.sqrt(Math.max(0, d * d - this.high_ ** 2)) - this.R) * .6)); return out.addScaledVector(b, err).normalize(); }
  think(dt) {
    const w = this.body; if (this.st === 'whizz') return this.whizz(dt); if (['hunt', 'home', 'notice', 'sulk'].includes(this.st)) this.enter('idle');
    if (this.st === 'asleep') { this.hover(dt, 1, a.set(0, 0, 0)); if (this.dist < 4 && this.G.p.vel.length() > 3.5) this.enter('idle'); return; }
    if (this.st === 'idle') { this.course(a); w.face(a, damp(4, dt)); this.hover(dt, this.high_ + Math.sin(this.time * 1.7) * .15, a.copy(w.fwd).multiplyScalar(3.8), 4); if ((this.beepT -= dt) < 0) { this.beepT = 1.6; if (this.dist < 14) this.sound('beep'); } if (this.cd < 0 && this.flat < 5.5 && this.wants()) { this.enter('lock', 1); this.beepT = 0; } }
    else if (this.st === 'lock') { w.face(this.toH, damp(7, dt)); this.hover(dt, this.high_ + .3, a.copy(this.toH).multiplyScalar(this.flat > 3 ? 2 : 0)); if ((this.beepT -= dt) < 0) { this.beepT = .28 * Math.max(.2, 1.15 - this.t); this.sound('beep'); } if (this.done) { this.heart(b).addScaledVector(this.up, -.5); a.copy(this.G.p.pos).addScaledVector(this.G.p.vel, .25).addScaledVector(this.G.p.up, .2); lob(this.G, this, 'olive', b, a, .85); this.enter('dropped', .7); this.sqv = 8; this.sound('plop'); } }
    else if (this.st === 'dropped') { this.hover(dt, this.high_ + .6, a.set(0, 0, 0)); if (this.done) { this.enter('idle'); this.cd = rand(2.2, 3.4); } } else this.enter('idle');
  }
  // Struck hard, it drops to head height and tears round the world the way it was hit.
  throwBack(force, hard) { if (!hard) return super.throwBack(force, hard); const w = this.body; w.face(this.kick, 1); w.floating = true; w.vel.copy(this.kick).multiplyScalar(13); this.bowled = new Set([this]); this.enter('whizz', this.doomed ? 2.2 : 2.6); this.sound('whizz'); }
  whizz(dt) { const w = this.body; this.hover(dt, .5, a.copy(w.fwd).multiplyScalar(15), 9); if (this.dist < 45) this.G.fx.trail(this.heart(b), Math.random() < .5 ? '#ffe28a' : '#9fc8ff', .7); this.skittle(); if (this.void && this.t > .3 || w.wall || this.done) { if (this.doomed) return this.shatter(this.kick.copy(w.fwd)); this.enter('dizzy', 1.6); } }
  dizzy(dt) { this.hover(dt, 1, a.set(0, 0, 0)); if (this.done) this.recover(); }
  hit(i) { return this.st === 'whizz' ? false : super.hit(i); }
  recover() { super.recover(); this.enter('idle'); this.cd = 1.5; }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, v = this.body.vel.length(); w.lean = .12 + Math.min(.3, v * .02); w.roll = Math.sin(t * 1.4) * .08; let panels = Math.sin(t * .9) * .25; if (st === 'lock') { w.lean = .5 + Math.min(.3, this.t * .4); panels = 1.2; w.roll = Math.sin(t * 40) * .03 * this.t; } if (st === 'dropped') { w.lean = -.25; w.sy = 1.05; } if (st === 'whizz') { m.dish.rotation.y += dt * 26; panels = 0; w.roll = .35; } else m.dish.rotation.y = glide(m.dish.rotation.y % 6.283, 0, 6, dt); if (st === 'asleep') panels = 1.4;
    m.panelL.rotation.x = glide(m.panelL.rotation.x, panels, 8, dt); m.panelR.rotation.x = -m.panelL.rotation.x; const on = st === 'lock' ? Math.sin(this.t * this.t * 30) > 0 : Math.sin(t * 4) > .4; m.aerial.scale.setScalar(on ? 1.15 : .95); m.aerial.rotation.z = Math.sin(t * 6) * .1; m.beam.scale.setScalar(st === 'lock' ? 1 + Math.sin(t * 30) * .4 : .4);
  }
  mood() { return this.st === 'lock' ? 'cross' : this.st === 'whizz' ? 'dizzy' : this.st === 'dropped' ? 'happy' : super.mood(); }
}
