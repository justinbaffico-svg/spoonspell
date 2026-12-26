// Set dressing for Soup Within Soup: what makes the three kitchens lived in, mossy, or half dreamed.
import * as THREE from '../../../vendor/three.module.min.js';
import { K, letter } from './soupbits.js';
import { POT, TABLE, THEMES } from './soupkitchen.js';
const TAU = Math.PI * 2;
// A squashed ball with few triangles, for the many soft shapes nobody stands on.
export const lump = (x, y, z) => new THREE.SphereGeometry(1, 22, 12).scale(x, y, z);

// The top kitchen. big: the room itself. Otherwise the small and giant copies, which skip what nobody will notice.
export function dressTop(L, body, kind) {
  const S = L.S, real = kind === 'real', put = (name, o) => L.set(name, body, { solid: real, ...o });
  put('jar', { pos: [-6.2, 10, -23.6], scale: 2.2, fill: 'pasta', seed: 3 }); put('toaster', { pos: [21.4, 10, -23.8], scale: 1.9, turn: -.2, seed: 5 }); put('jar', { pos: [16.2, 10, -24.2], scale: 1.7, fill: 'pickles', seed: 8 });
  // The egg waits on a little hanging tray, right on the edge.
  body.deco(L.S.cyl(1.7, .3, .1), { pos: [8.7, 29.5, -12.4], color: '#ffd36b', mat: 'brass' }); for (const [x, z] of [[-1.5, 0], [1.2, -1.1], [1.2, 1.1]]) body.deco(L.S.cyl(.07, 14), { pos: [8.7 + x, 36.5, -12.4 + z], color: '#ffd36b', mat: 'brass' });
  if (kind === 'sky') return;
  put('teacup', { pos: [9.3, TABLE.y, 17.6], scale: 1.5, turn: 2.4, fill: .8 }); put('cookie', { pos: [-7.6, TABLE.y, 19], scale: 1.4 }); put('jamjar', { pos: [10, TABLE.y, 5.6], scale: 1.6, face: true, turn: -.5 });
  if (!real) return;
  put('plate', { pos: [-5.5, TABLE.y, 17.6], scale: .9 }); put('clock', { pos: [23, 26.5, -26], scale: 2.4, kind: 'face', solid: false }); put('peppermill', { pos: [26, 18.6, 9.6], scale: 1.5, solid: false }); put('jar', { pos: [26.2, 18.6, 1.4], scale: 1.4, fill: 'sweets', solid: false });
  // Basil and small tomatoes afloat on the flood.
  for (let i = 0; i < 26; i++) { const x = -22 + L.rnd() * 48, z = -7 + L.rnd() * 30; if (Math.abs(x - TABLE.x) < 12.5 && Math.abs(z - TABLE.z) < 10.5) continue; if (i % 3) leaf(L, body, [x, .98, z], .8 + L.rnd() * .7, L.rnd() * TAU); else { body.deco(S.sphere(1 + L.rnd() * .5), { pos: [x, .7, z], color: '#ff5a36', mat: 'glaze' }); leaf(L, body, [x, 1.9, z], .35, L.rnd() * TAU); } }
}
export function leaf(L, body, pos, size, turn, color = '#5fae4a') { const g = new THREE.SphereGeometry(1, 14, 8).scale(1, .12, .5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * (1 - .55 * Math.max(0, x))); p.setY(i, p.getY(i) + x * x * .16 - Math.abs(p.getZ(i)) * -.25); } g.computeVertexNormals(); body.deco(g, { pos, rot: [0, turn, 0], scale: size, color, mat: 'glaze' }); }

// The pea kitchen has been left to grow. Moss, planted carrots, pea pods, a chair that has given up.
export function dressPea(L, body) {
  const S = L.S, moss = ['#6f9a3f', '#86b04a', '#557f3a'], put = (name, o) => L.set(name, body, o);
  const mound = (x, y, z, r, solid = false) => { const s = S.egg(r, r * .34, r * .85); solid ? body.add(s, { pos: [x, y, z], color: L.pick(moss), mat: 'cloth' }) : body.deco(lump(r, r * .34, r * .85), { pos: [x, y, z], color: L.pick(moss), mat: 'cloth' }); };
  for (const [x, z, r] of [[-20, 6, 4.4], [18, -4, 3.8], [24, 17, 4], [-16, 21, 3.6], [6, 21, 3], [-22, -18, 4.6], [-13, -14, 3.4]]) mound(x, .1, z, r, true);
  for (let i = 0; i < 44; i++) { const n = i / 44 * TAU, x = 2 + Math.max(-26, Math.min(26, Math.cos(n) * 38)), z = -1 + Math.max(-25, Math.min(25, Math.sin(n) * 38)); mound(x, -.35 - L.rnd() * .5, z, 1.6 + L.rnd() * 1.6); if (i % 3 === 0) { const h = 2.5 + L.rnd() * 5; body.deco(S.capsule(.35, h), { pos: [x * 1.008, -h / 2 - .4, z * 1.012], color: L.pick(moss), mat: 'cloth' }); } }
  put('carrot', { pos: [-20.5, 0, 14], scale: 2.6, stand: true, seed: 2 }); put('carrot', { pos: [23, 0, -3], scale: 2.1, stand: true, seed: 4 }); put('carrot', { pos: [-8, 0, 19], scale: 1.6, stand: true, seed: 6 }); put('pea', { pos: [15, 0, 20], scale: 3.4, face: true, turn: .4 }); put('pea', { pos: [18.2, 0, 21], scale: 2, face: true, turn: -.3 }); put('pea', { pos: [-22, 0, -6], scale: 2.6, face: true, turn: 1.2 });
  put('chair', { pos: [14.6, 1.9, 9.5], up: [.2, .1, 1], turn: .6, scale: 3.2, seed: 9 }); put('cheese', { pos: [-15.5, 0, -8.5], scale: 2.3, turn: .8 }); put('butter', { pos: [22.6, 10, -13], scale: 1.8, turn: 1.4 }); put('kettle', { pos: [24, 10, -22], scale: 2, face: true, turn: -.4 }); put('jar', { pos: [-6, 10, -23.6], scale: 2.1, fill: 'pickles' });
  for (const [x, z, s, t] of [[-13, 12, 2, .4], [9, 5, 1.6, 2], [20, 10, 1.8, 4], [-3, 17, 1.3, 5], [3, 12, 1.2, 1], [-23, 22, 2.2, 3]]) { leaf(L, body, [x, .35, z], s, t, '#8fd06a'); leaf(L, body, [x + s * .5, .5, z + s * .4], s * .8, t + 2.2, '#77bd58'); }
}

