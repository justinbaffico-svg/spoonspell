// The Cutlery Drawer. A city of knives, forks and spoons at the bottom of a drawer that somebody keeps opening and shutting.
// Path: teaspoon terrace > knife slides > silver plaza (sliding tray, spoon catapult) > fork towers > magnet rack > corkscrew > cork
//       > cheese grater > hooks to the tallest fork. The ribbon race starts from the cork.
import { labels } from './kit/labels.js';
import { helix, panel } from './kit/cut.js';
import { float, outlook } from './kit/flight.js';
import { ribbon, race } from './kit/drawer-ribbon.js';
import { drawerCycle, slide, slides, magnets, chevrons, fairyLights, napkin } from './kit/drawer-parts.js';
import { Ladle } from '../game/things.js';
import { input } from '../engine/input.js';

const C = { silver: '#dfe8f4', steel: '#a9b8d4', shade: '#5a6a92', velvet: '#8e1730', velvetDark: '#4a1030', dusk: '#1c2658', gold: '#e8b04a', candle: '#ffcf5a', cream: '#fff3d6', wood: '#5b2f22', night: '#141c44', plum: '#5c1530' };
const METAL = [null, '#e8b04a', null, '#e79a7c', null, '#f3e2b4', '#8fd0cc']; // silver, gold, copper, champagne and one patinated set nobody admits to
const PLAZA = [0, -38, 200], CORK = [-14, 41, 169], GRATER = [-14, 41, 198];

export default {
  song: 'drawer',
  look: { sky: ['#070b26', '#16225a', '#3a3f86'], nebula: ['#3f5fd0', '#8e1730'], stars: .9, moon: { dir: [-.2, .33, .92], size: 13, kind: 'moon', color: '#f4f1ff' }, fog: ['#1a2350', 80, 360], hemi: ['#bccaff', '#7a3448', 1.7], sun: ['#dfe6ff', 3.1], rim: '#ffcf7a' },
  build(L) {
    const { S } = L, words = labels(L), city = L.body({ name: 'city' }), drawer = drawerCycle(L); slides(L);
    L.actor(() => L.G.after(.05, () => arrive(L)));
    // One ordinary "down" for the whole drawer. It stops short of the bottom, so anybody who falls is fetched back.
    city.gravity({ kind: 'dir', shape: S.box(300, 190, 420), pos: [0, 41, 130] });
    lining(L, city, drawer); wayOn(L, city); terrace(L, city, words); knives(L, city, words); plaza(L, city, words, drawer); towers(L, city, words); rack(L, city, words); corkscrew(L, city, words); ribbonRace(L, city, words); grater(L, city, words); tallest(L, city, words, drawer);
  },
};

// First visit: the drawer is shut and lit by candles. Then somebody opens it, and the moon comes in.
function arrive({ G, THREE }) {
  if (G.flag('seen')) return; G.flag('seen', true); const V = (...a) => new THREE.Vector3(...a); G.p.mode = 'hold';
  G.cam.cut({ pos: t => V(34 - t * 3, 30 + t * 3.4, -30 - t), look: t => V(-6, 6 + t * 1.5, 150), up: V(0, 1, 0), fov: 58, time: 7, blend: .8, done: () => { if (G.p.mode === 'hold') G.p.mode = 'walk'; } });
}

// Golden chevrons inlaid along the way on, wherever a landing leaves you wondering. Rose ones lead to the optional ribbon.
function wayOn(L, b) {
  const P = PLAZA[1], G = GRATER[1] + 40; chevrons(L, b, [[[0, 0, 9], [0, 1]], [[0, 0, 12], [0, 1]], [[0, 0, 56], [0, 1]], [[0, 0, 58.4], [0, 1]], [[4, P, 191], [1, .4]], [[8.4, P, 192.8], [1, .4]], [[13, P, 194.6], [1, .3]], [[56, P, 196], [1, -.2]], [[62, P, 194.4], [1, -.6]], [[55, 4, 149], [0, -1]], [[54.4, 4, 146.4], [-.2, -1]], [[-4, 4, 151], [-1, -.1]], [[-14, 41, 172.6], [0, 1]], [[-14, 41, 175.2], [0, 1]], [[-14, G, 199.6], [.1, 1]]]);
  chevrons(L, b, [[[-18.6, 41, 169], [-1, 0]], [[-21.4, 41, 169], [-1, 0]], [[-24.2, 41, 169], [-1, 0]]], '#ff7fa0'); chevrons(L, b, [[[0, P, 211], [0, 1]], [[0, P, 214], [0, 1]]], '#7fe0ff');
  fairyLights(L, b, [[[-126, 92, 10], [126, 88, 40], 26], [[126, 96, 70], [-126, 84, 110], 24], [[-126, 98, 150], [126, 90, 130], 22], [[-126, 86, 250], [126, 96, 225], 26], [[-126, 94, 296], [126, 90, 280], 20], [[-126, 40, 60], [-126, 44, 240], 12], [[126, 44, 40], [126, 40, 270], 12]]);
}

