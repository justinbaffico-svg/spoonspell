// The Folding Quad. A moonlit school town that folds up while you are standing in it.
// The walk: the quad, up High Street and over your own head, turned over like a page on to the top side,
// the pop-up bookshop, the map tower, the box square, the squeezing alley, the street that rolls itself up,
// and Clock Square, where the whole street closes into a loop and the bell tower comes down spire first.
// World axes: +y is up in the quad (y 0). The top side of town is at y 30.
import * as THREE from '../../vendor/three.module.min.js';
import * as S from '../engine/sdf.js';
import { Fold, Plate, Strip, MapTower, RollUp, span, boxSquare, popup, zigzag, melt, dart, ease, weld } from './kit/fold.js';
import { coach } from './kit/coach.js';
import { teach, LESSONS, flag } from './kit/welcome.js';
import { Bench, house, chimney, cobbles, lawn, paving, lampPost, washing, bikes, bush, fence, arrow, smoke, shade } from './kit/town.js';
const { PI, min, max, sin, cos, abs } = Math, V = () => new THREE.Vector3(), clamp = (v, a, b) => max(a, min(b, v)), TOP = 30, HALF = PI / 2;
const ROCK = new THREE.SphereGeometry(1, 22, 14), STONE = '#8c86b8', SHOPS = ['#c8536b', '#2fb3a4', '#e08a3a', '#5a7fe0', '#8f5ac0'];

export default {
  song: 'quad',
  look: { sky: ['#0a0f38', '#2c2f7c', '#d58aa0'], nebula: ['#6a4fc0', '#e08a7a', .8], stars: 1, moon: { dir: [-.42, .5, .72], size: 7, color: '#f6ecd0' }, fog: ['#3a3a86', 70, 420], hemi: ['#a9b8ff', '#8a6a9a', 1.7], sun: ['#dfe8ff', 2.9], rim: '#8fa8ff' },
  build(L) {
    const T = L.quad = {}; // handles for the test route
    cameras(L); quad(L, T); highStreet(L, T); hangingPlot(L, T); rooftops(L, T); bookshop(L, T); mapTower(L, T); boxes(L, T); alley(L, T); chase(L, T); clockSquare(L, T); paperPlane(L, T); guide(L, T); undersides(L, T);
    for (const s of [T.street, T.lawn, T.ring, T.alley, T.roll.strip]) weld(L, s.plates); weld(L, Object.values(T.sides).flatMap(s => s.plates)); // far fewer things to draw
  },
};

// How the camera sits when the player leaves it alone: low, so there is room for the town overhead.
function cameras(L) {
  L.cam(S.box(900, 400, 900), [0, 0, 0], { pitch: .25, lift: 1.9, dist: 9.4, fov: 60 });
  L.cam(S.box(24, 62, 48), [0, 15, 52], { pitch: .1, lift: 2, dist: 9.6, fov: 68 }); // High Street, all the way round
  L.cam(S.box(23.8, 18.5, 23.8), [145, TOP + 9, 18], { pitch: .16, lift: 1.7, dist: 8, fov: 70 }); // inside the box
  L.cam(S.box(92, 30, 24), [89, TOP + 10, 118], { pitch: .02, lift: 2.5, dist: 9, fov: 76, dir: [-1, 0, 0] }); // the rolling street
  L.cam(S.box(80, 70, 28), [14, TOP + 18, 118], { pitch: .12, lift: 2, dist: 9.6, fov: 68 }); // Clock Square and the wheel
  L.cam(S.box(19, 14, 18), [146, TOP + 5, 117], { pitch: .14, lift: 2.2, dist: 9.4, fov: 66, dir: [-1, 0, 0] }); // the corner, looking down the street that is about to misbehave
  L.every(() => { const p = L.G.p; if (L.G.cam.shot || L.quad.loop.moving) p.inv = max(p.inv, .2); }); // no biting while somebody is admiring the view
}

// ---- helpers ---------------------------------------------------------------------
// A spatula bell. Flashes a short line if it cannot be used yet.
// o.live: whether slapping it would do anything just now, which is when the prompt shows.
function bell(L, at, fn, o = {}) {
  const h = L.switch(at, fn, { needs: 'flip', ...o }), G = L.G; L.every(() => { const p = G.p, a = h.actor; if (a && a.ring <= 0 && p.mode === 'walk' && !G.cam.shot && G.save.tools.includes('spatula') && p.pos.distanceTo(a.pos) < 3 && o.live?.() !== false) G.prompt('{tool} Slap the bell'); }); return h;
}
// Houses down both sides of a street plate. step: metres of street per house.
function terrace(L, plate, o = {}) {
  const face = o.face ?? 7, from = o.from ?? 0, to = o.to ?? plate.len, step = o.step ?? 5.4, n = max(1, Math.round((to - from) / step)), w = (to - from) / n;
  for (const s of o.sides || [-1, 1]) for (let i = 0; i < n; i++) { if (o.skip?.(s, i)) continue; const d = o.d ?? 4.6, h = (o.h ?? 6.5) + (L.rnd() - .5) * (o.vary ?? 3); house(L, plate.body, [s * (face + d / 2), 0, from + (i + .5) * w], -s * HALF, { w: w - .1, d, h, shop: L.rnd() < (o.shops ?? .5) ? L.pick(SHOPS) : null, plain: o.plain, ...o.house }); }
}
// Little houses, lamps and trees for the short plates of a curl, thinned out so they never bump when it bends.
function curlDress(L, face = 7, every = 2, o = {}) { return (p, i) => { paving(L, p.body, p.w, p.len, o.road ?? 8); if (i % every === 0) for (const s of [-1, 1]) house(L, p.body, [s * (face + 2.1), 0, p.len / 2], -s * HALF, { w: p.len - .2, d: 4, h: o.h ?? 4.4, plain: true, shop: L.rnd() < .4 ? L.pick(SHOPS) : null }); else for (const s of [-1, 1]) if (i % 4 === 1 || every > 2) lampPost(L, p.body, s * (face - 1.6), p.len / 2, { h: 3.3 }); else bush(L, p.body, s * (face + 1.2), p.len / 2, .9); }; }
const inBox = (p, pl, m = 0) => { const l = pl.body.toLocal(p); return abs(l.x) < pl.w / 2 + m && l.z > -m && l.z < pl.len + m && l.y > -1 && l.y < 12; };

// ---- 1. the quad --------------------------------------------------------------------
function quad(L, T) {
  const Q = T.quad = new Plate(L, { w: 52, len: 52, pos: [0, 0, -26], thick: 2, tall: 44, priority: 0, side: 9, color: STONE, name: 'quad' }), b = Q.body; // the tall pull catches anyone who falls off the ceiling
  cobbles(L, b, { w: 9, len: 52, pos: [0, 0, 0] }); cobbles(L, b, { w: 21, len: 7, pos: [15, 0, 24.5] }); cobbles(L, b, { w: 21, len: 7, pos: [-15, 0, 24.5] });
  for (const [x, z, d] of [[-15.2, 13, 21], [15.2, 13, 21], [-15.2, 41.5, 18], [15.2, 41.5, 18]]) lawn(b, x, z, 19.5, d);
  L.start([0, .2, -20], [0, 0, 1]);
  // fountain and corner trees
  L.set('fountain', b, { pos: [0, 0, 28] }); for (const [x, z] of [[-12.2, 15.5], [19, 7], [-21, 47], [19, 47]]) L.set('tree', b, { pos: [x, 0, z], scale: 1.2 });
  for (const [x, z] of [[-5.6, 8], [5.6, 8], [-5.6, 20], [5.6, 20], [-5.6, 37], [5.6, 37], [-5.6, 49], [5.6, 49]]) lampPost(L, b, x, z);
  L.set('bench', b, { pos: [-7.6, 0, 14], turn: HALF }); L.set('bench', b, { pos: [7.6, 0, 14], turn: -HALF }); bikes(L, b, [-23, 0, 28], HALF, 6);
  // the school along the south, terraces round the rest
  const school = new Bench(L, b, [0, 0, -2.6]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) house(L, b, [s * (8.6 + i * 6.8), 0, -2.6], 0, { w: 6.7, d: 6, h: 9.5 - i * .6, wall: '#d7a58c', roof: '#3d4a8a', pitch: 3 });
  school.solid(S.box(10.4, 13, 6, .15), 0, 6.5, 0, '#d7a58c', 'stone'); school.deco(S.cone(6, .2, 5.5), 0, 15.6, 0, '#3d4a8a', 'toy'); school.box(4.4, 5.4, .3, 0, 2.7, 3.05, '#fff3dc'); school.box(3.7, 5, .3, 0, 2.5, 3.15, '#5a3546', 'wood'); L.set('clock', b, { pos: [0, 8.2, .5], up: [0, 0, 1], scale: 1.2 }); for (const s of [-1, 1]) { school.box(1.1, 2.4, .2, s * 3.6, 5.5, 3.05, '#ffd08a', 'glow'); L.set('banner', b, { pos: [s * 3.6, 9.4, .55] }); }
  for (const [z0, z1] of [[1, 19], [36, 52]]) { const n = Math.round((z1 - z0) / 6); for (let i = 0; i < n; i++) house(L, b, [29, 0, z0 + (i + .5) * (z1 - z0) / n], -HALF, { w: (z1 - z0) / n - .1, d: 5.6, h: 7 + L.rnd() * 2.5, shop: i % 2 ? L.pick(SHOPS) : null }); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) house(L, b, [s * (15.6 + i * 7), 0, 55], PI, { w: 6.8, d: 5.6, h: 8 + L.rnd() * 2, shop: i ? null : L.pick(SHOPS) });
  washing(L, b, [-12, 8.4, 52], [12, 8.8, 52], 9);
  L.buttons([...L.line([0, .3, -12], [0, .3, -5], 5), ...L.line([-15, .3, -18], [-15, .3, -8], 6), ...L.line([15, .3, 9], [15, .3, 20], 6), ...L.line([0, .3, 8], [0, .3, 22], 7)]);
  L.enemy('bunny', [-13, .3, 12]); L.enemy('bunny', [14, .3, -12]); L.prop('crate', [9, .3, 21]); L.prop('crate', [10.4, .3, 21]); L.prop('barrel', [-9, .3, 21.5]); L.prop('pot', [22, .3, 21]);
  L.near([0, 0, -19], 5, G => { const c = V(), l = V(); G.cam.cut({ pos: () => c.set(-7, 2.4, -17), look: () => l.set(9, 17, 3).lerp(c.clone().set(-34, 40, 118), ease((G.cam.shot.t - 1.3) / 1.5)), up: new THREE.Vector3(0, 1, 0), fov: 66, time: 4.2, blend: .9 }); });
  L.near([0, 0, -19], 5, () => L.G.after(1, () => L.G.say('Evening. The town was folded this morning. Nobody has checked whether it stopped.')));
  L.near([2, 0, 4], 4, () => L.G.say('There is a ladle up there. Yes, up. It is the right way up from where it is standing.'));
}

