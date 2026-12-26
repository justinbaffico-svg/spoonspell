// The Menu: a folded card the size of a street that opens out of the ship's spout, one course for every level so
// far, and curls up over your head until the last course hangs above the masts, upside down.
import * as THREE from '../../../vendor/three.module.min.js';
import { Strip, Fold, span, curl } from './fold.js';
const PI = Math.PI, N = 9, LEN = 16, W = 13;
export const COURSES = ['menu', 'breakfast', 'quad', 'stairs', 'spin', 'soup', 'pantry', 'drawer', 'gravy'];
const COLOR = { menu: '#fff3dc', breakfast: '#e0a35a', quad: '#7d8fc4', stairs: '#8f7bd0', spin: '#7fc4d2', soup: '#e2653e', pantry: '#d98ab0', drawer: '#a9b6cc', gravy: '#9a5a2c' }, MAT = { menu: 'chalk', breakfast: 'crumb', quad: 'stone', stairs: 'stone', spin: 'metal', soup: 'glaze', pantry: 'wood', drawer: 'metal', gravy: 'wood' };

export function menuStrip(L, pos) {
  const { S } = L, fold = new Fold(L, { time: 7.5, warn: .8 }), end = curl(() => 1, 2, 6, PI), shut = i => (i === 0 ? .55 : (i % 2 ? 1 : -1) * (PI - .34));
  const bend = i => { const k = span(fold.k, i * .085, i * .085 + .3), a = shut(i), z = end(i); return a + (z - a) * k; };
  const strip = new Strip(L, { pos, w: W, lens: Array(N).fill(LEN), bend, folds: [fold], thick: 1, tall: 12, side: 1.6, hinge: true, color: i => COLOR[COURSES[i]], mat: 'stone', name: 'menu', dress: (p, i) => dress(L, p, COURSES[i]) });
  for (const p of strip.plates) p.field.on = false; strip.fold = fold; strip.open = () => { fold.to(1); }; fold.onDone = () => { for (const p of strip.plates) p.field.on = true; strip.ready?.(); }; void S; return strip;
}
// Each course gets a gold border, its own ground, and two or three things everyone will recognise.
function dress(L, p, name) {
  const { S } = L, b = p.body, set = (n, x, z, o = {}) => L.set(n, b, { pos: [x, 0, z], ...o }); b.deco(S.box(W - .7, .12, LEN - .5, .04), { pos: [0, .02, LEN / 2], color: COLOR[name], mat: MAT[name] }); for (const s of [-1, 1]) b.deco(S.box(.3, .34, LEN - .3, .08), { pos: [s * (W / 2 - .2), .08, LEN / 2], color: '#ffc53d', mat: 'brass' });
  if (name === 'menu') { for (let i = 0; i < 5; i++) b.deco(S.box([8, 5.5, 6.5, 5, 7][i], .06, .32, .02), { pos: [0, .1, 3 + i * 2.2], color: i ? '#8a6a5a' : '#c8536b' }); }
  if (name === 'breakfast') { L.jelly(b, [0, 0, 5], { r: 1.8, power: 15, color: '#ffe27a' }); b.add(S.box(9, 2.2, 1.6, .3), { pos: [0, 1.1, 10], color: '#d79a4e', mat: 'crumb' }); set('toaster', -4.2, 3, { scale: 1.2, turn: .5 }); set('eggcup', 4.4, 3.4, { scale: 1.1 }); set('teacup', 4.4, 13.4, { scale: 1.1 }); }
  if (name === 'quad') { set('hedge', -4.4, 4); set('hedge', 4.4, 11); set('arch', 0, 8, { scale: 1 }); set('lamp', 4.8, 3); set('lamp', -4.8, 13); }
  if (name === 'stairs') { for (let i = 0; i < 4; i++) b.add(S.box(7, .7 * (i + 1), 1.5, .08), { pos: [0, .35 * (i + 1), 4 + i * 1.5], color: i % 2 ? '#b8a8f0' : '#9f8ce0', mat: 'stone' }); set('cabinet', -4.8, 12, { turn: .4 }); set('door', 4.6, 12.6, { turn: -.3 }); }
  if (name === 'spin') { for (let i = 0; i < 4; i++) b.add(S.cyl(.5, W - 1.4, .1), { pos: [0, .2, 2.6 + i * 3.6], rot: [0, 0, PI / 2], color: i % 2 ? '#e8f6fa' : '#4fb0c8', mat: 'metal' }); set('plate', -4, 8, { scale: 1.4 }); set('plate', 4, 4.6, { scale: 1.4 }); }
  if (name === 'soup') { set('stockpot', -4, 4, { scale: 1.1 }); set('saucepan', 4, 11.6, { scale: 1.2 }); L.jelly(b, [0, 0, 8], { r: 1.6, power: 14, color: '#ff9a4a' }); set('carrot', 3.4, 4, { scale: 1.3 }); }
  if (name === 'pantry') { for (const [x, z] of [[-4.4, 3], [4.4, 5], [-4.2, 9], [4.2, 13]]) set('jamjar', x, z, { scale: 1.3 }); b.add(S.box(8, 1.6, 1.2, .1), { pos: [0, .8, 8], color: '#c07a8c', mat: 'wood' }); }
  if (name === 'drawer') { for (const [n, x, z, t] of [['fork', -4.6, 4, .2], ['knife', 4.6, 6, 0], ['spoon', -4.6, 11, -.2], ['whiskbig', 4.6, 13, 0]]) set(n, x, z, n === 'whiskbig' ? { scale: 1.3 } : { scale: 1.7, turn: t, stand: true }); }
}