// ---- the drawer around the city --------------------------------------------
function lining(L, city, drawer) {
  const { S } = L, X = 128, Z0 = -46, Z1 = 306, LOW = -64, HIGH = 104, mid = (Z0 + Z1) / 2, len = Z1 - Z0;
  city.add(S.box(X * 2, 4, len, .5), { pos: [0, LOW - 2, mid], color: C.velvet, mat: 'cloth', surface: { tag: 'unsafe' } });
  for (let i = 0; i < 9; i++) { city.deco(S.box(9, .12, len - 4, .04), { pos: [-112 + i * 28, LOW + .02, mid], color: i % 2 ? '#b8354e' : '#6e1030', mat: 'cloth', shadow: false }); city.deco(S.box(1.2, .14, len - 4, .04), { pos: [-103 + i * 28, LOW + .03, mid], color: '#f0c0a8', mat: 'cloth', shadow: false }); } for (let j = 0; j < 12; j++) city.deco(S.box(X * 2 - 4, .16, 5, .04), { pos: [0, LOW + .05, Z0 + 18 + j * 28], color: '#a02a48', mat: 'cloth', shadow: false });
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) city.deco(S.box(.5, 88, 11, .1), { pos: [s * (X - 2.45), HIGH - 46, Z0 + 18 + i * 27], color: '#2c3c86', mat: 'toy', shadow: false }); for (const z of [Z0 + 2.45, Z1 - 2.45]) for (let i = 0; i < 9; i++) city.deco(S.box(11, 88, .5, .1), { pos: [-108 + i * 27, HIGH - 46, z], color: '#2c3c86', mat: 'toy', shadow: false });
  for (const s of [-1, 1]) { city.deco(S.box(4, HIGH - LOW, len, .5), { pos: [s * X, (LOW + HIGH) / 2, mid], color: C.velvetDark, mat: 'cloth', shadow: false }); city.deco(S.box(7, 5, len, 1), { pos: [s * X, HIGH + 1, mid], color: C.wood, mat: 'wood', shadow: false }); }
  for (const z of [Z0, Z1]) { city.deco(S.box(X * 2, HIGH - LOW, 4, .5), { pos: [0, (LOW + HIGH) / 2, z], color: C.velvetDark, mat: 'cloth', shadow: false }); city.deco(S.box(X * 2 + 6, 5, 7, 1), { pos: [0, HIGH + 1, z], color: C.wood, mat: 'wood', shadow: false }); }
  // Quilted walls: red velvet at the bottom, night-blue paint with gold stars above.
  for (const s of [-1, 1]) { city.deco(S.box(.6, 92, len, .1), { pos: [s * (X - 2.2), HIGH - 46, mid], color: C.dusk, mat: 'toy', shadow: false }); city.deco(S.box(1.6, 2.4, len, .6), { pos: [s * (X - 2.4), HIGH - 92, mid], color: C.gold, mat: 'brass', shadow: false }); }
  for (const z of [Z0 + 2.2, Z1 - 2.2]) { city.deco(S.box(X * 2, 92, .6, .1), { pos: [0, HIGH - 46, z], color: C.dusk, mat: 'toy', shadow: false }); city.deco(S.box(X * 2, 2.4, 1.6, .6), { pos: [0, HIGH - 92, z], color: C.gold, mat: 'brass', shadow: false }); }
  const star = new L.THREE.OctahedronGeometry(1.1, 0).scale(1, 1.5, .4); for (let i = 0; i < 150; i++) { const y = 18 + L.rnd() * 82, k = .5 + L.rnd() * 1.1, wall = i % 4, u = L.rnd() * 2 - 1; city.deco(star, { pos: wall < 2 ? [(wall ? 1 : -1) * (X - 3), y, mid + u * (len / 2 - 8)] : [u * (X - 8), y, wall === 2 ? Z1 - 3 : Z0 + 3], rot: [0, wall < 2 ? Math.PI / 2 : 0, 0], scale: k, color: i % 3 ? '#ffe2a0' : '#dfe8ff', mat: 'glow', shadow: false }); }
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) for (const s of [-1, 1]) city.deco(new L.THREE.SphereGeometry(1, 10, 7), { pos: [s * (X - 2), LOW + 12 + j * 18, Z0 + 20 + i * 34 + (j % 2) * 17], color: C.gold, mat: 'brass', shadow: false });
  // buttoned velvet
  const stud = new L.THREE.SphereGeometry(1.1, 10, 7);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) city.deco(stud, { pos: [-112 + i * 28 + (j % 2) * 14, LOW, -30 + j * 28], color: C.gold, mat: 'brass', shadow: false });
  // The worktop above slides over the whole sky.
  const lid = L.body({ pos: [0, HIGH + 16, mid], name: 'worktop', update: (b, t) => { b.group.position.z = mid - len * .9 * drawer.at(t); } }); lid.deco(S.box(X * 2 + 30, 8, len + 30, 2), { color: C.wood, mat: 'wood', shadow: false }); lid.deco(S.box(X * 2 + 32, 2, 4, 1), { pos: [0, -4, len / 2 + 14], color: C.gold, mat: 'brass', shadow: false });
  // Two whole districts stand on trays of their own and slide past when the drawer moves.
  for (const [x, z, way] of [[106, 60, 1], [106, 236, -1]]) { const d = L.body({ pos: [x, LOW, z], name: 'district', update: (b, t) => { b.group.position.z = z + way * (drawer.at(t) - .5) * 34; } }); d.add(S.box(30, 3, 78, .8), { pos: [0, 1.5, 0], color: C.wood, mat: 'wood' }); for (let i = 0; i < 12; i++) L.set(['fork', 'spoon', 'knife'][i % 3], d, { ...(METAL[(i + 2) % 7] ? { color: METAL[(i + 2) % 7] } : {}), pos: [-9 + (i % 3) * 9, 3, -33 + (i / 3 | 0) * 20 + (i % 3) * 4], scale: 15 + L.rnd() * 13, stand: true, turn: L.rnd() * 6.28, solid: false }); candle(L, d, [-12, 3, -16], 16, 2.6); candle(L, d, [-12, 3, 26], 22, 2.6); }
  // The skyline: a crowd of cutlery standing in the velvet, well away from the path.
  const spots = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const x = -104 + i * 26 + L.rnd() * 12 - 6, z = -26 + j * 24 + L.rnd() * 12 - 6; if (clear(x, z)) spots.push([x, z]); }
  spots.forEach(([x, z], i) => { const far = Math.min(1, Math.abs(x) / 90), h = 26 + L.rnd() * 46 + far * 26, kind = ['fork', 'knife', 'spoon', 'fork'][i % 4]; L.set(kind, city, { ...(METAL[i % 7] ? { color: METAL[i % 7] } : {}), pos: [x, LOW, z], scale: h / 3, stand: true, turn: L.rnd() * 6.28, solid: false }); if (i % 5 === 0) candle(L, city, [x + 9, LOW, z + 5], 10 + L.rnd() * 16, 2.4); });
  for (let i = 0; i < 22; i++) { const x = -116 + (i % 4) * 27 + L.rnd() * 10, z = 20 + (i / 4 | 0) * 42 + L.rnd() * 16; L.set(['spoon', 'fork', 'knife'][i % 3], city, { ...(METAL[i % 7] ? { color: METAL[i % 7] } : {}), pos: [x, LOW, z], scale: 6 + L.rnd() * 5, stand: true, turn: L.rnd() * 6.28, solid: false }); if (i % 4 === 1) candle(L, city, [x + 8, LOW, z + 9], 8 + L.rnd() * 10, 2.4); }
}
// Is this spot free of anything the hero uses?
function clear(x, z) { const zones = [[0, 90, 22, 130], [0, 200, 30, 34], [44, 180, 58, 52], [30, 145, 56, 26], [-14, 160, 22, 30], [-14, 205, 24, 30], [-64, 150, 62, 110], [20, 262, 48, 30], [106, 150, 20, 160]]; return zones.every(([a, b, w, d]) => Math.abs(x - a) > w || Math.abs(z - b) > d); }
function candle(L, body, pos, h, r) { const { S } = L, [x, y, z] = pos; body.add(S.cyl(r, h, .4), { pos: [x, y + h / 2, z], color: '#fff0d0', mat: 'glaze' }); body.deco(S.cyl(r * 1.6, .7, .3), { pos: [x, y + .35, z], color: C.gold, mat: 'brass' }); for (let i = 0; i < 5; i++) body.deco(S.capsule(r * .16, r * (1 + i % 3 * .6)), { pos: [x + Math.cos(i * 1.26) * r * .95, y + h - r * (.6 + i % 3 * .3), z + Math.sin(i * 1.26) * r * .95], color: '#fff6e0', mat: 'glaze' }); body.deco(S.egg(r * .34, r * .8), { pos: [x, y + h + r * .8, z], color: '#ffd36a', mat: 'glow' }); L.G.view.lamps?.add({ pos: [x, y + h + r, z], body, color: '#ffb35c', radius: 8 + r * 5, power: 1, flicker: .25, halo: r * 1.2 }); }
// A butter knife lying flat between two z values: a street with a handle at one end.
function blade(L, body, x, y, z0, z1, w = 8, o = {}) {
  const { S } = L, len = z1 - z0, h = o.handle ?? 6, s = o.flip ? -1 : 1, zc = (z0 + z1) / 2; body.add(S.box(w, 1.1, len - h, .4), { pos: [x, y - .55, zc + s * h / 2], color: C.silver, mat: 'metal' }); body.add(S.box(w * .84, 1.3, h + .6, .5), { pos: [x, y - .62, zc - s * (len - h) / 2], color: o.color || '#a32b45', mat: 'glaze' });
  for (const k of [-.28, .28]) body.deco(S.cyl(.5, 1.5, .1), { pos: [x, y - .6, zc - s * (len - h) / 2 + k * h], color: C.gold, mat: 'brass' }); body.deco(S.box(w * .1, .05, len - h - 2, .02), { pos: [x - w * .34, y + .01, zc + s * h / 2], color: C.steel, mat: 'metal' }); body.deco(S.box(w + .3, .5, .9, .2), { pos: [x, y - .5, zc - s * (len / 2 - h - .1)], color: C.gold, mat: 'brass' });
}
// A silver plate to stand on.
function disc(L, body, [x, y, z], r, color = C.silver) { const { S } = L; body.add(S.cyl(r, 1, .3), { pos: [x, y - .5, z], color, mat: 'metal' }); body.deco(S.torus(r, .4), { pos: [x, y - .3, z], color: C.gold, mat: 'brass' }); body.deco(S.torus(r * .7, .08), { pos: [x, y + .02, z], color: C.steel, mat: 'metal' }); }
function hint(L, at, r, tool, text) { const p = new L.THREE.Vector3(...at), names = { fork: 'the Fork', pin: 'the Rolling Pin' }; L.every(() => { if (L.G.p.pos.distanceTo(p) < r && has(L, tool)) L.G.prompt(L.G.p.tools.current === tool ? text : '{next} Take out ' + names[tool]); }); }
const has = (L, tool) => L.G.save.tools.includes(tool);