// ---- 2. High Street goes up and over ------------------------------------------------------
function highStreet(L, T) {
  const f = T.high = new Fold(L, { time: 6.2, warn: 1.1 }), p = 3.6, rise = p * (sin(PI / 12) + sin(PI / 6) + sin(PI / 4) + sin(PI / 3) + sin(5 * PI / 12)), wall = TOP - 2 * rise, ang = PI / 12;
  const H = T.street = new Strip(L, { base: T.quad, edge: 'N', w: 24, lens: [30, p, p, p, p, p, wall, p, p, p, p, p, 30], tall: 15, side: 0, folds: [f], hinge: true, name: 'high', color: STONE, bend: i => (i >= 7 ? ang * span(f.k, 0, .72) : i ? ang * span(f.k, .2, 1) : 0) });
  const flat = H.plates[0], up = H.plates[6], over = H.last, dress = curlDress(L);
  paving(L, flat.body, 24, 30); terrace(L, flat, { h: 8, from: 6, step: 6 }); for (const z of [5, 14, 23]) for (const s of [-1, 1]) lampPost(L, flat.body, s * 5.4, z); washing(L, flat.body, [-7, 8.6, 15], [7, 9, 15.4]); washing(L, flat.body, [-7, 8.4, 25], [7, 8.8, 25.4], 8);
  H.plates.forEach((q, i) => { if (i && i !== 6 && i !== 12) dress(q, i); }); paving(L, up.body, 24, up.len); terrace(L, up, { h: 5, vary: 1, step: 6.2 });
  paving(L, over.body, 24, 30); terrace(L, over, { h: 7, vary: 2.4, step: 6, from: 2, to: 26 }); for (const z of [3, 12, 21]) for (const s of [-1, 1]) lampPost(L, over.body, s * 5.4, z); washing(L, over.body, [-7, 8.2, 9], [7, 8.6, 9.4], 8); washing(L, over.body, [-7, 8.4, 19], [7, 8, 19.4]);
  // tea is still being served
  L.set('longtable', over.body, { pos: [-5.2, 0, 15.5], turn: HALF, scale: .5 }); L.set('teapot', over.body, { pos: [3.4, 0, 6.5], scale: 1.5 }); smoke(L, over.body, new THREE.Vector3(3.4, 2.2, 6.5), { rate: 14, up: 1.4, size: .8, color: ['#8a86a8', '#7a7698'] }); L.set('bench', over.body, { pos: [5.6, 0, 17], turn: -HALF });
  L.buttons([...L.line([0, .3, 30], [0, .3, 50], 8), ...H.line(33, 48, 5), ...H.line(52, 56, 2), ...H.line(60, 76, 6), ...H.line(82, 100, 8, 2.6)]);
  const E = (type, s, x) => L.enemy(type, H.at(s, x, .3)); E('bunny', 53, 2); E('bunny', 82, -2); E('kettle', 90, 3); E('brolly', 97, -3);
  L.near([0, 0, 40], 7, G => {
    const p0 = G.p.pos; f.to(1); G.say('Do not be alarmed. High Street does this.'); const a = V(), c = V(); G.cam.cut({ pos: () => a.set(1.2, 1.5, min(p0.z - 6, 38)), look: () => c.set(0, 4 + 13 * ease(f.k * 1.5), 62), up: new THREE.Vector3(0, 1, 0), fov: 82, time: 6.6, blend: .7 });
  });
  L.near(up.at(0, 0, 4), 7, G => G.say('Lovely wall. Used to be a road. Keep walking. It has not noticed.'), { body: up.body });
  L.near(over.at(0, 0, 5), 5, G => { G.say('And there is the quad, on the ceiling, where you left it.'); G.cam.cut({ pos: () => over.at(-3.4, 1.2, 0), look: () => over.at(1, 12, 22), up: new THREE.Vector3(0, -1, 0), fov: 82, time: 3, blend: .8 }); }, { body: over.body });

  // The turnover page at the far end. It carries you round to the top side of town.
  const g = T.turn = new Fold(L, { time: 3.6, warn: .8 }), P = T.page = new Strip(L, { parent: over.body, pos: [9, 0, 38], rot: [0, -HALF, 0], w: 16, lens: [18], tall: 13, side: .8, folds: [g], bend: () => PI * g.k, hinge: true, thick: 1, color: '#a08fd0', name: 'page' }), pg = P.last;
  cobbles(L, pg.body, { w: 14.6, len: 16.6, pos: [0, 0, .7], colors: ['#b9a6e0', '#a592d2', '#c9b8ea', '#d8b8d0'] }); for (const x of [-7, 7]) for (const z of [1.2, 16.8]) lampPost(L, pg.body, x, z, { h: 2.6 }); for (const x of [-7.6, 7.6]) fence(L, pg.body, [x, 2], [x, 16], { h: .8 });
  L.grant('spatula', over.at(0, 0, 23.5)); flag(L, over.at(-3.6, .3, 20), 6); L.near(over.at(0, 0, 19), 5, G => G.say('A spatula. Finally, something in this school that can turn things over.'), { body: over.body });
  L.near(pg.at(0, 0, 10), 6, G => G.after(7, () => { if (!G.had(1) && !g.goal) G.say('Or drop off the corner to the cricket lawn. It has a bell too. I merely mention it.'); }), { body: pg.body }); T.pageBell = bell(L, pg.at(0, .3, 9), () => { g.toggle(); if (g.goal) L.G.say('Hold on to your hat. This is the good bit.'); }); L.near(pg.at(0, 0, 6), 5, G => G.say('Slap the seam bell with your spatula: {tool}. Then stand very still, or do not.'), { body: pg.body });
  // The page is polite: it comes back for you if you are waiting at its other end.
  let idle = 0; L.every(dt => { const p = L.G.p, on = inBox(p.pos, pg); if (g.moving || on || !p.grounded) { idle = 0; return; } const l = over.body.toLocal(p.pos), waitHere = g.k > .9 && l.y > -1 && l.y < 6 && l.z > 25 && l.z < 31, waitThere = g.k < .1 && p.pos.y > TOP - 1 && p.pos.distanceTo(T.landing || p.pos) < 6 && T.landing; idle = waitHere || waitThere ? idle + dt : 0; if (idle > .8) { g.toggle(); idle = 0; } });
}

