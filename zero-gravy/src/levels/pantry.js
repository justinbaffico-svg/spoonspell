// The Upside-Down Pantry. Shelves are floors from both sides, and the hero can swap sides with the Spatula.
// Path (along +Z): dry store > jam vault (with the jelly that remembers) > hourglass larder > ice box > spice carousel > cupboard door > kitchen.
import { labels } from './kit/labels.js';
import { ceiling } from './kit/ceiling.js';
import { jam, jar } from './kit/goo.js';
import { panel } from './kit/cut.js';
import { float, hoop } from './kit/flight.js';
import { memoryJelly } from './kit/pantry-jelly.js';
import { eggTimer } from './kit/pantry-timer.js';
import { carousel } from './kit/pantry-carousel.js';
import { coach } from './kit/coach.js';
import { input } from '../engine/input.js';

const C = { shelf: '#efc894', under: '#f2a596', dark: '#6e3b22', plank: '#2c6c78', plank2: '#357f88', mint: '#a6f0dc', mintDark: '#5fc4ac', cream: '#fff3d6', jam: '#c81e3a', brass: '#e8b04a', amber: '#f0a34a', plum: '#7a2436', ice: '#a8e6ff' };
const TINS = [['BEANS', 'probably'], ['MORE BEANS', 'definitely'], ['LEFT SOCKS', 'in brine'], ['TINNED FOG', 'autumn'], ['SPARE LIDS', 'no jar'], ['PEAS', 'they know'], ['SOUP', 'dry'], ['DRY WATER', 'just add water'], ['GRAVITY', 'reduced fat'], ['OLD CRUMBS', 'vintage'], ['CUSTARD', 'unsupervised'], ['TOAST', 'tinned']];
const BOXES = [['SQUARE OATS', 'they do not roll'], ['CORN FLINCHES', 'startled daily'], ['WHEAT, MOSTLY', 'and a spoon'], ['FLOOR', 'self-raising'], ['RICE', 'count it yourself'], ['PASTA', 'bent on purpose']];
const SPREAD = Array.from({ length: 48 }, (_, i) => i / 48); // for choosing by number
const COLORS = ['#c8536b', '#e8913c', '#2fb3a4', '#d9a441', '#7a5aa8', '#5aa86a'];

export default {
  song: 'pantry',
  look: { sky: ['#241447', '#8a3f78', '#ffc58a'], nebula: ['#ff9a6a', '#4fc4a8'], stars: .5, fog: ['#7d4a78', 100, 380], hemi: ['#ffeccc', '#5a3f7a', 1.3], sun: ['#ffe9c0', 2.6], rim: '#7fe8c8', grade: { shadows: '#eae4ff', lights: '#fffaf0' } },
  build(L) {
    const kit = { words: labels(L), roof: ceiling(L), goo: jam(L) };
    dryStore(L, kit); jamVault(L, kit); const jelly = jellyRoom(L, kit), timer = larder(L, kit); iceBox(L, kit); const wheel = spice(L, kit), door = cupboard(L, kit), end = kitchen(L, kit, door); guide(L, { jelly, timer, wheel, door, end });
  },
};

// ---- shared furniture ------------------------------------------------------
// A shelf board with a coloured enamel edge. side 1: you stand on its top at y. side -1: you hang from its underside at y.
// A lamp that shines without any fitting: soft light for a room.
const glow = (L, pos, color, radius = 16, power = 1) => L.G.view.lamps?.add({ pos, color, radius, power, halo: 0 });
// Cut-paper trim along the open edge of a shelf.
function paper(L, body, x, z0, z1, y, side) { const g = new L.THREE.CylinderGeometry(.62, .62, .07, 14).rotateZ(Math.PI / 2); for (let z = z0 + .6, i = 0; z < z1 - .3; z += 1.15, i++) body.deco(g, { pos: [x, y - side * 1.15, z], color: i % 2 ? C.cream : C.jam, mat: 'toy' }); }
function board(S, body, x0, x1, z0, z1, y, side, o = {}) {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2; body.add(S.box(w, 1.2, d, .2), { pos: [x, y - side * .6, z], color: o.color || (side > 0 ? C.shelf : C.under), mat: 'wood', surface: o.surface });
  for (const e of [z0, z1]) body.deco(S.box(w + .1, .5, .22, .08), { pos: [x, y - side * .55, e], color: C.mint, mat: 'glaze' });
}
// The little fence along the open edge that stops you strolling into space.
function lip(S, body, x, z0, z1, y, side) { body.add(S.box(.35, .8, z1 - z0, .14), { pos: [x, y + side * .4, (z0 + z1) / 2], color: C.mint, mat: 'glaze' }); }
// One tin with a label. Its words are the right way up only for people on the ceiling, which is a clue.
function tin(S, body, words, pick, x, y, z, side, r, h, face = 2.36) {
  const n = Math.floor(pick(SPREAD) * TINS.length), [text, small] = TINS[n], color = COLORS[n % COLORS.length]; body.add(S.cyl(r, h, .1), { pos: [x, y + side * h / 2, z], color: '#dfe6ea', mat: 'metal' });
  words.add(body, { text, small, pos: [x, y + side * h / 2, z], rot: [0, face, Math.PI], w: r * 2.6, h: h * .66, curve: r + .03, bg: color, ink: C.cream }); for (const e of [0, 1]) body.deco(S.torus(r, .07), { pos: [x, y + side * (e * h), z], color: '#dfe6ea', mat: 'metal' });
}
function box(S, body, words, pick, x, y, z, side, w, h, d, face = Math.PI) {
  const [text, small] = pick(BOXES), color = pick(COLORS); body.add(S.box(w, h, d, .12), { pos: [x, y + side * h / 2, z], color, mat: 'toy' });
  words.add(body, { text, small, pos: [x + Math.sin(face) * (Math.abs(Math.sin(face)) > .5 ? w / 2 + .02 : 0), y + side * h * .6, z + Math.cos(face) * (Math.abs(Math.cos(face)) > .5 ? d / 2 + .02 : 0)], rot: [0, face, Math.PI], w: (Math.abs(Math.sin(face)) > .5 ? d : w) * .86, h: h * .4, bg: C.cream, ink: C.plum });
}

