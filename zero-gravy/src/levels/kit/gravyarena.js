// The last arena: a serving board with a mast wall standing on its back edge. Every plank is its own body,
// because Big Gravy eats them. Three pulls share the space and exactly one is switched on at a time.
import * as THREE from '../../../vendor/three.module.min.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), HALF = Math.PI / 2;

export function gravyArena(L, pos, o = {}) {
  const { S } = L, P = V(...pos), W = 28, n = 7, thick = 2.4, deckC = ['#2c7f92', '#3a97a3', '#276c88', '#46a5a6'], wallC = ['#4a55a8', '#5a68bf', '#3f4a98', '#6675c8'], under = ['#6a4a94', '#7d5aa8']; // painted cool, so that a brown monster stands out from every floor
  const plank = (at, size, color, dress) => { const b = L.body({ pos: at, dynamic: true, name: 'plank' }), [w, h, d] = size; b.add(S.box(w, h, d, .22), { color, mat: 'wood' }); dress(b); return { body: b }; };
  const rail = (b, x, y, z, up) => { b.add(S.capsule(.22, 1), { pos: [x, y, z], rot: up, color: '#fbf4e6', mat: 'glaze' }); b.deco(S.sphere(.36), { pos: [x + (up ? 0 : 0), y + (up ? 0 : Math.sign(y) * .8), z + (up ? .8 : 0)], color: '#ffc53d', mat: 'brass' }); };
  const deck = Array.from({ length: n }, (_, i) => plank(P.clone().add(V(0, -thick / 2, -14 + 4 * i + 2)), [W, thick, 3.86], deckC[i % 4], b => {
    b.deco(S.box(W - .5, .1, 3.5, .04), { pos: [0, -thick / 2 + .02, 0], color: under[i % 2], mat: 'wood' });
    for (const s of [-1, 1]) for (const f of [-1, 1]) for (const z of [-1, 1]) rail(b, s * (W / 2 - .4), f * (thick / 2 + .6), z);
    for (const s of [-1, 1]) for (const f of [-1, 1]) b.deco(S.cyl(.3, .12, .04), { pos: [s * 12, f * (thick / 2), 0], color: '#ffc53d', mat: 'brass' });
    b.deco(S.box(W - 5, .06, .34, .02), { pos: [0, thick / 2, 1.2], color: i % 2 ? '#fbf4e6' : '#ffc53d', mat: 'toy' }); b.deco(S.box(W - 5, .06, .34, .02), { pos: [0, -thick / 2 - .03, 1.2], color: i % 2 ? '#fbf4e6' : '#ff9ab0', mat: 'toy' }); }));
  const wall = Array.from({ length: n }, (_, i) => plank(P.clone().add(V(0, 4 * i + 2, -14 - thick / 2)), [W, 3.86, thick], wallC[(i + 2) % 4], b => {
    for (const s of [-1, 1]) for (const z of [-1, 1]) rail(b, s * (W / 2 - .4), z, thick / 2 + .6, [HALF, 0, 0]);
    b.deco(S.box(W - 5, .34, .06, .02), { pos: [0, 1.2, thick / 2], color: i % 2 ? '#fbf4e6' : '#ffc53d', mat: 'toy' }); }));
  // The part that can never be eaten: a rolling pin along the corner, holding it all together.
  const spine = L.body({ pos: P.clone().add(V(0, 0, 0)), name: 'spine' }); spine.add(S.capsule(1.1, W + 1), { pos: [0, -.9, -15.2], rot: [0, 0, HALF], color: '#e0b070', mat: 'wood' }); for (const s of [-1, 1]) { spine.deco(S.capsule(.55, 2.2), { pos: [s * 17, -.9, -15.2], rot: [0, 0, HALF], color: '#c8536b', mat: 'glaze' }); spine.deco(S.torus(1.1, .2), { pos: [s * 14.6, -.9, -15.2], rot: [0, 0, HALF], color: '#ffc53d', mat: 'brass' }); }
  const pull = (dir, size, at) => { const f = spine.gravity({ kind: 'dir', dir, shape: S.box(...size), pos: at, priority: 5 }); return f; };
  const stages = [
    { pos: P.clone().add(V(0, 0, -14)), up: V(0, 1, 0), fwd: V(0, 0, 1), planks: deck, field: pull([0, -1, 0], [W + 12, 42, 46], [0, 13, 4]) },
    { pos: P.clone().add(V(0, 0, -14)), up: V(0, 0, 1), fwd: V(0, 1, 0), planks: wall, field: pull([0, 0, -1], [W + 12, 50, 42], [0, 16, -1]) },
    { pos: P.clone().add(V(0, -thick, -14)), up: V(0, -1, 0), fwd: V(0, 0, 1), planks: deck, field: pull([0, 1, 0], [W + 12, 42, 46], [0, -15, 4]) },
  ];
  stages[1].field.on = stages[2].field.on = false;
  return { stages, wide: W, center: P.clone(), round: V(26, 0, 0), spine, onFold: o.onFold, onTidy: o.onTidy };
}