// ---- 3. ladle 1: the allotment overhead, and the cricket lawn that folds up to it -----------
function hangingPlot(L, T) {
  const y = 18, q = T.plot = new Plate(L, { pos: [8.75, y, -5], rot: [0, 0, PI], w: 13.5, len: 14, thick: 1.4, tall: 9, side: .5, color: '#6a4a52', name: 'plot' }), b = q.body;
  lawn(b, 0, 7, 12.6, 13, { y: .02 }); b.deco(S.egg(6, 4.4, 6), { pos: [0, -5, 7], color: '#5a3f56', mat: 'stone' }); b.deco(S.egg(3, 4, 3), { pos: [2, -8, 6], color: '#4c3550', mat: 'stone' });
  for (const x of [-6.3, 6.3]) if (x > 0) fence(L, b, [x, .6], [x, 13.4]); fence(L, b, [-6, .4], [6, .4]); fence(L, b, [-6, 13.6], [6, 13.6]); L.set('tree', b, { pos: [4.2, 0, 3], scale: .9 }); for (let i = 0; i < 4; i++) bush(L, b, -3 + i * 1.7, 11.6, .5); lampPost(L, b, 4.6, 11, { h: 2.6 }); L.set('bench', b, { pos: [4.4, 0, 7.4], turn: -HALF, scale: .8 });
  L.ladle(1, q.at(0, .5, 7)); L.buttons([q.at(-3, .5, 4), q.at(-3, .5, 7), q.at(-3, .5, 10), q.at(0, .5, 3.6)]);
  const f = T.lawnFold = new Fold(L, { time: 4.4 }), s = 0, p = 18 / [...Array(11)].reduce((t, _, i) => t + sin((i + 1) * PI / 12), 0), A = PI / 12;
  const C = T.lawn = new Strip(L, { base: T.quad, edge: 'E', shift: 28, w: 14, lens: [4, ...Array(11).fill(p), 14], tall: 8, side: .4, folds: [f], hinge: true, color: '#5a4a6a', name: 'lawn', bend: i => (i ? A * f.k : 0) });
  C.plates.forEach((q, i) => { lawn(q.body, 0, q.len / 2, 13.6, q.len, { kerb: false }); if (i > 0 && i < 12) for (const x of [-6.6, 6.6]) q.body.deco(S.box(.14, .9, .14), { pos: [x, .45, q.len / 2], color: '#fff3dc' }); }); const e = C.last;
  for (const x of [-1, 0, 1]) e.body.deco(S.cyl(.05, 1), { pos: [x * .25, .5, 12], color: '#ffe9c0', mat: 'wood' }); e.body.deco(S.box(2.4, .05, 11), { pos: [0, .07, 7], color: '#a8c878', mat: 'cloth' }); for (const x of [-6.6, 6.6]) fence(L, e.body, [x, 0], [x, 14]);
  T.lawnBell = bell(L, e.at(3.5, .3, 7), () => { f.toggle(); }); L.near(e.at(0, 0, 4), 6, G => G.say(G.save.tools.includes('spatula') ? 'Cricket is mostly standing about waiting. Then this.' : 'That bell only answers to something flat. Come back with something flat.'), { body: e.body });
  L.buttons([...C.line(3, 28, 8), ...C.line(32, 42, 4, -3)]); L.enemy('bunny', C.at(20, 2, .3)); L.enemy('bunny', C.at(36, -3, .3));
  let idle = 0; L.every(dt => { const p = L.G.p, l = T.quad.body.toLocal(p.pos); idle = f.k > .9 && p.grounded && l.y < 2 && l.x > 22 && abs(l.z - 28) < 7 ? idle + dt : 0; if (idle > .7) { f.to(0); idle = 0; } });
}

// ---- 4. ladle 2: over the rooftops, along the west side ----------------------------------------
function rooftops(L, T) {
  const b = L.body({ name: 'roofs' }); b.gravity({ kind: 'dir', shape: S.box(24, 50, 66), pos: [-38, 20, 2], priority: 0 });
  // [x, z, width along the street, depth, height]
  const R = T.roofs = [[-31, -21, 8, 8, 4.6], [-31, -11.4, 7, 8, 7], [-32, -.6, 6, 7, 9.4], [-31, 10, 6.4, 7, 12.4], [-32, 20, 6, 6, 12.4], [-31, 29.5, 6, 6, 15]];
  for (const [x, z, w, d, h] of R) house(L, b, [x, 0, z], HALF, { w, d, h, flat: true, shop: h < 8 ? L.pick(SHOPS) : null });
  b.add(S.box(40, 2, 70, .1), { pos: [-46, -1, 2], color: '#5f5a8c', mat: 'stone' });
  const crates = new Bench(L, b, [0, 0, 0]); crates.solid(S.box(3.2, 1.5, 3, .1), -22.6, .75, -23.2, '#c98a4e', 'wood'); crates.solid(S.box(2.8, 3.1, 3, .1), -25.5, 1.55, -20.6, '#a86a44', 'wood');
  // A mattress left out between two houses. Whoever slips off the roofs can bounce back up instead of starting again.
  b.add(S.box(4.4, .7, 3, .25), { pos: [-30.6, .35, -5.7], color: '#f7a8c0', mat: 'cloth', surface: { bounce: 25.5, tag: 'unsafe' } }); for (let i = 0; i < 4; i++) b.deco(S.box(.5, .74, 3.04, .2), { pos: [-32.1 + i, .35, -5.7], color: '#fff3dc', mat: 'cloth' }); L.near([-30.6, 1, -5.7], 4, G => G.say('Somebody has put out a mattress. It is sprung. So, shortly, are you.'));
  for (let i = 0; i < 7; i++) house(L, b, [-47 - (i % 2) * 2, 0, -25 + i * 9], HALF, { w: 7.4, d: 6, h: 5 + L.rnd() * 5, solid: false }); lawn(b, -40, 2, 7, 60, { y: .05 }); fence(L, b, [-26.6, -32.4], [-65.5, -32.4]); fence(L, b, [-26.6, 36.4], [-65.5, 36.4]); fence(L, b, [-65.5, -32.4], [-65.5, 36.4]);
  // the back gardens: nothing you need, but it is polite to leave something for people who look
  L.set('bench', b, { pos: [-42.6, 0, 8], turn: HALF }); L.set('jellymould', b, { pos: [-40, 0, -8] }); L.prop('trunk', [-40, .3, 27]); L.buttons(Array.from({ length: 9 }, (_, i) => [-40 + sin(i * .9) * 1.6, .3, -20 + i * 5])); L.near([-40, 0, 10], 7, G => G.say('The back gardens. Nothing happens here. The neighbours insist on it.')); for (let i = 0; i < 6; i++) bush(L, b, -40 + (i % 2) * 3, -22 + i * 9, 1.1);
  // chimneys to hop, a trampoline of washing between two roofs
  for (const [x, z, y] of [[-33.6, -13, 7], [-29, -9.4, 7], [-33.6, 11.6, 12.4], [-34, 21.6, 12.4]]) { crates.solid(S.box(.8, 1.6, .8), x, y + .8, z, null, 'toy', { visible: false }); chimney(crates, x, y, z, 1.6); }
  b.add(S.box(5, .25, 2.6, .1), { pos: [-31, 9.2, 4.6], color: '#f7a8c0', mat: 'cloth', surface: { bounce: 17, tag: 'unsafe' } }); washing(L, b, [-33.4, 9.5, 3], [-33.4, 9.5, 6.4], 3); for (const x of [-33.6, -28.4]) for (const z of [3.2, 6]) b.deco(S.cyl(.07, 9.2), { pos: [x, 4.6, z], color: '#5a3546', mat: 'wood' });
  L.set('weathervane', b, { pos: [-29, 15, 27.5] }); L.ladle(2, [-31, 15.4, 29.5]); L.buttons([[-31, 5, -21], [-30, 7.4, -11.4], [-31, 9.8, -.6], [-31, 11.5, 4.6], [-31, 12.8, 9], [-31, 14.6, 15], [-31, 12.8, 20], [-31, 15.4, 27.6]]); L.prop('pot', [-33, 5, -23]); L.enemy('bunny', [-40, .4, 4]); // nothing that bites lives on the roofs: it is a long way down
  L.near([-23, 0, -20], 3.5, G => G.say('The roofs are out of bounds. So was the street, until it folded. Up you go.'));
}

