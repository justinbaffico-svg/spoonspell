// Models for the machinery and clutter in things.js and tools.js.
// Each model is merged by material and shared between copies, so a hundred crates cost a hundred cheap draws.
import * as THREE from '../../vendor/three.module.min.js';
import * as S from '../engine/sdf.js';
import { matFor, clock } from '../engine/materials.js';
const V = THREE.Vector3, cache = new Map(), T = Math.PI * 2;

// Collects painted pieces, then joins the ones that share a material.
class Bag {
  constructor() { this.by = new Map(); }
  // shape: from sdf.js or a BufferGeometry. o: { pos, rot, scale, color, mat }
  add(shape, o = {}) {
    const g = shape.isBufferGeometry ? shape : shape.geo(), s = o.scale ?? 1, q = o.rot?.isQuaternion ? o.rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0])));
    g.applyMatrix4(new THREE.Matrix4().compose(new V(...(o.pos || [0, 0, 0])), q, Array.isArray(s) ? new V(...s) : new V(s, s, s)));
    const n = g.attributes.position.count, c = new THREE.Color(o.color ?? '#ffffff'), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const mat = o.mat || 'toy'; if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g); return this;
  }
  join() { return [...this.by].map(([mat, list]) => { const geo = S.merge(list); geo.userData.shared = true; for (const g of list) g.dispose(); return { mat, geo }; }); }
}
// A copy of the model called `key`; make(bag) draws it the first time it is asked for.
export function model(key, make) {
  if (!cache.has(key)) { const bag = new Bag(); make(bag); cache.set(key, bag.join()); }
  const g = new THREE.Group();
  for (const { mat, geo } of cache.get(key)) { const m = new THREE.Mesh(geo, matFor(mat)), glow = m.material.userData.noShadow; m.castShadow = !glow; m.receiveShadow = !glow; g.add(m); }
  return g;
}
// A plain white soft-edged block for flying bits; coloured per instance.
export function chipGeo() { const g = S.roundedBox(1, 1, 1, .12, 1), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; }