// ---- 1. teaspoon terrace: running and jumping ----------------------------------
function terrace(L, b, words) {
  const { S } = L; L.start([0, 0, -6]); blade(L, b, 0, 0, -14, 15, 9); L.say([0, 0, -6], 5, 'The cutlery drawer. Somebody has been putting things back wherever they like.');
  L.buttons([...L.line([-2, 1, 0], [-2, 1, 9], 4), ...L.line([2, 1, 0], [2, 1, 9], 4)]); L.prop('crate', [3.4, 1, -9]); L.prop('crockery', [-3.4, 1, -10]); for (const x of [-7, 7]) L.set('fork', b, { pos: [x, -20, 4], scale: 11, stand: true, solid: false, turn: x > 0 ? .3 : -.3 });
  // A soup spoon used as a half-pipe: down is wherever the bowl is.
  const R = 10, LIP = -5, cy = 5, cz = 25.6, sp = L.body({ pos: [0, cy, cz], name: 'spoon bowl' }); sp.add(S.bowl(R, .7, LIP), { color: C.silver, mat: 'metal' }); sp.gravity({ kind: 'fn', priority: 1, shape: { type: 'cup', R: R + 1, d: (x, y, z) => Math.max(Math.hypot(x, y, z) - R - .8, y - LIP - .9) }, fn: (q, out) => out.copy(q).normalize() });
  sp.add(S.box(2.2, 1, 26, .4), { pos: [-20.6, -4.4, 0], rot: [0, Math.PI / 2, 0], color: C.silver, mat: 'metal' }); float(L, [-.7, -.35, 0, .35, .7].map(a => [0, cy - Math.cos(a) * (R - 1.1), cz + Math.sin(a) * (R - 1.1)])); float(L, [-.8, -.45, .45, .8].map(a => [Math.sin(a) * (R - 1.1), cy - Math.cos(a) * (R - 1.1), cz]));
  L.near([0, -4, cz], 5, G => G.say('Mind your reflection. It has been in here longer than you have.'));
  blade(L, b, 0, 0, 36.5, 60, 9, { color: '#2f5fa8' }); for (const [x, y, z, k] of [[-2, 0, 44, 1.8], [1.4, 0, 47.4, 3], [1.6, 0, 51, 1.8]]) { b.add(S.box(3.6, k, 3.2, .25), { pos: [x, y + k / 2, z], color: '#fff8ec', mat: 'crumb' }); }
  L.buttons([[-2, 3, 44], [1.4, 4, 47.4], [1.4, 4, 47.4], [0, 1, 54], [0, 1, 56]]); L.enemy('egghead', [-2, 1, 52]); L.enemy('bunny', [2, 1, 55]); L.enemy('bunny', [-3, 1, 49]); L.check([-3, 1, 57.5]);
  words.add(b, { text: 'KNIVES', small: 'please queue on the blunt side', pos: [6.6, 2.7, 60.4], rot: [0, Math.PI + .35, 0], w: 5, h: 2.4, bg: C.night, ink: C.cream }); b.deco(S.cyl(.12, 6), { pos: [6.6, -1, 60.5], color: C.gold, mat: 'brass' });
  L.cam(S.box(40, 40, 24), [0, 0, cz], { dist: 10.5, pitch: .4 });
}

