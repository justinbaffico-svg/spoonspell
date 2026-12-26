// Breakfast in Orbit. A string of tiny edible worlds, each one teaching a single thing by being fun to run on:
// pancakes (down is wherever you stand), sugar cube (corners), teapot (run up the spout), doughnut (through the hole),
// fried egg (bounce), butter pats (jump), eggshell (inside is outside), toast rack (go round), soldiers (tidy), boss.
import * as THREE from '../../vendor/three.module.min.js';
import { upTo, limb, curve, blob, tint, checkBall, icing, spread } from './kit/shapes.js';
import { float, tour, outlook } from './kit/flight.js';
import { coach } from './kit/coach.js';
import { teach, LESSONS, flag, opening } from './kit/welcome.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI } = Math;

// Where everything hangs. The route is a big horseshoe, so later worlds are in the sky from the start.
const AT = { pancake: V(0, 0, 0), sugar: V(6, -16, 36), teapot: V(10, -4, 84), ring: V(58, 20, 108), egg: V(108, -2, 118), bun: V(112, -40, 112), rack: V(78, 16, 200), tower: V(110, 6, 230), saucer: V(38, 19.5, 200), boss: V(-6, 12, 200) };

const LAND = { sugar: AT.sugar.clone().add(V(-1, 7, -4)), teapot: AT.teapot.clone().add(V(-4, 9, -2)), egg: AT.egg.clone().add(V(-1.6, 2, -7)), tower: AT.tower.clone().add(V(-8.5, 1, 0)) };

export default {
  song: 'breakfast',
  look: { sky: ['#0f2560', '#2b6a9c', '#ffb184'], nebula: ['#f08a6a', '#ffd9a0', .55], stars: .55, hemi: ['#cfe0ff', '#94605a', 1.35], sun: ['#fff0d0', 2.6], rim: '#ffc890', band: '#ffd9b0', moon: [{ dir: [-.75, .28, .6], size: 15, kind: 'egg' }, { dir: [.35, -.62, .7], size: 9, kind: 'plate', color: '#e9f0ff', ring: '#5a8ad0' }] },
  build(L) {
    pancakes(L); sugar(L); teapot(L); doughnut(L); const chain = friedEgg(L); eggshell(L, chain); bun(L); toastRack(L); crumbTower(L); bossWorld(L); moons(L); farAway(L); firstSteps(L);
  },
};

// ---- 1. Pancake stack: a flat-looking world you can run right round ---------------------------------
function pancakes(L) {
  const { S } = L, b = L.body({ name: 'pancakes', pos: AT.pancake }), discs = [];
  for (let i = 0; i < 4; i++) discs.push({ shape: S.cyl(7.6 + (i % 2) * .3, 2.5, 1.1), pos: [sin(i * 2) * .2, -3.3 + i * 2.2, cos(i * 2) * .2] });
  // The pull comes from a smooth drum, so running over the grooves does not rock the hero about.
  b.add(blob(discs, .5, { cell: .42, color: (x, y, z) => (Math.abs(((y + 4.4) / 2.2) % 1 - .5) > .36 ? '#f3cd8c' : '#c9803c') }), { mat: 'crumb' });
  b.gravity({ kind: 'surface', shape: S.cyl(7.8, 9, 3.6), range: 12 });
  // Syrup: a pool on top that has run over the edge in places, and a few berries.
  const runs = [[.55, -2.4], [1.9, 1.2], [3.7, -.6], [4.9, 2]].map(([a, e], i) => { const at = (r, y) => [sin(a) * r, y, cos(a) * r], k = i % 2 ? .8 : 1; return { shape: limb([at(2.5, 4.3), at(6.2, 4.22), at(7.45, 3.75), at(7.9, 2.6), at(7.9, e)], [.9 * k, .62, .5 * k, .42, .66]) }; });
  b.add(blob([{ shape: S.cyl(3.3, .5, .24), pos: [.3, 4.5, .4] }, { shape: S.cyl(2.2, .46, .22), pos: [-2, 4.5, 1.4] }, { shape: S.cyl(1.9, .46, .22), pos: [1.6, 4.5, -1.9] }, ...runs], .6, { cell: .24 }), { color: '#c46a12', mat: 'glaze', cam: false });
  for (const [x, z, c] of [[3.6, -1.2, '#4a4fa8'], [4.2, -.4, '#5a5fc0'], [-3.4, -2, '#e0405a'], [-3.9, 2.6, '#4a4fa8']]) b.add(S.sphere(.42), { pos: [x, 4.45, z], color: c, mat: 'glaze' });
  L.set('signpost', b, { pos: [-4.4, 4.2, 4.4], turn: -.5, text: ['DOWN', 'ALSO DOWN'], dirs: [1, -1], scale: .9 });
  L.start([0, 5, -4]);
  L.jelly(b, [0, 4.35, 1], { r: 1.7, power: 16, color: '#ffe27a' });
  float(L, [6.5, 7.6, 8.7].map(y => [0, y, 1]));
  // Buttons lead forward, over the edge, down the side and underneath to the whisk.
  L.buttons([[0, 5, 5], [0, 5, 7], [0, 3, 9], [0, 1, 9], [0, -1, 9], [0, -3, 9], [0, -5, 7], [0, -5, 5], [0, -5, 3]]);
  L.buttons(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * PI * 2 + .2; return [sin(a) * 9.5, .3, cos(a) * 9.5]; }));
  for (const [x, z] of [[4.5, -2], [-4.5, -1], [-3, 4]]) L.prop('crockery', [x, -5, z]);
  // A blueberry hangs just off the edge, one good jump away.
  float(L, [[-7.6, 6.2, 3.4], [-8.9, 7, 4], [-10.2, 7.6, 4.6]]); L.near([-13.4, 5.4, 6], 3.6, G => G.say('You are standing on a blueberry. It has not noticed.'));
  L.whisk([0, -5, 1], LAND.sugar); outlook(L, [0, -5, 1], AT.sugar);
  L.near([0, 4.5, -4], 5, G => G.say('Good morning. You are in orbit. Breakfast is being served regardless.'));
  L.near([0, 4.5, 6], 3.4, G => G.say('Do keep walking. The edge is only a suggestion.'));
  L.near([0, -4.5, 4], 4, G => G.say('You are now upside down. Kindly carry on as though you are not.'));
}