// ---- 1. dry store: learn to flip -------------------------------------------
function dryStore(L, { words, roof }) {
  const { S } = L, H = 12, b = L.body({ name: 'dry store' }), pick = a => L.pick(a);
  b.gravity({ kind: 'dir', flip: true, shape: S.box(56, 46, 156), pos: [12, 6, 56] });
  const low = [[-12, 21], [26, 45], [62, 86], [98, 104], [114.8, 135]], high = [[14, 22], [34, 68], [72, 96], [104.2, 114], [124, 135]], X0 = -8, X1 = 7;
  low.forEach(([a, z], i) => { if (i === 2) { board(S, b, X0, -3, a, z, 0, 1); board(S, b, 5, X1, a, z, 0, 1); board(S, b, -3, 5, a, 66, 0, 1); board(S, b, -3, 5, 76, z, 0, 1); } else board(S, b, X0, X1, a, z, 0, 1); });
  high.forEach(([a, z]) => board(S, b, X0, X1, a, z, H, -1));
  for (const [a, z] of low) if (a !== 62) lip(S, b, X1 - .2, a + .2, z - .2, 0, 1); for (const [a, z] of high) if (a !== 34) lip(S, b, X1 - .2, a + .2, z - .2, H, -1);
  for (const [a, z] of low) paper(L, b, X1 + .06, a, z, 0, 1); for (const [a, z] of high) paper(L, b, X1 + .06, a, z, H, -1);
  // back wall of planks, and brass posts that hold the shelves up (or down)
  for (let i = 0; i < 7; i++) b.add(S.box(.8, 4.4, 148, .1), { pos: [-8.6, -8 + i * 4.5, 61], color: i % 2 ? C.plank : C.plank2, mat: 'wood' });
  for (const z of [-11, 24, 48, 70, 92, 116]) { b.deco(S.cyl(.4, 34), { pos: [-7.6, 6, z], color: C.brass, mat: 'brass' }); for (const y of [-1.3, H + 1.3]) b.deco(S.torus(.5, .18), { pos: [-7.6, y, z], color: C.brass, mat: 'brass' }); }
  stock(L, b, words, [...low.map(s => [...s, 0, 1]), ...high.map(s => [...s, H, -1])]);

  // Arrival: only running and jumping are needed as far as z = 42.
  L.start([0, 0, -7]); L.say([0, 0, -7], 5, 'The pantry. Everything is in its place. The place is the problem.');
  tin(S, b, words, pick, 1.5, 0, 10, 1, 2.2, 1.5); tin(S, b, words, pick, 3.4, 0, 14.5, 1, 2.2, 3.1); L.buttons([...L.line([0, 1, -3], [0, 1, 6], 6), [1.5, 2, 10], [3.4, 4, 14.5]]); L.prop('crate', [-3.5, 1, 4]); L.prop('pot', [4.5, 1, 2]);
  float(L, [[0, 1.8, 22], [0, 2.6, 23.5], [0, 1.8, 25]]); L.enemy('bunny', [-2, 1, 31], { guard: 6 }); L.enemy('bunny', [2, 1, 33], { guard: 6 }); /* they stay clear of the edge, where people stop to think */ L.prop('barrel', [-4, 1, 29]); L.prop('crate', [4.6, 1, 34]);
  // A spare Spatula, for anyone who got here without one.
  if (!L.G.save.tools.includes('spatula')) L.grant('spatula', [0, 1, 39]);
  L.check([-4, 1, 40]); L.near([0, 0, 41], 6, G => G.say('Out of floor? Borrow the ceiling. It is a floor with ambition.')); flipHint(L, [0, 0, 41], 9, '{tool} Flip to the ceiling', () => !L.G.p.flipped);
  words.add(b, { text: 'MIND THE GAP', small: 'the gap minds you', pos: [0, .75, 44.9], rot: [-1.1, Math.PI, 0], w: 6, h: 1.8, bg: C.plum, ink: C.cream }); float(L, Array.from({ length: 6 }, (_, i) => [0, 1.6 + i * 1.7, 41 + i * .7]));
  roof.buttons(L.line([0, 8, 48], [0, 8, 60], 7)); roof.enemy('bunny', [2, 8, 56]); flipHint(L, [0, H, 65], 6, '{tool} Flip back down', () => L.G.p.flipped);
  words.add(b, { text: 'FLOOR ENDS', small: 'again', pos: [0, H - 2.1, 67.7], rot: [0, Math.PI, Math.PI], w: 6, h: 2.6, bg: C.plum, ink: C.cream });

  // The grate: creatures live on the other side of this floor.
  for (let i = 0; i < 16; i++) b.add(S.box(8.1, .34, .24, .08), { pos: [1, -.3, 66.3 + i * .625], color: C.brass, mat: 'brass' }); for (const x of [-2.9, 4.9]) b.add(S.box(.4, .7, 10, .1), { pos: [x, -.5, 71], color: C.brass, mat: 'brass' });
  roof.enemy('bunny', [-1, -7, 69]); roof.enemy('bunny', [2, -7, 73]); L.near([1, 0, 71], 5, G => G.say('There are bunnies living on the bottom of your floor. They say the same about you.'));
  float(L, [[-5, -2, 64], [-5, -2, 67], [-5, -2, 70], [-5, -2, 73], [-5, -2, 76], [-5, -2, 79]], [0, -1, 0]);
  // Cereal wall: closed at the bottom, open at the top. Then the other way about.
  for (const x of [-6, -2.8, .4, 3.6]) box(S, b, words, pick, x + .6, 0, 81, 1, 3.1, 7.6 + (x > 0 ? .6 : 0), 1.6); roof.buttons(L.line([1, 8, 78], [1, 8, 88], 6)); for (const x of [-6, -2.8, .4, 3.6]) box(S, b, words, pick, x + .6, H, 91, -1, 3.1, 7.8, 1.6);
  board(S, b, X0, X1, 86, 94.5, 0, 1); roof.prop('crate', [-3, 8, 85]); L.prop('crate', [3, 1, 90]);
  // Stepping stones on alternate sides, crossed by flipping in mid-air. The first gap has a shelf underneath to practise over, with a jelly to send you back up.
  board(S, b, X0, X1, 104.6, 114.2, -6.5, 1, { color: '#a8d8cc' }); paper(L, b, X1 + .06, 104.6, 114.2, -6.5, 1); L.jelly(b, [1, -6.5, 106.6], { r: 1.9, power: 23 }); L.buttons([[-4, -6, 111], [4, -6, 111]]); L.prop('trunk', [-5.5, -6, 112], { buttons: 8 }); L.check([4.6, 1, 90.5]);
  words.add(b, { text: 'PRACTICE SHELF', small: 'nobody is judging. the goose is judging', pos: [-8.1, -3.4, 109.4], rot: [0, Math.PI / 2, 0], w: 7, h: 2.6, bg: C.cream, ink: C.plum });
  float(L, [...arc([0, .8, 103], [0, 11.2, 108], 5), ...arc([0, 11.2, 113], [0, .8, 118], 5)]); L.buttons(L.line([0, 1, 122], [0, 1, 130], 5)); L.check([-4, 1, 124]);
  L.near([0, 0, 97], 4, G => G.say('You may flip in mid-air. The school insurance would rather you did not.'));

  jarJarJar(L, b, words);
}
// Shows a prompt while the hero is near a point.
function flipHint(L, at, r, text, when) { hint(L, at, r, () => (L.G.p.tools.current && L.G.p.tools.current !== 'spatula' ? '{next} Take out the Spatula' : text), when); }
function hint(L, at, r, text, when = () => true) { const p = new L.THREE.Vector3(...at); L.every(() => { if (L.G.p.pos.distanceTo(p) < r && when()) L.G.prompt(typeof text === 'function' ? text() : text); }); }
function arc(a, b, n) { return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n; return a.map((v, k) => v + (b[k] - v) * t); }); }
// Fills the back of the shelves, both the ones underfoot and the ones overhead.
function stock(L, b, words, rows, x = -6.2) {
  const { S } = L, pick = a => L.pick(a); for (const [z0, z1, y, side] of rows) for (let z = z0 + 2; z < z1 - 1.5; z += 3.5) {
    const k = L.rnd(); if (k < .5) tin(S, b, words, pick, x, y, z, side, 1.2 + L.rnd() * .3, 2.4 + L.rnd() * 1.8); else if (k < .8) L.set('jar', b, { pos: [x, y, z], up: [0, side, 0], scale: 1.7, fill: pick(['sweets', 'buttons', 'pickles', 'pasta']), turn: 1.5 }); else box(S, b, words, pick, x - .1, y, z, side, 1.6, 4 + L.rnd() * 1.6, 2.6, Math.PI / 2);
  }
}

// Ladle 1: a jar in a jar in a jar, each the other way up from the last.
function jarJarJar(L, b, words) {
  const { S, G } = L, X = 20, Z = 73, H = 17, glass = L.body({ name: 'jars' }); board(S, b, 7, 32, 61, 85, 0, 1); board(S, b, 9, 32, 61, 85, H, -1); board(S, b, 7, 9, 61, 85, 12, -1); b.add(S.box(1.2, 6, 24, .1), { pos: [9, 14.6, 73], color: C.under, mat: 'wood' });
  lip(S, b, 31.8, 61.2, 84.8, 0, 1); for (const z of [61.2, 84.8]) b.add(S.box(24, .8, .35, .14), { pos: [20, .4, z], color: C.mint, mat: 'glaze' });
  jar(L, glass, [X, 0, Z], 8, 7.4); jar(L, glass, [X, 13.2, Z], 4.4, 9.4, -1, { color: '#ffd9b0' }); jar(L, glass, [X, 5.6, Z], 2.25, 2, 1, { color: '#ffc0d0' });
  for (let i = 0; i < 3; i++) { const a = i * 2.1; glass.deco(S.cyl(.08, 5), { pos: [X + Math.cos(a) * 3, H - 1.8, Z + Math.sin(a) * 3], color: C.brass, mat: 'brass' }); glass.deco(S.box(2.6, .12, .12), { pos: [X + Math.cos(a) * 3.2, 5.8, Z + Math.sin(a) * 3.2], rot: [0, -a, 0], color: C.brass, mat: 'brass' }); }
  for (const x of [-1, 1]) words.add(b, { text: x < 0 ? 'JAR' : 'JAR JAR', small: x < 0 ? 'contains: jar' : 'contains: jar, jar', pos: [X, 3.4, Z], rot: [0, x < 0 ? -1.9 : 2.4, 0], w: 5, h: 2.4, curve: 8.36 });
  L.ladle(1, [X, 6.4, Z]); float(L, [[X, 1.6, Z], [X + 1.4, 1.6, Z], [X - 1.4, 1.6, Z], [X, 1.6, Z + 1.4], [X, 1.6, Z - 1.4]]);
  L.near([X, 0, Z], 10.5, g => g.say('A jar, in a jar, in a jar. Somebody was very worried about that ladle.'));
  // Once it has been got, the jars have no further reason to exist.
  L.actor(() => { const l = G.actors.find(a => a.index === 1 && a.touch && a.constructor.name === 'Ladle'), take = l.touch; l.touch = p => { take.call(l, p); G.after(.5, () => { glass.setEnabled(false); G.emit('smash', glass.toWorld([X, 5, Z])); G.cam.shake(.5); for (const r of [2, 4.5, 8]) for (let i = 0; i < 14; i++) G.fx.burst(glass.toWorld([X + Math.cos(i) * r, 4 + (i % 5), Z + Math.sin(i) * r]), { n: 5, color: ['#eafff6', '#ffd9b0', '#ffc0d0'] }); }); }; });
}

