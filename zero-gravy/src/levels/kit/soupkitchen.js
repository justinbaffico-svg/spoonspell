// The one kitchen that keeps turning up in Soup Within Soup. Every part is drawn by the same function at every
// size: the real room, the doll's house on the table and the giant copy in the sky of the layer below.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { K } from './soupbits.js';

// Shared floor plan, in room metres. North is -Z. The floor is y = 0.
export const POT = { x: 9, y: 10, z: -17, r: 5, h: 7, rim: 17, wall: .45 };
export const RIM_UP = 14;                     // the pot's rim stands this far above the floor of the kitchen inside it
export const INSIDE = POT.rim - RIM_UP / K;   // room height that matches y = 0 one layer down
export const ROOM = { x0: -24, x1: 28, z0: -26, z1: 24 };
export const COUNTER = { x0: -8, x1: 28, z0: -26, z1: -9, y: 10 };
export const TABLE = { x: 1, y: 4, z: 12, w: 22, d: 18 };
export const SCALE = { x: 25, zN: -17, zS: -4, z: -10.5, y: 21, half: 6.5, hang: 8, low: 10.4, high: 15.4 };
export const SHELF = { x: 24.5, y: 18.6, z: 5, w: 7, d: 12 };

export const THEMES = {
  tomato: { wall: '#8fc3cf', tile: ['#fff6e4', '#ffd98a', '#4f9fb4'], wood: '#c77c42', top: '#ffe9c4', cloth: ['#fff6e6', '#5fb0c4'], woodDark: '#8f4f2c', front: '#2b8c8a', frontDark: '#1f6a6c', floor: '#3f6f8a', metal: '#ffe0a0', oven: '#4a2a35', pot: '#d63c2e', potIn: '#fff0d6', trim: '#ffd36b', spoon: '#d99a56', band: '#d63c2e', bulb: '#ffd98a', shade: '#2b8c8a' },
  pea: { wall: '#b9cf86', tile: ['#f0efc4', '#a9cf86', '#5fa88c'], check: '#dfe6b4', wood: '#8d7040', woodDark: '#5b4a2c', front: '#5d8a4a', frontDark: '#3f6a3c', floor: '#3f7f78', metal: '#e6d68e', oven: '#2f4636', pot: '#1f7a72', potIn: '#27305e', trim: '#ffe08a', spoon: '#c9a566', band: '#1f7a72', bulb: '#f4ffb0', shade: '#c8794a' },
  alphabet: { wall: '#3a2f6b', tile: ['#4c3f86', '#352b66', '#6a4f94'], wood: '#5a3f63', woodDark: '#3a2848', front: '#3f3a7c', frontDark: '#2b2860', floor: '#2e2756', metal: '#a08fd0', oven: '#17122f', pot: '#4b3a8e', potIn: '#17122f', trim: '#ffc561', spoon: '#8b6a94', band: '#ffc561', bulb: '#ffd48a', shade: '#6a4f94' },
};

// kind: 'real' is solid, 'mini' keeps only the big blocks solid, 'sky' is all show.
export function painter(body, T, kind) {
  const plain = kind === 'mini'; // the fine grain of the big materials looks like gravel at this size
  const P = (shape, pos, color, o = {}) => { if (plain && o.mat !== 'glow' && o.mat !== 'brass' && o.mat !== 'glass') o = { ...o, mat: 'toy' }; const solid = kind === 'real' ? !o.soft : kind === 'mini' ? !!o.block : false; return solid ? body.add(shape, { pos, color, ...o }) : body.deco(shape, { pos, color, shadow: kind !== 'sky', ...o }); };
  P.T = T; P.kind = kind; P.body = body; return P;
}

