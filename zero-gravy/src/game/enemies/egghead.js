// The egghead: a soft-boiled officer with a toast soldier for a lance. Marches well, cracks under pressure.
import { Vector3 } from '../../../vendor/three.module.min.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';
import { bits } from './bits.js';

const a = new Vector3(), SHELL = ['#e8c9a4', '#fff3df'], BRASS = ['#c98a2e', '#ffd77a'], RED = ['#a82f48', '#e85a68'];
const egg = (w, h, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const u = -Math.cos(Math.PI * i / n); p.push([Math.max(.0001, Math.sqrt(1 - u * u) * (1 - u * .16) * w), (u + 1) / 2 * h]); } return p; };
const make = blueprint(k => {
  const body = k.joint('body', 0, .3, 0, { mat: 'glaze' }), soft = body.joint('soft', 0, .02, 0); soft.lathe(['#ffe9c9', '#ffffff'], egg(.36, .78)).ball(['#ff9d1e', '#ffc83d'], 0, .74, 0, .44, .34, .44).ball('#fff3c4', .08, .86, .1, .1, .06, .08); for (const s of [-1, 1]) soft.ball('#ff8f7a', s * .24, .4, .27, .12, .08, .06);
  const shell = body.joint('shell', 0, 0, 0); shell.lathe(SHELL, egg(.45, 1.02)); for (const [x, y, z] of [[.3, .72, .24], [-.33, .3, .24], [.1, .2, .39], [-.26, .8, -.2], [.36, .4, -.18]]) shell.ball('#d9a878', x, y, z, .07, .07, .05);
  const crack = body.joint('crack', 0, 0, 0, { mat: 'toy' }); let last = null; for (let i = 0; i <= 18; i++) { const t = i / 18 * 6.283, y = .7 + (i % 2 ? .06 : -.05), r = .4 + (.7 - y) * .3, q = [Math.sin(t) * r, y, Math.cos(t) * r]; if (last) crack.wire('#6a3f3a', [last, q], .016, { seg: 1 }); last = q; } crack.wire('#6a3f3a', [[.16, .66, .41], [.24, .5, .4], [.17, .4, .43], [.24, .28, .39]], .014).wire('#6a3f3a', [[-.2, .66, .39], [-.3, .54, .35], [-.26, .42, .39]], .014);
  const hat = body.joint('hat', 0, .86, 0, { mat: 'brass' }); hat.lathe(BRASS, [[.0001, .4], [.1, .4], [.1, .34], [.07, .3], [.08, .24], [.25, .17], [.34, .02], [.36, -.06], [.31, -.06], [.3, 0], [.0001, .12]].reverse()); hat.ball(RED, 0, .52, 0, .2, .3, .2, { mat: 'cloth' }).ball(RED, 0, .66, -.07, .16, .22, .18, { mat: 'cloth' });
  face(body, { y: .56, z: .37, gap: .15, s: .19, brow: '#7a4526' }); const tash = body.joint('tash', 0, .42, .43, { mat: 'cloth' }); for (const s of [-1, 1]) tash.ball(['#7a4526', '#a8693a'], s * .11, 0, 0, .24, .1, .09, { rot: [0, 0, s * .25] }).ball('#a8693a', s * .22, .05, -.02, .1, .09, .07);
  for (const s of [-1, 1]) { const n = s < 0 ? 'R' : 'L', arm = body.joint('arm' + n, s * .42, .46, .05, { mat: 'cloth' }); arm.ball(BRASS[1], 0, .05, 0, .24, .13, .22, { mat: 'brass' }).ball(RED, s * .03, -.1, 0, .15, .3, .16).ball('#fff6e4', s * .03, -.27, .03, .16, .15, .16); if (s < 0) { const lance = arm.joint('lance', 0, -.26, .08, { mat: 'crumb' }); lance.box(['#c98a4e', '#e8b26a'], 0, .28, 0, .17, 1.2, .15).box('#8a5230', 0, .28, -.07, .18, 1.22, .05).ball(['#ffb52e', '#ffcf5a'], 0, .9, 0, .23, .2, .2, { mat: 'glaze' }); }
    const leg = k.joint('leg' + n, s * .17, .36, 0, { mat: 'cloth' }); leg.cyl('#f6f1ea', 0, -.1, 0, .13, .22, .13).ball(['#241a38', '#4a3a68'], 0, -.27, .05, .22, .2, .32, { mat: 'glaze' }); }
});

