// The Spin Cycle: the east wing of the school is going round in a colossal dishwasher.
// Two rules of gravity take turns: "down is down" (the corridor rolls, you do not) and "down is out" (the drum takes you with it).
import { C, HALF, carriage, partition, loose, lamp, onSide, drum, onDrum, disc, plate, track, steam, bubble, tiled, foam, furnish, outside, bearing, pierce, teaspoon, cutleryStep, tub } from './kit/spin.js';
import { scene, steadyCamera } from './kit/comfort.js';
import { hideFar } from './kit/office.js';
import { labels } from './kit/labels.js';
import { Switch } from '../game/things.js';

const LOOK = { sky: ['#0e4a63', '#2f93ab', '#c9f5ea'], nebula: ['#7fd4f5', '#c9f5ea'], stars: 0, fog: ['#4fb0c4', 70, 330], hemi: ['#c8f4ff', '#3a6f86', 1.5], sun: ['#fff3dc', 2.5], rim: '#8ff0ff' };
const X = -60, SUDS = -26, DISH = [0, -22, 70], POND = [-27, -18, 98], ALONG_X = [0, Math.PI / 2, 0], FACE_X = [0, 0, Math.PI / 2], AXIS_Z = [Math.PI / 2, 0, 0];

export default {
  song: 'spin', look: LOOK,
  build(L) { L.words = labels(L); tub(L, L.words); corridor(L); outwardDrum(L); bellRoom(L); plateRack(L); topRack(L); pinRun(L); carousel(L); underworld(L); basket(L); rinse(L); arena(L); suds(L); hideFar(L.G, 60); steadyCamera(L); },
};

// World down for a stretch of the tub. Fall out of the bottom of it and you are fished out.
const down = (L, body, pos, size, priority = 0) => body.gravity({ kind: 'dir', shape: L.S.box(...size), pos, priority });
const slab = (L, body, pos, size, color, mat = 'glaze', round = .3) => body.add(L.S.box(...size, round), { pos: [pos[0], pos[1] - size[1] / 2, pos[2]], color, mat });
// Places an actor exactly where it is told on a moving body, instead of dropping it to the ground.
const pin = (L, make) => { const h = {}; L.actor(() => h.actor = L.G.add(make())); return h; };
const stuck = (L, body, spots, lift = .6) => L.actor(() => { for (const q of spots) L.G.coins.put(body.toWorld(q.pos).addScaledVector(body.dirToWorld(q.up), lift), body.dirToWorld(q.up), body.dynamic ? body : null); });

// A checkpoint beside the path that counts even if you run straight past it.
function flag(L, at, r = 5) { L.check(at); L.near(at, r, G => G.actors.find(o => o.constructor.name === 'Checkpoint' && !o.done && o.pos.distanceTo(new L.THREE.Vector3(...at)) < 2)?.touch(G.p)); }

// ---- 1. the corridor: it turns, down does not -----------------------------------
function corridor(L) {
  const { S } = L, still = L.body({ name: 'wing' }); down(L, still, [X, 5, 56], [46, 40, 192]);
  tiled(L, still, [X, 0, -8.2], [20, 2, 16]); L.start([X, 1, -11], [0, 0, 1]);
  const side = (s, z, w = 3, d = 4) => ({ side: s, s: .8, z, w, d });
  const a = carriage(L, [X, HALF, 15], { len: 29.7, speed: .19, phase: 0, ribs: [-8, 0, 8], windows: [side(1, 4), side(3, -4)] });
  const b = carriage(L, [X, HALF, 50.5], { len: 29.7, speed: -.24, phase: .5, ribs: [-11, 11], windows: [side(1, 0, 3, 5), side(3, 0, 3, 5)] });
  const c = carriage(L, [X, HALF, 88], { len: 33.7, speed: .27, phase: 0, ribs: [-13, 0, 13], windows: [side(1, 10), side(3, -10)], holes: [{ side: 0, s: 0, z: -8, w: 4.4, d: 3.6 }, { side: 1, s: 0, z: -3.6, w: 4.4, d: 3.6 }, { side: 2, s: 0, z: 4, w: 4.4, d: 3.6 }, { side: 3, s: 0, z: 8, w: 4.4, d: 3.6 }] });
  for (const z of [32.75, 68.25]) slab(L, still, [X, -.35, z], [9, 1, 5.4], C.steel, 'metal'); flag(L, [X + 3.6, 0, 32.75], 4); flag(L, [X + 3.6, 0, 68.25], 4);
  partition(b, -6.4, [0, 2]); partition(b, 7.4, [1, 3]);
  const W = L.words, D = (side, z, text, small) => ['door', side, z, { text, small }], P = (side, z, i) => ['face', side, z, { i }];
  furnish(L, a, W, [D(1, -10.5, 'HEADMASTER', 'currently rinsing'), P(1, -6, 0), P(1, 10.5, 1), ['post', 3, 4.2], D(3, -11, 'LOST PROPERTY', 'mostly spoons'), P(3, 11, 2)]);
  furnish(L, b, W, [['lockers', 1, -10.6, { count: 3 }], D(3, -10.6, 'ROOM 7', 'Room 9 when inverted'), P(1, -3.4, 3), P(3, 4.4, 1), P(1, 4.4, 2), D(3, 11.4, 'STAFF ONLY', 'and suds'), ['sign', 1, 12.4, { text: 'NO RUNNING\nON THE CEILING', w: 3, h: 1.5 }]]);
  furnish(L, c, W, [D(1, -12, 'DETENTION', 'spin only'), P(1, -7.6, 1), ['lockers', 1, 3.4, { count: 3 }], D(1, 14, 'LIBRARY', 'please drip quietly'), P(3, -14, 3), P(3, -5.6, 0), ['post', 3, 1], P(3, 14, 2)]);
  outside(L, a, W, 'EAST WING'); outside(L, b, W, 'WEST WING?'); outside(L, c, W);
  for (const z of [-.6, 30.6, 34.9, 66.1, 70.4]) bearing(still, [X, HALF, z], 8.1); bearing(still, [X, HALF, 105.6], 8.1);
  for (const [car, z, x, name, k] of [[a, -4, 2.4, 'chair', 1], [a, 5, -2.4, 'desk', 1.25], [b, -9, 1, 'globe', .82], [c, -11, -2, 'chair', 1], [c, 11, 1, 'cabinet', .8]]) { const o = loose(L, car, { z, x, r: .85 }); o.add(S.box(1.7, 1.7, 1.7, .2), { visible: false }); L.set(name, o, { pos: [0, -.85, 0], scale: k, solid: false }); }
  lamp(L, a, 2, 4, { grand: true }); lamp(L, a, 2, -11); lamp(L, b, 2, 0, { grand: true }); lamp(L, b, 2, -12); lamp(L, c, 2, -13.5, { grand: true }); lamp(L, c, 1, 1); lamp(L, c, 3, 5); lamp(L, c, 2, 14, { grand: true });
  W.add(still, { text: 'EAST WING', small: 'wash in progress. please wipe your feet', pos: [X, 16.3, -1.3], rot: [0, Math.PI, 0], w: 10, h: 3.6 }); still.deco(S.box(10.6, 4.2, .3, .12), { pos: [X, 16.3, -1.1], color: C.gold, mat: 'brass' }); L.set('signpost', still, { pos: [X + 6.5, 0, -6], text: ['Lessons', 'Rinse', 'Lunch'], turn: Math.PI }); for (const x of [-9.4, 9.4]) L.set('railing', still, { pos: [X + x, 0, -8], turn: Math.PI / 2, length: 14 }); L.set('bench', still, { pos: [X - 6.5, 0, -11], turn: Math.PI / 2 }); L.set('trophy', still, { pos: [X - 7, 0, -4], turn: 2.4, scale: 1.4 }); L.prop('books', [X + 5, 1, -11]);
  for (const car of [a, b, c]) for (let s = 0; s < 4; s++) stuck(L, car, Array.from({ length: 5 }, (_, i) => onSide(HALF, s, s % 2 ? -2 : 2.6, -car.len / 2 + 3.4 + i * car.len / 5.4)));
  L.enemy('bunny', [X, 1, 24]); L.enemy('bunny', [X - 1, 1, 52]); L.enemy('bunny', [X, 1, 84]); L.enemy('egghead', [X, 1, 100]);
  tiled(L, still, [X, 0, 117], [24, 2, 23.4], { colors: [C.cream, '#7cc9bf'] }); L.set('clock', still, { pos: [X - 8, 0, 124], turn: 2.6, scale: 1.3 }); L.set('statue', still, { pos: [X - 7, 0, 110], turn: .8, who: 'goose' }); L.set('hedge', still, { pos: [X + 1, 0, 127.4], length: 14, flowers: true }); L.set('bench', still, { pos: [X - 2, 0, 125.6], turn: Math.PI }); for (const [px, pz] of [[7, 109], [9, 110], [-10, 117], [8, 125]]) L.prop(L.pick(['crate', 'crockery', 'books']), [X + px, 1, pz]); for (const d of [-11.6]) L.set('railing', still, { pos: [X + d, 0, 117], turn: Math.PI / 2, length: 20 }); flag(L, [X + 2.5, 1, 111]);
  L.cam(S.box(16, 16, 108), [X, HALF, 52], { dist: 7.5, pitch: .3, upRate: 3 }); L.cam(S.box(16, 16, 12), [X, HALF, 51], { dist: 5.6, pitch: .4, upRate: 3 }); // closer in the room between the two partitions
  // Out of the far end, a look back at what that was.
  L.near([X, 1, 113.5], 3.4, G => { G.say('That was the east wing. Since Tuesday it has also been the west wing.'); scene(G, 3.8, { time: 3.9, blend: .01, fov: 58, pos: t => new L.THREE.Vector3(X + 46 - t * 1.6, 21 + t * .5, 96 - t * 3), look: new L.THREE.Vector3(X + 4, 4, 50), up: new L.THREE.Vector3(0, 1, 0) }); });
  L.say([X, 0, -11], 5, 'The east wing is in the wash. Please hold on to the corridor.');
  L.say([X, 0, 6], 5, 'The corridor turns. Down stays where it was. Do keep up.');
  L.say([X, 0, 38], 5, 'If the door is on the wall, wait. It will come round.');
}