// ---- 5. the top side: a pop-up book and a house that lies down ---------------------------------------
function bookshop(L, T) {
  const A = T.a = new Plate(L, { pos: [43, TOP, 0], w: 32, len: 32, thick: 3, tall: 16, side: .8, color: STONE, name: 'bookshop' }), b = A.body; T.landing = new THREE.Vector3(29, TOP, 18); island(L, b, 32, 32);
  cobbles(L, b, { w: 31, len: 9, pos: [0, 0, 13.4] }); lawn(b, 3, 5.2, 24, 8.6); for (const [x, z] of [[-13, 12], [-13, 24], [13, 12.4], [-2, 30]]) lampPost(L, b, x, z); fence(L, b, [-15.6, 1], [-15.6, 9]); fence(L, b, [-15, .5], [15, .5]); fence(L, b, [-15.6, 27.5], [-15.6, 31.5]); fence(L, b, [-15, 31.6], [15, 31.6]); fence(L, b, [15.6, .6], [15.6, 11]); fence(L, b, [15.6, 21], [15.6, 31.5]);
  house(L, b, [-10, 0, 4], 0, { w: 7, d: 5, h: 6.5, shop: '#2fb3a4' }); L.set('tree', b, { pos: [12.4, 0, 4.4], scale: 1.2 }); L.set('bench', b, { pos: [4, 0, 10], turn: 0 });
  flag(L, [32, TOP + .3, 18], 7); const home = L.whisk([-9, .3, 9], [34, TOP + .4, 13], { on: false }); L.near([33, TOP, 18], 7, () => { if (!home.actor.on_) home.actor.setOn(true); }, { again: true });
  // the book: covers, a stack of pages, and one leaf that turns
  const f = T.book = new Fold(L, { time: 2.6 }), at = [-3, 0, 20]; b.add(S.box(12.4, .4, 17.6, .1), { pos: [at[0], .2, at[2]], color: '#8a3f5e', mat: 'cloth' }); for (const z of [-4.2, 4.2]) b.add(S.box(11.4, .42, 8.2, .06), { pos: [at[0], .6, at[2] + z], color: '#f6ecd6', mat: 'cloth' }); b.deco(S.cyl(.34, 12.3), { pos: [at[0], .56, at[2]], rot: [0, 0, HALF], color: '#d9a24a', mat: 'brass' });
  const leaf = new Strip(L, { parent: b, pos: [at[0], .86, at[2]], rot: [0, PI, 0], w: 11, lens: [8], thick: .12, gravity: false, slab: false, folds: [f], bend: () => .02 + PI * .985 * f.k, name: 'leaf' }).last; leaf.body.deco(S.box(11, .1, 8, .03), { pos: [0, 0, 4], color: '#fff6e2', mat: 'cloth' }); for (let i = 0; i < 6; i++) leaf.body.deco(S.box(8 - (i % 3), .03, .22), { pos: [-.4, .06, 1.2 + i * 1.1], color: '#8d86b8' });
  const words = i => 9 - (i * 7) % 4; for (let i = 0; i < 6; i++) b.deco(S.box(words(i), .03, .22), { pos: [at[0], .82, at[2] + 1.2 + i * 1.1], color: '#8d86b8' });
  // a painted lane on the new page, and paper trees that stand up beside it
  for (const [w, l, x, z, c] of [[10.6, 7.6, 0, 4, '#8fcfae'], [2.2, 7.6, 1.2, 4, '#e8d2a8'], [10.6, 1, 0, 1, '#f7c08a']]) leaf.body.deco(S.box(w, .03, l), { pos: [x, -.1 - (w < 3 ? .02 : 0), z], color: c, mat: 'cloth' }); for (const [w, l, x, z, c] of [[4, 2.6, 2.6, -2.4, '#f7b8c8'], [3.4, 2, 2.6, -2.4, '#7fc6e0'], [1, 1, 3.2, -2.1, '#ffcf5a'], [10.4, .3, 0, -7.8, '#c8536b']]) b.deco(S.box(w, .04, l), { pos: [at[0] + x, .84, at[2] + z - .3], color: c, mat: 'cloth' });
  for (const [x, z, h, c] of [[-7.6, 21.4, 2.2, '#4f9a62'], [-1, 21.6, 1.7, '#3f8a5e'], [.9, 22, 2.4, '#5aa86a'], [-5, 27.7, 2.6, '#3f8a5e'], [-.8, 27.8, 2.1, '#4f9a62']]) popup(L, b, { pos: [x, .82, z], get: () => span(f.k, .6, 1), make: p => { p.deco(S.box(.24, h * .5, .06), { pos: [0, h * .25, 0], color: '#8a5a44', mat: 'cloth' }); for (let i = 0; i < 3; i++) p.deco(S.prism([[-.9 + i * .22, 0], [.9 - i * .22, 0], [0, 1]], .07), { pos: [0, h * .35 + i * h * .2, 0], color: c, mat: 'cloth' }); } });
  for (const [x, z, c] of [[8.6, 10.4, '#c8536b'], [-11, 26.4, '#5a7fe0'], [11.6, 28.6, '#2fb3a4']]) { const st = new Bench(L, b, [x, 0, z], x > 0 ? PI : HALF); st.solid(S.box(3, 1, 1.4, .06), 0, .5, 0, '#8a5a44', 'wood'); for (let i = 0; i < 9; i++) st.box(.22, .5 + (i % 3) * .1, .5, -1.2 + i * .3, 1.25, 0, ['#c8536b', '#5a7fe0', '#ffcf5a', '#2fb3a4', '#fff3dc'][i % 5], 'cloth', [0, 0, (i % 4 - 1.5) * .08]); for (const s of [-1, 1]) st.box(.1, 2.6, .1, s * 1.45, 1.3, .5, '#5a3546', 'wood'); for (let i = 0; i < 5; i++) st.box(.64, .07, 1.9, (i - 2) * .64, 2.6, .1, i % 2 ? '#fff3dc' : c, 'cloth', [.2, 0, 0]); st.lamp(0, 2, .6, '#ffb765', 6, .4, .5); }
  T.steps = [[-7, 24.6, 2.3], [-3, 25.2, 4], [1.4, 25, 5.7]]; for (const [x, z, h] of T.steps) popup(L, b, { pos: [x, .82, z], get: () => span(f.k, .55, 1), make: p => { const w = 3.9; p.add(S.box(w, h, 3.7, .06), { pos: [0, h / 2, 0], color: L.pick(['#ffd9a0', '#f7b8c8', '#b8dcf0']), mat: 'cloth' }); for (const s of [-1, 1]) for (let y = 1; y < h - .3; y += 1.5) p.deco(S.box(.8, .9, .06), { pos: [s * .95, y, -1.87], color: '#ffc66a', mat: 'glow' }); p.deco(S.box(w + .3, .16, 4, .04), { pos: [0, h - .06, 0], color: '#c8536b', mat: 'cloth' }); } });
  // the returns desk, with the second bell on it
  const desk = new Bench(L, b, [6.6, 0, 25]); desk.solid(S.box(4.6, 7.4, 4.6, .15), 0, 3.7, 0, '#6b4038', 'wood'); for (const [y, c] of [[1.4, '#c8536b'], [3.2, '#2fb3a4'], [5, '#ffcf5a']]) for (const [w, d, x, z] of [[4.2, .1, 0, -2.32], [.1, 4.2, -2.32, 0], [.1, 4.2, 2.32, 0]]) for (let i = 0; i < 8; i++) { const u = (i - 3.5) * .5; desk.box(w > 1 ? .4 : .22, 1.1 + (i % 3) * .14, d > 1 ? .4 : .22, x || u, y, z || u, [c, '#5a7fe0', '#fff3dc', '#8f5ac0'][i % 4], 'cloth'); } desk.box(5, .24, 5, 0, 7.36, 0, '#c98a4e', 'wood');
  const clear = () => { const l = b.toLocal(L.G.p.pos); return !(abs(l.x - at[0]) < 6.4 && abs(l.z - at[2]) < 9); };
  T.bookBell = bell(L, A.at(5.4, .3, 17), () => { if (!clear()) return L.G.say('Off the book first, please. It is due back in one piece.'); f.toggle(); }); L.near(A.at(-8, 0, 16), 6, G => G.say('The bookshop. Everything in it is a pop-up. Turn the page and mind your nose.'));
  // the terrace that topples over the gap
  const t = T.topple = new Fold(L, { time: 2.8, warn: .9, onDone: g => { if (g) L.G.say('Building down. That was the library. It is now a footpath.'); } }), H = T.library = new Strip(L, { base: A, edge: 'E', shift: 16, w: 9, lens: [16], thick: 4, tall: 10, folds: [t], bend: () => HALF * (1 - t.k), color: '#e8c1a0', mat: 'toy', name: 'library', tick: () => { const down = t.k > .96; H.joints[0].off = !down; H.last.field.on = down; } }); H.joints[0].off = true; facade(L, H.last);
  T.libraryBell = bell(L, A.at(6.6, 7.7, 25), () => { if (!t.goal) t.to(1); }, { live: () => !t.goal }); L.buttons([...T.steps.map(([x, z, h]) => A.at(x, 1, z)), ...H.line(2, 14, 5).map((p, i) => new THREE.Vector3(61 + i * 3, TOP, 16))]);
  const B = T.b = new Plate(L, { pos: [84, TOP, 6], w: 18, len: 24, thick: 4, tall: 16, side: .8, color: STONE, name: 'mapyard' }); island(L, B.body, 18, 24);
}
// The front of a tall house laid out as pavement: windows, a door and timbers, all nearly flat.
function facade(L, p) {
  const b = p.body, put = (w, l, x, z, c, m, y = .02) => b.deco(S.box(w, .08, l, .02), { pos: [x, y, z], color: c, mat: m || 'toy' }); for (const x of [-4.3, 4.3]) put(.4, 16, x, 8, '#5a3546', 'wood'); for (const z of [3.6, 7.6, 11.6, 15.6]) put(9, .4, 0, z, '#5a3546', 'wood'); put(1.7, 2.6, 0, 1.4, '#fff3dc'); put(1.3, 2.3, 0, 1.2, '#c8536b', 'wood', .04);
  for (const z of [1.7, 5.6, 9.6, 13.6]) for (const x of [-2.8, 0, 2.8]) { if (z < 2 && !x) continue; put(1.6, 1.9, x, z, '#fff3dc', 'toy', .025); put(1.3, 1.6, x, z, L.rnd() < .8 ? '#ffc66a' : '#27356e', L.rnd() < .8 ? 'glow' : 'glaze', .04); put(.1, 1.6, x, z, '#fff3dc', 'toy', .06); put(1.3, .1, x, z + .2, '#fff3dc', 'toy', .06); }
  for (const z of [1.8, 5.6, 9.6, 13.6]) { for (const s of [-1, 1]) for (const y of [-1.1, -2.9]) { b.deco(S.box(.08, 1.1, 1.5, .02), { pos: [s * 4.52, y, z], color: '#fff3dc' }); b.deco(S.box(.1, .9, 1.2, .02), { pos: [s * 4.54, y, z], color: L.rnd() < .75 ? '#ffc66a' : '#27356e', mat: 'glow' }); } for (const x of [-2.8, 0, 2.8]) b.deco(S.box(1.3, .1, 1.6, .02), { pos: [x, -4.02, z], color: L.rnd() < .75 ? '#ffb24d' : '#27356e', mat: 'glow' }); }
  b.deco(S.prism([[-4.9, 0], [4.9, 0], [0, 3.4]], 4.6), { pos: [0, -2, 16], rot: [HALF, 0, 0], color: '#5a3f86' }); // roof, lying on its side once down
}
// The rough underside and hanging roots of a floating piece of town.
function island(L, b, w, d, y = -3) { for (let i = 0; i < 9; i++) { const x = (L.rnd() - .5) * w * .7, z = d / 2 + (L.rnd() - .5) * d * .7, r = min(w, d) * (.18 + L.rnd() * .14); const ry = r * (.7 + L.rnd() * .5); b.deco(ROCK, { pos: [x, y + 1.6 - ry, z], scale: [r, ry, r], color: L.pick(['#5a4a72', '#6a5580', '#4c3f68']), mat: 'stone' }); } }

