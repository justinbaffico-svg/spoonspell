// Every set piece on one long floor, for checking looks and collision. Opened with ?level=gallery, not listed in the game.
import { SET_INFO } from '../game/set.js';
// ?level=gallery&variants shows options at work.
const VARIANTS = [['door', { open: true }], ['window', { shutters: true, box: true, both: true }], ['locker', { count: 5, open: true }], ['cabinet', { open: true }], ['toaster', { pop: true, face: true }], ['saucepan', { lid: true }], ['stockpot', { fill: .7 }], ['teacup', { fill: .7, face: true }], ['clock', { kind: 'tall' }], ['clock', { kind: 'face', time: [4, 0] }], ['moon', { kind: 'cheese', awake: true }], ['moon', { kind: 'crescent' }], ['banner', { text: 'LUNCH' }], ['stairs', { steps: 10, railing: true }], ['stairs', { steps: 9, open: true, mat: 'wood', railing: 'left' }], ['jellymould', { mould: true }], ['toast', { stand: true, face: true }], ['fork', { stand: true }], ['tree', { kind: 'broccoli' }], ['tree', { kind: 'round', fruit: 'apple' }], ['tower', { roof: 'lid', h: 5 }], ['tower', { roof: 'flat', h: 5 }], ['fryingpan', { egg: true }], ['teapot', { face: true }], ['column', { h: 3 }], ['rug', { round: true }], ['lamp', { kind: 'teacup', sign: 'QUEUE' }], ['candle', { count: 3 }], ['arch', { text: 'GRAVY WING' }], ['bricks', { w: 5, h: 2.4, crenels: true }], ['carrot', { stand: true }], ['books', { count: 7, spread: .9 }]];
const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export default {
  song: 'space', look: { sky: ['#1b1440', '#4a2f7a', '#e79a8a'], nebula: ['#8a4fb0', '#e07a5a'], stars: .6, hemi: ['#cfc4ff', '#7a4a5e', 1.4], sun: ['#fff0d0', 2.6], rim: '#8f7bff' },
  build(L) {
    if (query.has('scenes')) return scenes(L); const { S } = L, names = (query.get('pieces') || Object.keys(SET_INFO).join()).split(',').filter(n => SET_INFO[n]), spots = L.G.gallery = []; let x = 0, z = 0, row = 0;
    // Shelf packing: next to each other until 60 m, then a new row. &seed=3 shows another set of variations, &scale=8 a big one.
    const seed = +(query.get('seed') || 1), k = +(query.get('scale') || 1), rows = []; for (const [name, opts, id] of query.has('variants') ? VARIANTS.map(([n, o], i) => [n, o, `${n}${i}`]) : names.map(n => [n, {}, n])) { const i = SET_INFO[name], w = Math.max(i.w || i.r * 2, 2) * k + 3, d = Math.max(i.d || i.r * 2, 2) * k + 4; if (x + w > 60 && x) { z += row; x = 0; row = 0; } rows.push({ name, id, opts, x: x + w / 2, z, d, k }); x += w; row = Math.max(row, d); }
    const deep = z + row + 20, f = L.floor([30, 0, deep / 2 - 10], [80, 1, deep], { color: '#8c86b8' }); f.gravity({ kind: 'dir', shape: S.box(100, 120, deep + 20), pos: [0, 50, 0] });
    for (const r of rows) { const i = SET_INFO[r.name], hang = i.h < 0, o = { ...r.opts, pos: [r.x - 30, hang ? -i.h * k + 2.4 : 0, r.z + r.d / 2 - deep / 2 + 10], seed: seed * 101 + r.name.length, scale: k }; const s = L.set(r.name, f, o); spots.push({ name: r.id, pos: f.toWorld(o.pos).toArray(), h: s.h, r: Math.max(s.r, (i.w || 0) / 2 * k, (i.d || 0) / 2 * k) }); }
    L.start([30, .5, -6]); L.ladle(0, [30, 1, deep - 12]);
  },
};
// ?level=gallery&scenes shows the ready-made arrangements instead.
function scenes(L) {
  const { S } = L, f = L.floor([0, 0, 0], [90, 1, 70], { color: '#8fae6a', mat: 'cloth' }), K = L.scene; f.gravity({ kind: 'dir', shape: S.box(100, 120, 90), pos: [0, 50, 0] }); f.add(S.box(44, .06, 7, .02), { pos: [-16, 0, -14], color: '#a99fc4', mat: 'stone' });
  K.streetFront(f, { pos: [-16, 0, -18], length: 40, storeys: 2, seed: 4 }); K.streetFront(f, { pos: [-16, 0, -10], turn: Math.PI, length: 40, storeys: 1, seed: 9 });
  K.brickRing(f, { pos: [24, 0, -14], r: 8, gaps: [0, 180] }); L.set('fountain', f, { pos: [24, 0, -14] }); K.scatter(f, ['tree', 'tree', 'hedge', 'rock'], { pos: [24, 0, -14], r: 17, n: 14, gap: 3.6, keep: [[0, 0, 10], [0, 12, 4]] });
  K.gardenPatch(f, { pos: [-30, 0, 8] }); K.gardenPatch(f, { pos: [-24, 0, 8], w: 6, d: 4, plants: ['flower', 'sprout'], sign: 'NO DIGGING' });
  const t = L.set('longtable', f, { pos: [-10, 0, 8], cloth: true, benches: true }); K.tableSetting(f, { ...t.on(0, 1.07, 0) }); K.studyNook(f, { pos: [4, 0, 6] });
  const b = L.planet([24, 7, 16], 5, { color: '#e0b070', mat: 'crumb' }); K.scatter(b, ['candle', 'books', 'pea', 'sugarcube', 'crumbs', 'flag'], { ball: 5, n: 22, size: [.4, .7] });
  L.start([0, .5, 24], [0, 0, -1]); L.ladle(0, [0, 1, 30]);
}