// ---- 2. a drum that takes you with it, and a door in its ceiling -------------------
function outwardDrum(L) {
  const { S } = L, still = L.body({ name: 'landing' }); down(L, still, [0, 12, 117], [116, 44, 34]);
  const d = drum(L, [-28.5, 9, 117], { r: 9, len: 38, speed: .3, rot: ALONG_X, pull: true, mat: 'glaze', skin: (i, j) => (i % 8 === 0 ? '#5fb9d8' : (i + j) & 1 ? '#d7ecf5' : '#c4e0ee') }); pierce(d, 9, 24); for (const x of [-48.4, -10.4]) bearing(still, [x, 9, 117], 10.1, { rot: FACE_X });
  L.words.add(still, { text: 'WAY OUT  \u2191', small: 'yes, up there', pos: [-9.46, 7.6, 117], rot: [0, -Math.PI / 2, 0], w: 6.4, h: 2.4 });
  for (let i = 0; i < 6; i++) { const q = onDrum(d, i % 2 ? 7 : -7, i * Math.PI / 3, .3); d.add(S.box(1, .8, 14, .2), { pos: q.pos, rot: q.rot, color: C.mint, mat: 'glaze' }); }
  for (let k = 0; k < 3; k++) stuck(L, d, Array.from({ length: 9 }, (_, i) => onDrum(d, -15 + i * 3.6, Math.PI + i * .36 + k * 2.1)));
  still.add(disc(9.9, .8, [{ x: 6.5, z: 0, w: 4.6, d: 4.8 }]), { pos: [-9, 9, 117], rot: FACE_X, color: C.steel, mat: 'metal' });
  tiled(L, still, [-5.2, 0, 117], [6.8, 2, 26]); L.enemy('pea', [-30, 1, 117]); L.enemy('pea', [-24, 1, 118]); L.enemy('pea', [-26, 1, 116]);
  L.cam(S.box(40, 18, 18), [-28.5, 9, 117], { dist: 7.5, pitch: .36, upRate: 4 });
  L.say([-46, 0, 117], 4, 'Here, down is out. The exit is on the ceiling. Do walk up.');
}