// ---- 6. a tower block that opens like a map -------------------------------------------------------
function mapTower(L, T) {
  const B = T.b, b = B.body, f = T.map = new Fold(L, { time: 4.6 }); cobbles(L, b, { w: 9, len: 17, pos: [0, 0, 3.4] }); cobbles(L, b, { w: 8.6, len: 9, rot: [0, HALF, 0], pos: [0, .01, 12] });
  const M = T.mapT = new MapTower(L, { pos: [93, TOP, 18], rot: [0, HALF, 0], w: 9, len: 8, thick: 3, n: 5, fold: f, tall: 9, color: i => ['#e6a99c', '#f0dcc0', '#b7c6e6', '#f2cf9a', '#c6dccb'][i], dress: (piv, i, oy) => { for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) { piv.deco(S.box(.1, 1.7, 1.2, .02), { pos: [s * 4.52, oy - 1.5, 1.1 + k * 1.95], color: '#fff3dc' }); piv.deco(S.box(.12, 1.4, .9, .02), { pos: [s * 4.55, oy - 1.5, 1.1 + k * 1.95], color: L.pick(['#ffc66a', '#ffb24d', '#ffd98a', '#27356e']), mat: 'glow' }); } for (const y of [-.12, -2.88]) piv.deco(S.box(.3, .26, 8, .04), { pos: [s * 4.5, oy + y, 4], color: '#5a3546', mat: 'wood' }); } for (const e of [.02, 7.98]) for (let k = -1; k <= 1; k++) piv.deco(S.box(1.3, 1.4, .12, .02), { pos: [k * 2.8, oy - 1.5, e], color: '#ffc66a', mat: 'glow' }); for (const y of [.02, -3.02]) { piv.deco(S.box(8.2, .06, 7.4, .02), { pos: [0, oy + y, 4], color: '#efe3cc', mat: 'cloth' }); piv.deco(S.box(1.1, .08, 7.9, .02), { pos: [0, oy + y, 4], color: '#e0785a', mat: 'cloth' }); piv.deco(S.box(6.5, .08, .5, .02), { pos: [.6, oy + y, 2 + (i % 3) * 1.8], color: '#6fb6e8', mat: 'cloth' }); } } });
  flag(L, B.at(-5, .3, 10), 7); T.mapBell = bell(L, B.at(5, .3, 5), () => { if (!f.goal) { f.to(1); L.G.say('It is a map of the tower, and also the tower. Lay it flat.'); } }, { live: () => !f.goal }); lampPost(L, b, -7.6, 2); lampPost(L, b, 7.6, 19.5); lampPost(L, b, -7.6, 21); fence(L, b, [-8.6, .6], [8.6, .6]); fence(L, b, [-8.6, 23.4], [8.6, 23.4]); for (const [x, z0, z1] of [[-8.6, .6, 5.2], [-8.6, 14.8, 23.4], [8.6, .6, 7.2], [8.6, 16.8, 23.4]]) fence(L, b, [x, z0], [x, z1]); house(L, b, [-5.4, 0, 20.4], PI, { w: 5, d: 4, h: 5.4 }); bikes(L, b, [-5.6, 0, 3], 0, 4); L.set('tree', b, { pos: [6.8, 0, 2.6] }); L.set('bench', b, { pos: [1, 0, 22], turn: PI }); for (let i = 0; i < 3; i++) bush(L, b, 2 + i * 1.6, 1.6, .7); L.set('signpost', b, { pos: [-7.4, 0, 8.4] });
  L.enemy('egghead', B.at(3, .3, 16)); L.enemy('bunny', B.at(-3, .3, 5)); L.enemy('brolly', B.at(4, .3, 9)); L.prop('crate', B.at(7, .3, 21)); L.prop('trunk', B.at(-1.6, .3, 21)); L.actor(() => { for (let i = 0; i < 9; i++) L.G.coins.put(new THREE.Vector3(95 + i * 4.3, TOP + .7, 18), new THREE.Vector3(0, 1, 0)); });
}

// ---- 7. the box square ---------------------------------------------------------------------------------
function boxes(L, T) {
  const base = T.box = new Plate(L, { pos: [145, TOP, 6], w: 24, len: 24, thick: 3, tall: 9, side: .8, color: STONE, name: 'box' }), b = base.body, f = T.boxFold = new Fold(L, { time: 4.6, warn: .9 }), n = T.north = new Fold(L, { time: 3.2 }), x = T.flap = new Fold(L, { time: 2 }); island(L, b, 24, 24);
  cobbles(L, b, { w: 23, len: 23, pos: [0, 0, .5] }); L.set('statue', b, { pos: [0, 0, 12], scale: 1.2 }); const wall = () => HALF * f.k;
  const sq = boxSquare(L, { base, fold: f, hinge: true, tall: 9, color: '#837db2', sides: {
    N: { lens: [18, 9], folds: [n, x], shuts: true, each: i => (i ? { w: 8, tall: 9, thick: .6 } : null), bend: i => (i ? PI * .975 * (1 - x.k) : HALF * f.k * (1 - n.k)) }, S: { lens: [18], bend: wall }, E: { lens: [18, 24], bend: i => (i ? HALF * span(f.k, .45, 1) : HALF * span(f.k, 0, .8)) } } }); T.sides = sq.sides;
  const W = sq.sides; for (const p of [W.N.plates[0], W.S.plates[0], W.E.plates[0]]) { paving(L, p.body, 24, 18, 8); terrace(L, p, { from: 6.5, to: 17.5, step: 5.4, face: 6.2, d: 3.6, h: 4.6, vary: 1, house: { smoke: true } }); for (const s of [-1, 1]) lampPost(L, p.body, s * 5, 4.6, { h: 3 }); }
  const lid = W.E.plates[1]; paving(L, lid.body, 24, 24, 10); for (const [lx, lz] of [[-9, 5], [9, 5], [-9, 19], [9, 19]]) { lampPost(L, lid.body, lx, lz, { h: 3 }); bush(L, lid.body, lx * .82, lz, .9); } for (const s of [-1, 1]) { L.set('bench', lid.body, { pos: [s * 7, 0, 12], turn: -s * HALF }); fence(L, lid.body, [s * 9.6, 8], [s * 9.6, 16]); }
  const fl = W.N.plates[1]; cobbles(L, fl.body, { w: 7.8, len: 9 }); fl.body.deco(S.box(6, .1, 7), { pos: [0, -.6, 4.5], color: '#ffcf5a', mat: 'toy' });
  // the gatehouse you come in by, which stays put
  const g = new Bench(L, b, [-12.6, 0, 12], HALF); for (const s of [-1, 1]) { g.solid(S.box(8.4, 18, 1.4, .1), s * 7.8, 9, 0, '#b58aa8', 'stone'); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) for (const z of [-.75, .75]) { g.box(1.3, 1.8, .1, s * (5.6 + i * 3.6), 3 + j * 3.8, z, '#fff3dc'); g.box(1, 1.5, .16, s * (5.6 + i * 3.6), 3 + j * 3.8, z, (i + j) % 3 ? '#ffc66a' : '#27356e', 'glow'); } } g.solid(S.box(7.2, 11, 1.4, .1), 0, 12.5, 0, '#b58aa8', 'stone'); g.box(7.6, .6, 1.8, 0, 7, 0, '#ffcf5a', 'brass'); L.set('clock', b, { pos: [-11.8, 12, 12], up: [1, 0, 0], scale: 1.6 });
  T.lidBell = bell(L, lid.at(0, .3, 15), () => { if (n.goal) return; n.to(1); L.G.say('One side of the box has resigned. Through there, quickly.'); L.G.cam.cut({ pos: base.at(-4, 6, 3), look: base.at(1, 7, 24), fov: 78, time: 3.6, blend: .6, up: new THREE.Vector3(0, 1, 0) }); }, { live: () => !n.goal }); n.onDone = g => g && x.to(1);
  L.near(base.at(1, 0, 12), 5, G => { f.to(1); G.say('Ah. You have been packed. There is a bell on the lid. The lid is that ceiling.'); G.cam.cut({ pos: base.at(-8.5, 2.2, 2.4), look: base.at(4, 9, 17), fov: 84, time: 3.8, blend: .6, up: new THREE.Vector3(0, 1, 0) }); G.after(4.6, () => { for (const [type, p, lx, lz] of [['bunny', W.S.plates[0], 0, 9], ['egghead', W.E.plates[0], 1, 9], ['bunny', lid, -3, 8]]) { const up = V().set(0, 1, 0).transformDirection(p.body.group.matrixWorld), e = G.spawn(type, p.at(lx, .2, lz), { up }); G.fx.burst(e.pos, { n: 20 }); } }); });
  L.buttons([base.at(8, .3, 5), base.at(8, .3, 19), base.at(-8, .3, 19), ...W.E.line(3, 17, 5), ...W.E.line(21, 30, 4), ...W.S.line(4, 15, 4), ...W.N.line(3, 8, 3)]);
}

