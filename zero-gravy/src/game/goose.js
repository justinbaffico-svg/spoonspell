// The narrator: a goose with a monocle, a top hat and views. It follows the hero about, talks, and knows
// more about hidden ladles than it lets on.
//   makeGoose()            the model: { root, pose(state, dt), honk(), pop() }, for levels, menus and cutscenes
//   class Goose            the one that lives in a level: new Goose(G), update(dt, G), speak(text), remove()
//   poseGooseTitle(g, t)   a portrait performance for menus
import * as THREE from '../../vendor/three.module.min.js';
import { Kit, Noodle, V, TAU, ball, box, can, horn, ring, rod, turned, wrap, warp, shade, mix, clamp, lerp, ease, smooth, ramp } from './cast/kit.js';
import { Bits } from './cast/hero.js';
import { Mover } from '../engine/space.js';
import { guestPad } from '../engine/input.js';
import { basis } from './actor.js';

const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, a = V(), b = V(), c = V(), q = new THREE.Quaternion(), UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1), ZERO = V(), gaze = V();
const WHITE = '#fbf8f2', GREY = '#d9d3e6', BEAK = '#f59a35', PLUM = '#7a3b78', INK = '#2c2350', GOLD = '#ffd77a', brass = { mat: 'brass' }, glaze = { mat: 'glaze' }, cloth = { mat: 'cloth' };
const bump = (t, from, to) => (t <= from || t >= to ? 0 : sin((t - from) / (to - from) * PI));