// ---- 2. down the knives --------------------------------------------------------
function knives(L, b, words) {
  const G = L.G, a = slide(L, b, [0, -2.2, 69], [0, -13, 103], 6), c = slide(L, b, [2, -16, 111], [9, -26, 144], 6), d = slide(L, b, [7, -28.5, 151], [1, -37, 180], 7);
  L.near([0, 0, 60], 5, g => g.say('Slide down the flat of the knife. Not the other part.')); L.near([0, -3, 71], 5, g => g.say('Wheee, as the young people say.'));
  L.buttons([...[6, 9, 12].map(z => a.at(z, -1.4, 1)), ...[16, 19, 22, 25].map(z => a.at(z, 1.4, 1)), ...[5, 8, 11, 14].map(z => c.at(z, 1.5, 1)), ...[19, 22, 25].map(z => c.at(z, -1.5, 1)), ...[5, 8, 11, 14, 17, 20].map(z => d.at(z, Math.sin(z * .4) * 2, 1))]); float(L, [[.6, -12, 106], [1.2, -12.6, 108], [8.6, -24.5, 147]]);
  // Lumps of cheese in the way.
  for (const [s, z, x] of [[a, 20, -1.8], [c, 12, -1.6], [c, 24, 1.7], [d, 15, -2]]) b.add(L.S.sphere(.95), { pos: s.at(z, x, .5), color: '#f2c14e', mat: 'crumb' });
  // Off to the left of the first slide, for anyone looking: the teaspoon everybody has been blaming each other for.
  const nook = [-9.4, -10.4, 93]; disc(L, b, nook, 4, C.velvet); b.deco(L.S.cyl(.5, 54), { pos: [nook[0], nook[1] - 28, nook[2]], color: C.gold, mat: 'brass' }); L.set('spoon', b, { pos: [nook[0] - 2, nook[1], nook[2] + 1], scale: 1.4, stand: true, solid: false, color: '#ffcf5a' }); candle(L, b, [nook[0] - 1.6, nook[1], nook[2] - 2.2], 1.2, .4); const hoard = L.prop('trunk', [nook[0] + .4, nook[1] + 1, nook[2] + .6], { buttons: 14 }); L.actor(() => { hoard.actor.secret = true; }); /* the goose will point it out */ L.near(nook, 3.4, g => g.say('The missing teaspoon. Three people were expelled over that.')); float(L, [[-4.4, -7, 91], [-6, -7.4, 92]]);
  L.cam(L.S.box(30, 60, 128), [4, -14, 128], { dist: 9.5, pitch: .3, fov: 64 });
}

// ---- 3. silver plaza: the tray that moves with the drawer, and the spoon catapult ---
function plaza(L, b, words, drawer) {
  const { S, G, THREE } = L, [X, Y, Z] = PLAZA; disc(L, b, PLAZA, 18); L.check([-4, Y + 1, 188]); L.near([0, Y, 188], 7, g => { g.say('Silver Plaza. The trays move whenever somebody wants a teaspoon.'); });
  L.set('candle', b, { pos: [-11, Y, 208], scale: 4 }); candle(L, b, [12, Y, 209], 5, 1.3); candle(L, b, [-13, Y, 196], 7, 1.5); L.enemy('forkupine', [5, Y + 1, 205]); L.enemy('forkupine', [-6, Y + 1, 200]); L.enemy('bunny', [7, Y + 1, 196]); L.prop('crockery', [-9, Y + 1, 190]); L.prop('trunk', [9, Y + 1, 211], { buttons: 10 });
  L.buttons(Array.from({ length: 12 }, (_, i) => [X + Math.cos(i * .524) * 9, Y + 1, Z + Math.sin(i * .524) * 9]));
  // The ferry: a cutlery tray that rides with the drawer. Open: it is here. Shut: it is over there.
  const NEAR = 25.6, FAR = 44, ferry = L.body({ pos: [NEAR, Y, 196], name: 'ferry', update: (q, t) => { q.group.position.x = FAR + (NEAR - FAR) * drawer.at(t); } });
  ferry.add(S.box(14, 1.2, 16, .4), { pos: [0, -.6, 0], color: C.wood, mat: 'wood' }); ferry.deco(S.box(13, .1, 15, .04), { pos: [0, .03, 0], color: C.velvet, mat: 'cloth' }); for (const z of [-7.8, 7.8]) ferry.add(S.box(14, 1.4, .5, .2), { pos: [0, .5, z], color: C.wood, mat: 'wood' }); L.set('spoon', ferry, { pos: [-1, .1, -5.4], scale: 3, turn: Math.PI / 2 }); L.set('fork', ferry, { pos: [-1, .1, 5.6], scale: 3, turn: Math.PI / 2 }); L.actor(() => { for (const x of [-3, 0, 3]) G.coins.put(ferry.toWorld([x, .8, 0]), new THREE.Vector3(0, 1, 0), ferry); });
  words.add(b, { text: 'TRAY STOP', small: 'every time they want a spoon', pos: [17, Y + 3, 188.6], rot: [0, -1.9, 0], w: 5.4, h: 2.4, bg: C.night, ink: C.cream }); b.deco(S.cyl(.12, 3), { pos: [17, Y + 1.3, 188.7], color: C.gold, mat: 'brass' });
  napkin(L, b, [47, Y - 6.5, 196], [42, 24]); L.near([41, Y - 6, 196], 7, g => g.say('A napkin. Somebody thought of you. Do not make a habit of it.'));
  let told = false; drawer.onMove = way => { if (told || G.p.pos.distanceTo(new THREE.Vector3(...PLAZA)) > 40) return; told = true; G.say(way < 0 ? 'Drawer closing. Hold on to a tray.' : 'Drawer opening. Try to look like a fork.'); };
  spoonFeeding(L, b, words);
}

