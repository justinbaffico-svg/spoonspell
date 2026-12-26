// Department of Stairs. A great stone cube full of staircases, each with its own idea of down.
// Six directions of down, six carpet colours. The Head Clerk's desk hangs at the exact centre, in sight all the way round.
//
// The way through:  entrance corridor > balcony (red) > yellow wall > orange wall, first bell > ceiling (blue), right over the desk >
//   yellow > orange, where the drawers are > the Waiting Room, whose doors lead back into itself, turned > the Perpetual Staircase,
//   which only leads out if you go down it > the Archive, where the Fork is kept > a door in the floor > a stairwell with no bottom,
//   until its three bells are rung > green wall > by fork to purple > the Sorting Office,
//   where the bells tip the room over > by fork past the desk to yellow > red, last bell > the desk.
// To the side: the "up" staircase that you must run down (ladle 2), and a cupboard in a cupboard (ladle 1).
import * as THREE from '../../vendor/three.module.min.js';
import { Way, along, DOWN, STONE, SHADE, BRASS, WOOD, RUN, RISE, block, rod } from './kit/stairs.js';
import { perpetual, shaft } from './kit/stairrooms.js';
import { sortingOffice } from './kit/sorting.js';
import { Hook } from '../game/things.js';
import { scene, steadyCamera } from './kit/comfort.js';
import { facing, sign, drawers, Board, QueueBoard, Clerks, greatWall, slider, ticketMachine, hideFar, nearbyRooms } from './kit/office.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), HALF = 44, PI = Math.PI, GUARD = 7.5; // GUARD: handrails here also stop a jumping hero, so that nobody hops off a staircase by mistake
const ROOM = V(0, 0, 300), ARCHIVE = V(300, 0, 0), SHORT = V(300, 0, 150), CLOSET = V(300, 0, 200), CLOSET2 = V(300, 0, 240), PERPETUAL = V(-300, 0, 0), SHAFT = V(0, 0, -300), SORTING = V(-300, 0, 200);
const smooth = k => k * k * (3 - 2 * k);
// Falls with a small bounce at the end, like something heavy landing.
const fall = k => (k < .78 ? (k / .78) ** 2.4 : 1 - Math.sin((k - .78) / .22 * PI) * .035 * (1 - (k - .78) / .22));

export default {
  song: 'stairs',
  look: { sky: ['#8a3a3c', '#e08a4c', '#ffd592'], nebula: ['#ffb46a', '#b8505a', .7], stars: .25, band: '#ffe2b0', fog: ['#f0c9b0', 34, 190], hemi: ['#fff3e6', '#a98fc4', 1.4], sun: ['#fff4e4', 2], rim: '#ffd0a0', roof: 15, grade: { exposure: 1, contrast: .34, saturation: 1.1, shadows: '#e6dcff', lights: '#fff8ea' } },
  build(L) {
    const hall = L.body({ name: 'hall' }), D = { L, hall, G: L.G, trails: [], scene };
    entrance(D); firstWalls(D); race(D); overTheDesk(D); waitingRoom(D); impossibleRooms(D); archive(D); cupboards(D); greenAndPurple(D); finale(D); strays(D); shell(D);
    L.start([0, -16, -73], [0, 0, 1]); L.map = D; hideFar(L.G); // the trails, for the test route
    L.G.views.unshift({ shape: L.S.box(HALF * 2, HALF * 2, HALF * 2), m: new THREE.Matrix4(), o: { dist: 9.6 } }); // first in the list, so every other camera rule beats it
    const next = (at, r, ...to) => ({ at, r, to }); nearbyRooms(L, { hall: next(V(0, 0, 0), 95, 'waiting', 'office'), waiting: next(ROOM, 20, 'hall', 'loop'), loop: next(PERPETUAL, 30, 'waiting', 'archive'), archive: next(ARCHIVE, 50, 'loop', 'short', 'closet', 'well'), short: next(SHORT, 15, 'archive'), closet: next(CLOSET, 15, 'archive', 'closet2'), closet2: next(CLOSET2, 15, 'closet'), well: next(SHAFT, 60, 'archive', 'hall'), office: next(SORTING, 20, 'hall') });
    steadyCamera(L);
  },
};

// ---- small helpers ----------------------------------------------------------------
// Buttons laid along a trail, standing off the carpet the right way up.
function coins(D, trail, gap = 2.4, side = 0, from = 0, to = 1e9) { const pts = along(trail, gap).slice(from, to), r = V(); D.L.actor(() => { for (const q of pts) D.G.coins.put(q.p.clone().addScaledVector(q.u, .6).addScaledVector(r.crossVectors(q.f, q.u), side), q.u); }); }
// Places a thing at a point whose up is already known, for spots where several flights pull at once.
function foe(D, kind, w, r, z, o = {}) { D.L.actor(() => D.G.spawn(kind, w.at ? w.at(r, .06, z) : w, { up: w.u.clone(), ...o })); }
// A checkpoint that nobody can walk past: the flag stands at the side, but the whole landing counts.
function check(D, at, r = 5) { const p = at.isVector3 ? at.clone() : V(...at); D.L.check(p); D.L.near(p, r, () => { const c = D.G.actors.filter(o => o.constructor.name === 'Checkpoint').sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0]; if (c?.pos.distanceTo(p) < 2) c.touch(D.G.p); }); }
const kept = w => { const h = w.here(); return { ...h, at: (r, y, z) => h.p.clone().addScaledVector(h.r, r).addScaledVector(h.u, y).addScaledVector(h.f, z) }; };
const lamp = (D, at, color = '#ffc98a', radius = 9, power = .5, body) => D.G.view.lamps?.add({ pos: at, color, radius, power, body });
const lampPost = (D, w, r, z, h = 3) => { w.deco(rod(.09, h, 8), r, h / 2, z, { color: BRASS, mat: 'brass' }).deco(new THREE.SphereGeometry(.34, 12, 8), r, h + .2, z, { color: '#fff0c8', mat: 'glow', shadow: false }).deco(new THREE.CylinderGeometry(.12, .44, .2, 14), r, h + .56, z, { color: w.paint.color, mat: 'glaze' }); lamp(D, w.at(r, h, z)); };