// ---- 2. jam vault ----------------------------------------------------------
function jamVault(L, { words, roof, goo }) {
  const { S } = L, H = 14, b = L.body({ name: 'jam vault' }), wall = (w, h, d, x, y, z, color = C.mint) => b.add(S.box(w, h, d, .1), { pos: [x, y, z], color, mat: 'glaze' });
  b.gravity({ kind: 'dir', flip: true, shape: S.box(30, 40, 58), pos: [0, 7, 163.5], priority: 0 });
  b.add(S.box(30, 1.2, 60, .1), { pos: [0, -.6, 164], color: '#e7b26a', mat: 'crumb' }); b.add(S.box(30, 1.2, 60, .1), { pos: [0, H + .6, 164], color: '#e7b26a', mat: 'crumb' });
  wall(1, H, 60, -14.5, H / 2, 164); wall(1, H, 19, 14.5, H / 2, 143.5); wall(1, H, 32, 14.5, H / 2, 178); wall(1, H - 5.4, 9, 14.5, H / 2 + 2.7, 157.5); tiles(b, S, -13.95, 134, 194, H); 
  // the way in: a jam jar lid with the middle missing
  b.add(panel({ w: 30, h: H }, 1.2, [{ x: 0, y: -3.6, r: 3.3 }]), { pos: [0, 7, 134.6], color: '#d8304e', mat: 'glaze' }); for (const r of [3.6, 6.2]) b.deco(S.torus(r, .35), { pos: [0, r < 4 ? 3.4 : 6.4, 133.9], rot: [Math.PI / 2, 0, 0], color: C.brass, mat: 'brass' });
  words.add(b, { text: 'JAM VAULT', small: 'time locked. also stuck', pos: [0, 10.3, 133.9], rot: [0, Math.PI, 0], w: 9, h: 3.2, bg: C.cream, ink: C.jam });
  // Floor: jam from wall to wall between z 146 and 168, with toast to stand on. Ceiling: jam at both ends and clean in the middle.
  goo.slab(b, [0, .05, 157], [28, .3, 21]); goo.slab(b, [0, H - .05, 143], [28, .3, 9]); goo.slab(b, [0, H - .05, 171], [28, .3, 6]); for (const [x, z] of [[-8, 150], [6, 153], [-3, 160], [8, 164], [-9, 166]]) goo.puddle(b, [x, .3, z], 2 + L.rnd() * 1.4, 1, '#e0384f');
  for (const [x, z] of [[2, 147], [-3, 151.5], [3, 156], [-1, 161], [4, 165.5]]) L.set('toast', b, { pos: [x, .15, z], scale: 1, solid: false }); for (const [x, z] of [[2, 147], [-3, 151.5], [3, 156], [-1, 161], [4, 165.5]]) b.add(S.box(3.4, .7, 3.4, .3), { pos: [x, .25, z], color: '#d79a4e', mat: 'crumb' });
  // Jam pouring down from the ceiling (or up from the floor)
  for (const [x, z] of [[-11, 148], [11, 170], [-11, 176]]) { b.add(S.cyl(1.1, H), { pos: [x, H / 2, z], color: C.jam, mat: 'gravy' }); for (const y of [.2, H - .2]) b.deco(S.cyl(2.4, .5, .25), { pos: [x, y, z], color: C.jam, mat: 'jelly' }); }
  L.buttons([[2, 3, 147], [-3, 3, 151.5], [3, 3, 156], [-1, 3, 161], [4, 3, 165.5]]); roof.buttons(L.line([-4, 9, 150], [-4, 9, 166], 9)); L.enemy('pea', [-6, 1, 141]); L.enemy('pea', [-4, 1, 142]); L.enemy('pea', [-5, 1, 139.5]); roof.enemy('kettle', [5, 9, 158]); roof.enemy('bunny', [-6, 9, 162]);
  for (const [x, z0, z1] of [[-12.6, 137, 145], [12.6, 137, 151], [12.6, 165, 174]]) for (let z = z0; z < z1; z += 2.7) for (const up of [1, -1]) L.set('jamjar', b, { pos: [x, up > 0 ? 0 : H, z], up: [0, up, 0], scale: 1.5 + L.rnd() * .5, turn: x > 0 ? -1.2 : 1.2 });
  for (const [y, small] of [[4.4, 'seedless'], [9.6, 'seedful']]) words.add(b, { text: 'STRAWBERRY', small, pos: [-13.9, y, 157], rot: [0, Math.PI / 2, y > 7 ? Math.PI : 0], w: 9, h: 3.4, bg: C.jam, ink: C.cream }); glow(L, [0, 7, 145], '#ffd9a0', 18); glow(L, [0, 7, 166], '#ff9a8a', 18);
  L.near([0, 0, 138], 4, G => G.say('Strawberry. It holds on because it cares.')); L.prop('pot', [9, 1, 139]); L.prop('pot', [11, 1, 141]); L.prop('trunk', [-11, 1, 138], { buttons: 8 });
  // The way out is a slot half way up the end wall. Jelly on both sides.
  L.jelly(b, [0, 0, 175.5], { r: 2, power: 23.5 }); L.jelly(b, [7, H, 175.5], { r: 2, power: 21, up: [0, -1, 0], color: '#f0913c' }); b.add(S.box(28, 7, 14, .2), { pos: [0, 3.5, 186], color: C.mint, mat: 'glaze' }); b.add(S.box(28, 2, 14, .2), { pos: [0, 13, 186], color: C.mint, mat: 'glaze' }); float(L, [[0, 4, 176], [0, 6, 176.5], [0, 8, 177.5], [0, 8.6, 179]]);
  words.add(b, { text: 'EGG TIMER', small: 'turn over when done', pos: [0, 3.6, 178.96], rot: [0, Math.PI, 0], w: 8, h: 3 }); words.add(b, { text: 'TODAY: JELLY', small: 'do not discuss the trolley', pos: [13.94, 8.4, 157.5], rot: [0, -Math.PI / 2, 0], w: 8, h: 3, bg: C.jam, ink: C.cream });
  L.check([4, 8, 187]);
}
// Rows of enamel tile lines on a wall at x.
function tiles(b, S, x, z0, z1, h) { for (let y = 2; y < h; y += 2) b.deco(S.box(.06, .08, z1 - z0, .02), { pos: [x, y, (z0 + z1) / 2], color: C.mintDark, mat: 'glaze' }); for (let z = z0 + 2; z < z1; z += 2) b.deco(S.box(.06, h, .08, .02), { pos: [x, h / 2, z], color: C.mintDark, mat: 'glaze' }); }

// Ladle 2: work out what to drop on the jelly.
function jellyRoom(L, { words }) {
  const { S, G } = L, b = L.body({ name: 'jelly room' }), H = 27, wall = (w, h, d, x, y, z, c = C.mint) => b.add(S.box(w, h, d, .1), { pos: [x, y, z], color: c, mat: 'glaze' });
  b.gravity({ kind: 'dir', shape: S.box(29.6, 46, 29.4), pos: [30, 13, 158], priority: 1 }); // no flipping in here: the ceiling has just been waxed
  b.add(S.box(30, 1.2, 30, .1), { pos: [30, -.6, 158], color: '#fbe6c4', mat: 'glaze' }); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) b.deco(S.box(4.1, .06, 4.1, .02), { pos: [17.4 + i * 4.2, .01, 145.4 + j * 4.2], color: '#f2b7a8', mat: 'glaze' });
  wall(30, H, 1, 30, H / 2, 143); wall(30, H, 1, 30, H / 2, 173); wall(1, H, 30, 45.5, H / 2, 158); wall(1, H - 14, 30, 14.6, H / 2 + 7, 158); b.add(S.box(30, 1, 30, .1), { pos: [30, H + .5, 158], color: '#f7d9a0', mat: 'glaze' });
  glow(L, [30, 12, 158], '#fff0d0', 24, .8);
  // enamel tiles, and a shelf of moulds for jellies with simpler memories
  for (let y = 3; y < H; y += 3) { b.deco(S.box(30, .1, .08, .02), { pos: [30, y, 143.52], color: C.mintDark, mat: 'glaze' }); b.deco(S.box(30, .1, .08, .02), { pos: [30, y, 172.48], color: C.mintDark, mat: 'glaze' }); b.deco(S.box(.08, .1, 30, .02), { pos: [44.98, y, 158], color: C.mintDark, mat: 'glaze' }); } for (let i = 1; i < 10; i++) for (const z of [143.52, 172.48]) b.deco(S.box(.1, H, .08, .02), { pos: [15 + i * 3, H / 2, z], color: C.mintDark, mat: 'glaze' });
  b.add(S.box(16, .8, 3, .2), { pos: [34, 13.4, 145], color: C.shelf, mat: 'wood' }); for (let i = 0; i < 5; i++) L.set('jellymould', b, { pos: [27.6 + i * 3.2, 13.8, 145], scale: 1.6 + (i % 2) * .4 });
  const ledge = (w, d, x, y, z) => { b.add(S.box(w, 1, d, .3), { pos: [x, y - .5, z], color: C.shelf, mat: 'wood' }); b.deco(S.box(w + .15, .4, d + .15, .1), { pos: [x, y - .5, z], color: C.brass, mat: 'brass' }); };
  ledge(8, 16, 41, 7.4, 158); ledge(14, 6.5, 32, 12.4, 169.4); ledge(8, 18, 19, 19.6, 158);
  const jelly = memoryJelly(L, [30, 0, 158], { hang: 22.5 }), bell = (at, name, line) => L.switch(at, () => { if (jelly.drop(name) && line) { G.say(line); line = null; } });
  bell([20, 1, 149], 'sugar', 'One sugar. The jelly has taken it very much to heart.'); bell([43.4, 8, 153], 'ball', 'A gobstopper. Now it wants to be round and exciting.'); bell([37, 13, 170.6], 'cake', 'The fruit cake of 1911. Nothing has ever hit harder.');
  for (const [x, y, z, ry, text, small] of [[20, 4.6, 143.55, 0, 'SUGAR LUMP', 'firm'], [44.95, 11.6, 153, -Math.PI / 2, 'GOBSTOPPER', 'bouncy'], [37, 16.6, 172.45, Math.PI, 'FRUIT CAKE', 'see a dentist']]) words.add(b, { text, small, pos: [x, y, z], rot: [0, ry, 0], w: 5.4, h: 2.4, bg: C.jam, ink: C.cream });
  const room = jelly; words.add(b, { text: 'THIS JELLY\nREMEMBERS', small: 'whatever hits it last', pos: [30, 8, 143.55], w: 9, h: 4.5 }); L.near([20, 0, 158], 5, g => g.say('This jelly remembers the last thing that hit it. Shape, bounce, everything.'));
  L.ladle(2, [18, 21, 158]); L.buttons([[41, 8, 158], [41, 8, 161], [41, 8, 164], [28, 13, 169], [31, 13, 169], [18, 20, 152], [18, 20, 154], [18, 20, 162], [18, 20, 164]]); L.buttons([[36, 1, 148], [38, 1, 150], [38, 1, 166], [36, 1, 168]]); L.prop('crockery', [40, 1, 148]); L.prop('crockery', [42, 1, 150]);
  L.cam(S.box(29, 40, 29), [30, 12, 158], { dist: 14, pitch: .36, fov: 60 }); return room;
}