// ---- 2. Sugar cube: edges are nothing to fear ---------------------------------------------------------
function sugar(L) {
  const { S } = L, lump = S.box(12, 12, 12, 2.3), b = L.body({ name: 'sugar', pos: AT.sugar }), c = AT.sugar, at = (x, y, z) => c.clone().add(V(x, y, z));
  // The camera may pass through the sugar, so that turning a sharp corner never squeezes it against the hero.
  b.add(lump, { color: '#ffe6ee', mat: 'crumb', cam: false }); b.gravity({ kind: 'surface', shape: lump, range: 11 });
  // Loose lumps to hop up, on three different faces.
  for (const [p, s, col] of [[[-3.2, 6.6, 1], 2.4, '#ffd6e4'], [[-3.4, 7.2, 3.6], 3.4, '#fff3f6'], [[6.7, 2.5, 3], 2.4, '#d9ecff'], [[6.4, -3, -3], 2, '#ffd6e4'], [[-3, 3, 6.6], 2.6, '#d9ecff'], [[3.6, -3.6, 6.4], 2, '#fff3f6']]) b.add(S.box(s, s, s, .25), { pos: p, color: col, mat: 'crumb', cam: false });
  flag(L, at(2.2, 7, -4)); outlook(L, LAND.sugar, at(5, 8, 6), 4, { dist: 10, upRate: 9 });
  L.buttons([at(0, 7, 0), at(1.7, 7, .5), at(3.4, 7, 1), at(5, 7, 1.4), at(7, 5, 1.4), at(7, 3, 1), at(7, 1, 1), at(7, -.5, 2.5), at(7, -.5, 4.5), at(5, -.5, 7), at(3.4, -.3, 7), at(1.8, 0, 7)]);
  float(L, [[-3.4, 10, 3.6], [-2.6, 10, 3.6], [-4.2, 10, 3.6]].map(p => at(...p)));
  L.buttons(Array.from({ length: 8 }, (_, i) => at(cos(i * PI / 4) * 3.4, -7, sin(i * PI / 4) * 3.4))); // underneath, for the curious
  L.enemy('bunny', at(7, 1, -2)); L.enemy('bunny', at(-2, -3, 7));
  L.whisk(at(0, 0, 7), LAND.teapot); outlook(L, at(0, 0, 7), AT.teapot);
  L.cam(S.box(24, 24, 24, 4), c.toArray(), { upRate: 9, dist: 9.5 });
  for (const [x, y, z, r] of [[-6, 2, -2, 0], [-6, -2.6, 2, 1], [2, 3, -6, 2], [-2, -6, -2, 3], [2.4, -6, 2.6, 4]]) b.deco(S.box(1.6, 1.6, 1.6, .2), { pos: V(x, y, z).multiplyScalar(1.02), rot: [r, r * 2, r], color: ['#d9ecff', '#ffd6e4'][r % 2], mat: 'crumb' });
  L.near(at(0, 6, -3), 5, G => G.say('One lump or two? There is only one. It is twelve metres wide.'));
  L.near(at(6, 0, 0), 4, G => G.say('That is a dust bunny. {zap} it. It would do the same to you, if it had a spoon.'));
}

