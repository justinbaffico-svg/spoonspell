// Soup Within Soup. A kitchen, holding a pot, holding a kitchen, holding a pot, holding a kitchen.
// Each layer is built at the same size but far apart; the layer above is drawn round it twelve times larger.
import * as THREE from '../../vendor/three.module.min.js';
import { Actor } from '../game/actor.js';
import { Ladle } from '../game/things.js';
import { ladleModel } from '../game/parts.js';
import { makeHero, piece } from '../game/models.js';
import { coach } from './kit/coach.js';
import { labels } from './kit/labels.js';
import { K, Twin, Nudge, Kin, Lift, Iris, Words, letter, hingeX, arc, smooth, ease } from './kit/soupbits.js';
import { dressTop, dressPea, dressDream, dressIce, lump } from './kit/soupdress.js';
import { Steam, Bubbles, Tumble } from './kit/soupshow.js';
import { music } from '../engine/audio.js';
import { POT, INSIDE, RIM_UP, TABLE, SCALE, SHELF, THEMES, painter, kitchen, pot, scalePost, gooseBody, gooseHead } from './kit/soupkitchen.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a = V(), b = V();
const COLD = -6, HOT = -1.5, BROTH = -1.5, SEA_R = POT.r * K; // soup heights in the lower layers, and how wide the pot is from inside
const LOOKS = {
  A: { sky: ['#0c1238', '#34407f', '#ff9f6e'], nebula: ['#5a55b8', '#ff8f6a'], stars: .8, fog: ['#5c5f96', 80, 640], hemi: ['#ffeed6', '#5b5a96', 1.25], sun: ['#fff0d6', 2.45], rim: '#8fd0ff', grade: { shadows: '#e4e6ff', lights: '#fffaf0', saturation: 1.1 } },
  B: { sky: ['#12343c', '#3f8f8a', '#f6e3a0'], nebula: ['#4fae8c', '#ffe08a'], stars: 0, fog: ['#a9c79a', 60, 480], hemi: ['#f4f2d0', '#3f7a5a', 1.25], sun: ['#fff0c8', 2.35], rim: '#d6ff8a', grade: { shadows: '#e2f2f0', lights: '#fffcee' } },
  C: { sky: ['#070818', '#1b1746', '#3f3a7a'], nebula: ['#4b3a8e', '#c98a4e'], stars: .6, fog: ['#2a2a62', 40, 470], hemi: ['#8f8cff', '#4a2a3c', .95], sun: ['#ffd9a0', 1.7], rim: '#ffc561' },
};

export default {
  song: 'soup1', look: LOOKS.A,
  build(L) { (L.G.soup = new Soup(L)).build(); },
};

class Soup {
  constructor(L) { this.L = L; this.G = L.G; this.now = 'A'; this.hot = 0; this.cold = 0; this.isHot = false; this.isFrozen = false; this.time = 0; this.spin = 0; this.drift = 0; this.egg = -1; this.stage = 0; this.sink = 0; this.visits = { A: 1, B: 0, C: 0 }; this.words = []; this.slowT = 0; }
  build() {
    const L = this.L; this.layers = {}; this.layer('A', [0, 0, 0], L.S.box(90, 110, 90)); this.layer('B', [2000, 0, 0], L.S.sphere(190)); this.layer('C', [-2000, 0, 0], L.S.sphere(190));
    this.iris = new Iris(this.G); this.topKitchen(); this.links(); this.peaKitchen(); this.broth(); this.finaleParts(); this.guide(); L.every((dt, t) => this.tick(dt, t));
    L.cam(L.S.box(200, 260, 200), [0, 0, 0], { pitch: .24, dist: 9.5 }); L.cam(L.S.sphere(200), [2000, 0, 0], { pitch: .13, dist: 9.5, lift: 1.7 }); L.cam(L.S.sphere(200), [-2000, 0, 0], { pitch: .13, dist: 9.5, lift: 1.7 });
    // In front of a big pot the view swings round to the open side, or it would end up inside the pot.
    for (const id of ['A', 'B', 'C']) L.cam(L.S.box(16, 9, 11.5), this.w(id, [12, 14, -14.5]), { dir: [-.3, 0, -1], pitch: .3, dist: 9.5, lift: 1.8 });
    for (const id of ['A', 'B', 'C']) L.cam(L.S.cyl(5, 8), this.w(id, [POT.x, 15, POT.z]), { pitch: 1.12, dist: 8.5 }); // looking down into a pot
    L.cam(L.S.box(80, 10, 40), this.w('C', [0, 1, 44]), { pitch: .13, dist: 9.5, lift: 1.7 }); this.iceView = L.G.views.at(-1).o; // see tip()
    L.cam(L.S.box(9.5, 5, 8.6), [1.2, 6, 13], { pitch: .5, dist: 8 }); // at the doll's house
    L.cam(L.S.box(16, 5, 6), [1.2, 6, 17], { pitch: .4, dist: 9.6, dir: [0, 0, -1], lift: 2.3, fov: 60 }); // on its south side both kitchens are in the picture, the small one in front of the big one
  }
  layer(id, at, shape) { const body = this.L.body({ name: 'layer' + id, pos: at }); this.layers[id] = { id, at: V(...at), body, look: LOOKS[id], pull: body.gravity({ kind: 'dir', shape }), tilt: 0 }; }
  // A point of a layer's kitchen, in the world.
  w(id, p) { const o = this.layers[id].at; return [p[0] + o.x, p[1] + o.y, p[2] + o.z]; }
  // A frame holding a scaled copy of the kitchen above, placed so its pot is wrapped round this layer.
  skyFrame(id, theme, o) { const L = this.L, f = L.body({ name: 'sky' + id, pos: V(-POT.x, -INSIDE, -POT.z).multiplyScalar(K).add(this.layers[id].at), scale: K }); kitchen(painter(f, theme, 'sky'), { low: false, ...o }); f.home0 = f.group.position.clone(); return f; }

  // ---- the top layer: tomato -------------------------------------------------
  topKitchen() {
    const { L } = this, S = L.S, T = THEMES.tomato, room = this.layers.A.body, P = painter(room, T, 'real'); this.roomA = room; kitchen(P, {}); scalePost(P); this.garden(L, room);
    // The doll's house: the same calls, one twelfth of the size.
    this.model = L.body({ name: 'model', pos: [1, TABLE.y + .12, 13], scale: 1 / K }); const M = painter(this.model, T, 'mini'); kitchen(M, {}); scalePost(M); dressTop(L, room, 'real'); dressTop(L, this.model, 'mini');
    P(S.box(5.2, .16, 5, .06), [1 + 2 / K, TABLE.y + .05, 13 - 1 / K], T.woodDark, { mat: 'wood' });
    // Tomato soup has boiled over and covers the floor.
    room.deco(S.box(52, .3, 50, .1), { pos: [2, .75, -1], color: '#d8402a', mat: 'soup' }); this.model.deco(S.box(51, .3, 49, .1), { pos: [2, .75, -1], color: '#d8402a', mat: 'soup' });
    // Steps on the worktop: sugar lumps.
    for (const [x, y, z, s] of [[16.4, 11, -12.4, 2.7], [21.6, 11, -12.6, 2.7]]) { P(S.box(s, 2, s, .25), [x, y, z], '#fff6ea', { rot: [0, .15, 0] }); this.model.deco(S.box(s, 2, s, .25), { pos: [x, y, z], rot: [0, .15, 0], color: '#fff6ea' }); }
    L.start([1, TABLE.y, 19.4], [0, 0, -1]); this.landA = V(2.6, POT.y + .1, -12);
    L.buttons([...L.line([-5, 4, 18], [7, 4, 18], 7), ...L.line([-7, 4, 6], [-7, 4, 16], 6), ...L.line([1, 11, -10.5], [1, 11, -20], 6), ...L.line([13, 11, -10.5], [19, 11, -10.5], 5), ...L.line([22, 11, -23], [12, 11, -24], 6)]);
    L.buttons([...L.line([22.5, 19, 0], [22.5, 19, 10], 5)]); L.prop('crockery', [9, 4, 6]); L.prop('crate', [-8, 4, 19]); L.prop('crockery', [20, 10, -23]); L.prop('pot', [-5, 10, -11]);
    L.check([2.4, 10, -12.2]); const once = (at, r, when, text) => { let said = false; L.near(at, r, G => { if (!said && when()) { said = true; G.say(text); } }, { again: true }); };
    once([12.5, 10, -10.6], 4, () => this.salt.i !== 0, 'Too tall to climb. If only something salty were standing just here.'); once([23, 10, -11], 4, () => this.salt.i !== 2 && !this.G.had(1), 'Ladle on the shelf, under glass. Salt weighs things down. You know where the small ones are.'); L.enemy('bunny', [-4, 10, -20], { guard: 7 }); /* well away from the jumps */
    L.say([1, 4, 15.5], 3.4, 'A model of this kitchen, in this kitchen. Give something small a whack. {zap}');
    // Opening view: down from the pot and the goose to the hero and the doll's house.
    L.actor(() => { this.G.after(.02, () => this.G.cam.cut({ pos: t => a.set(13 - smooth(t / 4) * 12, 19 - smooth(t / 4) * 9, 3 + smooth(t / 4) * 23), look: t => b.set(5 - smooth(t / 4) * 4, 14.5 - smooth(t / 4) * 8, -16 + smooth(t / 4) * 24), time: 4.6, blend: .9 })); return this; });
  }