// ---- clutter ---------------------------------------------------------------
const box = S.box, cyl = S.cyl, ball = S.sphere, ring = S.torus;
export const PROPS = {
  crate: {
    h: 1.1, solid: () => box(1.1, 1.1, 1.1, .05), bits: ['#d9a05f', '#b5773e', '#8a5630'],
    draw(b) {
      b.add(box(1, 1, 1, .03), { pos: [0, .55, 0], color: '#c98f52', mat: 'wood' });
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(box(.18, 1.1, .18, .04), { pos: [x * .47, .55, z * .47], color: '#8f5a32', mat: 'wood' });
      for (const y of [.09, 1.01]) for (const s of [-1, 1]) { b.add(box(.8, .16, .12, .04), { pos: [0, y, s * .49], color: '#a86c3b', mat: 'wood' }); b.add(box(.12, .16, .8, .04), { pos: [s * .49, y, 0], color: '#a86c3b', mat: 'wood' }); }
      for (const s of [-1, 1]) { b.add(ball(.15), { pos: [0, .68, s * .5], scale: [1, 1.2, .25], color: '#fff0cf' }); b.add(box(.07, .34, .05, .02), { pos: [0, .4, s * .51], color: '#fff0cf' }); }
    },
  },
  barrel: {
    h: 1.25, solid: () => cyl(.52, 1.25, .12), bits: ['#b5653b', '#8f4a2c', '#d8a24a'],
    draw(b) {
      b.add(S.lathe([[0, 0], [.4, 0], [.43, .03], [.52, .35], [.55, .62], [.52, .9], [.43, 1.21], [.4, 1.24], [.37, 1.2], [0, 1.2]], 28), { color: '#b5653b', mat: 'wood' });
      for (const [y, r] of [[.24, .5], [.99, .5], [.62, .55]]) b.add(cyl(r + .02, .09, .03), { pos: [0, y, 0], color: '#e0b04c', mat: 'brass' });
      b.add(cyl(.09, .1, .02), { pos: [.15, 1.23, 0], color: '#5b2f1e' });
    },
  },
  pot: {
    h: .8, solid: () => cyl(.42, .85, .1), bits: ['#d9694a', '#f0a07c', '#5fae5a'],
    draw(b) {
      b.add(S.lathe([[0, 0], [.27, 0], [.31, .04], [.42, .56], [.48, .58], [.5, .72], [.46, .76], [.38, .74], [.36, .64], [0, .62]], 28), { color: '#d9694a', mat: 'glaze' });
      b.add(ring(.37, .03), { pos: [0, .36, 0], color: '#ffe3b0' });
      for (let i = 0; i < 6; i++) { const a = i / 6 * T; b.add(ball(.2), { pos: [Math.cos(a) * .22, .9 + (i % 2) * .1, Math.sin(a) * .22], scale: [.7, 1.4, .7], rot: [Math.sin(a) * .5, 0, -Math.cos(a) * .5], color: i % 2 ? '#5fae5a' : '#7cc56a' }); }
      b.add(ball(.13), { pos: [0, 1.25, 0], color: '#ffd35c' }); for (let i = 0; i < 6; i++) { const a = i / 6 * T; b.add(ball(.1), { pos: [Math.cos(a) * .17, 1.25, Math.sin(a) * .17], scale: [1, .5, 1], color: '#f7a8c0' }); }
    },
  },
  books: {
    h: 1.05, solid: () => box(.95, 1.05, .8, .05), bits: ['#c8536b', '#fff0cf', '#2f8f88', '#6a5bb5'],
    draw(b) {
      const covers = ['#c8536b', '#2f8f88', '#e3a33b', '#6a5bb5']; let y = 0;
      covers.forEach((color, i) => { const h = .22 + (i % 2) * .08, turn = [.06, -.16, .12, -.05][i], w = .95 - i * .04; b.add(box(w, .045, .74, .02), { pos: [0, y + .025, 0], rot: [0, turn, 0], color }); b.add(box(w, .045, .74, .02), { pos: [0, y + h - .025, 0], rot: [0, turn, 0], color }); b.add(box(w - .1, h - .06, .66, .01), { pos: [.02, y + h / 2, 0], rot: [0, turn, 0], color: '#fff0cf' }); b.add(box(.06, h, .74, .03), { pos: [-w / 2 * Math.cos(turn), y + h / 2, w / 2 * Math.sin(turn)], rot: [0, turn, 0], color }); y += h; });
    },
  },
  crockery: {
    h: 1.1, solid: () => cyl(.5, 1.1, .1), bits: ['#fff6e6', '#9fd3e8', '#f2b7c6'],
    draw(b) {
      const plate = (r, y, color) => { b.add(S.lathe([[0, 0], [r * .5, 0], [r * .55, .02], [r, .1], [r + .02, .13], [r * .98, .14], [r * .55, .06], [0, .05]], 32), { pos: [0, y, 0], color: '#fff6e6', mat: 'glaze' }); b.add(ring(r * .93, .018), { pos: [0, y + .125, 0], color }); };
      for (let i = 0; i < 6; i++) plate(.52 - i * .008, i * .085, i % 2 ? '#d8567a' : '#4a9fc4');
      const cup = (x, z, y, color) => { b.add(S.lathe([[0, 0], [.13, 0], [.15, .03], [.24, .2], [.25, .34], [.22, .34], [.2, .18], [0, .06]], 24), { pos: [x, y, z], color, mat: 'glaze' }); b.add(ring(.08, .025), { pos: [x + .27, y + .2, z], rot: [Math.PI / 2, 0, 0], color, mat: 'glaze' }); };
      cup(0, 0, .56, '#9fd3e8'); cup(.03, .02, .8, '#f2b7c6');
    },
  },
  fizz: {
    h: 1.25, solid: () => cyl(.4, 1.2, .1), bits: ['#ff6f91', '#ffd9e2', '#fff6e6'],
    draw(b) {
      b.add(S.lathe([[0, 0], [.34, 0], [.4, .05], [.4, .62], [.34, .8], [.16, .95], [.14, 1.12], [0, 1.12]], 28), { color: '#ff5f86', mat: 'glaze' });
      b.add(cyl(.41, .3, .02), { pos: [0, .38, 0], color: '#fff6e6' }); b.add(cyl(.17, .14, .04), { pos: [0, 1.16, 0], color: '#e0b04c', mat: 'brass' });
      for (let i = 0; i < 4; i++) { const a = i / 4 * T; b.add(prismBolt(), { pos: [Math.sin(a) * .41, .38, Math.cos(a) * .41], rot: [0, a, 0], color: '#ff8a2a', mat: 'glow' }); }
      for (let i = 0; i < 7; i++) { const a = i * 2.4; b.add(ball(.04 + (i % 3) * .012), { pos: [Math.cos(a) * .38, .62 + (i % 4) * .05, Math.sin(a) * .38], color: '#ffe3ea', mat: 'glow' }); }
    },
  },
  trunk: {
    h: 1.15, hp: 2, solid: () => box(1.6, 1.15, 1, .15), bits: ['#7a4a86', '#e0b04c', '#53306a'], heavy: true,
    draw(b) {
      b.add(box(1.5, .7, .95, .06), { pos: [0, .37, 0], color: '#7a4a86', mat: 'wood' }); b.add(cyl(.475, 1.5, .06), { pos: [0, .7, 0], rot: [0, 0, Math.PI / 2], scale: [.92, 1, 1], color: '#8c5a99', mat: 'wood' });
      for (const x of [-.52, .52]) { b.add(box(.16, .74, 1, .04), { pos: [x, .37, 0], color: '#e0b04c', mat: 'brass' }); b.add(cyl(.5, .16, .04), { pos: [x, .7, 0], rot: [0, 0, Math.PI / 2], scale: [.92, 1, 1], color: '#e0b04c', mat: 'brass' }); }
      b.add(box(.3, .34, .1, .05), { pos: [0, .66, .5], color: '#ffd35c', mat: 'brass' }); b.add(ball(.05), { pos: [0, .68, .56], color: '#3b2a4f' });
      for (const x of [-1, 1]) b.add(ring(.13, .03), { pos: [x * .78, .45, 0], rot: [0, 0, Math.PI / 2], color: '#ffd35c', mat: 'brass' });
    },
  },
};
function prismBolt() { return S.prism([[-.02, -.13], [.1, .03], [.02, .03], [.06, .14], [-.09, -.01], [-.01, -.01]], .02); }
// Cracked brickwork, w wide and h high, that only something heavy can break.
export function drawWall(b, w, h, d, color) {
  const base = new THREE.Color(color), bh = .5, rows = Math.max(1, Math.round(h / bh)), H = h / rows, mortar = base.clone().multiplyScalar(.45); b.add(box(w - .1, h - .08, d * .72, .03), { pos: [0, h / 2, 0], color: mortar });
  for (let r = 0; r < rows; r++) {
    const n = Math.max(2, Math.round(w / 1.1)), W = w / n, off = r % 2 ? W / 2 : 0;
    for (let i = 0; i < n + (off ? 1 : 0); i++) { const x0 = Math.max(-w / 2, -w / 2 + i * W - off), x1 = Math.min(w / 2, -w / 2 + (i + 1) * W - off), k = Math.sin(r * 12.9 + i * 78.2) * .5 + .5, near = Math.hypot((x0 + x1) / 2, (r + .5) * H - h / 2) < Math.min(w, h) * .3; b.add(box(x1 - x0 - .05, H - .05, d * (near ? .86 + k * .3 : .94), .07), { pos: [(x0 + x1) / 2, (r + .5) * H, 0], rot: near ? [0, (k - .5) * .14, (k - .5) * .16] : [0, 0, 0], color: base.clone().offsetHSL(0, 0, (k - .5) * .1) }); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i / 7 * T + .3, L = Math.min(w, h) * (.2 + (i % 3) * .07); b.add(box(L, .07, .04, .015), { pos: [Math.cos(a) * L * .55, h / 2 + Math.sin(a) * L * .55, s * d * .53], rot: [0, 0, a + (i % 2 - .5) * .3], color: '#2b1c36' }); }
}

// ---- machinery ---------------------------------------------------------------
export const plateBase = () => model('plateBase', b => { b.add(cyl(1.12, .16, .07), { pos: [0, .06, 0], color: '#4a3568', mat: 'glaze' }); b.add(ring(.98, .05), { pos: [0, .14, 0], color: '#e0b04c', mat: 'brass' }); });
export const plateCap = on => model('plateCap' + on, b => { b.add(cyl(.88, .2, .08), { color: on ? '#7fe3a4' : '#ffcf5a', mat: 'glaze' }); b.add(ring(.52, .035), { pos: [0, .1, 0], color: '#fff6e6', mat: on ? 'glow' : 'toy' }); for (const s of [-1, 1]) b.add(ball(.17), { pos: [s * .19, .09, 0], scale: [.7, .25, 1.35], color: '#fff6e6', mat: on ? 'glow' : 'toy' }); });
export const switchBase = () => model('switchBase', b => { b.add(cyl(.62, .22, .08), { pos: [0, .11, 0], color: '#5b3a86', mat: 'wood' }); b.add(cyl(.5, .1, .04), { pos: [0, .25, 0], color: '#e0b04c', mat: 'brass' }); });
// The top of a switch tells you what to hit it with.
export const switchTop = (needs, on) => model('switchTop' + needs + on, b => {
  const live = on ? '#7fe3a4' : null;
  if (needs === 'flip') { b.add(cyl(.62, .16, .07), { pos: [0, .16, .16], color: live || '#e8a951', mat: 'crumb' }); b.add(box(.3, .1, .3, .05), { pos: [.05, .28, .2], color: '#ffe9a0', mat: 'glaze' }); b.add(ring(.62, .05), { pos: [0, .16, .16], color: live || '#ff9a3c', mat: 'glow' }); }
  else if (needs === 'fork') { b.add(cyl(.07, .9), { pos: [0, .4, 0], color: '#e0b04c', mat: 'brass' }); b.add(ring(.3, .08), { pos: [0, 1.05, 0], rot: [Math.PI / 2, 0, 0], color: live || '#ff9a3c', mat: 'glow' }); }
  else if (needs === 'roll' || needs === 'mega' || needs === 'slam') { b.add(cyl(.42, .5, .1), { pos: [0, .3, 0], color: live || '#8f7bff', mat: 'glaze' }); for (const y of [.18, .42]) b.add(ring(.43, .05), { pos: [0, y, 0], color: '#ffcf5a', mat: 'brass' }); b.add(ball(.16), { pos: [0, .58, 0], scale: [1, .5, 1], color: '#fff6e6', mat: 'glow' }); }
  else { b.add(S.lathe([[0, 0], [.5, -.02], [.56, 0], [.48, .06], [.44, .22], [.3, .42], [.1, .5], [0, .5]], 32), { pos: [0, .06, 0], color: live || '#ff5f7f', mat: 'glaze' }); b.add(ball(.09), { pos: [0, .6, 0], color: '#ffd35c', mat: 'brass' }); b.add(ring(.52, .03), { pos: [0, .07, 0], color: '#ffd35c', mat: 'brass' }); }
});
export const checkBase = () => model('checkBase', b => { b.add(cyl(.85, .16, .07), { pos: [0, .08, 0], color: '#fff6e6', mat: 'glaze' }); b.add(ring(.72, .035), { pos: [0, .16, 0], color: '#4a9fc4' }); b.add(cyl(.09, 2.5, .04), { pos: [0, 1.35, 0], color: '#e0b04c', mat: 'brass' }); b.add(ball(.17), { pos: [0, 2.68, 0], color: '#ffd35c', mat: 'brass' }); });
export const lamp = on => model('lamp' + on, b => b.add(ball(.14), { color: on ? '#fff0a0' : '#8d7fa8', mat: on ? 'glow' : 'glaze' }));
// Giant balloon whisk: a handle set in the ground with a cage of wires you can stand inside.
export const whiskBase = () => model('whiskBase', b => { b.add(cyl(1.35, .16, .07), { pos: [0, .07, 0], color: '#fff6e6', mat: 'glaze' }); b.add(ring(1.2, .05), { pos: [0, .15, 0], color: '#ff9a3c', mat: 'glow' }); b.add(S.cone(.62, .34, .5, .08), { pos: [0, .36, 0], color: '#c8536b', mat: 'glaze' }); b.add(ring(.45, .06), { pos: [0, .5, 0], color: '#e0b04c', mat: 'brass' }); });
export const whiskCage = () => model('whiskCage', b => { for (let i = 0; i < 5; i++) b.add(new THREE.TorusGeometry(1, .055, 10, 48), { scale: [1, 1.38, 1], pos: [0, 1.38, 0], rot: [0, i * Math.PI / 5, 0], color: '#e8edf6', mat: 'metal' }); b.add(ball(.16), { pos: [0, 2.78, 0], color: '#ffd35c', mat: 'brass' }); b.add(cyl(.3, .3, .08), { pos: [0, .1, 0], color: '#e0b04c', mat: 'brass' }); });
export const ladleModel = had => model('ladle' + had, b => {
  const color = had ? '#9fb4d8' : '#ffe07a', mat = had ? 'glaze' : 'brass';
  b.add(S.lathe([[0, 0], [.2, .02], [.4, .13], [.52, .32], [.56, .52], [.52, .53], [.47, .34], [.34, .18], [0, .1]], 40), { pos: [0, 0, .12], color, mat }); b.add(ring(.55, .035), { pos: [0, .52, .12], color: had ? '#dfe8fa' : '#fff0a8', mat: 'glow' });
  const path = new THREE.CatmullRomCurve3([[0, .5, -.4], [0, .95, -.5], [0, 1.6, -.4], [0, 2, -.3], [0, 2.2, -.12], [0, 2.12, .06], [0, 1.98, .02]].map(p => new V(...p))); b.add(new THREE.TubeGeometry(path, 40, .075, 12), { color, mat }); b.add(ball(.1), { pos: [0, 1.97, .02], color, mat });
  b.add(ball(.13), { pos: [0, 1.25, -.4], scale: [1.1, 1.3, .7], color: had ? '#dfe8fa' : '#ff5f7f', mat: 'glaze' });
});
export const hookModel = () => model('hook', b => { b.add(new THREE.TorusGeometry(.62, .11, 14, 40), { color: '#ffc02e', mat: 'brass' }); for (let i = 0; i < 4; i++) { const a = i / 4 * T + .785; b.add(ball(.12), { pos: [Math.cos(a) * .62, Math.sin(a) * .62, 0], color: '#fff0a8', mat: 'glow' }); } });
export const meatball = () => model('meatball', b => { b.add(ball(.36), { color: '#a8542f', mat: 'crumb' }); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - i / 4.5; const r = Math.sqrt(Math.max(0, 1 - y * y)); b.add(ball(.09), { pos: [Math.cos(a) * r * .31, y * .31, Math.sin(a) * r * .31], color: i % 3 ? '#c46a3a' : '#6fae4a' }); } });
export const platter = () => model('platter', b => { b.add(S.lathe([[0, 0], [.34, 0], [.42, .05], [.3, .14], [.16, .3], [.16, .8], [.32, .9], [1.02, .94], [1.12, 1.02], [1.06, 1.05], [.9, 1], [0, .99]], 44), { color: '#dfe6f2', mat: 'metal' }); b.add(ring(1.08, .04), { pos: [0, 1.03, 0], color: '#ffd35c', mat: 'brass' }); });
export const TOOL_MODELS = {
  spatula: b => { b.add(box(.72, .07, .86, .03), { pos: [0, 1.25, .05], rot: [Math.PI / 2, 0, 0], color: '#dfe6f2', mat: 'metal' }); for (const x of [-.2, 0, .2]) b.add(box(.07, .56, .09, .02), { pos: [x, 1.25, .05], color: '#3b2a4f' }); b.add(cyl(.05, .6), { pos: [0, .62, .02], color: '#dfe6f2', mat: 'metal' }); b.add(S.capsule(.1, .5), { pos: [0, .22, 0], color: '#e0486a', mat: 'glaze' }); },
  fork: b => { b.add(S.capsule(.1, .5), { pos: [0, .22, 0], color: '#2f8f88', mat: 'glaze' }); b.add(cyl(.055, .7), { pos: [0, .7, 0], color: '#dfe6f2', mat: 'metal' }); b.add(box(.52, .22, .09, .05), { pos: [0, 1.08, 0], color: '#dfe6f2', mat: 'metal' }); for (let i = 0; i < 4; i++) b.add(S.cone(.055, .025, .56, .01), { pos: [-.21 + i * .14, 1.42, 0], color: '#dfe6f2', mat: 'metal' }); },
  pin: b => { b.add(cyl(.27, 1, .08), { pos: [0, .85, 0], color: '#e0b070', mat: 'wood' }); for (const s of [-1, 1]) { b.add(cyl(.08, .3, .03), { pos: [0, .85 + s * .62, 0], color: '#e0b04c', mat: 'brass' }); b.add(ball(.15), { pos: [0, .85 + s * .8, 0], scale: [1, 1.25, 1], color: '#c8536b', mat: 'glaze' }); } },
  whisk: b => { b.add(S.capsule(.11, .5), { pos: [0, .26, 0], color: '#6a5bb5', mat: 'glaze' }); b.add(cyl(.13, .12, .03), { pos: [0, .62, 0], color: '#e0b04c', mat: 'brass' }); for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(.3, .022, 8, 32), { pos: [0, 1.14, 0], scale: [1, 1.6, 1], rot: [0, i * Math.PI / 4, 0], color: '#e8edf6', mat: 'metal' }); },
};
export const toolModel = t => model('tool:' + t, TOOL_MODELS[t] || TOOL_MODELS.spatula);
// The pin as ridden: lying along X, 2.1 m wide, .42 thick.
export const rideModel = () => model('ridePin', b => { b.add(cyl(.42, 1.5, .1), { rot: [0, 0, Math.PI / 2], color: '#e6b777', mat: 'wood' }); for (const x of [-.55, 0, .55]) for (let i = 0; i < 3; i++) { const a = i / 3 * T + x; b.add(cyl(.1, .06, .02), { pos: [x, Math.cos(a) * .4, Math.sin(a) * .4], rot: [a, 0, 0], color: '#c8536b' }); } for (const s of [-1, 1]) { b.add(cyl(.13, .22, .04), { pos: [s * .85, 0, 0], rot: [0, 0, Math.PI / 2], color: '#e0b04c', mat: 'brass' }); b.add(ball(.2), { pos: [s * 1.02, 0, 0], scale: [1.2, 1, 1], color: '#c8536b', mat: 'glaze' }); } });
export const ventModel = () => model('vent', b => { b.add(cyl(1.3, .2, .08), { pos: [0, .08, 0], color: '#6b7fa6', mat: 'metal' }); b.add(ring(1.22, .08), { pos: [0, .2, 0], color: '#e0b04c', mat: 'brass' }); b.add(cyl(1.08, .04), { pos: [0, .18, 0], color: '#1d1430' }); for (let i = -2; i <= 2; i++) b.add(box(Math.sqrt(1.1 - (i * .42) ** 2 * .9) * 2, .08, .14, .03), { pos: [0, .22, i * .42], color: '#aeb9d2', mat: 'metal' }); });
// A serving hatch: brass-trimmed arch on a dinner plate.
export const doorFrame = color => model('door' + color, b => {
  b.add(S.lathe([[0, 0], [1.5, 0], [1.6, .04], [2.3, .2], [2.34, .26], [2.24, .28], [1.5, .12], [0, .12]], 56), { color: '#fff6e6', mat: 'glaze' }); b.add(ring(2.12, .04), { pos: [0, .25, 0], color });
  for (const s of [-1, 1]) { b.add(box(.36, 2.3, .5, .1), { pos: [s * 1.12, 1.2, 0], color, mat: 'glaze' }); b.add(ball(.2), { pos: [s * 1.12, 2.42, .2], color: '#ffd35c', mat: 'brass' }); }
  b.add(new THREE.TorusGeometry(1.12, .2, 14, 40, Math.PI), { pos: [0, 2.3, 0], scale: [1, 1, 1.25], color, mat: 'glaze' }); b.add(new THREE.TorusGeometry(.92, .05, 10, 40, Math.PI), { pos: [0, 2.3, .1], color: '#ffd35c', mat: 'brass' });
  b.add(box(1.9, .14, .9, .05), { pos: [0, .2, 0], color: '#8f5a32', mat: 'wood' }); b.add(ball(.24), { pos: [0, 3.62, 0], color: '#ffd35c', mat: 'brass' });
});

