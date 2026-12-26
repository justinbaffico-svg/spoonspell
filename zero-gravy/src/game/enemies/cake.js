// The upside-down cake. It is standing on its hands and believes everyone else is the wrong way up, so now and
// then it corrects them: inside its bubble, down is up. Under a ceiling you land on the ceiling; in the open you
// only float. It never hurts anybody, and a clever hero will use it as a lift.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { Creature, rand, damp, glide } from './base.js';
import { blueprint, face } from './sculpt.js';
import { overhead } from './ceiling.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), Y = new THREE.Vector3(0, 1, 0), R = 3.6, SPONGE = ['#e89a3a', '#ffdc8a'], SKIN = ['#f2a88a', '#ffd0b0'];
const make = blueprint(k => {
  const body = k.joint('body', 0, .22, 0, { mat: 'crumb' }); body.lathe(['#c9682a', '#ffd98a'], [[.0001, 0], [.62, 0], [.7, .06], [.7, .2], [.62, .56], [.56, .62], [.0001, .62]], 0, 0, 0, { seg: 30 });
  for (let i = 0; i < 7; i++) { const t = (i + .5) / 7 * 6.283; body.ring('#ffe04a', .14, .055, Math.sin(t) * .7, .13, Math.cos(t) * .7, { rot: [0, t, 0], seg: 14, mat: 'glaze' }).ball('#d8243f', Math.sin(t) * .72, .13, Math.cos(t) * .72, .15, .15, .15, { mat: 'glaze' }); }
  body.lathe(['#dfe9ff', '#ffffff'], [[.0001, .6], [.84, .64], [.88, .69], [.84, .72], [.16, .7], [.1, .8], [.14, .92], [.3, .97], [.3, 1.0], [.0001, 1.0]], 0, 0, 0, { seg: 30, mat: 'glaze' });
  const mug = body.joint('mug', 0, .36, 0, { rot: [0, 0, Math.PI] }); face(mug, { y: .02, z: .62, gap: .18, s: .25, brow: '#7a3f1a' }); mug.joint('mouth', 0, -.17, .64, { mat: 'glaze' }).ball('#7a2a34', 0, 0, 0, .18, .12, .07);
  for (const s of [-1, 1]) { const n = s < 0 ? 'R' : 'L'; k.joint('hand' + n, s * .66, .1, .2, { mat: 'toy' }).ball(SKIN, 0, 0, .04, .27, .2, .34).cyl(SKIN, s * -.04, .16, -.04, .11, .3, .11, { rot: [0, 0, s * .3] }); const leg = body.joint('leg' + n, s * .15, .98, 0, { mat: 'cloth' }); leg.cyl('#ff9ab0', 0, .16, 0, .12, .34, .12).cyl('#ffffff', 0, .22, 0, .125, .07, .125).ball(['#8a2440', '#d8506a'], 0, .38, .07, .2, .18, .34, { mat: 'glaze' }); }
});
const glow = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, tall: { value: 1 } }, vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 l; void main(){ l = position; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 n; varying vec3 v; varying vec3 l; uniform float t; uniform float k; uniform float tall; void main(){ float rim = pow(1. - abs(dot(normalize(n), normalize(v))), 2.2); float a = atan(l.z, l.x); float w = abs(fract(a * 1.2732) - .5); float s = smoothstep(.36, .5, fract(l.y * tall * .55 - t * 1.1 + w * .9)) * smoothstep(1., .8, fract(l.y * tall * .55 - t * 1.1 + w * .9)); vec3 c = mix(vec3(1., .55, .3), vec3(1., .85, .45), s); gl_FragColor = vec4(c * (rim * .7 + s * .11 + .012) * k, 1.); }' });

export class UpsideDownCake extends Creature {
  static kind = 'cake';
  constructor(G, o) {
    super(G, o, { make, scale: 1.1, r: .7, h: 1.7, size: .5, hp: 3, coins: 9, pace: 1.6, see: 11, heavy: .7, overFor: 1.1, fidgets: ['kick', 'pushup', 'look'], loose: ['handL', 'handR', 'legL', 'legR', 'eyeL', 'eyeR'], crumbs: [{ shape: 'box', mat: 'crumb', colors: ['#ffd98a', '#e89a3a', '#c9682a'], n: 14, size: .36 }, { shape: 'ball', mat: 'glaze', colors: ['#d8243f', '#ffe04a'], n: 8, size: .2 }], spark: '#ffe9a8', end: 'splat' });
    // The bubble has two fields and at most one is ever on: "wrong way up" under a ceiling, weightless in the open.
    const space = this.space = G.space, B = this.bubble = space.body({ dynamic: true, pos: this.pos }), ball = S.sphere(R + .6); this.wrong = B.gravity({ kind: 'fn', shape: ball, priority: 6, fn: (l, out) => { this.pull(this.wrong.at, out); out.transformDirection(this.wrong.inv); } }); this.wrong.at = V(); const real = this.wrong.fn; this.wrong.fn = (l, out) => { this.wrong.at.copy(l).applyMatrix4(this.wrong.rotM); real(l, out); }; this.loose = B.gravity({ kind: 'zero', shape: ball, priority: 6 }); this.wrong.on = this.loose.on = false;
    // The cake itself is not fooled by its own bubble.
    const mine = Object.create(space); mine.gravity = (p, out, now) => { const w = this.wrong.on, l = this.loose.on; this.wrong.on = this.loose.on = false; const f = space.gravity(p, out, now); this.wrong.on = w; this.loose.on = l; return f; }; this.body.space = mine;
    this.skin = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), glow()); this.pipe = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), this.skin.material); this.skin.visible = this.pipe.visible = false; G.scene.add(this.skin, this.pipe); this.power = 0;
  }
  // The ordinary pull at a point, turned over.
  pull(p, out) { const w = this.wrong; w.on = false; const f = this.space.gravity(p, out, null); w.on = true; w.g = f?.g || 30; if (f?.g) out.negate(); else out.copy(this.up); }
  think(dt) {
    if (this.calm(dt)) return; const w = this.body;
    if (this.st === 'hunt') { if (this.flat > 2.4) this.travel(this.toH, 2.3, dt); else { this.brake(dt); w.face(this.toH, damp(5, dt)); } if (this.cd < 0 && this.flat < R && w.grounded) { this.enter('whip', 1.15); this.roof = overhead(this.G.space, this.pos, this.up, 13, this.tall + .4); this.high_ = this.roof ? this.roof.point.distanceTo(this.pos) : 0; this.sound('charge_up'); } }
    else if (this.st === 'whip') { this.brake(dt); this.power = glide(this.power, .45, 4, dt); if (this.done) this.turnAll(); }
    else if (this.st === 'wrong') { this.brake(dt); this.power = glide(this.power, 1, 9, dt); this.stir(dt); if (this.done) this.calmDown(); }
    else if (this.st === 'rest') { this.brake(dt); if (this.done) { this.enter('hunt'); this.cd = rand(1.4, 2.4); } }
  }
  turnAll() {
    const roof = this.roof, f = roof ? this.wrong : this.loose; this.enter('wrong', roof ? 3.4 : 2.2); this.settleField(); f.on = true; this.sound('fold'); this.sqv = 10; const p = this.G.p; if (this.inside(p.pos) && p.mode === 'walk') { p.leave(); p.vel.addScaledVector(this.up, roof ? 5 : 6.5); }
    for (const o of this.G.actors) if (o !== this && o.body?.leave && o instanceof Creature && !o.dead && o.body.grounded && this.inside(o.pos)) { o.body.leave(); o.body.vel.addScaledVector(this.up, 5); }
  }
  // Under a roof the bubble is a column that reaches it; in the open it is a ball.
  settleField() { const f = this.wrong, g = this.bubble.group; g.position.copy(this.pos); g.quaternion.setFromUnitVectors(Y, this.up); g.updateMatrix(); if (this.roof) { f.shape = S.cyl(R, this.high_ + 1.4); f.R = f.shape.R; f.m.makeTranslation(0, this.high_ / 2 + .2, 0); } this.loose.m.makeTranslation(0, 1.4, 0); this.bubble.placed = false; this.bubble.place(); }
  inside(p) { const f = this.roof ? this.wrong : this.loose; a.copy(p).addScaledVector(this.up, .5).applyMatrix4(f.inv); return f.shape.d(a.x, a.y, a.z) < 0; }
  stir(dt) {
    const p = this.G.p; if (this.inside(p.pos) && p.mode === 'walk' && !p.dead) { if (p.grounded && p.up.dot(this.up) > .5) { p.leave(); p.vel.addScaledVector(this.up, 4); } if (!this.roof) p.vel.addScaledVector(this.up, 7 * dt); }
    if (this.dist < 40 && Math.random() < dt * 60) { const t = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R; b.crossVectors(this.up, this.body.fwd); a.copy(this.pos).addScaledVector(this.body.fwd, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r); this.G.fx.add(a, b.copy(this.up).multiplyScalar(5), ['#ffd98a', '#ff9a6a', '#ffe04a'], .4, 1, { drag: .2 }); }
  }
  calmDown() { this.wrong.on = this.loose.on = false; this.sound('flip'); this.enter('rest', 1.8); this.sqv = -9; }
  enter(st, dur) { if (this.wrong && st !== 'wrong') this.wrong.on = this.loose.on = false; super.enter(st, dur); }
  quiet() { this.wrong.on = this.loose.on = false; this.power = 0; this.skin.visible = this.pipe.visible = false; }
  // The spatula turns it the right way up. It has never been so happy, and shares itself out.
  onFlip() { this.cured = true; this.sound('giggle'); }
  over(dt) { this.brake(dt, 4); if (this.done) { this.G.p.heal?.(1); this.shatter(); } }
  show(dt) {
    super.show(dt); if (this.st !== 'whip' && this.st !== 'wrong') this.power = glide(this.power, 0, 10, dt); const on = this.power > .02, col = on && !!this.roof, u = this.skin.material.uniforms; this.skin.visible = on && !col; this.pipe.visible = col; if (!on) return; u.t.value = this.time; u.k.value = this.power; const r = (R + .1) * Math.min(1, .35 + this.power * .7); u.tall.value = col ? this.high_ : r;
    if (col) { this.pipe.position.copy(this.pos).addScaledVector(this.up, this.high_ / 2); this.pipe.quaternion.setFromUnitVectors(Y, this.up); this.pipe.scale.set(r, this.high_, r); } else { this.skin.position.copy(this.pos).addScaledVector(this.up, 1.4); this.skin.quaternion.setFromUnitVectors(Y, this.up); this.skin.scale.setScalar(r); }
  }
  remove() { this.skin.removeFromParent(); this.pipe.removeFromParent(); this.skin.geometry.dispose(); this.pipe.geometry.dispose(); this.skin.material.dispose(); if (this.G.space === this.space) this.bubble.remove(); super.remove(); }
  pose(dt) {
    const m = this.m, w = this.want, st = this.st, t = this.time, g = this.gait * 5, f = this.fidT, going = this.body.grounded && this.body.vel.length() > .5; let kick = .25, pace = 2.4, gape = .7; if (going) { const s = Math.sin(g); m.handL.position.set(.66, .1 + Math.max(0, s) * .18, .2 + Math.cos(g) * .16); m.handR.position.set(-.66, .1 + Math.max(0, -s) * .18, .2 - Math.cos(g) * .16); w.roll = s * .1; kick = .5; pace = 6; } else { m.handL.position.set(.66, .1, .2); m.handR.position.set(-.66, .1, .2); }
    let dip = 0; if (this.fid === 'pushup') { dip = Math.max(0, Math.sin(f * 7)) * .13; gape = 1.2; } if (this.fid === 'kick') { kick = .9; pace = 11; } if (this.fid === 'look') w.twist = Math.sin(f * 2.2) * .7; if (st === 'whip') { dip = .12 + Math.sin(t * 38) * .02; w.twist = Math.sin(t * 30) * .12; kick = .15; pace = 40; gape = .3; } if (st === 'wrong') { w.twist = this.t * 5; w.sy = 1.08; kick = 1.1; pace = 9; gape = 1.7; } else if (this.twist > 7) this.twist %= 6.283; if (st === 'rest') { dip = .15; kick = .08; w.roll = Math.sin(this.t * 5) * .1; } if (st === 'over') { kick = .7; pace = 14; w.roll = 0; }
    m.body.position.y = .22 - dip; m.legL.rotation.x = Math.sin(t * pace) * kick; m.legR.rotation.x = -m.legL.rotation.x; m.legL.rotation.z = -.12 - (st === 'wrong' ? .5 : 0); m.legR.rotation.z = -m.legL.rotation.z; m.mouth.scale.y = glide(m.mouth.scale.y, gape, 12, dt);
  }
  mood() { return this.st === 'over' ? 'happy' : this.st === 'wrong' ? 'happy' : this.st === 'rest' ? 'dizzy' : this.st === 'whip' ? 'cross' : super.mood(); }
}