export function floor(P, o = {}) {
  const T = P.T; P(S.box(52, 2, 50, .3), [2, -1, -1], T.floor, { mat: 'stone', block: true }); if (P.kind === 'real' || o.tiles) for (let x = 0; x < 13; x++) for (let z = 0; z < 12; z++) if ((x + z) % 2) P(S.box(3.9, .1, 3.9, .04), [-22 + x * 4, .02, -23.5 + z * 4.1], T.check || T.tile[2], { soft: true, mat: 'glaze' });
}
export function counter(P) {
  const T = P.T, c = COUNTER, w = c.x1 - c.x0, d = c.z1 - c.z0, x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2;
  P(S.box(w, 9.2, d - .6, .2), [x, 4.6, z - .3], T.front, { block: true }); P(S.box(w + .8, .9, d + .3, .35), [x, 9.55, z], T.top || T.wood, { mat: 'wood', block: true });
  if (P.kind === 'real') P(S.capsule(.17, 23.4), [16.2, 10.42, c.z1 + .1], T.trim, { rot: [0, 0, Math.PI / 2], mat: 'brass', cam: false }); if (P.kind === 'real') for (let i = 0; i < 6; i++) P(S.cyl(.1, .5), [5 + i * 4.5, 10.2, c.z1 + .1], T.trim, { mat: 'brass', soft: true }); // a rail where people would otherwise stroll off
  // Cupboard doors with fat brass knobs, leaving room for the oven.
  for (const [cx, cw] of [[-4.7, 5.6], [1.2, 5.2], [17.2, 5.4], [23.4, 6]]) { P(S.box(cw, 7.4, .5, .25), [cx, 4.7, -9.25], T.front, { soft: true }); P(S.box(cw - 1.6, 5.8, .3, .2), [cx, 4.7, -9], T.frontDark, { soft: true }); P(S.sphere(.42), [cx + cw / 2 - .75, 5.6, -8.75], T.trim, { soft: true, mat: 'brass' }); }
}
export function cooker(P) {
  const T = P.T, x = POT.x; P(S.box(10.4, 9, .7, .3), [x, 4.6, -9.1], T.metal, { soft: true, mat: 'metal' }); P(S.box(7.6, 3.9, .4, .4), [x, 3, -8.75], T.oven, { soft: true, mat: 'glaze' }); P(S.capsule(.28, 6.6), [x, 5.5, -8.3], T.trim, { rot: [0, 0, Math.PI / 2], soft: true, mat: 'brass' });
  P(S.cyl(6.6, .3, .12), [x, 10.05, POT.z], T.oven, { mat: 'metal' }); for (let i = 0; i < 6; i++) P(S.box(2.2, .24, .5, .1), [x + Math.cos(i * 1.047) * 5.4, 10.25, POT.z + Math.sin(i * 1.047) * 5.4], '#2a2430', { rot: [0, -i * 1.047, 0], soft: true, mat: 'metal' });
}
// North wall with a tall garden doorway on the left, a band of tiles and the rail of utensils.
export function northWall(P, o = {}) {
  const T = P.T, top = o.top ?? 34, z = -26.8; P(S.box(38.6, top + 2, 1.6, .3), [9.4, top / 2 - 1, z], T.wall); if (!o.ruin) { P(S.box(14.6, 9, 1.6, .3), [-17, 29.5, z], T.wall); P(S.box(1.4, 27, 2.2, .3), [-10, 13, z], T.woodDark, { mat: 'wood' }); P(S.box(1.4, 27, 2.2, .3), [-23.6, 13, z], T.woodDark, { mat: 'wood' }); P(S.box(15.4, 1.6, 2.4, .3), [-17, 25.6, z], T.woodDark, { mat: 'wood' }); }
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) if (!o.ruin || (i * 7 + j * 5) % 4) P(S.box(2.9, 2.9, .3, .14), [-7.9 + i * 3.02, 11.8 + j * 3.02, z + .9], T.tile[(i + j) % 3], { soft: true, mat: 'glaze' });
}
export function eastWall(P, top = 34) { P(S.box(1.6, top + 2, 51, .3), [28.8, top / 2 - 1, -1], P.T.wall); }
export function lowWalls(P) { const T = P.T; P(S.box(1.6, 4.6, 51, .5), [-24.8, 1.3, -1], T.woodDark, { mat: 'wood', cam: false }); P(S.box(54, 4.6, 1.6, .5), [2, 1.3, 24.8], T.woodDark, { mat: 'wood', cam: false }); }