// ---- 3. the bell room: ring to choose which rule applies ----------------------------
function bellRoom(L) {
  const { S } = L, still = L.body({ name: 'bellroom' }), d = drum(L, [12, 13, 117], { r: 13, len: 28, speed: -.27, rot: ALONG_X, pull: true, mat: 'glaze', skin: (i, j) => ((i >> 2) + (j >> 1) & 1 ? C.mint : '#f4efe0') }); pierce(d, 7, 24, .3, '#3f7f86'); for (const x of [-2.6]) bearing(still, [x, 13, 117], 14.1, { rot: FACE_X });
  const plain = still.gravity({ kind: 'dir', dir: [-1, 0, 0], shape: S.cyl(13.4, 28), pos: [12, 13, 117], rot: FACE_X, priority: 5 }); // the field is laid on its side, so its own -x is the world's down
  tiled(L, still, [18.5, 12, 117], [18, 1, 9], { colors: ['#ffd865', C.cream] }); down(L, still, [18.5, 14.8, 117], [18, 6.4, 9], 6);
  still.add(disc(13.9, .8, [{ x: 1.5, z: 0, w: 6.4, d: 6 }]), { pos: [26.6, 13, 117], rot: FACE_X, color: C.steel, mat: 'metal' });
  // the end wall: painted like a dial, with a lamp over the island to aim at from the ceiling
  for (const [r0, c] of [[12.2, C.gold], [9.6, C.mint], [7, '#ff9db4']]) still.deco(new L.THREE.TorusGeometry(r0, .22, 8, 72), { pos: [26.1, 13, 117], rot: ALONG_X, color: c, mat: 'glaze', shadow: false }); L.words.add(still, { text: 'RING FOR DOWN', small: 'one ring: out. two rings: down again', pos: [26.1, 20.2, 117], rot: [0, -Math.PI / 2, 0], w: 9, h: 3.4 });
  still.deco(new L.THREE.TorusGeometry(3, .16, 8, 48), { pos: [16, 12.03, 117], rot: AXIS_Z, color: '#ff6a4a', mat: 'glow', shadow: false }); still.deco(new L.THREE.TorusGeometry(1.4, .16, 8, 40), { pos: [16, 12.03, 117], rot: AXIS_Z, color: '#ff6a4a', mat: 'glow', shadow: false });
  let told = 0; const HINT = ['Down is out. Ride up to the ceiling, then ring again above the target.', 'Down is down. The island was hoping you would drop in.'];
  const ring = () => { plain.on = !plain.on; L.G.emit('flip'); L.G.cam.shake(.35); if (L.G.p.grounded) L.G.p.leave(); L.G.say(told < 2 ? HINT[told++] : plain.on ? 'Down is down.' : 'Down is out.'); };
  for (let i = 0; i < 4; i++) { const q = onDrum(d, 3.4, i * Math.PI / 2); pin(L, () => new Switch(L.G, { pos: d.toWorld(q.pos), up: d.dirToWorld(q.up), body: d, onHit: ring })); stuck(L, d, Array.from({ length: 6 }, (_, k) => onDrum(d, -9 + k * 3, i * Math.PI / 2 + .5))); }
  L.cam(S.box(28, 26, 26), [12, 13, 117], { dist: 9, pitch: .36, upRate: 3 }); L.say([2, 0, 117], 5, 'Ring the bell to change what "down" means. Matron does it hourly.');
  tiled(L, still, [43, 12, 117], [32, 2, 20], { colors: [C.cream, '#f4b6c6'] }); L.set('teapot', still, { pos: [54, 12, 122], scale: 1.7, turn: -2.2, face: true }); L.set('teacup', still, { pos: [48.5, 12, 124], scale: 1.1, turn: 2.6 }); L.set('jar', still, { pos: [57, 12, 113], scale: 1.3 }); L.set('signpost', still, { pos: [44, 12, 109.4], text: ['Plates', 'More plates'], turn: Math.PI }); for (const [px, pz] of [[32, 124], [33.5, 124.6], [40, 124]]) L.prop('crockery', [px, 13, pz]); L.set('railing', still, { pos: [43, 12, 126.6], length: 28 }); flag(L, [36, 12.5, 119.4]);
}

// ---- 4. the plate rack ------------------------------------------------------------
function plateRack(L) {
  const { S } = L, still = L.body({ name: 'rack' }); down(L, still, [50, 18, 60], [40, 42, 124]);
  for (let i = 0; i < 9; i++) { const b = L.body({ name: 'plate', pos: [50, 6, 104.6 - i * 2.4], update(b, t) { b.group.rotation.z = (i % 2 ? 1 : -1) * t * .3 + i; } }); b.unsafe = true; plate(b, 6, 1.7, { rot: AXIS_Z, ink: ['#2f6fb0', '#c8455c', '#2f9a86'][i % 3] }); }
  for (const x of [42.6, 57.4]) { for (let i = 0; i < 11; i++) still.deco(S.capsule(.16, 9), { pos: [x, 4.5, 106 - i * 2.4], rot: [0, 0, x < 50 ? .25 : -.25], color: C.mint, mat: 'glaze' }); still.deco(S.capsule(.3, 26), { pos: [x, 0, 94], rot: AXIS_Z, color: C.mint, mat: 'glaze' }); }
  L.buttons(L.line([50, 13, 104], [50, 13, 86], 8));
  slab(L, still, [50, 11.1, 78.5], [14, 1.3, 9], '#4faf72', 'cloth'); slab(L, still, [50, 12, 78.5], [14, 1.1, 9], '#ffd34f', 'crumb'); L.set('saltshaker', still, { pos: [44.6, 12, 81], scale: 1.3, face: true }); foam(L, still, [44.5, 12, 75.5], 1.2, 6); flag(L, [46, 12.5, 79], 6); L.enemy('egghead', [48, 13, 78]);
  tiled(L, still, [50, 12, 59], [10, 1.4, 26], { colors: [C.mint, '#d9f6ec'], edge: C.chrome, edgeMat: 'metal' });
  for (let i = 0; i < 3; i++) { const z = 67 - i * 7, b = L.body({ name: 'coin', pos: [50, 15.4, z], update(b, t) { const x = Math.sin(t * .9 + i * 2.1) * 15; b.group.position.x = 50 + x; b.group.rotation.z = -x / 3.4; } }); b.unsafe = true; plate(b, 3.4, 1.3, { fancy: L, rot: AXIS_Z, ink: ['#c8455c', '#2f6fb0', '#e08a2f'][i], surface: { hurt: 1 } }); for (const s of [-1, 1]) slab(L, still, [50 + s * 12.5, 12, z], [15, .5, 1.8], C.chrome, 'metal', .2); }
  L.buttons([63.5, 56.5, 49.5].flatMap(z => L.line([47, 13, z], [53, 13, z], 4)));
  flag(L, [53.4, 12.5, 48.4]); // plates you can walk right round: wide enough to steer on, and with a long reach so that a big jump comes back
  const wheel = (pos, r, w, range) => { const b = L.body({ name: 'wheel', pos, update(b, t) { b.group.rotation.x = -t * w; } }); plate(b, r, 4, { rot: FACE_X, fancy: L, ink: '#c8455c' }); b.gravity({ kind: 'surface', shape: S.cyl(r, 4, .5), rot: FACE_X, range, priority: 3 }); return b; };
  wheel([50, 9.6, 38], 5.4, .36, 3.6); wheel([50, 13.6, 24.4], 5.2, .36, 5);
  tiled(L, still, [50, 17, 9], [15, 2, 14], { colors: [C.cream, '#ffb98a'] }); tiled(L, still, [50, 15.2, 17.3], [12, .8, 3], { colors: ['#ffb98a', C.cream] }); down(L, still, [50, 17.1, 17.4], [12, 4, 3.8], 4); // a lip that takes over from the last wheel: keep running and it sets you down the right way up
  for (const s of [-1, 1]) { slab(L, still, [50 + s * 5.9, 17.9, 2.3], [3.2, 1.1, .6], C.gold, 'brass', .15); slab(L, still, [50 + s * 7.2, 17.9, 6.4], [.6, 1.1, 8.8], C.gold, 'brass', .15); } // kerbs, so that the way off is the way down the road
  L.set('jamjar', still, { pos: [44.5, 17, 13.6], scale: 1.3, face: true }); L.set('rollingpin', still, { pos: [56, 17, 5], scale: 1.4, turn: 1.4 }); L.set('banner', still, { pos: [44.2, 17, 4], text: 'GO' }); L.set('banner', still, { pos: [55.8, 17, 3.4], text: 'GO' }); flag(L, [47, 17.5, 13]); L.enemy('bunny', [53, 18, 8]);
  L.say([50, 12, 108], 5, 'The plate rack. The plates are spinning. This is considered a hobby.');
  L.say([50, 12, 45], 4, 'That plate has its own down. Run round it. Yes, round.');
}