// ---- 3. Teapot: run up the spout, get poured --------------------------------------------------------------
function teapot(L) {
  const { S } = L, yaw = Math.atan2(-24, 48), b = L.body({ name: 'teapot', pos: AT.teapot, rot: [0, yaw, 0] });
  const spout = curve([[5, -2.5, 0], [10, -1, 0], [13, 4, 0], [16, 8, 0]], 12), handle = curve([[-5.5, 4, 0], [-10, 5.6, 0], [-13, 2, 0], [-11.5, -2.6, 0], [-6.5, -3.6, 0]], 14);
  const pot = blob([{ shape: S.sphere(7.6) }, { shape: S.cyl(4.6, 1.6, .6), pos: [0, -7, 0] }, { shape: limb(spout, spout.map((_, i) => 3 - i * .125)) }, { shape: limb(handle, handle.map(() => 1.25)), k: .8 }], 1.4, { cell: .42 }), lid = blob([{ shape: S.egg(3.7, 1.5), pos: [0, 6.9, 0] }, { shape: S.sphere(1.15), pos: [0, 9, 0] }], .7, { cell: .28 });
  b.add(pot, { color: '#2f9fb4', mat: 'glaze', cam: false }); b.add(lid, { color: '#ffd15c', mat: 'glaze', cam: false }); b.add(S.torus(3.55, .28), { pos: [0, 6.75, 0], color: '#fff4dc', mat: 'glaze', cam: false }); b.gravity({ kind: 'surface', shape: blob([{ shape: pot }, { shape: S.egg(3.7, 1.7), pos: [0, 6.9, 0] }], 1), range: 12 });
  b.deco(S.torus(1.45, .3), { pos: [16.05, 8.1, 0], rot: upTo([.6, .8, 0]), color: '#fff4dc', mat: 'glaze' }); b.deco(S.cyl(1.3, .1), { pos: [16.3, 8.55, 0], rot: upTo([.6, .8, 0]), color: '#4a2416', mat: 'glaze' });
  // Painted daisies round the belly, where there is no spout or handle in the way.
  for (const [a, y] of [[1.1, 1], [1.6, -1.8], [2.1, 1.4], [-1.1, 1.2], [-1.6, -1.6], [-2.1, .8], [1.55, 3.8], [-1.55, 3.9]]) { const r = Math.sqrt(7.62 ** 2 - y * y), n = V(cos(a) * r, y, sin(a) * r).normalize(), q = upTo(n); for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2; b.deco(S.egg(.42, .06, .42), { pos: V(sin(t) * .62, 0, cos(t) * .62).applyQuaternion(q).add(n.clone().multiplyScalar(7.6)), rot: q, color: '#fff4dc', mat: 'glaze' }); } b.deco(S.egg(.34, .1, .34), { pos: n.clone().multiplyScalar(7.64), rot: q, color: '#ffd15c', mat: 'glaze' }); }
  const w = (x, y, z) => b.toWorld([x, y, z]);
  L.buttons(spout.slice(3, 12).map(p => w(p[0] - 1.6, p[1] + 2.4, 0)));
  L.buttons(handle.slice(2, 13).map(p => w(p[0] * 1.18, p[1] * 1.3, 0)));
  L.enemy('bunny', w(2, 5, 7)); L.enemy('bunny', w(2, 2, -8));
  const D = AT.ring, u = V(48, 24, 24).normalize();
  tour(L, w(16.2, 9.6, 0), ringAt(topOf(u), 0, 1), [D.clone().addScaledVector(u, -10), D.clone(), D.clone().addScaledVector(u, 13).add(V(0, 7, 0)), D.clone().addScaledVector(u, 9).add(V(0, 21, 0))], { buttons: 14, note: 'Do mind the doughnut.' });
  outlook(L, w(16.2, 9.6, 0), D);
  L.prop('trunk', w(1.4, -9, 1)); L.near(w(0, -8.4, 0), 3, G => G.say('The underneath of a teapot. It says "Made on Earth", which is just showing off.'));
  // A saucer that goes round the pot, for anyone who cares to catch it.
  const orbit = t => { const a = t * .28; return b.toWorld([cos(a) * 3, sin(a) * 13.5, -cos(a) * 13]); }, dish = L.body({ name: 'orbiting saucer', pos: orbit(0), update: (m, t) => { m.group.position.copy(orbit(t)); m.group.quaternion.copy(upTo(m.group.position.clone().sub(AT.teapot))); } });
  dish.add(S.cyl(2.5, .5, .24), { color: '#fff4dc', mat: 'glaze' }); dish.deco(S.torus(1.9, .1), { pos: [0, .24, 0], color: '#2f9fb4', mat: 'glaze' }); dish.gravity({ kind: 'surface', shape: S.cyl(2.5, .5, .24), range: 2.6, priority: 1 });
  float(L, Array.from({ length: 6 }, (_, i) => orbit(0).add(V(cos(i / 6 * 6.28) * 1.6, sin(i / 6 * 6.28) * 1.6, 0).applyQuaternion(upTo(orbit(0).sub(AT.teapot)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2))).addScaledVector(orbit(0).sub(AT.teapot).normalize(), .9))), orbit(0).sub(AT.teapot).normalize().toArray(), dish);
  flag(L, w(-1.6, 9, 3.4)); outlook(L, LAND.teapot, w(15, 7, 0), 4.5, { pitch: .52, dist: 12 });
  L.near(w(0, 9, 0), 7, G => G.say('A teapot. The spout is the way out, as with tea.'));
}

// The doughnut's frame. n: the iced side, which faces the teapot.
const ringN = V(-48, -24, -24).normalize(), RING = 12, DOUGH = 3.6;
function topOf(u) { return V(0, 1, 0).addScaledVector(u, -u.y).normalize(); }
// A point on the doughnut: `out` is a direction in the ring's plane, turn 0 = outer rim, PI/2 = iced face, PI = in the hole.
function ringAt(out, turn, lift = .5) { return AT.ring.clone().addScaledVector(out, RING + cos(turn) * (DOUGH + lift)).addScaledVector(ringN, sin(turn) * (DOUGH + lift)); }

// ---- 4. Doughnut: a ring you run through the hole of ------------------------------------------------------------
function doughnut(L) {
  const { S } = L, shape = S.torus(RING, DOUGH), b = L.land(AT.ring, tint(shape, (x, y, z) => (Math.abs(y + .1) < .5 ? '#f0c890' : '#d2934a')), { rot: upTo(ringN), mat: 'glaze', range: 11, body: { name: 'doughnut' } });
  const top = topOf(ringN), side = top.clone().cross(ringN), spin = a => top.clone().multiplyScalar(cos(a)).addScaledVector(side, sin(a));
  b.deco(icing(RING, DOUGH), { color: '#ff6fa8', mat: 'glaze' });
  // Sprinkles: short pills lying in the icing, solid enough to hop over.
  for (let i = 0; i < 46; i++) { const a = L.rnd() * PI * 2, m = .35 + L.rnd() * 2.4, q = V(cos(a) * (RING + cos(m) * 3.8), sin(m) * 3.8, sin(a) * (RING + cos(m) * 3.8)), up = V(cos(a) * cos(m), sin(m), sin(a) * cos(m)); b.add(S.capsule(.2, .9), { pos: q, rot: upTo(up, L.rnd() * 6).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), PI / 2)), color: L.pick(['#ffe27a', '#7fe3d4', '#fff6ea', '#8f7bff', '#ff9a5a']), mat: 'glaze' }); }
  flag(L, ringAt(spin(.16), -.55)); outlook(L, ringAt(spin(0), 0), ringAt(spin(.9), 0), 4, { pitch: .5, dist: 11 });
  // The trail winds once through the hole on its way round to the far side.
  L.buttons(Array.from({ length: 27 }, (_, i) => ringAt(spin(.2 + i / 26 * 2.65), i / 26 * PI * 1.5)));
  L.enemy('pea', ringAt(spin(1.1), .9)); L.enemy('bunny', ringAt(spin(2.1), 2.6)); L.enemy('bunny', ringAt(spin(-1), .4));
  L.prop('trunk', ringAt(spin(-1.6), PI));
  L.whisk(ringAt(spin(PI), -PI / 2), LAND.egg); outlook(L, ringAt(spin(PI), -PI / 2), AT.egg);
  L.near(ringAt(top, 0), 5, G => G.say('A ring doughnut. Architecturally, mostly hole.'));
}