// The spoon. The same one hangs in every kitchen: twelve metres long at room size, with a painted band and a nibble out of it.
export function spoon(P, pos, rot, o = {}) {
  const T = P.T, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), put = (s, p, c, x = {}) => P(s, new THREE.Vector3(...p).applyQuaternion(q).add(new THREE.Vector3(...pos)), c, { rot: q, mat: 'wood', soft: true, ...o, ...x });
  put(S.box(.62, 8.6, .4, .18), [0, 4.3, 0], T.spoon); put(S.egg(1.35, 1.9, .38), [0, -1.4, 0], T.spoon); put(S.egg(1, 1.45, .3), [0, -1.4, .16], T.woodDark, { soft: true }); put(S.box(.7, .5, .48, .1), [0, 6.6, 0], T.band, { mat: 'glaze' }); put(S.box(.7, .5, .48, .1), [0, 7.6, 0], T.trim, { mat: 'glaze' });
}
export function rail(P) {
  const T = P.T, z = -25.2, y = 30; P(S.capsule(.22, 33), [9, y, z], T.trim, { rot: [0, 0, Math.PI / 2], soft: true, mat: 'brass' }); const hook = x => P(S.torus(.42, .1), [x, y - .4, z], T.trim, { rot: [Math.PI / 2, 0, 0], soft: true, mat: 'brass' });
  hook(-4); spoon(P, [-4, 21, z], [0, 0, .04]);
  hook(3); P(S.box(.5, 8, .28, .12), [3, 25.4, z], T.metal, { soft: true, mat: 'metal' }); P(S.bowl(1.9, .2, .2), [3, 20.8, z + .5], T.metal, { rot: [.5, 0, 0], soft: true, mat: 'metal' }); // soup ladle
  hook(11.5); P(S.box(.5, 6.5, .28, .12), [11.5, 26, z], T.metal, { soft: true, mat: 'metal' }); for (let i = 0; i < 4; i++) P(S.box(.26, 3.4, .22, .08), [10.7 + i * .53, 20.4, z], T.metal, { soft: true, mat: 'metal' }); P(S.box(2.1, .8, .26, .1), [11.5, 22.5, z], T.metal, { soft: true, mat: 'metal' }); // fork
  hook(24); P(S.capsule(.34, 4), [24, 26.8, z], T.band, { soft: true, mat: 'glaze' }); for (let i = 0; i < 4; i++) P(S.torus(1.25, .07), [24, 22.6, z], T.metal, { rot: [Math.PI / 2, 0, i * .785], soft: true, mat: 'metal' }); // whisk
}
export function lamp(P) {
  const T = P.T, x = 17, y = 22.5, z = -20; P(S.cyl(.12, 22), [x, y + 13, z], T.woodDark, { soft: true }); P(S.cone(3.6, .9, 2.6, .2), [x, y + 1.6, z], T.shade, { soft: true, mat: 'glaze' }); P(S.torus(3.5, .18), [x, y + .4, z], T.trim, { soft: true, mat: 'brass' }); P(S.sphere(1.5), [x, y, z], T.bulb, { soft: true, mat: 'glow' });
}
export function table(P) {
  const T = P.T, t = TABLE; P(S.box(t.w, .9, t.d, .3), [t.x, t.y - .45, t.z], T.wood, { mat: 'wood', block: true }); for (const i of [-1, 1]) for (const j of [-1, 1]) P(S.cone(.55, .95, 4, .1), [t.x + i * 9.6, 1.4, t.z + j * 7.6], T.woodDark, { mat: 'wood' });
  if (P.kind === 'mini' || !T.cloth) return;
  // An oilcloth with a check pattern: pale, so that the hero, the red soup and the doll's house all stand out on it.
  P(S.box(t.w + .3, .1, t.d + .3, .05), [t.x, t.y + .01, t.z], T.cloth[0], { mat: 'glaze', soft: true }); const w = 2, nx = t.w / w, nz = t.d / w;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j) % 2) P(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), [t.x - t.w / 2 + (i + .5) * w, t.y + .075, t.z - t.d / 2 + (j + .5) * w], T.cloth[1], { mat: 'glaze', soft: true });
  for (const s of [-1, 1]) { P(S.box(t.w + .4, .8, .12, .05), [t.x, t.y - .4, t.z + s * (t.d / 2 + .12)], T.band, { mat: 'cloth', soft: true }); P(S.box(.12, .8, t.d + .4, .05), [t.x + s * (t.w / 2 + .12), t.y - .4, t.z], T.band, { mat: 'cloth', soft: true }); }
}
export function shelf(P) { const T = P.T, s = SHELF; P(S.box(s.w, .8, s.d, .2), [s.x, s.y - .4, s.z], T.wood, { mat: 'wood', block: true }); for (const k of [-4, 4]) P(S.prism([[0, 0], [3, 3], [0, 3]].map(p => [-p[0], p[1]]), .5), [28, s.y - 3.8, s.z + k], T.trim, { mat: 'brass', soft: true }); }