// ---- ladle 2: along the wires at the top ----------------------------------------------
function topRack(L) {
  const { S } = L, still = L.body({ name: 'toprack' }); down(L, still, [50, 46, 50], [34, 22, 84]);
  L.whisk([55, 12.5, 80], [50, 40.5, 84]); tiled(L, still, [50, 40, 84], [7, 1, 6]); for (const x of [38, 62]) { still.deco(S.capsule(.5, 74), { pos: [x, 38.6, 56], rot: AXIS_Z, color: C.chrome, mat: 'metal' }); for (let i = 0; i < 8; i++) { still.deco(S.capsule(.22, 24), { pos: [50, 38.4, 88 - i * 9], rot: FACE_X, color: C.steel, mat: 'metal' }); L.set(i % 3 ? 'teacup' : 'jamjar', still, { pos: [x + (x < 50 ? -1 : 1), 43.2, 86 - i * 9], up: [0, -1, 0], scale: 2.6, solid: false }); } }
  for (const [x, z, l] of [[50, 74, 12], [46, 61, 9], [54, 49, 9]]) slab(L, still, [x, 40, z], [1.1, .6, l], C.chrome, 'metal', .28);
  for (const [x, y, z] of [[53, 41, 65.5], [50, 41.5, 55], [50, 41, 42], [47, 43, 38], [51, 45, 34.5]]) { still.add(S.cone(1.8, 1.25, 1.9, .2), { pos: [x, y - .95, z], visible: false }); L.set('teacup', still, { pos: [x, y, z], up: [0, -1, 0], scale: 1.32, solid: false, turn: x }); still.deco(S.capsule(.14, 5), { pos: [x, y - 4, z], color: C.chrome, mat: 'metal' }); }
  tiled(L, still, [50, 47, 28], [7, 1, 6]); L.ladle(2, [50, 47.5, 28]); L.whisk([52.5, 47.5, 26.5], [50, 17.5, 10]); L.buttons(L.line([50, 41, 79], [50, 41, 69], 6));
  L.say([50, 40, 84], 4, 'Top rack only. Fragile things live here. Tread like a teacup.');
}

// ---- 5. the Rolling Pin and the long way down ---------------------------------------------
function pinRun(L) {
  const { S } = L, still = L.body({ name: 'run' }); down(L, still, [22, -4, 8], [84, 60, 92]);
  L.grant('pin', [50, 17.5, 6]);
  const road = track(still, [[50, 17, 3], [50, 15.6, -8], [45, 13, -20], [33, 9.5, -28], [18, 5, -30], [5, 0, -24], [-2, -5, -10], [-2, -10.5, 6], [-1, -16, 22], [0, -20.6, 36], [0, -21.9, 46]], { w: 8 });
  for (const k of [.28, .5, .72]) for (const s of [-2.6, 0, 2.6]) L.prop('wall', road.at(k, s, .6), { size: [2.66, 5, .8], fwd: road.dir(k), color: ['#e58a72', '#6fc3b4', '#f0b850'][Math.round(k * 4) - 1] }); L.buttons(Array.from({ length: 30 }, (_, i) => road.at(.06 + i * .03, Math.sin(i * .7) * 2.4, .4)));
  L.say([50, 17, 7], 4, 'The Rolling Pin. Hold {tool} to ride. Walls are now a suggestion.');
}