// ---- the model ----------------------------------------------------------------
const BODY = { x: .27, y: .255, z: .39 }, EYE = V(.112, .035, .06);
function bodyShape(p, k = 1) { const back = clamp(-p.z), chest = clamp(p.z); p.set(p.x * BODY.x * k * (1 - .35 * back ** 2), p.y * BODY.y * k * (1 - .3 * back ** 2) + .16 * back ** 2.2 + .05 * chest ** 2, p.z * BODY.z * k); }
function makeBody() {
  const k = new Kit(); k.add(warp(ball(1, 1, 1, 48), p => bodyShape(p)), p => mix(WHITE, GREY, clamp(-p.y * 2.4) * .7 + clamp(-p.z - .2) * .5));
  for (const [x, y, z, r, l] of [[0, .165, -.37, -.75, .19], [-.05, .135, -.36, -.95, .17], [.05, .135, -.36, -.95, .17], [0, .1, -.35, -1.15, .15]]) k.add(warp(ball(.05, l, .022, 14), p => { p.x *= 1 - .4 * clamp(p.y / l); }), GREY, [x, y, z], [r, 0, -x * 5]);
  // a plum waistcoat, cut so that it dives under the feathers behind the wings
  k.add(warp(ball(1, 1, 1, 110), p => { const line = -.02 + .1 * abs(p.x), vee = p.z > 0 ? smooth(((p.y - .1) * .55 - abs(p.x)) / .16 + .5) : 0; bodyShape(p, lerp(.93, 1.045, smooth((p.z - line) / .16 + .5) * (1 - vee))); }), p => (abs(p.x) < .009 && p.z > 0 ? '#54255a' : shade(PLUM, sin(p.x * 95) * .05)), null, null, cloth);
  for (const [y, z] of [[.045, .395], [-.045, .388], [-.13, .335]]) k.add(ball(.021, .021, .013, 12), GOLD, [.022, y + .008, z + .015], null, brass);
  k.add(rod([[.05, -.02, .392], [.1, -.075, .375], [.155, -.055, .335], [.19, -.01, .3]], .0065, { rings: 18 }), GOLD, null, null, brass).add(can(.03, .012, .004), GOLD, [.2, -.03, .29], [PI / 2, 0, -.6], brass); return k.bake();
}
// One wing, lying along the body and pointing back. Three rows of feathers, scalloped at the edge.
function makeWing(s) {
  const k = new Kit(); k.add(warp(ball(.045, .125, .2, 22), p => { p.y -= clamp(-p.z) * .1; }), WHITE, [0, 0, -.1]);
  for (let i = 0; i < 5; i++) k.add(warp(ball(.02, .05, .16 - i * .012, 14), p => { p.y *= 1 - .3 * clamp(-p.z / .16); }), mix(WHITE, GREY, .35 + i * .1), [s * (.012 - i * .004), .055 - i * .042, -.29 + i * .018], [.12 - i * .1, 0, 0]);
  for (let i = 0; i < 3; i++) k.add(ball(.016, .04, .1, 12), mix(GREY, '#a99cc4', i * .3), [0, .035 - i * .045, -.42 + i * .02], [.1 - i * .1, 0, 0]); return k.bake();
}
function makeFoot() { const k = new Kit(); k.add(warp(ball(.085, .024, .12, 24), p => { const t = clamp((p.z + .1) / .2); p.x *= .35 + .85 * t; if (p.z > .05) p.z -= .028 * (1 - abs(cos(p.x * 34))); if (p.y < 0) p.y *= .4; }), BEAK, [0, .016, .055], null, glaze); for (const x of [-.6, 0, .6]) k.add(rod([[0, .034, -.015], [x * .07, .03, .07], [x * .12, .02, .15 - abs(x) * .03]], t => { const r = .013 * (1 - t * .4); return [r, r]; }, { rings: 9 }), shade(BEAK, -.1), null, null, glaze); k.add(rod([[0, .03, 0], [0, .13, -.012], [0, .24, .0]], .02), BEAK, null, null, glaze); return k.bake(); }
function makeHead() {
  const g = new THREE.Group(), k = new Kit(); k.add(warp(ball(.128, .122, .15, 32), p => { p.x *= 1 - .18 * clamp(p.z / .15); }), WHITE).add(ball(.05, .032, .03, 12), '#f8d8cf', [-.095, -.035, .065], [0, -.9, 0]).add(ball(.05, .032, .03, 12), '#f8d8cf', [.095, -.035, .065], [0, .9, 0]); k.bake(g);
  const upper = new Kit().add(warp(ball(.066, .042, .125, 22), p => { if (p.y < 0) p.y *= .3; p.x *= 1 - .25 * clamp(p.z / .12); p.y -= .02 * clamp(p.z / .12); }), BEAK, null, null, glaze).add(ball(.009, .006, .013, 8), '#a8561c', [.024, .034, .035], null).add(ball(.009, .006, .013, 8), '#a8561c', [-.024, .034, .035]).bake(), lower = new Kit().add(warp(ball(.054, .03, .108, 20), p => { if (p.y > 0) p.y *= .2; }), shade(BEAK, -.12), [0, 0, .05], null, glaze).add(ball(.034, .009, .07, 12), '#e0607c', [0, .006, .05]).bake(); upper.position.set(0, -.012, .165); lower.position.set(0, -.024, .115); g.add(upper, lower);
  const eyes = [-1, 1].map(s => { const e = new THREE.Group(), o = new Kit().add(ball(.03, .037, .016, 18), '#20152e', null, null, glaze).add(ball(.0095, .0105, .005, 8), '#ffffff', [.008, .013, .0145], null, { mat: 'glow' }).bake(), shut = new Kit().add(rod([[-.03, .008, .008], [0, -.012, .014], [.03, .008, .008]], .0065, { color: '#20152e' }), null).bake(); e.add(o, shut); e.position.set(s * EYE.x, EYE.y, EYE.z); e.rotation.set(-.12, s * 1.0, 0, 'YXZ'); e.o = o; e.shut = shut; g.add(e); return e; });
  const brows = [-1, 1].map(s => { const m = new Kit().add(rod([[-.034, 0, 0], [0, .009, .004], [.034, -.002, 0]], .0085), '#a99cc4').bake(); m.position.set(s * .108, .092, .066); m.rotation.set(-.3, s * 1.0, 0, 'YXZ'); g.add(m); return m; });
  // top hat, slightly too small, with a ticket for the 1897 Goose Fair in its band
  const hat = new Kit().add(turned([[0, 0], [.17, .0], [.182, .012], [.17, .022], [.108, .02], [.1, .03]], 30), INK, null, null, cloth).add(turned([[.1, .01], [.102, .06], [.108, .15], [.118, .2], [.112, .212], [0, .21]], 30), shade(INK, .05), null, null, cloth).add(wrap((v, t, p) => { const y = .026 + v * .046, r = .105 + .004 * sin(v * PI); p.set(sin(t) * r, y, cos(t) * r); }, 40, 4), '#c8536b', null, null, cloth).add(box(.045, .065, .006, .002), '#fff0cf', [.085, .075, .07], [0, .9, -.2]).bake(); hat.position.set(0, .098, -.012); g.add(hat);
  const mono = new Kit().add(ring(.052, .0085, 30), GOLD, null, null, brass).add(can(.05, .004, .001), '#cfeaff', null, [PI / 2, 0, 0], { mat: 'glass' }).add(ball(.009), GOLD, [0, -.058, 0], null, brass).bake(); g.add(mono); return { g, upper, lower, eyes, brows, hat, mono };
}

