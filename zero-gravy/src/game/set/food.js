// Things that were lunch. Same bench as kitchen.js: x right, y up from the base, z to the front.
import { P, frond, arc, light, dark, mix } from './kit.js';
const { PI, sin, cos, sqrt } = Math, TAU = PI * 2;

function baguette(c, o) {
  const L = o.length || 4, n = 18, col = o.color || P.toast, shape = t => .41 * sin(Math.acos(1 - 2 * t)) ** .8;
  const go = () => {
    const secs = Array.from({ length: n + 1 }, (_, i) => { const t = .5 - .5 * cos(PI * i / n), w = Math.max(.02, i % n ? .41 * sin(PI * i / n) ** .8 : 0); return { z: (t - .5) * L, x: sin(t * 5 + c.seed % 7) * .04, y: w * .82, w: w * 2 * (1 + .03 * sin(i * 2.4)), t: w * 1.66 }; }); c.loft(secs, { color: col, mat: 'crumb', n: 16, square: 1 });
    const cuts = Math.round(L * 1.35); for (let i = 0; i < cuts; i++) { const t = (i + .7) / (cuts + .4), z = (t - .5) * L, w = shape(t); c.loft([[-.26, .02], [-.15, .13], [0, .17], [.15, .13], [.26, .02]].map(([q, k]) => ({ z: q, y: -Math.abs(q) * .28, w: k, t: k * .4 })), { pos: [0, w * 1.64, z], rot: [0, .75, 0], color: P.crumb, mat: 'crumb', n: 8 }); }
    c.hit(c.S.capsule(.37, L - .74), { pos: [0, .36, 0], rot: [PI / 2, 0, 0] });
  }; c.at([0, o.stand ? L / 2 : 0, 0], o.stand ? [-PI / 2, 0, 0] : PI / 2, go); return { h: o.stand ? L : .7, r: o.stand ? .42 : L / 2, w: o.stand ? .84 : L };
}
// Wedge with its point to the front. The rind is at the back.
function cheese(c, o) {
  const L = 2.4, H = 1.3, a = .42, col = o.color || c.pick(['#ffc94a', '#ffd76a', '#f6b13a']), rind = c.pick([P.rose, '#e88a2e', P.plum]), pts = [[0, 0], ...arc(0, 0, L, L, PI / 2 - a, PI / 2 + a, 6)].map(([x, y]) => [x, y - L * .55]), S = c.S;
  // Drawn from above, then stood up: outline x stays x, outline y becomes -z.
  c.at([0, H / 2, 0], [-PI / 2, 0, 0], () => { c.ext(pts, H, { color: col, mat: 'glaze', b: .09, segs: 2 }); const back = [...arc(0, 0, L + .05, L + .05, PI / 2 - a - .01, PI / 2 + a + .01, 6), ...arc(0, 0, L - .04, L - .04, PI / 2 + a + .01, PI / 2 - a - .01, 6)].map(([x, y]) => [x, y - L * .55]); c.ext(back, H + .04, { color: rind, mat: 'glaze', b: .03 }); }); c.hit(S.prism(pts, H), { pos: [0, H / 2, 0], rot: [-PI / 2, 0, 0] });
  const hole = dark(col, .32), side = sin(a), front = cos(a); for (let i = 0; i < 11; i++) { const e = i % 3 - 1, r = c.rand(.07, .2), u = c.rand(.3, .88), y = c.rand(.2, H - .22); if (e) { const x = e * u * L * side, z = L * .55 - u * L * front; c.ball(r, { pos: [x, y, z], rot: [0, e * (PI / 2 - a), 0], scale: [1, 1, .16], color: hole, n: 12, flat: true }); } else { const v = c.rand(-.6, .6) * u; c.ball(r, { pos: [v * L * side, H, L * .55 - u * L * .95], scale: [1, .14, 1], color: hole, n: 12, flat: true }); } }
  // Somebody has bookmarked this cheese.
  if (o.flag !== false && c.chance(.6)) { c.cyl(.025, .8, { pos: [0, H + .38, -.6], color: P.oak, mat: 'wood', n: 6 }); c.ext([[0, 0], [.5, .14], [0, .3]], .03, { pos: [0, H + .45, -.6], color: P.rose, mat: 'cloth', b: 0 }); } if (o.face) for (const e of [-1, 1]) c.at([0, 0, L * .55], e * (PI / 2 - a), () => { if (e > 0) c.face([-L * .5, .72, .05], .4); }); return { h: H };
}
function pea(c, o) { const col = c.main(P.leaf, '#7cc24f', '#5da545'); c.ball(.4, { pos: [0, .4, 0], color: col, mat: 'glaze', solid: true, n: c.n(.4, 14) }); c.ball(.06, { pos: [0, .79, 0], scale: [1.4, .4, 1.4], color: dark(col, .4), n: 8 }); if (o.face ?? c.chance(.35)) c.face([0, .46, .39], .24, { shut: c.chance(.5) }); }
function carrot(c, o) {
  const L = 2.3, col = o.color || c.pick(['#f27a2a', '#f58c34', '#e86a2c']), make = () => { // axis Y, tip down
    c.turn([[0, -L * .5], [.05, -L * .48], [.16, -L * .32], [.27, -L * .08], [.36, L * .2], [.41, L * .4], [.34, L * .48], [.12, L * .5], [0, L * .47]], { color: col, mat: 'glaze', wave: (a, y) => 1 + .03 * sin(y * 11 + a) });
    for (let i = 0; i < 9; i++) { const y = c.rand(-.3, .42) * L, r = .3 + y * .17, a = c.rand(0, 6); c.tube([[sin(a - .5) * r, y, cos(a - .5) * r], [sin(a) * (r + .012), y - .01, cos(a) * (r + .012)], [sin(a + .5) * r, y, cos(a + .5) * r]], .016, { color: dark(col, .25), m: 4, n: 5 }); }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; c.at([sin(a) * .08, L * .46, cos(a) * .08], a, () => { c.deco(frond(c.rand(.55, .85), .26, .1, 6), { rot: [-1.15 + c.rand(-.2, .3), 0, 0], color: i % 2 ? P.leaf : P.moss, mat: 'cloth' }); }); } if (o.face) c.face([0, L * .22, .37], .26);
  };
  // stand: planted point down with a third of it in the ground. Otherwise it lies along x.
  if (o.stand) { c.at([0, L * .22, 0], [.05, 0, .04], make); c.hit(c.S.cone(.24, .4, L * .7), { pos: [0, L * .35, 0] }); c.ring(.32, .09, { pos: [0, .02, 0], color: '#7a4a36', mat: 'crumb', m: 6 }); return { h: 2.3, r: .5, w: 1, d: 1 }; }
  c.at([0, .36, 0], [0, 0, -PI / 2 + .13], make); c.hit(c.S.cone(.1, .39, L * .97, .08), { pos: [0, .36, 0], rot: [0, 0, -PI / 2 + .13] });
}
// A turned-out jelly that bounces the hero, on its own plate. mould: true gives the copper mould it came from (solid).
function jellymould(c, o) {
  const col = c.main('#e0406a', '#f08a24', '#6fbf45', '#a24fc0'), mat = o.mould ? 'brass' : 'jelly', tone = o.mould ? (o.color || '#d9803f') : col, wave = (a, y) => (y < 1.0 ? 1 + .055 * cos(a * 10) : 1 + .04 * cos(a * 5));
  if (!o.mould) { c.turn([[0, 0, P.milk], [.9, 0], [1.3, .08], [1.36, .12, P.gold], [1.32, .14], [1.0, .08, P.milk], [0, .08]], { mat: 'glaze' }); c.hit(c.S.cyl(1.32, .1), { pos: [0, .05, 0] }); }
  c.turn([[0, .09], [.96, .09], [1.0, .2], [.93, .55], [.86, .72], [.78, .76], [.74, .9], [.66, 1.12], [.58, 1.2], [.5, 1.24], [.42, 1.4], [.24, 1.52], [0, 1.55]], { color: tone, mat, wave, n: 60, soft: false });
  c.hit(c.S.cone(1.0, .52, 1.34, .2), { pos: [0, .74, 0], surface: o.surface ?? (o.mould ? null : { bounce: o.bounce || 16, tag: 'unsafe' }) }); if (!o.mould) { c.ball(.13, { pos: [0, 1.62, 0], color: '#c81f3c', mat: 'glaze' }); c.tube([[0, 1.72, 0], [.03, 1.86, 0], [.12, 1.96, 0]], .015, { color: P.moss, m: 5 }); } else c.ring(.98, .05, { pos: [0, .1, 0], color: P.gold, mat: 'brass' }); if (o.face) c.face([0, .55, .98], .4);
}
function cookie(c, o) {
  const go = () => { const s = c.rand(0, 9), wave = a => 1 + .016 * sin(a * 4 + s) + .01 * sin(a * 7); c.turn([[0, 0, P.crust], [.8, 0], [.93, .07, P.toast], [.94, .15], [.8, .24, mix(P.toast, P.crumb, .4)], [0, .27]], { mat: 'crumb', wave, n: 36 }); const kind = o.kind || c.pick(['chip', 'button', 'chip']);
    if (kind === 'chip') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .23 * sqrt(i) + .05; c.ball(c.rand(.07, .1), { pos: [sin(a) * r, .27, cos(a) * r], scale: [1, .7, 1], color: i % 3 ? '#4a2618' : '#6d3a22', mat: 'glaze', n: 7 }); }
    else { c.ring(.68, .035, { pos: [0, .25, 0], color: P.crust, mat: 'crumb' }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.cyl(.1, .03, { pos: [x * .2, .275, z * .2], color: '#4a2618', n: 10 }); }
    c.hit(c.S.cyl(.93, .26, .06), { pos: [0, .13, 0] }); };
  if (o.stand) { c.at([0, .93, -.13], [PI / 2, 0, 0], go); return { h: 1.86, r: .93, d: .3 }; } go();
}
function sugarcube(c, o) {
  const n = o.count || 1, s = .8; for (let i = 0; i < n; i++) c.at([c.rand(-.05, .05) * (i ? 1 : 0), i * (s + .01), c.rand(-.05, .05) * (i ? 1 : 0)], i ? c.rand(-.3, .3) : 0, () => { c.box(s, s, s, { base: [0, 0, 0], color: o.color || '#fff6f2', mat: 'toy', b: .09, solid: true }); for (let j = 0; j < 14; j++) { const f = j % 5, u = c.rand(-.34, .34), v = c.rand(-.34, .34) + s / 2, p = [[u, v, s / 2], [u, v, -s / 2], [s / 2, v, u], [-s / 2, v, u], [u, s, v - s / 2]][f]; c.box(.05, .05, .05, { pos: p, rot: [j, j * 2, 0], color: j % 4 ? '#ffffff' : '#ffe3ee', mat: j % 4 ? 'glaze' : 'glow', b: .01 }); } });
  if (o.face) c.face([0, .42, s / 2 + .02], .3); return { h: n * (s + .01) };
}
function butter(c, o) {
  const S = c.S, w = 1.7, col = o.color || P.butter; if (o.dish !== false) { c.box(2.4, .08, 1.5, { pos: [0, .06, 0], color: P.milk, mat: 'glaze', b: .04 }); c.box(2.2, .05, 1.3, { pos: [0, .11, 0], color: c.pick([P.teal, P.rose, P.navy]), mat: 'glaze', b: .02 }); for (const e of [-1, 1]) c.ball(.14, { pos: [e * 1.24, .08, 0], scale: [1, .5, 1.4], color: P.gold, mat: 'brass' }); c.hit(S.box(2.4, .13, 1.5, .04), { pos: [0, .065, 0] }); }
  const y = o.dish === false ? 0 : .13; c.box(w, .72, .85, { pos: [0, y + .36, 0], color: col, mat: 'glaze', b: .07, solid: true }); c.box(.22, .7, .84, { pos: [w / 2 + .2, y + .33, 0], rot: [0, 0, -.32], color: light(col, .2), mat: 'glaze', b: .05 });
  // A curl shaved off the top.
  c.tube([[-.7, y + .74, 0], [-.35, y + .8, 0], [-.12, y + 1.0, 0], [-.3, y + 1.16, 0], [-.48, y + 1.04, 0], [-.38, y + .94, 0]], .05, { scale: [1, 1, 1], color: light(col, .35), mat: 'glaze', m: 6, n: 16 }); c.box(.7, .02, .6, { pos: [-.42, y + .725, 0], color: light(col, .45), mat: 'glaze', b: .005 }); for (const x of [-.3, .1, .5]) c.box(.02, .4, .02, { pos: [x, y + .4, .42], color: dark(col, .2), b: .004 }); if (o.face) c.face([0, y + .36, .43], .34); return { h: y + .74 };
}

