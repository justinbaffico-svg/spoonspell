// The Toasterrible: a colossal, grumpy chrome toaster that lives on its own round planet.
// Rhythm: it pops hot toast that skims round the globe, you bat a slice back into its slots, it jams, and
// while it is stuck you slam its lever or whack its glowing dial. Between volleys the lever makes ring waves to jump.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { Actor, basis } from '../actor.js';
import { Boss, Wave, ballMap, sculpt, both, lamp, eyes, ownMat, at, V, ease, clamp, smooth } from './kit.js';

const a = V(), b = V(), c = V(), d = V(), q = new THREE.Quaternion(), HALF = Math.PI / 2;
const CHROME = '#dfe7f2', RED = '#c93a45', CREAM = '#fff0d2', DARK = '#2a1a26', BRASS = '#e9b04a';
// What changes from phase to phase: walking speed, slices per volley, slices to jam it, rings per lever pull, seconds jammed.
const PLAN = [{ walk: 2.6, pop: 1, need: 1, rings: 1, stuck: 8, fly: 11 }, { walk: 3.4, pop: 2, need: 2, rings: 2, stuck: 7, fly: 12.5 }, { walk: 4.6, pop: 3, need: 2, rings: 2, stuck: 6.5, fly: 13 }];

export class Toasterrible extends Boss {
  constructor(G, o) {
    super(G, o, { name: 'The Toasterrible', r: 6.5, max: 15, floors: [12, 6, 0] }); const B = this.globe = o.body; this.R = o.radius || B.r || 14;
    this.n = B.toLocal(this.pos).normalize(); this.f = V(this.n.z, this.n.x, this.n.y).cross(this.n).normalize(); if (o.fwd) { this.f.set(...o.fwd).transformDirection(B.inv).addScaledVector(this.n, -this.f.dot(this.n)).normalize(); }
    this.step = 0; this.squat = 0; this.tilt = 0; this.lift = 0; this.lever = 0; this.leverV = 0; this.heat = 0; this.speed = 0; this.fed = 0; this.slices = []; this.yaw = 0; this.sleepT = 0; this.jam = false;
    this.build(); this.shell = G.space.body({ dynamic: true, name: 'toasterrible' }); this.shell.unsafe = true; this.box = this.shell.add(S.box(7, 4.6, 4.4, 1), { visible: false, cam: false, pos: [0, 3.4, 0], surface: { tag: 'unsafe' } });
    this.dial = this.spot(this.nose, 1.15, { big: true }); this.knobSpot = this.spot(this.knob, 1.1, { quiet: true });
    this.frame(S.sphere(this.R + 14), { dist: 12.5, pitch: .52, lift: 1.8 }, B.inv); this.view.o.dist = undefined; at(this.glowLamp(), 3, 9, 13); this.place(0);
  }
  // ---- looks
  build() {
    this.metal = ownMat('metal'); this.steel = this.metal.color.clone(); const own = { metal: this.metal }, box = (w, h, dd, r) => S.box(w, h, dd, r);
    this.hull = new THREE.Group(); this.hull.position.y = 3.4; this.root.add(this.hull);
    this.hull.add(sculpt([
      { s: box(5.9, 4.6, 4.4, 1), color: CHROME, mat: 'metal' }, // middle
      ...both([{ s: box(1.25, 4.9, 4.7, .6), pos: [2.95, 0, 0], color: RED, mat: 'glaze' }, { s: box(.22, 5, 4.8, .1), pos: [2.25, 0, 0], color: BRASS, mat: 'brass' }]),
      { s: box(6.6, .5, 4.7, .24), pos: [0, -2.2, 0], color: DARK, mat: 'toy' },
      ...[-1, 1].flatMap(z => [{ s: box(4.5, .34, 1.35, .16), pos: [0, 2.28, z * .95], color: BRASS, mat: 'brass' }, { s: box(4.1, .3, .95, .1), pos: [0, 2.34, z * .95], color: '#160a12', mat: 'toy' }]),
      { s: box(3.7, .95, .3, .14), pos: [0, -1.45, 2.14], color: BRASS, mat: 'brass' }, { s: box(3.3, .62, .3, .1), pos: [0, -1.45, 2.24], color: '#240d18', mat: 'toy' }, // crumb-tray mouth
      ...[-1.2, -.4, .4, 1.2].map(x => ({ s: box(.5, .3, .2, .08), pos: [x, -1.27, 2.38], color: CREAM, mat: 'glaze' })),
      ...[-.8, 0, .8].map(x => ({ s: box(.46, .24, .2, .08), pos: [x, -1.66, 2.38], color: CREAM, mat: 'glaze' })),
      { s: S.cyl(1.0, .3, .12), pos: [0, -.25, 2.2], rot: [HALF, 0, 0], color: BRASS, mat: 'brass' }, // dial surround
      { s: box(.34, 3.1, .9, .1), pos: [3.6, .2, 0], color: DARK, mat: 'toy' }, // lever track
      ...[-1.2, -.4, .4, 1.2].map(x => ({ s: box(.5, .26, .16, .08), pos: [x, .9, -2.2], color: DARK, mat: 'toy' })), { s: S.cyl(.5, .4, .1), pos: [0, -1.3, -2.25], rot: [HALF, 0, 0], color: DARK, mat: 'toy' },
    ], own));
    this.vents = lamp(box(3.6, .1, .7, .04), '#ff7a2c', .4); at(this.vents, 0, 2.5, .95); const v2 = this.vents.clone(); v2.position.z = -.95; this.hull.add(this.vents, v2);
    this.nose = at(new THREE.Group(), 0, -.25, 2.45); this.noseGlow = lamp(S.cyl(.74, .34, .16), '#7a3b2a', 1); this.noseGlow.rotation.x = HALF; this.needle = at(sculpt([{ s: box(.16, .74, .16, .06), pos: [0, .2, 0], color: DARK }]), 0, 0, .2); this.nose.add(this.noseGlow, this.needle); this.hull.add(this.nose);
    this.knob = at(new THREE.Group(), 4.05, 1.3, 0); this.knob.add(sculpt([{ s: box(1, .62, 1.7, .28), color: '#e0483e', mat: 'glaze' }, { s: box(.7, .24, .4, .08), pos: [-.5, 0, 0], color: CHROME, mat: 'metal' }])); this.knobGlow = lamp(box(1.12, .2, 1.82, .1), '#ffd23c', 0); this.knob.add(this.knobGlow); this.hull.add(this.knob);
    this.eyes = eyes(.78, 1.18, { lid: '#aab4c6' }); this.eyes.root.position.set(0, 1.05, 2.02); this.hull.add(this.eyes.root); this.eyes.want = 1; this.eyes.shut = 1;
    this.brows = [-1, 1].map(s => { const m = at(sculpt([{ s: box(1.9, .42, .5, .2), color: '#8c2531', mat: 'glaze' }]), s * 1.2, 2, 2.5); this.hull.add(m); return m; });
    this.legs = [[-2.3, 1.3], [2.3, 1.3], [2.3, -1.3], [-2.3, -1.3]].map(([x, z], i) => { const g = at(sculpt([{ s: S.capsule(.42, .7), pos: [0, .2, 0], color: CHROME, mat: 'metal' }, { s: S.egg(.85, .5, 1.05), pos: [0, -.68, .2], color: BRASS, mat: 'brass' }, { s: S.torus(.44, .14), pos: [0, -.3, 0], color: RED, mat: 'glaze' }], own), x, 1.1, z); g.userData = { x, z, i }; this.root.add(g); return g; });
    // The flex and plug it drags behind it like a tail.
    const wire = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -.6, -1.4), V(.8, -1.5, -2.4), V(-.4, -1.2, -3.6), V(0, -.1, -4.6)]); this.tail = at(sculpt([{ s: new THREE.TubeGeometry(wire, 40, .16, 8), color: DARK }, { s: box(.8, .6, .9, .2), pos: [0, 0, -4.9], color: CREAM, mat: 'glaze' }, ...both([{ s: box(.12, .3, .5, .04), pos: [.22, 0, -5.5], color: BRASS, mat: 'brass' }])]), 0, -1.3, -2.4); this.hull.add(this.tail);
    // Slices stuck in the slots while it is jammed.
    this.stuckToast = [1, -1].map((z, i) => { const m = at(new THREE.Group(), i ? .7 : -.5, 2.9, z * .95); m.add(bread(1.15, false)); m.rotation.z = i ? -.3 : .24; m.visible = false; this.hull.add(m); return m; });
  }
  // World position a little way out from the slots.
  mouthOfSlots(i, out = V()) { return this.hull.localToWorld(out.set(0, 2.6, i % 2 ? -.95 : .95)); }

  // ---- the scenes
  *enter() {
    const G = this.G, side = V(), look = V(), up = V(); G.cam.cut({ time: 5.6, blend: .9, fov: 46, pos: t => { this.dirs(up, side); return a2.copy(this.pos).addScaledVector(side, 18 - t * 1.1).addScaledVector(up, 3.4 + t * .6).addScaledVector(b.crossVectors(up, side), 7 - t * 1.8); }, look: () => look.copy(this.pos).addScaledVector(this.up, 3.6), up: this.up });
    yield 1; this.eyes.want = 0; G.emit('ding', this.pos); yield .5; yield* this.over(.7, k => { this.tilt = Math.sin(k * 40) * .05 * (1 - k); this.squat = -.35 * Math.sin(k * Math.PI); }); this.eyes.angry = 1; this.G.cam.shake(.6); this.G.emit('smash', this.pos); this.G.emit('pop', this.pos); this.puffs(24); this.confetti(12); this.G.fx.shock(this.pos, this.up, '#ffb04a', 16); this.G.fx.confetti(this.mouthOfSlots(0, a), this.up, { n: 50, speed: 14, colors: ['#ffb04a', '#ffe28a', '#e0483e'] }); this.mood('#ffc9a8', '#ffd2a0', 1.05);
    this.G.say('The Toasterrible. It has one setting, and the setting is cross.'); this.bar(); yield .6; yield* this.hop(3.2, .95); this.G.fx.shock(this.pos, this.up, '#ff7a2c', 22); this.confetti(6); this.heat = .5; yield .9; this.hold(false); this.play(this.fight());
    G.after(1.2, () => this.dead || this.say('Bat the hot toast back with {zap}. It hates its own cooking.'));
  }
  *fight() {
    for (;;) {
      const P = PLAN[this.phase]; this.fed = 0; this.heat = .35 + this.phase * .2;
      yield* this.stroll(1.6 + Math.random() * .8); if (this.away()) continue;
      for (let i = 0; i < 2; i++) { yield* this.volley(P); yield* this.stroll(1.8); }
      yield* this.pull(P); yield .8;
    }
  }
  // Walks after the hero around the globe.
  *stroll(secs) { let t = 0; while (t < secs) { t += this.dt; this.speed += (this.goal() - this.speed) * ease(4, this.dt); yield 0; } this.speed = 0; }
  goal() { const near = this.gap(); return PLAN[this.phase].walk * (near < 7 ? .25 : 1); }
  gap() { return Math.acos(clamp(this.hero(a).dot(this.n), -1, 1)) * this.R; }
  hero(out) { return this.globe.toLocal(this.G.p.pos, out).normalize(); }
  // True while the hero is somewhere else entirely; the toaster then just ambles about.
  away() { return this.globe.toLocal(this.G.p.pos, a).length() > this.R + 16; }

  // Tell: it squats and its slots glow. Then hot toast.
  *volley(P) {
    const G = this.G, all = P.pop; if ((this.idle = (this.idle || 0) + 1) > 2) this.hint('Hit the toast with {zap} as it reaches you. Return to sender.', 'Toast coming your way? Good. {zap}. Post it back through the slot.', 'Leave the chrome alone. It is the toast it cannot stand.'); this.G.emit('boil', this.pos); this.say2(); yield* this.over(1.05 - this.phase * .15, k => { this.squat = smooth(k) * .75; this.tilt = Math.sin(k * 60) * .02 * k; this.glow = k; }); G.emit('ding', this.pos); this.glow = 0;
    for (let i = 0; i < all; i++) { const off = all === 1 ? 0 : all === 2 ? (i ? .34 : -.34) : [0, 2.2, -2.2][i]; this.squat = -.5; this.slices.push(this.add(new Slice(G, { boss: this, turn: off, speed: P.fly * this.soft, slot: i }))); G.emit('pop', this.pos); G.cam.shake(.12); this.shove(); yield .22; }
    yield* this.over(.35, k => { this.squat = -.5 * (1 - k); });
  }
  say2() { if (this.phase === 1) this.say('Two slices now. It has found the bagel button.'); if (this.phase === 2) this.say('It has gone past golden and into furious.'); }
  // Popping toast also pops anybody standing on the lid.
  shove() { const p = this.G.p; if (p.ground === this.box || (this.box.d(p.pos.x, p.pos.y, p.pos.z) < .3 && p.pos.clone().sub(this.pos).dot(this.up) > 5)) p.bounce(17); }
  // The lever: a slow, obvious wind-up, then ring waves right round the world.
  *pull(P) {
    const G = this.G; for (let i = 0; i < P.rings; i++) { yield* this.over(i ? .5 : .95, k => { this.leverV = -smooth(k) * .5; this.tilt = smooth(k) * .16; this.squat = -smooth(k) * .4; }); yield* this.over(.12, k => { this.leverV = -.5 + k * 1.5; this.tilt = .16 - k * .2; this.squat = -.4 + k * 1.2; }); G.emit('slam', this.pos); G.cam.shake(.55); this.puffs(18); this.add(new Wave(G, { body: this.globe, map: ballMap(this.R, this.n), from: 3, end: Math.PI * this.R - .6, speed: (7.6 + this.phase * 1.3) * this.soft, color: ['#ffb02e', '#ff9420', '#ff5a24'][this.phase], tall: [.75, .85, 1][this.phase] })); G.fx.shock(this.pos, this.up, '#ffb04a', 12); this.say('Rings. Jump them. Schools charge extra for this sort of thing.'); yield* this.over(.3, k => { this.leverV = 1 - k; this.squat = .8 * (1 - k); this.tilt = -.04 * (1 - k); }); yield .85 - this.phase * .1; }
  }
  // A slice has come home. Enough of them and the works seize up.
  feed() {
    if (this.dead || this.ending) return; const G = this.G, P = PLAN[this.phase]; this.fed++; this.idle = 0; G.p.heal(1); this.flash = .7; G.fx.shock(this.mouthOfSlots(0, a), this.up, '#ffe28a', 7); this.squat = .9; G.emit('hurt', this.pos); G.cam.shake(.3); G.fx.burst(this.mouthOfSlots(0, a), { color: ['#ffb04a', '#ffe28a'], n: 26, speed: 8 }); if (this.jam) return;
    if (this.fed >= P.need) this.play(this.jammed(P.stuck)); else { this.stuckToast[0].visible = true; this.say('One slice in. It takes two.'); }
  }
  *jammed(secs) {
    const G = this.G; this.jam = true; this.felt = 0; this.speed = 0; this.glow = 0; this.eyes.dizzy = 1; this.eyes.angry = 0; for (const t of this.stuckToast) t.visible = true; G.emit('smash', this.pos); this.puffs(20); for (const s of this.slices) if (!s.dead && !s.home) s.crumble(); this.slices = [];
    const s0 = this.squat, l0 = this.leverV; yield* this.over(.45, k => { this.squat = s0 + (1 - s0) * smooth(k); this.leverV = l0 + (-.1 - l0) * k; this.tilt = Math.sin(k * 30) * .06 * (1 - k); }); G.emit('slam', this.pos); this.dial.live = this.knobSpot.live = true;
    this.say('Jammed! Whack its glowing dial, or {jump} and {dash} onto the lever.'); if (G.save.opts.cozy) secs *= 1.5; secs /= this.soft; let t = 0; while (t < secs) { t += this.dt; const late = t > secs - 1.6; this.tilt = Math.sin(t * (late ? 46 : 5)) * (late ? .045 : .03); this.squat = 1 + Math.sin(t * 5) * .05; if (Math.random() < this.dt * 14) G.fx.trail(this.mouthOfSlots(Math.random() * 2 | 0, a), '#8d8496', 1.2); yield 0; }
    this.hint('Next time it jams, run in and whack the dial under the arrow.', 'When its eyes go round, it is your turn. Get in there.'); yield* this.recover(false);
  }
  *recover(hurt) {
    this.jam = false; this.dial.live = this.knobSpot.live = false; this.eyes.dizzy = 0; this.eyes.angry = 1; this.fed = 0; for (const t of this.stuckToast) { if (t.visible) this.G.fx.burst(t.getWorldPosition(a), { color: ['#c98a4e', '#f1c88a'], n: 14, speed: 7 }); t.visible = false; } this.G.emit('pop', this.pos); const p = this.G.p; if (p.pos.distanceTo(this.pos) < 7 && p.mode === 'walk') { a.copy(p.pos).sub(this.pos); a.addScaledVector(p.up, -a.dot(p.up)).normalize(); p.leave(); p.vel.copy(a).multiplyScalar(11).addScaledVector(p.up, 8); p.inv = Math.max(p.inv, .8); } // a friendly shove, so nobody is stood on
    yield* this.hop(hurt ? 2.4 : 1.2, hurt ? .9 : .6); this.puffs(16); this.G.cam.shake(.35); if (!hurt) this.play(this.fight());
  }
  *hop(h, secs) { const s0 = this.squat; yield* this.over(secs, k => { this.lift = Math.sin(k * Math.PI) * h; this.squat = s0 * (1 - k); }); this.lift = 0; this.squat = 0; this.G.emit('slam', this.pos); this.G.cam.shake(.4); this.puffs(14); }

  // ---- being hit
  hit(i) {
    if (!this.awake || this.ending) return this.box.d(i.at.x, i.at.y, i.at.z) < i.r + .1; if (i.from === this) return false; const G = this.G;
    if (this.jam) { const s = this.reached(i, i.kind === 'slam' ? 1.2 : .7); if (s) { if (this.sore > 0) return true; this.sore = .22; const n = Math.min(3 - this.felt, i.kind === 'slam' || i.kind === 'mega' || i.kind === 'roll' ? 3 : i.dmg >= 2 ? 2 : 1); if (n <= 0) return true; G.emit('whack', this.pos); G.emit('ding', this.pos); this.squat = 1.5; this.blow(s.heart(c), n, this.hp - n <= this.floors[this.phase]); G.fx.burst(s.heart(a), { color: ['#ffe28a', '#ff9a5a', '#fff6d8'], n: 22 + n * 8, speed: 9 }); G.spill(s.heart(a), this.up, 2 + n); this.felt += n; if (this.harm(n)) this.beaten(); else if (this.felt >= 3) this.play(this.shrug()); return true; } }
    if (this.box.d(i.at.x, i.at.y, i.at.z) > i.r + .15) return false; if (i.kind !== 'boom') { G.emit('ding', i.at); G.fx.burst(i.at, { color: '#dfe7f2', n: 6, speed: 5, size: .3 }); this.tinks = (this.tinks || 0) + 1; if (this.tinks > 3) this.say('Chrome. Everything slides off. Send its toast back instead.'); } return true;
  }
  *shrug() { yield* this.recover(true); this.play(this.fight()); }
  beaten() { if (this.hp <= 0) { this.ending = true; this.sweep(); this.play(this.finale()); } else this.play(this.temper()); }
  // Between phases it loses its temper: the metal reddens and it stamps.
  *temper() { this.jam = false; yield* this.recover(true); this.G.say(this.phase === 1 ? 'You have upset it. Well done.' : 'It is overheating. Stand back, but not too far back.'); this.heat = .5 + this.phase * .25; const hot = this.phase === 2; this.mood(hot ? '#ff8a78' : '#ffc0a8', hot ? '#ff8f62' : '#ffc890', hot ? .92 : 1); this.G.emit('boil', this.pos);
    yield* this.close(hot ? 3 : 2.5, { side: 12, up: 7, swing: hot ? -13 : 12, over: this.up }, (k, dt) => { this.tilt = Math.sin(k * 90) * .07 * k; this.glow = k * 1.4; this.squat = Math.sin(k * 60) * .12 + k * .5; this.leverV = Math.sin(k * 70) * .4 * k; for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) this.G.fx.steam(this.mouthOfSlots(i, a), this.up, hot ? '#ffb090' : '#e8d8e0', 2.2); if (hot && Math.random() < dt * 60) this.G.fx.add(this.mouthOfSlots(Math.random() * 2 | 0, a), b.copy(this.up).multiplyScalar(9 + Math.random() * 6), ['#ffe28a', '#ff7a2c', '#ff4a2a'], 1.6, .8); });
    this.G.emit('pop', this.pos); this.G.cam.shake(.6); this.confetti(hot ? 14 : 8); this.G.fx.shock(this.pos, this.up, '#ff7a2c', 18); this.glow = 0; this.leverV = 0; this.play(this.pullFirst()); }
  *pullFirst() { yield* this.pull(PLAN[this.phase]); yield .5; this.play(this.fight()); }
  // The end: it boils over, goes up on a column of toast, once round its world, and bursts into breakfast.
  *finale() {
    const G = this.G, up = V(), side = V(), look = V(), eye = V(); this.jam = false; this.dial.live = this.knobSpot.live = false; this.mood(); this.eyes.dizzy = 1; for (const t of this.stuckToast) t.visible = true; G.ui.boss(this.name, 0); this.hold(true); this.dirs(up, side); up.copy(this.up); eye.copy(this.pos).addScaledVector(up, 10).addScaledVector(side, 26); look.copy(this.pos); const start = this.pos.clone();
    G.cam.cut({ pos: () => eye, look: () => look.lerp(a.copy(this.pos).addScaledVector(up, 3), .12), up, blend: .8, fov: 52 }); G.slow = .5; G.emit('smash', this.pos); yield .5; G.slow = 1;
    yield* this.over(1.7, k => { this.heat = .8 + k; this.glow = 1; this.tilt = Math.sin(k * 90) * .09 * k; this.squat = 1 - k * .2; if (Math.random() < .3) G.fx.trail(this.mouthOfSlots(Math.random() * 2 | 0, a), '#ffb04a', 1.6); }); G.emit('launch', this.pos); G.cam.shake(.9); this.puffs(40);
    const n0 = this.n.clone(), axis = V().crossVectors(this.n, this.f).normalize(); let last = 0; this.squat = -.3; for (const t of this.stuckToast) t.visible = false;
    yield* this.over(3.1, k => { const e = smooth(k); this.lift = 9 * Math.sin(Math.min(1, k * 1.25) * HALF) + 13 * Math.max(0, k - .75) * 4; this.n.copy(n0).applyAxisAngle(axis, e * Math.PI * 2); this.f.crossVectors(axis, this.n).normalize(); this.roll = k * 14; for (let i = 0; i < 3; i++) G.fx.add(a.copy(this.pos).addScaledVector(this.up, .5), b.copy(this.up).multiplyScalar(-9).add(c.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(5)), ['#ffe28a', '#ff9a3c', '#ff5a3a'], 1.5, .8); if (k - last > .05) { last = k; this.confetti(1); } });
    G.freeze(.12); G.cam.shake(1); G.emit('smash'); G.emit('win'); a.copy(this.pos).addScaledVector(this.up, 3); for (const [col, n, s] of [['#fff6d8', 90, 26], ['#ffb04a', 120, 18], ['#c93a45', 80, 12]]) G.fx.burst(a, { color: col, n, speed: s, size: 1.6, life: 1.6 }); this.confetti(34); this.root.visible = false; this.shell.setEnabled(false); G.spill(this.G.p.heart(b), G.p.up, 40);
    // What is left: a perfectly ordinary toaster.
    const small = this.small = new THREE.Group(); small.add(this.keepsake()); G.scene.add(small); const from = this.pos.clone().addScaledVector(up, 6), land = start.clone(); yield* this.over(1.7, k => { small.position.copy(from).lerp(land, smooth(k)).addScaledVector(up, Math.sin(k * Math.PI) * 5); small.quaternion.copy(basis(up, side, q)); small.rotateX((1 - k) * 12); }); small.position.copy(land); small.quaternion.copy(basis(up, side, q)); G.emit('ding', small.position); G.fx.burst(small.position, { color: '#ffe28a', n: 20 }); G.say('And it still only browns one side.');
    yield 1.6; G.cam.cut(null); this.hold(false); this.finish(land.addScaledVector(side, 2.6), up.clone(), this.globe.dynamic ? this.globe : null);
  }
  keepsake() { return sculpt([{ s: S.box(1, .7, .6, .18), pos: [0, .5, 0], color: CHROME, mat: 'metal' }, ...both([{ s: S.box(.16, .74, .64, .08), pos: [.5, .5, 0], color: RED, mat: 'glaze' }]), { s: S.box(.7, .06, .3, .03), pos: [0, .86, 0], color: DARK }, { s: S.box(.6, .5, .1, .05), pos: [0, 1, 0], color: '#d59a52', mat: 'crumb' }, { s: S.cyl(.1, .1, .03), pos: [0, .42, .32], rot: [HALF, 0, 0], color: '#ff8a3a', mat: 'glow' }]); }
  confetti(n) { for (let i = 0; i < n; i++) this.add(new Crumb(this.G, { pos: this.pos.clone().addScaledVector(this.up, 3), globe: this.globe, R: this.R })); }
  puffs(n) { for (let i = 0; i < n; i++) this.G.fx.ring(a.copy(this.pos), this.up, i / n, 9, '#e8d8c8', 1.1); }

  // ---- every step
  dirs(up, side) { up.copy(this.n).transformDirection(this.globe.group.matrixWorld); side.copy(this.f).transformDirection(this.globe.group.matrixWorld); }
  update(dt) {
    this.time += dt; this.sore = (this.sore || 0) - dt; if (this.awake) this.run(dt); if (this.dead) return; if (!this.awake) this.doze(dt); this.walk(dt); this.place(dt);
    const p = this.G.p; if (this.awake && !this.ending) { this.watch(a.copy(this.pos)); this.view.o.dist = this.away() ? undefined : 12.5; if (!this.jam && p.mode === 'walk' && p.ground !== this.box) { p.heart(a); if (this.box.d(a.x, a.y, a.z) < .75 && p.climb() < 6) this.boing(p); } }
  }
  // Bumping into it only bounces you off. The first boss of the game should be scary to look at, not to touch.
  boing(p) { a.copy(p.pos).sub(this.pos).addScaledVector(p.up, -a.dot(p.up)); if (a.lengthSq() < .01) a.copy(p.fwd).negate(); a.normalize(); p.leave(); p.vel.copy(a).multiplyScalar(12).addScaledVector(p.up, 6.5); p.stretch = -.8; this.wobT = .5; this.G.emit('bounce', this.pos); this.G.cam.shake(.15); this.G.fx.burst(p.heart(b), { color: ['#dfe7f2', '#ffe28a'], n: 14, speed: 6 }); if ((this.boings = (this.boings || 0) + 1) > 2) this.hint('Chrome. Everything slides off, including you. Use its own toast.', 'It does not like being leant on. Nobody does.'); }
  doze(dt) { this.squat = .7 + Math.sin(this.time * 1.6) * .12; if ((this.sleepT -= dt) < 0) { this.sleepT = 2.6; this.G.fx.trail(this.mouthOfSlots(0, a), '#d8ccff', 1.4); } }
  walk(dt) {
    if (this.speed > .05 && !this.jam) { this.hero(a); b.copy(a).addScaledVector(this.n, -a.dot(this.n)); if (b.lengthSq() > 1e-4) { b.normalize(); if (b.dot(this.f) < -.98) b.addScaledVector(c.crossVectors(this.n, this.f), .3).normalize(); this.f.lerp(b, ease(2.6 + this.phase, dt)); this.f.addScaledVector(this.n, -this.f.dot(this.n)).normalize(); } const k = this.speed * dt / this.R; c.crossVectors(this.n, this.f).normalize(); this.n.applyAxisAngle(c, k).normalize(); this.f.crossVectors(c, this.n).normalize(); this.step += this.speed * dt; }
    else if (this.awake && !this.jam && !this.ending) { this.hero(a); b.copy(a).addScaledVector(this.n, -a.dot(this.n)); if (b.lengthSq() > 1e-4) { this.f.lerp(b.normalize(), ease(3, dt)); this.f.addScaledVector(this.n, -this.f.dot(this.n)).normalize(); } }
  }
  place(dt) {
    const M = this.globe.group.matrixWorld; this.dirs(this.up, d); this.pos.copy(this.n).multiplyScalar(this.R + this.lift - .15).applyMatrix4(M); basis(this.up, d, q); this.root.position.copy(this.pos); this.root.quaternion.copy(q); if (this.roll) this.root.rotateX(this.roll);
    this.shell.group.position.copy(this.pos).addScaledVector(this.up, -this.squat * 1.05); this.shell.group.quaternion.copy(q);
    const w = this.step * 1.5, going = Math.min(1, this.speed / 2), sway = Math.sin(w) * going; this.hull.position.set(sway * .25, 3.4 - this.squat * 1.05 + Math.abs(Math.cos(w)) * .22 * going, 0); this.hull.rotation.set(-this.tilt * .6, 0, sway * .07 + this.tilt); const s = clamp(this.squat, -.6, 1.2); this.hull.scale.set(1 + s * .06, 1 - s * .1, 1 + s * .06);
    for (const L of this.legs) { const u = L.userData, ph = w + (u.i % 2) * Math.PI, up = Math.max(0, Math.sin(ph)) * going; L.position.set(u.x * (1 + s * .16), 1.1 + up * .55, u.z * (1 + s * .16) + Math.cos(ph) * .5 * going); L.rotation.set(-up * .5, 0, (u.x > 0 ? 1 : -1) * Math.max(0, s) * .35); }
    if (this.speed > .5) { const n = Math.floor(w / Math.PI); if (n !== this.foot) { this.foot = n; this.G.emit('step', this.pos); if (this.gap() < 12) this.G.cam.shake(.1); } }
    this.lever += (this.leverV - this.lever) * ease(40, dt); this.knob.position.y = 1.3 - clamp(this.lever, -.6, 1) * 2.1; this.tail.rotation.set(Math.sin(this.time * 2.2) * .12, Math.sin(this.time * 1.7) * .4 - sway * .3, 0); this.needle.rotation.z = 1.9 - this.heat * 2.6 + Math.sin(this.time * 30) * .05 * this.heat;
    this.eyes.root.rotation.set(0, 0, 0); this.eyes.update(dt, this.awake ? this.G.p.heart(c) : null); this.brows.forEach((m, i) => { const s1 = i ? 1 : -1, an = this.eyes.angry; m.position.y += ((this.eyes.dizzy ? 2.35 : 2.02 - an * .12) - m.position.y) * ease(10, dt); m.rotation.z += (s1 * (this.eyes.dizzy ? -.35 : an * .34) - m.rotation.z) * ease(10, dt); });
    if (this.awake && this.phase === 2 && !this.ending && Math.random() < dt * 22) this.G.fx.add(this.mouthOfSlots(Math.random() * 2 | 0, a), b.copy(this.up).multiplyScalar(5 + Math.random() * 4), ['#ffe28a', '#ff7a2c', '#ff4a2a'], 1.1, .6);
    this.lampLight.intensity += ((this.awake ? 60 : 14) - this.lampLight.intensity) * ease(3, dt);
    // heat, flashes and the parts that say "hit me"
    this.flash = Math.max(0, this.flash - dt * 3.5); const g = this.glow || 0, pulse = .5 + .5 * Math.sin(this.time * 9); this.warm = (this.warm || 0) + ((this.heat - .3) - (this.warm || 0)) * ease(2, dt); this.metal.emissive?.set('#ff3a12').multiplyScalar(Math.max(0, this.warm) * .55 * (.8 + .2 * Math.sin(this.time * 6)) + this.flash * .9);
    this.vents.glow('#ff7a2c', .35 + g * 2.4 + this.heat * .5); if (this.jam) { this.noseGlow.glow('#ffd23c', .9 + pulse * 1.5); this.knobGlow.glow('#ffd23c', .9 + pulse * 1.5); this.nose.scale.setScalar(1 + pulse * .16); } else { this.noseGlow.glow(this.heat > .7 ? '#ff5a2c' : '#e08a3c', .7 + g); this.knobGlow.glow('#ffd23c', this.lever < -.1 ? 1.6 : 0); this.nose.scale.setScalar(1); }
  }
  remove() { this.shell.remove(); if (this.small) this.G.space.root.add(this.small); this.metal.dispose(); super.remove(); }
}
const a2 = V();