// ---- a dull corridor, so that what it opens onto is not ------------------------------
function entrance(D) {
  const { L, hall, G } = D, { S } = L, w = new Way(L, hall, { p: [0, -16, -80], f: [0, 0, 1], w: 8 }); w.flat(36, { rails: false, runner: 3.4 }); const plaster = '#cdbfae', dado = '#6f8a78';
  for (const x of [-1, 1]) { hall.add(S.box(1, 8, 36), { pos: [x * 4.5, -12.5, -62], color: plaster, mat: 'stone' }); hall.deco(block(.14, 1.5, 36), { pos: [x * 3.95, -15.2, -62], color: dado, mat: 'wood' }); hall.deco(block(.2, .12, 36), { pos: [x * 3.94, -14.4, -62], color: BRASS, mat: 'brass' }); } hall.add(S.box(10, 1, 36), { pos: [0, -9, -62], color: plaster, mat: 'stone' }); hall.add(S.box(10, 8, 1), { pos: [0, -12.5, -80.5], color: plaster, mat: 'stone' });
  for (let i = 0; i < 4; i++) { const z = -75 + i * 8.4; for (const x of [-1, 1]) { const q = facing([0, 1, 0], [-x, 0, 0]), B = new Board(hall, [x * 4, -16, z], q); if (i % 2 === (x > 0 ? 0 : 1)) { B.put(block(2, 3.1, .16), 0, 1.55, .06, '#7d4a35', 'wood').put(block(1.5, .9, .06), 0, 2.2, .16, '#e8d9b8', 'glass').put(new THREE.SphereGeometry(.1, 10, 8), .75, 1.35, .2, BRASS, 'brass'); sign(hall, [['STAIRS (UP)'], ['STAIRS (ALSO UP)'], ['STAIRS, LOST'], ['NOT STAIRS']][i], B.at(0, 3.6, .04), q, { w: 2.2, h: .5 }); } else { L.set('chair', hall, { pos: [x * 3.4, -16, z - 1], turn: -x * PI / 2 }); L.set('chair', hall, { pos: [x * 3.4, -16, z + .3], turn: -x * PI / 2 }); } } hall.deco(new THREE.SphereGeometry(.4, 16, 12), { pos: [0, -10, z], color: '#fff0c8', mat: 'glow', shadow: false }); lamp(D, [0, -11, z], '#ffd9a0', 9, .7); }
  sign(hall, [{ t: 'DEPARTMENT OF', k: .5 }, 'STAIRS'], [0, -10.6, -47], facing([0, 1, 0], [0, 0, -1]), { w: 6.4, h: 1.7 });
  // the balcony
  w.flat(16, { w: 22, rails: false, runner: 5 }); const b = D.balcony = new Way(L, hall, { p: [0, -16, -44], f: [0, 0, 1], guard: GUARD }); b.rail(10.8, 0, 16); b.rail(-10.8, 0, 5.7); b.rail(-10.8, 10.3, 16); b.across(22, 15.8); for (const x of [-10.8, 10.8]) b.post(x, 15.8); const side = new Way(L, hall, { p: [1.5, -16, -36], f: [1, 0, 0] }); side.carpet(9.6, 0, 4.8, 3.1);
  ticketMachine(hall, [2.6, -16, -38.6], facing([0, 1, 0], [-.4, 0, -1])); for (let i = 0; i < 5; i++) for (const r of [-8.6, -4.2]) { const p = b.at(-r, 0, 3 + i * 2.6); hall.add(S.cyl(.07, 1.1, .02), { pos: p.clone().add(V(0, .55, 0)), color: BRASS, mat: 'brass', cam: false }); hall.deco(new THREE.SphereGeometry(.13, 10, 8), { pos: p.clone().add(V(0, 1.15, 0)), color: BRASS, mat: 'brass' }); if (i < 4) hall.deco(new THREE.TorusGeometry(1.42, .05, 6, 12, 2.3).rotateZ(-PI / 2 - 1.15).rotateY(PI / 2), { pos: p.clone().add(V(0, 2.3, 1.3)), color: '#c01f38', mat: 'cloth' }); }
  L.set('bench', hall, { pos: [-10, -16, -33], turn: PI / 2 }); L.set('clock', hall, { pos: [-9.6, -16, -42.4], kind: 'tall' }); for (const [x, z] of [[9.8, -42.8], [-9.8, -29.4], [9.8, -29.4]]) plant(L, hall, V(x, -16, z), V(0, 1, 0)); lampPost(D, b, -9.6, 4.4); lampPost(D, b, 5.4, 15); check(D, [-5.6, -16, -41]);
  sign(hall, ['ALL STAIRS THIS WAY', 'NO STAIRS THAT WAY'], [9.6, -13.9, -40.4], facing([0, 1, 0], [-.8, 0, .35]), { w: 3.2, h: 1.1, bg: '#c01f38' }); hall.deco(rod(.08, 2.2, 8), { pos: [9.65, -15, -40.45], color: BRASS, mat: 'brass' });
  coins(D, [{ p: V(0, -16, -68), u: V(0, 1, 0) }, { p: V(0, -16, -48), u: V(0, 1, 0) }], 2.5); coins(D, [{ p: V(-10, -16, -40), u: V(0, 1, 0) }, { p: V(-10, -16, -36), u: V(0, 1, 0) }], 1.3);
  L.say([0, -16, -73], 4, 'The Department of Stairs. Please take a number. Any number. It will be the wrong one.');
  L.near([0, -16, -45], 4, () => { scene(G, 4.6); G.cam.cut({ time: 5.2, blend: 1.5, fov: 72, up: V(0, 1, 0), pos: t => { const k = smooth(Math.min(1, Math.max(0, (t - .9) / 1.8))); return V(-2 - k * 5 + t * .6, -13.4 + k * 6 + t * .4, -39 + t * .3); }, look: V(0, 1, 0) }); G.say('Now serving number 4. You are 7,012. The Head Clerk sits at that desk in the middle.'); });
  L.cam(S.box(24, 12, 20), [0, -11, -40], { dist: 9, pitch: -.1, fov: 66 });
}
// A potted plant that knows which way is up.
function plant(L, body, p, u, k = 1) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), u), B = new Board(body, p, q); body.add(L.S.cone(.36 * k, .5 * k, .8 * k, .06), { pos: B.at(0, .4 * k, 0), rot: q, color: '#b5532f', mat: 'glaze', cam: false }); B.put(new THREE.CylinderGeometry(.44 * k, .44 * k, .06, 14), 0, .78 * k, 0, '#4a2f2a', 'toy'); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = (.9 + L.rnd() * .7) * k, t = .35 + (i % 3) * .3; B.put(new THREE.SphereGeometry(.5, 8, 6).scale(.26 * k, l, .07 * k).translate(0, l * .5, 0).rotateX(t).rotateY(a), 0, .8 * k, 0, i % 2 ? '#2f8a4f' : '#4aa860', 'toy'); } }

// ---- red up to the yellow wall, then over an edge onto the orange one ------------------
function firstWalls(D) {
  const { L, hall, G } = D, a = D.a = new Way(L, hall, { p: [11, -16, -36], f: [1, 0, 0], guard: GUARD });
  a.flat(3).stairs(20).flat(4); L.near(a.at(0, 0, 0), 3, () => G.say('Follow the carpet. Its colour tells you which way is down today.')); a.curl(4); D.up1 = kept(a); a.flat(4).turn('R', 6); lampPost(D, a, -2.6, -5.4); a.stairs(20); D.yellow = kept(a); a.turn('S', 8, { open: 'R', gate: { R: 4 } }); D.fork1 = a.here();
  foe(D, 'bunny', D.yellow, -1.5, 5.5); foe(D, 'bunny', D.yellow, 1.5, 6.5); L.near(D.yellow.p.toArray(), 4, () => G.say('Yellow is down. Red is a wall now. Please do not tell the red.'));
  a.over(3); D.orange1 = kept(a); a.flat(4).turn('L', 6); check(D, D.yellow.at(-2.2, .1, 2.4)); plant(L, hall, D.yellow.at(-3.2, 0, 7.2), D.yellow.u); lampPost(D, D.yellowWay = new Way(L, hall, D.yellow), 3.2, .8);
  // The first staircase that moves when the bell rings: a drawbridge.
  const lift = { k: 0, on: false }, hinge = a.here(), b = D.bridge = L.body({ name: 'first bridge', pos: hinge.p, update(body, t, dt) { lift.k = Math.min(1, lift.k + (lift.on ? dt / 1.7 : 0)); body.group.rotation.x = (1 - fall(lift.k)) * 1.25; if (lift.k >= 1 && !lift.set) { lift.set = true; for (const f of b.fields) f.on = true; G.emit('slam'); G.cam.shake(.4); } } }), up = new Way(L, b, { f: [0, 1, 0], u: [0, 0, 1] }); up.stairs(16); for (const f of b.fields) f.on = false;
  const bell = V(39.9, 2.6, -9.9); L.switch(bell, () => { if (lift.on) return; lift.on = true; G.emit('gate'); D.board.next(5); G.cam.cut({ time: 3.2, blend: .9, pos: V(30, -8, 6), look: V(38, 6, -6), up: V(0, 0, 1), fov: 58 }); });
  sign(hall, ['RING FOR', 'STAIRCASE'], V(40.6, 1, -7.9), facing([0, 0, 1], [-1, 0, 0]), { w: 2.6, h: 1.1, bg: '#ce6c00' }); L.near([35, 1, -10], 3.2, () => G.say('Ring the bell with {zap} and a staircase will be with you shortly.')); D.afterBridge = { p: hinge.p.clone().add(V(0, 9.6, 4.8)), f: V(0, 1, 0), u: V(0, 0, 1) };
  D.trails.push({ trail: a.trail.slice(0, 12), n: 3, under: true, side: 0 }); coins(D, a.trail, 2.6, 0, 1, 16);
}