// ---- 5. Fried egg, its yolk, and butter pats to the shell ------------------------------------------------------------
function friedEgg(L) {
  const { S } = L, b = L.body({ name: 'fried egg', pos: AT.egg }), blobs = [{ shape: S.cyl(7, 1.9, .95) }];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, r = 5 + (i % 3) * .9; blobs.push({ shape: S.cyl(3 + (i % 2) * .8, 1.9, .95), pos: [cos(a) * r, 0, sin(a) * r] }); }
  const white = blob(blobs, 1.6, { cell: .4, color: (x, y, z) => (Math.hypot(x, z) > 8.6 ? '#f0c98a' : '#fffaf0') }); b.add(white, { mat: 'glaze' }); b.gravity({ kind: 'surface', shape: white, range: 11 });
  // The yolk wobbles for a while after every bounce.
  let wob = 0; const yolk = L.body({ name: 'yolk', pos: AT.egg.clone().add(V(0, -.45, 0)), update: (y, t, dt) => { wob *= Math.exp(-2.2 * dt); const k = sin(t * 17) * wob * .12; y.group.scale.set(1 - k, 1 + k, 1 - k); } });
  yolk.add(blob([{ shape: S.sphere(3) }, { shape: S.box(8, 4, 8), pos: [0, -1.85, 0], cut: true }], .2, { cell: .28 }), { color: '#ffb01f', mat: 'jelly', surface: { bounce: 22, tag: 'unsafe', onTouch: () => { wob = 1; } } });
  flag(L, AT.egg.clone().add(V(-4.4, 1.5, -6.4)), 7); outlook(L, LAND.egg, AT.egg.clone().add(V(3, 13, 30)), 5);
  // Everything on the way up shares one ordinary "down", inside this box.
  const c = L.body({ name: 'butter pats', pos: AT.egg, rot: [0, Math.atan2(.2, 1), 0] }), w = (x, y, z) => c.toWorld([x, y, z]);
  c.gravity({ kind: 'dir', shape: S.box(18, 34, 34), pos: [0, 10, 23], priority: 2 });
  butter(L, c, 0, 5, 8.4, 6); butter(L, c, 3.2, 6.7, 15.8); butter(L, c, .2, 9.4, 33.8, 5.6);
  // Two sugar lumps make a stair to the first pat, for anybody the yolk does not agree with.
  c.add(S.box(3.2, 3.8, 3.2, .3), { pos: [-4.8, 1.7, 4.3], rot: [0, .15, 0], color: '#ffe6ee', mat: 'crumb' }); c.add(S.box(3, 2.4, 3, .3), { pos: [-5.4, 1, .9], rot: [0, -.2, 0], color: '#d9ecff', mat: 'crumb' });
  const lift = L.body({ name: 'drifting pat', pos: w(0, 9, 27), rot: [0, Math.atan2(.2, 1), 0], update: (m, t) => { m.group.position.copy(m.home).addScaledVector(V(cos(.197), 0, -sin(.197)), sin(t * .8) * 2.1); } }); butter(L, lift, 0, 0, 0, 5.6);
  const cheese = L.planet(w(-1.6, 6.8, 21.8), 2.3, { color: '#ffcf3f', range: 3, priority: 3, body: { name: 'cheese moon' } }); for (let i = 0; i < 12; i++) { const a = V(L.rnd() - .5, L.rnd() - .5, L.rnd() - .5).normalize(); cheese.deco(S.sphere(.35 + L.rnd() * .3), { pos: a.multiplyScalar(2.1), color: '#e09a1c' }); }
  // Anyone who slips lands in the milk, which throws them back up.
  const pools = [[0, 14, 6.5], [-2.5, 20, 7], [2.5, 26, 7.5], [-1, 32, 6.5], [4, 35, 5]].map(([x, z, r]) => ({ shape: S.cyl(r, 1.4, .68), pos: [x, -3.2, z] }));
  c.add(blob(pools, 2, { cell: .5 }), { color: '#fdf8ee', mat: 'glaze', surface: { bounce: 23, tag: 'unsafe', onTouch: m => L.G.fx.burst(m.pos, { color: '#ffffff', n: 24, speed: 6 }) } });
  // The bottle it came from, still pouring.
  c.deco(blob([{ shape: S.capsule(3.4, 6), pos: [-17, 7, 22], rot: [0, 0, -1.9] }, { shape: limb([[-13, 5.6, 22], [-9.5, 4.4, 22]], [2.4, 1.5]) }], 1.4, { cell: .5 }), { color: '#e6f2ff', mat: 'glaze' }); c.deco(S.cyl(1.75, 1.3, .2), { pos: [-9.9, 4.5, 22], rot: upTo([1, -.34, 0]), color: '#e0486a', mat: 'metal' }); c.deco(limb(curve([[-9.6, 4.2, 22], [-7.8, 3, 22], [-6.8, 0, 22], [-6.5, -3, 22]], 10), Array.from({ length: 11 }, (_, i) => 1.1 - i * .03)), { color: '#fdf8ee', mat: 'glaze' });
  float(L, [[0, 8.6, 2.6], [0, 9.4, 4.6], [0, 8.8, 6.6], [1.8, 9.4, 12.6], [1, 10, 19], [-1, 11.4, 25], [0, 12, 30]].map(p => w(...p)));
  L.buttons(Array.from({ length: 12 }, (_, i) => AT.egg.clone().add(V(cos(i / 12 * 6.283) * 6.4, 2, sin(i / 12 * 6.283) * 6.4))));
  L.near(LAND.egg, 5, G => G.say('Free-range egg. Very free. Try jumping on the yolk.'));
  L.near(w(0, 6, 9), 3, G => G.say('Nobody ever looks under their egg. I mention this for no reason.'));
  L.whisk(AT.egg.clone().add(V(0, -2, 2)), AT.bun.clone().add(V(0, 8, 0))); outlook(L, AT.egg.clone().add(V(0, -2, 2)), AT.bun);
  return c;
}
function butter(L, b, x, y, z, w = 5.2) { b.add(L.S.box(w, 1.1, w, .3), { pos: [x, y - .55, z], color: '#ffe48a', mat: 'jelly' }); }