// ---- toast -----------------------------------------------------------------
let BREAD = {}; // shared shapes, made once
function bread(k, hot) { // a slice lying flat, crust round the edge
  const key = hot ? 'hot' : 'cold'; if (!BREAD[key]) { const crust = hot ? '#d9742c' : '#a8652f', crumb = hot ? '#ffcf7a' : '#e6b26a'; BREAD[key] = sculpt([{ s: S.box(2.4, 2, .56, .24), pos: [0, -.15, 0], color: crust, mat: 'crumb' }, ...both([{ s: S.cyl(.68, .56, .2), pos: [.6, .82, 0], rot: [HALF, 0, 0], color: crust, mat: 'crumb' }]), { s: S.box(1.4, .8, .56, .2), pos: [0, .9, 0], color: crust, mat: 'crumb' }, { s: S.box(1.96, 1.9, .64, .2), pos: [0, .02, 0], color: crumb, mat: hot ? 'glow' : 'crumb' }]); BREAD[key].traverse(m => { if (m.geometry) m.geometry.userData.shared = true; }); }
  const g = BREAD[key].clone(); g.scale.setScalar(k); return g;
}
// A hot slice: arcs out of the slots, then skims right round the planet at shin height. Any blow sends it home.
class Slice extends Actor {
  constructor(G, o) {
    super(G, { r: 1.35, foe: true }); const B = o.boss; this.boss = B; this.speed = o.speed; this.slot = o.slot; this.home = false; this.d = 0; this.n = B.n.clone(); this.f = B.f.clone().applyAxisAngle(B.n, o.turn); this.alt = 7; this.climb = 5; this.spinA = 0; this.m = bread(1.15, true); this.m.rotation.x = HALF; this.pivot = new THREE.Group(); this.pivot.add(this.m); this.root.add(this.pivot); this.far = 2 * Math.PI * B.R * 1.35; this.update(0);
  }
  heart(out = V()) { return out.copy(this.pos); }
  update(dt) {
    const G = this.G, B = this.boss; this.time += dt; if (this.home) return this.fly(dt); this.climb -= 26 * dt; this.alt = Math.max(.72, this.alt + this.climb * dt); if (this.alt <= .72 && this.climb < 0) { if (this.climb < -8) { G.emit('land', this.pos); G.fx.puff(this.pos, this.up, '#ffcf7a'); } this.climb = 0; }
    const k = this.speed * dt / B.R; c.crossVectors(this.n, this.f).normalize(); this.n.applyAxisAngle(c, k).normalize(); this.f.crossVectors(c, this.n).normalize(); this.d += this.speed * dt; const M = B.globe.group.matrixWorld; this.pos.copy(this.n).multiplyScalar(B.R + this.alt).applyMatrix4(M); this.up.copy(this.n).transformDirection(M); d.copy(this.f).transformDirection(M); basis(this.up, d, this.root.quaternion); this.root.position.copy(this.pos); this.spinA += dt * 7; this.pivot.rotation.set(Math.sin(this.time * 9) * .08, this.spinA, 0);
    if (Math.random() < dt * 40) G.fx.trail(this.pos, Math.random() < .5 ? '#ffb04a' : '#ff7a2c', .9); this.warn(d); if (this.d > this.far) this.crumble();
  }
  // Toast coming up behind you puts a pulsing ring under your feet.
  warn(dir) { const p = this.G.p; a.copy(p.pos).sub(this.pos); const l = a.length(); if (l > 13 || l < 2 || a.dot(dir) < l * .8 || a.dot(p.fwd) < 0) return; if ((this.beep = (this.beep || 0) - this.boss.dt) < 0) { this.beep = .16 + l * .016; for (let i = 0; i < 14; i++) this.G.fx.ring(p.pos, p.up, i / 14, 3, '#ff7a2c', .6); this.G.emit('button', this.pos); } }
  touch(p) { if (this.home || this.alt > 2.4) return; a.copy(p.pos).sub(this.pos); if (a.dot(p.up) > .15 || a.length() > 1.55) { return; } if (p.hurt(this.pos)) this.crumble(); }
  hit(i) {
    if (this.home) return false; if (i.kind === 'boom' && !this.boss.awake) return false; const G = this.G; this.home = true; this.foe = this.target = false; this.t = 0; this.from = this.pos.clone(); G.emit('whack', this.pos); G.freeze(.04); G.fx.burst(this.pos, { color: ['#ffe28a', '#ff9a5a'], n: 20, speed: 8 }); return true;
  }
  // Homeward: a high arc back into the slot it came from.
  fly(dt) { const B = this.boss, T = clamp(this.from.distanceTo(B.pos) / 26, .55, 1.15); this.t += dt / T; const t = Math.min(1, this.t), e = B.mouthOfSlots(this.slot, a); b.copy(this.from).sub(B.globe.toWorld([0, 0, 0], c)).normalize(); d.copy(this.from).add(e).multiplyScalar(.5).addScaledVector(b.add(B.up), 7); const u = 1 - t; this.pos.set(0, 0, 0).addScaledVector(this.from, u * u).addScaledVector(d, 2 * u * t).addScaledVector(e, t * t); this.root.position.copy(this.pos); this.pivot.rotation.x += dt * 16; this.G.fx.trail(this.pos, '#ffe28a', 1.1); if (t >= 1) { this.remove(); B.feed(); } }
  crumble() { this.G.fx.burst(this.pos, { color: ['#c98a4e', '#ffcf7a'], n: 18, speed: 6 }); this.G.emit('pop', this.pos); this.remove(); }
}
// Bits of breakfast thrown out by the finale. They fall back to the planet and shrink away.
class Crumb extends Actor {
  constructor(G, o) { super(G, { ...o, r: .1 }); this.c = o.globe.toWorld([0, 0, 0]); this.R = o.R; this.life = 2.5 + Math.random() * 1.5; this.v = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(8 + Math.random() * 12); this.w = V(Math.random(), Math.random(), Math.random()).multiplyScalar(8); this.k = .5 + Math.random() * .9; this.root.add(bread(1, false)); }
  update(dt) { this.time += dt; a.copy(this.pos).sub(this.c); const r = a.length(); a.divideScalar(r); this.v.addScaledVector(a, -20 * dt); if (r < this.R + .4 && this.v.dot(a) < 0) { this.v.reflect(a).multiplyScalar(.5); } this.pos.addScaledVector(this.v, dt); this.root.position.copy(this.pos); this.root.rotation.x += this.w.x * dt; this.root.rotation.y += this.w.y * dt; this.root.scale.setScalar(this.k * clamp(this.life - this.time, 0, 1)); if (this.time > this.life) this.remove(); }
}