export class GooseModel {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'goose'; this.tilt = new THREE.Group(); this.tilt.position.y = .425; this.root.add(this.tilt); this.tilt.rotation.order = 'YXZ'; this.torso = makeBody(); this.tilt.add(this.torso);
    this.wings = [1, -1].map(s => { const pivot = new THREE.Group(), w = makeWing(s); pivot.add(w); pivot.position.set(s * .235, .07, .1); this.tilt.add(pivot); return { pivot, s, open: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * -PI / 2, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), s * PI / 2)) }; });
    this.feet = [1, -1].map(() => { const f = makeFoot(); this.root.add(f); return f; }); this.head = makeHead(); this.root.add(this.head.g); this.head.g.rotation.order = 'YXZ';
    this.neck = new Noodle({ rings: 22, sides: 18, r: t => { const r = .112 - .05 * smooth(t * 1.5) + .012 * ramp(t, .8, 1); return [r, r]; }, color: t => mix(WHITE, GREY, .12 * (1 - t)), mat: 'toy' }); this.root.add(this.neck.mesh()); this.npts = [V(), V(), V(), V(), V()];
    this.bow = new Kit(); for (const s of [-1, 1]) this.bow.add(warp(ball(.062, .044, .022, 16), p => { p.y *= .4 + abs(p.x) * 12; }), '#c8536b', [s * .055, 0, 0], [0, 0, s * .12], cloth); this.bow = this.bow.add(ball(.024, .026, .022, 12), '#e0708a', null, null, cloth).add(rod(Array.from({ length: 9 }, (_, i) => [sin(i / 9 * TAU) * .092, 0, cos(i / 9 * TAU) * .092 - .092]), .014, { closed: true, rings: 30 }), '#c8536b', null, null, cloth).bake(); this.root.add(this.bow);
    this.chain = new Noodle({ rings: 16, sides: 5, r: .0045, color: GOLD }); this.root.add(this.chain.mesh('brass')); this.cpts = [V(), V(), V(), V()];
    this.time = Math.random() * 9; this.run = 0; this.blink = 2; this.talkT = 0; this.wait = 3; this.act = null; this.popT = 0; this.hatV = 0; this.hatY = 0; this.yaw = 0; this.pitch = 0; this.stretch = 0; this.flapK = 0; this.flapPh = 0; this.sway = 0; this.honkT = 0; this.mpos = V(); this.dangle = V(); this.dangV = V(); this.lean = 0; this.fresh = true; this.neckMat = this.neck.m; this.pose({}, 1 / 60);
  }
  honk() { this.honkT = .42; this.hatV = 1.5; }
  // Shock: the monocle falls out and swings on its chain for a bit.
  pop() { if (this.popT <= 0) { this.dangV.set(.5, .6, 1.2); this.popT = 2.2; } this.hatV = 1.3; }
  // s: { vel (world), grounded, talk 0..1, look: world point or null, flap 0..1, alarm 0..1, point: true to indicate with a wing, calm }
  pose(s, dt) {
    dt = Math.min(dt, .05); const T = this.time += dt, H = this.head, vel = a.copy(s.vel || ZERO).applyQuaternion(q.copy(this.root.quaternion).invert()), sp = Math.hypot(vel.x, vel.z), ground = s.grounded !== false, climb = vel.y, walk = ground ? clamp(sp / 2.2) : 0, fast = clamp((sp - 3) / 6);
    this.run += (ground ? sp : 0) * dt; const ph = this.run * lerp(6.4, 4.2, fast), talk = s.talk || 0; this.talkT = talk > 0 ? this.talkT + dt : 0; this.honkT -= dt; this.popT -= dt;
    this.flapK += (clamp(Math.max(s.flap || 0, ground ? fast * .35 : .55)) - this.flapK) * ease(10, dt); const fl = this.flapK; this.flapPh += dt * lerp(14, 27, fl); this.lean += (clamp(vel.x * .05, -.35, .35) - this.lean) * ease(6, dt);
    this.habits(s, dt, sp < .4 && ground && !talk && !s.look);
    const A = this.act, u = A ? A.t : 0, preen = A?.n === 'preen' ? smooth(bump(u, 0, 1) * 1.5) : 0, fuss = A?.n === 'hat' ? smooth(bump(u, 0, 1) * 1.6) : 0, puff = A?.n === 'puff' ? bump(u, 0, 1) : 0, watch = A?.n === 'watch' ? smooth(bump(u, 0, 1) * 1.6) : 0, shake = A?.n === 'shake' ? bump(u, 0, 1) : 0;
    // body: a proper waddle, rolling from foot to foot
    const roll = sin(ph) * .17 * walk * (1 - fast * .5) + sin(T * 40) * .09 * shake, breathe = sin(T * 2) * .008; this.tilt.position.y = .425 + abs(cos(ph)) * .035 * walk + breathe + (ground ? 0 : .04) + puff * .03; this.tilt.position.x = sin(ph) * .03 * walk; this.tilt.rotation.set(lerp(-.1, .22, fast) - (ground ? 0 : clamp(climb * .03, -.25, .3)) - puff * .2 + talk * sin(T * 7) * .02, sin(ph) * -.09 * walk + sin(T * 40) * .16 * shake, roll - this.lean * (ground ? .5 : 1)); const pk = 1 + puff * .1 + breathe; this.torso.scale.set(pk, pk, 1);
    this.feet.forEach((f, i) => { const sd = i ? -1 : 1, p = ph + (i ? PI : 0), lift = Math.max(0, -sin(p)); if (ground) { f.position.set(sd * .115, lift * (.07 + .05 * fast) * walk, cos(p) * (.1 + .1 * fast) * walk + .02); f.rotation.set(lift * .75 * walk - Math.max(0, cos(p)) * .25 * walk, sd * .22, 0); } else { f.position.set(sd * .1, .16 + sin(T * 13 + i * 2) * .03, -.13); f.rotation.set(1.15 + sin(T * 13 + i * 2) * .25, sd * .1, 0); } });
    // wings: folded, fussing, pointing, or beating like anything
    const beat = sin(this.flapPh); this.wings.forEach((w, i) => { const point = s.point && i === (this.yaw < 0 ? 1 : 0) && fl < .3 ? 1 : 0; w.p = (w.p || 0) + (point - (w.p || 0)) * ease(9, dt); const open = clamp(fl * 1.4 + w.p + puff * .55 + shake * .4 + (talk && !fl ? Math.max(0, sin(T * 3.1 + i * 2.4)) * .28 : 0) + (i ? 0 : fuss * .9) + (i ? watch * .35 : 0)); q.setFromAxisAngle(Z, w.s * (fl * (beat * .95 + .15) + w.p * (.25 + sin(T * 9) * .12) + (i ? 0 : fuss * 1.1) + puff * .2)); w.pivot.quaternion.identity().slerp(w.open, open).premultiply(q); w.pivot.rotation.x += .04; const len = 1 + open * .45; w.pivot.scale.set(1, 1, len); });
    // where the head wants to be: held still between steps, the way geese do
    let wantY = 0, wantP = 0; if (s.look) { b.copy(s.look).sub(this.root.position).applyQuaternion(q.copy(this.root.quaternion).invert()); b.y -= .95 * this.root.scale.x; wantY = clamp(Math.atan2(b.x, b.z), -2.1, 2.1); wantP = clamp(-Math.atan2(b.y, Math.hypot(b.x, b.z)), -.8, .7); } else if (sp < .4 && !talk) wantY = [0, .8, -.5, .2, -1, 0][Math.floor(T / 2.3) % 6]; if (preen) { wantY = lerp(wantY, 2.35, preen); wantP = .5 + sin(T * 22) * .12; } if (watch) { wantY = .35; wantP = .75; }
    const quick = ease(s.look ? 9 : 12, dt); this.yaw += (wantY - this.yaw) * quick; this.pitch += (wantP - this.pitch) * quick; const honk = clamp(this.honkT / .42), tall = clamp((s.alarm || 0) * .8 + (s.point ? .7 : 0) + (honk > 0 ? .8 : 0) + fuss * .3); this.stretch += (tall - fast * .5 - preen * .9 - watch * .5 - this.stretch) * ease(9, dt);
    const nod = sin(ph * 2) * .035 * walk, tk = talk ? sin(T * 6.3) * .035 : 0, hy = .975 + this.stretch * .14 + breathe + (ground ? 0 : -.1), hz = .3 + nod + fast * .16 + (ground ? 0 : .16) + tk; H.g.position.set(sin(this.yaw) * .1 + this.tilt.position.x * .5 + roll * -.1 + (preen * .17), hy - preen * .2, lerp(hz, hz - .12, clamp(abs(this.yaw) / 2)) - preen * .15); H.g.rotation.set(this.pitch - honk * .35 + (talk ? sin(T * 9.5) * .05 : 0), this.yaw, sin(T * .9) * .05 + (talk ? sin(T * 4.4) * .07 : 0) + (s.look && !s.point ? .08 : 0));
    const N = this.npts; this.tilt.updateMatrix(); H.g.updateMatrix(); N[0].set(0, .03, .2).applyMatrix4(this.tilt.matrix); N[1].set(0, .16, .315).applyMatrix4(this.tilt.matrix); N[4].set(0, .01, -.025).applyMatrix4(H.g.matrix); N[3].set(0, -.13, -.045).applyMatrix4(H.g.matrix); N[2].copy(N[1]).lerp(N[3], .5); N[2].z -= .035; this.neck.bend(N, X, 1);
    b.copy(N[1]).lerp(N[2], .75); c.copy(N[3]).sub(N[1]).normalize(); this.bow.position.copy(b).addScaledVector(Z, .078); this.bow.quaternion.setFromUnitVectors(UP, c);
    // beak: real syllables with little pauses, wide open for a honk
    const word = sin(T * 5.1) + sin(T * 7.7) > -1.1 ? 1 : 0, open = Math.max(honk * .75, talk ? word * abs(sin(T * 15.5)) * (.35 + .25 * sin(T * 3.7)) : 0, shake * .2); this.beak = (this.beak || 0) + (open - (this.beak || 0)) * ease(38, dt); H.lower.rotation.x = this.beak; H.upper.rotation.x = -this.beak * .32;
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.4 + Math.random() * 3.6; const bl = this.blink < 0 ? 1 - bump(-this.blink, 0, .12) : 1, shut = honk > .3 || preen > .5; for (const e of H.eyes) { e.o.visible = !shut; e.shut.visible = shut; e.o.scale.set(1, Math.max(.08, bl * (1 + (s.alarm || 0) * .2)), 1); } H.brows.forEach((m, i) => { m.position.y = .094 + (s.alarm || 0) * .02 + honk * .02 + (i ? 1 : 0) * (talk ? .012 + sin(T * 2.7) * .012 : .006); });
    this.trinkets(dt, fuss, climb, s);
  }
  // Small habits when nothing is happening.
  habits(s, dt, calm) { if (this.act) { this.act.t += dt / this.act.secs; if (this.act.t >= 1 || (!calm && this.act.t < .8)) this.act = null; return; } if (!calm) { this.wait = 2.5; return; } this.wait -= dt; if (this.wait < 0) { this.wait = 2.5 + Math.random() * 4; const n = ['preen', 'hat', 'puff', 'watch', 'shake'][Math.random() * 5 | 0]; this.act = { n, t: 0, secs: { preen: 2.4, hat: 1.6, puff: 1.5, watch: 2.6, shake: .9 }[n] }; } }
  trinkets(dt, fuss, climb, s) {
    const H = this.head, h = Math.min(dt, .033), want = s.grounded === false ? clamp(-climb * .012, 0, .1) : 0; this.hatV += (-190 * (this.hatY - want) - 11 * this.hatV) * h; this.hatY = clamp(this.hatY + this.hatV * h, -.01, .2); H.hat.position.y = .098 + this.hatY + fuss * .02; H.hat.rotation.set(-.12 + this.hatY * 1.6, 0, -.17 + fuss * sin(this.time * 13) * .12);
    // the monocle sits in the left eye, or swings from its chain
    const out = this.popT > 0 ? Math.min(1, (2.2 - this.popT) * 9) * clamp(this.popT * 4) : 0, k = Math.exp(-2.2 * h); this.dangX += -60 * this.dangle.x * h; this.dangZ += -60 * this.dangle.z * h; this.dangV.multiplyScalar(k); this.dangle.addScaledVector(this.dangV, h);
    H.mono.position.set(lerp(.124, .15 + this.dangle.x * .5, out), lerp(.032, -.28, out), lerp(.066, .1 + this.dangle.z * .5, out)); H.mono.rotation.set(0, lerp(1.0, .4 + sin(this.time * 9) * .6, out), this.dangle.x, 'YXZ');
    const C2 = this.cpts; C2[0].set(0, -.058, 0).applyEuler(H.mono.rotation).add(H.mono.position).applyMatrix4(H.g.matrix); C2[3].set(.12, .13, .3).applyMatrix4(this.tilt.matrix); C2[1].copy(C2[0]).lerp(C2[3], .35); C2[2].copy(C2[0]).lerp(C2[3], .72); const sag = .06 * (1 - out * .7); C2[1].y -= sag; C2[2].y -= sag; C2[1].x += .05; C2[2].x += .055; this.chain.bend(C2, X, 1);
  }
  dispose() { this.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
}
export function makeGoose() { return new GooseModel(); }