// ---- 3. hourglass larder ---------------------------------------------------
function larder(L, { words, roof }) {
  const { S, G } = L, R = 17, Y = 24, Z0 = 193, LEN = 46, Z1 = Z0 + LEN, MID = 216, b = L.body({ name: 'larder' }), lay = [Math.PI / 2, 0, 0];
  b.add(S.pipe(R, LEN, 1), { pos: [0, Y, Z0 + LEN / 2], rot: lay, color: '#5f78b8', mat: 'wood' });
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; if (Math.abs(Math.cos(a)) > .2) b.deco(S.box(.14, .3, LEN, .04), { pos: [Math.cos(a) * (R - .02), Y + Math.sin(a) * (R - .02), Z0 + LEN / 2], rot: [0, 0, a], color: '#33417a', mat: 'wood' }); } for (const z of [Z0 + 1, MID - 1.2, MID + 1.2, Z1 - 1]) b.deco(S.torus(R - .1, .3), { pos: [0, Y, z], rot: lay, color: C.brass, mat: 'brass' });
  // Whole cheeses that have given up on staying put.
  for (const [a, z, k] of [[.5, 198, 3], [2.5, 200, 2.6], [3.7, 208, 3], [5.6, 210, 2.6], [.2, 211, 2.4], [2.9, 222, 2.6], [.35, 226, 3], [3.6, 230, 2.8], [5.9, 233, 2.4], [2.6, 235, 2.2]]) L.set('cheese', b, { pos: [Math.cos(a) * R, Y + Math.sin(a) * R, z], up: [-Math.cos(a), -Math.sin(a), 0], scale: k, turn: a * 3, cam: false }); glow(L, [0, Y, 205], '#ffd08a', 20); glow(L, [0, Y, 228], '#ffd9a8', 20);
  const disc = (z, holes, color) => b.add(panel({ r: R + 1 }, 1, holes), { pos: [0, Y, z], color, mat: 'glaze' }), ring = (x, y, z, r) => b.deco(S.torus(r, .32), { pos: [x, y, z], rot: lay, color: '#ffcf5a', mat: 'glow' });
  disc(Z0, [{ x: 0, y: -13.9, r: 3.2 }], C.mint); disc(MID, [{ x: 0, y: 0, r: 3.6 }], C.mint); disc(Z1, [{ x: 0, y: 0, r: 3.4 }], '#cfeef5'); ring(0, Y, MID - .6, 3.7); ring(0, Y, MID + .6, 3.7); ring(0, Y, Z1 - .6, 3.5); ring(0, Y - 13.9, Z0 + .6, 3.3);
  const timer = eggTimer(L, { at: [0, Y, Z0 + LEN / 2], R, len: LEN + .4, z: 203.5 });
  // first half: one big lift. second half: three small ones at different speeds.
  timer.lifts = [timer.cake(0, MID - 3.4, 2.7, 3)]; timer.cake(-6, 229, 2.1, 3.4); timer.cake(4, 231.5, 2, 2.9); timer.lifts.push(timer.cake(0, Z1 - 3, 2.4, 2.5));
  L.switch([6, 9, 224], timer.turn); roof.switch([-6, 38, 224], timer.turn); L.enemy('grinder', [-4, 9, 211]); L.enemy('bunny', [3, 9, 222]); L.enemy('bunny', [-3, 9, 232]); roof.enemy('bunny', [2, 38, 226]);
  words.add(b, { text: 'TURN OVER', small: 'everything, not just the timer', pos: [0, Y - 6.5, MID - .55], rot: [0, Math.PI, 0], w: 8, h: 3 }); words.add(b, { text: 'TURN OVER', small: 'everything, not just the timer', pos: [0, Y + 6.5, MID - .55], rot: [0, Math.PI, Math.PI], w: 8, h: 3 });
  words.add(b, { text: 'ICE BOX', small: 'keep shut. keep up', pos: [0, Y - 6, Z1 - .55], rot: [0, Math.PI, 0], w: 7, h: 2.8, bg: '#2f8fa8', ink: '#ffffff' }); words.add(b, { text: 'ICE BOX', small: 'keep shut. keep up', pos: [0, Y + 6, Z1 - .55], rot: [0, Math.PI, Math.PI], w: 7, h: 2.8, bg: '#2f8fa8', ink: '#ffffff' });
  float(L, [[0, Y, 211], [0, Y, 213], [0, Y, 218], [0, Y, 220.5], [0, Y, 233], [0, Y, 235]]); L.buttons([[-5, 9, 199], [-3, 9, 199], [3, 9, 199], [5, 9, 199], [0, 9, 227], [0, 9, 229]]); roof.buttons([[-5, 38, 199], [-3, 38, 199], [3, 38, 199], [5, 38, 199], [2, 38, 210], [-2, 38, 210], [0, 38, 224], [0, 38, 227], [3, 38, 230], [-3, 38, 233]]);
  let turns = 0, show = 0; const dot = new L.THREE.Vector3(); L.every(dt => { if ((show -= dt) < 0) return; const a = timer.lifts[0].group.position; for (let i = 0; i < 2; i++) { const k = (1 - show / 2.4 + i * .5) % 1; G.fx.trail(dot.set(a.x, a.y + (Y - a.y) * k, a.z), '#ffe28a', 1.6); } }); // golden sparks from the sand up to the window
  const eye = new L.THREE.Vector3(), at = new L.THREE.Vector3(); timer.onTurn = () => { const p = G.p, z = p.pos.z < MID ? 195 : 217.9; // the camera hangs in the middle of the room and watches the hero being carried round the wall
    if (p.mode === 'walk') G.cam.cut({ pos: () => eye.set(0, Y, z).addScaledVector(p.up, 6), look: () => at.lerp(p.pos, .25).setZ(p.pos.z + 3), time: 3, blend: .5, fov: 68 }); at.copy(p.pos); if (++turns === 1) G.after(3.05, () => { const v = (...a) => new L.THREE.Vector3(...a), s = -Math.sign(timer.sand); G.cam.cut({ pos: v(-12, Y + s * 7, 205.5), look: v(2.5, Y + s * 7.4, 213), time: 2.9, blend: .5, fov: 74 }); show = 2.4; G.say('The sand falls up. Catch it before it runs out of up.'); }); }; L.near([0, 7, 197], 4, g => g.say('A larder run by an egg timer. Ring its bell and do hold on to nothing.'));
  hint(L, [0, 7, 203], 7, '{zap} Ring the egg timer', () => !turns); L.cam(S.box(36, 36, 22), [0, Y, 205], { dist: 12, pitch: .3, fov: 64, upRate: 3.4 }); for (const s of [-1, 1]) L.cam(S.box(15, 6, 13), [0, Y + s * 14.6, 202.5], { dist: 6.5, pitch: .04, fov: 72, upRate: 3.4, lift: 1.2 }); /* under the timer there is not much headroom */ L.cam(S.box(36, 36, 22), [0, Y, 228], { dist: 10, pitch: .3, fov: 64, upRate: 3.4 }); return timer;
}