// ---- the staircase that is always going up. You want to go down. ------------------------
function race(D) {
  const { L, hall, G } = D, { S } = L, n = 44, speed = 5.2, w = D.race = new Way(L, hall, { p: [28, -3, -17], f: [0, -1, 0], u: [-1, 0, 0], guard: GUARD }), top = kept(w); w.flat(3); const s0 = kept(w), slope = Math.hypot(RUN, RISE), k = speed / slope;
  // The belt under your feet is still; its surface carries you, and a separate set of treads slides past to show it.
  const carry = s0.f.clone().multiplyScalar(-RUN * k).addScaledVector(s0.u, RISE * k); w.stairs(n, -1, { tread: false, surface: { conveyor: carry.toArray(), tag: 'unsafe' } }); D.raceEnd = kept(w); w.turn(null, 8);
  const belt = L.body({ name: 'treads', update(b, t) { b.group.position.copy(carry).multiplyScalar(((t * k) % 1) / k); } }); new Way(L, belt, { p: s0.at(0, 0, 0), f: s0.f, u: s0.u, solid: false, pull: false, rails: false }).treads(n, -1);
  // Parcels ride up in two lanes.
  const len = n; for (let i = 0; i < 6; i++) { const q = facing(s0.u, s0.f), lane = [1.1, -1.1, .2, -1.2, 1.2, -.2][i], base = D.raceEnd, box = L.body({ name: 'parcel', pos: base.p, rot: q, update(b, t) { const d = (t * k + i * (len + 4) / 6) % (len + 4) - 2, e = Math.max(0, 1 - Math.min(d + 2, len + 2 - d) / 2); b.group.position.copy(base.p).addScaledVector(base.r, lane).addScaledVector(base.f, -d * RUN).addScaledVector(base.u, d * RISE - e * 2.6); } }); box.add(S.box(1.3, 1.2, 1.2, .1), { pos: [0, .55, 0], color: ['#c98a4e', '#b5703a', '#d8a868'][i % 3], mat: 'wood', cam: false, surface: { tag: 'unsafe' } }); box.deco(block(1.34, 1.24, .16), { pos: [0, .55, 0], color: '#c01f38', mat: 'cloth' }); box.deco(block(.16, 1.24, 1.24), { pos: [0, .55, 0], color: '#c01f38', mat: 'cloth' }); }
  // The counter shuts a little after the plate is trodden on.
  const lim = 17, g = { left: 0, k: 0 }, E = D.raceEnd, at = E.at(0, 1.8, .8), q = facing(E.u, E.f.clone().negate()), gate = D.gate = L.body({ name: 'shutter', pos: at, rot: q, update(b, t, dt) { g.k += ((g.left > 0 || D.won2 ? 1 : 0) - g.k) * (1 - Math.exp(-6 * dt)); b.group.position.copy(at).addScaledVector(E.r, g.k * 5.6); } }); gate.add(S.box(5, 3.6, .3, .06), { color: '#6b4b3e', mat: 'wood' }); for (let i = 0; i < 6; i++) gate.deco(block(4.9, .1, .1), { pos: [0, -1.5 + i * .6, .18], color: BRASS, mat: 'brass' }); sign(gate, ['CLOSED', 'FOR LUNCH'], V(0, .3, .2), new THREE.Quaternion(), { w: 2.8, h: 1.2 });
  const clock = sign(hall, ['UP STAIRCASE'], top.at(0, 4.4, 2.6), facing(top.u, top.f.clone().negate()), { w: 4.6, h: 1.1, bg: '#dcb600', fg: '#2a1b3d' }), clock2 = sign(hall, ['COUNTER 2'], E.at(0, 4.4, .8), q, { w: 4.6, h: 1.1, bg: '#dcb600', fg: '#2a1b3d' }); for (const c of [[top, 2.6], [E, .8]]) for (const x of [-2.5, 2.5]) hall.deco(block(.24, 5, .24), { pos: c[0].at(x, 2.5, c[1]), rot: q, color: BRASS, mat: 'brass' });
  L.near(top.at(0, .1, 1.2), 2.6, () => { if (g.left <= 0 && !D.won2) { g.left = lim; G.emit('plate'); if (!g.said) { g.said = true; G.say(`This staircase only goes up. The counter at the bottom shuts in ${lim} seconds. Off you trot.`); } } }, { again: true }); let shown = 0;
  L.every(dt => { if (g.left > 0) { g.left -= dt; const n = Math.ceil(g.left); if (n !== shown) { shown = n; for (const c of [clock, clock2]) c.set([n > 0 ? `SHUTS IN ${n}` : 'SHUT']); if (n > 0 && n < 6) G.emit('button'); if (n <= 0) G.emit('gate'); } } if (!D.won2 && G.had(2)) D.won2 = true; });
  D.raceClock = g; L.ladle(2, w.at(0, .1, 5.4)); plant(L, hall, w.at(-3.2, 0, 7), w.u); plant(L, hall, w.at(3.2, 0, 7), w.u); lampPost(D, w, 3.2, 1); coins(D, w.trail, 2.6, 0, 2, 11); D.raceTop = top;
}