// ---- 6. Eggshell: walk in through the crack and round the inside ------------------------------------------------------------
function eggshell(L, chain) {
  const { S } = L, e = chain.dirToWorld([0, 0, 1]), c = chain.toWorld([0, 15.2, 44.2]), b = L.body({ name: 'eggshell', pos: c, rot: upTo(e.clone().negate()) }), shape = S.bowl(9.8, 1.6, 7.2);
  b.add(tint(shape, (x, y, z) => (Math.hypot(x, y, z) < 9.75 ? '#f3bf94' : '#7fccd6')), { mat: 'glaze', shadow: false });
  b.gravity({ kind: 'surface', shape, range: 8, priority: 1 }); b.gravity({ kind: 'inside', shape: S.sphere(9), priority: 4 });
  // Speckles outside, spotted wallpaper inside, and a ragged edge where it broke.
  for (const [i, d] of spread(150).entries()) { if (d.y > .66) continue; const q = upTo(d); b.deco(S.egg(.18 + i % 5 * .09, .08, .16 + i % 3 * .1), { pos: d.clone().multiplyScalar(10.6), rot: q, color: i % 4 ? '#4f8fa0' : '#c98a5a' }); if (i % 2) b.deco(S.egg(.5, .05, .5), { pos: d.clone().multiplyScalar(8.99), rot: q, color: ['#fff0d6', '#f7a8a0', '#ffd77a'][i % 3], shadow: false }); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, tall = .7 + (i * 7 % 5) * .3; if (Math.abs(((a * 180 / PI - chainSide(b) + 540) % 360) - 180) < 38) continue; const rad = V(sin(a), 0, cos(a)), rise = V(-sin(a) * .55, 1, -cos(a) * .55).normalize(), side = rise.clone().cross(rad).normalize(); b.deco(S.prism([[-.86, -.3], [.86, -.3], [.3 - (i % 3) * .3, tall]], .34, .08), { pos: [sin(a) * 6.5, 7.7, cos(a) * 6.5], rot: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, rise, side.clone().cross(rise))), color: i % 2 ? '#8fd4dc' : '#7fccd6', mat: 'glaze' }); }
  // Somebody has been living in here: a nest, breakfast things, and a lamp in the very middle.
  const put = (name, down, around, o) => { const a = down * PI / 180, k = around * PI / 180, n = V(sin(a) * sin(k), -cos(a), sin(a) * cos(k)); L.set(name, b, { pos: n.clone().multiplyScalar(9), up: n.negate(), ...o }); };
  for (let i = 0; i < 26; i++) { const a = i * 2.4; b.deco(S.capsule(.1, 2.2), { pos: [sin(a) * 2.9, -8.35 + (i % 4) * .14, cos(a) * 2.9], rot: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(cos(a + (i % 3 - 1) * .3), .12, -sin(a + (i % 3 - 1) * .3)).normalize()), color: ['#f0c860', '#d9a23c', '#ffe08a'][i % 3] }); }
  put('eggcup', 52, 20, { scale: 1.3, face: true, egg: true }); put('eggcup', 62, 245, { scale: 1.5, egg: true, hat: true }); put('saltshaker', 58, 140, { scale: 1.6 }); put('peppermill', 74, 95, { scale: 1.3 }); put('lamp', 80, 60, { kind: 'teacup', glow: true }); put('desk', 66, 325, { turn: 1 }); put('bookcase', 80, 115, { turn: 0 });
  b.deco(S.sphere(.8), { color: '#ffd070', mat: 'glow', shadow: false }); b.deco(S.torus(1.25, .07), { color: '#e0a83c', mat: 'brass', shadow: false }); b.deco(S.torus(1.45, .06), { rot: [1.2, 0, .5], color: '#e0a83c', mat: 'brass', shadow: false }); L.G.view.lamps?.add({ pos: V(0, 0, 0), body: b, color: '#ffc880', radius: 12, power: .5, halo: .5 });
  // b's own up points out of the crack; `in` gives points on the inner wall.
  const inner = (down, around, r = 8) => { const a = down * PI / 180, o = around * PI / 180; return b.toWorld([sin(a) * sin(o) * r, -cos(a) * r, sin(a) * cos(o) * r]); };
  flag(L, inner(88, chainSide(b), 8), 9);
  for (let k = 0; k < 3; k++) L.buttons(Array.from({ length: 6 }, (_, i) => inner(25 + i * 15, k * 120 + 30)));
  L.enemy('pea', inner(45, 40)); L.enemy('bunny', inner(70, 200)); L.enemy('bunny', inner(70, 300));
  const K = AT.rack; tour(L, inner(0, 0), K.clone().add(V(16, 5, 0)), [c.clone().addScaledVector(e, -16).add(V(0, 3, 0)), c.clone().addScaledVector(e, -14).add(V(-10, 14, 0)), c.clone().add(V(-6, 22, 8)), K.clone().add(V(18, 16, -14))], { buttons: 12, note: 'Out through the crack, please. Hatching in an orderly fashion.' });
  L.near(inner(80, chainSide(b)), 6, G => G.say('Inside the shell, outside is down. I would not think about it for long.'));
}
// Which way round the shell the lowest part of its rim is.
function chainSide(b) { const d = V(0, -1, 0).transformDirection(b.inv); return Math.atan2(d.x, d.z) * 180 / PI; }

// ---- Ladle 1: the dark side of the bun ------------------------------------------------------------
function bun(L) {
  const { S } = L, b = L.planet(AT.bun, 7, { range: 12, body: { name: 'bun' } });
  b.add(tint(S.sphere(7.05), (x, y, z) => (y > -.6 + sin(Math.atan2(z, x) * 7) * .4 ? '#dd9440' : '#33203f')), { mat: 'crumb', solid: false });
  for (let i = 0; i < 40; i++) b.deco(S.egg(.18, .12, .3), { pos: L.on(b, 25 + L.rnd() * 60, L.rnd() * 360, .06).sub(AT.bun), rot: [L.rnd(), L.rnd() * 6, 0], color: '#fff0cf' });
  L.ladle(1, L.on(b, -88, 0, 1)); for (const o of [30, 150, 270]) L.enemy('bunny', L.on(b, -45, o, .5));
  L.buttons(L.circle(b, -10, 14));
  L.whisk(L.on(b, 20, 180, .5), LAND.egg);
  L.near(L.on(b, 85, 0), 5, G => G.say('A perfectly ordinary bun. Nothing whatever round the back.'));
}