// ---- 4. ice box: weightless ------------------------------------------------
function iceBox(L, { words }) {
  const { S, G } = L, Y = 24, Z0 = 239.5, Z1 = 292, LEN = Z1 - Z0, W = 32, HH = 34, b = L.body({ name: 'ice box' }), wall = (w, h, d, x, y, z) => b.add(S.box(w, h, d, .1), { pos: [x, y, z], color: C.ice, mat: 'glaze' }), mid = (Z0 + Z1) / 2;
  wall(1, HH, LEN, -W / 2 - .5, Y, mid); wall(1, HH, LEN, W / 2 + .5, Y, mid); wall(W + 2, 1, LEN, 0, Y - HH / 2 - .5, mid); wall(W + 2, 1, LEN, 0, Y + HH / 2 + .5, mid); b.add(panel({ w: W + 2, h: HH }, 1, [{ x: 0, y: 4, r: 3.4 }]), { pos: [0, Y, Z1], color: C.ice, mat: 'glaze' });
  b.gravity({ kind: 'zero', shape: S.box(W, HH, LEN + .4), pos: [0, Y, mid], priority: 1 });
  for (const z of [247, 266, 284]) { glow(L, [-7, Y + 6, z], '#bdeeff', 20, 1.1); glow(L, [7, Y - 6, z], '#8fd8ff', 18, .9); }
  for (let i = 1; i < 11; i++) { const z = Z0 + i * 4.8; for (const s of [-1, 1]) { b.deco(S.box(.1, HH, .14, .04), { pos: [s * (W / 2 - .02), Y, z], color: '#e8fbff', mat: 'glaze' }); b.deco(S.box(W, .1, .14, .04), { pos: [0, Y + s * (HH / 2 - .02), z], color: '#e8fbff', mat: 'glaze' }); } } for (let i = -3; i < 4; i++) for (const s of [-1, 1]) b.deco(S.box(.1, .14, LEN, .04), { pos: [s * (W / 2 - .02), Y + i * 4.8, mid], color: '#e8fbff', mat: 'glaze' });
  // two sheets of ice with a hole melted in each
  const sheet = (z, x, y) => { b.add(panel({ w: W, h: HH }, .8, [{ x, y: y - Y, r: 3.8 }]), { pos: [0, Y, z], color: '#aee6f7', mat: 'glass', cam: false }); b.deco(S.torus(3.9, .3), { pos: [x, y, z], rot: [Math.PI / 2, 0, 0], color: '#ffffff', mat: 'glow' }); hoop(L, [x, y, z], [0, 0, 1], 2.4, 8); }; sheet(258, 8, 33); sheet(275, -8, 15); b.deco(S.torus(3.5, .3), { pos: [0, Y + 4, Z1 - .6], rot: [Math.PI / 2, 0, 0], color: '#ffcf5a', mat: 'glow' });
  for (let i = 0; i < 40; i++) { const side = i % 4, u = L.rnd() * 2 - 1, z = Z0 + 3 + L.rnd() * (LEN - 6), h = 1 + L.rnd() * 2.6, p = [[-W / 2, Y + u * 15], [W / 2, Y + u * 15], [u * 14, Y - HH / 2], [u * 14, Y + HH / 2]][side], r = [[0, 0, -Math.PI / 2], [0, 0, Math.PI / 2], [0, 0, 0], [Math.PI, 0, 0]][side], n = [[1, 0], [-1, 0], [0, 1], [0, -1]][side]; b.deco(S.cone(.7, .05, h), { pos: [p[0] + n[0] * h / 2, p[1] + n[1] * h / 2, z], rot: r, color: '#f4fdff', mat: 'glass' }); }
  // Drifting groceries. Each bobs on its own slow path, and all of them can be pushed off.
  const drift = (pos, spin, make) => { const ph = L.rnd() * 9, B = L.body({ pos, update: (q, t, dt) => { q.group.position.set(pos[0] + Math.sin(t * .31 + ph) * 1.1, pos[1] + Math.sin(t * .43 + ph * 2) * 1.3, pos[2] + Math.cos(t * .27 + ph) * .9); q.group.rotation.x += spin * dt; q.group.rotation.y += spin * .7 * dt; } }); make(B); return B; };
  const pea = r => B => { B.add(S.sphere(r), { color: '#6cc46a', mat: 'glaze' }); B.deco(S.sphere(r * .5), { pos: [r * .4, r * .62, r * .3], color: '#e9fff0', mat: 'glaze' }); }, finger = B => { B.add(S.box(3, 1.8, 9, .4), { color: '#e88f35', mat: 'crumb' }); }, cube = B => { B.add(S.box(3.6, 3.6, 3.6, .5), { color: '#c8f1ff', mat: 'glass', cam: false }); B.deco(S.sphere(.8), { color: '#6cc46a', mat: 'glaze' }); };
  [[-6, 27, 247, pea(2.2)], [5, 20, 246, pea(1.5)], [-9, 17, 251, finger], [10, 24, 252, pea(2.6)], [1, 32, 251, cube], [-4, 36, 262, finger], [4, 26, 265, pea(2)], [10, 18, 263, finger], [-9, 26, 268, cube], [-3, 12, 266, pea(1.6)], [6, 36, 270, pea(2.4)], [6, 14, 282, finger], [-8, 26, 284, pea(2.8)], [8, 32, 283, cube], [-2, 34, 281, pea(1.4)]].forEach(([x, y, z, make], i) => drift([x, y, z], .12 + i % 4 * .05, make));
  float(L, [...arc([0, 24, 241], [8, 33, 257], 8), ...arc([8, 33, 260], [-8, 15, 274], 9), ...arc([-8, 15, 277], [0, 28, 291], 8)], [0, 0, -1]);
  words.add(b, { text: 'FISH FINGERS', small: 'no fish have fingers', pos: [-W / 2 + .06, 30, 249], rot: [0, Math.PI / 2, 0], w: 9, h: 4, bg: '#2f8fa8', ink: '#ffffff' }); words.add(b, { text: 'PEAS', small: 'cold and plotting', pos: [W / 2 - .06, 22, 267], rot: [0, -Math.PI / 2, 0], w: 8, h: 4, bg: '#2f8fa8', ink: '#ffffff' });
  L.near([0, Y, 243], 5, g => g.say('The ice box. Too cold for gravity. Hold {jump} to rise, {dash} to sink.')); hint(L, [0, Y, 250], 13, '{jump} rise   {dash} sink   {jump} on a wall: push off');
  // Pushing off: a tap of jump while touching anything sends you away from it.
  L.every(() => { const p = G.p; if (p.g !== 0 || !input.hit.jump || !p.wall) return; p.vel.addScaledVector(p.wallN, 13); G.emit('hop'); G.fx.puff(p.pos, p.up, '#c8f1ff'); });
  L.cam(S.box(W, HH, LEN), [0, Y, mid], { dist: 11, pitch: .12, fov: 64 });
}

// ---- 5. spice carousel -----------------------------------------------------
function spice(L, { words }) {
  const { S, G } = L, Y = 25, CZ = 322, b = L.body({ name: 'spice dock' }); b.gravity({ kind: 'dir', shape: S.box(60, 60, 64), pos: [0, Y + 14, 322] });
  board(S, b, -6, 6, 292.4, 302.6, Y, 1); b.add(S.pipe(17, 1, 4), { pos: [0, Y - .5, CZ], color: C.shelf, mat: 'wood' }); b.deco(S.torus(21, .3), { pos: [0, Y - .4, CZ], color: C.mint, mat: 'glaze' }); lip(S, b, -5.8, 293, 300, Y, 1); lip(S, b, 5.8, 293, 300, Y, 1);
  const c = carousel(L, [0, Y, CZ], { speed: .15 }), { on, SIX } = c, w = c.body;
  L.check([3, Y + 1, 297]); L.near([0, Y, 299], 4, g => g.say('The spice rack. Six drawers, six opinions about down. The door is the one with a doorway.'));
  // spices: one kind to a slice, standing on whatever that slice calls the floor
  const pot = (pos, up, name, color, h = 2) => { const q = new L.THREE.Quaternion().setFromUnitVectors(new L.THREE.Vector3(0, 1, 0), new L.THREE.Vector3(...up)); const m = new L.THREE.Vector3(0, h / 2, 0).applyQuaternion(q); w.add(S.cyl(.9, h, .15), { pos: [pos[0] + m.x, pos[1] + m.y, pos[2] + m.z], rot: q, color, mat: 'glaze' }); const t = m.clone().multiplyScalar(2.1); w.deco(S.cyl(.95, .3, .1), { pos: [pos[0] + t.x, pos[1] + t.y, pos[2] + t.z], rot: q, color: C.brass, mat: 'brass' }); };
  const out = SIX, up = 2 * SIX, inn = 3 * SIX, dn = 4 * SIX, last = 5 * SIX, back = a => [-Math.cos(a), 0, -Math.sin(a)];
  pot(on(-.35, 9, 0), [0, 1, 0], '', '#c8536b', 3); pot(on(-.3, 6.5, 0), [0, 1, 0], '', '#e8913c'); pot(on(out - .1, 15.6, 9.6), back(out), '', '#d9a441'); pot(on(out + .25, 15.4, 3), back(out), '', '#5aa86a', 3); pot(on(up + .25, 13, 12), [0, -1, 0], '', '#c8536b', 3); pot(on(up - .3, 7, 12), [0, -1, 0], '', '#7a5aa8'); pot(on(dn - .3, 12, 0), [0, 1, 0], '', '#2fb3a4', 3); pot(on(dn + .1, 6, 0), [0, 1, 0], '', '#e8913c'); pot(on(last + .33, 13.4, 12), [0, -1, 0], '', '#d9a441', 3);
  for (const [a, text, small] of [[0, 'DOWN', 'mild'], [out, 'OUT', 'medium'], [up, 'UP', 'hot'], [inn, 'IN', 'very hot'], [dn, 'DOWN', 'again'], [last, 'PEPPER', 'bless you']]) words.add(w, { text, small, pos: on(a, 16.62, 7.2), rot: [0, Math.PI / 2 - a, 0], w: 5, h: 2.4, bg: C.cream, ink: C.plum });
  const lift = (p, n) => { L.actor(() => { const u = w.dirToWorld(n); for (const q of p) G.coins.put(w.toWorld(q), u, w); }); }; lift([on(.1, 12, .8), on(.25, 12.6, .8), on(.4, 13, .8)], [0, 1, 0]); lift([on(out - .15, 14.8, 3), on(out, 14.9, 6), on(out + .15, 14.8, 8.6)], back(out)); lift([on(up - .3, 13, 11.2), on(up, 10, 11.2), on(up + .25, 6.6, 11.2)], [0, -1, 0]); lift([on(inn, 4.2, 9), on(inn, 4.2, 6.5), on(inn, 4.2, 4)], [Math.cos(inn), 0, Math.sin(inn)]); lift([on(dn - .25, 7, .8), on(dn, 10, .8), on(dn + .3, 13, .8)], [0, 1, 0]); lift([on(last, 12, 11), on(last, 10, 13.4)], [0, -1, 0]);
  L.enemy('pea', [14, Y + 1, 337]); L.enemy('pea', [-14, Y + 1, 337]); L.actor(() => { for (const [a, r, y] of [[dn, 9, .3], [0, 8, .3]]) G.spawn('forkupine', w.toWorld(on(a, r, y)), { up: new L.THREE.Vector3(0, 1, 0) }); });
  glow(L, [0, Y + 6, CZ - 12], '#ffd9a8', 18); glow(L, [0, Y + 6, CZ + 12], '#ffd9a8', 18);
  // The far dock is a shelf above the carousel, out of reach of everything except a really good sneeze.
  const D = 38; let sneezed = false; board(S, b, -8, 8, 343, 352, D, 1); for (const x of [-7, 7]) b.deco(S.cyl(.4, 30), { pos: [x, D - 14, 348], color: C.brass, mat: 'brass' });
  L.near(c.body.toWorld(c.top), 2.8, g => { const p = g.p; if (p.mode === 'fly') return; const a = p.pos.clone(), e = new L.THREE.Vector3(0, D + .3, 346.5), t = new L.THREE.Vector3(); g.emit('boom', a); g.emit('bounce'); g.cam.shake(.6); g.fx.burst(a, { n: 70, speed: 13, color: ['#3a2a2a', '#ffcf5a', '#fff3d6'] }); p.fly({ time: 2, up: new L.THREE.Vector3(0, 1, 0), at(k, o) { return o.copy(a).lerp(e, k).add(t.set(0, Math.sin(k * Math.PI) * 11, 0)); } }); if (!sneezed) { sneezed = true; g.say('Bless you.'); } }, { again: true, body: w });
  L.cam(S.cyl(16.4, 13), [0, Y + 6, CZ], { dist: 8.5, pitch: .5, fov: 64, upRate: 3.4 }); return c;
}