// ---- up over the curl onto the ceiling, right above the desk, then round by yellow to orange ---------
function overTheDesk(D) {
  const { L, hall, G } = D, w = D.c = new Way(L, hall, { ...D.afterBridge, guard: GUARD }); w.flat(5).curl(4); L.near(w.at(0, 0, 1), 3, () => G.say('Blue. That is the ceiling. We prefer the term "upper floor, lower side".')); w.flat(5).turn('L', 6); lampPost(D, w, 2.6, -5.4); w.stairs(20); const land = D.blueLanding = kept(w); w.turn('S', 8); check(D, land.at(3, .1, 1.6)); foe(D, 'egghead', land, -1.6, 5.6); foe(D, 'egghead', land, 1.6, 6.4);
  for (const r of [-3.3, 3.3]) plant(L, hall, land.at(r, 0, 7), land.u); lampPost(D, new Way(L, hall, land), -3.3, .9);
  // The islands are long enough that a full jump from the very edge still lands on the next one.
  w.flat(1); w.gap(2.6); L.near(w.at(0, 0, -6), 3, () => G.say('Mind the gap. It has been awaiting approval since the spring.')); w.flat(6.2).gap(2.6).flat(4.6); w.stairs(16, -1); w.over(3); D.yellow2 = kept(w); w.flat(4).turn('L', 6); lampPost(D, w, -2.6, -5.4); foe(D, 'forkupine', kept(w), 0, 3); w.stairs(16); D.mid = kept(w); w.flat(4).curl(4);
  // Orange: a long passage where the filing is still going on.
  const dr = kept(w); w.flat(12, { rails: false }); const dw = new Way(L, hall, { ...dr, guard: GUARD }); check(D, dr.at(-1.75, .1, 1.2), 3); slider(L, dw, 3.6, 1, 0); slider(L, dw, 6.9, -1, .45); slider(L, dw, 10.2, 1, .8); L.near(dr.p.toArray(), 3, () => G.say('Filing hours. The drawers have right of way, and they know it.')); L.cam(L.S.box(5, 5, 11), dr.at(0, 2, 6.4).toArray(), { pitch: .86, dist: 8.6 }, new THREE.Euler().setFromQuaternion(dw.q).toArray().slice(0, 3)); for (const [s, a, b] of [[1, 0, 2.1], [1, 5.1, 8.7], [-1, 0, 5.4], [-1, 8.4, 12]]) dw.rail(s * 2.28, a, b); D.drawers = dr;
  w.turn('L', 6).stairs(20, -1); D.cupboard = w.here(); const door = kept(w); w.turn(null, 8); check(D, door.at(2.4, .1, 2)); lampPost(D, new Way(L, hall, door), -3.2, 1); foe(D, 'bunny', door, -2, 4.4); foe(D, 'bunny', door, 2, 4.8); foe(D, 'bunny', door, 0, 5.4); const back = door.f.clone().negate();
  wardrobe(L, hall, door.at(0, 0, 7.2), facing(door.u, back), 2.4, 3.2, 'WAITING ROOM');
  D.trails.push({ trail: w.trail.slice(0, 9), n: 3, under: true, side: .4 }, { trail: w.trail.slice(12, 20), n: 4, under: true, side: 0 }, { trail: w.trail.slice(26), n: 2, under: true, side: 0 }); coins(D, w.trail, 2.8);
}
// A big wooden cupboard around a doorway, so that a room inside it is a surprise.
function wardrobe(L, body, p, q, w, h, text, color = WOOD) {
  const { S } = L, B = new Board(body, p, q); for (const e of [-1, 1]) body.add(S.box(.5, h + .9, 1.6, .08), { pos: B.at(e * (w / 2 + .25), h / 2 + .4, -.55), rot: q, color, mat: 'wood' }); body.add(S.box(w + 1.3, .6, 1.9, .12), { pos: B.at(0, h + .55, -.5), rot: q, color, mat: 'wood' }); body.add(S.box(w + 1, h + .6, .2), { pos: B.at(0, h / 2 + .2, -1.5), rot: q, color, mat: 'wood' });
  for (const e of [-1, 1]) { const a = e * 2.05, dq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0))), c = B.at(e * (w / 2 + .08), 0, .28), off = V(-e * w * .25, h / 2, 0).applyQuaternion(dq); body.add(S.box(w / 2, h - .1, .12, .03), { pos: c.clone().add(off), rot: dq, color, mat: 'wood', cam: false }); body.deco(new THREE.SphereGeometry(.09, 10, 8), { pos: c.clone().add(V(-e * w * .42, h * .48, -.1).applyQuaternion(dq)), color: BRASS, mat: 'brass' }); }
  if (text) sign(body, [text], B.at(0, h + .55, .5), q, { w: w + .7, h: .5 });
}

// ---- one room, three floors. Each door brings you back in on the next wall; the way out is on the ceiling ----
function waitingRoom(D) {
  const { L, hall, G } = D, { S } = L, R = 8, b = D.room = L.body({ name: 'waiting room', pos: ROOM }); b.add(S.room(16, 16, 16, 1, .3), { color: '#d9cbb8', mat: 'stone' });
  const floor = u => { const w = new Way(L, b, { p: V(...u).multiplyScalar(-R).add(V(0, 0, -R)), f: [0, 0, 1], u, w: 16, rails: false }); w.carpet(15.6, 0, 8, 10); return kept(w); }, F = D.floors = [floor([0, 1, 0]), floor([-1, 0, 0]), floor([0, -1, 0])];
  // The whole room has one down at a time. Which one depends on the door you came in by.
  const now = { floor: 0 }; b.gravity({ kind: 'fn', shape: S.box(16, 16, 16, .01), fn: (p, out) => out.copy(F[now.floor].u).negate() });
  const c = D.cupboard, back = c.f.clone().negate(), P = (a, bb, color, tint, i) => L.portal({ a, b: bb, frame: { color, trim: BRASS }, tint, upright: true, onPass: side => { now.floor = side === 'a' ? i : i - 1; } });
  L.portal({ a: { body: hall, pos: c.p.clone().addScaledVector(c.f, 7.3), rot: facing(c.u, back), frame: false }, b: { body: b, pos: [0, -8, -8], rot: facing([0, 1, 0], [0, 0, 1]), frame: { color: DOWN['-y'].color, trim: BRASS } }, tint: '#ffb0a0', upright: true, onPass: () => { now.floor = 0; } });
  P({ body: b, pos: [-4, -8, 8], rot: facing([0, 1, 0], [0, 0, -1]) }, { body: b, pos: [8, 3, -8], rot: facing([-1, 0, 0], [0, 0, 1]) }, DOWN['+x'].color, '#ffd880', 1); P({ body: b, pos: [8, 4, 8], rot: facing([-1, 0, 0], [0, 0, -1]) }, { body: b, pos: [-3, 8, -8], rot: facing([0, -1, 0], [0, 0, 1]) }, DOWN['+y'].color, '#90c8ff', 2);
  sign(b, ['TO STAIRS'], V(-4, -4, 7.95), facing([0, 1, 0], [0, 0, -1]), { w: 3, h: .7, bg: DOWN['+x'].color, fg: '#2a1b3d' }); sign(b, ['MORE STAIRS'], V(4, 4, 7.95), facing([-1, 0, 0], [0, 0, -1]), { w: 3, h: .7, bg: DOWN['+y'].color }); sign(b, ['EXIT'], V(1, 4.7, 7.95), facing([0, -1, 0], [0, 0, -1]), { w: 2.4, h: .8, bg: '#1c9257' });
  // furniture for people whose floor it is
  const put = (w, name, r, z, face = 0, o = {}) => new Way(L, b, w).set(name, r, z, { face, ...o }); for (let i = 0; i < 4; i++) { put(F[0], 'chair', 6.6, 3.4 + i * 1.5, PI / 2); put(F[2], 'chair', -6.8, 3.6 + i * 1.5, -PI / 2); } for (let i = 0; i < 3; i++) put(F[1], 'chair', 2.2 + i * 1.4, 14.8, PI); put(F[0], 'clock', -6.4, 2, -.7, { kind: 'tall' }); put(F[1], 'globe', -5.6, 2.4); put(F[2], 'bookcase', 5.4, 14.9, PI); put(F[2], 'desk', 5, 8, -PI / 2); put(F[0], 'desk', -5.6, 11.4, -PI / 2); for (const [i, r, z] of [[0, 6.6, 14.4], [0, -6.8, 5], [1, 6.8, 2], [1, 6.8, 9], [2, 6.6, 2], [2, -6.6, 14.2]]) plant(L, b, F[i].at(r, 0, z), F[i].u);
  for (const f of F) coins(D, [{ p: f.at(-2, 0, 4).add(ROOM), u: f.u }, { p: f.at(3, 0, 12).add(ROOM), u: f.u }], 1.6); lamp(D, [0, 0, 300], '#ffe0b0', 16, 1); b.deco(new THREE.SphereGeometry(.9, 20, 16), { pos: [0, 0, 0], color: '#fff0c8', mat: 'glow', shadow: false }); for (const q of [[0, 0, 0], [PI / 2, 0, 0], [0, 0, PI / 2]]) b.deco(new THREE.TorusGeometry(1.5, .07, 8, 40), { rot: q, color: BRASS, mat: 'brass' });
  L.near([0, -8, 296], 4, () => { G.say('The Waiting Room. The way out is on the ceiling. Kindly use the doors.'); D.board.next(6); }); L.near([8, 3, 296], 3, () => G.say('Same room. You have merely been re-filed.')); L.near([-3, 8, 296], 3, () => G.say('And there is the exit, on the floor, where you left the ceiling.'));
  // people waiting on the other floors, who have been here since before the roof was the roof
  new Clerks(L, b, F.map((f, i) => ({ trail: [[-3, 3], [3, 4], [4, 12], [-2, 12.6]].map(([x, z]) => ({ p: f.at(x, 0, z), u: f.u })), n: 2, side: 0 })), ROOM); L.cam(S.box(16, 16, 16), [0, 0, 300], { dist: 7.4 });
}