// Ladle 1: sit in the spoon and ring for service.
function spoonFeeding(L, b, words) {
  const { S, G, THREE } = L, Y = PLAZA[1], at = [0, Y + 1.6, 228], V3 = THREE.Vector3; let kick = -1, bowl = null;
  b.add(S.box(5, 1, 9, .3), { pos: [0, Y - .5, 221], color: C.wood, mat: 'wood' }); // a plank from the plaza to the bowl
  b.add(S.capsule(1.4, 5), { pos: [0, Y - .6, 232], rot: [0, 0, Math.PI / 2], color: '#c98a5a', mat: 'crumb' }); L.set('spoon', b, { pos: [-9, -64, 236], scale: 8, stand: true, solid: false });
  const spoon = L.body({ pos: [0, Y + 1, 232], name: 'catapult', update: (q, t, dt) => { if (kick >= 0) kick += dt; const k = kick < 0 ? 0 : kick < .55 ? 0 : kick < .75 ? (kick - .55) / .2 : Math.max(0, 1 - (kick - 1.6) / 2); q.group.rotation.x = k * .75 - .16; if (kick > 3.7) kick = -1; } }); // rests bowl down, kicks bowl up
  spoon.add(S.bowl(3.8, .5, -2.6), { pos: [0, 2.6, -5.2], color: C.silver, mat: 'metal' }); spoon.add(S.box(1.6, .5, 14, .2), { pos: [0, .1, 5], color: C.silver, mat: 'metal' }); spoon.add(S.cyl(1.8, .6, .2), { pos: [0, .2, 11.5], color: C.gold, mat: 'brass' });
  // The weight hangs over the handle on a string, with the bell on it.
  const hang = [0, Y + 13, 243.5], load = L.body({ pos: hang, name: 'weight', update: q => { const f = kick < 0 ? 0 : Math.min(1, (kick / .55) ** 2), back = kick > 1.6 ? Math.min(1, (kick - 1.6) / 2) : 0; q.group.position.y = hang[1] - 9.4 * f * (1 - back); } }); load.deco(S.box(4, 3.4, 4, .4), { color: '#fff8ec', mat: 'crumb' }); load.deco(S.cyl(.1, 40), { pos: [0, 21, 0], color: C.cream, mat: 'cloth' }); words.add(load, { text: 'ONE LUMP', small: 'or two', pos: [0, 0, -2.03], rot: [0, Math.PI, 0], w: 3.4, h: 1.7 });
  const land = [38, -13, 262], ring = () => {
    if (kick >= 0) return; kick = 0; const inside = () => G.p.pos.distanceTo(spoon.toWorld([0, 0, -5.2])) < 4; G.after(.6, () => { G.emit('slam', new V3(...hang)); G.cam.shake(.4); if (!inside()) { G.say('An empty spoon. How very healthy.'); return; } const p = G.p, a = p.pos.clone(), e = new V3(...land); e.y += 1.5; G.say('Here comes the aeroplane.'); p.fly({ time: 2.7, up: new V3(0, 1, 0), at: (t, o) => o.copy(a).lerp(e, t).add(new V3(0, Math.sin(t * Math.PI) * 26, 0)) }); });
  };
  b.add(S.cyl(.7, .6, .2), { pos: [-5, Y + 5, 230.5], color: C.gold, mat: 'brass' }); b.deco(S.cyl(.3, 26), { pos: [-5, Y - 8, 230.5], color: C.gold, mat: 'brass' }); const bell = L.switch([-5, Y + 6, 230.5], ring);
  // The sides of the bowl get in the way of a good shot, so any zap from inside it finds the bell.
  L.every(() => { if (kick >= 0 || G.p.pos.distanceTo(spoon.toWorld([0, 0, -5.2])) > 2.6) return; G.prompt('{zap} Ring for service'); if (input.hit.zap) G.after(.25, () => bell.actor.hit({ dmg: 1, kind: 'zap' })); });
  L.near([0, Y, 218], 5, g => g.say('A spoon for one. Get in, then ring for service.'));
  words.add(b, { text: 'SPOON FEEDING', small: 'sit in bowl, ring bell', pos: [3.4, Y + 2.8, 218], rot: [0, Math.PI - .4, 0], w: 5.4, h: 2.4, bg: C.velvet, ink: C.cream }); b.deco(S.cyl(.12, 3), { pos: [3.4, Y + 1.2, 218.1], color: C.gold, mat: 'brass' });
  // Where it lands: the sugar bowl.
  const sugar = L.body({ pos: land, name: 'sugar bowl' }); sugar.add(S.cyl(8.6, 1.2, .4), { pos: [0, -.6, 0], color: '#f4f8ff', mat: 'glaze' }); sugar.add(S.pipe(8.4, 5, .7), { pos: [0, 1.6, 0], color: '#f4f8ff', mat: 'glaze' }); sugar.deco(S.torus(8.8, .45), { pos: [0, 4.2, 0], color: C.gold, mat: 'brass' }); sugar.deco(S.torus(9.1, .3), { pos: [0, 1.4, 0], color: '#2f5fa8', mat: 'glaze' }); for (let i = 0; i < 12; i++) sugar.add(S.box(1.5, 1.5, 1.5, .15), { pos: [Math.cos(i * .9) * (4 + i % 3 * 1.4), .75, Math.sin(i * .9) * (4 + i % 3 * 1.4)], rot: [0, i, 0], color: '#ffffff', mat: 'crumb' }); L.set('teacup', b, { pos: [38, -64, 262], scale: 17, solid: false });
  L.ladle(1, [38, -12, 262]); L.buttons(Array.from({ length: 10 }, (_, i) => [38 + Math.cos(i * .63) * 2.6, -12, 262 + Math.sin(i * .63) * 2.6])); L.whisk([43, -12, 259.5], [4, Y + 1, 212]);
}