// ---- 6. the cupboard door --------------------------------------------------
function cupboard(L, { words, roof }) {
  const { S, G } = L, Y = 38, H = 14, Z0 = 352, Z1 = 392, b = L.body({ name: 'cupboard' }), mid = (Z0 + Z1) / 2, len = Z1 - Z0, wall = (w, h, d, x, y, z, color = '#e9d8f4', mat = 'toy') => b.add(S.box(w, h, d, .12), { pos: [x, y, z], color, mat });
  b.gravity({ kind: 'dir', flip: true, shape: S.box(28, 16, len + 1.4), pos: [0, Y + 7, mid + .2], priority: 1 });
  board(S, b, -14, 14, Z0, Z1, Y, 1, { color: '#a9aee0' }); board(S, b, -14, 14, Z0, Z1, Y + H, -1); wall(1, H + 2.4, len, -14.5, Y + 7, mid); wall(1, H + 2.4, len, 14.5, Y + 7, mid); b.add(panel({ w: 30, h: H + 2.4 }, 1, [{ x: 0, y: -3.6, r: 3.2 }]), { pos: [0, Y + 7, Z0], color: C.plank, mat: 'wood' }); b.deco(S.torus(3.4, .3), { pos: [0, Y + 3.4, Z0 - .6], rot: [Math.PI / 2, 0, 0], color: '#ffcf5a', mat: 'glow' });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.deco(S.box(.1, H, 1.9, .04), { pos: [s * 13.98, Y + 7, Z0 + 3 + i * 4.4], color: '#a58ad6', mat: 'toy' }); glow(L, [0, Y + 9, 362], '#ffe0b8', 18, .55); glow(L, [0, Y + 9, 382], '#ffe6c8', 18, .55);
  L.check([0, Y + 1, 357]); L.near([0, Y, 358], 5, g => g.say('The way out. Three bolts. One is on the ceiling, obviously.')); L.buttons(L.line([0, Y + 1, 360], [0, Y + 1, 368], 5)); roof.buttons(L.circle({ toWorld: v => v.add(new L.THREE.Vector3(0, Y + 7, 372)), r: 6 }, 0, 10));
  stock(L, b, words, [[356, 366, Y, 1], [374, 388, Y + H, -1]], -12.3);
  // The doors: two enamel leaves, a bolt lamp for each bell.
  const leaves = [-1, 1].map(s => { const d = L.body({ pos: [s * 14, Y + 7, Z1 + .4], name: 'door', dynamic: true }); d.add(S.box(13.9, H + 1.4, 1, .3), { pos: [-s * 7, 0, 0], color: C.mint, mat: 'glaze' }); d.deco(S.box(11, H - 2.4, 1.2, .3), { pos: [-s * 7, 0, 0], color: '#c9f0e2', mat: 'glaze' }); d.deco(S.sphere(.8), { pos: [-s * 12.4, 0, .9], color: C.brass, mat: 'brass' }); d.deco(S.sphere(.8), { pos: [-s * 12.4, 0, -.9], color: C.brass, mat: 'brass' }); return { d, s }; });
  const lamps = [0, 1, 2].map(i => { const off = L.body({ pos: [0, Y + 3.4 + i * 3.6, Z1 - .5] }), lit = L.body({ pos: [0, Y + 3.4 + i * 3.6, Z1 - .5] }); off.deco(S.box(5, .9, .8, .3), { color: '#5b3a34', mat: 'metal' }); lit.deco(S.box(5, .9, .8, .3), { color: '#7dffc0', mat: 'glow' }); lit.setEnabled(false); return { off, lit }; });
  let n = 0, k = 0, open = false; const state = { onOpen: null, rung: [], get open() { return open; } }, bolt = i => { let done = false; return () => { if (done) return; done = state.rung[i] = true; lamps[n].off.setEnabled(false); lamps[n].lit.setEnabled(true); n++; G.emit('built'); G.cam.shake(.25); if (n === 3) G.after(.9, () => { for (const l of lamps) l.lit.setEnabled(false); open = true; G.emit('gate'); state.onOpen?.(); }); else G.say(n === 1 ? 'One bolt. The door is thinking about it.' : 'Two bolts. The door has nearly thought about it.'); }; };
  L.every(dt => { if (!open || k >= 1) return; k = Math.min(1, k + dt / 2.6); const e = k * k * (3 - 2 * k); for (const { d, s } of leaves) d.group.rotation.y = -s * e * 1.95; });
  // bolt 1: on the ceiling, round the back of a fence. bolt 2: in a jar you can only drop into. bolt 3: up on a ledge above a jelly.
  roof.switch([9, Y + 6, 379], bolt(1)); b.add(S.box(9, 4, .5, .1), { pos: [9, Y + H - 2, 374.5], color: C.mint, mat: 'glaze' }); roof.enemy('forkupine', [4, Y + 6, 380]); roof.enemy('bunny', [7, Y + 6, 384]);
  jar(L, b, [-8, Y, 372], 3.2, 6.2); L.switch([-8, Y + 1, 372], bolt(0)); words.add(b, { text: 'BOLT', small: 'pickled', pos: [-8, Y + 3.2, 372], rot: [0, 2.7, 0], w: 3.4, h: 1.7, curve: 3.54 });
  L.jelly(b, [7, Y, 383], { r: 1.8, power: 22 }); b.add(S.box(4, .8, 9, .2), { pos: [12, Y + 6.8, 384], color: C.shelf, mat: 'wood' }); L.switch([12.6, Y + 8.4, 386], bolt(2)); L.enemy('egghead', [5, Y + 1, 371], { guard: 11 }); L.enemy('bunny', [-1, Y + 1, 381]);
  words.add(b, { text: 'THIS WAY UP', small: 'who says', pos: [13.94, Y + 9, 366], rot: [0, -Math.PI / 2, Math.PI], w: 9, h: 4, bg: C.jam, ink: C.cream });
  L.cam(S.box(28, 14, 38), [0, Y + 7, 372], { dist: 10, pitch: .34, fov: 60 }); return state;
}