// ---- two staircases that ought not to work; built in kit/stairrooms.js ---------------------
function impossibleRooms(D) {
  const { L } = D, shine = (p, color, radius, power) => lamp(D, p, color, radius, power); D.loop = perpetual(D, PERPETUAL, [PI, 0, 0], shine); D.well = shaft(D, SHAFT, [0, 0, -PI / 2], shine);
  L.portal({ a: { body: D.room, pos: [1, 8, 8], rot: facing([0, -1, 0], [0, 0, -1]), w: 1.8, h: 2.4, frame: { color: WOOD, trim: BRASS, size: .2 } }, b: D.loop.entry, tint: '#90b8ff', upright: true });
}

// ---- a cupboard with a hall in it ---------------------------------------------------------
function archive(D) {
  const { L, G } = D, { S } = L, b = D.arch = L.body({ name: 'archive', pos: ARCHIVE }), up = [0, 1, 0]; b.add(S.room(44, 24, 76, 1, .3), { color: '#a8705a', mat: 'wood' }); b.gravity({ kind: 'dir', shape: S.box(44, 24, 76, .01) }); const R = p => p.map((v, i) => v + ARCHIVE.toArray()[i]);
  D.wayOut = L.portal({ on: false, vanish: true, a: D.loop.exit, b: { body: b, pos: [0, -12, -38], rot: facing(up, [0, 0, 1]), w: 5.4, h: 7.2, frame: { color: WOOD, trim: BRASS, size: .8, depth: 1.2 } }, tint: '#e0a060', upright: true, cam: { dist: 7, pitch: .1 } });
  const w = new Way(L, b, { p: [0, -12, -38], f: [0, 0, 1], pull: false, solid: false }); w.carpet(24, 0, 12, 4); const w2 = new Way(L, b, { p: [0, -12, 14], f: [0, 0, 1] }); w2.carpet(16, 0, 8, 4);
  const cliff = (x, z, turn, w, h) => { const q = facing(up, turn), B = new Board(b, [x, -12, z], q); drawers(L, B, 0, h / 2, w, h, 0, { dw: 1.7, dh: 1.05, open: .1, far: .4 }); b.add(S.box(w + .3, h, 1.5, .05), { pos: B.at(0, h / 2, .75), rot: q, visible: false }); }; for (const s of [-1, 1]) { cliff(s * 21.8, -23, [-s, 0, 0], 26, 17); cliff(s * 21.8, 26, [-s, 0, 0], 22, 17); }
  // The long block in the middle: thirty paces round it, three paces through it.
  b.add(S.box(28, 15, 28, .2), { pos: [0, -4.5, 0], color: '#7d5546', mat: 'wood' }); for (const s of [-1, 1]) { for (const e of [-1, 1]) cliff(e * 8.4, s * 14, [0, 0, s], 10, 14.4); const q = facing(up, [0, 0, s]), B = new Board(b, [0, -12, s * 14], q); drawers(L, B, 0, 10.6, 6, 7, 0, { dw: 1.7, dh: 1.05 }); } for (const s of [-1, 1]) cliff(s * 14, 0, [s, 0, 0], 26, 14.4);
  const short = L.body({ name: 'short corridor', pos: SHORT }); short.add(S.room(4, 4.4, 4.6, .6, .1), { color: '#cdbfae', mat: 'stone' }); short.gravity({ kind: 'dir', shape: S.box(4, 4.4, 4.6, .01) }); const sw = new Way(L, short, { p: [0, -2.2, -2.3], f: [0, 0, 1], solid: false, pull: false }); sw.carpet(4.6, 0, 2.3, 2.6); lamp(D, SHORT.clone().add(V(0, 1.4, 0)), '#ffd9a0', 7, .8); const fr = { color: DOWN['-y'].color, trim: BRASS };
  for (const s of [-1, 1]) { L.portal({ a: { body: b, pos: [0, -12, s * 14.7], rot: facing(up, [0, 0, s]), w: 2.8, h: 3.6 }, b: { body: short, pos: [0, -2.2, s * 2.3], rot: facing(up, [0, 0, -s]), frame: false }, frame: fr, tint: '#ffd0a0' }); sign(b, ['SHORT CORRIDOR'], V(0, -7.4, s * 14.75), facing(up, [0, 0, s]), { w: 4.4, h: .8, bg: '#c01f38' }); } for (const s of [-1, 1]) sign(b, ['LONG CORRIDOR'], V(s * 17.8, -6.6, -14.2), facing(up, [0, 0, -1]), { w: 4.4, h: .8 });
  L.near(R([0, -12, -19]), 5, () => G.say('The corridor through the middle is shorter on the inside. Facilities are furious.')); L.near(R([0, -12, -33]), 4, () => G.say('Ah, the cupboard. It is larger on the inside, but so is everybody.'));
  // light, readers' desks, and the people who do not want you here
  for (const z of [-26, 0, 26]) for (const x of [-18, 0, 18]) { if (!x && !z) continue; b.deco(rod(.05, 6), { pos: [x, 9, z], color: BRASS, mat: 'brass' }); b.deco(new THREE.SphereGeometry(.8, 18, 14), { pos: [x, 5.6, z], color: '#ffe6b4', mat: 'glow', shadow: false }); b.deco(new THREE.CylinderGeometry(.4, 1.6, .8, 20, 1, true), { pos: [x, 6.4, z], color: '#1c7a55', mat: 'glaze' }); lamp(D, R([x, 2, z]), '#ffcf90', 17, 1); }
  for (const [x, z] of [[-9, -26], [9, -26], [-9, -20], [9, -20], [-10, 20], [10, 20]]) { const d = L.set('desk', b, { pos: [x, -12, z], turn: x > 0 ? -PI / 2 : PI / 2, scale: 1.2 }); L.set('chair', b, { pos: [x + (x > 0 ? 2 : -2), -12, z], turn: x > 0 ? -PI / 2 : PI / 2, scale: 1.1 }); } for (const [x, z] of [[-6, -36], [6, -36], [-12, 34], [12, 34]]) plant(L, b, V(x, -12, z), V(0, 1, 0), 1.6);
  check(D, R([4, -12, -31])); for (const p of [[-6, -23], [6, -23]]) L.enemy('egghead', R([p[0], -11.8, p[1]])); L.enemy('kettle', R([0, -11.8, -17.6])); L.enemy('bunny', R([18, -11.8, -4])); L.enemy('bunny', R([18, -11.8, 0])); L.enemy('bigbunny', R([18, -11.8, 8])); L.enemy('bunny', R([-18, -11.8, -6]));
  coins(D, [{ p: V(...R([0, -12, -31])), u: V(0, 1, 0) }, { p: V(...R([0, -12, -18])), u: V(0, 1, 0) }], 2.2); coins(D, [{ p: V(...R([18, -12, -12])), u: V(0, 1, 0) }, { p: V(...R([18, -12, 12])), u: V(0, 1, 0) }], 1.8); coins(D, [{ p: V(...R([-18, -12, -13])), u: V(0, 1, 0) }, { p: V(...R([-18, -12, 3])), u: V(0, 1, 0) }], 1.8);
  // the Fork, on show
  b.add(S.cyl(3.4, .5, .1), { pos: [0, -11.75, 24.6], color: STONE, mat: 'stone' }); b.add(S.cyl(2.3, .5, .1), { pos: [0, -11.3, 24.6], color: '#c01f38', mat: 'cloth' }); L.grant('fork', R([0, -11, 24.6])); lamp(D, R([0, -6, 24.6]), '#fff0c0', 11, 1.3); check(D, R([5.4, -12, 29])); L.say(R([0, -12, 19.6]), 4, 'The Grappling Fork. Signed out in 1862 and never returned. You may as well.');
  // a door in the floor, which is a door in somebody's ceiling
  D.green = { p: V(-34, 20, 8), f: V(0, -1, 0), u: V(1, 0, 0) }; const lid = V(-25, 14, 8); D.hatch = L.portal({ vanish: true, cam: { pitch: 1.2, dist: 7 }, a: { body: b, pos: [0, -12, 33.2], rot: facing([0, 0, -1], up), w: 3.8, h: 3.8, frame: { color: DOWN['-x'].color, trim: BRASS, floor: true, depth: .16 } }, b: D.well.entry, tint: '#90e0b0' });
  D.drop = L.portal({ on: false, vanish: true, cam: false, a: D.well.exit, b: { body: D.hall, pos: lid.clone().add(V(0, -4.8, 0)), rot: facing(up, [-1, 0, 0]), frame: { color: DOWN['-x'].color, trim: BRASS, floor: true, depth: .16 } }, tint: '#ffd0a0' }); sign(b, ['WAY DOWN', '(ALSO UP)'], V(0, -6.5, 37.9), facing(up, [0, 0, -1]), { w: 5, h: 1.8, bg: '#1c9257' });
  D.hall.add(S.box(1, 11.4, 11.4, .1), { pos: lid.clone().add(V(.5, 0, 0)), color: STONE, mat: 'stone' }); for (const y of [-4, 4]) for (const z of [-4, 4]) D.hall.add(S.cyl(.4, 8.6, .05), { pos: [-29.7, 14 + y * 1.3, 8 + z * 1.3], rot: [0, 0, PI / 2], color: STONE, mat: 'stone', cam: false });
}

