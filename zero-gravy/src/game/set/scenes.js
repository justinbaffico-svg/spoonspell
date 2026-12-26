// Little arrangements of set pieces, for filling a level quickly. All take (body, options) and work in the body's local space:
//   pos, up, turn: where and which way, exactly like L.set. x runs right, z runs forward. scale and seed as usual.
// Every one returns the list of infos L.set would have returned.
import * as THREE from '../../../vendor/three.module.min.js';
import { P, rng, bench } from './kit.js';
const { PI, sin, cos, sqrt, max, min, round } = Math, TAU = PI * 2, Y = new THREE.Vector3(0, 1, 0), arr = p => (p?.isVector3 ? p.toArray() : p);

// dress(name, body, options) comes from set.js; it is handed in to avoid a circular import.
export function scenes(dress) {
  // Where a scene stands. at(x, y, z) gives options for a piece at that spot, and extra turn on top.
  function stage(body, o = {}) {
    const up = new THREE.Vector3(...(arr(o.up) || [0, 1, 0])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(Y, up).multiply(new THREE.Quaternion().setFromAxisAngle(Y, o.turn || 0)), base = new THREE.Vector3(...(arr(o.pos) || [0, 0, 0])), k = o.scale || 1, rnd = rng(o.seed ?? 7), made = [];
    const at = (x, y, z, turn = 0) => ({ pos: new THREE.Vector3(x, y, z).multiplyScalar(k).applyQuaternion(q).add(base).toArray(), up: up.toArray(), turn: (o.turn || 0) + turn });
    const put = (name, x, y, z, p = {}) => { const i = dress(name, body, { seed: rnd() * 1e9 | 0, solid: o.solid, ...p, ...at(x, y, z, p.turn), scale: k * (p.scale || 1) }); made.push(i); return i; };
    return { up, q, base, k, rnd, made, at, put, pick: a => a[Math.floor(rnd() * a.length)], rand: (a, b) => a + (b - a) * rnd() };
  }

  // A row of school buildings along x, doors facing +z. o: { length = 24, storeys = 2, depth = 4, pavement = true, lamps = true, texts: [shop names], sides = false }
  function streetFront(body, o = {}) {
    const s = stage(body, o), L = o.length || 24, d = o.depth || 4, n = max(1, round(L / 5.4)), cuts = Array.from({ length: n }, () => s.rand(.82, 1.18)), sum = cuts.reduce((a, b) => a + b, 0); let x = -L / 2, last = '';
    const roofs = ['ridge', 'gable', 'steps'], walls = ['#f0c9a0', '#e9a58c', '#c9b4e8', '#a8cfc4', '#f3dca4', '#e2a3b4', '#9fb8dc'], first = Math.floor(s.rnd() * 7);
    for (let i = 0; i < n; i++) { const w = cuts[i] / sum * L, roof = s.pick(roofs.filter(r => r !== last)); last = roof; s.put('house', x + w / 2, 0, -d / 2 + s.rand(-.12, .12), { w: w - .04, d, storeys: max(1, (o.storeys || 2) + (o.even ? 0 : s.pick([0, 0, 1, -1]) * ((o.storeys || 2) > 1 || i % 2 ? 1 : 0))), roof, color: walls[(first + i * 3) % 7], sides: o.sides ?? false, shop: i % 2 === first % 2, text: o.texts?.[i], lamp: i % 3 === 1 }); x += w; }
    if (o.lamps !== false) for (let i = 0; i <= n; i += 2) s.put('lamp', min(L / 2 - .6, max(-L / 2 + .6, -L / 2 + i * L / n)), 0, 1.9); if (o.trim !== false) for (let i = 1; i < n; i += 2) s.put(s.pick(['bench', 'hedge', 'signpost']), -L / 2 + (i + .02) * L / n, 0, 1.15, { length: 2, scale: .9 }); return s.made;
  }

  // Loose pieces strewn about. names: one name or a list (repeat a name to see it more often).
  // On a flat place: o { r: radius, n, scale: [min, max], gap, keep: [[x, z, r], ...] spots to leave clear, turn: 'any' (default) or a number, piece: options for every piece }
  // On a ball planet: also give ball: its radius (pos is its centre, up the middle of the area) and spread: degrees from there (180 = everywhere).
  function scatter(body, names, o = {}) {
    const s = stage(body, o), list = [].concat(names), n = o.n || 12, R = o.r || 8, [lo, hi] = [].concat(o.size || [.7, 1.2]), used = [], gap = o.gap ?? 1.2, face = v => v.normalize(); let tries = n * 14;
    while (s.made.length < n && tries-- > 0) {
      const k = s.rand(lo, hi ?? lo), turn = s.rand(0, TAU); let pos, up;
      if (o.ball) { const c = 1 - s.rnd() * (1 - cos((o.spread ?? 180) * PI / 180)), a = s.rnd() * TAU, r = sqrt(max(0, 1 - c * c)); up = face(new THREE.Vector3(sin(a) * r, c, cos(a) * r).applyQuaternion(s.q)); pos = up.clone().multiplyScalar(o.ball - (o.sink || 0)).add(s.base); if ((o.keep || []).some(([x, y, z, q]) => pos.distanceTo(new THREE.Vector3(x, y, z)) < q)) continue; }
      else { const a = s.rnd() * TAU, r = sqrt(s.rnd()) * R, x = sin(a) * r, z = cos(a) * r; if ((o.keep || []).some(([kx, kz, q]) => Math.hypot(x - kx, z - kz) < q)) continue; up = s.up; pos = new THREE.Vector3(x, -(o.sink || 0), z).applyQuaternion(s.q).add(s.base); }
      if (used.some(p => p.distanceTo(pos) < gap)) continue; used.push(pos); s.made.push(dress(s.pick(list), body, { seed: s.rnd() * 1e9 | 0, solid: o.solid, ...o.piece, pos: pos.toArray(), up: up.toArray(), turn, scale: k }));
    }
    return s.made;
  }

  // Low round wall. o: { r = 6, h = 1.1, d = .6, from = 0, to = 360 degrees, gaps: [degrees, ...] openings 2.6 m wide, color, posts = true }
  function brickRing(body, o = {}) {
    const s = stage(body, o), r = o.r || 6, h = o.h || 1.1, from = (o.from || 0) * PI / 180, to = (o.to ?? 360) * PI / 180, n = max(3, round((to - from) * r / 2.1)), w = 2 * r * Math.tan((to - from) / n / 2) + (o.d || .6) * .5, color = o.color || s.pick([P.brick, '#b98fc4', '#d9a05c', '#8fa5c9']), open = a => (o.gaps || []).some(g => Math.abs(((a * 180 / PI - g + 540) % 360) - 180) * PI / 180 * r < 1.3);
    for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + .5) / n; if (!open(a)) s.put('bricks', sin(a) * r, 0, cos(a) * r, { w, h: h * s.rand(.96, 1.04), d: o.d || .6, turn: a, color }); }
    if (o.posts !== false) for (const g of o.gaps || []) for (const e of [-1, 1]) { const a = g * PI / 180 + e * 1.75 / r; s.put('column', sin(a) * r, 0, cos(a) * r, { h: h + .7, r: .32, turn: a }); } return s.made;
  }

  // Vegetable bed. o: { w = 4, d = 3, plants: ['carrot', 'pea', 'flower', ...], sign: text }
  function gardenPatch(body, o = {}) {
    const s = stage(body, o), w = o.w || 4, d = o.d || 3, c = bench({ body, o: { solid: o.solid, cam: false }, k: s.k, q: s.q, base: s.base, seed: s.rnd() * 1e9 | 0 }), rows = max(1, round(d / .95)), cols = max(1, round(w / .85)), kinds = o.plants || ['carrot', 'pea', 'flower', 'sprout'], tall = .22;
    c.box(w, tall, d, { base: [0, 0, 0], color: '#6d4335', mat: 'crumb', b: .08, solid: true }); for (let i = 0; i < rows; i++) c.tube([[-w * .45, tall, (i + .5 - rows / 2) * d / rows], [0, tall + .02, (i + .5 - rows / 2) * d / rows], [w * .45, tall, (i + .5 - rows / 2) * d / rows]], .15, { color: '#7d4f3c', mat: 'crumb', m: 7, n: 10 });
    // Edged with biscuits, which the slugs respect.
    for (const [len, a, off] of [[w, 0, d / 2], [w, PI, d / 2], [d, PI / 2, w / 2], [d, -PI / 2, w / 2]]) { const n = max(1, round(len / .5)); for (let i = 0; i < n; i++) c.at([0, 0, 0], a, () => { c.cyl(.25, .1, { pos: [(i + .5 - n / 2) * len / n, .24, off + .04], rot: [PI / 2 - .12, 0, 0], color: i % 2 ? P.toast : P.crumb, mat: 'crumb', n: 14 }); }); }
    for (let i = 0; i < rows; i++) { const kind = kinds[i % kinds.length]; for (let j = 0; j < cols; j++) { const x = (j + .5 - cols / 2) * w / cols + s.rand(-.06, .06), z = (i + .5 - rows / 2) * d / rows; if (kind === 'carrot') s.put('carrot', x, tall - .75 * .42, z, { stand: true, scale: .42 * s.rand(.85, 1.1), solid: false, turn: s.rand(0, 6) }); else if (kind === 'pea') { s.put('pea', x, tall + .1, z, { scale: .32, solid: false }); for (let q = 0; q < 3; q++) c.ball(.16, { pos: [x + sin(q * 2.1) * .17, tall + .08, z + cos(q * 2.1) * .17], scale: [1, .4, 1.3], color: P.leaf, mat: 'cloth', n: 8 }); } else { const h = kind === 'flower' ? s.rand(.4, .62) : s.rand(.16, .28); c.tube([[x, tall, z], [x + .03, tall + h * .5, z], [x, tall + h, z]], .025, { color: P.moss, m: 5, n: 5 }); for (const e of [-1, 1]) c.ball(.1, { pos: [x + e * .09, tall + h * .45, z], rot: [0, 0, e * .5], scale: [1.2, .35, .7], color: P.leaf, mat: 'cloth', n: 8 }); if (kind === 'flower') { const col = s.pick([P.rose, P.butter, P.lilac, P.coral, P.milk]); for (let q = 0; q < 6; q++) c.ball(.09, { pos: [x + sin(q * PI / 3) * .11, tall + h, z + cos(q * PI / 3) * .11], scale: [1, .5, 1], color: col, n: 8 }); c.ball(.07, { pos: [x, tall + h + .03, z], color: P.gold, n: 8 }); } } } }
    if (o.sign !== false) { const t = o.sign || s.pick(['SEEDS', 'SOUP', 'NO DIGGING', 'LUNCH']), x = -w / 2 + .4, z = d / 2 - .1, sw = t.length * .13 + .24; c.box(.08, .9, .08, { base: [x, 0, z], color: P.oak, mat: 'wood', b: .02 }); c.box(sw, .34, .07, { pos: [x, .95, z + .05], rot: [0, 0, .05], color: P.cream, mat: 'wood', b: .03 }); c.write(t, [x, .95, z + .092], .17, { rot: [0, 0, .05] }); } return s.made;
  }

  // Lays places at a table. pos is the middle of the table top. Plates sit along both long sides, chairs' worth of elbow room between.
  // o: { length = 5, w = 1.7, places (per side), piece = .2 (size of the crockery), middle: list of pieces down the centre }
  function tableSetting(body, o = {}) {
    const s = stage(body, o), L = o.length || 5, w = o.w || 1.7, n = o.places ?? max(1, round(L / 1.35)), k = o.piece || .15, sides = o.sides || 2, mids = o.middle || ['teapot', 'candle', 'jamjar', 'toast', 'butter', 'jellymould'], trim = s.pick([P.rose, P.teal, P.plum, P.navy]);
    for (let e = 0; e < sides; e++) for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * L / n, z = (w / 2 - 2.35 * k) * (e ? -1 : 1), t = e ? PI : 0, f = e ? -1 : 1; s.put('plate', x, 0, z, { scale: k, trim, turn: t, solid: o.solid ?? false }); s.put('fork', x - f * 2.75 * k, 0, z, { scale: k * 1.15, turn: t + PI, solid: false }); s.put('knife', x + f * 2.7 * k, 0, z, { scale: k * 1.15, turn: t + PI, solid: false }); s.put('spoon', x + f * 3.4 * k, 0, z, { scale: k * 1.1, turn: t + PI, solid: false }); if (o.food !== false && s.rnd() < .55) s.put(s.pick(['friedegg', 'toast', 'cookie', 'pea', 'cheese']), x, .09 * k * 1.4, z, { scale: k * .8, turn: s.rand(0, 6), solid: false }); }
    const m = max(1, round(L / 1.6)); for (let i = 0; i < m && mids.length; i++) s.put(mids[(i + Math.floor(s.rnd() * mids.length)) % mids.length], (i + .5 - m / 2) * L / m, 0, 0, { scale: k * 1.25, turn: s.rand(-.6, .6), solid: o.solid ?? false }); return s.made;
  }

  // Bookish clutter in a corner: a bookcase, a pile, a globe, a chair. Good for making a wall look lived in.
  function studyNook(body, o = {}) { const s = stage(body, o); s.put('bookcase', -1.2, 0, 0); s.put('bookcase', 1.3, 0, 0, { h: 2.1 }); s.put('rug', 0, 0, 2.2); s.put('chair', .9, 0, 2, { turn: -2.4 }); s.put(s.pick(['globe', 'candle', 'cabinet']), 3.2, 0, .3); s.put('books', -2.9, 0, .8, { count: 3, w: 1 }); return s.made; }
  return { streetFront, scatter, brickRing, gardenPatch, tableSetting, studyNook };
}