// Crumbs: a loose handful scattered over radius r. Decoration only, unless solid: true.
function crumbs(c, o) {
  const R = o.r || 1.2, n = o.count || 16, col = o.color; for (let i = 0; i < n; i++) { const a = c.rand(0, TAU), r = sqrt(c.rnd()) * R, s = c.rand(.04, .16) * (i ? 1 : 1.5); c.blob(s, { pos: [sin(a) * r, s * .55, cos(a) * r], detail: 1, amt: .28, freq: 2, color: col || c.pick([P.toast, P.crumb, P.crust, '#e9b36a']), mat: 'crumb' }); if (o.solid === true && s > .1) c.hit(c.S.sphere(s * .9), { pos: [sin(a) * r, s * .5, cos(a) * r], cam: false }); }
}


const def = (h, r, w, d, make, opts = '') => ({ h, r, w, d, make, opts });
export const FOOD = {
  baguette: def(.7, 2, 4, .84, baguette, 'length, stand'), cheese: def(1.32, 1.3, 2, 2.45, cheese, 'flag, face'), pea: def(.8, .4, .8, .8, pea, 'face'), carrot: def(.78, 1.5, 3.1, .9, carrot, 'stand, face'), jellymould: def(1.75, 1.36, 2.7, 2.7, jellymould, 'bounce, mould, face'),
  cookie: def(.27, .94, 1.9, 1.9, cookie, 'stand, kind: chip button'), sugarcube: def(.8, .56, .8, .8, sugarcube, 'count, face'), butter: def(.87, 1.3, 2.7, 1.5, butter, 'dish, face'), crumbs: def(.2, 1.2, 2.4, 2.4, crumbs, 'r, count'),
};