// ---- a cupboard in a cupboard ----------------------------------------------------------------
function cupboards(D) {
  const { L, G } = D, { S } = L, up = [0, 1, 0], make = (pos, name) => { const b = L.body({ name, pos }); b.add(S.room(8, 6, 8, .8, .1), { color: '#b98058', mat: 'wood' }); b.gravity({ kind: 'dir', shape: S.box(8, 6, 8, .01) }); for (const s of [-1, 1]) { b.add(S.box(.9, .16, 7), { pos: [s * 3.5, .4, 0], color: WOOD, mat: 'wood' }); for (let i = 0; i < 5; i++) { b.deco(rod(.05, 2.4), { pos: [s * 3.5, -1.8, -2.6 + i * 1.3], rot: [0, 0, s * .14], color: '#d8a868', mat: 'wood' }); b.deco(new THREE.CylinderGeometry(.12, .34, .6, 10), { pos: [s * 3.35, -2.75, -2.6 + i * 1.3], color: ['#dcb600', '#c01f38', '#1c9257'][i % 3], mat: 'cloth' }); b.deco(new THREE.CylinderGeometry(.3, .24, .6, 14), { pos: [s * 3.5, .8, -2.4 + i * 1.2], color: ['#6d7f86', '#e6dcc8', '#1f78d6'][i % 3], mat: 'metal' }); } } b.deco(new THREE.SphereGeometry(.3, 14, 10), { pos: [0, 2.2, 0], color: '#ffe6b4', mat: 'glow', shadow: false }); lamp(D, V(0, 1.6, 0).add(pos), '#ffcf90', 9, .9); return b; };
  const one = make(CLOSET, 'cupboard'), two = make(CLOSET2, 'cupboard in the cupboard'), fr = { color: WOOD, trim: BRASS, size: .2, depth: .3 };
  wardrobe(L, D.arch, V(-20.6, -12, 6), facing(up, [1, 0, 0]), 2.2, 2.8, 'BROOMS'); L.portal({ a: { body: D.arch, pos: [-20.5, -12, 6], rot: facing(up, [1, 0, 0]), w: 2.2, h: 2.8, frame: false }, b: { body: one, pos: [0, -3, -4], rot: facing(up, [0, 0, 1]), frame: fr }, tint: '#d89860' });
  wardrobe(L, one, V(0, -3, 3.4), facing(up, [0, 0, -1]), 1.6, 2.2, 'MORE BROOMS'); L.portal({ a: { body: one, pos: [0, -3, 3.4], rot: facing(up, [0, 0, -1]), w: 1.6, h: 2.2, frame: false }, b: { body: two, pos: [0, -3, -4], rot: facing(up, [0, 0, 1]), w: 3.2, h: 4.4, frame: { ...fr, size: .3 } }, tint: '#d89860' });
  // The last cupboard opens onto itself for ever.
  L.portal({ a: { body: two, pos: [4, -3, 1.4], rot: facing(up, [-1, 0, 0]), w: 2.4, h: 3.4 }, b: { body: two, pos: [-4, -3, 1.4], rot: facing(up, [1, 0, 0]) }, frame: { color: '#c01f38', trim: BRASS, size: .2 }, tint: '#d89860', cam: false }); L.ladle(1, CLOSET2.clone().add(V(0, -3, 1.4)).toArray());
  L.near(CLOSET.clone().add(V(0, -3, -1)).toArray(), 2.5, () => G.say('A cupboard. There is another one inside it. I would not make a habit of this.')); L.near(CLOSET2.clone().add(V(0, -3, -1.4)).toArray(), 2, () => G.say('Wave to yourself. You are the longest queue in the building.')); L.cam(S.box(8, 6, 8), CLOSET.toArray(), { dist: 5, pitch: .3 }); L.cam(S.box(8, 6, 8), CLOSET2.toArray(), { dist: 5, pitch: .25 });
}

// ---- green, then by fork through the open air -----------------------------------------------------
function greenAndPurple(D) {
  const { L, hall, G } = D, g = D.g = new Way(L, hall, { ...D.green }), gk = kept(g); g.turn(null, 12, { open: 'LRS' }); check(D, gk.at(-4, .1, 4)); plant(L, hall, gk.at(5, 0, 1.2), gk.u); plant(L, hall, gk.at(-5, 0, 1.2), gk.u); lampPost(D, new Way(L, hall, gk), -5, 10.6); L.near(gk.at(0, 0, 6).toArray(), 5, () => G.say('Look for a ring with a meatball in it, then press {tool}. That is why you have the Fork.'));
  L.cam(L.S.box(13, 14, 14), [-31, 14, 8], { dist: 9, pitch: .02, fov: 66, dir: [0, 0, 1] }); L.hook([-29.5, 12.5, 24], { land: [-16, 10, 33.8] }); const p = D.p = new Way(L, hall, { p: [-16, 15, 34], f: [0, -1, 0], u: [0, 0, -1] }), pk = kept(p); p.turn('S', 10, { open: 'R' }); foe(D, 'forkupine', pk, 2, 7); foe(D, 'egghead', pk, -2, 8); plant(L, hall, pk.at(-4, 0, 1), pk.u); lampPost(D, new Way(L, hall, pk), 4.2, 9); check(D, pk.at(3, .1, 2)); p.stairs(16); const end = kept(p); p.guard = GUARD; p.turn(null, 8, { open: 'R' }); check(D, end.at(-2.8, .1, 1.6));
  diversion(D, end);
  D.trails.push({ trail: p.trail, n: 3, under: true, side: .5 }); coins(D, p.trail, 2.4, 0, 1);
  // yellow again: a last fight, and down round the bend to red
  const q = D.q = new Way(L, hall, { p: [22, 0, 37], f: [0, -1, 0], u: [-1, 0, 0], guard: GUARD }), qk = kept(q); q.turn('S', 10, { open: '' }); new Way(L, hall, qk).across(10, .2); foe(D, 'grinder', qk, 0, 7.4); foe(D, 'bunny', qk, -3, 8); foe(D, 'bunny', qk, 3, 8); check(D, qk.at(-3.4, .1, 2)); plant(L, hall, qk.at(4, 0, 1), qk.u); lampPost(D, new Way(L, hall, qk), -4.2, 9); q.curl(4).flat(4).gap(3).flat(6); coins(D, q.trail, 2.4, 0, 4);
}