  // ---- things that exist at several sizes ---------------------------------------
  links() {
    const { L, G } = this, S = L.S, T = THEMES.tomato, room = { body: this.roomA, kind: 'real' }, mini = { body: this.model, kind: 'mini' };
    this.skyB = this.skyFrame('B', T, { table: true }); dressTop(L, this.skyB, 'sky'); const sky = { body: this.skyB, kind: 'sky' }, all = [room, mini, sky], solidAt = (body, kind) => painter(body, T, kind);
    const nudge = (twin, o) => L.actor(() => twin.nudge = G.add(new Nudge(G, { body: twin.at.mini, ...o })));

    // Breadboard: stands on the edge of the worktop until it is whacked, then lies down as a ramp.
    this.board = new Twin(L, all, { pos: [1, 10, -9], paint: (body, kind) => { const P = solidAt(body, kind); P(S.box(5, 13.2, .36, .16), [0, 6.7, -.18], '#e2ad69', { mat: 'wood', block: true }); P(S.box(5.04, .5, .4, .1), [0, 2, -.18], T.band, { soft: true }); P(S.box(5.04, .5, .4, .1), [0, 11.6, -.18], T.band, { soft: true }); P(S.torus(.8, .2), [0, 12.2, -.4], T.trim, { rot: [Math.PI / 2, 0, 0], soft: true, mat: 'brass' }); } });
    Object.assign(this.board, { angle: 0, speed: 0, down: false }); nudge(this.board, { at: [0, 6.5, 0], r: .5, label: '{zap} Give it a whack', onHit: () => { if (this.board.down) return; this.board.nudge.retire(); this.show(this.board, [1, 9, -9], '#ffcf5a', () => { this.board.down = true; this.board.speed = .4; G.emit('swish'); G.after(2, () => { for (const t of [this.salt, this.dome, this.dial]) t.nudge.wake(); }); }); G.after(3, () => G.say('Small whack, large plank. Whatever the little kitchen does, the big one copies.')); } });

    // Salt cellar: hops along the worktop between three places.
    this.salt = new Twin(L, all, { pos: [21, 10, -17], paint: (body, kind) => { const P = solidAt(body, kind); P(S.cone(2, 1.7, 3.6, .3), [0, 1.8, 0], '#eaf6f4', { mat: 'glaze', block: true }); P(S.cyl(1.9, 1.4, .3), [0, 4.3, 0], T.metal, { mat: 'metal', block: true }); for (let i = 0; i < 5; i++) P(S.sphere(.17), [Math.cos(i * 1.256) * .9, 5, Math.sin(i * 1.256) * .9], '#4a2a35', { soft: true }); const s = letter('S', .1); body.deco(s, { pos: [0, .7, 1.86], scale: 2, color: T.band, mat: 'glaze' }); } });
    Object.assign(this.salt, { slots: [17, 21, 25], i: 1, way: -1, x: 21, from: 21, t: 1 }); nudge(this.salt, { at: [0, 2.8, 0], r: .4, label: '{zap} Budge the salt', onHit: i => this.moveSalt(i) }); this.salt.seen = {};

    // Weighing scale: a beam and two hanging pans.
    const beam = this.beam = new Twin(L, all, { pos: [SCALE.x, SCALE.y, SCALE.z], paint: (body, kind) => { const P = solidAt(body, kind); P(S.box(.6, .8, SCALE.half * 2 + .6, .25), [0, 0, 0], T.trim, { mat: 'brass', soft: true }); P(S.sphere(.55), [0, 0, 0], T.band, { soft: true }); } });
    const pan = z => new Twin(L, all, { pos: [SCALE.x, SCALE.low, z], paint: (body, kind) => { const P = solidAt(body, kind); P(S.cyl(3.2, .4, .18), [0, -.2, 0], T.trim, { mat: 'brass', block: true }); P(S.torus(3.2, .16), [0, .02, 0], T.band, { soft: true, mat: 'glaze' }); for (let i = 0; i < 3; i++) { const n = i * 2.094 + .5, from = V(Math.cos(n) * 3.1, 0, Math.sin(n) * 3.1), to = V(0, SCALE.hang, 0), d = to.clone().sub(from); P(S.cyl(.07, d.length()), from.clone().add(to).multiplyScalar(.5), T.trim, { soft: true, mat: 'brass', rot: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()) }); } } });
    this.panN = pan(SCALE.zN); this.panS = pan(SCALE.zS); beam.lean = -1;

    // Glass dome over the hidden ladle on the high shelf.
    this.dome = new Twin(L, all, { pos: [SHELF.x, SHELF.y, 7], paint: (body, kind) => { const P = solidAt(body, kind); P(S.cyl(2.3, 3.4, 1.1), [0, 1.7, 0], '#bfeeee', { mat: 'glass', block: true }); P(S.sphere(.4), [0, 3.7, 0], T.trim, { mat: 'brass', soft: true }); P(S.torus(2.3, .16), [0, .14, 0], T.trim, { mat: 'brass', soft: true }); } });
    this.spill = L.body({ name: 'spill', dynamic: true }); for (const [x, y, z, a1, b1, c1] of [[8, 10.1, -8.4, 6, .4, 3.4], [8, 5.6, -8.2, 3.6, 5, .7], [8, 1, -3, 9, .4, 7]]) this.spill.deco(lump(a1, b1, c1), { pos: [x, y, z], color: '#6cae48', mat: 'soup' }); L.actor(() => { this.spill.group.visible = false; });
    this.dome.t = -1; nudge(this.dome, { at: [0, 1.8, 0], r: .4, label: '{zap} Lift the lid', onHit: () => { if (this.dome.t >= 0 || this.dome.nudge.off) return; this.dome.nudge.retire(); this.show(this.dome, [SHELF.x, SHELF.y + 1, 7], '#ff8fc0', () => { this.dome.t = 0; G.emit('ding'); G.emit('pop'); }); } }); L.actor(() => G.add(new Ladle(G, { index: 1, pos: V(SHELF.x, SHELF.y, 7), up: V(0, 1, 0) })));

    // The gas tap on the front of the cooker.
    this.dial = new Twin(L, all, { pos: [POT.x, 7.9, -8.6], paint: (body, kind) => { const P = solidAt(body, kind), o = { rot: [Math.PI / 2, 0, 0], soft: true }; P(S.cyl(1.7, .9, .2), [0, 0, .1], T.band, { ...o, mat: 'glaze' }); P(S.box(.5, 2.8, .5, .2), [0, 0, .7], '#fff6ea', { soft: true, mat: 'glaze' }); } });
    this.dial.a = 0; nudge(this.dial, { at: [0, 0, 1], r: .35, label: '{zap} Turn on the gas', onHit: () => this.lightHob() });
    this.flames = new Twin(L, all, { pos: [POT.x, POT.y + .3, POT.z], paint: (body, kind) => { for (let i = 0; i < 18; i++) { const n = i / 18 * 6.283; const c = Math.cos(n), z = Math.sin(n); body.deco(flame(.5, i % 2 ? 1.9 : 1.5), { pos: [c * 5.6, -.1, z * 5.6], color: '#3f8dff', mat: 'glow', shadow: false }); body.deco(flame(.3, 1), { pos: [c * 6, -.1, z * 6], color: '#c4e6ff', mat: 'glow', shadow: false }); } } });

    // The goose, stirring. Body and head separately so that the head can follow things.
    this.gooseAt = V(-1.2, POT.y, -21.4); this.goose = new Twin(L, all, { pos: this.gooseAt, rot: [0, 1.15, 0], paint: (body, kind) => gooseBody(painter(body, T, kind)) }); this.head = new Twin(L, all, { pos: [0, 0, 0], paint: (body, kind) => gooseHead(painter(body, T, kind)) });