// ---- 7. the kitchen, which has been the right way up all along ----------------
function kitchen(L, { words }, door) {
  const { S, G, THREE } = L, ZW = 352, k = L.body({ pos: [0, 82, 393], rot: [0, 0, Math.PI], name: 'kitchen' }), at = (x, y, z) => k.toWorld([x, y, z]).toArray(); // in here y is up from the kitchen floor
  k.gravity({ kind: 'dir', shape: S.box(110, 60, 126.6), pos: [0, 30, 22.6], priority: 0 }); k.fields[0].priority = .5;
  const add = (w, h, d, x, y, z, color, mat = 'glaze', r = .2) => k.add(S.box(w, h, d, r), { pos: [x, y, z], color, mat });
  add(110, 2, 128, 0, -1, 23, '#fff1dc'); for (let i = 0; i < 14; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) k.deco(S.box(7.9, .1, 7.9, .04), { pos: [-52 + i * 8, .02, -37 + j * 8], color: '#d8455c', mat: 'glaze' });
  // walls, ceiling, and a window full of moon
  const hole = { x: 0, y: 7, w: 30, h: 16.6 }; k.add(panel({ w: 110, h: 60 }, 1, [hole]), { pos: [0, 30, -41.4], color: '#f7b9ae', mat: 'toy' }); add(1, 60, 128, -55, 30, 23, '#f7b9ae', 'toy'); add(1, 60, 128, 55, 30, 23, '#f7b9ae', 'toy'); k.add(panel({ w: 110, h: 60 }, 1, [{ x: 0, y: 6, w: 44, h: 30 }]), { pos: [0, 30, 87], color: '#f7b9ae', mat: 'toy' }); add(110, 1, 128, 0, 60.5, 23, '#fff1dc', 'toy');
  for (const x of [-22, 0, 22]) add(1.4, 32, 1.8, x, 36, 87, '#ffffff'); for (const y of [21, 36, 51]) add(46, 1.4, 1.8, 0, y, 87, '#ffffff'); k.deco(S.sphere(9), { pos: [12, 44, 130], color: '#fff4cf', mat: 'glow' }); for (const x of [-54.4, 54.4]) for (let i = 0; i < 8; i++) k.deco(S.box(.2, 12, 15.6, .1), { pos: [x, 6, -34 + i * 16], color: '#a9e2cf', mat: 'glaze' });
  // the outside of the pantry: a wall cupboard
  const sh = [[33, 1.2, 43, 0, 28.9, -20], [33, 1.2, 43, 0, 45.5, -20], [1.4, 15.6, 43, -15.8, 37.2, -20], [1.4, 15.6, 43, 15.8, 37.2, -20]]; for (const [w, h, d, x, y, z] of sh) add(w, h, d, x, y, z, '#8fd6c0'); add(35, 1, 2, 0, 46.6, .6, C.brass, 'brass');
  words.add(k, { text: 'PANTRY', small: 'this way up', pos: [0, 47.9, 1.7], w: 11, h: 3, bg: C.cream, ink: C.plum });
  // counter, with the things that live on counters
  add(108, 1.6, 63, 0, 13.2, -10, '#f6e6cb', 'glaze'); add(108.4, .5, 63.4, 0, 12.6, -10, C.brass, 'brass'); add(106, 12.4, 58, 0, 6.2, -11, '#8fd6c0'); dressKitchen(L, k, words); for (let i = 0; i < 7; i++) { k.deco(S.box(13.4, 10, .6, .2), { pos: [-45 + i * 15, 6.4, 18.2], color: '#c9f0e2', mat: 'glaze' }); k.deco(S.sphere(.7), { pos: [-40 + i * 15, 8, 18.9], color: C.brass, mat: 'brass' }); }
  L.set('kettle', k, { pos: [26, 14, 6], scale: 4.6, turn: -.5 }); L.set('toaster', k, { pos: [44, 14, -6], scale: 4.4, turn: -.8 }); L.set('teapot', k, { pos: [-46, 14, 4], scale: 4, turn: .6 }); L.set('teacup', k, { pos: [-14, 14, 14], scale: 2.4 }); L.set('jamjar', k, { pos: [12, 14, -12], scale: 3.4 }); L.set('peppermill', k, { pos: [40, 14, 14], scale: 4 });
  // A tea towel laid out like a carpet, from where people drop in to the foot of the books; and what baking leaves behind.
  const towel = (x, z, w, d, turn, cols) => { const c = Math.cos(turn), n = Math.sin(turn), put = (u, v, W, D, color, y) => k.deco(new L.THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), { pos: [x + u * c + v * n, y, z - u * n + v * c], rot: [0, turn, 0], color, mat: 'cloth', shadow: false }); put(0, 0, w, d, cols[0], 14.03); for (const e of [-1, 1]) for (const [o, t] of [[1, .7], [2, .25]]) { put(0, e * (d / 2 - o), w, t, cols[1], 14.05); put(e * (w / 2 - o), 0, t, d, cols[1], 14.06); } for (let i = 0; i < 40; i++) put((i % 2 ? 1 : -1) * (w / 2 + .3), (Math.floor(i / 2) - 9.5) * d / 20, .6, .12, cols[0], 14.04); };
  towel(-8, 6, 24, 8, -.2, ['#ffffff', '#d8455c']); towel(33, -8, 15, 11, .5, ['#f7e9c8', '#2fb3a4']); for (const [x, z, s] of [[-13, -8, 3.2], [-9.5, -10, 3.2], [-11, -9, 0]]) if (s) L.set('sugarcube', k, { pos: [x, 14, z], scale: s, turn: x }); L.set('butter', k, { pos: [10, 14, 8], scale: 3, turn: .4 }); L.set('cookie', k, { pos: [-1, 14, -5], scale: 4, turn: 1 }); L.set('rollingpin', k, { pos: [16, 14, -2], scale: 3.4, turn: .9 });
  // table and chairs across the room
  add(52, 2, 30, 0, 20, 58, '#b8743a', 'wood', .8); for (const x of [-22, 22]) for (const z of [47, 69]) add(3, 19, 3, x, 9.5, z, '#9d5a36', 'wood', .6); L.set('plate', k, { pos: [-10, 21, 56], scale: 3 }); L.set('candle', k, { pos: [4, 21, 60], scale: 4 }); L.set('eggcup', k, { pos: [14, 21, 54], scale: 3, egg: true }); L.set('chandelier', k, { pos: [0, 60, 52], scale: 6 });
  // Cookery books make a stair, and a whisk does the rest: up to the top of the cupboard.
  [[-24, 9, 3, 0], [-30, 8, 3, -1], [-36, 7.4, 3, 1]].forEach(([x, w, h, z], i) => { for (let j = 0; j <= i; j++) { add(w, h * .72, 11, x, 14 + h * j + h * .4, z, ['#c8536b', '#2fb3a4', '#e8913c'][(i + j) % 3], 'cloth'); k.deco(S.box(w - .5, h * .5, 11.2, .1), { pos: [x, 14 + h * j + h * .4, z], color: C.cream, mat: 'toy' }); } });
  const top = 46.1, wh = L.whisk(at(-36, 24, 1), at(0, top + 1, -8), { arc: .3 }); L.ladle(0, at(0, top + 1, -24)); L.check(at(-6, 15, 8)); L.buttons([...L.line(at(-9, 15, 6), at(-18, 15, 3), 6), at(-24, 18, 0), at(-30, 21, -1), ...L.line(at(0, top + 1, -10), at(0, top + 1, -20), 6)]);
  // What always ends up on top of a cupboard.
  for (const [kind, x, z, size, turn] of [['trophy', -9, -30, 3, .4], ['globe', 10, -32, 3, 0], ['teapot', -11, -12, 2.4, 1], ['stockpot', 11, -18, 2.6, 0], ['candle', -5, -34, 3, 0], ['candle', 5, -34, 3, 0], ['cookie', 6, -10, 2.6, .5]]) L.set(kind, k, { pos: [x, top, z], scale: size, turn }); L.prop('trunk', at(-11, top + 1, -22), { buttons: 12 }); L.enemy('bunny', at(8, top + 1, -25)); L.enemy('bunny', at(-7, top + 1, -27));
  const back = { whisk: at(-36, 23, 1), top: at(0, top + .2, -24) };
  words.add(k, { text: 'TOP SHELF', small: 'do not lose anything up here', pos: [0, top + 5.4, -36], w: 12, h: 4.6, bg: C.cream, ink: C.plum }); for (const x of [-5, 5]) k.deco(S.cyl(.2, 6), { pos: [x, top + 2.6, -36.3], color: C.brass, mat: 'brass' });
  let told = false; L.near(at(0, top + 3, -10), 9, g => { if (!told && g.p.pos.y < 37) { told = true; g.say('The top of the pantry. You have been standing on the other side of this all day.'); } }, { again: true }); // not from the inside, which is only a shelf's thickness away L.near(at(0, 14, 8), 14, g => g.say('Ah. The kitchen was the right way up. It was only the pantry. And you.'));
  L.cam(S.box(100, 28, 60), at(0, 30, -2), { dist: 13, pitch: .4, fov: 62 });
  L.actor(() => { L.G.space.step(0); const extras = [wh.actor]; const show = v => { k.setEnabled(v); }; if (new URLSearchParams(location.search).has('kitchen')) return; show(false); extras.forEach(e => e && e.setOn(false)); door.onOpen = () => { show(true); extras.forEach(e => e.setOn(true)); reveal(G, THREE); }; });
  return back;
}
// Everything else a kitchen has. None of it is upside down.
function dressKitchen(L, k, words) {
  const { S } = L, deco = (shape, pos, color, mat = 'glaze', rot) => k.deco(shape, { pos, color, mat, rot });
  // tiles behind the counter, and a rail of pans
  for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { const x = -52 + i * 4.16; if (Math.abs(x) < 17 && j > 2) continue; deco(S.box(3.9, 3.9, .3, .1), [x, 16.2 + j * 4.1, -40.8], (i + j) % 2 ? '#a9e2cf' : '#fff6e6'); }
  for (const s of [-1, 1]) { deco(S.cyl(.3, 30), [s * 36, 38, -39], C.brass, 'brass', [0, 0, Math.PI / 2]); for (let i = 0; i < 4; i++) { const x = s * 36 - 10 + i * 6.6; deco(S.torus(.7, .16), [x, 37.2, -39], C.brass, 'brass', [Math.PI / 2, 0, 0]); deco(S.box(.6, 6, .3, .1), [x, 33.6, -39], '#5b3a34', 'metal'); deco(S.cyl(2.3 + i % 3 * .4, .9, .2), [x, 28.6, -39], ['#c9683c', '#e8b04a', '#c8536b', '#2fb3a4'][i], 'metal', [Math.PI / 2, 0, 0]); } deco(S.box(30, 1, 7, .3), [s * 36, 44, -38], C.shelf, 'wood'); }
  for (let i = 0; i < 6; i++) { L.set(['plate', 'teapot', 'jar', 'teacup', 'kettle', 'jar'][i], k, { pos: [24 + i * 4.6, 44.5, -38], scale: [1, 1.5, 2, 1.5, 1.6, 2.2][i] }); L.set(['jar', 'jamjar', 'saltshaker', 'jar', 'peppermill', 'eggcup'][i], k, { pos: [-48 + i * 4.6, 44.5, -38], scale: [2.2, 2, 2.4, 2.4, 2.2, 1.6][i] }); }
  // stove with something on the go, a rug, a clock, curtains
  k.add(S.box(20, 15.4, 24, .6), { pos: [-43, 7.7, 34], color: '#c8536b', mat: 'glaze' }); deco(S.box(14, 8, .5, .3), [-32.9, 7, 34], '#4a2438', 'glass', [0, Math.PI / 2, 0]); for (const [x, z] of [[-47, 29], [-39, 29], [-47, 39], [-39, 39]]) deco(S.torus(2.6, .4), [x, 15.6, z], '#4a3540', 'metal'); L.set('stockpot', k, { pos: [-43, 15.7, 38], scale: 4.4, fill: .8 }); L.set('fryingpan', k, { pos: [-43, 15.7, 28], scale: 3, egg: true });
  L.set('rug', k, { pos: [0, .1, 40], scale: 9 }); L.set('clock', k, { pos: [46, 0, 66], scale: 8, turn: -2.2 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) deco(S.cyl(1.7, 36), [s * (24 + i * 2.6), 36, 85.4], i % 2 ? '#c8536b' : '#e0707e', 'cloth'); deco(S.cyl(.6, 72), [0, 54.6, 85], C.brass, 'brass', [0, 0, Math.PI / 2]);
  for (const [x, z] of [[-14, 78], [14, 78], [0, 38]]) L.set('chair', k, { pos: [x, 0, z], scale: 11, turn: z > 60 ? Math.PI : 0 });
  words.add(k, { text: 'HOME SWEET\nHOME', small: 'please mind the gravity', pos: [-54.3, 38, 34], rot: [0, Math.PI / 2, 0], w: 16, h: 8 }); L.G.view.lamps?.add({ pos: [0, 44, 52], body: k, color: '#ffd9a0', radius: 40, power: 1, halo: 0 }); L.G.view.lamps?.add({ pos: [0, 34, 14], body: k, color: '#ffe6c0', radius: 30, power: .8, halo: 0 });
}
// What to do next, room by room, for the light and the goose to help with.
function guide(L, { jelly, timer, wheel, door, end }) {
  const { G } = L, up = [0, -1, 0], pos = () => G.p.pos, inJars = p => p.x > 9 && p.z > 60 && p.z < 86, w = (a, r, y) => () => wheel.body.toWorld(wheel.on(a, r, y)), S6 = wheel.SIX;
  const now = () => {
    const p = pos(), z = p.z, over = G.p.flipped; if (door.open && z > 340) return p.y < 37.6 ? 'top' : z < 392.5 && p.y < 53 ? 'out' : 'books';
    if (z < 134) { if (inJars(p)) return G.had(1) || !G.actors.some(a => a.index === 1 && !a.dead) ? 'leave' : over ? 'jarsUp' : 'jars'; if (over) return z < 68 ? 'down1' : z < 100 ? 'down2' : 'down3'; return z < 30 ? null : z < 46 ? 'up1' : z < 80.5 ? 'cereal' : z < 105 ? 'gap' : 'vault'; }
    if (z < 193 && p.x > 14.5) { if (G.had(2)) return null; return { dent: 'sugar', sugar: 'ball', ball: 'cake', cake: 'prize' }[jelly.now]; }
    if (z < 178) return over ? 'jamDown' : z < 147 ? 'jam' : z < 168 ? 'wade' : 'slot'; if (z < 197) return null;
    if (z < 216.5) return timer.turning ? null : timer.half ? 'sand1' : 'ring1'; if (z < 239.5) return timer.turning ? null : 'sand2'; if (z < 258) return 'ice1'; if (z < 275) return 'ice2'; if (z < 292) return 'ice3';
    if (z < 341 && p.y < 38) { const l = wheel.body.toLocal(p, tmp ||= new L.THREE.Vector3()), r = Math.hypot(l.x, l.z); if (r > 16.3) return 'spice'; const i = ((Math.round(Math.atan2(l.z, l.x) / S6) % 6) + 6) % 6; return 'slice' + i; }
    if (z < 354) return null; return !door.rung[0] ? 'bolt0' : !door.rung[1] ? 'bolt1' : !door.rung[2] ? 'bolt2' : null;
  }; let tmp; const dir = new L.THREE.Vector3(), to = (x, z) => wheel.body.dirToWorld(dir.set(x, 0, z)).toArray(); // sideways, as seen from the turning carousel
  const job = (at, wait, say, o) => ({ at, wait, say, ...o });
  coach(L, { now, color: '#a6ffe6', jobs: {
    up1: job([0, 0, 42], 3, [[16, 'The next floor is on the ceiling. Stand under it and slap the world over. {tool}']], { size: 1.6 }), down1: job([0, 12, 65.4], 3, [[20, 'Back down again. There is a floor over your head. Well. Under it.']], { up }),
    cereal: job([1, 0, 78], 6, [[16, 'The cereal does not quite reach the ceiling. You could.']]), down2: job([1, 12, 87], 4, [[18, 'More cereal. Same trick, other way up.']], { up }),
    gap: job([0, 0, 103], 5, [[14, 'Run, jump, and flip in the air with {tool}. The shelf up there will catch you.']]), down3: job([0, 12, 113.4], 3, [], { up }), vault: job([0, 0, 133], 6, []),
    jars: job([20, 0, 84], 14, [[30, 'No way in from the floor. The big jar has no lid, though. Think upwards.']]), jarsUp: job([20, 17, 79.6], 6, [[20, 'Drop into the big jar here. Then up into the middle one, then down into the little one.']], { up }), leave: job([3, 0, 79], 12, []),
    jam: job([0, 0, 145], 5, [[12, 'You could wade through the jam. Or you could walk on the ceiling like a sensible person.']]), jamDown: job([0, 14, 156.5], 3, [], { up }), wade: job([0, 0, 170], 5, []), slot: job([0, 1, 175.5], 3, [[12, 'Bounce on the jelly. The way out is that slot, halfway up the wall.']], { size: 1.5 }),
    sugar: job([20, .6, 149], 5, [[14, 'Ring a bell, and something lands on the jelly. Start with the one you can reach.']]), ball: job([43.4, 8, 153], 5, [[14, 'Now the jelly thinks it is a sugar lump. You can stand on it, and jump to the next bell.']]), cake: job([37, 13, 170.6], 5, [[14, 'Nice and bouncy. High enough for the third bell, I should think.'], [40, 'Fallen off? Ring for sugar again. It makes a good step.']]), prize: job([19.4, 19.7, 158], 4, [[14, 'It is very bouncy now. Drop on it from up here and aim for the top ledge.']]),
    ring1: job([0, 7.2, 200], 4, [[20, 'The bell under the egg timer. Give it a whack. {zap}']]), sand1: job(() => (G.p.ground?.body === timer.lifts[0] ? [0, 24, 215.4] : timer.lifts[0].group.position), 1, [[14, 'Stand on the sand and ride it to the window in the wall. Missed it? Ring again.']], { size: 2 }), sand2: job(() => (!timer.running ? [6, 7.8 + (timer.half % 2) * 32.4, 224] : G.p.ground?.body === timer.lifts[1] ? [0, 24, 238] : timer.lifts[1].group.position), 3, [[16, 'Another bell, more sand. The window to the ice box is in the middle.']], { size: 2 }),
    ice1: job([8, 33, 257], 99, [[16, 'Swim for the glowing hole. {jump} to rise, {dash} to sink.']]), ice2: job([-8, 15, 274], 99, [[24, 'The next hole is low down on the other side. {dash} to sink.']]), ice3: job([0, 28, 291], 99, [[24, 'The gold ring. Nearly out. Your nose has gone blue.']]),
    spice: job(w(0, 17.5, 0), 5, [[18, 'Wait for the doorway to come round, then walk in.']]), slice0: job(w(.36, 13.4, 0), 3, [[12, 'Through the glowing frame. Mind which way you fall.']]), slice1: job(w(1.36 * S6, 15.6, 9.6), 4, [[14, 'Out is down now. Look for the next glowing frame.']], { up: () => to(-Math.cos(1.36 * S6), -Math.sin(1.36 * S6)), tall: .12 }), slice2: job(w(2.36 * S6, 5.6, 12), 4, [], { up, tall: .12 }), slice3: job(w(3.3 * S6, 3.4, 2.4), 4, [], { up: () => to(Math.cos(3.3 * S6), Math.sin(3.3 * S6)), tall: .12 }), slice4: job(w(4.35 * S6, 13.4, 0), 4, [], { tall: .12 }), slice5: job(() => wheel.body.toWorld(wheel.top), 3, [[10, 'That ring is the lid of the pepper pot. Take a deep breath and jump in.']], { up, tall: .2, size: 1.8 }),
    bolt0: job([-8, 38, 372], 5, [[22, 'That bell is in a jar with no lid. Try dropping in from above.']]), bolt1: job([9, 52, 379], 5, [[18, 'Behind the fence on the ceiling. Bells like to feel secure.']], { up }), bolt2: job([12.6, 45.3, 386], 5, [[18, 'Up on that ledge. The jelly will help.']]), out: job([0, 38, 391], 5, []),
    books: job(end.whisk, 4, [[14, 'Up the cookery books. There is a whisk on the top one. {use}']], { up, size: 1.6 }), top: job(end.top, 6, [], { up }),
  } });
}
// The camera stands in the kitchen, as a cook would, and sees the pantry door swing open the wrong way up.
function reveal(G, THREE) {
  const V = (...a) => new THREE.Vector3(...a), was = G.p.mode; G.p.mode = 'hold'; G.p.inv = 7;
  G.cam.cut({ pos: t => V(26 - t * 2.4, 44, 448 - t * 3), look: () => V(0, 45, 392), up: V(0, -1, 0), fov: 50, time: 6.4, blend: .9, done: () => { G.p.mode = was === 'hold' ? 'walk' : was; } }); G.after(1.8, () => G.say('Oh. Oh dear. Nobody tell the kitchen.'));
}