// ---- 4. fork towers: swing from hook to hook --------------------------------------
// An upright fork with a floor between its shoulders and its tines above. Faces along `turn`.
// The tines stand at the back, so nothing is between you and the next ring. `turn` is the way it faces.
function tower(L, b, x, y, z, w = 11, turn = 0, tine = 15) {
  const { S } = L, c = Math.cos(turn), s = Math.sin(turn), at = (a, h, d = 0) => [x + a * c + d * s, y + h, z - a * s + d * c], put = (shape, pos, cam = true) => b.add(shape, { pos, rot: [0, turn, 0], color: C.silver, mat: 'metal', cam });
  put(S.box(w, 2.6, 6, .9), at(0, -1.3)); put(S.box(3, y + 62, 2, .6), at(0, -2 - (y + 62) / 2)); put(S.box(w * .6, 5, 3, 1), at(0, -4)); b.deco(S.box(w + .3, .4, 6.3, .2), { pos: at(0, -.4), rot: [0, turn, 0], color: C.gold, mat: 'brass' });
  for (const k of [-1, -.34, .34, 1]) { put(S.box(1.2, tine, 1.4, .5), at(k * (w / 2 - .8), tine / 2, -2), false); put(S.cone(.62, .12, 3), at(k * (w / 2 - .8), tine + 1.2, -2), false); } return at;
}
function towers(L, b, words) {
  const { S } = L, Y = PLAZA[1]; napkin(L, b, [78, Y - 4, 171], [28, 44]); disc(L, b, [59, Y, 196], 8); L.check([57, Y + 1, 192]); if (!has(L, 'fork')) L.grant('fork', [59, Y + 1, 199]); L.near([59, Y, 196], 7, g => g.say('Forks. Tall, pointy, and full of themselves. There are meatball rings to swing from.')); hint(L, [59, Y, 196], 8, 'fork', 'Look at a ring   {tool} Fork swing');
  tower(L, b, 72, -27, 187, 12, 2.4); tower(L, b, 84, -16, 168, 12, Math.PI); tower(L, b, 70, -5, 152, 12, -1.45);
  L.hook([67, -31, 191.5], { land: [72.4, -27, 186.4] }); L.hook([80, -19.5, 176.5], { land: [84, -16, 166.8] }); L.hook([77, -8.5, 157.5], { land: [70.6, -5, 152.6] }); L.hook([61.5, 2, 150.5], { land: [57, 4, 150] });
  L.enemy('bunny', [76, -26, 189.6]); L.enemy('toastghost', [87.6, -15, 168]); /* small, soft and away from where the ring sets you down */ L.buttons([[70, -26, 187], [72, -26, 188], [82, -15, 170], [84, -15, 170], [86, -15, 170], [70, -4, 154], [72, -4, 152]]); float(L, [[62, -35, 194.5], [65, -32.6, 193], [76, -23.4, 182], [78.4, -21, 179], [81, -12.4, 162.6], [79, -10, 160], [67, -2, 151.5], [64, 1, 151]]);
  L.cam(S.box(60, 60, 64), [82, -14, 170], { dist: 10.5, pitch: .16, fov: 62 });
  // From each perch the view swings round to the next ring, unless you are looking for yourself.
  for (const [from, ring] of [[[59, Y, 197], [67, -31, 191.5]], [[72.4, -27, 186.4], [80, -19.5, 176.5]], [[84, -16, 166.8], [77, -8.5, 157.5]], [[70.6, -5, 152.6], [61.5, 2, 150.5]]]) outlook(L, from, ring, 5, { fov: 62, pitch: .1, dist: 9.5 });
}

// ---- 5. the magnetic knife rack ----------------------------------------------------
function rack(L, b, words) {
  const { S } = L, Z = 143, Y = 4; b.add(S.box(12, 1.2, 14, .3), { pos: [55, Y - .6, 150], color: C.wood, mat: 'wood' }); L.check([58, Y + 1, 154]);
  b.add(S.box(64, 30, 2, .5), { pos: [31, 15, Z - 2], color: '#24305c', mat: 'metal' }); for (const y of [1, 29]) b.deco(S.box(65, 1.4, 2.6, .5), { pos: [31, y, Z - 2], color: C.gold, mat: 'brass' });
  L.pads = magnets(L, [[52, 9, null], [43, 11, 0], [34, 15, 1], [25, 17, 0], [16, 13, 1], [7, 11, null]].map(([x, y, beat]) => ({ pos: [x, y, Z], beat })), { face: [0, 0, 1], size: 8, tall: 8 });
  // knives that got stuck on the way past, and a shelf to catch people who let go
  for (const [x, y, k] of [[43, 22, 6], [34, 4.6, 5], [25, 26.6, 5], [16, 23, 6]]) L.set('knife', b, { pos: [x, y, Z - .9], up: [0, 0, 1], turn: Math.PI / 2 + (x % 3 - 1) * .2, scale: k, solid: false }); b.add(S.box(50, 1, 7, .3), { pos: [26, -3.5, Z + 3], color: C.wood, mat: 'wood' }); L.vent([48, -2, Z + 3.5], { height: 8.5, power: 17 }); L.vent([10, -2, Z + 3.5], { height: 9, power: 17 }); chevrons(L, b, [[[20, -3, Z + 4], [-1, 0]], [[15, -3, Z + 4], [-1, 0]], [[38, -3, Z + 4], [1, 0]], [[43, -3, Z + 4], [1, 0]]]);
  b.add(S.box(9, 1.2, 14, .3), { pos: [-2.6, Y - .6, 150], color: C.wood, mat: 'wood' }); L.check([-2, Y + 1, 154]);
  L.near([55, Y, 148], 5, g => g.say('A magnetic knife rack. Blue and red take turns. The wall will tell you when you are on the ceiling.')); L.actor(() => { const up = new L.THREE.Vector3(0, 0, 1); for (const [x, y] of [[50, 9], [43, 11], [41, 12], [34, 15], [32, 16], [25, 17], [23, 16], [16, 13], [14, 12], [7, 11]]) L.G.coins.put(new L.THREE.Vector3(x, y, Z + .7), up); });
  words.add(b, { text: 'KNIFE RACK', small: 'stand on wall', pos: [59.5, 13, Z - .9], w: 6, h: 3, bg: C.velvet, ink: C.cream }); L.cam(S.box(62, 34, 12), [30, 14, Z + 5], { dist: 11, pitch: .5, fov: 62, upRate: 3.5 });
}