    // Matching colours for the small things and the big things they move.
    this.kin = [new Kin(L, [room, mini], this.board, { color: '#ffcf5a', r: 3.1, nudge: () => this.board.nudge }), new Kin(L, [room, mini], this.salt, { color: '#7fe3ff', r: 2.6, nudge: () => this.salt.nudge }), new Kin(L, [room, mini], this.dome, { color: '#ff8fc0', r: 3, nudge: () => this.dome.nudge }), new Kin(L, [room, mini], this.dial, { color: '#ffa04a', r: 2.2, at: [0, 0, .5], rot: [Math.PI / 2, 0, 0], nudge: () => (this.visits.B ? this.dial.nudge : null) })]; this.sparks = [];
    // The goose objects to being whacked, at any size.
    L.actor(() => { const n = G.add(new Nudge(G, { body: this.goose.at.mini, at: [0, 3.4, 0], r: .35, onHit: () => this.honk() })); n.target = false; n.glint = 1e9; const hit = n.hit; n.hit = i => { const p = G.p, to = a.copy(n.pos).sub(p.pos).setY(0), d = to.length(); return d < 2 && to.divideScalar(d || 1).dot(p.fwd) > .95 && !this.busy ? (n.cool > 0 || (n.cool = .6, this.honk()), true) : false; }; });
    // The breadboard goes first, so that the first whack always makes the big noise.
    L.actor(() => { for (const t of [this.salt, this.dome, this.dial]) t.nudge.retire(); });
    // A small kitchen in the pot, and the spoon that stirs it. In the layer below this very spoon is 144 m long and can be climbed.
    this.potA = new Twin(L, [room, mini], { pos: [POT.x, POT.y + .2, POT.z], paint: (body, kind) => { pot(painter(body, T, kind)); if (kind === 'mini') body.deco(S.cyl(POT.r - .1, .4, .05), { pos: [0, POT.h - 1.4, 0], color: '#7cc24a', mat: 'toy' }); } });
    const stir = [room, mini, sky].map(f => ({ ...f, id: f.kind, kind: f.kind === 'sky' ? 'real' : f.kind })); const p0 = V(4.33, -.36, 0), p1 = V(2.11, 1.3, 4.53), dir = p1.clone().sub(p0).normalize(), side = V().crossVectors(V(0, 1, 0), dir).normalize(), up = V().crossVectors(dir, side), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, dir));
    this.stirrer = new Twin(L, stir, { pos: [POT.x, INSIDE, POT.z], paint: (body, kind) => { const P = painter(body, T, kind), along = (d, h = 0) => p0.clone().addScaledVector(dir, d).addScaledVector(up, h); P(S.box(.36, .13, 11.4, .05), along(5.7), T.spoon, { rot: q, mat: 'wood', cam: false }); P(S.egg(.7, .2, 1), along(-.5), T.spoon, { rot: q, mat: 'wood', soft: true }); for (const [d, c] of [[7.6, T.band], [8.4, T.trim]]) P(S.box(.39, .16, .4, .04), along(d), c, { rot: q, soft: true, mat: 'glaze' }); } });
    this.stirPoint = (d, h = .1) => p0.clone().addScaledVector(dir, d).addScaledVector(up, h);
    this.islandA = L.body({ name: 'islandInA', pos: [POT.x, INSIDE, POT.z], scale: 1 / K }); kitchen(painter(this.islandA, THEMES.pea, 'mini'), { table: false, shelf: false, low: false }); this.soupA = L.body({ name: 'soupInA', pos: [POT.x, INSIDE, POT.z], update: g => { g.group.position.y = INSIDE + this.level() / K; } }); this.soupA.deco(S.cyl(POT.r - .05, .1, .02), { pos: [0, -.05, 0], color: '#6cae48', mat: 'soup' });
    // Tiny and enormous versions of the hero, doing whatever the hero does.
    L.actor(() => { this.echo = [1 / K, K].map(k => { const hero = makeHero(G.save.hero, G.save.hat), root = hero.root; root.scale.setScalar(k); L.space.root.add(root); return { hero, root, k }; }); this.marker = piece('cone', '#fff0a8', 0, 0, 0, .1, .14, .1, true); this.marker.rotation.x = Math.PI; L.space.root.add(this.marker); return this.echo; });
    this.steam = new Steam(L, all);
    // The egg that the goose knocks off the shelf.
    this.eggTwin = new Twin(L, all, { pos: [9, 31, -12], paint: (body, kind) => { body.deco(S.egg(1.1, 1.4), { color: '#ffe9d0', mat: 'glaze' }); } });
  }
  // Cause and effect in one picture: the small thing close by, the big one behind it, and a spark that runs from one to
  // the other just before both of them move. twin: what was struck. to: middle of the big one. go(): starts the move.
  show(twin, to, color, go, secs = 2.7) {
    const G = this.G, p = G.p, T = V(...to), M = V(...to).divideScalar(K).add(this.model.group.position), back = M.clone().sub(T).setY(0).normalize(), C = M.clone().addScaledVector(back, 4.4).add(V(-back.z * 1.1, 1.5, back.x * 1.1));
    this.sparks.push({ t: 0, from: M, to: T, color }); const far = Math.hypot(T.x - C.x, T.z - C.z), high = Math.atan2(T.y - C.y + 2.5, far), low = -.36, mid = (high + low) / 2, look = V(T.x, C.y + Math.tan(mid) * far, T.z);
    G.cam.cut({ pos: C, look, time: secs, blend: .4, fov: Math.max(46, Math.min(72, (high - low) * 57.3 + 14)) }); if (p.mode === 'walk' && p.grounded) { p.mode = 'hold'; G.after(secs - .3, () => { if (p.mode === 'hold' && !G.over) p.mode = 'walk'; }); } G.after(.6, go);
  }
  sparkle(dt) { for (const s of this.sparks) { s.t += dt / .6; const k = Math.min(1, s.t); a.lerpVectors(s.from, s.to, k); a.y += Math.sin(k * Math.PI) * 3; for (let i = 0; i < 3; i++) this.G.fx.trail(a, s.color, .5 + k * 2); if (k === 1) this.G.fx.burst(a, { color: [s.color, '#fff6e0'], n: 50, speed: 12, size: 1.1 }); } if (this.sparks[0]?.t >= 1) this.sparks.shift(); }
  honk() { const G = this.G, n = this.honks = (this.honks || 0) + 1; G.emit('honk', null, { text: 'honk', who: 'goose' }); G.emit('bounce'); this.ouch = 1; const line = ['Ow. All of me felt that.', 'I am also in that model. And in the soup. And I am keeping count.', 'That is a goose, not a doorbell.'][n - 1]; if (line) G.say(line); if (n === 3) G.spill(V(this.gooseAt.x / K, this.gooseAt.y / K + .6, this.gooseAt.z / K).add(this.model.group.position), Y, 12); }
  // What to do next, for the light and the goose to help with.
  guide() {
    const mini = (x, y, z) => V(x, y, z).divideScalar(K).add(this.model.group.position), w = (id, p) => this.w(id, p), has = () => this.G.save.tools.includes('whisk'), high = () => this.G.p.pos.y > 9.4, over = [POT.x, POT.rim + .6, POT.z];
    const now = () => {
      if (this.stage || this.busy) return null; const s = this.salt;
      if (this.now === 'A') { if (!this.board.down) return 'board'; if (this.visits.B && !this.isHot) return 'hob'; if (s.i === 2 && !this.G.had(1)) return this.dome.t < 0 ? 'dome' : 'shelf'; if (s.i !== 0) return this.isHot && this.G.p.pos.y > 14 ? null : 'salt'; return 'pot'; }
      if (this.now === 'B') { if (!this.isHot) return 'cold'; if (!has()) return 'whisk'; if (!high()) return 'whirl'; if (!this.isFrozen) return 'bell'; return this.cubeB.sent === undefined ? 'cube' : 'potB'; }
      if (!this.isFrozen) return 'wet'; if (high()) return 'smallest'; if (this.cubeB.sent === undefined) return 'nothing'; return this.cubeC.group.landed || this.cubeC.landed ? 'climb' : 'ashore';
    };
    this.help = coach(this.L, { now, jobs: {
      board: { at: mini(1, 10, -9), wait: 4, say: [[18, 'The little breadboard. The one with the gold ring round it. Go up close. {zap}']] },
      salt: { at: () => mini(this.salt.x, 10, -17), wait: 3, say: [[16, 'The pot is too tall to climb. Salt would make a step. Budge the little one towards the little pot.'], [50, 'Stand on the right of the small salt and whack it left.']] },
      pot: { at: over, wait: 2, size: 3, say: [[2, 'There is your step, right by the pot. Up the board, up the salt, and in you go.'], [45, 'Sugar lump, salt cellar, rim of the pot. Then hop in. It is only soup.']] },
      dome: { at: mini(SHELF.x, SHELF.y + 3, 7), wait: 4, say: [[16, 'The salt is on the scale. Now the glass lid on the little shelf. {zap}']] },
      shelf: { at: () => (this.G.p.pos.y > 14 ? [SHELF.x, SHELF.y, 7] : [21.6, 12, -12.6]), wait: 4, say: [[18, 'Heavy side down, light side up. Sugar, salt, pan, shelf.']] },
      hob: { at: mini(POT.x, 7.9, -8), wait: 3, say: [[14, 'The red tap on the little cooker. Give it a twist. {zap}']] },
      cold: { at: () => a.copy(this.liftB.pos), wait: 5, say: [[14, 'You cannot get ashore from down here. That big whisk goes back upstairs. {use}']] },
      whisk: { at: w('B', [-10, 0, 6]), wait: 3, say: [[25, 'There is a whisk on that cake stand. It was mine. Go on.']] },
      whirl: { at: w('B', [-3, 1.75, -4.4]), wait: 3, size: 2.4, say: [[12, 'Stand on the painted rings and stir with {tool}. Then step into the wind.'], [40, 'At the top of the wind, lean towards the worktop and {jump}.']] },
      bell: { at: w('B', [1.5, 10, -14.5]), wait: 3, say: [[20, 'Ring that bell with {zap}. Somebody downstairs would like a colder hob.']] },
      cube: { at: w('B', [13.4, 17.5, -16.8]), wait: 3, say: [[14, 'There is a stock cube on that plank, by the rim. One nudge and it is in.']] },
      potB: { at: w('B', over), wait: 1.5, size: 3, say: [[12, 'Now you. In after it.']] },
      wet: { at: () => a.copy(this.liftC.pos), wait: 7, say: [[14, 'Too wet. There is a bell upstairs with a cold setting. Take the whisk. {use}']] },
      nothing: { at: () => (this.G.p.pos.z > 24 ? w('C', [0, 0, 22]) : a.copy(this.liftC.pos)), wait: 4, say: [[12, 'Nothing to climb. A pity about that stock cube you left upstairs. Or stir up some wind.']] },
      ashore: { at: w('C', [0, 0, 20]), wait: 3, size: 2 },
      climb: { at: w('C', [-9, .1, 9.4]), wait: 4, size: 2, say: [[16, 'Run straight at the stock cube and keep going. Its walls are floors.']] },
      smallest: { at: w('C', over), wait: 2, size: 3, say: [[16, 'S, O, U. They are steps. The letter P is on holiday.']] },
    } });
    // The whirlwind is the one new trick down here, so it gets a prompt where it is needed.
    const rings = V(...w('B', [-3, 1.7, -4.6])); this.L.every(() => { const p = this.G.p; if (this.now === 'B' && has() && !this.stage && p.mode === 'walk' && p.pos.distanceTo(rings) < 4) this.G.prompt(p.tools.current !== 'whisk' ? '{next} Take out the Whisk' : p.tools.whirls?.some(o => !o.dead) ? '{move} Step into the wind' : '{tool} Stir up a whirlwind'); });
  }
  // Night outside, and what hangs on a wall as big as a field.
  garden(L, room) {
    const S = L.S; room.deco(S.sphere(11), { pos: [-58, 42, -130], color: '#fff2cc', mat: 'glow', shadow: false }); for (const [x, y, z, r, c] of [[-70, -22, -96, 40, '#2c4a7a'], [-22, -30, -118, 44, '#243a6a'], [-96, -18, -60, 34, '#2f5580']]) room.deco(lump(r, r * .8, r), { pos: [x, y, z], color: c, mat: 'cloth', shadow: false });
    const words = labels(L); words.add(room, { text: 'KITCHEN RULES', small: 'no running. no stirring. no geese', pos: [27.95, 27, -13], rot: [0, -Math.PI / 2, 0], w: 15, h: 7, bg: '#fff3d6', ink: '#b8322a' });
    for (const [y, z, s] of [[24, 17, 1], [29.4, 13, .8], [28.6, 20, .7]]) L.set('plate', room, { pos: [27.9, y, z], up: [-1, 0, 0], scale: s * 1.3, solid: false });
    for (let i = 0; i < 12; i++) P2(room, S, i);
  }
  // Struck from the side it goes that way. Struck from the front or back it works along the row and comes back.
  moveSalt(i) { const s = this.salt; if (s.t < 1) return; const side = i?.dir ? i.dir.x : 0; let w = s.way; if (Math.abs(side) > .6) { w = Math.sign(side); if (!s.slots[s.i + w]) w = -w; } else if (!s.slots[s.i + w]) w = -w; s.way = w; s.from = s.x; s.i += w; s.t = 0; const hop = () => { s.wait = false; this.G.emit('swish'); }; if (s.seen[s.i]) return hop(); s.seen[s.i] = s.wait = true; this.show(s, [s.slots[s.i], 11, -17], '#7fe3ff', hop, 2.9); }
  lightHob() { const G = this.G; if (this.isHot) return; if (!this.visits.B) { G.emit('ding'); return G.say('Child lock. It comes off when somebody down in the soup asks nicely.'); } this.isHot = true; this.dial.nudge.retire(); this.show(this.dial, [POT.x, 9, -9], '#ffa04a', () => { G.emit('boil'); G.emit('open'); G.cam.shake(.25); G.after(1.4, () => G.say('That has lit the big one. Something in the pot just said "ooh".')); }, 3.2); }
  level() { return COLD + (HOT - COLD) * smooth(this.hot); }

  // ---- the middle layer: pea ------------------------------------------------------
  peaKitchen() {
    const { L, G } = this, S = L.S, T = THEMES.pea, room = this.layers.B.body, P = painter(room, T, 'real'), at = p => this.w('B', p); this.roomB = room;
    P(S.pipe(SEA_R, POT.h * K, 5), [0, RIM_UP - POT.h * K / 2, 0], THEMES.tomato.potIn, { mat: 'glaze' }); P(S.torus(SEA_R + 2.5, 3.4), [0, RIM_UP, 0], THEMES.tomato.trim, { mat: 'brass' });
    this.measure(room, THEMES.tomato.trim, '#d63c2e', [[-3.4, ['TOO LOW']], [5, ['HALF A PINT', 'PLENTY', 'ENOUGH FOR TWO', 'STOP HERE', 'NEARLY LUNCH']], [9.6, ['RATHER A LOT', 'NO BATHING', 'ONE GOOSE', 'SECONDS', 'TOO MUCH CHEF']]]);
    kitchen(P, { table: false, shelf: false, low: false, ruin: true, top: 26, east: false, lamp: false }); this.cliffs(P, '#7f9a52');
    this.seaB = L.body({ name: 'seaB', pos: at([0, HOT, 30]), dynamic: true }); this.seaB.deco(S.cyl(78, 1, .02), { pos: [0, -.5, -30], color: '#6cae48', mat: 'soup' });
    // Toast to arrive on. It rises and falls with the soup.
    const toast = this.raft = L.body({ name: 'raft', pos: at([0, HOT, 34]), update: (g, t) => { if (!this.stage) g.group.position.y = this.level() + .2 + Math.sin(t * .9) * .12; g.group.rotation.z = Math.sin(t * .7) * .02; } }); this.crouton(toast, [0, 0, 0], [7.5, 1.6, 7.5]); L.set('chalkboard', toast, { pos: [-2.2, .36, -1.6], turn: .35, scale: 1.1, text: ['SOUP LOW?', 'ASK', 'UPSTAIRS'] });
    // Croutons that ride the current round and round.
    this.croutons = []; for (let i = 0; i < 8; i++) { const n0 = i / 8 * 6.283 + .4, c = L.body({ name: 'crouton', pos: at([Math.cos(n0) * 42, HOT, -Math.sin(n0) * 42]), rot: [0, n0, 0], update: (g, t) => { const n = n0 + this.drift; g.group.position.set(2000 + Math.cos(n) * 42, this.level() - 3.4 * (1 - smooth(this.hot)) + .3 + Math.sin(t * 1.1 + i) * .15, -Math.sin(n) * 42); g.group.rotation.set(Math.sin(t + i) * .03, n, Math.cos(t * .8 + i) * .03); } }); this.crouton(c, [0, 0, 0], [5, 1.8, 5]); this.croutons.push(c); L.buttons([0, 1, 2].map(k => at([Math.cos(n0) * (40.8 + k * 1.2), 3, -Math.sin(n0) * (40.8 + k * 1.2)]))); }
    L.actor(() => { const p = this.stirrer.at.sky.toWorld(this.stirPoint(5.9, .07)), l = new Ladle(G, { index: 2, pos: p, up: V(0, 1, 0), body: this.stirrer.at.sky }); return G.add(l); });
    L.actor(() => { for (let i = 0; i < 12; i++) { const p = this.stirrer.at.sky.toWorld(this.stirPoint(1.2 + i * .36, .12)); G.coins.put(p, V(0, 1, 0), this.stirrer.at.sky); } });
    L.set('chalkboard', room, { pos: [26, 0, 14], turn: Math.PI + .9, scale: 1.2, text: ['SPOON STOP', 'EVERY', 'SO OFTEN'] });
    // Things to do on the floor of the pea kitchen.
    L.grant('whisk', at([-10, 0, 6]));
    L.buttons([...L.line(at([0, 0, 21]), at([0, 0, 9]), 6), ...L.line(at([12, 0, 18]), at([22, 0, 4]), 6), ...L.line(at([-18, 0, 16]), at([-18, 0, -2]), 7), ...L.line(at([1, 10, -11]), at([14, 10, -10.4]), 6)]); L.prop('crate', at([14, 0, 2])); L.prop('crockery', at([-20, 0, 20])); L.prop('fizz', at([18, 0, 14])); L.prop('trunk', at([-19, 0, -12])); L.prop('pot', at([22, 10, -20]));
    L.say(at([24, 0, 19]), 6, 'Somebody is stirring. It is me. The spoon comes round again if you miss it.'); L.check(at([-3, 0, 1])); L.check(at([2, 10, -12]));
    // A chopping block to stir on: from here the whirlwind just reaches the worktop.
    P(S.cyl(4.2, 1.7, .3), [-3, .85, -4.6], T.wood, { mat: 'wood' }); P(S.torus(2.6, .12), [-3, 1.72, -4.4], T.trim, { mat: 'glow', soft: true }); P(S.torus(1.6, .1), [-3, 1.72, -4.4], T.trim, { mat: 'glow', soft: true });
    // Steps up to the rim of the next pot, and the stock cube waiting to be nudged in.
    P(S.cyl(1.9, 2.6, .2), [17.4, 11.3, -12.4], '#c8794a', { mat: 'metal' }); P(S.cyl(1.9, 5.2, .2), [16.8, 12.6, -16.8], '#e2b04a', { mat: 'metal' }); P(S.box(3.4, .4, 2.6, .1), [14.2, 17.3, -16.8], T.wood, { mat: 'wood' });
    this.cubeB = L.body({ name: 'cube', pos: at([13.4, 18.15, -16.8]), update: (g, t, dt) => this.dropCube(g, dt) }); this.stock(this.cubeB, .6);
    this.potB = L.body({ name: 'potB', pos: at([POT.x, POT.y + .2, POT.z]), dynamic: true }); pot(painter(this.potB, T, 'real')); this.potB.deco(S.cyl(POT.r - .05, .2, .02), { pos: [0, INSIDE - 10.4 + BROTH / K, 0], color: '#4a2436', mat: 'soup' });
    this.islandB = L.body({ name: 'islandInB', parent: this.potB, pos: [0, INSIDE - 10.2, 0], scale: 1 / K }); kitchen(painter(this.islandB, THEMES.alphabet, 'mini'), { table: false, shelf: false, low: false });
    dressPea(L, room); this.bubbles = new Bubbles(L, this.seaB, 14, '#9ad84f', (rnd, out) => { const n = rnd() * 6.283, r = 41 + rnd() * 17; return out.set(Math.cos(n) * r, .05, Math.sin(n) * r - 30); });
    L.set('chalkboard', room, { pos: [-1.6, 10, -16.4], turn: .5, scale: 1.25, text: ['NEXT HOB', 'SIMMER', '/ BRRR'] }); L.say(at([0, 10, -13]), 5, 'That bell sets the next hob down. It has two settings: "simmer" and "brrr".');
    this.lever = L.switch(at([1.5, 10, -14.5]), () => this.freeze());
  }
  // The inside of the pot has measuring lines, which are cheering to a cook and alarming to anybody swimming under them.
  measure(room, line, ink, marks) {
    const S = this.L.S, R = SEA_R - .25; for (const [y, words] of marks) {
      room.deco(S.torus(R, .14), { pos: [0, y - 1.7, 0], color: line, mat: 'brass', shadow: false });
      [-1.05, .3, 1.5, 2.6, 3.9].forEach((mid, k) => { const text = words[k % words.length], n = text.length; [...text].forEach((c, i) => { if (c === ' ') return; const q = mid + (i - (n - 1) / 2) * .042; room.deco(letter(c, .1), { pos: [Math.sin(q) * R, y - 1.2, -Math.cos(q) * R], rot: [0, -q, 0], scale: 2.6, color: ink, mat: 'glaze', shadow: false }); }); });
    }
  }
  crouton(body, pos, [w, h, d]) { const S = this.L.S; body.add(S.box(w, h, d, .4), { pos: [pos[0], pos[1] - h / 2 + .4, pos[2]], color: '#d9974a', mat: 'crumb' }); body.deco(S.box(w - .9, .2, d - .9, .1), { pos: [pos[0], pos[1] + .36, pos[2]], color: '#f3cd8c', mat: 'crumb' }); }
  // The kitchen floor is a table-top island: give it thick, crumbly sides that go down into the soup.
  cliffs(P, color) { const S = this.L.S; P(S.box(51.6, 16, 49.6, 2.4), [2, -8.6, -1], color, { mat: 'stone' }); }
  stock(body, r) { const S = this.L.S; body.add(S.box(r * 2, r * 2, r * 2, r * .3), { color: '#b9683a', mat: 'crumb', solid: r > 2 }); for (const [x, z, sx, sz] of [[0, 0, 2.03, .5], [0, 0, .5, 2.03]]) body.deco(S.box(r * sx, r * 2.03, r * sz, r * .05), { color: '#ffd865', mat: 'glaze' }); }
  freeze() { const G = this.G; this.isFrozen = !this.isFrozen; G.emit('flip'); G.say(this.isFrozen ? 'Set to "brrr". The soup downstairs has gone very quiet.' : 'Back to "simmer". Somewhere below, a splash.'); }
  dropCube(g, dt) {
    const c = this.cubeB; if (c.sent === undefined && this.now === 'B') { const p = this.G.p, d = a.copy(p.heart(b)).sub(g.group.position); if (d.length() < 1.75) { c.sent = 0; c.from = g.group.position.clone(); this.G.emit('whack'); this.G.say('Stock cube away. It will be bigger when you see it next.'); } }
    if (c.sent !== undefined && c.sent < 1) { c.sent += dt * 1.3; const t = Math.min(1, c.sent); g.group.position.copy(c.from).add(a.set(-4.6 * t, 2.2 * t - 5.2 * t * t, 0)); g.group.rotation.set(t * 3, 0, t * 4); if (c.sent >= 1) { this.G.emit('splash'); this.G.fx.burst(g.group.position, { color: '#c98a4e', n: 30 }); g.setEnabled(false); } }
  }

  // ---- the bottom layer: alphabet ---------------------------------------------------
  broth() {
    const { L, G } = this, S = L.S, T = THEMES.alphabet, room = this.layers.C.body, P = painter(room, T, 'real'), at = p => this.w('C', p); this.roomC = room; this.skyC = this.skyFrame('C', THEMES.pea, { table: false, shelf: false, ruin: true, top: 26, east: false, lamp: true });
    P(S.pipe(SEA_R, POT.h * K, 5), [0, RIM_UP - POT.h * K / 2, 0], THEMES.pea.potIn, { mat: 'glaze' }); P(S.torus(SEA_R + 2.5, 3.4), [0, RIM_UP, 0], THEMES.pea.trim, { mat: 'brass' });
    this.measure(room, '#8f7ad0', '#ffc561', [[3.5, ['HARDLY ANY', 'A THIMBLE', 'CRUMBS', 'ONE NOODLE', 'WHO IS THERE?']]]);
    kitchen(P, { table: false, shelf: false, low: false, ruin: true, top: 22, east: false, lamp: false }); this.cliffs(P, '#3a2f63');
    this.seaC = L.body({ name: 'seaC', pos: at([0, BROTH, 0]) }); this.seaC.deco(S.cyl(SEA_R + .3, 1, .02), { pos: [0, -.5, 0], color: '#3a1c2c', mat: 'soup' });
    this.iceC = L.body({ name: 'iceC', pos: at([0, BROTH, 0]) }); dressIce(L, this.iceC, .1); this.ice = this.iceC.add(S.cyl(SEA_R + .5, 2, .02), { pos: [0, -.9, 0], color: '#7fb4e8', mat: 'glaze', surface: { ice: true } }); 
    // Arrive on a letter O, naturally.
    const o = this.saucer = L.body({ name: 'saucer', pos: at([0, BROTH, 50]), update: (g, t) => { g.group.position.y = BROTH + .25 + (this.isFrozen ? 0 : Math.sin(t * .8) * .12); } }); o.add(S.cyl(3, .8, .3), { pos: [0, 0, 0], color: '#ffc561', mat: 'glaze' }); o.deco(S.torus(2.7, .4), { pos: [0, .4, 0], color: '#ffe0a0', mat: 'glow' });
    this.words = [new Words(L, { at: at([-9.5, BROTH + .2, 35]), words: ['BUM', 'TOO WET', 'BRRR', 'CHILL IT'], secret: ['RUN!'], size: 3.4, hold: 5 }), new Words(L, { at: at([-40, BROTH, -22]), words: ['PARP', 'PANTS', 'WOBBLE'], size: 4, face: 1.2, hold: 6 }), new Words(L, { at: at([42, BROTH, 4]), words: ['BOTTOM', 'NOODLE', 'LUMPY'], size: 4, face: -1.3, hold: 7 })];
    // The stock cube that was dropped from above. It has its own down on every face.
    this.cubeC = L.body({ name: 'bigCube', pos: at([-9, 120, 1]), rot: [0, .0, 0], update: (g, t, dt) => this.landCube(g, dt) }); this.stock(this.cubeC, 7.2); this.cubeC.gravity({ kind: 'surface', shape: S.box(14.4, 14.4, 14.4, 2.16), range: 3, priority: 1 });
    // Letters that climb to the rim of the smallest pot.
    this.steps = [['S', -1.5, 12.2, -13.4], ['O', -.4, 14.2, -17.6], ['U', 1.4, 16, -14.2]].map(([c, x, y, z], i) => { const s = L.body({ name: 'step', pos: at([x, y, z]), update: (g, t) => { g.group.position.y = y - (1 - smooth(this.rise || 0)) * 6 + Math.sin(t + i) * .1; } }); s.add(S.box(3.2, .7, 3.2, .3), { pos: [0, -.35, 0], color: '#5a4aa0', mat: 'glaze' }); s.deco(letter(c, .1), { pos: [0, .06, 1.1], rot: [-Math.PI / 2, 0, 0], scale: 2.2, color: '#ffc561', mat: 'glow' }); return s; });
    this.potC = L.body({ name: 'potC', pos: at([POT.x, POT.y + .2, POT.z]), dynamic: true }); pot(painter(this.potC, T, 'real')); this.potC.add(S.cyl(POT.r - .1, .8, .05), { pos: [0, 1.2, 0], color: '#2a1420', mat: 'soup' });
    L.actor(() => G.add(this.stuck = new StuckLadle(G, { pos: V(...at([POT.x, POT.y + 1.85, POT.z])), onFree: () => this.kick() })));
    dressDream(L, room);
    L.buttons([...L.line(at([0, 0, 20]), at([0, 0, 10]), 5), ...L.line(at([10, 0, 4]), at([20, 0, 16]), 6), ...L.line(at([2, 10, -11]), at([20, 10, -11]), 7)]); L.check(at([4, 0, 18])); L.check(at([-4, 10, -12]));
    // Buttons round the sides of the stock cube, and up the wall that is about to be the floor.
    L.actor(() => { for (let i = 0; i < 4; i++) for (const n of [[1, 0], [-1, 0], [0, 1]]) { const up = V(n[0], 0, n[1]); G.coins.put(this.cubeC.toWorld(V(n[0] * 7.8, -4 + i * 2.8, n[1] * 7.8)), up, this.cubeC); } });
    L.actor(() => { for (let i = 0; i < 6; i++) { G.coins.put(V(...at([0, BROTH + .8, 27 + i * 5])), V(0, 1, 0)); G.coins.put(V(...at([0, 1 + i * 2.1, SEA_R - .8])), V(0, 0, -1)); } });
  }
  landCube(g, dt) {
    if (this.now !== 'C' || this.cubeB.sent === undefined || g.landed) return; const p = this.G.p; if (!g.fall && (this.busy || !p.grounded || p.pos.z > 33)) return; // it waits for somebody to watch
    if (!g.fall) { this.G.emit('gate'); this.G.cam.cut({ pos: V(...this.w('C', [9, 2.2, 27])), look: () => b.copy(g.group.position), time: 3.9, blend: .6, fov: 62 }); }
    g.fall = (g.fall || 0) + dt; const y = Math.max(7.1, 120 - g.fall * g.fall * 11); g.group.position.y = y; g.group.rotation.set(Math.max(0, (y - 7.1) * .012), Math.max(0, (y - 7.1) * .02), 0);
    if (y <= 7.1) { g.landed = true; this.G.emit('slam'); this.G.cam.shake(1); this.G.say('Your stock cube has landed. Kindly walk on it. Yes, up the side.'); for (let i = 0; i < 40; i++) this.G.fx.ring(b.set(-2009, .4, 1), Y, i / 40, 26, '#ffd865', 1.6); }
  }

  // ---- going between layers ---------------------------------------------------------
  // hole: the pot mouth or steam column we leave by. The iris shuts, we move, and it opens on the other side.
  travel(id, o) {
    const { G } = this, p = G.p, from = p.pos.clone(), c = o.hole ? V(...o.hole) : from.clone(), colors = { A: ['#d8402a', '#ffb066'], B: ['#5f9a3c', '#dfe98a'], C: ['#2a1436', '#ffc561'] }[id], down = o.down !== false, r0 = Math.max(.8, Math.hypot(from.x - c.x, from.z - c.z)), n0 = Math.atan2(from.z - c.z, from.x - c.x);
    this.busy = true; this.iris.colors(...colors); this.iris.rate = 1.5; this.iris.want = 1; G.view.post.warp?.(1); G.emit(down ? 'splash' : 'portal'); if (down) G.fx.burst(from, { color: colors, n: 50, speed: 9, size: .8 });
    if (o.shot) G.cam.cut(o.shot);
    p.fly({ time: o.time || 1.15, up: p.up.clone(), keep: 0, at: (t, out) => { const r = r0 * (1 - t * .75), n = n0 + t * t * 9; return out.set(c.x + Math.cos(n) * r, from.y + (down ? -3.5 * t * t : 22 * t * t), c.z + Math.sin(n) * r); }, done: () => this.arrive(id, o) });
  }
  arrive(id, o) {
    const { G } = this, p = G.p, to = V(...this.w(id, o.to)), from = V(...this.w(id, o.from)), fwd = V(...(o.fwd || [0, 0, -1])); this.now = id; this.visits[id]++; if (!this.running) music({ A: 'soup1', B: 'soup2', C: 'soup3' }[id]); G.view.setLook(LOOKS[id]); G.view.post.warp?.(1); this.iris.k = 1; this.iris.want = 0; this.iris.rate = 1.2; p.pos.copy(from); p.vel.set(0, 0, 0); p.field = null; p.up.set(0, 1, 0); p.fwd.copy(fwd); p.look.identity(); G.cam.shot = null; G.cam.snap(p); o.swap?.();
    if (o.show) G.cam.cut(o.show); const land = () => { p.face(fwd, 1); this.busy = false; const g = this.L.spot(p.pos); p.setCheck(p.pos, fwd, g.body); G.emit('arrive'); o.done?.(); };
    p.fly({ time: o.rise || 1.5, up: V(0, 1, 0), keep: 0, at: arc(from, to, o.high ?? 6), done: land }); // rising a little forwards keeps the camera behind
  }
  diveB() {
    const G = this.G, first = this.visits.B === 0; if (this.isHot && this.egg < 0) this.egg = 0; const pos = V(...this.w('B', [9, 3, 50])), look = V(...this.w('B', [-11, 15, -10]));
    this.travel('B', { hole: [POT.x, 15, POT.z], from: [0, -9, 38], to: [0, this.level() + 1, 33.6], shot: { pos: t => a.set(POT.x + 2, 27 - t * 6, POT.z + 3), look: V(POT.x, 14, POT.z), up: V(0, 0, -1), time: 1.3, blend: .35 }, show: { pos, look, time: 3.4, blend: .5, fov: 62 }, done: () => {
      if (!this.isHot) { G.say('Smaller, damper, greener. And the soup is far too low. Someone upstairs should light the hob.'); } else if (!this.saidEgg) { this.saidEgg = true; G.say('I dropped an egg up here. Take your time. It certainly will.'); const e = this.eggTwin.at.sky.toWorld(V()); G.cam.cut({ pos: V(...this.w('B', [7, 3, 24])), look: e, time: 3, blend: .7, fov: 50 }); } if (first) this.wakeB(); } });
  }
  wakeB() { const { L, G } = this; for (const p of [[6, 0, 12], [8, 0, 14], [-14, 0, 12]]) { const s = L.spot(this.w('B', p), .1); G.spawn('pea', s.pos, { up: s.up }); } for (const p of [[-4, 10, -21], [17, 0, 5]]) { const s = L.spot(this.w('B', p), .1); G.spawn('forkupine', s.pos, { up: s.up, guard: 7 }); } }
  diveC() { const G = this.G; this.travel('C', { hole: this.w('B', [POT.x, 15, POT.z]), from: [0, -8, 54], to: [0, 0, 50], shot: { pos: t => a.set(2000 + POT.x + 2, 27 - t * 6, POT.z + 3), look: V(...this.w('B', [POT.x, 14, POT.z])), up: V(0, 0, -1), time: 1.3, blend: .35 }, show: { pos: V(...this.w('C', [6.5, 2.6, 57])), look: V(...this.w('C', [-8, 20, -10])), time: 3.4, blend: .5, fov: 62 }, done: () => { if (this.visits.C === 1) G.say(this.isFrozen ? 'Alphabet soup. Frozen solid. The letters are not pleased.' : 'Alphabet soup. It spells what it likes. Mostly rude things.'); } }); }
  upA() { const G = this.G; this.travel('A', { down: false, from: [2.6, 13, -17], to: this.landA.toArray(), fwd: [0, 0, 1], high: 8, rise: 1.7, swap: () => { if (this.egg >= 0) { this.egg = -1; this.eggTwin.pos.set(9, 31, -12); this.eggTwin.turn(0, 0, 0); G.after(2.5, () => G.say('I put the egg back. You were ages.')); } }, done: () => { if (!this.isHot) G.say('Gas tap, front of the cooker. Yours to reach, if you were as big as a doll\'s house.'); } }); }
  upB() { this.travel('B', { down: false, from: [2.6, 13, -17], to: [2.6, 10.1, -12], fwd: [0, 0, 1], high: 8, rise: 1.7 }); }

  // ---- the kick ---------------------------------------------------------------------
  finaleParts() {
    const { L, G } = this, S = L.S; L.actor(() => { const lift = (id, p, leave, body) => G.add(new Lift(G, { pos: V(...this.w(id, p)), up: V(0, 1, 0), leave, body })); this.liftB = lift('B', [2.3, HOT + .56, 36], () => this.upA(), this.raft); this.liftC = lift('C', [-1.8, BROTH + .65, 51.2], () => this.upB(), this.saucer); });
    // Croutons that lead out of the tipping pot. They live on the tilting surface of the soup.
    this.surf = L.body({ name: 'surf', parent: this.seaB, pos: [0, 0, 0], dynamic: true }); for (const [x, s] of [[3, 27.5], [-1, 33], [3, 38.5], [-2, 44], [1, 49.5]]) this.crouton(this.surf, [x, .2, s - 30], [6, 1.8, 5]);
    L.actor(() => { this.surf.setEnabled(false); }); L.actor(() => { for (const [x, z] of [[3, 27.5], [-1, 33], [3, 38.5], [-2, 44]]) for (const d of [-1.2, 1.2]) G.coins.put(this.surf.toWorld(V(x + d, 1.2, z - 30)), V(0, 1, 0), this.surf); });
    // What comes down with the pots. floor(): how far a thing has sunk into the ground, and which way is out.
    const things = [['pea', 3, 1.2], ['teacup', 1.8, 1.4], ['cookie', 2.4, 1.6], ['carrot', 1.8, .8], ['cheese', 1.4, 1.4], ['jamjar', 1.6, 1.1], ['pea', 4, 1.6], ['saltshaker', 2, 1.4]], wall = (p, r, out) => { const sunk = p.z + r - SEA_R; if (sunk > 0) { out.set(0, 0, -1); return sunk; } return 0; };
    this.tumbleC = new Tumble(L, V(-2000), things.slice(1), (p, r, out) => { const sunk = (p.z < 24 ? 0 : BROTH) - p.y + r; if (sunk > 0 && sunk < 4) { out.set(0, 1, 0); return sunk; } return wall(p, r, out); });
    this.tumbleB = new Tumble(L, V(2000), things, (p, r, out) => { if (p.z < 24) { const sunk = r - p.y; if (sunk > 0) { out.set(0, 1, 0); return sunk; } } const h = r - this.seaB.toLocal(p, b).y - .4; if (h > 0) { out.set(0, Math.cos(this.layers.B.tilt), -Math.sin(this.layers.B.tilt)); return h; } return 0; });
    // There is always one more pot. Seen for a moment at the very end.
    this.outer = L.body({ name: 'outerPot', pos: [2, -34, 0], dynamic: true }); this.outer.deco(S.pipe(96, 60, 5), { pos: [0, 0, 0], color: '#3b3f86', mat: 'glaze' }); this.outer.deco(S.torus(98.5, 4), { pos: [0, 30, 0], color: '#ffd36b', mat: 'brass' }); this.outer.deco(S.cyl(96, 1), { pos: [0, 10, 0], color: '#e8a03c', mat: 'soup' }); const big = L.body({ name: 'outerGoose', parent: this.outer, pos: [-64, 6, -128], rot: [.35, .45, 0], scale: 15 }); gooseHead(painter(big, THEMES.pea, 'sky')); L.actor(() => { this.outer.group.visible = false; });
    // And somebody enormous looks in from the south while you run.
    const peer = L.body({ name: 'peer', parent: this.skyC, pos: [10, 5.5, 2], rot: [.22, Math.PI, 0], scale: 2.6 }); gooseHead(painter(peer, THEMES.pea, 'sky'));
  }
  kick() {
    const G = this.G, p = G.p; this.isHot = true; this.hot = 1; this.seaB.group.position.y = HOT; this.stage = 1; this.stageT = 0; this.isFrozen = true; this.words[0].shout('RUN!'); G.emit('gate'); G.cam.shake(1); G.say('You have kicked the bucket. Pot. All of them, by the feel of it. Run!'); this.liftC.setOn(false); const from = p.pos.clone();
    p.fly({ time: 2, up: V(0, 1, 0), keep: .2, at: arc(from, V(...this.w('C', [9, .4, 6])), 7, 0), done: () => { p.setCheck(p.pos, V(0, 0, 1)); this.running = true; this.tumbleC.start(); } }); music('final');
  }
  toB() { const G = this.G; this.running = false; this.stage = 2; this.stageT = 0; this.surf.setEnabled(true); this.raft.setEnabled(false); this.liftB.setOn(false); for (const c of this.croutons) c.setEnabled(false); this.potB.group.rotation.x = 1.45; this.potB.group.position.set(2000 + POT.x, POT.y + 5, POT.z + 9); this.tumbleC.stop(); this.travel('B', { down: false, time: .9, from: [POT.x, 15, -3], to: [8, .3, 10], fwd: [0, 0, 1], high: 5, done: () => { this.running = true; this.tumbleB.start(); G.say('One pot down. This one is going as well. Mind the peas.'); } }); }
  toA() { const G = this.G; this.running = false; this.stage = 3; this.stageT = 0; this.tumbleB.stop(); this.travel('A', { down: false, time: .9, from: [POT.x, 15, -4], to: [-6, TABLE.y + .2, 16], fwd: [0, 0, -1], high: 12, rise: 3, swap: () => { this.egg = .55; this.topple(this.potA, 1.45); this.outer.group.visible = this.spill.group.visible = true; }, done: () => { G.cam.cut({ pos: V(70, 74, 150), look: V(-14, 14, -40), time: 3.6, blend: 1, fov: 58 }); G.say('Ah. Yes. I was hoping you would not see that. There is always one more pot.'); G.after(3.8, () => { this.outer.group.visible = false; }); } }); }
  topple(t, r) { t.turn(r, 0, 0); t.pos.set(POT.x, POT.y + 5, POT.z + 9); }
  // How far a layer has tipped depends on how far the hero has run, so nobody is ever left behind.
  tip(dt) {
    const p = this.G.p, id = this.stage === 1 ? 'C' : 'B', l = this.layers[id]; if (this.stage > 2) return; if (this.running && !p.dead) this.stageT += dt;
    const along = id === 'C' ? p.pos.z : this.seaB.toLocal(p.pos, a).z + 30, by = Math.max((along - 8) / (id === 'C' ? 46 : 34), Math.min(.6, (this.stageT - 5) / 14)), goal = this.running ? 1.5 * Math.max(0, Math.min(1, by)) : .06; l.tilt += (goal - l.tilt) * ease(1.6, dt); l.pull.dir.set(0, -Math.cos(l.tilt), Math.sin(l.tilt));
    if (id === 'C') this.iceView.pitch = Math.max(.13, Math.min(1.2, l.tilt + .16)); // as down swings round, look from higher up, or the ice gets between the camera and the hero
    const l2 = id === 'C' ? this.tumbleC : this.tumbleB; l2.update(dt, l.pull.dir, p.pos, this.L.rnd, this.G); if (this.running && Math.random() < dt * 1.5) this.G.cam.shake(.16);
    const sky = id === 'C' ? this.skyC : this.skyB; hingeX(sky.group, b.set(l.at.x, RIM_UP - POT.h * K, SEA_R), sky.home0, l.tilt); if (id === 'B') this.seaB.group.rotation.x = -l.tilt;
    if (id === 'C') { const k = smooth(this.stageT + this.stage1T); this.potC.group.rotation.x = k * 1.45; this.potC.group.position.set(-2000 + POT.x, POT.y + .2 + k * 4.8, POT.z + k * 9); }
    if (this.running && p.mode === 'walk' && p.pos.y > RIM_UP - 1.2 && p.pos.z > 24) id === 'C' ? this.toB() : this.toA();
  }

  // ---- every step ---------------------------------------------------------------------
  tick(dt, t) {
    const { G } = this, p = G.p; if (!p) return; this.time = t; this.sparkle(dt); for (const k of this.kin) k.update(dt, t); this.iris.update(dt); this.hot += Math.max(-dt * .4, Math.min(dt * .4, (this.isHot ? 1 : 0) - this.hot)); if (this.isHot && !this.stage) this.stir(dt, p); if (this.stage === 1) this.stage1T = (this.stage1T || 0) + dt;
    this.slowT += dt * { A: 1, B: .22, C: .1 }[this.now]; this.moveLinks(dt, t); this.steam.update(dt, .35 + this.hot * .65, { A: 1, B: .22, C: .1 }[this.now]); this.bubbles.update(dt, this.now === 'B' ? this.hot : 0, G, p.pos); this.echoes(dt); if (!this.stage) this.seaB.group.position.y = this.level(); this.iceC.group.visible = this.ice.on = this.isFrozen; for (const w of this.words) { w.frozen = this.isFrozen && this.now !== 'B' && !this.stage; if (this.now === 'C') w.update(dt, G.view.cam.position); }
    if (this.now === 'C' && !this.rise && p.pos.y > 9.5 && p.grounded && p.pos.z < -8) this.rise = .01; if (this.rise) this.rise = Math.min(1, this.rise + dt * .5);
    if (this.stage) this.tip(dt); if (p.mode === 'walk' && !p.dead && !this.busy) this.wet(dt, p);
  }
  // Soup: jump in the right pot and you travel, touch any other soup and it hands you back.
  wet(dt, p) {
    const l = this.layers[this.now], y = p.pos.y, x = p.pos.x - l.at.x, z = p.pos.z, inPot = Math.hypot(x - POT.x, z - POT.z) < POT.r + .2;
    if (this.now === 'A' && !this.stage && inPot && y > 12 && y < 16) return this.diveB(); if (this.now === 'B' && !this.stage && inPot && y > 12 && y < 16) return this.diveC();
    const surface = this.now === 'A' ? .8 : this.now === 'B' ? (this.stage ? HOT : this.level()) : BROTH; let depth = surface - y; if (this.now === 'C' && this.isFrozen) depth = -1; if (this.stage === 2) depth = -this.seaB.toLocal(p.pos, a).y; if (this.now === 'A' && (Math.abs(x - 2) > 27 || Math.abs(z + 1) > 26)) depth = -1;
    if (depth > .1) { if (!this.sink) { this.G.emit('splash'); this.G.fx.burst(p.pos, { color: { A: '#ff7a4a', B: '#a9d158', C: '#ffc561' }[this.now], n: 30, speed: 6 }); } this.sink += dt; p.safeT = .6; p.vel.multiplyScalar(Math.exp(-7 * dt)); p.vel.addScaledVector(p.up, 24 * dt); if (this.sink > .75) { this.sink = 0; p.respawn(false); if (this.now === 'C' && !this.saidWet) { this.saidWet = true; this.G.say('Too wet to walk on. The hob upstairs does have a cold setting.'); } } } else if (p.grounded || depth < -3) this.sink = 0; // hopping about in it does not start the count again
  }
  // The spoon goes round with its bowl first. Nobody should have to stand about waiting for it, so it hurries when it is
  // a long way from somebody on a crouton, and slows to a stroll as it reaches them or carries them.
  stir(dt, p) {
    const on = p.ground?.body, i = this.croutons.indexOf(on), aboard = on === this.stirrer.at.sky; let rate = aboard ? .09 : .13;
    if (i >= 0) this.riding = 1; else if (aboard || p.pos.y > 6 || Math.abs(p.pos.x - 2002) < 25) this.riding = 0;
    if (this.now === 'B' && this.riding) { const n = Math.atan2(-p.pos.z, p.pos.x - 2000), gap = (((n - this.spin) % TAU) + TAU) % TAU; rate = .12 + .4 * smooth((gap - .5) / 1.1) * (gap > TAU - .25 ? 0 : 1); }
    this.rate = (this.rate || .13) + (rate - (this.rate || .13)) * ease(1.6, dt); this.spin += dt * this.rate; this.drift += dt * .036;
  }
  moveLinks(dt, t) {
    const G = this.G, here = this.now === 'A', B = this.board, s = this.salt, lands = (p, k = .5) => { if (here) { G.emit('slam', p); G.cam.shake(k); } };
    const FLAT = 2.034; if (B.down && B.angle < FLAT) { B.speed += (Math.sin(B.angle) * 2.6 + .7) * dt; B.angle += B.speed * dt; if (B.angle >= FLAT) { B.angle = FLAT; if (B.speed > .6) { B.angle -= .002; B.speed *= -.28; lands(b.set(1, 4, 3), .6); for (let i = 0; i < 24; i++) G.fx.puff(a.set(-1.5 + i * .2, 4.3, 3), Y); } else B.speed = 0; } B.turn(B.angle, 0, 0); }
    if (s.t < 1 && !s.wait) { s.t = Math.min(1, s.t + dt * 1.1); s.x = s.from + (s.slots[s.i] - s.from) * smooth(s.t); if (s.t === 1) lands(s.pos, .35); }
    const on = smooth((s.x - 21.3) / 2), be = this.beam, want = s.i === 2 && s.t > .7 ? 1 : -1; be.lean += (want - be.lean) * ease(2.6, dt); const mid = (SCALE.low + SCALE.high) / 2, half = (SCALE.high - SCALE.low) / 2; this.panN.pos.y = mid - be.lean * half + Math.sin(t * 1.1) * .05; this.panS.pos.y = mid + be.lean * half - Math.sin(t * 1.1) * .05; be.turn(Math.asin(be.lean * half / SCALE.half) * -1, 0, 0);
    s.pos.set(s.x, 10 + (this.panN.pos.y - 10) * on + Math.sin(Math.PI * s.t) * 1.6, -17); s.turn(0, 0, Math.sin(Math.PI * s.t * 2) * .16);
    const d = this.dome; if (d.t >= 0 && d.t < 3) { d.t += dt; d.pos.set(SHELF.x - d.t * 7, SHELF.y + d.t * 9 - d.t * d.t * 9, 7 - d.t * 2); d.turn(0, 0, d.t * 2.4); if (d.t >= 3) for (const k in d.at) d.at[k].setEnabled(false); }
    this.dial.a += ((this.isHot ? -1.57 : 0) - this.dial.a) * ease(6, dt); this.dial.turn(0, 0, this.dial.a); for (const k in this.flames.at) { const f = this.flames.at[k].group; f.visible = this.hot > .02; f.scale.set(1, .5 + this.hot * .6 + Math.sin(t * 13) * .12, 1); }
    this.stirrer.turn(0, this.spin, 0); this.gooseLife(dt, this.slowT);
    // The egg all but hangs in the air while we are below: time is slower above.
    if (this.egg >= 0) { const fast = this.now === 'A' ? (this.busy && this.stage ? .07 : .35) : this.now === 'B' ? .0012 : .0004; this.egg = Math.min(this.now === 'A' ? 1 : .55, this.egg + dt * fast); if (this.now !== 'A') this.egg = Math.max(this.egg, .4); const e = this.egg; this.eggTwin.pos.set(9 - 15 * e, 31 - 26.4 * e * e, -12 + 21 * e); this.eggTwin.turn(e * 7, 0, e * 4); if (e >= 1 && !this.fried) this.splat(); }
  }
  gooseLife(dt, t) { const g = this.gooseAt, lean = Math.sin(t * .8) * .04 + Math.sin((this.ouch || 0) * 26) * (this.ouch || 0) * .2; this.ouch = Math.max(0, (this.ouch || 0) - dt * 1.4); this.goose.turn(0, 1.15, lean); this.head.pos.set(g.x + 1.7, g.y + 4.1, g.z + .8); const look = this.now === 'A' && !this.isHot ? .9 : 1.25 + Math.sin(this.spin - .6) * .3; this.head.turn(.12 + Math.sin(t * .6) * .06, look, lean); }
  splat() {
    const { L, G } = this; this.fried = true; G.emit('slam'); G.emit('pop'); G.cam.shake(.8); for (const k in this.eggTwin.at) this.eggTwin.at[k].group.visible = false; const S = L.S, f = L.body({ name: 'fried', pos: [-6, TABLE.y, 9], dynamic: true }); f.deco(lump(3.1, .3, 2.8), { pos: [0, .1, 0], color: '#fffaf0', mat: 'glaze' }); f.add(S.egg(2.1, .9), { pos: [0, .15, 0], color: '#ffb52e', mat: 'jelly', surface: { bounce: 21, tag: 'unsafe' } }); G.fx.burst(b.set(-6, 5, 9), { color: ['#fffaf0', '#ffb52e'], n: 60, speed: 9 });
    G.say('Sunny side up. Your ladle is just above it. Do bounce.'); G.add(new Ladle(G, { index: 0, pos: V(-6, 9.4, 9), up: V(0, 1, 0) }));
  }
  // The small hero in the model and the giant one outside the window.
  echoes(dt) { if (!this.echo) return; const G = this.G, p = G.p, here = this.now === 'A', o = this.model.group.position; for (const m of this.echo) { m.root.visible = here && p.model.root.visible && (m.k > 1 || p.pos.distanceTo(o) < 14); if (!m.root.visible) continue; m.root.quaternion.copy(p.look); if (m.k < 1) m.root.position.copy(p.pos).divideScalar(K).add(o); else m.root.position.copy(p.pos).sub(o).multiplyScalar(K); m.hero.pose(p, dt); } this.marker.visible = here && p.pos.distanceTo(o) < 9; if (this.marker.visible) this.marker.position.copy(this.echo[0].root.position).add(a.set(0, .36 + Math.sin(this.time * 5) * .03, 0)); }
}
const Y = V(0, 1, 0), TAU = Math.PI * 2;
// One lick of gas: round at the bottom, drawn out to a point.
const flame = (r, h) => new THREE.LatheGeometry([[0, 0], [.55, .05], [.95, .18], [1, .32], [.72, .52], [.36, .76], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 9);
// Bunting along the top of the long wall.
function P2(room, S, i) { const z = -22 + i * 3.9; room.deco(new THREE.ConeGeometry(1.1, 2, 3).rotateX(Math.PI).rotateY(Math.PI / 2), { pos: [27.6, 32 - Math.sin((i % 6 + .5) / 6 * Math.PI) * 1.4, z], color: ['#d63c2e', '#ffd36b', '#fff6ea'][i % 3], mat: 'cloth', shadow: false }); }

// The last ladle, wedged in the smallest pot. Three good whacks and everything goes.
class StuckLadle extends Actor {
  constructor(G, o) { super(G, { ...o, r: 1, target: true }); this.onFree = o.onFree; this.n = 0; this.wob = 0; const m = ladleModel(false); m.scale.setScalar(1.7); this.root.add(m); this.root.position.copy(this.pos); }
  update(dt) { this.time += dt; this.wob *= Math.exp(-2.5 * dt); this.root.rotation.set(Math.sin(this.time * 17) * this.wob, 0, .16 + Math.cos(this.time * 13) * this.wob); if (this.free) { this.free += dt; this.pos.y += dt * 60 * this.free; this.root.position.copy(this.pos); this.G.fx.trail(this.pos, '#ffe28a', 2); if (this.free > 3) this.remove(); } else { if (Math.random() < dt * 8) this.G.fx.trail(this.heart(a), '#ffe28a', .6); if (this.G.p.pos.distanceTo(this.pos) < 5) this.G.prompt('{zap} Whack it loose', this); } }
  hit() { if (this.free) return false; if (this.wob > .12) return true; this.n++; this.wob = .3; this.G.emit('ding'); this.G.cam.shake(.3 + this.n * .15); if (this.n === 1) this.G.say('Wedged. Naturally. Hit it again.'); if (this.n === 3) { this.free = .01; this.target = false; this.onFree(); } return true; }
}