// ---- 6. the spray-arm carousel ---------------------------------------------------------------
function carousel(L) {
  const { S } = L, [x, y, z] = DISH, still = L.body({ name: 'dish' }); still.gravity({ kind: 'dir', shape: S.cyl(34, 44), pos: [x, y + 20, z] });
  still.add(disc(26, 2, [{ x: 0, z: 0, r: 5 }, { x: 15, z: 11, r: 2.6 }]), { pos: [x, y - 1, z], color: C.mint, mat: 'glaze' }); flag(L, [2.6, y + .5, 48]); dishTrim(L, still);
  still.add(S.cyl(1.6, 38, .3), { pos: [x, y + 20.2, z], color: C.chrome, mat: 'metal' });
  // Everything turns the same way, so the journey reads as one lap: blue from the front door to the yellow stand, yellow to the
  // pink stand, pink to the landing. The arms go round in steps and wait at each stop, so there is always time to hop across,
  // and a slip only drops you on to the dish.
  const WAIT = 1.9, MOVE = 2.6, turned = t => { const n = Math.floor(t / (WAIT + MOVE)), k = Math.max(0, (t / (WAIT + MOVE) - n) * (WAIT + MOVE) - WAIT) / MOVE; return n + k * k * (3 - 2 * k); };
  const arm = (h, len, blades, phase, stride, color) => {
    const b = L.body({ name: 'arm', pos: [x, y + h, z], update(b, t) { b.group.rotation.y = phase - turned(t) * stride; } }), step = Math.PI * 2 / blades, deep = h < 2 ? h - .05 : .5; b.unsafe = true; /* the lowest reaches the floor, so that it sweeps people along instead of trapping them underneath */ b.add(S.cyl(2.8, .7, .3), { pos: [0, -.35, 0], color: C.chrome, mat: 'metal' });
    for (let k = 0; k < blades; k++) { const a = k * step, put = (r, q) => ({ pos: [Math.cos(a) * r, q, -Math.sin(a) * r], rot: [0, a, 0] }); b.add(S.box(len, deep, 4.4, .24), { ...put(len / 2, -deep / 2), color, mat: 'glaze', cam: h < 2 }); for (let i = 1; i < 5; i++) b.deco(S.cyl(.4, .3), { ...put(i * len / 4.6, -.1), color: C.dark, mat: 'metal' }); b.deco(S.box(1.2, .06, 3.8, .02), { ...put(len - 1.3, .01), color: C.foam, mat: 'glaze' }); }
    // The spot r metres out along whichever blade is nearest to a point in the world. For the bot.
    b.spot = (p, r) => { const l = b.toLocal(p), a = Math.round(Math.atan2(-l.z, l.x) / step) * step; return b.toWorld([Math.cos(a) * r, 0, -Math.sin(a) * r]); }; return b;
  };
  arm(1.4, 23.2, 3, 0, Math.PI / 3, C.soap); arm(3.8, 23.2, 4, 0, Math.PI / 4, '#ffd34f'); arm(6.2, 23.2, 3, -Math.PI / 2, Math.PI / 3, '#ff9db4');
  // Getting off is a step across; getting on to the next arm is a jump.
  // The stands: tiled trays on a stout leg, each in the colour of the arm that calls there.
  const stand = (deg, h, colors, edge) => {
    const a = deg * Math.PI / 180, b = L.body({ name: 'stand', pos: [x + Math.cos(a) * 26.5, y + h, z - Math.sin(a) * 26.5], rot: [0, a, 0] }); tiled(L, b, [0, 0, 0], [5.6, .8, 10], { colors, edge });
    b.add(S.cyl(.8, 20, .2), { pos: [0, -10.7, 0], color: edge, mat: 'glaze' }); L.set('railing', b, { pos: [2.5, 0, 0], turn: Math.PI / 2, length: 9 }); b.deco(new L.THREE.ConeGeometry(.9, 1.5, 4), { pos: [.6, 2.6, 0], rot: [0, 0, Math.PI / 2], color: edge, mat: 'glow', shadow: false });
    L.buttons([-3, 0, 3].map(k => b.toWorld([.4, .6, k]).toArray())); return b.toWorld([0, 0, 0]);
  };
  L.stands = [stand(0, 1.7, ['#fff3d6', '#ffe08a'], '#ffd34f'), stand(-90, 4.1, ['#fff3f6', '#ffc4d2'], '#ff9db4')];
  const quay = L.body({ name: 'quay', pos: [-24.5, y + 6.5, 84.2], rot: [0, -Math.PI * 5 / 6, 0] }); tiled(L, quay, [0, 0, 0], [9, 1, 9]); L.set('railing', quay, { pos: [4, 0, 0], turn: Math.PI / 2, length: 8.4 }); foam(L, quay, [3, 0, 3.4], 1, 6); flag(L, quay.toWorld([2, .3, -2.4]).toArray());
  L.enemy('grinder', [-13, y + 1, 84]); L.enemy('bunny', [-14, y + 1, 64]); L.enemy('bunny', [9, y + 1, 55]); L.cam(S.cyl(31, 12), [x, y + 6.5, z], { dist: 10.5, pitch: .5 }); L.buttons(Array.from({ length: 20 }, (_, i) => [x + Math.sin(i * .314) * 20, y + 1, z + Math.cos(i * .314) * 20]));
  L.say([0, y, 50], 6, 'Spray arms. Blue to the yellow stand, yellow to the pink stand, pink to lunch.');
}

// Rings, a grating round the drain, a rim to stop you sliding off, and things that fell out of the basket.
function dishTrim(L, still) {
  const { S } = L, [x, y, z] = DISH, B = '#5cc4ac'; for (const [r, c] of [[24.4, C.foam], [19.6, B], [13.2, B], [5.5, C.gold]]) still.deco(new L.THREE.TorusGeometry(r, r < 6 ? .28 : .1, 8, r < 6 ? 40 : 96), { pos: [x, y, z], rot: AXIS_Z, color: c, mat: r < 6 ? 'brass' : 'glaze', shadow: false });
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; if (Math.cos(a) < -.95) continue; still.add(S.box(4.2, 1, .7, .3), { pos: [x + Math.sin(a) * 25.7, y + .4, z + Math.cos(a) * 25.7], rot: [0, a, 0], color: i % 2 ? C.foam : C.mint, mat: 'glaze' }); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; still.deco(S.box(.34, .06, 1.6, .02), { pos: [x + Math.sin(a) * 7, y + .01, z + Math.cos(a) * 7], rot: [0, a, 0], color: '#2f7a72', mat: 'toy', shadow: false }); }
  L.words.add(still, { text: 'DRAIN', small: 'cutlery enters at own risk', pos: [x, y + .03, z - 9.8], rot: [-Math.PI / 2, 0, Math.PI], w: 5.4, h: 2.4, bg: '#ffd865', ink: '#1f4a5a' }); still.deco(new L.THREE.TorusGeometry(2.9, .3, 8, 32), { pos: [x + 15, y, z + 11], rot: AXIS_Z, color: '#ff9db4', mat: 'glaze', shadow: false });
  L.set('teacup', still, { pos: [x - 21, y, z - 9], scale: 1.6, turn: 1 }); L.set('sugarcube', still, { pos: [x + 21, y, z - 8], scale: 1.5, count: 4 }); L.set('carrot', still, { pos: [x + 20.5, y, z + 3], scale: 1.3, turn: 1.5 }); L.set('spoon', still, { pos: [x - 21.5, y, z + 6], scale: 1.6, turn: .3 }); L.set('eggcup', still, { pos: [x + 7, y, z + 22], scale: 1.4, face: true }); foam(L, still, [x - 18, y, z + 15], 2, 8); foam(L, still, [x + 12, y, z - 20], 1.6, 7); L.prop('trunk', [x - 9, y + 1, z + 21]);
}

// ---- 7. ladle 1: the filter underworld --------------------------------------------------------
function underworld(L) {
  const { S } = L, [x, y, z] = DISH, still = L.body({ name: 'filter' }), F = -50; still.gravity({ kind: 'dir', shape: S.cyl(25, 34), pos: [x, F + 12, z] });
  still.add(S.pipe(24, 26, 1.5), { pos: [x, F + 13, z], color: '#8a7a4a', mat: 'stone', shadow: false }); still.add(S.cyl(25, 2, .2), { pos: [x, F - 1, z], color: '#7d7350', mat: 'stone' }); colony(L, still, F);
  let left = 3; const cage = L.body({ name: 'cage', pos: [-14, F, 80] }); cage.add(S.pipe(2.2, 4, .2), { pos: [0, 2, 0], color: C.rust, mat: 'metal' }); L.ladle(1, [-14, F + .5, 80]);
  for (const p of [[14, F, 56], [-16, F, 60], [2, F, 90]]) L.switch(p, n => { if (n === 1 && !--left) { cage.setEnabled(false); L.G.emit('gate', cage.group.position); } });
  L.set('saucer', still, { pos: [15, F, 81], scale: 1.35 }); steam(L, [15, F, 81], { r: 2.6, h: 30, lift: 13 }); /* just high enough to clear the hole in the dish: any higher and it blows people off the spray arms */ L.cam(S.cyl(3.4, 32), [15, F + 17.5, 81], { dist: 6, pitch: 1.25, upRate: 4 }); L.enemy('forkupine', [8, F, 62]); L.enemy('grinder', [-8, F, 66]);
  L.buttons(Array.from({ length: 24 }, (_, i) => [x + Math.sin(i * .262) * (12 + i % 3 * 3), F + .5, z + Math.cos(i * .262) * (12 + i % 3 * 3)]));
  L.say([0, F, 70], 9, 'The filter. Lost teaspoons live here. They have formed a council.');
}