// ---- 7. Toast rack: every slice has a gap, one side further round each time ------------------------------
// Turns a slice standing on face f so that it lies across the rack.
function facing(f) { const up = FACES[f], x = V(1, 0, 0).cross(up); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone(), up, x.clone().cross(up))); }
const FACES = [V(0, 1, 0), V(0, 0, 1), V(0, -1, 0), V(0, 0, -1)];
function toastRack(L) {
  const { S } = L, b = L.land(AT.rack, S.box(44, 7, 7, 1.7), { color: '#c4d2ea', mat: 'metal', range: 9, body: { name: 'toast rack' } }), at = (x, f, h = 1) => AT.rack.clone().add(V(x, 0, 0)).addScaledVector(FACES[(f + 4) % 4], 3.5 + h);
  const slice = [[-4.6, 0], [4.6, 0], [4.6, 3.4], [5, 4.2], [4.7, 5], [3.6, 5.5], [0, 5.3], [-3.6, 5.5], [-4.7, 5], [-5, 4.2], [-4.6, 3.4]];
  const fins = [[12, 1], [5, 2], [-2, 3], [-9, 0]];
  for (const [x, gap] of fins) for (let f = 0; f < 4; f++) if (f !== gap) { const o = { pos: V(x, 0, 0).addScaledVector(FACES[f], 2.6), rot: facing(f) }; b.add(S.prism(slice, .9), { ...o, color: '#a8652c', mat: 'crumb' }); b.deco(S.prism(slice.map(([u, v]) => [u * .88, v * .89 + .1]), 1.04), { ...o, color: '#f0bf78', mat: 'crumb' }); }
  // Wire hoops between the slices, as on any toast rack, and little feet at the corners.
  for (const x of [20, 8.6, 1.5, -5.5, -20]) for (let f = 0; f < 4; f++) b.deco(S.cyl(.1, 7.2), { pos: V(x, 0, 0).addScaledVector(FACES[f], 3.55), rot: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), FACES[(f + 1) % 4]), color: '#ffe0a0', mat: 'brass' });
  const trail = []; let from = 0, x0 = 18; for (const [x, gap] of fins) { trail.push(at(x0 - 1.5, from), at(x + 3, gap), at(x + 1.2, gap), at(x - 1.2, gap)); from = gap; x0 = x; } trail.push(at(-13, 0), at(-15, 0)); L.buttons(trail);
  flag(L, at(17, 0), 7); L.enemy('toastghost', at(1.5, 2)); L.enemy('toastghost', at(-5.5, 3)); L.enemy('bunny', at(8, 1)); L.enemy('bunny', at(-13, 2), { guard: 4 });
  L.whisk(at(19.5, 0).add(V(0, 0, 2)), LAND.tower);
  L.near(at(16, 0), 4, G => G.say('The toast rack. Where one side is blocked, try a different down.'));
  // Toast soldiers rise to make a bridge once the heap is tidied.
  let up = 0, go = false; const y0 = AT.rack.y + 3.5, bridge = L.body({ name: 'soldiers', pos: V(50, y0, 200), update: (m, t, dt) => { if (go) up = Math.min(1, up + dt * 1.4); m.group.position.y = m.home.y - (1 - up) * (1 - up) * 9; } });
  // The first one lies on the end of the rack itself, so nobody slides down the gap between.
  for (let i = -1; i < 6; i++) bridge.add(S.box(1.9, .9, 5.6, .25), { pos: [4.6 - i * 2.05, -.4, (i & 1) * .3 - .15], color: i & 1 ? '#e2a75c' : '#d2934a', mat: 'crumb' }); for (let i = -1; i < 6; i++) for (const z of [-2.65, 2.65]) bridge.add(S.box(1.9, .8, .4, .12), { pos: [4.6 - i * 2.05, .3, z + (i & 1) * .3 - .15], color: '#a8652c', mat: 'crumb', cam: false }); // a crust each side, high enough to stop a stroll
  bridge.setEnabled(false);
  L.heap(at(-17.5, 0), () => { go = true; bridge.setEnabled(true); L.G.say('Toast soldiers. Fall in. No, not in the egg.'); }, { label: 'Tidy into a bridge' });
  const q = L.body({ name: 'saucer', pos: AT.saucer }); q.add(S.cyl(6.4, 1, .4), { pos: [0, -.5, 0], color: '#fff4ea', mat: 'glaze' }); q.gravity({ kind: 'dir', shape: S.box(30, 14, 16), pos: [6, 6, 0], priority: 1 });
  flag(L, AT.saucer.clone().add(V(1.5, 1, 1.6)), 7); L.whisk(AT.saucer.clone().add(V(-4, 1, 0)), AT.boss.clone().add(V(7, 14, 0))); outlook(L, AT.saucer.clone().add(V(-4, 1, 0)), AT.boss);
}