// A cooking pot standing with its foot at the body's origin. o.solid walls, soup colour and level inside.
export function pot(P, o = {}) {
  const T = o.T || P.T, r = POT.r, w = POT.wall, h = POT.h, m = { mat: 'glaze', block: true, cam: false }; P(S.pipe(r, h, w), [0, h / 2, 0], T.pot, m); P(S.cyl(r + w, .9, .3), [0, .45, 0], T.pot, m); P(S.torus(r + w / 2, .3), [0, h, 0], T.trim, { mat: 'brass', cam: false });
  P.body.deco(S.flip(new THREE.CylinderGeometry(r - .02, r - .02, h - .3, 48, 1, true)), { pos: [0, h / 2 + .1, 0], color: T.potIn, mat: 'glaze' });
  for (const s of [-1, 1]) P(S.torus(1.1, .26), [s * (r + w + .75), h - 1.7, 0], T.trim, { soft: true, mat: 'brass' }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; P(S.sphere(.5), [Math.sin(a) * (r + w - .22), 3.4 + (i % 2) * 1.1, Math.cos(a) * (r + w - .22)], T.trim, { soft: true, mat: 'glaze' }); }
}

// Everything that never moves, for one kitchen.
export function kitchen(P, o = {}) {
  floor(P, o); counter(P); cooker(P); if (P.kind === 'mini' && !o.walls) { P(S.box(38.6, 3, 1.6, .3), [9.4, 1, -26.8], P.T.wall, { soft: true }); P(S.box(1.6, 3, 51, .3), [28.8, 1, -1], P.T.wall, { soft: true }); } else { northWall(P, o); if (o.east !== false) eastWall(P, o.eastTop); rail(P); }
  if (o.low !== false) lowWalls(P); if (o.table !== false) table(P); if (o.shelf !== false) shelf(P); if (o.lamp !== false && (P.kind !== 'mini' || o.walls)) lamp(P);
}

// The kitchen's weighing scale: only the post here, the beam and pans move.
export function scalePost(P) { const s = SCALE, T = P.T; P(S.cone(2.1, 1.3, .8, .2), [s.x, 10.4, s.z], T.band, { mat: 'glaze' }); P(S.cyl(.5, s.y - 10, .1), [s.x, (s.y + 10) / 2, s.z], T.trim, { mat: 'brass' }); P(S.sphere(.9), [s.x, s.y + .3, s.z], T.band, { mat: 'glaze', soft: true }); }

// The narrator, at whatever size is needed. Returns nothing; draw body and head on separate bodies so the head can turn.
export function gooseBody(P) {
  const w = '#fff8ea', o = { soft: true }; P(S.egg(2.3, 2.1, 3), [0, 3.2, 0], w, o); P(S.egg(.9, .8, 1.5), [0, 4.2, -2.7], w, { ...o, rot: [.6, 0, 0] }); for (const s of [-1, 1]) { P(S.egg(.5, 1.5, 2.2), [s * 2.05, 3.4, -.2], '#efe4d2', { ...o, rot: [.25, 0, s * .1] }); P(S.cyl(.22, 1.6), [s * .9, .9, .2], '#f08a2c', o); P(S.box(1.2, .25, 1.7, .1), [s * .9, .14, .6], '#f08a2c', o); }
}
export function gooseHead(P) { // origin at the base of the neck
  const w = '#fff8ea', o = { soft: true }; P(S.cone(.95, .6, 4.4, .3), [0, 2, .3], w, { ...o, rot: [.12, 0, 0] }); P(S.sphere(1.2), [0, 4.7, .75], w, o); P(S.cone(.75, .22, 1.9, .2), [0, 4.45, 2.5], '#f59a2e', { ...o, rot: [1.62, 0, 0] });
  for (const s of [-1, 1]) P(S.sphere(.24), [s * .72, 5.1, 1.6], '#241530', { ...o, mat: 'glaze' }); P(S.torus(.46, .07), [.78, 5.1, 1.75], '#ffcf5a', { ...o, rot: [1.45, .5, 0], mat: 'brass' }); P(S.cyl(1.25, .16), [0, 5.75, .6], '#2a2238', { ...o, rot: [-.1, 0, .08] }); P(S.cyl(.85, 1.5, .1), [0, 6.5, .55], '#2a2238', { ...o, rot: [-.1, 0, .08] }); P(S.cyl(.88, .32, .05), [0, 6, .58], P.T.band, { ...o, rot: [-.1, 0, .08] });
}