// ---- 8. the alley that breathes ---------------------------------------------------------------------------
function alley(L, T) {
  const a = T.pad = new Plate(L, { pos: [145, TOP, 57], w: 12, len: 6, thick: 2, tall: 12, side: .8, color: STONE, name: 'pad' }); cobbles(L, a.body, { w: 11.6, len: 6 }); for (const s of [-1, 1]) { lampPost(L, a.body, s * 5, 3); fence(L, a.body, [s * 5.7, .2], [s * 5.7, 5.8]); } flag(L, [148, TOP + .3, 60], 6);
  let t = 0; const n = 8, sq = T.squeeze = () => .43 - .41 * cos(t); // slow at both ends so the open moment is easy to catch
  const Z = T.alley = new Strip(L, { base: a, edge: 'N', w: 9, lens: [...Array(n).fill(5), 5], tall: 9, side: .3, bend: zigzag(sq, n), hinge: true, color: '#a08fd0', name: 'alley', tick: (_, dt) => { const was = cos(t); t += dt * 1.05; if (was < .999 && cos(t) >= .999 && Z.at(20).distanceTo(L.G.p.pos) < 50) L.G.emit('fold', Z.at(20)); } }); T.alleyT = () => t;
  Z.plates.forEach((p, i) => { cobbles(L, p.body, { w: 7.6, len: p.len, colors: i % 2 ? ['#c9a0c0', '#b98ab0', '#d4b0cc'] : null }); for (const s of [-1, 1]) { p.body.add(S.box(.35, 2.4, p.len - .5, .08), { pos: [s * 4.3, 1.2, p.len / 2], color: i % 2 ? '#e6a99c' : '#b7c6e6', mat: 'cloth' }); p.body.deco(S.box(.42, .8, .8, .03), { pos: [s * 4.3, 1.5, p.len / 2], color: '#ffc66a', mat: 'glow' }); p.body.deco(S.prism([[-.5, 0], [.5, 0], [0, .6]], p.len - .4), { pos: [s * 4.3, 2.4, p.len / 2], color: '#c8536b', mat: 'cloth' }); } });
  L.near([145, TOP, 60], 4, G => G.say('Accordion Alley. It breathes. Cross to the far side when it breathes out.')); L.buttons(Z.line(3, 42, 9)); L.enemy('bunny', Z.at(23, 0, .3));
}

// ---- 9. the street that rolls itself up behind you ------------------------------------------------------------
function chase(L, T) {
  const C = T.c = new Plate(L, { pos: [145, TOP, 108], w: 20, len: 20, thick: 3, tall: 14, side: .8, color: STONE, name: 'corner' }), b = C.body; island(L, b, 20, 20); cobbles(L, b, { w: 19, len: 19, pos: [0, 0, .5] }); for (const [x, z] of [[-8, 2], [8, 2], [8, 18], [-8, 18]]) lampPost(L, b, x, z); fence(L, b, [-9, 19.5], [9, 19.5]); house(L, b, [5.6, 0, 16.4], PI, { w: 6, d: 4.4, h: 6, shop: '#e08a3a' }); T.checkC = [148, TOP + .3, 113]; flag(L, T.checkC, 7);
  const G0 = T.g0 = new Plate(L, { pos: [45, TOP, 118], rot: [0, -HALF, 0], w: 26, len: 26, thick: 3, tall: 15, side: .8, color: STONE, name: 'clockground' });
  const R = T.roll = new RollUp(L, { base: G0, edge: 'S', w: 22, lens: Array(18).fill(5), tall: 9, side: .3, arc: 30, soft: 10, name: 'roll', drop: () => 1.5 * span(T.loop?.k || 0, 0, .3), color: STONE, each: i => (i === 5 || i === 11 ? { slab: false, thick: 1 } : null), tick: (_, dt) => run(dt) }), n = 18;
  R.strip.plates.forEach((p, i) => { if (i === 5 || i === 11) { for (const e of [0, 5]) p.body.deco(S.box(22, .3, .5, .06), { pos: [0, -.2, e], color: '#ffcf5a', mat: 'brass' }); return; } paving(L, p.body, 22, 5, 9); if (i % 2 === 0) for (const s of [-1, 1]) house(L, p.body, [s * 8.9, 0, 2.5], -s * HALF, { w: 4.8, d: 4, h: 4.6 + L.rnd() * 1.6, shop: L.rnd() < .5 ? L.pick(SHOPS) : null }); else for (const s of [-1, 1]) lampPost(L, p.body, s * 5.4, 2.5, { h: 3.3 }); });
  for (const p of R.strip.plates) p.body.unsafe = true; // nobody is ever put back on a street that is rolling up
  R.front = -14; T.running = 0; let under = 0; const G = L.G;
  function run(dt) {
    const p = G.p; if (!p) return; const s = 135 - p.pos.x;
    // Through a gap, or tipped off the edge: straight back to the corner, and it costs nothing.
    const off = p.mode === 'walk' && !p.dead && T.loop.goal === 0 && p.pos.x > 40 && p.pos.x < 136 && abs(p.pos.z - 118) < 24 && (p.lost > .35 || p.pos.y < TOP - 6); under = off ? under + dt : 0; if (under > .25) { under = 0; caught(p.pos.x < 52); } if (T.running === 1 && (p.dead || s - R.front < -28 || R.front > 92)) T.running = 3; // fainted or left: lay the street back down for another go
    if (T.running === 1) { const lead = s - R.front; R.front += dt * clamp(7.9 + (lead - 4) * .35, 5, 11); if (Math.random() < dt * 30) G.fx.add(R.at(clamp(R.front + 3, 0, 89), (Math.random() - .5) * 16, .3), V().set(Math.random() - .5, 1 + Math.random() * 2, Math.random() - .5), ['#e8dcc8', '#ffe2a8'], .8, .8); if (G.cam.trauma < .22) G.cam.shake(dt * 3);
      T.beat = (T.beat || 0) - dt; if (T.beat < 0) { T.beat = 1.1; G.emit('fold', R.at(clamp(R.front, 0, 90))); }
      const q = p.ground?.body.plate || p.field?.body.plate, k = R.strip.plates.indexOf(q); if (k >= 0 && p.mode === 'walk' && R.over(k) > 2.1) caught(); if (inBox(p.pos, G0, -1.5)) { T.running = 2; G.after(1.6, () => G.say('You made it. The street did not. It is having a lie-down.')); } }
    else if (T.running === 2 && T.loop.goal === 0) { T.rest = (T.rest || 0) + dt; R.front = T.rest < 1.6 ? min(88, R.front + dt * 14) : max(-14, R.front - dt * 40); } else if (T.running === 3) { R.front = max(-14, R.front - dt * 70); if (R.front <= -14) T.running = 0; }
  }
  const p0 = V(); T.safeEnd = new THREE.Vector3(39, TOP + .3, 118);
  const SAYS = ['Filed under H, for Hopeless. Try again, with more leg.', 'Rolled up with the carpet. Again, from the corner.', 'You are allowed to jump. It is in the rules.', 'It does the same thing every time. So, I notice, do you.'];
  function caught(home) { if (home && T.running !== 1) { p0.copy(T.safeEnd); } else p0.set(...T.checkC); T.running = T.running === 2 ? 2 : 3; T.caught = (T.caught || 0) + 1; const p = G.p, from = p.pos.clone(), to = p0.clone(), m = from.clone().lerp(to, .5).setY(TOP + 26); G.say(SAYS[(T.caught - 1) % SAYS.length]); p.fly({ time: 2, up: new THREE.Vector3(0, 1, 0), at: (t, o) => o.set(0, 0, 0).addScaledVector(from, (1 - t) ** 2).addScaledVector(m, 2 * t * (1 - t)).addScaledVector(to, t * t) }); }
  L.near([132, TOP, 118], 6.5, () => { if (T.running === 0) { T.running = 1; R.front = -4; G.say('Do not look back. It is behind you, it is large, and it is Tuesday.'); } }, { again: true });
  L.near([143, TOP, 116], 5, () => G.say('Long Street rolls up at closing time. Closing time is when you step on it.')); const P = (kind, s, x) => L.prop(kind, R.at(s, x, .4)); P('crate', 20, -1.5); P('crate', 20, 0); P('barrel', 43, 2); P('barrel', 43, .6); P('crate', 72, -2); P('pot', 72, 2); L.enemy('bunny', R.at(50, -2, .3)); L.enemy('bunny', R.at(78, 1, .3));
  L.buttons([...Array(20)].map((_, i) => R.at(4 + i * 4.3, sin(i * .9) * 2.4, .5)).filter((_, i) => ![7, 14].includes(i)));
}