// ---- Ladle 2: a climb up a tower of crumbs ------------------------------------------------------------
function crumbTower(L) {
  const { S } = L, b = L.body({ name: 'crumb tower', pos: AT.tower }), w = (x, y, z) => AT.tower.clone().add(V(x, y, z)), step = (i, r = 7.6) => { const a = i * .64 + 2.4; return [cos(a) * r, 1.4 + i * 1.95, sin(a) * r]; };
  b.gravity({ kind: 'dir', shape: S.cyl(15, 48), pos: [0, 16, 0], priority: 1 });
  b.add(S.cyl(13, 1.4, .6), { pos: [0, -.7, 0], color: '#b97a3a', mat: 'crumb' }); b.add(S.torus(12.6, .9), { pos: [0, .5, 0], color: '#8f5626', mat: 'crumb', cam: false }); b.add(S.cyl(2.4, 25, .8), { pos: [0, 12, 0], color: '#d9a25c', mat: 'crumb' });
  for (let i = 0; i < 12; i++) { const [x, y, z] = step(i); if (i === 4 || i === 8) continue; b.add(S.cyl(i % 3 ? 1.85 : 2.2, .8, .25), { pos: [x, y - .4, z], color: L.pick(['#e8b56a', '#c98a4e', '#f0cf96']), mat: 'crumb' }); L.buttons([w(x, y + .5, z)]); }
  // Two crumbs that drift in and out.
  for (const i of [4, 8]) { const [x, y, z] = step(i), m = L.body({ name: 'drifting crumb', pos: w(x, y, z), update: (k, t) => { const s = sin(t * 1.0 + i) * 1.1; k.group.position.set(k.home.x + x / 7.6 * s, k.home.y, k.home.z + z / 7.6 * s); } }); m.add(S.cyl(2, .8, .25), { pos: [0, -.4, 0], color: '#ffd98a', mat: 'crumb' }); }
  // Two crusts round the tower, to catch a jump that goes inward, and jam running down from the top.
  for (const y of [8.6, 17]) { b.add(S.cyl(4.4, .7, .3), { pos: [0, y - .35, 0], color: '#b97a3a', mat: 'crumb', cam: false }); for (let i = 0; i < 5; i++) L.buttons([w(cos(i * 1.257) * 3.5, y + .5, sin(i * 1.257) * 3.5)]); }
  b.add(blob([{ shape: S.cyl(2.75, .7, .3), pos: [0, 24.35, 0] }, ...Array.from({ length: 9 }, (_, i) => { const a = i * .698, l = 1.2 + (i * 5 % 4) * .9; return { shape: S.capsule(.34, l), pos: [cos(a) * 2.5, 24.2 - l / 2, sin(a) * 2.5] }; })], .5, { cell: .24 }), { color: '#c4244a', mat: 'glaze', cam: false });
  L.ladle(2, w(0, 25.5, 0)); flag(L, w(-7.6, 1, -3)); L.whisk(w(-3, 1, -7), AT.rack.clone().add(V(17, 5, 0)));
  // Once somebody has reached the first crust, steam at the bottom saves them that part of the climb next time.
  const steam = L.vent(w(cos(1.2) * 6, 1, sin(1.2) * 6), { height: 9.6, on: false }); let been = false; L.every(() => { const p = L.G.p; if (been || !p?.grounded || p.pos.distanceTo(b.home) > 24 || p.pos.y < AT.tower.y + 8.2) return; been = true; steam.actor.setOn(true); L.G.emit('open', steam.actor.pos); });
  L.near(w(cos(1.2) * 6, .5, sin(1.2) * 6), 3.6, G => { if (been) G.say('Steam. The bottom half is on the house, now that you have done it once.'); }, { again: false });
  L.cam(S.cyl(14, 34), w(0, 17, 0).toArray(), { dist: 11.5, pitch: .3 });
  L.near(w(-8, 0, 0), 5, G => G.say('Somebody has been eating toast in orbit. Look at the state of this.'));
}

// ---- 8. The Toasterrible's own tablecloth ------------------------------------------------------------
function bossWorld(L) {
  const { S } = L, b = L.body({ name: 'tablecloth', pos: AT.boss }); b.r = 14;
  b.add(checkBall(b.r, 11, ['#fff4e6', '#f0828a', '#d8434f']), { mat: 'cloth' }); b.gravity({ kind: 'point', shape: S.sphere(b.r), range: 30 });
  flag(L, L.on(b, 66, 78, .5), 9); // fainting means getting up again right here, not crossing the toast rack
  const boss = L.boss('toasterrible', L.on(b, 20, -90, .5), { body: b, prize: 0, onDead: () => L.G.say('Butter side down. Traditional.') });
  L.near(L.on(b, 62, 90), 6, () => boss.actor.wake());
}

