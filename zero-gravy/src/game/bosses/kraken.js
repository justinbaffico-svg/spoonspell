// The Rinse Kraken: hoses, spray arms and a sieve hat, living at the hub of a turning dishwasher drum.
// Phase 1: hoses slap down along the floor and stick; hit the glowing coupling to cut one.
// Phase 2: plates come rolling round the drum; flip or bat them up into its face.
// Phase 3: the drum races and reverses. Cut a hose and it loses its grip, falls, and shows its plug.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { Actor, basis } from '../actor.js';
import { Boss, Hose, sculpt, both, lamp, eyes, at, V, ease, clamp, smooth } from './kit.js';

const a = V(), b = V(), c = V(), d = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), HALF = Math.PI / 2, TAU = Math.PI * 2;
const CORAL = '#ff6a4a', CREAM = '#fff0d2', STEEL = '#cfdbe6', BRASS = '#e9b04a', DARK = '#1d2440', SUN = '#ffc53d', AQUA = '#8fe9ff';
const wrap = x => { x %= TAU; return x > Math.PI ? x - TAU : x < -Math.PI ? x + TAU : x; };

export class Kraken extends Boss {
  constructor(G, o) {
    super(G, o, { name: 'The Rinse Kraken', r: 60, max: 12, floors: [9, 6, 0] }); const B = this.drum = o.body; this.R = o.radius || 16; this.L = o.length || 26; this.side = o.side || 1; this.axis = o.axis === 'y' ? V(0, 1, 0) : V(0, 0, 1); this.ax = o.axis === 'y' ? V(0, 0, 1) : V(1, 0, 0);
    this.x0 = B.dirToWorld(this.ax); this.rate = 0; this.goalRate = .1; this.psi = 0; this.phi = -HALF; this.reach = 0; this.down = 0; this.wob = 0; this.arms = []; this.plates = 0; this.gone = 0; this.spinOut = 0; this.sore = 0;
    this.build(); this.pose(0); for (const h of this.hoses) { this.idle(h); h.hose.jump(); }
    // Solid stand-ins, switched on only while something is lying on the floor.
    const body = () => { const s = G.space.body({ parent: B, dynamic: true }); s.unsafe = true; return s; }; this.logs = [0, 1].map(() => { const s = body(); s.add(S.capsule(.55, this.L - 8), { rot: [HALF, 0, 0], visible: false, cam: false }); s.setEnabled(false); return s; }); this.lump = body(); this.lump.add(S.sphere(2.5), { visible: false, cam: false }); this.lump.setEnabled(false);
    this.frame(S.sphere(this.L), { dist: 12, pitch: .03, fov: 66, lift: 3.2, upRate: 4 }, B.inv); this.view.o.dist = undefined; this.update(0);
  }
  build() {
    const root = this.root, head = this.head = new THREE.Group(), body = this.bulb = new THREE.Group(); root.add(head); head.add(body);
    // Head: a rubbery bulb, a scrubbing-brush moustache, a brass tap for a nose.
    body.add(sculpt([
      { s: S.egg(3, 3.1, 2.8), pos: [0, .2, 0], color: CORAL, mat: 'glaze' }, { s: S.egg(2.3, 1.7, 2.2), pos: [0, -1.9, .1], color: '#ff8a5e', mat: 'glaze' }, { s: S.torus(1.95, .3), pos: [0, -2.75, 0], color: BRASS, mat: 'brass' },
      ...both([{ s: S.sphere(.5), pos: [2.3, -.7, 1.5], color: '#ffa98e', mat: 'glaze' }, { s: S.sphere(.32), pos: [2.62, .1, 1.05], color: '#ffb8a0', mat: 'glaze' }, { s: S.sphere(.24), pos: [2.2, -1.4, 1.5], color: '#ffb8a0', mat: 'glaze' }]),
      { s: S.box(3.3, .5, .9, .2), pos: [0, -.62, 2.75], color: '#8a5a34', mat: 'wood' }, ...Array.from({ length: 11 }, (_, i) => ({ s: S.box(.24, .8, .62, .08), pos: [(i - 5) * .29, -1.14 - Math.abs(i - 5) * -.03, 2.82], rot: [0, 0, (i - 5) * .05], color: i % 2 ? CREAM : '#f5d9a8' })),
      { s: S.cyl(.34, 1.1, .1), pos: [0, .1, 3.1], rot: [HALF, 0, 0], color: BRASS, mat: 'brass' }, { s: S.capsule(.3, .5), pos: [0, -.12, 3.6], color: BRASS, mat: 'brass' }, { s: S.box(1.3, .2, .3, .1), pos: [0, .52, 3.15], color: BRASS, mat: 'brass' }, ...both([{ s: S.sphere(.22), pos: [.66, .52, 3.15], color: '#4fb0e8', mat: 'glaze' }]), { s: S.cyl(.12, .4, .05), pos: [0, .35, 3.15], color: BRASS, mat: 'brass' },
    ]));
    // The sieve hat, with real holes painted in, worn at an angle.
    const holes = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 9 + r * 5; i++) { const el = 1.25 - r * .27, az = i / (9 + r * 5) * TAU + r * .4; holes.push({ s: S.cyl(.13, .12, .04), pos: [Math.cos(el) * Math.cos(az) * 2.86, Math.sin(el) * 2.86, Math.cos(el) * Math.sin(az) * 2.86], rot: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))), color: DARK }); }
    this.hat = at(new THREE.Group(), 0, 1.15, -.2); this.hat.add(sculpt([{ s: S.bowl(2.72, .24, 0), rot: [Math.PI, 0, 0], color: STEEL, mat: 'metal' }, { s: S.torus(2.85, .2), color: STEEL, mat: 'metal' }, { s: S.cyl(.5, .3, .1), pos: [0, 2.8, 0], color: STEEL, mat: 'metal' }, ...both([{ s: S.torus(.62, .15), pos: [3.35, .05, 0], color: '#e0483e', mat: 'glaze' }]), ...holes])); this.hat.rotation.set(-.2, 0, .14); body.add(this.hat);
    this.eyes = eyes(.95, 1.12, { lid: '#e2492f', iris: '#143a5a' }); this.eyes.root.position.set(0, 1, 2.15); body.add(this.eyes.root); this.eyes.want = 1; this.eyes.shut = 1;
    // The plug that ends it all. Tucked under the chin until it falls over.
    this.plug = at(new THREE.Group(), 0, -1.75, 2.35); this.plugGlow = lamp(S.cyl(.72, .4, .16), SUN, .6); this.plugGlow.rotation.x = HALF; this.plug.add(sculpt([{ s: S.torus(.78, .16), rot: [HALF, 0, 0], color: STEEL, mat: 'metal' }, { s: S.torus(.3, .08), pos: [0, 0, .34], color: STEEL, mat: 'metal' }]), this.plugGlow); body.add(this.plug); this.plugSpot = this.spot(this.plug, 1.2, { big: true });
    // Six hoses, each with its own fitting.
    const tips = [() => [{ s: S.cone(.9, .45, .8), pos: [0, .2, 0], color: '#4fb0e8', mat: 'glaze' }], () => [{ s: S.box(1.5, .5, .9, .16), pos: [0, .2, 0], color: '#8a5a34', mat: 'wood' }, { s: S.box(1.3, .5, .7, .1), pos: [0, .6, 0], color: CREAM }], () => [{ s: S.cone(.35, .95, .8), pos: [0, .3, 0], color: BRASS, mat: 'brass' }, { s: S.cyl(.8, .1, .04), pos: [0, .72, 0], color: DARK }]], stripes = [[CORAL, CREAM], [SUN, CREAM], ['#4fb0e8', CREAM]];
    this.hoses = Array.from({ length: 6 }, (_, i) => { const hose = new Hose({ r: .62, colors: stripes[i % 3], tip: sculpt(tips[i % 3]()) }); root.add(hose.root); const ring = new THREE.Group(), glow = lamp(S.torus(.86, .26), SUN, 0); glow.rotation.x = HALF; ring.add(glow, sculpt([{ s: S.torus(.72, .16), pos: [0, 0, .3], rot: [HALF, 0, 0], color: BRASS, mat: 'brass' }, { s: S.torus(.72, .16), pos: [0, 0, -.3], rot: [HALF, 0, 0], color: BRASS, mat: 'brass' }])); ring.visible = false; root.add(ring); const h = { i, hose, ring, glow, state: 'idle', t: i * 1.3, hp: 2, spot: this.spot(ring, 1.1) }; h.spot.hose = h; return h; });
    // The warning strip a hose is about to land on.
    this.strips = [0, 1].map(() => { const s = lamp(S.box(2.7, .1, this.L - 5, .05), CORAL, .8); s.material.transparent = true; s.material.opacity = 0; s.visible = false; root.add(s); return s; });
    at(this.glowLamp('#fff0dc', 40), 0, 0, 0); head.add(this.lampLight); this.lampLight.position.set(0, 4, 10);
  }
  // ---- places. Everything is worked out in "hub space": x and y across the drum, z along it, not turning.
  put(out, angle, height, z) { const r = this.R - height; return out.set(Math.cos(angle) * r, Math.sin(angle) * r, z); }
  pose(dt) {
    const B = this.drum, M = B.group.matrixWorld; a.copy(this.axis).transformDirection(M); this.x0.addScaledVector(a, -this.x0.dot(a)).normalize(); b.crossVectors(a, this.x0); m.makeBasis(this.x0, b, a); this.root.position.setFromMatrixPosition(M); this.root.quaternion.setFromRotationMatrix(m); this.root.updateMatrixWorld(); c.copy(this.ax).transformDirection(M); this.psi = Math.atan2(c.dot(b), c.dot(this.x0));
    const p = this.G.p; if (!p) return; const h = this.hl = this.root.worldToLocal((this.hl || V()).copy(p.pos)); this.heroA = Math.atan2(h.y, h.x); this.heroH = this.R - Math.hypot(h.x, h.y);
  }
  // Turns the drum. The level only has to give the drum an update().
  take() { if (this.o.drives === false) return; const B = this.drum; B.dynamic = true; B.update = (b0, t, dt) => { this.rate += (this.goalRate - this.rate) * ease(1.1, dt); B.group.rotateOnAxis(this.axis, this.rate * dt); }; }
  here() { return this.hl && this.heroH < this.R && Math.abs(this.hl.z) < this.L / 2 + 3; }

  // ---- scenes
  *enter() {
    const G = this.G, look = V(), pos = V(), up = V(); this.take(); G.cam.cut({ time: 6, blend: .9, fov: 56, pos: t => this.root.localToWorld(this.put(pos, this.heroA, 4 + t * .5, (this.hl?.z ?? 0) - this.side * (3 - t * .5))), look: () => this.head.getWorldPosition(look), up: up.copy(G.p.up) });
    yield .6; G.emit('boil', this.pos); yield* this.over(1.1, k => { this.reach = smooth(k); if (Math.random() < .5) this.spray(this.hoses[Math.random() * 6 | 0].hose.tip); }); this.eyes.want = 0; yield .5; this.eyes.angry = 1; G.cam.shake(.8); G.emit('splash', this.pos); G.emit('smash', this.pos); this.wob = 1.6; for (const h of this.hoses) this.spray(h.hose.tip, 26); this.jets(60); G.view.post.warp(.8); G.fx.shock(this.pos, V().copy(G.p.up), AQUA, 14); this.rate = -1.1; this.bar(); G.say('The Rinse Kraken. Eight arms, by its count. It was never good at sums.'); yield 2.6; this.hold(false); yield .6; this.play(this.fight());
  }
  *fight() {
    for (;;) {
      if (!this.here()) { yield .5; continue; } const f = this.phase;
      if (f === 0) { this.goalRate = .1; yield* this.slap(1); yield .8; if (this.hp < 11) { yield* this.sweepArms(1); yield .6; } }
      else if (f === 1) { this.goalRate = -.16; this.served = false; yield* this.roll(2 + (Math.random() < .5 ? 1 : 0)); yield 1.6; if (!this.served) this.hint('A plate is a very large button. Press {zap} when one rolls at you.', 'Face the plate, then {zap}. It goes back up faster than it came down.'); yield* this.sweepArms(1); yield .5; }
      else { this.goalRate = this.goalRate > 0 ? -.3 : .3; G_say(this, 'It has changed its mind about which way is round.'); this.G.emit('gate', this.pos); this.G.cam.shake(.35); yield .8; yield* this.sweepArms(2); yield .5; yield* this.slap(2); yield .8; }
    }
  }

  // Attack 1: hoses. A strip lights up under the hero, the hose rears, slaps, and is stuck for a while.
  free() { return this.hoses.filter(h => h.state === 'idle'); }
  *slap(n) {
    const G = this.G, used = []; for (let i = 0; i < n; i++) {
      const h = this.free()[0]; if (!h) break; used.push(h); const strip = this.strips[i], log = this.logs[i]; h.state = 'rear'; h.a = this.heroA - this.psi + this.rate * .3; h.z = clamp(this.hl.z, -this.L / 2 + 5, this.L / 2 - 5); h.log = log; h.strip = strip; strip.visible = true; G.emit('charged', this.pos); this.say('Mind the bright stripe. A hose is about to have opinions.');
      yield* this.over((1.2 - this.phase * .1) / this.soft, k => { if (k < .55) h.a += clamp(wrap(this.heroA - this.psi - h.a), -1, 1) * ease(5, this.dt); strip.material.opacity = .2 + .5 * smooth(k) + .2 * Math.sin(k * 40); });
      h.state = 'down'; yield .11; G.emit('slam', this.pos); G.cam.shake(.55); strip.visible = false; for (let j = 0; j < 26; j++) { this.put(a, h.a + this.psi, .4, (j / 25 - .5) * (this.L - 6)); this.root.localToWorld(a); G.fx.burst(a, { color: [AQUA, '#ffffff'], n: 2, speed: 6, size: .8 }); }
      const off = Math.abs(wrap(this.heroA - this.psi - h.a)) * this.R; if (off < 1.55 && this.heroH < 2.2 && this.here()) G.p.hurt(this.root.localToWorld(this.put(a, h.a + this.psi + (this.heroA - this.psi > h.a ? -.05 : .05), 0, this.hl.z)));
      this.lay(log, h); h.state = 'stuck'; h.hp = 2; h.left = (5 - this.phase * .4) / this.soft; G.fx.shock(this.root.localToWorld(this.put(a, h.a + this.psi, .1, h.z)), G.p.up, AQUA, 8); h.ring.visible = true; h.spot.live = true; this.say('It is stuck to the floor! Hit the glowing joint.'); yield .5;
    }
    if (G.save.opts.cozy) for (const h of used) h.left *= 1.6; while (used.some(h => h.state === 'stuck')) { for (const h of used) if (h.state === 'stuck' && (h.left -= this.dt) < 0) { this.letGo(h); this.hint('It peeled itself off. Hit the joint under the arrow while it is stuck.', 'Two good whacks on the glowing ring. That is all it takes.', 'Let it miss you. Then hit it. That is the whole of the syllabus.'); } yield 0; }
  }
  lay(log, h) { this.put(a, h.a, .55, 0); this.toDrum(a, log.group.position); b.copy(this.axis); log.group.quaternion.setFromUnitVectors(V(0, 0, 1), b); log.place(); log.setEnabled(true); }
  // Hub-like coordinates that turn with the drum, turned into the drum body's own space.
  toDrum(v, out) { return this.o.axis === 'y' ? out.set(v.y, v.z, v.x) : out.copy(v); }
  letGo(h) { h.state = 'idle'; h.ring.visible = false; h.spot.live = false; h.log.setEnabled(false); this.G.emit('pop', this.pos); }
  cut(h) { const G = this.G; h.log.setEnabled(false); h.ring.visible = false; h.spot.live = false; h.state = 'cut'; h.t = 0; h.ring.getWorldPosition(a); G.emit('smash', a); G.emit('splash', a); this.blow(c.copy(a), 2, this.phase < 2 && this.hp - 1 <= this.floors[this.phase]); G.fx.burst(a, { color: [AQUA, '#ffffff', SUN], n: 60, speed: 13, size: .9 }); G.spill(a, G.p.up, 5); this.wob = 1; this.eyes.dizzy = .8; if (this.phase === 2) { this.slack(h); this.play(this.fall()); } else if (this.harm(1)) this.play(this.temper()); }

  // Every hose but `not` goes back to waving about, and every warning on the floor goes out.
  slack(not) { for (const o of this.hoses) { if (o === not) continue; if (o.state === 'stuck') this.letGo(o); if (o.state !== 'cut') o.state = 'idle'; } for (const s of this.strips) s.visible = false; for (const l of this.logs) l.setEnabled(false); }
  // Water from the whole ring of the drum at once.
  jets(n) { for (let i = 0; i < n; i++) { const A = i / n * TAU; this.root.localToWorld(this.put(a, A, .3, this.side * (this.L / 2 - 2))); this.root.localToWorld(this.put(b, A, 9, this.side * (this.L / 2 - 9))); this.G.fx.add(a, b.sub(a).multiplyScalar(1.4), [AQUA, '#ffffff', '#4fb0e8'], 1.4, 1); } }

  // Attack 2: plates rolling round the drum.
  *roll(n) {
    const G = this.G; this.say('Plates. Bat them back up with {zap}, or flip them with the Spatula.'); for (let i = 0; i < n; i++) { if (!this.here()) return; const h = this.free()[i % Math.max(1, this.free().length)]; const dir = this.rate > 0 ? -1 : 1, z = clamp(this.hl.z + [0, 3.4, -3.4][i % 3] * (Math.random() < .5 ? 1 : -1), -this.L / 2 + 2.5, this.L / 2 - 4), P = this.add(new Plate(G, { boss: this, z, dir, angle: this.heroA - dir * 1.35 - (h ? 0 : .1) })); if (h) { h.state = 'hold'; h.plate = P; } yield* this.over(.85, k => { P.grow = smooth(k); }); P.go = true; G.emit('ding', P.pos); if (h) h.state = 'idle'; yield .45; }
  }
  plated() { const G = this.G; if (this.ending) return; this.wob = 1.4; this.eyes.dizzy = 1; G.emit('smash', this.pos); G.emit('hurt', this.pos); this.served = true; if (this.phase === 1) this.blow(this.head.getWorldPosition(c), 3, this.hp - 1 <= this.floors[1]); G.fx.burst(this.pos, { color: ['#ffffff', '#8fb8ff', CREAM], n: 60, speed: 14, size: .9 }); if (this.phase !== 1) return; if (this.harm(1)) this.play(this.temper()); else this.say('Right in the moustache. Again, please.'); }

  // Attack 3: spray arms. Bars that sweep the whole floor; hop over.
  *sweepArms(n) {
    const G = this.G; this.say('Spray arm. {jump} over it. Smartly, now.'); const dir = this.rate > 0 ? -1 : 1, arms = Array.from({ length: n }, (_, i) => this.add(new SprayArm(G, { boss: this, dir, angle: this.heroA - dir * (1.7 + i * Math.PI) }))); G.emit('gate', this.pos); yield 1.2; for (const x of arms) x.go = true; const t0 = this.time; while (arms.some(x => !x.dead) && this.time - t0 < 14) yield 0;
  }

  // Phase 3 opening: with a hose gone it slips off the hub and lands on its chin.
  *fall() {
    const G = this.G; this.felt = 0; this.eyes.dizzy = 1; this.eyes.angry = 0; this.wob = 1.5; this.restA = this.heroA - this.psi; this.restZ = clamp(this.hl.z + this.side * 6.5, -this.L / 2 + 4, this.L / 2 - 4); for (const o of this.kids) if (!o.dead) o.remove(); this.goalRate *= .25; G.emit('fall', this.pos); yield* this.over(.75, k => { this.down = k * k; }); this.down = 1; G.emit('slam', this.pos); G.cam.shake(.9); this.root.localToWorld(this.put(a, this.restA + this.psi, .2, this.restZ)); for (let i = 0; i < 40; i++) G.fx.ring(a, G.p.up, i / 40, 14, i % 2 ? AQUA : '#ffffff', 1.2);
    this.toDrum(this.put(a, this.restA, 2.3, this.restZ), this.lump.group.position); this.lump.place(); this.lump.setEnabled(true); this.plugSpot.live = true; this.say('It has slipped! Whack the plug.'); let left = (G.save.opts.cozy ? 11 : 7.5) / this.soft; while ((left -= this.dt) > 0) { if (left < 1.5) this.wob = .8; yield 0; } this.hint('The plug, under its chin. Whack it while it is dizzy.', 'It falls, you whack. We have a system.'); yield* this.rise(); this.play(this.fight());
  }
  *rise() { this.lump.setEnabled(false); this.plugSpot.live = false; this.eyes.dizzy = 0; this.eyes.angry = 1; const p = this.G.p; if (p.pos.distanceTo(this.pos) < 5.5 && p.mode === 'walk') { p.leave(); a.copy(p.pos).sub(this.pos); a.addScaledVector(p.up, -a.dot(p.up)).normalize(); p.vel.copy(a).multiplyScalar(10).addScaledVector(p.up, 7); p.inv = Math.max(p.inv, .8); } this.G.emit('bounce', this.pos); const d0 = this.down; yield* this.over(.9, k => { this.down = d0 * (1 - smooth(k)); }); this.down = 0; }
  *temper() { const G = this.G, f = this.phase; for (const h of this.hoses) if (h.state === 'cut') h.state = 'idle'; this.slack(); for (const o of this.kids) if (!o.dead && !o.home) o.remove(); this.eyes.angry = 1; yield .8; G.say(f === 1 ? 'Three hoses down. It has moved on to the crockery.' : 'Now it is on the intensive programme.'); if (f === 1) this.mood('#b9c8ff', '#ffe0a8'); else this.mood('#ff9fae', '#ffb27a', 1.05); this.wob = 1; G.emit('boil', this.pos); G.emit('gate', this.pos); let next = 0;
    yield* this.close(3, { side: 11, up: 1, high: 0, swing: f === 1 ? 8 : -8, fov: 58 }, (k, dt) => { this.goalRate = f === 1 ? -.7 : 1.5 * k; this.wob = Math.max(this.wob, k); if (k > next) { next += .16; for (const h of this.hoses) this.spray(h.hose.tip, 9); G.cam.shake(.25); } }); G.emit('splash', this.pos); G.cam.shake(.7); this.jets(50); this.play(this.fight()); }

  hit(i) {
    if (!this.awake || this.ending || i.from === this) return false; const G = this.G, s = this.reached(i, i.kind === 'slam' ? .9 : .5);
    if (s) { if (this.sore > 0) return true; this.sore = .2; const big = i.dmg >= 2 || i.kind === 'flip' || i.kind === 'fork' || i.kind === 'roll'; s.heart(a); G.emit('whack', a); G.fx.burst(a, { color: [SUN, '#ffffff'], n: 24, speed: 9 }); if (s.hose) { s.hose.hp -= big ? 2 : 1; G.emit('ding', a); if (s.hose.hp <= 0) this.cut(s.hose); return true; } const n = Math.min(3 - this.felt, i.kind === 'slam' || i.kind === 'mega' || i.kind === 'fork' ? 3 : big ? 2 : 1); if (n <= 0) return true; this.felt += n; this.wob = 1.6; this.blow(c.copy(a), n, this.hp - n <= 0); G.spill(a, G.p.up, 3); if (this.harm(n)) { this.ending = true; this.play(this.finale()); } else if (this.felt >= 3) this.play(this.again()); return true; }
    if (this.head.getWorldPosition(a).distanceTo(i.at) < 2.9 + i.r) { this.wob = Math.max(this.wob, .5); G.emit('bounce', i.at); G.fx.burst(i.at, { color: AQUA, n: 8 }); this.tinks = (this.tinks || 0) + 1; if (this.tinks > 3) this.say(this.phase === 1 ? 'It is mostly rubber. A plate would be ruder.' : 'It is mostly rubber. Go for the joints.'); if (this.tinks % 9 === 8) this.hint(this.phase === 1 ? 'Still rubber. Send a plate up instead.' : 'Still rubber. Wait for a hose to stick to the floor.'); return true; } return false;
  }
  *again() { yield* this.rise(); this.play(this.fight()); }

  // The end: the plug comes out, and it goes round, and round, and down its own drain.
  *finale() {
    const G = this.G, pos = V(), up = G.p.up.clone(), look = V(), drain = this.side * (this.L / 2 - .5), z0 = this.restZ; this.sweep(); this.lump.setEnabled(false); this.plugSpot.live = false; this.slack(); this.mood(); this.hold(true); G.ui.boss(this.name, 0); this.eyes.dizzy = 1; this.root.localToWorld(this.put(pos, this.heroA, 6, -this.side * this.L * .42)); this.head.getWorldPosition(look);
    G.cam.cut({ pos: () => pos, look: () => look.lerp((this.hat.parent === this.bulb ? this.head : this.hat).getWorldPosition(a), .08), up, blend: .9, fov: 66 }); G.slow = .45; G.emit('pop', this.pos); this.plug.visible = false; const cork = this.add(new Flung(G, this.plug, up)); yield .45; G.slow = 1; G.emit('boil', this.pos); yield* this.over(1.2, k => { this.wob = 1.5; for (let i = 0; i < 3; i++) this.spray(this.plug, 2); }); G.emit('splash', this.pos); this.goalRate = 0; const a0 = this.restA + this.psi; let r = 0;
    this.spinOut = 1; yield* this.over(4.2, (k, dt) => { const e = k * k; r += dt * (2 + e * 17); this.whirl = { a: a0 + r, h: 2.4 + (this.R - 2.6) * smooth(Math.max(0, k * 1.35 - .35)), z: z0 + (drain - z0) * smooth(k), k: k < .7 ? 1 : 1 - smooth((k - .7) / .3) * .96, roll: r * 1.4 }; for (let i = 0; i < 5; i++) { const A = a0 + r - i * .25; this.root.localToWorld(this.put(a, A, .5 + this.whirl.h * .7, this.whirl.z + Math.random() * 2 - 1)); G.fx.trail(a, i % 2 ? AQUA : '#ffffff', 1.6); } if (Math.random() < dt * 3) G.emit('whoosh', this.pos); });
    G.freeze(.1); G.cam.shake(.8); G.emit('pop'); G.emit('win'); this.put(a, 0, this.R, drain); this.root.localToWorld(a); for (const [col, sp] of [[AQUA, 24], ['#ffffff', 16], [CORAL, 11]]) G.fx.burst(a, { color: col, n: 100, speed: sp, size: 1.5, life: 1.5 }); this.head.visible = false; for (const h of this.hoses) h.hose.root.visible = false;
    // The hat has the last word.
    this.root.attach(this.hat); const from = V(0, 0, drain - this.side * 2), land = this.put(V(), this.heroA, .15, this.hl.z + this.side * 4.5), inUp = V(-Math.cos(this.heroA), -Math.sin(this.heroA), 0); basis(inUp, V(0, 0, -this.side), q); yield* this.over(1.6, k => { this.hat.scale.setScalar(.7); this.hat.position.copy(from).lerp(land, smooth(k)).addScaledVector(inUp, Math.sin(k * Math.PI) * 3); this.hat.quaternion.copy(q); this.hat.rotateZ((1 - k) * 14); }); G.emit('smash', this.root.localToWorld(a.copy(land))); yield* this.over(.7, k => { this.hat.quaternion.copy(q); this.hat.rotateZ(Math.sin(k * 26) * .22 * (1 - k)); this.hat.rotateX(Math.cos(k * 26) * .22 * (1 - k)); }); G.say('Rinsed. Repeated. Retired. Leave the hat. It is evidence.'); yield 1.5;
    this.drum.group.attach(this.hat); G.cam.cut(null); this.hold(false); const spot = this.root.localToWorld(this.put(V(), this.heroA + .16, 0, this.hl.z + this.side * 2)); this.finish(spot, G.p.up.clone(), this.drum);
  }
  spray(o, n = 3) { o.getWorldPosition(a); b.copy(a).sub(this.head.getWorldPosition(c)).normalize(); for (let i = 0; i < n; i++) this.G.fx.add(a, d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(5).addScaledVector(b, 11), [AQUA, '#ffffff', '#4fb0e8'], .9, .7); }

  // ---- every step
  update(dt) {
    this.time += dt; this.sore -= dt; this.pose(dt); if (this.awake) this.run(dt); if (this.dead) return; const G = this.G, w = this.whirl;
    // The head hangs off the hub on the hero's side, bobbing, and looks at them the right way up.
    if (!this.awake && this.hl) this.phi = this.heroA; this.phi += wrap(this.heroA - this.phi) * ease(this.ending ? 0 : 1.6, dt); const hz = this.side * (this.L / 2 - 4), bob = Math.sin(this.time * 1.7) * .4; this.put(a, this.phi, this.R - 4.5 * this.reach - bob - .1, hz); if (this.down) { this.put(b, this.restA + this.psi, 2.45, this.restZ); a.lerp(b, this.down); } if (w) this.put(a, w.a, w.h, w.z); this.head.position.copy(a);
    const A = w ? w.a : this.down ? this.phi + wrap(this.restA + this.psi - this.phi) * this.down : this.phi; c.set(-Math.cos(A), -Math.sin(A), 0); b.copy(this.hl || a).sub(this.head.position); basis(c, Math.abs(b.dot(c)) > b.length() * .98 ? d.set(0, 0, -this.side) : b, q); this.head.quaternion.slerp(q, w ? 1 : ease(6, dt)); if (w) { this.head.rotateZ(w.roll); this.head.scale.setScalar(w.k); }
    this.wob = Math.max(0, this.wob - dt * 1.3); this.flash = Math.max(0, this.flash - dt * 3); const s = Math.sin(this.time * 26) * this.wob * .1 + Math.sin(this.time * 2.3) * .025; this.bulb.scale.set(1 - s, 1 + s * 1.3, 1 - s); this.bulb.rotation.set(this.down ? -.12 : .22, Math.sin(this.time * 9) * .12 * (this.eyes.dizzy > 0 ? 1 : 0), Math.sin(this.time * 1.3) * .06); if (this.eyes.dizzy > 0 && !this.down && !this.ending) this.eyes.dizzy = Math.max(0, this.eyes.dizzy - dt * .8); if (this.hat.parent === this.bulb) this.hat.position.y = 1.15 + this.wob * .35 + Math.max(0, s) * 2;
    this.head.updateMatrixWorld(); this.eyes.update(dt, this.awake && G.p ? G.p.heart(c) : null); this.plugGlow.glow(SUN, this.plugSpot.live ? 1 + Math.sin(this.time * 10) * .8 : .4); this.plug.scale.setScalar(this.plugSpot.live ? 1.25 + Math.sin(this.time * 10) * .15 : 1); this.lampLight.intensity += ((this.awake ? 70 : 20) - this.lampLight.intensity) * ease(2, dt); this.head.getWorldPosition(this.pos);
    for (const h of this.hoses) this.move(h, dt); if (this.awake && !this.ending) { this.view.o.dist = this.here() ? 12 : undefined; if (this.here()) this.watch(this.root.localToWorld(c.set(0, 0, this.side * this.L * 2))); else this.view.o.dir = null; } else this.view.o.dir = null;
    const p = G.p; if (this.awake && !this.down && !this.ending && p && p.heart(c).distanceTo(this.pos) < 3.1) p.hurt(this.pos);
  }
  heart(out = V()) { return out.copy(this.pos); }
  idle(h) { // coil and wave around the head
    const g = h.hose.goal, t = this.time, i = h.i, D = this.whirl ? 0 : this.down, a0 = i / 6 * TAU + Math.sin(t * .5 + i) * .25, ang = a0 + (HALF + 1 + i / 5 * (TAU - 2) - a0) * D, // lying down, they sprawl to the sides and leave the front clear
      open = .35 + .65 * this.reach, k = (h.state === 'cut' ? .42 : 1) * (this.whirl ? .8 : 1); for (let j = 0; j < 5; j++) { const u = j / 4, r = (1.5 + Math.sin(u * 2.4) * 6.2 * open) * (j ? k : 1), A = ang + Math.sin(t * 1.4 + i * 2 + u * 3) * .22 * u, y = (-2.4 - u * 3.2 * k + Math.sin(t * 2 + i * 1.7 + u * 4) * .8 * u) * (1 - D) - (1.9 - u * u * .5) * D + (h.state === 'cut' ? Math.sin(t * 17 + i) * u * 1.4 * Math.max(.15, 1 - h.t * .4) : 0); g[j].set(Math.cos(A) * r, y + u * u * 3 * open * (1 - D), Math.sin(A) * r - 1.2 * u * (1 - D)).applyQuaternion(this.bulb.quaternion).applyQuaternion(this.head.quaternion).multiplyScalar(this.head.scale.x).add(this.head.position); } if (h.state === 'cut' && this.awake) { h.t += dt0; if (Math.random() < (h.t < 3 ? .5 : .06)) this.spray(h.hose.tip, 1); }
  }
  move(h, dt) {
    dt0 = dt; if (h.state === 'hold' && (!h.plate || h.plate.dead)) h.state = 'idle'; this.idle(h); h.hose.fat += ((this.whirl ? this.whirl.k : 1) - h.hose.fat) * ease(20, dt); const g = h.hose.goal, s = this.side; let rate = 5;
    if (h.state === 'rear') { const A = h.a + this.psi; this.put(g[1], A, this.R - 5, s * (this.L / 2 - 5)); this.put(g[2], A, 9, s * 5); this.put(g[3], A, 11, -s * 1); this.put(g[4], A, 8.5 + Math.sin(this.time * 30) * .3, -s * 6); h.strip.position.copy(this.put(a, A, .1, 0)); h.strip.rotation.set(0, 0, A + HALF); rate = 6; }
    else if (h.state === 'down' || h.state === 'stuck') { const A = h.a + this.psi, y = .55; this.put(g[1], A, 4.5, s * (this.L / 2 - 4)); this.put(g[2], A, y, s * (this.L / 2 - 7)); this.put(g[3], A, y, 0); this.put(g[4], A, y, -s * (this.L / 2 - 4.5)); rate = h.state === 'down' ? 32 : 40; if (h.ring.visible) { this.put(h.ring.position, A, y, h.z); h.ring.rotation.set(0, 0, 0); const k = .5 + .5 * Math.sin(this.time * 11); h.glow.glow(SUN, 1 + k * 1.3); h.ring.scale.setScalar(1.05 + k * .14); } }
    else if (h.state === 'hold' && h.plate && !h.plate.dead) { this.root.worldToLocal(a.copy(h.plate.pos)); g[4].copy(a); g[3].copy(a).multiplyScalar(.78); g[3].z += s * 2; g[2].lerp(g[3], .6); rate = 9; }
    h.hose.update(dt, rate);
  }
  remove() { for (const l of [...this.logs, this.lump]) l.remove(); super.remove(); }
}
let dt0 = 0; const G_say = (o, t) => o.say(t);