// ---- 6. round and round the corkscrew ------------------------------------------------
function corkscrew(L, b, words) {
  const { S, G, THREE } = L, R = 7, r = 1.5, PITCH = 11, TURNS = 3.25, H = PITCH * TURNS, X = -14, Z = 150, y0 = 2.6, h = helix(R, r, PITCH, TURNS), w = L.body({ pos: [X, y0 + H / 2, Z], name: 'corkscrew' });
  w.add(h, { color: C.silver, mat: 'metal' }); 
  // The pull stops just short of the cork, so that the last jump is an ordinary one.
  w.gravity({ kind: 'fn', shape: { type: 'helix', R: h.R + 5, d: (x, y, z) => Math.max(h.d(x, y, z) - 5, y > H / 2 - 5 ? z - R - .9 : -9) }, priority: 1, fn: (q, out) => { S.gradient(h, q.x, q.y, q.z, out); out.negate(); } });
  L.actor(() => { const p = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 1; i < 26; i++) { const a = i / 26 * TURNS * Math.PI * 2; h.at(a, p); q.set(Math.cos(a), .9, Math.sin(a)).normalize(); p.addScaledVector(q, r + .7); G.coins.put(w.toWorld(p), q); } });
  L.near([-2, 4, 150], 5, g => g.say('The corkscrew. Down is the wire. Up is a personal matter.')); words.add(b, { text: 'CORKSCREW', small: 'one way (round)', pos: [-2.6, 7.4, 156.6], rot: [0, Math.PI + .5, 0], w: 5.4, h: 2.4, bg: C.night, ink: C.cream }); b.deco(S.cyl(.12, 4), { pos: [-2.6, 5.4, 156.7], color: C.gold, mat: 'brass' });
  // the cork, where it all comes out
  const [cx, cy, cz] = CORK; b.add(S.cyl(8, 5, .8), { pos: [cx, cy - 2.5, cz], color: '#c98a5a', mat: 'crumb' }); b.add(S.box(4, 1, 5, .3), { pos: [cx, cy - 1.3, cz - 9.2], color: C.wood, mat: 'wood' }); b.deco(S.cyl(6.6, 8, .8), { pos: [cx, cy - 8, cz], color: '#b8784a', mat: 'crumb' }); L.check([cx - 3, cy + 1, cz - 3]); L.near(CORK, 6, g => g.say('The cork. Best view in the drawer. That ribbon is mine and I am very quick.')); candle(L, b, [cx + 5.4, cy, cz + 3], 3, .8);
  L.cam(S.box(28, H + 8, 26), [X, y0 + H / 2, Z], { dist: 11, pitch: .34, fov: 62, upRate: 3 });
}

// ---- the ribbon race: ladle 2 ----------------------------------------------------------
function ribbonRace(L, b, words) {
  const { S, G, THREE } = L, [cx, cy, cz] = CORK; b.add(S.box(6, 1, 8, .3), { pos: [cx - 9.6, cy - .5, cz], color: C.wood, mat: 'wood' });
  const track = ribbon(L, { at: [cx - 12.4, cy, cz], heading: [-1, 0, 0], width: 9, steps: [['go', 14], ['climb', -16, 30], ['go', 26], ['turn', -90, 24, 45], ['climb', 16, 30], ['go', 8], ['loop', 13, -13], ['go', 10], ['climb', -14, 30], ['go', 12], ['turn', 180, 20, 80], ['go', 56], ['turn', 90, 22, 55], ['go', 8], ['climb', 14, 26], ['loop', 11, 13], ['go', 26]] });
  const E = track.end, end = track.at(track.N - 1).add(E.f.clone().multiplyScalar(8.6)), e = end.toArray(); disc(L, b, [e[0], e[1], e[2]], 9.4);
  if (!has(L, 'pin')) L.grant('pin', [cx - 4, cy + 1, cz + 4]); words.add(b, { text: 'THE RIBBON', small: 'beat the goose. 40 seconds', pos: [cx - 12.6, cy + 6.4, cz], rot: [0, Math.PI / 2, 0], w: 8, h: 3.2, bg: C.velvet, ink: C.cream }); for (const z of [-5.4, 5.4]) b.add(S.cyl(.4, 9), { pos: [cx - 12.6, cy + 3.4, cz + z], color: C.gold, mat: 'brass' });
  hint(L, [cx - 11, cy, cz], 4.5, 'pin', 'Hold {tool} with the Rolling Pin. Ride the ribbon!');
  L.actor(() => { for (let i = 8; i < track.N - 8; i += 6) G.coins.put(track.at(i, Math.sin(i * .11) * 2.6, .7), track.list[i].n); });
  const back = L.whisk([e[0] - 4, e[1] + 1, e[2] + 4], [cx + 1, cy + 1, cz - 4]); let last = 0;
  race(L, track, { limit: 40, onStart() { if (G.time - last > 20) G.say('Ready, steady, honk.'); last = G.time; }, onWin(t) { G.say(`${t.toFixed(1)} seconds. I was being polite.`); if (G.actors.some(a => a.constructor.name === 'Ladle' && a.index === 2)) return; const pos = end.clone(); G.after(.6, () => { G.add(new Ladle(G, { index: 2, pos, up: new THREE.Vector3(0, 1, 0) })); G.fx.burst(pos, { n: 60, speed: 10 }); G.emit('win'); }); }, onLose(t) { G.say(`${t.toFixed(1)}. I had time for a bath. The whisk will take you back up.`); } });
  L.near(e, 9, g => { if (!back.actor.on_) back.actor.setOn(true); }); L.track = track;
  L.cam({ d: (x, y, z) => track.where(new THREE.Vector3(x, y, z)).d - 7 }, [0, 0, 0], { dist: 10, pitch: .3, fov: 70, upRate: 7 });
}