// The Council of Lost Teaspoons and its town: cups for houses, jars for lamps, grease for scenery.
function colony(L, still, F) {
  const { S } = L, [x, , z] = DISH, W = L.words, home = (name, a, r, k, o = {}) => L.set(name, still, { pos: [x + Math.sin(a) * r, F, z + Math.cos(a) * r], turn: a + Math.PI, scale: k, ...o }), glow = (a, r, h, c, p = 1.6) => L.G.view.lamps?.add?.({ pos: [x + Math.sin(a) * r, F + h, z + Math.cos(a) * r], color: c, radius: 16, power: p });
  for (const [a, r, rr, c] of [[.4, 14, 4, C.slime], [2.2, 17, 3.2, C.slime], [3.6, 12, 3.6, '#a08a3c'], [5.2, 16, 4.2, C.slime]]) still.deco(S.cyl(rr, .16, .07), { pos: [x + Math.sin(a) * r, F + .02, z + Math.cos(a) * r], color: c, mat: 'gravy', shadow: false });
  for (const [n, a, r, k, o] of [['teacup', .82, 21.4, 1.5, {}], ['teapot', 2.75, 20.5, 2.1, { face: true }], ['jamjar', 1.65, 21, 2.4, { face: true }], ['eggcup', 4.5, 21, 2.3, { face: true }], ['stockpot', 5.7, 19.5, 1.7, {}], ['teacup', .1, 21, 2.2, {}], ['toaster', 3.85, 20.5, 1.7, { face: true }], ['cheese', 5.05, 20.5, 1.7, {}], ['pea', 2.2, 12.5, 1.6, { face: true }]]) home(n, a, r, k, o);
  const O = [x + 13.5, F, z - 1]; L.set('longtable', still, { pos: O, scale: 1.05, length: 7, turn: Math.PI / 2 }); W.add(still, { text: 'COUNCIL OF THE\nLOST TEASPOONS', small: 'population: every single one of yours', pos: [x + 21.6, F + 7.4, z - 1], rot: [0, -Math.PI / 2, 0], w: 11, h: 5, bg: '#fff3d6', ink: '#5a3a1f' }); W.add(still, { text: 'TOWN BATH', small: 'steam lift to surface', pos: [x + 13.4, F + 5.4, z + 17], rot: [0, Math.PI + .68, 0], w: 5.6, h: 2.6, bg: '#ff9db4', ink: '#4a1f3a' });
  for (let i = 0; i < 6; i++) teaspoon(L, [O[0] + (i % 2 ? 2.3 : -2.3), F, O[2] + ((i >> 1) - 1) * 2.4], { hat: ['#c8536b', null, '#2f6fb0', '#e0953a', null, '#6d4a9e'][i], scale: 1 + i % 3 * .12 });
  for (const [a, r, k, sad, c] of [[2, 8, 1.1, 1], [3.1, 16, 1.4, 0, '#e8b04a'], [4.2, 9, .8, 0], [5.4, 10, 1, 1], [.3, 9, .7, 0]]) teaspoon(L, [x + Math.sin(a) * r, F, z + Math.cos(a) * r], { scale: k, sad, color: c });
  for (let i = 0; i < 9; i++) { const a = i * .7 + .3; still.deco(S.capsule(.34 + i % 3 * .14, 9 + i % 4 * 4), { pos: [x + Math.sin(a) * 23.2, F + 14, z + Math.cos(a) * 23.2], color: i % 2 ? C.rust : '#7f8a6a', mat: 'metal' }); still.deco(S.egg(1.5, .7, 1.2), { pos: [x + Math.sin(a + .3) * 23, F + .2, z + Math.cos(a + .3) * 23], color: i % 2 ? C.slime : '#c9b060', mat: 'jelly' }); }
  for (const [a, r, h, c] of [[1.57, 13, 5, '#ffc37a'], [0, 0, 6, '#9fe8ff'], [3.3, 15, 4, '#ffb060'], [4.8, 15, 4, '#c8f070'], [.6, 18, 4, '#ffb8d0']]) glow(a, r, h, c, 2.2);
  L.say([O[0] - 5, F, O[2]], 4, 'Item one: who dropped us. Item two: revenge. Item three: biscuits.'); L.say([x - 14, F, z + 10], 5, 'Three plugs hold the cage. The council voted. The cage abstained.');
}

// ---- 8. the cutlery basket, going down as you go up ----------------------------------------------
function basket(L) {
  const { S } = L, [x, y, z] = POND, drop = 7; let sunk = 0; // it never sinks so far that its floor goes under the suds
  const inside = p => Math.abs(p.x - x) < 7.4 && Math.abs(p.z - z) < 7.4 && p.y > SUDS - 1 && p.y < 14;
  const b = L.body({ name: 'basket', pos: POND, update(b, t, dt) { const p = L.G.p, on = p && inside(p.pos) && p.mode !== 'fly'; sunk = Math.max(0, Math.min(drop, sunk + (on ? .3 : -3) * dt)); b.group.position.y = y - sunk; } }); b.unsafe = true; b.add(S.box(13.2, .8, 13.2, .3), { pos: [0, .9, 0], color: '#ffd865', mat: 'jelly', surface: { bounce: 25, tag: 'unsafe' } }); // a washing-up sponge: fall in and it throws you back up
  down(L, L.body({ name: 'pond' }), [-27, -4, 95], [17, 44, 27]); lattice(L, b);
  const steps = [[3.5, 4.2, -4.8], [5, 6.4, .4], [4.6, 8.6, 5], [0, 10.8, 5.4], [-4.7, 13, 4.8], [-5.2, 15.2, 0], [-4.6, 17.4, -4.8], [0, 19.6, -5.2], [4.7, 21.8, -4.6], [4.6, 24, .6]];
  const KIND = ['spoon', 'fork', 'spoon', 'sponge', 'fork', 'spoon', 'fork', 'spoon', 'sponge', 'spoon'], INK = { spoon: '#dfe9f1', fork: '#ffd070', sponge: '#ff9db4' }; steps.forEach((p, i) => cutleryStep(b, KIND[i], p, Math.atan2(p[0], p[2]), INK[KIND[i]])); b.add(S.box(5, .5, 5, .2), { pos: [-1.5, 25.75, 1], color: '#ffd865', mat: 'glaze' });
  stuck(L, b, steps.map(([a, h, c]) => ({ pos: new L.THREE.Vector3(a, h, c), up: new L.THREE.Vector3(0, 1, 0) })));
  L.cam(S.box(15, 46, 15), [x, -6, z], { dist: 8.5, pitch: .62 });
  L.whisk([x - 1.5, y + 27, z + 1], [-20, 26, 82]); L.say([-24.5, -15.5, 84.2], 4, 'The cutlery basket. Climb the spoons. If you fall, there is a sponge.');
}