// The way on is by fork, but the rings are only let down once a form has been stamped, next door in the Sorting Office.
function diversion(D, end) {
  const { L, hall, G } = D, back = end.f.clone().negate(), q = facing(end.u, back), RINGS = [[V(-6, -5, 25)], [V(8, -4, 29), [21.8, -5, 37]]]; let ready = false, down = false;
  const O = D.office = sortingOffice(D, SORTING, (p, color, radius, power) => lamp(D, p, color, radius, power), () => { ready = true; });
  wardrobe(L, hall, end.at(0, 0, 7.2), q, 2.4, 3.2, 'SORTING OFFICE'); sign(hall, ['DIVERSION'], end.at(0, 5, 6.6), q, { w: 3.2, h: .8, bg: '#ce6c00' });
  D.sorting = L.portal({ a: { body: hall, pos: end.at(0, 0, 7.3), rot: q, frame: false }, b: O.door, tint: '#d8b0ff', upright: true, onPass: side => { if (side === 'a') O.enter(); else if (ready && !down) { down = true; G.after(.7, lower); } } });
  // Two rings come down on their chains in front of the Head Clerk.
  const veil = L.body({ name: 'veil' }); veil.add(L.S.box(.6, 46, 40), { pos: [-9, -8, 26], visible: false, cam: false, surface: { tag: 'unsafe' } }); // until then a long leap toward the red carpet would skip all this, so something in the air says no
  const lower = () => { veil.setEnabled(false);
    const up = end.u, hooks = RINGS.map(([at, land]) => G.add(new Hook(G, { pos: at.clone().addScaledVector(up, 16), land }))); let k = 0; D.rings = hooks; G.emit('gate'); G.say('Stamped, so the rings come down. Do wave at the Head Clerk as you go past.');
    scene(G, 2.8, { time: 2.9, blend: .01, fov: 60, /* straight there and back, because the hero is still in the doorway */ pos: end.at(3.4, 6.4, 3), look: V(1, -4.4, 28.5), up }); L.every(dt => { if (k >= 1) return; k = Math.min(1, k + dt / 1.6); hooks.forEach((h, i) => h.pos.copy(RINGS[i][0]).addScaledVector(up, 16 * (1 - smooth(k)))); if (k >= 1) G.emit('ding', hooks[0].pos); });
  };
  L.near(end.at(0, 0, 2).toArray(), 3.5, () => G.say('The rings are wound in until your form is stamped. Sorting Office, if you please.'));
}