// ---- light and air -----------------------------------------------------------
const shade = (frag, u = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: clock, k: { value: 1 }, c: { value: new THREE.Color('#ffd76a') }, ...u }, vertexShader: 'varying vec2 v; varying vec3 n, e; void main(){ v = uv; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 v; varying vec3 n, e; uniform float t, k; uniform vec3 c; void main(){ float rim = abs(dot(normalize(n), normalize(e))); ' + frag + ' }' });
// A tall soft shaft of light. Fades to nothing at the top; k is its strength.
export function beam(color, h = 46, r = .75) { const g = new THREE.CylinderGeometry(r * 1.5, r * .5, h, 24, 1, true).translate(0, h / 2, 0), m = new THREE.Mesh(g, shade('float f = pow(1. - v.y, 1.6) * smoothstep(0., .02, v.y); gl_FragColor = vec4(c * f * pow(rim, 2.) * (.85 + .15 * sin(v.y * 90. - t * 4.)) * k, 1.);')); m.material.uniforms.c.value.set(color); m.renderOrder = 5; return m; }
// Streaky turning air: used by the whirlwind and by steam vents. twist: how much the streaks lean.
export function wind(color, r0, r1, h, twist = 3) { const g = new THREE.CylinderGeometry(r1, r0, h, 28, 6, true).translate(0, h / 2, 0), m = new THREE.Mesh(g, shade(`float a = v.x * 6.2832, s = sin(a * 3. + v.y * ${(twist * 3).toFixed(1)} - t * 9.) * .5 + .5, q = sin(a * 5. + v.y * ${(twist * 5).toFixed(1)} - t * 13. + 2.) * .5 + .5; float f = smoothstep(0., .08, v.y) * smoothstep(1., .55, v.y); gl_FragColor = vec4(c * (pow(s, 3.) + pow(q, 5.) * .7 + .12) * f * (.35 + .65 * (1. - rim)) * k, 1.);`)); m.material.uniforms.c.value.set(color); m.renderOrder = 6; return m; }
// Soap bubble.
export function bubbleSkin(r) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), shade('float f = pow(1. - rim, 2.2); vec3 h = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + rim * 1.4 + v.y + t * .12)); gl_FragColor = vec4((h * .8 + c * .4) * (f + .05) * k + pow(max(0., dot(normalize(n), normalize(vec3(.4, .7, .5)))), 40.) * .9, 1.);')); m.material.side = THREE.FrontSide; m.material.uniforms.c.value.set('#bfefff'); m.renderOrder = 6; return m; }
// Glowing ring with ticks that is always drawn on top: marks what a utensil or spell will go for.
export function marker(color) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, opacity: .95 }); g.add(new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 48), m)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, t = new THREE.Mesh(new THREE.ConeGeometry(.13, .3, 4), m); t.position.set(Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0); t.rotation.z = a + Math.PI / 2; g.add(t); } g.renderOrder = 20; for (const c of g.children) c.renderOrder = 20; g.visible = false; g.paint = v => m.color.set(v); return g; }
// Words on a card, drawn with the system's rounded font.
export function sign(text, color = '#fff3dc', back = '#3b2a4f') { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = back; x.beginPath(); x.roundRect(4, 4, 504, 120, 44); x.fill(); x.strokeStyle = '#e0b04c'; x.lineWidth = 7; x.stroke(); let s = 52; do x.font = `700 ${s}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; while (x.measureText(text).width > 456 && --s > 18); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 67); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .5 }); for (const r of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .7), mat); m.rotation.y = r; g.add(m); } return g; } // readable from both sides
// The checkpoint's napkin: stripes with a spoon on it.
let napkin = null;
export function flagCloth() { if (!napkin) { const c = document.createElement('canvas'); c.width = 256; c.height = 168; const x = c.getContext('2d'); x.fillStyle = '#ff7a59'; x.fillRect(0, 0, 256, 168); x.fillStyle = '#fff3dc'; for (const y of [10, 146]) x.fillRect(0, y, 256, 12); x.beginPath(); x.ellipse(128, 84, 46, 46, 0, 0, T); x.fill(); x.fillStyle = '#5b3a86'; x.beginPath(); x.ellipse(128, 66, 15, 19, 0, 0, T); x.fill(); x.fillRect(124, 80, 8, 42); napkin = new THREE.CanvasTexture(c); napkin.colorSpace = THREE.SRGBColorSpace; } return new THREE.MeshStandardMaterial({ map: napkin, roughness: .85, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: napkin, emissiveIntensity: .25 }); }