// A dinner plate rolling round the inside of the drum on its edge. Any blow sends it up into the kraken.
class Plate extends Actor {
  constructor(G, o) {
    super(G, { r: 1.7, foe: true }); Object.assign(this, { boss: o.boss, z: o.z, dir: o.dir, ang: o.angle - o.boss.psi, grow: 0, go: false, turn: 0, gone: 0, home: false }); this.disc = sculpt([{ s: S.cyl(1.7, .24, .1), rot: [HALF, 0, 0], color: '#fbf6ea', mat: 'glaze' }, { s: S.torus(1.45, .17), rot: [HALF, 0, 0], color: '#3f78d8', mat: 'glaze' }, { s: S.torus(.95, .1), rot: [HALF, 0, 0], color: '#8fb8ff', mat: 'glaze' }, { s: S.sphere(.42), pos: [.35, .2, 0], scale: [1, 1, .4], color: '#ff8a5e', mat: 'glaze' }]); this.root.add(this.disc); this.update(0);
  }
  heart(out = V()) { return out.copy(this.pos); }
  update(dt) {
    const B = this.boss, R = B.R; this.time += dt; if (this.home) return this.fly(dt); if (this.go) { const w = this.dir * (8 + B.phase * .6) * B.soft / R; this.ang += w * dt; this.gone += Math.abs(w) * dt; this.turn += w * dt * R / 1.7; } const A = this.ang + B.psi, y = 1.7 + (1 - this.grow) * 5; B.root.localToWorld(B.put(this.pos, A, y, this.z)); this.root.position.copy(this.pos); this.root.quaternion.copy(B.root.quaternion); this.root.rotateZ(-this.turn); this.root.scale.setScalar(Math.max(.05, this.grow)); this.up.copy(this.G.p.up);
    if (this.go) { if (Math.random() < dt * 24) { B.root.localToWorld(B.put(a, A, .1, this.z)); this.G.fx.trail(a, '#ffffff', .7); } const p = this.G.p; if (p.mode === 'walk' && Math.abs(B.hl.z - this.z) < .75 && p.heart(a).distanceTo(this.pos) < 1.9 && p.hurt(this.pos)) this.smash(); if (this.gone > TAU * 1.25) this.smash(); }
  }
  hit() { if (this.home || !this.go) return false; const G = this.G; this.home = true; this.target = this.foe = false; this.t = 0; this.from = this.pos.clone(); G.emit('flip', this.pos); G.emit('ding', this.pos); G.freeze(.05); G.fx.burst(this.pos, { color: ['#ffffff', '#8fb8ff'], n: 24, speed: 8 }); return true; }
  fly(dt) { const B = this.boss; this.t += dt / .75; const t = Math.min(1, this.t), u = 1 - t; b.copy(this.from).lerp(B.pos, .5).addScaledVector(this.G.p.up, 3); this.pos.set(0, 0, 0).addScaledVector(this.from, u * u).addScaledVector(b, 2 * u * t).addScaledVector(B.pos, t * t); this.root.position.copy(this.pos); this.root.rotateX(dt * 22); this.G.fx.trail(this.pos, '#cfe4ff', 1.2); if (t >= 1) { this.smash(); B.plated(); } }
  smash() { this.G.fx.burst(this.pos, { color: ['#ffffff', '#3f78d8'], n: 26, speed: 9 }); this.G.emit('smash', this.pos); this.remove(); }
}