// ---- the goose in a level -------------------------------------------------------
const NEAR = 2.3, FAR = 7, LOST = 34;
export class Goose {
  constructor(G) {
    this.G = G; this.model = makeGoose(); this.root = this.model.root; G.scene.add(this.root); this.m = new Mover(G.space, { r: .28, h: .95, turn: 8 }); this.pos = this.m.pos; this.up = this.m.up; this.mode = 'walk'; this.side = 1; this.flap = 0; this.talk = 0; this.stuck = 0; this.seekT = 0; this.sight = null; this.lookT = 0; this.away = 0; this.alarm = 0; this.quat = new THREE.Quaternion(); this.patchWait = 6; this.vel = V(); this.last = V();
    this.arrive(false); // it also passes a few events on to the hero's model
    G.on('honk', (at, d) => { if (!d || (d.who || 'goose') === 'goose') this.speak(d?.text || ''); }); G.on('slam', () => { if (this.pos.distanceTo(G.p.pos) < 6) { this.model.pop(); if (this.m.grounded) { this.m.leave(); this.m.setClimb(5); } } }); G.on('hurt', () => this.model.pop()); G.on('ladle', () => { this.cheer = 2.6; G.p.model.cheer?.(2.6); }); G.on('faint', () => { this.model.pop(); G.add(new Bits(G, G.p)); });
  }
  // The beak keeps going for about as long as the line takes to read.
  speak(text) { this.talk = clamp(.7 + text.length * .045, 1.1, 5.5); this.model.honk(); }
  // Where the goose would like to be: behind the hero, on the side away from the camera's shoulder.
  spot(out) { const p = this.G.p; a.crossVectors(p.up, p.fwd); return out.copy(p.pos).addScaledVector(p.fwd, -1.15).addScaledVector(a, 1.35 * this.side); }
  // Appears behind the hero in a puff of feathers.
  arrive(puff = true) {
    const { G, m } = this, p = G.p; if (puff) G.fx.burst(a.copy(this.pos).addScaledVector(this.up, .5), { color: ['#ffffff', '#d9d3e6'], n: 16, speed: 3 }); m.flipped = p.flipped; m.up.copy(p.up); m.fwd.copy(p.fwd);
    this.spot(m.pos).addScaledVector(p.up, .5); b.copy(p.up).negate(); if (G.space.touch(c.copy(m.pos).addScaledVector(p.up, .3), .3) || !G.space.sweep(c, b, 3, .1)) m.pos.copy(p.pos).addScaledVector(p.up, .1); m.vel.set(0, 0, 0); m.field = p.field; m.ground = null; m.grounded = false; m.lost = 0; m.settle(); m.snapDown(1.5);
    this.mode = 'walk'; this.stuck = 0; this.away = 0; basis(m.up, m.fwd, this.quat); this.last.copy(m.pos); if (puff) { G.fx.burst(a.copy(m.pos).addScaledVector(m.up, .5), { color: ['#ffffff', '#ffe28a', '#d9d3e6'], n: 26, speed: 4 }); this.model.pop(); }
  }
  update(dt, G = this.G) {
    const p = G.p, m = this.m; if (!p || dt <= 0) return; const d = m.pos.distanceTo(p.pos), pad = p.helper?.walking ? guestPad() : null; /* helper.js: the second player flies the goose until they swap to walking */ this.talk -= dt; this.cheer = (this.cheer || 0) - dt; this.alarm = Math.max(0, this.alarm - dt); this.d = d;
    const carried = p.mode === 'fly' || p.mode === 'zip' || p.mode === 'ride'; if (carried && this.mode !== 'carry' && d < 16) this.leave('carry');
    if (this.mode !== 'carry' && (d > LOST || m.lost > 1.2 || this.away > 5) && p.mode === 'walk' && p.grounded && !p.dead) this.arrive();
    if (pad && this.mode !== 'carry') this.guest(dt, pad); else if (this.mode === 'walk') this.walk(dt, d); else if (this.mode === 'fly') this.fly(dt, d); else if (this.mode === 'patch') this.patch(dt, d); else this.carry(dt, carried);
    this.seek(dt); this.show(dt, carried);
  }
  leave(mode) { this.m.leave(); this.mode = mode; this.air = 0; this.dropPatch(); }
  walk(dt, d) {
    const { G, m } = this, p = G.p, t = this.spot(this.goal ||= V()); a.copy(t).sub(m.pos); const rise = a.dot(m.up); a.addScaledVector(m.up, -rise); const gap = a.length(), going = this.going = gap > (this.going ? .7 : NEAR) || (d < .8 && !p.still), speed = going ? clamp(Math.min(p.vel.length(), 11) * .8 + (gap - .5) * 2.4, 1.6, 13) : 0, climb = m.climb();
    if (going && gap > .05) { a.divideScalar(gap); m.face(a, ease(9, dt)); m.vel.addScaledVector(m.up, -climb).lerp(b.copy(a).multiplyScalar(speed), ease(11, dt)).addScaledVector(m.up, climb); } else m.vel.addScaledVector(m.up, -climb).multiplyScalar(Math.exp(-12 * dt)).addScaledVector(m.up, climb);
    m.step(dt); if (!going && !this.sight) { const f = this.talk > 0 ? b.copy(p.pos).sub(m.pos) : null; if (f && f.lengthSq() > .1) m.face(f, ease(5, dt)); } if (m.grounded && m.ground?.surface?.bounce) { m.leave(); m.setClimb(m.ground?.surface?.bounce || 9); }
    // flap when left behind, when the ground runs out, or when the way is blocked
    this.stuck = going && gap > 2.5 && m.pos.distanceTo(this.last) < speed * dt * .3 ? this.stuck + dt : Math.max(0, this.stuck - dt); const other = m.up.dot(p.up) < .3 && d > 3; if (d > FAR || this.stuck > .35 || (abs(rise) > 1.6 && p.grounded) || (!m.grounded && m.air > .45) || (other && p.grounded)) this.leave('fly');
    // now and then it wanders off to stand on some gravity of its own
    const calm = p.grounded && p.vel.lengthSq() < .3 && m.grounded && this.talk <= 0 && !G.over; this.patchWait -= calm ? dt : 0; if (!calm && this.patchWait < 5) this.patchWait = 5; if (this.patchWait < 0 && !this.sight) this.startPatch();
  }
  fly(dt, d) {
    const { G, m } = this, p = G.p, t = this.spot(this.goal ||= V()); this.air += dt; const near = b.copy(t).sub(m.pos).length(); t.addScaledVector(p.up, clamp(near * .3, p.grounded ? 0 : .8, 2.2)); a.copy(t).sub(m.pos); const l = a.length(), v = clamp(l * 3.4, 2, 26); a.multiplyScalar(v / (l || 1)).addScaledVector(p.up, sin(this.G.time * 13) * .7); m.vel.lerp(a, ease(6, dt)); m.pos.addScaledVector(m.vel, dt); this.turnUp(p.up, dt); if (l > .6) m.face(m.vel, ease(8, dt)); this.away = d > 12 ? this.away + dt : 0;
    if (p.grounded && near < 1.1) { b.copy(p.up).negate(); m.flipped = p.flipped; m.field = p.field; const h = G.space.sweep(a.copy(m.pos).addScaledVector(p.up, .5), b, 3, .2); if (h) { this.mode = 'walk'; m.vel.multiplyScalar(.2); m.grounded = false; m.air = 0; m.lost = 0; this.stuck = 0; this.away = 0; } else { this.side *= -1; if (this.air > 2.5) { m.pos.copy(p.pos).addScaledVector(p.up, .2); this.mode = 'walk'; m.air = 0; } } }
  }
  turnUp(up, dt) { const m = this.m; if (m.up.dot(up) < -.98) m.up.applyAxisAngle(m.fwd, .2); m.up.lerp(up, ease(6, dt)).normalize(); m.square(); }
  // The hero is being flung through space. The goose holds on, with dignity, more or less alongside.
  carry(dt, carried) {
    const { G, m } = this, p = G.p, s = G.time; this.air += dt; a.crossVectors(p.up, p.fwd); b.copy(p.pos).addScaledVector(a, 1.5 * this.side + sin(s * 2.1) * .3).addScaledVector(p.up, .5 + sin(s * 3.3) * .3).addScaledVector(p.fwd, -.9); m.pos.addScaledVector(p.vel, dt * clamp(this.air * 2)).lerp(b, ease(5, dt)); this.turnUp(p.up, dt); m.face(p.fwd, ease(8, dt)); m.vel.copy(p.vel); if (Math.random() < dt * 7) G.fx.trail(a.copy(m.pos).addScaledVector(m.up, .4), '#ffffff', .3); if (!carried) { m.vel.multiplyScalar(.2); this.mode = 'fly'; this.air = 0; }
  }
  // ---- its own patch of gravity ---------------------------------------------------
  startPatch() {
    const { G, m } = this, p = G.p; this.patchWait = 14 + Math.random() * 12; b.crossVectors(p.up, p.fwd); const tip = (Math.random() < .5 ? 1.57 : 2.6) * this.side, at = this.home = V().copy(p.pos).addScaledVector(b, 1.9 * this.side).addScaledVector(p.up, 1.9).addScaledVector(p.fwd, .5); if (G.space.touch(at, 1)) return; this.leave('patch'); this.pt = 0; this.pup = p.up.clone().applyAxisAngle(p.fwd, tip); this.from = m.pos.clone(); this.hero0 = p.pos.clone();
    if (!this.rug) this.rug = new Kit().add(warp(ball(.5, .2, .5, 30), v => { if (v.y > 0) v.y *= .16; else v.multiplyScalar(1 + .1 * sin(v.x * 17) * sin(v.z * 19)); }), v => (v.y > -.012 ? shade('#7cc45c', sin(v.x * 40) * sin(v.z * 37) * .08) : shade('#9a6a48', sin(v.y * 60) * .1))).add(ball(.03, .02, .03, 10), '#fff6e8', [.28, .035, .12]).add(ball(.013), '#ffcf5a', [.28, .055, .12]).add(ball(.03, .02, .03, 10), '#ffd0dc', [-.24, .035, -.2]).add(ball(.013), '#ffcf5a', [-.24, .055, -.2]).bake(); G.scene.add(this.rug); this.rug.scale.setScalar(.001);
  }
  patch(dt, d) {
    const { G, m } = this, p = G.p; this.pt += dt; const t = this.pt, k = smooth(t / .9); this.turnUp(this.pup, dt * k * 1.6); a.copy(this.home).addScaledVector(p.up, sin(t * 1.6) * .06); b.copy(m.pos); m.pos.lerpVectors(this.from, a, k); m.vel.copy(m.pos).sub(b).divideScalar(dt).multiplyScalar(k < 1 ? 1 : 0); this.rug.position.copy(a).addScaledVector(this.pup, -.03); this.rug.quaternion.setFromUnitVectors(UP, this.pup); this.rug.scale.setScalar(Math.max(.001, smooth((t - .3) / .5) * .95)); this.landed = k >= 1;
    if (this.landed) m.face(b.copy(p.pos).sub(m.pos), ease(3, dt)); if (t > 9 || p.pos.distanceTo(this.hero0) > 3.2 || d > 6 || p.mode !== 'walk') { this.mode = 'fly'; this.air = 0; this.dropPatch(); }
  }
  dropPatch() { if (this.rug?.parent) { this.G.fx.burst(this.rug.position, { color: ['#7cc45c', '#ffd0dc'], n: 14, speed: 2.5 }); this.rug.removeFromParent(); } this.landed = false; }
  // ---- hints ----------------------------------------------------------------------
  // Finds something worth noticing: an unfound ladle, or anything a level marks with `secret`.
  seek(dt) {
    if ((this.seekT -= dt) > 0) return; this.seekT = .4; const { G } = this, p = G.p; let best = null, bs = Infinity; for (const o of G.actors) { if (o.dead || o === p) continue; const kind = o.constructor.name, ladle = kind === 'Ladle' && !o.had && !G.had(o.index), secret = o.secret && !o.found && !o.done, gift = kind === 'Gift'; if (!ladle && !secret && !gift) continue; const d = o.pos.distanceTo(p.pos), reach = ladle && o.index === 0 ? 14 : 26; if (d < 3 || d > reach) continue; const s = d * (secret ? .7 : 1); if (s < bs) { bs = s; best = o; } }
    this.sight = best && (p.still > 1.2 || p.vel.lengthSq() < .3) ? best : null; if (!best) this.pointed = 0; let foe = Infinity; for (const o of G.actors) if (o.foe && !o.dead) foe = Math.min(foe, o.pos.distanceTo(this.pos)); if (foe < 4) this.alarm = .7;
  }
  // ---- second player: a pad of their own ---------------------------------------------
  guest(dt, pad) {
    const { G, m } = this, p = G.p, cut = v => (abs(v) < .2 ? 0 : v), x = cut(pad.ax[0]), y = -cut(pad.ax[1]), flap = pad.v[0] > .5, peck = pad.v[2] > .5, honk = pad.v[3] > .5 || pad.v[1] > .5; if (this.mode !== 'guest') { this.dropPatch(); this.mode = 'guest'; m.flipped = p.flipped; }
    const want = G.cam.steer(x, y, m.up, b), push = Math.min(1, want.length()), climb = m.climb(); if (push > .1) m.face(want, ease(12, dt)); m.vel.addScaledVector(m.up, -climb).lerp(want.multiplyScalar(9), ease(m.grounded ? 11 : 5, dt)).addScaledVector(m.up, climb); if (flap) { m.leave(); m.setClimb(Math.min(6.5, m.climb() + 42 * dt)); } m.step(dt); if (this.d > 24) this.arrive(), this.mode = 'guest';
    if (honk && !this.wasHonk) { this.model.honk(); G.emit('goose', m.pos); } this.wasHonk = honk; if (peck && !this.wasPeck) { this.model.honk(); G.strike({ at: c.copy(m.pos).addScaledVector(m.up, .5).addScaledVector(m.fwd, .7), r: 1.1, dmg: 1, dir: m.fwd.clone(), force: 7, kind: 'whack', from: p }); G.emit('swish', m.pos); } this.wasPeck = peck;
  }
  // ---- showing it --------------------------------------------------------------------
  show(dt, carried) {
    const { G, m, root } = this, p = G.p, still = m.vel.lengthSq() < .5, S = this.S ||= {}; this.last.copy(m.pos); let look = null; if (this.talk > 0) look = this.sight ? (sin(G.time * 1.2) > 0 ? this.sight.pos : G.cam.cam.position) : sin(G.time * .8) > -.3 ? G.cam.cam.position : p.heart(c); else if (this.sight && still) look = this.sight.pos; else if (this.landed || (still && sin(G.time * .5) > .2)) look = p.heart(c); else if (carried) look = c.copy(m.pos).addScaledVector(p.vel, 1);
    const hint = !!this.sight && still && this.mode === 'walk'; if (hint && this.talk <= 0) m.face(b.copy(this.sight.pos).sub(m.pos), ease(4, dt)); this.pointed = hint ? (this.pointed || 0) + dt : 0;
    S.vel = m.vel; S.grounded = this.mode === 'patch' ? this.landed : this.mode === 'fly' || carried ? false : m.grounded; S.talk = this.talk > 0 ? 1 : 0; S.look = look; S.flap = this.mode === 'fly' ? 1 : this.mode === 'carry' ? 1 : !S.grounded ? .9 : this.cheer > 0 ? .8 : 0; S.alarm = clamp(this.alarm * 2) + (carried ? .6 : 0); S.point = hint && this.pointed % 5 > 1 && this.pointed % 5 < 3.2;
    basis(m.up, m.fwd, q); this.quat.slerp(q, ease(18, dt)); root.position.copy(m.pos); root.quaternion.copy(this.quat); if (this.cheer > 0 && S.grounded) root.position.addScaledVector(m.up, abs(sin(this.cheer * 9)) * .22); this.model.pose(S, dt);
    const eye = G.cam.cam.position.distanceTo(a.copy(m.pos).addScaledVector(m.up, .6)); root.visible = eye > 1.5 && !p.tooClose && !p.helper?.flying; // never blocks the view
  }
  remove() { this.dropPatch(); this.rug?.traverse(o => o.geometry?.dispose()); this.root.removeFromParent(); this.model.dispose(); }
}

// ---- menus --------------------------------------------------------------------------
// A short act for portraits: looks you up and down, adjusts the hat, says a few words. t: seconds since it appeared.
export function poseGooseTitle(goose, t) {
  const g = goose.model || goose, dt = clamp(t - (g.titleT ?? t - 1 / 60), 1e-4, .05), u = t % 11; g.titleT = t; if (u > 6 && u < 6.1 && !g.act) g.act = { n: 'hat', t: 0, secs: 1.6 }; const talk = u > 1 && u < 3.4 ? 1 : 0; if (talk && !g.wasTalk) g.honk(); g.wasTalk = talk;
  gaze.set(sin(t * .4) * 1.2 - .5, 1.15 + (u > 3.6 && u < 5 ? -.7 : 0), 3).applyQuaternion(g.root.quaternion).multiplyScalar(g.root.scale.x).add(g.root.position); g.pose({ grounded: true, talk, look: g.act ? null : gaze }, dt); return goose;
}