// The basket itself: an open cage of plastic bars, with very large cutlery left in it.
function lattice(L, b) {
  const { S } = L, bar = (p, size) => b.deco(S.box(...size, .12), { pos: p, color: C.mint, mat: 'glaze' }), wall = (pos, w, h, d) => b.add(S.box(w, h, d, .1), { pos, visible: false, cam: false }); b.add(S.box(14, .6, 14, .2), { pos: [0, .3, 0], color: C.deep, mat: 'glaze' });
  for (const s of [-1, 1]) wall([s * 7, 12.5, 0], .5, 25, 14); wall([0, 12.5, 7], 14, 25, .5); wall([0, 17.5, -7], 14, 15, .5);
  for (let i = 0; i <= 4; i++) { const u = -7 + i * 3.5; for (const s of [-1, 1]) { bar([s * 7, 12.5, u], [.22, 25, .22]); } bar([u, 12.5, 7], [.22, 25, .22]); bar([u, 17.5, -7], [.22, 15, .22]); if (i % 4 === 0) bar([u, 5, -7], [.45, 10, .45]); }
  for (let y = 1; y < 25; y += 4.6) { for (const s of [-1, 1]) bar([s * 7, y, 0], [.24, .24, 14]); bar([0, y, 7], [14, .24, .24]); if (y > 9 || y < 3) bar([0, y, -7], [14, .24, .24]); } for (const [p, w, d] of [[[7, 25, 0], .5, 14.6], [[-7, 25, 0], .5, 14.6], [[0, 25, 7], 14.6, .5], [[0, 25, -7], 14.6, .5]]) b.deco(S.box(w, .5, d, .2), { pos: p, color: '#ffd865', mat: 'glaze' });
  for (const [n, x, z, k, up, t] of [['fork', -8.6, 3.4, 7.4, [.1, 1, 0], 1.57], ['spoon', -8.8, -3, 7, [.12, 1, .04], 1.57], ['knife', -3.6, 8.7, 7.6, [0, 1, -.12], 0], ['spoon', 3.2, 9, 6.6, [.04, 1, -.13], 0]]) L.set(n, b, { pos: [x, .6, z], up, turn: t, scale: k, stand: true, solid: false });
}

// ---- 9. the rinse chamber: no down at all ------------------------------------------------------------
function rinse(L) {
  const { S } = L, O = new L.THREE.Vector3(-20, 40, 70), R = 20, still = L.body({ name: 'rinse' }), out = new L.THREE.Vector3(-7, 50, 52); still.gravity({ kind: 'zero', shape: S.sphere(R + 1.5), pos: O.toArray(), priority: 4 });
  slab(L, still, [-20, 25, 82], [7, 1.6, 6], '#f7a8c0', 'jelly', .7); down(L, still, [-20, 27, 82], [7, 4.6, 6], 5); flag(L, [-20, 25.5, 82]);
  tiled(L, still, [-7, 50, 52], [8, 1, 8]); drifters(L, O); down(L, still, [-7, 52.5, 52], [10, 8, 10], 5); flag(L, [-6, 50.5, 51]);
  still.deco(S.sphere(R), { pos: O.toArray(), color: '#bfeeff', mat: 'glass', shadow: false });
  bubble(L, [[-20, 32, 78], [-30, 36, 74], [-32, 44, 66], [-22, 50, 62], [-12, 52, 57]], { r: 2.2, speed: 4.5 }); bubble(L, [[-14, 36, 76], [-8, 42, 70], [-14, 46, 62], [-24, 42, 60], [-26, 36, 72]], { r: 1.7, loop: true, speed: 3 });
  const pull = new L.THREE.Vector3(); L.every(dt => { const p = L.G.p; if (p.mode !== 'walk' || p.g !== 0) return; pull.copy(O).sub(p.pos); const d = pull.length(); if (d > R - 1.5 && p.pos.distanceTo(out) > 11) p.vel.addScaledVector(pull.normalize(), 40 * (d - R + 1.5) * dt); });
  // A current through the two rings lifts whoever reaches them up and over the edge of the landing.
  const rings = new L.THREE.Vector3(-9.6, 48.6, 56.6), over = new L.THREE.Vector3(-7, 53.4, 52); L.every(dt => { const p = L.G.p; if (p.mode !== 'walk' || p.g !== 0 || p.pos.distanceTo(rings) > 6.5) return; const under = p.pos.y < 50.6; /* out from under the edge first, then up, then over */ pull.copy(under ? p.pos : over); if (under) { pull.y += p.pos.z > 57 ? 6 : 1; pull.z = 58.6; } pull.sub(p.pos).setLength(8); p.vel.lerp(pull, 1 - Math.exp(-14 * dt)); });
  const pts = []; for (let i = 0; i < 26; i++) { const a = i * .5; pts.push({ pos: new L.THREE.Vector3(-20 + Math.cos(a) * 9, 31 + i * .7, 72 + Math.sin(a) * 9), up: new L.THREE.Vector3(0, 1, 0) }); } stuck(L, still, pts, 0);
  for (const [r0, c] of [[4.4, '#ffd865'], [5.1, '#ff9db4']]) still.deco(new L.THREE.TorusGeometry(r0, .2, 10, 56), { pos: [-9.6, 48.6, 56.6], rot: [-.62, -.55, 0], color: c, mat: 'glow', shadow: false }); L.words.add(still, { text: 'DOWN, AGAIN', small: 'normal service resumes', pos: [-7, 51.3, 48.2], rot: [0, 0, 0], w: 4.4, h: 1.7, bg: '#ffd865', ink: '#1f4a5a' }); still.deco(S.box(4.7, 2, .16, .06), { pos: [-7, 51.3, 48.08], color: C.gold, mat: 'brass' }); L.G.view.lamps?.add?.({ pos: [-8, 53, 54], color: '#ffd38a', radius: 14, power: 1.2 });
  L.cam(S.box(9, 9, 8), [-20, 28, 82], { dir: [.45, 0, -.9], dist: 9, pitch: .1 });
  L.say([-20, 25, 82], 4, 'The rinse chamber has no down. {jump} to rise, {dash} to sink.');
}