// A spray arm: a long bar just above the floor, swung round by two spokes from the hub.
class SprayArm extends Actor {
  constructor(G, o) {
    super(G, { r: .1 }); this.boss = o.boss; this.dir = o.dir; this.ang = o.angle; this.go = false; this.gone = 0; this.out = 0; const B = o.boss, L = B.L - 3, R = B.R, jets = Array.from({ length: 9 }, (_, i) => ({ s: S.cone(.34, .2, .34), pos: [0, .3, (i / 8 - .5) * (L - 2)], color: i % 2 ? '#4fb0e8' : BRASS, mat: 'glaze' }));
    this.bar = sculpt([{ s: S.capsule(.3, L - 1), rot: [HALF, 0, 0], color: STEEL, mat: 'metal' }, ...jets, ...[-1, 1].flatMap(s => [{ s: S.cyl(.17, R - 1, .05), pos: [0, R / 2, s * L * .46], color: STEEL, mat: 'metal' }, { s: S.sphere(.5), pos: [0, 0, s * L * .46], color: '#e0483e', mat: 'glaze' }])]); this.glow = lamp(S.box(.14, .14, L - 1, .05), AQUA, 1.6); this.glow.position.y = -.3; this.root.add(this.bar, this.glow); this.update(0);
  }
  heart(out = V()) { return out.set(1e6, 0, 0); }
  update(dt) {
    const B = this.boss, G = this.G; this.time += dt; if (this.gone > TAU * 1.05) { this.out -= dt * 1.6; if (this.out <= 0) return this.remove(); } else this.out = Math.min(1, this.out + dt * 1.1); if (this.go) { const w = this.dir * (7.6 + B.phase * .7) * B.soft / B.R; this.ang += (w + B.rate) * dt; this.gone += Math.abs(w) * dt; }
    const h = .62 + (1 - smooth(this.out)) * (B.R - 3), A = this.ang; B.root.localToWorld(B.put(a, A, h, 0)); this.root.position.copy(a); this.root.quaternion.copy(B.root.quaternion); this.root.rotateZ(A + HALF); this.root.scale.set(1, 1, 1); this.bar.children.forEach(x => x.visible = this.out > .02); for (let i = 0; i < 2; i++) if (Math.random() < dt * 60) { a.set(0, .3, (Math.random() - .5) * (B.L - 5)).applyQuaternion(this.root.quaternion).add(this.root.position); b.set(-this.dir * 1.5, 7, 0).applyQuaternion(this.root.quaternion); G.fx.add(a, b, [AQUA, '#ffffff'], .8, .5); }
    if (this.go && this.out > .9 && Math.abs(wrap(B.heroA - A)) * B.R < .5 && B.heroH < .8 && B.here()) { B.root.localToWorld(B.put(a, A - this.dir * .05, 0, B.hl.z)); G.p.hurt(a); }
  }
}
// The plug itself, flung out by the pressure.
class Flung extends Actor { constructor(G, from, up) { super(G, { r: .1 }); this.v = up.clone().multiplyScalar(13); this.g0 = up.clone(); from.getWorldPosition(this.pos); this.v.add(V().copy(G.p.pos).sub(this.pos).normalize().multiplyScalar(6)); this.root.add(sculpt([{ s: S.cyl(.72, .4, .16), color: SUN, mat: 'glow' }, { s: S.torus(.3, .08), pos: [0, .4, 0], rot: [HALF, 0, 0], color: STEEL, mat: 'metal' }])); } update(dt) { this.time += dt; this.v.addScaledVector(this.g0, -14 * dt); this.pos.addScaledVector(this.v, dt); this.root.position.copy(this.pos); this.root.rotation.x += dt * 9; this.root.rotation.y += dt * 5; this.G.fx.trail(this.pos, SUN, .9); if (this.time > 2.6) this.remove(); } }