// ---- 7. up the cheese grater --------------------------------------------------------------
function grater(L, b, words) {
  const { S, G } = L, [X, Y, Z] = GRATER, H = 40, W = 20; for (let i = 0; i < 2; i++) b.add(S.box(7, 1, 5, .3), { pos: [X + (i ? 2 : -2), Y - .5, 180.2 + i * 6.4], color: C.wood, mat: 'wood' });
  b.add(S.box(W, H + 100, 9, 1.2), { pos: [X, Y + H / 2 - 50, Z], color: C.silver, mat: 'metal' }); b.add(S.box(W, 1, 6, .3), { pos: [X, Y - .5, Z - 7], color: C.wood, mat: 'wood' }); b.deco(S.torus(6, .9), { pos: [X, Y + H + 1, Z], rot: [Math.PI / 2, 0, 0], color: C.velvet, mat: 'glaze' });
  // teeth: the small ones are for show, the big ones are steps
  const face = Z - 4.5; for (let r = 0; r < 13; r++) for (let c = 0; c < 6; c++) b.deco(S.torus(.55, .16), { pos: [X - 7.8 + c * 3.1 + (r % 2) * .8, Y + 1.6 + r * 3, face - .02], rot: [Math.PI / 2, 0, 0], color: C.shade, mat: 'metal' });
  const lips = [[-1, 5.1], [4.5, 8.4], [0, 11.8], [-5.5, 15]], more = [[-1, 21.4], [.4, 27.7], [0, 34], [5, 37]], lip = ([x, y]) => { b.add(S.box(4.4, .7, 3.1, .3), { pos: [X + x, Y + y - .35, face - 1.4], color: C.steel, mat: 'metal' }); b.deco(S.box(4.6, .3, .4, .12), { pos: [X + x, Y + y - .2, face - 2.9], color: C.gold, mat: 'brass' }); }; lips.forEach(lip); more.forEach(lip); b.add(S.box(5.4, 2.3, 4.2, .4), { pos: [X - 6.4, Y + 1.15, face - 2.2], color: '#f2c14e', mat: 'crumb' }); for (const [a, c, e] of [[-1.4, 1, .5], [.9, 1.5, .34], [1.6, .6, .42], [-.2, .5, .3]]) b.deco(S.sphere(e), { pos: [X - 6.4 + a, Y + c, face - 4.25], color: '#d79a2e', mat: 'crumb' }); // the first step is a solid wedge, so there is nothing to bump your head on
  b.add(S.box(12, .8, 3.6, .3), { pos: [X + 3, Y + 17.9, face - 1.7], color: C.wood, mat: 'wood' }); L.check([X + 6, Y + 19, face - 1.8]); L.enemy('bunny', [X + 1, Y + 19, face - 1.8]);
  L.buttons([[-6.4, 2.3], ...lips, ...more].map(([x, y]) => [X + x, Y + y + .5, face - 1.4])); L.near([X, Y, Z - 7], 5, g => g.say('A cheese grater. Climb it the way cheese would not.')); L.prop('crate', [X + 7, Y + 1, Z - 7]); L.prop('crate', [X + 3, Y + 1, Z - 8]);
  // Two steps in the upper half are wedges of cheese being grated from side to side.
  for (const [i, [x, y]] of [[-5.2, 24.5], [4.9, 30.8]].entries()) { const q = L.body({ pos: [X + x, Y + y, face - 1.5], name: 'cheese step', update: (d, t, dt) => { d.group.position.x = X + x + Math.sin(t * 1.1 + i * 2) * 2.1; if (Math.random() < 6 * dt) G.fx.trail(d.group.position, '#ffd77a', .4); } }); q.add(S.box(4.6, 1.2, 3.2, .35), { pos: [0, -.6, 0], color: '#f2c14e', mat: 'crumb' }); for (const [a, c] of [[-1.2, .6], [.9, -.5], [.2, .9]]) q.deco(S.sphere(.42), { pos: [a, -.12, c], color: '#d79a2e', mat: 'crumb' }); L.actor(() => G.coins.put(q.toWorld([0, .7, 0]), new L.THREE.Vector3(0, 1, 0), q)); }
  L.cam(S.box(W + 8, H + 6, 14), [X, Y + H / 2 + 2, face - 5], { dist: 12, pitch: .16, fov: 58, dir: [0, 0, 1] });
}

// ---- 8. swing to the tallest fork ------------------------------------------------------------
function tallest(L, b, words, drawer) {
  const { S, G, THREE } = L, [X, Y, Z] = GRATER, T = Y + 40, F = [6, T + 10, 262]; L.check([X + 6, T + 1, Z - 2]); L.near([X + 14, T + 16, Z + 46], 16, () => { drawer.wide ||= L.space.time; G.emit('fold'); }); L.near([F[0], F[1], F[2]], 7, g => g.say('Moonlight, silver, and a ladle. Somebody only wanted a teaspoon.')); L.near([X, T, Z], 7, g => g.say('The tallest fork in the drawer. Naturally that is where they put it.'));
  L.hook([X + 2, T + 7, Z + 16]); L.hook([X + 8, T + 12, Z + 31]); L.hook([X + 14, T + 16, Z + 46], { land: [F[0], F[1], F[2] - 1.5] }); float(L, [[X + 1, T + 4, Z + 9], [X + 2, T + 6, Z + 13], [X + 5, T + 10, Z + 22], [X + 7, T + 12, Z + 28], [X + 11, T + 15, Z + 38], [X + 14, T + 16, Z + 44]]);
  tower(L, b, ...F, 18, 0, 26); disc(L, b, [F[0], F[1] + .4, F[2]], 7, C.gold); L.ladle(0, [F[0], F[1] + 1.4, F[2] + 2]); for (const x of [-6, 6]) candle(L, b, [F[0] + x, F[1], F[2] - 1], 3, .8); L.buttons(Array.from({ length: 10 }, (_, i) => [F[0] + Math.cos(i * .63) * 4.4, F[1] + 1.4, F[2] + Math.sin(i * .63) * 4.4]));
  // A net of last resort: miss a ring and a lower plate catches you, with a whisk back to the grater.
  disc(L, b, [X + 8, T - 14, Z + 34], 11); L.whisk([X + 8, T - 13, Z + 38], [X, T + 1, Z]);
  L.cam(S.box(50, 50, 80), [0, T + 12, 236], { dist: 12, pitch: .06, fov: 62 });
}