// Little bodies that drift about for scale and for fun.
function moons(L) {
  const { S } = L, o = topOf(ringN), path = (t, out) => { const a = t * .35; return out.copy(AT.ring).addScaledVector(o, 12 + cos(a) * 9.5).addScaledVector(ringN, sin(a) * 9.5); };
  // A bread roll that loops through the doughnut, with buttons for whoever rides it.
  const roll = L.body({ name: 'bread roll', pos: path(0, V(0, 0, 0)), update: (m, t) => path(t, m.group.position) }); roll.r = 2;
  roll.add(S.sphere(2), { color: '#d9964a', mat: 'crumb' }); for (let i = -1; i < 2; i++) roll.deco(S.capsule(.16, 1.7), { pos: [i * .8, 1.75 - Math.abs(i) * .25, 0], rot: [PI / 2, 0, 0], color: '#f7d8a0' }); roll.gravity({ kind: 'point', shape: S.sphere(2), range: 2.4 }); L.buttons(L.circle(roll, 0, 8));
  // Still moons and drifting cutlery along the way.
  for (const [p, r, c, mat] of [[[-13.4, 5.4, 6], 2.2, '#5560c0', 'glaze'], [[24, -14, 56], 1.7, '#e0405a', 'glaze'], [[34, 2, 74], 2.6, '#ffcf3f', 'crumb'], [[84, 26, 132], 2, '#7fc06a', 'glaze'], [[92, 34, 176], 2.4, '#ff9a5a', 'glaze'], [[20, 34, 178], 2.8, '#5560c0', 'glaze']]) { const m = L.planet(p, r, { color: c, mat, range: 4 }); L.buttons(L.circle(m, 0, 5)); }
  const drift = [['fork', [-14, 3, 14]], ['spoon', [18, 8, 26]], ['knife', [-6, 8, 58]], ['whiskbig', [30, 12, 60]], ['spoon', [40, -4, 96]], ['fork', [82, 8, 100]], ['knife', [132, 14, 140]], ['ladlebig', [96, 30, 158]], ['fork', [70, 32, 186]], ['spoon', [16, 34, 214]], ['rollingpin', [128, 22, 206]], ['teacup', [-22, 10, 40]], ['kettle', [58, -8, 150]], ['eggcup', [36, 40, 128]]];
  drift.forEach(([name, p], i) => { const axis = V(sin(i), cos(i * 2), sin(i * 3)).normalize(); const b = L.body({ name: 'drifting ' + name, pos: p, scale: 1.5 + i % 3 * .6, update: (m, t) => { m.group.quaternion.setFromAxisAngle(axis, t * (.15 + i % 4 * .06) + i); m.group.position.y = p[1] + sin(t * .4 + i) * 1.2; } }); L.set(name, b, { solid: false }); });
}
// Giant crockery on the horizon, so the sky feels like the inside of an enormous kitchen.
function farAway(L) {
  const { S } = L, b = L.body({ name: 'far away' }), set = (name, pos, up, scale, o = {}) => L.set(name, b, { pos, up, scale, solid: false, ...o });
  set('teacup', [-190, -40, 150], [.35, .9, .1], 34, { fill: .8 }); set('saucer', [-190, -52, 150], [.35, .9, .1], 34); set('stockpot', [260, 70, 60], [-.4, .9, .2], 24, { fill: .8 }); set('peppermill', [150, 60, 330], [-.3, .8, -.5], 26); set('jar', [-120, 80, 300], [.3, .9, -.2], 28, { fill: 'sweets' }); set('fryingpan', [60, -150, 220], [.2, .7, -.6], 26, { egg: true });
  // A belt of breakfast hoops round the whole route.
  for (let i = 0; i < 90; i++) { const a = i / 90 * PI * 2 + L.rnd() * .05, r = 175 + L.rnd() * 40; b.deco(S.torus(1.6 + L.rnd(), .7), { pos: [50 + cos(a) * r, -8 + sin(a * 2) * 26 + L.rnd() * 14, 110 + sin(a) * r], rot: [L.rnd() * 6, L.rnd() * 6, 0], color: L.pick(['#f0b050', '#e8785a', '#7fc8b0', '#f3d27a', '#e88ab0']), mat: 'crumb', shadow: false }); }
}

// ---- the first ten minutes of the game ------------------------------------------------------------
// The opening flight, the controls one at a time, and a light over the next thing for anybody who has stopped to wonder.
function firstSteps(L) {
  const { G } = L, body = n => G.space.bodies.find(b => b.name === n);
  if (!G.save.levels.breakfast?.[0]) opening(L, [[-25, 15, 187], [-14, 28, 168], [40, 48, 158], [66, 42, 112], [48, 28, 50], [12, 14, 0], [0, 9.6, -12.4]], [[-21, 18, 200], [-4, 17, 198], [70, 12, 180], [84, 6, 126], [34, 2, 88], [6, -4, 40], [0, 4, 10]], { time: 8, fov: 60, up: [-.94, .3, 0] });
  let hero = null, where = 'pancakes'; const on = n => where === n;
  teach(L, [LESSONS.move(), LESSONS.jump({ when: p => p.pos.distanceTo(AT.pancake) < 14, wait: 1 }), LESSONS.zap({ when: () => G.actors.some(o => o.foe && !o.dead && o.pos.distanceTo(G.p.pos) < 6) }), LESSONS.hop({ when: () => on('sugar') || on('butter pats') }), LESSONS.dash({ when: p => (on('teapot') || on('doughnut')) && p.vel.lengthSq() > 30 }), LESSONS.glide({ when: p => on('butter pats') && !p.grounded })]);
  L.every(() => { hero = G.p; const n = hero?.grounded && hero.field?.body.name; if (n) where = n; });
  const ring = ringAt(topOf(ringN).multiplyScalar(-1), -PI / 2), spout = V(0, 0, 0), eggBelow = () => hero && hero.up.y < 0;
  coach(L, { tall: 26, now: () => (on('fried egg') ? (eggBelow() ? 'below' : 'egg') : on('toast rack') || on('soldiers') ? (body('soldiers')?.enabled ? 'bridge' : 'rack') : where), jobs: {
    pancakes: { at: [0, -4.6, 1], up: [0, -1, 0], wait: 16, say: [[30, 'Round the edge and underneath. There is a whisk. Whisks go places.']] },
    sugar: { at: AT.sugar.clone().add(V(0, 0, 6)), up: [0, 0, 1], wait: 2, say: [[34, 'The large whisk, on the side of the sugar. It would like a word.']] },
    teapot: { at: () => body('teapot').toWorld([16.2, 8.6, 0], spout), up: [.54, .8, .27], wait: 3, say: [[30, 'Up the spout. Think of yourself as tea.']] },
    doughnut: { at: ring, up: ringN.clone().negate().toArray(), wait: 3, say: [[30, 'Halfway round, and through the middle. That is the doughnut\'s best side.']] },
    egg: { at: AT.egg.clone().add(V(0, 3.4, 0)), wait: 7, size: 1.6, say: [[24, 'Jump on the yolk, then lean towards the butter. Or use the sugar lump, like a grown-up.']] },
    'butter pats': { at: () => body('eggshell').toWorld([0, 6, 0], spout), wait: 5 },
    eggshell: { at: () => body('eggshell').toWorld([0, -8.4, 0], spout), up: [-.2, 0, -.98], wait: 2, say: [[28, 'The whisk in the nest is the way out. Mind the residents.']] },
    rack: { at: AT.rack.clone().add(V(-17.5, 3.4, 0)), wait: 12, say: [[32, 'There is a gap on every slice. Follow the buttons round the rack.']] },
    bridge: { at: AT.saucer.clone().add(V(-4, 0, 0)), wait: 3 }, saucer: { at: AT.saucer.clone().add(V(-4, 0, 0)), wait: 3 },
    bun: { at: AT.bun.clone().add(V(0, 0, -7)), up: [0, 0, -1], wait: 22 },
  } });
}