// ---- 10. Clock Square, and the big one -----------------------------------------------------------------------------
function clockSquare(L, T) {
  const G = L.G, g = T.g0, b = g.body, p = 4, A = PI / 12, f = T.loop = new Fold(L, { time: 8.5, warn: 1.4 }); island(L, b, 26, 26); cobbles(L, b, { w: 25, len: 25, pos: [0, 0, .5] }); for (const s of [-1, 1]) for (const z of [4, 13, 22]) lampPost(L, b, s * 8, z); for (const s of [-1, 1]) terrace(L, g, { sides: [s], face: 9, d: 3.6, h: 5.6, vary: 1.6, from: 1, to: 25, step: 6 });
  const N = T.ring = new Strip(L, { base: g, edge: 'N', w: 26, lens: [...Array(11).fill(p), 26, ...Array(11).fill(p)], tall: 15, side: .8, folds: [f], hinge: true, name: 'ring', color: STONE, each: i => (i === 11 ? { slab: false, thick: 3.2 } : null), bend: i => (i < 12 ? A * span(f.k, .12, 1) : A * span(f.k, 0, .8)) }), P = T.clock = N.plates[11];
  const dress = curlDress(L, 8.4, 2, { road: 9 }); N.plates.forEach((q, i) => { if (i !== 11) dress(q, i); }); const c = P.body, slab = S.box(26, 3.2, 26, 1.5); c.add(slab, { pos: [0, -1.6, 13], color: STONE, mat: 'stone' }); cobbles(L, c, { w: 22, len: 26 });
  // the tower, in the middle of its square
  const shaft = S.box(8, 21, 8, .8), at = [0, 10.5, 13], t = new Bench(L, c, [0, 0, 13]); c.add(shaft, { pos: at, color: '#d9b2a0', mat: 'stone' }); T.tower = t; tower(L, t);
  // Round the tower, over the edges and underneath, the pull is toward the nearest skin. Only once the loop has shut.
  const pull = melt([{ shape: S.box(26, 3.2, 60, 1.5), pos: [0, -1.6, 0] }, { shape: S.box(8, 21, 8, .8), pos: [0, 10.5, 0] }], 4), n = V(), E = .01;
  const vol = { type: 'square', R: 40, geo: () => S.box(1, 1, 1).geo(), d: (x, y, z) => max(pull.d(x, y, z) - 4.2, y > 0 ? max(...P.joints.map(q => (q.j.off ? -99 : P.past(q, x, y, z + 13)))) : abs(z) - 13) };
  const skin = T.skin = c.gravity({ kind: 'fn', shape: vol, pos: [0, 0, 13], priority: 2, fn: (q, out) => { const d = pull.d(q.x, q.y, q.z); out.set(pull.d(q.x + E, q.y, q.z) - d, pull.d(q.x, q.y + E, q.z) - d, pull.d(q.x, q.y, q.z + E) - d).negate(); if (out.lengthSq() < 1e-12) out.set(0, -1, 0); out.normalize(); } });
  // the bottom of the tower, which is about to be the top
  const u = -3.2; for (const e of [.35, 25.65]) c.add(S.box(23, 1.2, .4, .1), { pos: [0, u - .6, e], color: '#fff3dc', mat: 'wood' }); for (let i = 0; i < 14; i++) { const x = (L.rnd() - .5) * 22, z = 2 + L.rnd() * 22; if (Math.hypot(x, z - 13) < 6) continue; const h = 1 + L.rnd() * 2.4; c.deco(S.cone(.5 + L.rnd() * .5, .1, h), { pos: [x, u - h / 2, z], rot: [PI, 0, 0], color: L.pick(['#a894c8', '#c08a9a', '#8f9ad0']), mat: 'stone' }); }
  for (const [x, z] of [[-5.4, 13], [5.4, 13], [0, 7.6], [0, 18.4]]) L.set('lamp', c, { pos: [x, u, z], up: [0, -1, 0] }); for (const [x, z] of [[-9, 5], [9, 5], [-9, 21], [9, 21]]) L.set('flag', c, { pos: [x, u, z], up: [0, -1, 0] });
  c.add(S.cyl(5, .6, .15), { pos: [0, u - .3, 13], color: '#d9b2a0', mat: 'stone' }); c.add(S.cyl(3.6, .6, .15), { pos: [0, u - .9, 13], color: '#ffcf5a', mat: 'brass' }); for (const [x, z] of [[-6, 9], [6, 17], [-6.6, 17], [6.6, 9]]) { c.add(S.cyl(.4, 2.6), { pos: [x, u - 1.3, z], color: '#d9824a', mat: 'brass' }); c.deco(S.torus(.5, .14), { pos: [x, u - 2.5, z], color: '#ffd98a', mat: 'brass' }); smoke(L, c, new THREE.Vector3(x, u - 3, z), { up: -1.6 }); }
  L.ladle(0, P.at(0, u - 1.4, 13)); L.buttons([...N.line(4, 40, 9, -3), ...N.line(76, 110, 9, 3), P.at(8, .5, 13), P.at(10, .5, 13), P.at(8, u - .5, 13), P.at(10, u - .5, 13), P.at(-10, u - .5, 13), P.at(-8, u - .5, 13)]); L.actor(() => { skin.on = false; }); L.enemy('bunny', N.at(38, 2, .3)); L.enemy('kettle', N.at(50, -6, .3)); L.enemy('egghead', N.at(66, 6, .3));
  // the seat the spire comes down into
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.add(S.box(1.5, .6, .5, .1), { pos: [sin(a) * 2, .3, 13 + cos(a) * 2], rot: [0, a, 0], color: '#cfc6e4', mat: 'stone' }); } b.deco(S.cyl(1.7, .1), { pos: [0, .08, 13], color: '#2c2550', mat: 'cloth' });
  const shut = { a: A, off: true }; g.joint(0, -1, 0, shut); N.last.joint(0, 1, p, shut);
  T.loopBell = bell(L, g.at(0, .4, 4.5), () => { if (f.goal || T.roll.front > -13) return; T.running = 4; T.roll.strip.joints[0].off = true; for (const r of T.roll.strip.plates) r.field.on = false; if (G.p.safe?.body?.plate !== g) G.p.safe = null; f.to(1); G.say('That is the last seam. Do stand back. Do also stand forward. It is coming from everywhere.'); const from = g.at(-1.6, 1.3, -1), look = V(); G.cam.cut({ pos: from, look: () => look.copy(P.at(0, 8, 13)), fov: 80, time: 9.2, blend: .9, up: new THREE.Vector3(0, 1, 0) }); }, { live: () => !f.goal && T.roll.front <= -13 });
  f.onDone = v => { if (!v) return; shut.off = false; skin.on = true; G.emit('ding', P.at(0, 20, 13)); G.cam.shake(.7); G.say('The town is now a wheel. The bottom of the clock tower is the top. Go and stand on it.'); };
  flag(L, g.at(5, .3, 5), 9); L.near(g.at(0, 0, 5), 7, () => G.say('Clock Square. One bell left. Everything it is attached to is everything.'));
}
function tower(L, t) {
  const c = t.body; for (const [y, w] of [[.4, 10], [1.1, 9.2]]) t.solid(S.box(w, .8, w, .2), 0, y, 0, '#8f7f9e', 'stone'); for (const y of [6, 11.5, 14.6, 20.6]) t.box(8.5, .45, 8.5, 0, y, 0, '#fff3dc', 'stone');
  for (let k = 0; k < 4; k++) { const q = new Bench(L, c, t.base.toArray(), k * HALF); for (const s of [-1, 1]) q.box(.7, 21, .3, s * 3.75, 10.5, 4.02, '#b98a86', 'stone'); q.box(2, 3.4, .2, 0, 2.9, 4.05, '#fff3dc'); q.box(1.6, 3, .2, 0, 2.7, 4.1, '#5a3546', 'wood'); for (const s of [-1, 1]) { q.box(.9, 2.4, .14, s * 1.5, 9, 4.06, '#ffc66a', 'glow'); q.box(.9, 1.4, .14, s * 1.5, 13, 4.06, '#ffb24d', 'glow'); }
    q.deco(S.cyl(2.75, .3, .08), 0, 17.6, 4.05, '#e2a63a', 'brass', [HALF, 0, 0]); q.deco(S.cyl(2.4, .3, .05), 0, 17.6, 4.14, '#fff0c4', 'glow', [HALF, 0, 0]); for (let i = 0; i < 12; i++) { const a = i * PI / 6; q.box(.16, .5, .1, sin(a) * 2, 17.6 + cos(a) * 2, 4.33, '#33264f', 'toy', [0, 0, -a]); } q.box(.22, 1.5, .1, .42, 18, 4.36, '#33264f', 'toy', [0, 0, -.9]); q.box(.16, 1.9, .1, -.2, 16.8, 4.38, '#33264f', 'toy', [0, 0, PI + .25]); q.lamp(0, 17.6, 6, '#ffe0a0', 14); }
  t.deco(S.cone(6, 3.2, 1.4, .1), 0, 21.7, 0, '#4f66c4', 'toy'); t.solid(S.cone(4.6, .25, 6.6, .1), 0, 24.6, 0, '#4f66c4', 'toy'); for (const [y, r] of [[22.2, 3.8], [23.9, 2.75], [25.5, 1.8]]) t.deco(S.torus(r, .13), 0, y, 0, '#ffd36a', 'brass'); t.deco(S.sphere(.5), 0, 28.1, 0, '#ffd36a', 'brass'); for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) { t.deco(S.cone(.8, .1, 2.6), x, 22.6, z, '#5a3f86', 'toy'); t.deco(S.sphere(.18), x, 24, z, '#ffd36a', 'brass'); }
}