// Things nobody rinsed properly, turning over slowly in the middle of the bubble.
function drifters(L, O) {
  for (const [n, x, y, z, k, w] of [['teacup', 9, -4, 2, 1.5, .5], ['fork', -11, 2, 4, 2.2, -.4], ['spoon', 2, 9, -8, 2.2, .35], ['eggcup', -6, -9, -4, 1.7, .6], ['cookie', 6, 5, 9, 2.2, -.5], ['sugarcube', -9, 8, 9, 2, .4], ['plate', 12, 6, -6, 1.2, .3]]) { const b = L.body({ name: 'drifter', pos: [O.x + x, O.y + y, O.z + z], update(b, t) { b.group.rotation.set(t * w, t * w * .7 + x, t * w * .4); b.group.position.y = O.y + y + Math.sin(t * .6 + x) * .8; } }); b.unsafe = true; L.set(n, b, { pos: [0, -.8 * k, 0], scale: k, face: true, solid: false }); b.add(L.S.sphere(.9 * k), { visible: false, cam: false }); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 6 + i % 4 * 3, r = .4 + i % 3 * .35, b = L.body({ name: 'fizz', pos: [O.x, O.y, O.z], update(b, t) { b.group.position.set(O.x + Math.sin(a + t * .12) * q, O.y - 14 + (i * 4 + t * 1.4) % 28, O.z + Math.cos(a + t * .12) * q); } }); b.deco(L.S.sphere(r), { color: ['#d6f6ff', '#ffd9f2', '#e6ffd9'][i % 3], mat: 'glass', shadow: false }); }
}

// ---- 10. drying vents and the Rinse Kraken -------------------------------------------------------------
function arena(L) {
  const { S } = L, still = L.body({ name: 'vents' }), Z = 50, A = [30, 72, Z]; down(L, still, [14, 58, 36], [62, 34, 40]);
  tiled(L, still, [11, 52, 40], [7, 1, 7], { colors: [C.chrome, '#ffd865'] }); tiled(L, still, [30, 56, 29.4], [18, 2, 14.6], { colors: [C.cream, '#ff9d8a'] }); L.set('signpost', still, { pos: [23.4, 56, 34], text: ['Kraken', 'Lunch'], turn: Math.PI }); for (const z0 of [36.4]) bearing(still, [30, 72, z0], 17.2);
  for (const [px, py, pz] of [[2, 42.6, 46], [18.5, 44.6, 34]]) { still.deco(S.pipe(3, 2.6, .5), { pos: [px, py, pz], color: C.gold, mat: 'brass' }); still.deco(S.cone(1.2, 3.2, 3), { pos: [px, py - 2.6, pz], color: C.steel, mat: 'metal' }); } L.words.add(still, { text: 'DRY', small: 'mostly', pos: [11, 52.3, 36.3], rot: [0, Math.PI, 0], w: 3, h: 1.4, bg: '#ff9d8a', ink: '#5a1f2a' }); flag(L, [27, 56.5, 30]);
  steam(L, [2, 44, 46], { r: 3, h: 17, lift: 12 }); steam(L, [18.5, 46, 34], { r: 3, h: 19, lift: 12 }); L.buttons(L.line([2, 58, 46], [2, 53, 46], 1));
  const d = drum(L, A, { r: 16, len: 26, speed: .12, around: 64, pull: true, mat: 'glaze', skin: (i, j) => (i % 16 < 2 ? '#ffd865' : i % 16 === 8 ? '#ff9d8a' : (i + j) & 1 ? '#4f9fc4' : '#5cb0d2') }); pierce(d, 6, 32, .36, '#1f4a66'); d.radius = 16; d.length = 26; still.add(disc(17, 1, []), { pos: [30, 72, Z + 13.6], rot: AXIS_Z, color: '#3f86aa', mat: 'glaze' });
  for (const [r0, w, c] of [[14.6, .5, C.gold], [11.4, .22, '#7fd4f5'], [8.2, .22, '#ff9d8a']]) still.deco(new L.THREE.TorusGeometry(r0, w, 10, 80), { pos: [30, 72, Z + 13], color: c, mat: c === C.gold ? 'brass' : 'glaze', shadow: false }); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; still.deco(S.cyl(.5, .5, .1), { pos: [30 + Math.sin(a) * 13, 72 + Math.cos(a) * 13, Z + 13], rot: AXIS_Z, color: C.gold, mat: 'brass', shadow: false }); }
  const boss = L.boss('kraken', [30, 57, Z + 3], { body: d, axis: 'z', radius: 16, length: 26, side: 1, prize: 0 });
  L.near([30, 56, Z - 4], 8, () => boss.actor.wake?.()); L.cam(S.box(18, 9, 9), [30, 60, 30.5], { dir: [0, 0, 1], dist: 8.5, pitch: .1, fov: 64 });
  L.actor(() => { const v = L.G.views, w = boss.actor.view, i = v.indexOf(w); if (i > 0) { v.splice(i, 1); v.unshift(w); } }); // the boss frames its own fight; our views win outside the drum
}
// ---- the sea of suds under everything -------------------------------------------------------------------------
function suds(L) {
  const { S } = L, sea = L.body({ name: 'suds' }); sea.deco(disc(230, 1, [{ x: DISH[0], z: DISH[2] - 80, r: 25 }]), { pos: [0, SUDS - .5, 80], color: '#a5dcee', mat: 'soup', shadow: false }); foamSea(L, sea);
  L.every(() => { const p = L.G.p; if (p.pos.y > SUDS || p.dead || p.mode === 'fly' || p.lost > 1.5 || Math.hypot(p.pos.x - DISH[0], p.pos.z - DISH[2]) < 25.5) return; L.G.emit('splash'); L.G.fx.burst(p.pos, { color: ['#ffffff', '#bfeeff'], n: 50, speed: 9 }); p.lost = 2; });
}
// Drifts of foam: thick round the things that stand in the water, thin further out.
function foamSea(L, sea) {
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.28 + L.rnd() * .1; foam(L, sea, [Math.sin(a) * (29 + L.rnd() * 3), SUDS, 70 + Math.cos(a) * (29 + L.rnd() * 3)], 2.4 + L.rnd() * 2, 7); }
  for (let i = 0; i < 46; i++) { const a = L.rnd() * 6.28, q = 45 + L.rnd() * 90; foam(L, sea, [Math.sin(a) * q, SUDS, 75 + Math.cos(a) * q], 4 + L.rnd() * 6, 9); } for (const [x, z] of [[-37, 95], [-37, 104], [-27, 109], [-17, 105]]) foam(L, sea, [x, SUDS, z], 3, 8);
}