// ---- the last bell drops the grand staircase onto the Head Clerk's front step --------------------------
function finale(D) {
  const { L, hall, G } = D, { S } = L, before = hall.fields.length, w = D.last = new Way(L, hall, { p: [0, -14, 42], f: [0, 0, -1], guard: GUARD }), k = kept(w); w.turn('S', 10, { open: 'R', gate: { R: 5 } });
  // Its pull stays off until the hero has been to the yellow landing, or a long jump from purple would skip half the way there.
  const pulls = hall.fields.slice(before); for (const f of pulls) f.on = false; L.near(D.q.trail[0].p.clone().addScaledVector(D.q.trail[0].f, 5).toArray(), 9, () => { for (const f of pulls) f.on = true; });
  check(D, k.at(-3, .1, 3)); plant(L, hall, k.at(-4, 0, 1), k.u); lampPost(D, new Way(L, hall, k), -4.2, 9.2); const lift = D.grand = { k: 0, on: false };
  const b = L.body({ name: 'grand staircase', pos: [0, -14, 32], update(body, t, dt) { lift.k = Math.min(1, lift.k + (lift.on ? dt / 3 : 0)); body.group.rotation.x = (1 - fall(lift.k)) * 1.2; if (lift.k > .78 && !lift.hit) { lift.hit = true; G.emit('slam'); G.cam.shake(.8); } if (lift.k >= 1 && !lift.set) { lift.set = true; for (const f of b.fields) f.on = true; } } }), up = D.grandWay = new Way(L, b, { f: [0, 0, -1] }); up.stairs(26).flat(6.4).curl(4, { rails: false }); for (const f of b.fields) f.on = false;
  L.switch(k.at(-2.8, .1, 7), () => { if (lift.on) return; lift.on = true; G.emit('gate'); D.board.next(7012); G.cam.cut({ time: 5.2, blend: 1.2, pos: V(18, 2, 11), look: V(0, -6, 21), up: V(0, 1, 0), fov: 66 }); G.after(1.4, () => G.say('Seven thousand and twelve. Well I never. That is you.')); }); sign(hall, ['RING FOR', 'ATTENTION'], k.at(-4.7, 2.7, 6.9), facing(k.u, [1, 0, 0]), { w: 2.4, h: 1 });
  L.near(k.at(1, 0, 4).toArray(), 5, () => G.say('Ring for attention. Once. The last person who rang twice is still on hold.')); coins(D, up.trail.map(t => ({ p: t.p.clone().add(V(0, -14, 32)), u: t.u })), 2.2, 1.3, 2, 9);
  // The desk: a stone cube with a carpet of every colour, walkable all round.
  const c = D.desk = L.body({ name: 'desk' }), cube = S.box(12, 12, 12, 2.5); c.add(cube, { color: STONE, mat: 'stone' }); const pull = c.gravity({ kind: 'surface', shape: cube, range: 7, priority: 1 }); /* far enough for the highest jump, short of the blue walkway overhead */ pull.on = false; L.every(() => { pull.on = !!lift.set; }); // nobody gets in before their number is called
  const sides = Object.entries({ '-y': [0, 1, 0], '+y': [0, -1, 0], '-x': [1, 0, 0], '+x': [-1, 0, 0], '-z': [0, 0, 1], '+z': [0, 0, -1] });
  for (const [key, u] of sides) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...u)), B = new Board(c, V(...u).multiplyScalar(6), q); B.put(block(7, .06, 7), 0, .01, 0, DOWN[key].color, 'cloth', null, false); for (const s of [-1, 1]) { B.put(block(7, .08, .16), 0, .02, s * 3.3, BRASS, 'brass', null, false); B.put(block(.16, .08, 7), s * 3.3, .02, 0, BRASS, 'brass', null, false); } for (const x of [-1, 1]) for (const z of [-1, 1]) { B.put(rod(.09, 2.2, 8), x * 3.8, 1.1, z * 3.8, BRASS, 'brass'); B.put(new THREE.SphereGeometry(.32, 14, 10), x * 3.8, 2.3, z * 3.8, '#fff0c8', 'glow', null, false); } }
  lamp(D, [0, 10.6, 4], '#ffdca0', 12, .5, c); const top = (name, x, z, o = {}) => L.set(name, c, { pos: [x, 6 + (o.y || 0), z], ...o }); headClerk(L, c); for (const [x, y, z, u] of [[3.6, 0, 6, [0, 0, 1]], [-6, 2.4, -2.4, [-1, 0, 0]], [6, -2.4, 2.2, [1, 0, 0]], [2.2, -6, 2.2, [0, -1, 0]]]) plant(L, c, V(x, y, z), V(...u), .9); L.ladle(0, [0, 6.2, 2.5]);
  D.board = new QueueBoard(L, hall); L.near([0, 0, 6], 5, () => G.say('Mind the step. All of them.')); L.near([0, 6, 3], 3, () => G.say('Purpose of visit? One ladle. Very good. Next!')); L.cam(S.box(20, 20, 20), [0, 0, 0], { dist: 11, upRate: 4 });
}
// A very large clerk behind a very large desk, with a very small lamp.
function headClerk(L, c) {
  const { S } = L, B = new Board(c, V(0, 6, -1), new THREE.Quaternion()), P = (g, x, y, z, col, mat = 'toy', rot) => B.put(g, x, y, z, col, mat, rot), ball = (r, x, y, z, col, mat = 'toy') => P(new THREE.SphereGeometry(r, 24, 18), x, y, z, col, mat);
  c.add(S.box(5, .3, 1.8, .1), { pos: [0, 7.9, -.4], color: WOOD, mat: 'wood' }); for (const s of [-1, 1]) c.add(S.box(1.3, 1.8, 1.6, .08), { pos: [s * 1.75, 6.9, -.4], color: '#7a4530', mat: 'wood' }); c.add(S.box(2.4, 1.6, .2), { pos: [0, 7, -.1], color: '#7a4530', mat: 'wood' }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P(block(.4, .08, .08), s * 1.75, .4 + i * .55, 1.45, BRASS, 'brass');
  P(new THREE.CylinderGeometry(1.1, 1.45, 2.6, 28), 0, 1.6, -1, '#3a3352', 'cloth'); ball(1.18, 0, 2.8, -1, '#3a3352', 'cloth'); ball(1.02, 0, 4.1, -.95, '#f0c9a0'); ball(.2, 0, 4, .1, '#e8a88a'); for (const s of [-1, 1]) { ball(.3, s * .4, 4.3, -.1, '#fffaf0', 'glaze'); ball(.13, s * .38, 4.26, .16, '#22162e', 'glaze'); P(new THREE.TorusGeometry(.36, .05, 8, 24), s * .4, 4.3, .06, BRASS, 'brass'); P(new THREE.CapsuleGeometry(.12, .5, 6, 10), s * .28, 3.72, .08, '#e6e0ea', 'toy', [0, 0, s * 1.2]); P(new THREE.CapsuleGeometry(.3, 1.2, 6, 12), s * 1.25, 2.5, -.1, '#3a3352', 'cloth', [1.1, 0, s * .3]); ball(.3, s * 1.1, 2.25, .6, '#f0c9a0'); }
  P(new THREE.CylinderGeometry(1.4, 1.4, .14, 32), 0, 4.85, -.95, '#22162e', 'cloth'); ball(.98, 0, 4.9, -.95, '#22162e', 'cloth'); P(new THREE.CylinderGeometry(1, 1, .22, 32), 0, 5.06, -.95, '#c01f38', 'cloth'); P(block(.36, .9, .1), 0, 2.9, .2, '#c01f38', 'cloth', [-.2, 0, 0]);
  for (let i = 0; i < 7; i++) P(block(.9, .09, .66), 1.8 + (i % 2) * .06, 2.1 + i * .1, .6, i % 3 ? '#f4ead6' : '#d9c8f0', 'toy', [0, i * .13, 0]); P(new THREE.CylinderGeometry(.3, .36, .1, 20), -1.9, 2.1, .5, BRASS, 'brass'); P(rod(.05, 1), -1.9, 2.6, .5, BRASS, 'brass'); P(new THREE.CylinderGeometry(.22, .5, .4, 20), -1.9, 3.15, .5, '#1c9257', 'glaze'); ball(.18, -1.9, 2.98, .5, '#fff0c8', 'glow');
}

// ---- flights that lead elsewhere, for the people who live here -------------------------------------
function strays(D) {
  const { L, hall } = D, way = (p, f, u) => new Way(L, hall, { p, f, u, pull: false }), T = D.trails, add = (w, n = 3, side = 1.2) => T.push({ trail: w.trail, n, side });
  add(way([-38, -34, -30], [1, 0, 0], [0, 1, 0]).flat(8).stairs(24).flat(6).turn('R', 6).stairs(24).flat(5).over(3).flat(5).curl(4).flat(8).stairs(18, -1).flat(6), 7);
  add(way([-39, -38, 22], [0, 1, 0], [1, 0, 0]).flat(8).stairs(24).flat(5).turn('R', 6).stairs(24, -1).flat(8), 4); add(way([-36, 39, 36], [1, 0, 0], [0, -1, 0]).flat(8).stairs(30).flat(5).turn('L', 6).stairs(28, -1).flat(7), 5);
  add(way([36, 40, 39], [0, -1, 0], [0, 0, -1]).flat(6).stairs(30).flat(5).turn('L', 6).stairs(16, -1).flat(4), 4); add(way([-38, 0, -40], [1, 0, 0], [0, 0, 1]).flat(6).stairs(26).flat(5).turn('L', 6).stairs(24, -1).flat(6).curl(4).flat(5).stairs(10, -1).flat(4), 5); add(way([39, 39, -39], [0, 0, 1], [-1, 0, 0]).flat(6).stairs(18).flat(6).stairs(22, -1).flat(8), 4);
  D.clerks = new Clerks(L, hall, T);
}

// ---- the six great walls ----------------------------------------------------------------------------
function shell(D) {
  const { L, hall } = D, { S } = L, H = HALF; for (const a of ['x', 'y', 'z']) for (const s of [-1, 1]) { const size = { x: [1, 92, 92], y: [92, 1, 92], z: [92, 92, 1] }[a], p = V(0, 0, 0); p[a] = s * (H - .4); // just in front of the relief, so that the camera never goes inside it
    if (a === 'z' && s < 0) { for (const [x, y, w, h] of [[-25.5, 0, 41, 92], [25.5, 0, 41, 92], [0, 18.75, 12, 54.5], [0, -32, 12, 30]]) hall.add(S.box(w, h, 1), { pos: [x, y, p.z], visible: false, surface: { tag: 'unsafe' } }); } else hall.add(S.box(...size), { pos: p, visible: false, surface: { tag: 'unsafe' } }); }
  greatWall(L, hall, H, [0, 0, 1], [0, 1, 0], '-y'); greatWall(L, hall, H, [1, 0, 0], [0, -1, 0], '+y'); greatWall(L, hall, H, [0, 1, 0], [-1, 0, 0], '+x'); greatWall(L, hall, H, [0, 0, 1], [1, 0, 0], '-x'); greatWall(L, hall, H, [1, 0, 0], [0, 0, -1], '+z');
  greatWall(L, hall, H, [0, 1, 0], [0, 0, 1], '-z', (i, j) => i === 2 && j === 1); const B = new Board(hall, V(0, -17.6, -H), facing([0, 1, 0], [0, 0, 1]), true); for (const x of [-1, 1]) B.put(block(3.9, 17.6, 1), x * 6.9, 0, -.4, STONE); B.put(block(10, 9.2, 1), 0, -4.2, -.6, STONE);
}