// The bottom kitchen is mostly asleep: things have drifted off, and the dark enamel is flecked like a night sky.
export function dressDream(L, body) {
  const S = L.S, put = (name, o) => L.set(name, body, { solid: false, ...o }), R = POT.r * K;
  for (let i = 0; i < 190; i++) { const n = L.rnd() * TAU, y = -1 + L.rnd() * 14, s = .06 + L.rnd() ** 3 * .32; body.deco(new THREE.SphereGeometry(s, 8, 6), { pos: [Math.cos(n) * (R - .1), y, Math.sin(n) * (R - .1)], color: i % 5 ? '#fff0cf' : '#ffc561', mat: 'glow', shadow: false }); }
  for (const [x, z] of [[-3, 21], [7, 21], [-3, 12], [16, 12], [24, 3], [2, -7], [24, 21], [-21, 20], [-21, -6]]) put('candle', { pos: [x, 0, z], scale: 1.5, solid: true }); for (const x of [-6.5, 21, 26]) put('candle', { pos: [x, 10, -22.5], scale: 1.7 });
  put('chair', { pos: [18, 7, 6], up: [.5, 1, .3], turn: .5, scale: 2.6 }); put('teacup', { pos: [12, 11.5, 13], up: [-.6, 1, .2], scale: 2.1 }); put('clock', { pos: [24, 14, -4], up: [.3, 1, -.2], turn: -.8, scale: 1.8, kind: 'face' }); put('teapot', { pos: [-24, 13, 14], up: [.4, 1, .5], turn: 2, scale: 2.4 }); put('bookcase', { pos: [-27, 5, -14], up: [.35, 1, 0], turn: 1.2, scale: 3 }); put('spoon', { pos: [8, 17, 2], up: [.5, 1, .5], scale: 2.4 }); put('cookie', { pos: [-14, 18, 16], up: [1, 1, .4], scale: 3 });
  // Loose floor tiles that have floated off, and stray letters.
  for (let i = 0; i < 16; i++) { const n = i / 16 * TAU + .2, r = 41 + L.rnd() * 9; body.deco(S.box(3.9, .5, 3.9, .1), { pos: [Math.cos(n) * r, 1 + L.rnd() * 11, Math.sin(n) * r], rot: [L.rnd(), L.rnd() * 3, L.rnd()], color: THEMES.alphabet.tile[i % 3], mat: 'glaze' }); }
  'SNOREHUMZZZGOOSE'.split('').forEach((c, i) => { const n = i / 16 * TAU + .5, r = 27 + L.rnd() * 26; if (Math.cos(n) * r > -8 && Math.cos(n) * r < 8 && Math.sin(n) > 0) return; body.deco(letter(c), { pos: [Math.cos(n) * r, 4 + L.rnd() * 12, Math.sin(n) * r], rot: [L.rnd() - .5, L.rnd() * 6, L.rnd() - .5], scale: 1.6 + L.rnd() * 1.4, color: '#ffb84a', mat: 'glow' }); });
}

// The ice shows its cracks, some drifted sugar snow, and a few letters that were not quick enough. y: top of the ice.
export function dressIce(L, body, y) {
  const S = L.S; for (let i = 0; i < 34; i++) { let n = L.rnd() * TAU, r = 34 + L.rnd() * 24, x = Math.cos(n) * r, z = Math.sin(n) * r, turn = L.rnd() * TAU; for (let k = 0; k < 4; k++) { const len = 2 + L.rnd() * 4, X = x + Math.cos(turn) * len, Z = z + Math.sin(turn) * len; if (Math.hypot(X, Z) > 59) break; body.deco(S.box(len + .1, .03, .1 + L.rnd() * .16, .01), { pos: [(x + X) / 2, y + .015, (z + Z) / 2], rot: [0, -turn, 0], color: '#f4fbff', mat: 'glow', shadow: false }); x = X; z = Z; turn += (L.rnd() - .5) * 1.8; } }
  for (let i = 0; i < 30; i++) { const n = L.rnd() * TAU, r = 47 + L.rnd() * 12, k = 1.4 + L.rnd() * 3; body.deco(lump(k, .28 + L.rnd() * .35, k * .7), { pos: [Math.cos(n) * r, y, Math.sin(n) * r], color: '#eef4ff', mat: 'cloth' }); }
  'OOPSBRRCOLDFEETNAPKINLUMP'.split('').forEach((c, i) => { const n = i * 2.4 + .3, r = 31 + (i * 7.3) % 26; if (Math.abs(Math.sin(n) * r + 1) < 26 && Math.abs(Math.cos(n) * r - 2) < 27) return; body.deco(letter(c, .1), { pos: [Math.cos(n) * r, y - .1, Math.sin(n) * r], rot: [-Math.PI / 2, 0, L.rnd() * TAU], scale: 3 + L.rnd() * 2, color: '#e08a2c', mat: 'glaze' }); });
}