// ---- 11. the art-block roof, which is also a paper plane -----------------------------------------------
// Waits beside the corner before the rolling street and flies to the quad and back, for ladles left behind.
function paperPlane(L, T) {
  const G = L.G, pts = [[163.5, TOP + .3, 118], [150, 62, 84], [90, 74, 14], [10, 66, -50], [-62, 50, -34], [-70, 34, 6], [-40, 23, 15], [-14.5, 1.1, 13.5]].map(p => new THREE.Vector3(...p)), path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), secs = 11.5, X = V(), Y = V(), Z = V(), at = V(), m = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const f = new Fold(L, { time: 1.7, warn: .4 }), P = T.plane = { u: 0, goal: 0, fold: f, busy: false }; let wait = 0;
  const pose = (b, u, k, dt) => { path.getPointAt(clamp(u, 0, 1), at); path.getTangentAt(clamp(u, 0, 1), Z); if (P.goal === 0) Z.negate(); const flat = 1 - k; Z.y *= .55 * k; Z.normalize(); Y.set(0, 1, 0); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); m.makeBasis(X, Y, Z); Q.setFromRotationMatrix(m); b.group.position.copy(at); b.group.quaternion.slerp(Q, flat > .99 ? 0 : 1 - Math.exp(-3.5 * dt)); if (G.p.ground?.body === b || G.p.field?.body === b) G.cam.turn?.(Z, 1 - Math.exp(-1.6 * dt)); };
  const D = dart(L, { pos: pts[0], rot: [0, -HALF, 0], size: 6.5, fold: f, move: (b, t, dt) => {
    if (P.flying) { P.t += dt / secs; const e = ease(P.t), k = Math.min(1, P.t * 8, (1 - P.t) * 8); P.u = P.goal ? e : 1 - e; pose(b, P.u, k, dt); if (Math.random() < dt * 20) G.fx.trail(b.toWorld([Math.random() * 6 - 3, 0, -6]), '#fff0d0', .5); if (P.t >= 1) { P.flying = false; f.to(0); } }
    // comes back by itself for anybody standing at the other stop
    else if (!f.moving && G.p) { const here = pts[P.goal ? 7 : 0], there = pts[P.goal ? 0 : 7]; wait = G.p.pos.distanceTo(there) < 15 && G.p.pos.distanceTo(there) > 8.5 && G.p.pos.distanceTo(here) > 40 && G.p.grounded ? wait + dt : 0; if (wait > 1.2) { wait = 0; go(); } }
  } }); P.body = D.body; const go = () => { if (P.flying || f.moving) return; f.to(1); }; f.onDone = v => { if (v) { P.goal = P.goal ? 0 : 1; P.t = 0; P.flying = true; G.emit('launch', D.body.group.position); } else P.landed = true; };
  T.planeBell = bell(L, new THREE.Vector3(163.5, TOP + 1, 118), () => { if (!P.flying) { go(); G.say('Kindly fold the wings before departure. In-flight meal: gravy.'); } });
  L.near([156, TOP, 118], 5, () => G.say('The art-block roof. It flies to the quad and back, if you left a ladle down there.'));
}

// ---- 12. help ---------------------------------------------------------------------------------------------
// What there is to do now, worked out from where the hero is and what has been folded so far, and a light over it.
function guide(L, T) {
  const G = L.G, at = V(), up = [0, 1, 0], n = V(), own = () => G.save.tools.includes('spatula'), upOf = p => { n.set(0, 1, 0).transformDirection(p.body.group.matrixWorld); up[0] = n.x; up[1] = n.y; up[2] = n.z; };
  const on = (p, x, z) => () => { upOf(p); return at.copy(p.at(x, 0, z)); }, ring = b => () => { const a = b.actor; if (!a) return null; up[0] = a.up.x; up[1] = a.up.y; up[2] = a.up.z; return a.pos; }, spot = (x, y, z) => () => { up[0] = 0; up[1] = 1; up[2] = 0; return at.set(x, y, z); };
  const now = () => {
    const p = G.p.pos, { x, y, z } = p; if (T.loop.goal) return y > 57 || G.p.up.y < .5 ? null : 'wheel'; if (x < 27 || (x < 45 && y < 26)) { if (x < -26 || x > 26.5) return null; return G.p.up.y > .9 && y < 4 ? 'street' : own() ? 'page' : null; }
    if (z > 94) return x > 124 ? 'corner' : x < 62 ? (T.roll.front <= -13 ? 'loop' : null) : null; if (x > 131) return z > 53 ? 'alley' : !T.boxFold.goal ? null : T.north.goal ? 'out' : 'lid'; if (x > 74) return T.map.goal ? 'square' : 'map'; return T.topple.goal ? 'over' : T.book.goal ? 'climb' : 'book';
  };
  teach(L, [LESSONS.move(), LESSONS.jump({ when: () => G.p.pos.distanceTo(n.set(-22.6, 0, -23)) < 6 })]);
  coach(L, { now, tall: 24, jobs: {
    street: { at: spot(0, 0, 38), up, wait: 18, say: [[30, 'High Street is past the fountain. It is the one that is still pretending to be flat.']] },
    page: { at: on(T.page.last, 0, 9), up, wait: 8, say: [[26, 'The bell on the paving slab, at the very end. Slap it with {tool}.']] },
    book: { at: ring(T.bookBell), up, wait: 5, say: [[22, 'There is a bell beside the book. {tool} turns the page.']] },
    climb: { at: ring(T.libraryBell), up, wait: 7, say: [[24, 'Up the paper houses, then the bookcase. There is a bell on top.']] },
    over: { at: spot(77, TOP, 16), up, wait: 8 }, map: { at: ring(T.mapBell), up, wait: 7, say: [[24, 'Another bell, by the hedge. The tower will come to you.']] }, square: { at: spot(134, TOP, 18), up, wait: 8 },
    lid: { at: ring(T.lidBell), up, wait: 8, say: [[24, 'Up the east wall and on to the lid. All of it is floor, if you are firm with it.']] }, out: { at: spot(145, TOP, 47), up, wait: 6 },
    alley: { at: spot(145, TOP, 104), up, wait: 9 }, corner: { at: spot(132, TOP, 118), up, wait: 5, say: [[24, 'Down Long Street, please. Briskly.']] },
    loop: { at: ring(T.loopBell), up, wait: 6 }, wheel: { at: on(T.clock, 11, 13), up, wait: 10, say: [[26, 'Up the street, over the top, and round the edge of the square. The ladle is on the underneath, which is up.']] },
  } });
}
// The parts nobody was meant to see: rock and roots under the old quad, and joists under the street that rolls.
function undersides(L, T) {
  island(L, T.quad.body, 52, 52, -1.4); const b = T.quad.body; for (let i = 0; i < 7; i++) b.deco(S.cyl(.5, 50), { pos: [-21 + i * 7, -2.5, 26], rot: [HALF, 0, 0], color: i % 3 ? '#6b4038' : '#d9824a', mat: 'stone' });
  T.roll.strip.plates.forEach(p => { const t = p.thick; for (const x of [-8, -2.7, 2.7, 8]) p.body.deco(S.box(.6, .4, p.len - .3, .05), { pos: [x, -t - .15, p.len / 2], color: '#6b4038', mat: 'stone' }); p.body.deco(S.box(21, .3, .6, .05), { pos: [0, -t - .12, p.len / 2], color: '#8a5444', mat: 'stone' }); });
}