export class Egghead extends Creature {
  static kind = 'egghead';
  constructor(G, o) { super(G, o, { make, scale: 1.2, r: .45, h: 1.35, size: .34, hp: 3, coins: 7, pace: 2, see: 12, halt: 1.6, hurts: ['charge'], fidgets: ['salute', 'stamp', 'inspect'], loose: ['hat', 'lance', 'tash', 'eyeL', 'eyeR', 'legL', 'legR'], crumbs: [{ shape: 'shard', mat: 'glaze', colors: ['#fff3df', '#e8c9a4'], n: 12, size: .34 }, { shape: 'ball', mat: 'jelly', colors: ['#ffb52e'], n: 6, size: .24 }], spark: '#ffe9a8', end: 'crack' }); this.m.crack.visible = false; this.phase = 0; }
  get naked() { return !this.m.shell.visible; }
  think(dt) {
    if (this.naked && !['idle', 'sulk', 'home', 'asleep'].includes(this.st) && this.st !== 'panic') { this.enter('panic', 7); this.sound('scream'); }
    if (this.st === 'panic') return this.panic(dt); if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') { if (this.cd < 0 && this.flat < 6.5 && this.flat > 1 && w.grounded) { this.enter('brace', .8); this.sound('windup'); } else if (this.flat > 3) this.travel(this.toH, 2.7, dt); else { this.brake(dt); w.face(this.toH, damp(8, dt)); } }
    else if (this.st === 'brace') { this.brake(dt); w.face(this.toH, damp(6, dt)); if (this.done) { this.enter('charge', .95); this.sound('charge'); } }
    else if (this.st === 'charge') { this.gait += dt * 9; w.face(this.toH, damp(.6, dt)); if (this.lookDown(dt, 1.6)) this.enter('huff', 1.4); else { this.drive(w.fwd, 8, 10, dt); if (w.wall && w.wallN.dot(w.fwd) < -.5) { this.kick.copy(w.wallN); this.G.cam.shake(Math.max(0, .3 - this.dist * .02)); this.wound(1, { force: 6 }); this.blink(); } else if (this.done) this.enter('huff', 1.1); } } // walls are harder than eggs
    else if (this.st === 'huff') { this.brake(dt, 5); if (this.done) { this.enter('hunt'); this.cd = rand(.7, 1.5); } }
  }
  // Out of its shell it only wants to be somewhere else.
  panic(dt) { this.phase += dt; a.copy(this.toH).negate(); const s = Math.sin(this.phase * 3.1) * .9; a.applyAxisAngle(this.up, s); if (this.atEdge || this.body.wall) a.applyAxisAngle(this.up, 2.2); this.travel(a, this.dist < 9 ? 5 : 2.5, dt); if (this.done) this.enter(this.dist > 14 ? 'home' : 'panic', 7); }
  wound(n, i) { super.wound(n, i); if (!this.dead) this.fray(); }
  fray() { const m = this.m; if (this.hp <= 2 && !m.crack.visible && !this.naked && !this.o.small) { m.crack.visible = true; this.sound('crack'); bits(this.G).crumbs(this.heart(a), this.up, { shape: 'shard', mat: 'glaze', colors: ['#fff3df'], n: 5, size: .2, speed: 4 }); } if (this.hp <= 1 && !this.naked && !this.o.small) this.undress(); }
  undress() { const m = this.m; m.shell.visible = m.crack.visible = false; this.drop('hat'); this.drop('lance'); this.sound('crack'); bits(this.G).crumbs(this.heart(a), this.up, { shape: 'shard', mat: 'glaze', colors: ['#fff3df', '#e8c9a4'], n: 14, size: .36, speed: 5, spread: .7 }); }
  drop(n) { const o = this.m[n]; if (o.parent && o.visible) { bits(this.G).part(o, this.up, 6, this.kick); this.m[n] = { visible: false, rotation: o.rotation.clone(), position: o.position }; } }
  onFlip() { this.hp = Math.min(this.hp, 1); if (!this.naked) this.undress(); }
  onFork() { this.drop('hat'); this.drop('lance'); }
  rolled(i) { if (!this.naked) this.undress(); return super.rolled(i); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, g = this.gait * (st === 'charge' ? 3 : 4.2), going = this.body.grounded && this.body.vel.length() > .6, f = this.fidT, k = damp(16, dt); let l = 0, r = 0, al = .1, ar = .15, lance = 0, bob = 0;
    if (going) { const s = Math.sin(g), run = st === 'charge' || st === 'panic'; l = -s * (run ? 1 : .9); r = s * (run ? 1 : .9); al = s * .8; ar = -s * .35; bob = Math.abs(Math.cos(g)) * .08; w.roll = Math.cos(g) * .07; if (st === 'panic') { al = -2.8 + Math.sin(t * 25) * .5; ar = -2.8 - Math.sin(t * 25) * .5; w.lean = .15; } }
    if (st === 'brace') { w.lean = -.3; w.sy = .9; r = Math.sin(this.t * 18) * .7 - .3; ar = -1.4; lance = 0; al = .7; } if (st === 'charge') { w.lean = .4; ar = -1.5; al = .9; } if (st === 'huff') { w.sy = .92 + Math.sin(this.t * 14) * .06; w.lean = .25; al = ar = .3; } if (st === 'notice') { al = -2.2; w.sy = 1.12; } if (st === 'over' || st === 'yank') { l = Math.sin(t * 18) * .9; r = -l; al = -1.5 + Math.sin(t * 20); ar = -1.5 - Math.sin(t * 20); }
    if (this.fid === 'salute') { al = f < 1.2 ? -2.35 : .1; w.sy = f < 1.2 ? 1.06 : 1; } else if (this.fid === 'stamp') { l = Math.max(0, Math.sin(f * 9)) * -1.1; w.sy = 1 - Math.max(0, -Math.sin(f * 9)) * .06; } else if (this.fid === 'inspect') w.twist = Math.sin(f * 2.2) * .8;
    m.legL.rotation.x += (l - m.legL.rotation.x) * k; m.legR.rotation.x += (r - m.legR.rotation.x) * k; m.armL.rotation.x += (al - m.armL.rotation.x) * k; m.armR.rotation.x += (ar - m.armR.rotation.x) * k; m.lance.rotation.x += ((st === 'brace' || st === 'charge' ? 2.85 : -ar) - m.lance.rotation.x) * k; m.armL.rotation.z = this.fid === 'salute' && f < 1.2 ? -.5 : .12; m.body.position.y = .3 + bob; m.tash.rotation.z = Math.sin(t * (st === 'brace' ? 40 : 3)) * .06; m.hat.rotation.z = Math.sin(g) * (going ? .07 : 0);
  }
  mood() { return this.st === 'panic' ? 'scared' : super.mood(); }
}
