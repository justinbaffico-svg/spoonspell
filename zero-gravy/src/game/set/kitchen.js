// Crockery, pans and cutlery. Every maker gets the bench from kit.js: x right, y up from the base, z to the front.
import * as THREE from '../../../vendor/three.module.min.js';
import { P, turn, vessel, skin, bloom, dot, sprig, crest, light, dark, mix, arc, drum } from './kit.js';
const { PI, sin, cos, sqrt, asin } = Math, TAU = PI * 2;

// Painted china: a band of flowers, dots or stripes round an outline. n repeats at height y.
function china(c, pts, y, n, s, colors, kind = c.pick(['bloom', 'bloom', 'dots', 'leaves']), from = 0, to = TAU) {
  for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + .5) / n; if (c.o.face && cos(a) > .72) continue; // leave room for a face
    const at = skin(pts, a, y + (kind === 'dots' && i % 2 ? s * .5 : 0), .004), col = colors[i % colors.length];
    if (kind === 'bloom') { bloom(c, at, s, col, P.butter); const b = skin(pts, a + (to - from) / n / 2, y - s * .2, .004); sprig(c, b, s * .8, P.leaf, i % 2 ? .9 : -.9); } else if (kind === 'dots') dot(c, at, s * .5, col); else { sprig(c, at, s, P.leaf, .8); sprig(c, at, s, P.moss, -.8); dot(c, { ...at, pos: skin(pts, a, y - s * .35, .004).pos }, s * .22, col); } }
}
// Round-bottomed vessel that matches the `bowl` collision exactly. R middle radius, t wall, cy centre height, lip rim height above the centre.
function bowlWall(R, t, lip, n = 9) { const a1 = asin(lip / R), o = [], i = []; for (let j = 0; j <= n; j++) { const a = -PI / 2 + (a1 + PI / 2) * j / n; o.push([cos(a) * (R + t / 2), sin(a) * (R + t / 2)]); i.unshift([cos(a) * (R - t / 2), sin(a) * (R - t / 2)]); } const w = cos(a1) * R; return [o, [[w + t * .35, lip + t * .38], [w, lip + t * .52], [w - t * .35, lip + t * .38]], i]; }
const lift = (pts, y) => pts.map(p => [p[0], p[1] + y, ...p.slice(2)]);
// Level liquid inside a vessel; solid unless told otherwise, so the hero wades instead of vanishing.
function fill(c, r, y, o, color) { c.cyl(r, .06, { pos: [0, y - .03, 0], color: o.fillColor || color, mat: o.fillMat || 'soup', b: .01, n: c.n(r, 16), solid: o.fillSolid !== false, surface: o.fillSurface, shadow: false, flat: true, wonk: false }); }
// Loop handle: a bent tube with a chunky collision to match. o: { x, y, w: reach, h: height }
function loop(c, x, y, w, h, r, p) { c.tube([[x - .06, y + h * .5, 0], [x + w * .55, y + h * .56, 0], [x + w, y + h * .2, 0], [x + w * .85, y - h * .25, 0], [x + w * .3, y - h * .5, 0], [x - .1, y - h * .48, 0]], r, p); c.hit(c.S.box(r * 2, h * .9, r * 2, r), { pos: [x + w * .92, y, 0], cam: false }); c.hit(c.S.box(w, r * 2, r * 2, r), { pos: [x + w * .45, y + h * .52, 0], cam: false }); }
// Turns lying cutlery (made along Z from -L/2 to L/2) upright when asked.
const upright = (c, o, L, fn) => { if (!o.stand) { fn(c); return {}; } c.at([0, L / 2, 0], [-PI / 2, 0, 0], fn); return { h: L, r: .35, d: .3 }; };

function teapot(c, o) {
  const col = c.main(P.cream, P.teal, P.coral, P.sky, P.plum, P.butter), pale = o.color ? light(col, .7) : col === P.cream ? P.cream : light(col, .75), trim = c.pick([P.rose, P.plum, P.teal]), S = c.S;
  const body = [[0, 0], [.55, 0], [.62, .05], [.6, .12], [.82, .3], [1, .62], [1.04, .92], [.94, 1.24], [.72, 1.5], [.55, 1.6]];
  c.turn([[0, 0, trim], [.55, 0], [.62, .05], [.6, .12, col], [.82, .3], [1, .62, pale], [1.04, .92], [.95, 1.22, col], [.72, 1.5], [.57, 1.6], [0, 1.6]], { mat: 'glaze' });
  china(c, body, .92, 7, .2, [P.rose, P.coral, P.plum], undefined, .75, TAU - .75);
  c.ring(.575, .05, { pos: [0, 1.6, 0], color: P.gold, mat: 'brass' });
  c.turn([[.52, 1.6, col], [.5, 1.68], [.3, 1.82], [.12, 1.87], [.1, 1.94, P.gold], [.17, 2.0], [.19, 2.08], [.12, 2.18], [0, 2.2]], { mat: 'glaze' });
  c.tube([[.8, .5, 0], [1.2, .62, 0], [1.42, 1.02, 0], [1.72, 1.42, 0]], t => .25 - .13 * t, { color: col, mat: 'glaze', m: 12, n: 14 }); c.ring(.12, .035, { pos: [1.73, 1.45, 0], rot: [0, 0, -.7], color: P.gold, mat: 'brass' });
  c.tube([[-.82, 1.32, 0], [-1.25, 1.5, 0], [-1.62, 1.22, 0], [-1.5, .75, 0], [-.92, .5, 0]], .095, { color: trim, mat: 'glaze', m: 10, n: 22 });
  if (o.face) c.face([0, .95, 1.02], .42);
  else crest(c, skin(body, 0, .92, .01), .5, trim);
  c.hit(S.egg(1.03, .82), { pos: [0, .82, 0] }); c.hit(S.cyl(.56, .5, .1), { pos: [0, 1.48, 0] }); c.hit(S.sphere(.19), { pos: [0, 2.02, 0] });
  c.hit(S.capsule(.17, .8), { pos: [1.35, .98, 0], rot: [0, 0, -.72] }); c.hit(S.box(.18, .85, .2, .08), { pos: [-1.52, 1, 0] }); c.hit(S.box(.7, .18, .2, .08), { pos: [-1.18, 1.44, 0] });
}

function teacup(c, o) {
  const R = 1, t = .12, cy = 1.14, lip = .24, col = c.main(P.cream, P.mint, P.pink, P.sky, P.butter), trim = c.pick([P.rose, P.teal, P.plum]), [a, b, d] = bowlWall(R, t, lip);
  const pts = lift([...a.slice(0, 7), [...a[7], light(col, .75)], [...a[8]], [...a[9], P.gold], ...b, [...d[0], P.milk], ...d.slice(1)], cy); pts[0][2] = col;
  c.turn([[.0, 0, trim], [.5, 0], [.54, .04], [.5, .12], [.36, .2]], { mat: 'glaze' }); c.turn(pts, { mat: 'glaze', n: c.n(1, 20) });
  china(c, lift(a, cy), cy - .12, 8, .17, [trim, P.coral, P.plum], undefined, PI * .5 + .45, PI * 2.5 - .45); loop(c, .98, cy - .1, .52, .75, .075, { color: trim, mat: 'glaze', m: 10, n: 22 });
  c.hit(c.S.bowl(R, t, lip), { pos: [0, cy, 0] }); c.hit(c.S.cyl(.5, .2), { pos: [0, .1, 0] }); if (o.fill) fill(c, sqrt(.94 ** 2 - (cy - .22 - o.fill * 1.0) ** 2) || .5, .22 + o.fill, o, '#b5672c');
  if (o.face) c.face([0, cy - .1, 1.05], .36);
}

function dish(c, R, h, o, kind) {
  const col = c.main(P.cream, P.milk), trim = o.trim || c.pick([P.rose, P.teal, P.plum, P.navy, P.coral]), f = R * .62, t = R * .035;
  const outside = [[0, 0], [f * .8, 0], [f * .86, h * .12], [f, h * .2], [R * .97, h * .93]];
  c.turn([[0, 0, col], [f * .8, 0], [f * .86, h * .12], [f, h * .2], [R * .97, h * .93], [R, h, P.gold], [R * .985, h + t * .5], [R * .95, h + t * .5, trim], [R * .86, h * .86, col], [R * .8, h * .75], [f * 1.02, h * .2 + t], [f * .93, h * .2 + t * .8, trim], [f * .9, h * .2 + t * .8, col], [0, h * .2 + t * .8]], { mat: 'glaze', n: c.n(R, 24, 72) });
  const n = kind === 'saucer' ? 10 : 14; const top = [[f, h * .2 + t], [R * .95, h + t * .5]]; for (let i = 0; i < n; i++) { const a = TAU * i / n, u = .52, r = f + (R * .95 - f) * u, y = h * .2 + t + (h * .8) * u * .95, nn = [-sin(a) * .35, 1, -cos(a) * .35], l = Math.hypot(...nn); const at = { pos: [sin(a) * r, y + .012 * R * .5, cos(a) * r], n: nn.map(v => v / l) }; if (i % 2) sprig(c, at, R * .1, P.leaf, a); else bloom(c, at, R * .075, i % 4 ? P.coral : trim); } void top; void outside;
  if (kind === 'plate' && !o.plain) crest(c, { pos: [0, h * .2 + t * .8, 0], n: [0, 1, .0001] }, R * .42, trim);
  const y0 = h * .2 + t * .8; c.hit(c.S.cyl(f, y0, .02), { pos: [0, y0 / 2, 0] }); c.hit(c.S.flare(f * .98, R * .96, h * .8, t * 1.7), { pos: [0, h * .6 + t * .2, 0] }); return { floor: y0 };
}
const saucer = (c, o) => dish(c, 1.8, .26, o, 'saucer'), plate = (c, o) => dish(c, 2.2, .36, o, 'plate');

function fork(c, o) {
  const col = o.color || P.steel, grip = c.pick([P.rose, P.teal, P.plum, P.honey]), mat = 'metal';
  return upright(c, o, 3, () => {
    c.loft([[-1.5, .06, .1, .05], [-1.44, .06, .24, .09], [-1.2, .06, .29, .11], [-.8, .08, .22, .1], [-.3, .15, .13, .09], [.12, .17, .13, .09], [.34, .13, .3, .08], [.5, .09, .52, .08], [.72, .07, .56, .08], [.8, .07, .55, .07]].map(([z, y, w, t]) => ({ z, y, w, t })), { color: col, mat, n: 14 });
    for (let i = 0; i < 4; i++) { const x = -.2175 + i * .145; c.loft([[.74, .07, .11, .075], [1.0, .06, .105, .075], [1.25, .09, .1, .07], [1.44, .16, .075, .055], [1.5, .19, .03, .03]].map(([z, y, w, t]) => ({ x, z, y, w, t })), { color: col, mat, n: 8 }); c.strip([[.74, .07], [1.12, .07], [1.5, .17]], .11, .08, { x }); }
    c.loft([[-1.36, .085, .1, .09], [-1.3, .095, .2, .1], [-1.05, .09, .2, .1], [-.86, .1, .08, .08]].map(([z, y, w, t]) => ({ z, y, w, t })), { color: grip, mat: 'glaze', n: 10 });
    c.strip([[-1.48, .06], [-.8, .08], [-.3, .15], [.12, .17], [.42, .11]], [.27, .24, .14, .13, .4], .1); c.strip([[.45, .1], [.76, .07]], .54, .08);
  });
}
function spoon(c, o) {
  const col = o.color || P.steel, grip = c.pick([P.rose, P.teal, P.plum, P.honey]), mat = 'metal', S = c.S;
  return upright(c, o, 3, () => {
    c.loft([[-1.5, .06, .1, .05], [-1.44, .06, .24, .09], [-1.2, .06, .29, .11], [-.8, .08, .22, .1], [-.3, .15, .13, .09], [.15, .22, .13, .09], [.42, .22, .16, .08], [.56, .2, .24, .05]].map(([z, y, w, t]) => ({ z, y, w, t })), { color: col, mat, n: 14 });
    // The bowl of the spoon: a ball bowl squashed flat and stretched long.
    const [a, b, d] = bowlWall(1, .1, .02, 7), q = [.36, .25, .54]; c.turn([...a, ...b, ...d].map(p => [...p]), { pos: [0, .265, .98], scale: q, color: col, mat, n: c.n(.5, 20, 40) }); c.hit(S.stretch(S.bowl(1, .16, .02), ...q), { pos: [0, .265, .98] });
    c.loft([[-1.36, .085, .1, .09], [-1.3, .095, .2, .1], [-1.05, .09, .2, .1], [-.86, .1, .08, .08]].map(([z, y, w, t]) => ({ z, y, w, t })), { color: grip, mat: 'glaze', n: 10 });
    c.strip([[-1.48, .06], [-.8, .08], [-.3, .15], [.15, .22], [.5, .22]], [.27, .24, .14, .14, .16], .1);
  });
}
function knife(c, o) {
  const col = o.color || P.steel, grip = c.pick([P.rose, P.teal, P.plum, P.cream]);
  return upright(c, o, 3, () => {
    c.loft([[-1.5, .07, .12, .08], [-1.45, .07, .23, .13], [-1.1, .07, .27, .14], [-.5, .07, .22, .13], [-.3, .07, .2, .13]].map(([z, y, w, t]) => ({ z, y, w, t })), { color: grip, mat: 'glaze', n: 12 });
    c.box(.26, .16, .1, { pos: [0, .08, -.26], color: P.gold, mat: 'brass', b: .03 }); for (const z of [-1.2, -.85, -.5]) c.ball(.045, { pos: [0, .14, z], scale: [1, .4, 1], color: P.gold, mat: 'brass', n: 10 });
    // Blade: straight back on the left, belly on the right, rounded school-safe tip.
    c.ext([[-.13, .2], [-.145, -.4], [-.15, -.9], [-.145, -1.2], ...arc(.02, -1.28, .165, .22, PI, TAU, 9).slice(1, -1), [.195, -1.2], [.215, -.95], [.205, -.4], [.16, .06], [.1, .22]], .07, { pos: [0, .07, 0], rot: [-PI / 2, 0, 0], color: col, mat: 'metal', b: .03 });
    c.box(.02, .012, 1.0, { pos: [-.08, .107, .6], color: dark(P.steel, .25), mat: 'metal', b: .004 });
    c.strip([[-1.5, .07], [-.24, .07]], .24, .13); c.strip([[-.24, .07], [1.24, .07]], .33, .07); c.strip([[1.24, .07], [1.42, .07]], .25, .07);
  });
}

function ladlebig(c, o) {
  const col = o.color || P.gold, mat = 'brass', R = .72, t = .09, cy = .78, [a, b, d] = bowlWall(R, t, .1); c.turn(lift([...a, ...b, ...d], cy), { color: col, mat }); c.hit(c.S.bowl(R, t, .1), { pos: [0, cy, 0] });
  c.turn([[0, 0], [.3, 0], [.34, .05], [.3, .1], [0, .1]], { color: P.plum, mat: 'glaze' });
  c.tube([[0, .8, -.68], [0, 1.3, -.82], [0, 2.4, -.98], [0, 3.05, -1.02], [0, 3.3, -.82], [0, 3.18, -.56]], u => .085 - u * .02, { color: col, mat, m: 10, n: 26 });
  c.cyl(.13, .7, { pos: [0, 2.35, -.975], rot: [-.1, 0, 0], color: c.pick([P.rose, P.plum, P.teal]), mat: 'glaze' }); c.hit(c.S.capsule(.1, 2.3), { pos: [0, 1.95, -.93], rot: [-.1, 0, 0], cam: false }); if (o.fill) fill(c, .62, .78, o, '#8a4a22');
}
function whiskbig(c, o) {
  const grip = c.main(P.rose, P.teal, P.plum, P.honey);
  c.at([0, o.lie ? .55 : 0, o.lie ? -1.5 : 0], o.lie ? [PI / 2, 0, 0] : 0, () => {
    c.turn([[0, 0, P.gold], [.22, 0], [.28, .06], [.24, .14, grip], [.2, .3], [.26, .6], [.22, .95], [.17, 1.12, P.gold], [.24, 1.18], [.22, 1.3], [0, 1.32]], { mat: 'glaze' });
    for (let i = 0; i < 4; i++) { const a = PI * i / 4, x = cos(a), z = sin(a), w = .56 - i * .02; c.tube([[.1, 1.2], [.34, 1.55], [w, 2.15], [w * .75, 2.7], [0, 2.92], [-w * .75, 2.7], [-w, 2.15], [-.34, 1.55], [-.1, 1.2]].map(([r, y]) => [r * x, y - i * .02 * (y > 2.5 ? 1 : 0), r * z]), .035, { color: P.steel, mat: 'metal', m: 6, n: 26 }); }
    c.hit(c.S.cyl(.24, 1.3, .08), { pos: [0, .65, 0], cam: false }); c.hit(c.S.stretch(c.S.sphere(1), .54, .78, .54), { pos: [0, 2.1, 0], cam: false });
  }); if (o.lie) return { h: 1.1, r: 1.5, d: 3 };
}
function rollingpin(c, o) {
  const L = o.length || 3, w = L * .3, col = c.main(P.oak, P.crumb), grip = c.pick([P.rose, P.teal, P.plum, P.coral]);
  c.at([0, .4, 0], [0, 0, PI / 2], () => {
    c.turn(drum(.4, .4, w * 2, .07), { color: col, mat: 'wood', n: c.n(.4, 18) }); for (const y of [-w * .8, w * .8]) c.turn(drum(.408, .408, .09, .02), { pos: [0, y, 0], color: grip, mat: 'glaze', n: c.n(.4, 18) });
    for (const e of [-1, 1]) { c.cyl(.1, L * .06, { pos: [0, e * L * .32, 0], color: P.gold, mat: 'brass' }); c.at([0, e * L * .33, 0], [0, 0, e > 0 ? 0 : PI], () => c.turn([[0, 0], [.13, 0], [.17, L * .04], [.19, L * .09], [.13, L * .15], [0, L * .17]], { color: grip, mat: 'glaze' })); }
    c.hit(c.S.cyl(.4, w * 2, .07)); c.hit(c.S.capsule(.15, L - .32));
  });
}

// Straight-sided pan you can stand in. Returns nothing; r is the inner radius.
function pan(c, r, h, t, y0, col, inside, o) {
  c.turn(vessel([[0, y0], [r + t - .1, y0], [r + t - .02, y0 + .04], [r + t, y0 + .14], [r + t, h - .06]], t, inside), { color: col, mat: o.mat || 'glaze', n: c.n(r, 24, 64) }); c.ring(r + t * .6, t * .75, { pos: [0, h - .02, 0], color: P.steel, mat: 'metal' });
  c.hit(c.S.pipe(r, h - y0, t), { pos: [0, (h + y0) / 2, 0] }); c.hit(c.S.cyl(r + t, t, .02), { pos: [0, y0 + t / 2, 0] });
}
function lidOn(c, r, y, col) { c.turn([[r + .08, y, P.steel], [r + .1, y + .06], [r + .02, y + .1, col], [r * .72, y + .24], [r * .3, y + .34], [.12, y + .36, P.ink], [.1, y + .46], [.2, y + .52], [.22, y + .6], [.14, y + .68], [0, y + .7]], { mat: 'glaze' }); c.hit(c.S.cone(r + .08, r * .3, .34), { pos: [0, y + .17, 0] }); c.hit(c.S.cyl(.2, .36), { pos: [0, y + .5, 0] }); }
function saucepan(c, o) {
  const col = c.main(P.coral, P.teal, P.butter, P.sky, P.plum), r = 1.1, h = 1.15; pan(c, r, h, .1, 0, col, P.milk, o);
  c.cyl(.16, .2, { pos: [r + .16, .86, 0], rot: [0, 0, PI / 2], color: P.steel, mat: 'metal' }); c.tube([[r + .1, .86, 0], [r + .6, .9, 0], [r + 1.6, 1.0, 0]], u => .1 + .035 * sin(u * PI), { color: P.walnut, mat: 'wood', m: 10, n: 12 }); c.ring(.09, .03, { pos: [r + 1.74, 1.01, 0], rot: [PI / 2, 0, 0], color: P.gold, mat: 'brass' }); c.hit(c.S.capsule(.12, 1.4), { pos: [r + .85, .94, 0], rot: [0, 0, PI / 2 + .09] });
  if (o.lid) lidOn(c, r, h, col); if (o.fill) fill(c, r, .1 + o.fill * (h - .2), o, '#e8913c'); if (o.face) c.face([0, .6, r + .12], .4); if (o.lid) return { h: h + .7 };
}
function stockpot(c, o) {
  const col = c.main(P.steel, P.steel, P.brass), metal = !o.color, r = 1.4, h = 2.2; pan(c, r, h, .1, 0, col, light(col, .2), { mat: metal ? 'metal' : 'glaze' });
  for (const y of [.5, 1.72]) c.ring(r + .1, .035, { pos: [0, y, 0], color: P.gold, mat: 'brass' });
  for (const e of [-1, 1]) { c.tube([[e * (r + .05), 1.62, -.34], [e * (r + .34), 1.6, -.3], [e * (r + .42), 1.6, 0], [e * (r + .34), 1.6, .3], [e * (r + .05), 1.62, .34]], .075, { color: P.gold, mat: 'brass', m: 8, n: 18 }); c.hit(c.S.box(.44, .15, .8, .06), { pos: [e * (r + .22), 1.6, 0] }); }
  crest(c, { pos: [0, 1.1, r + .11], n: [0, 0, 1] }, .85); if (o.lid) lidOn(c, r, h, P.plum); if (o.fill) fill(c, r, .1 + o.fill * (h - .2), o, '#e8913c'); if (o.lid) return { h: h + .7 };
}
function fryingpan(c, o) {
  const col = c.main(P.char, P.navy, P.rose), S = c.S;
  c.turn([[0, 0, P.char], [1.25, 0], [1.32, .05, col], [1.62, .4], [1.66, .46, P.steel], [1.6, .48, P.iron], [1.54, .42], [1.24, .1], [0, .1]], { mat: 'glaze', n: c.n(1.6, 24, 64) });
  c.tube([[1.5, .36, 0], [2.0, .5, 0], [2.6, .56, 0], [3.5, .5, 0]], u => .09 + .06 * sin(u * PI), { color: P.walnut, mat: 'wood', m: 10, n: 16 }); c.cyl(.13, .2, { pos: [1.72, .42, 0], rot: [0, 0, PI / 2 + .25], color: P.steel, mat: 'metal' }); c.ring(.09, .03, { pos: [3.62, .5, 0], color: P.gold, mat: 'brass' });
  c.hit(S.cyl(1.28, .1, .02), { pos: [0, .05, 0] }); c.hit(S.flare(1.27, 1.6, .38, .09), { pos: [0, .27, 0] }); c.hit(S.capsule(.13, 1.8), { pos: [2.6, .5, 0], rot: [0, 0, PI / 2] }); if (o.egg) c.at([0, .09, 0], 0, () => egg(c, o));
}
function egg(c, o) {
  const s = c.rand(0, 9), wave = a => 1 + .1 * sin(a * 3 + s) + .06 * sin(a * 5 + s * 2); c.turn([[0, 0, '#fff4e2'], [1.0, 0], [1.08, .04], [1.0, .1, '#fffdf6'], [.7, .13], [.5, .16], [0, .17]], { mat: 'glaze', wave, n: 40 }); c.turn([[1.05, .015, '#e2a45c'], [1.13, .03], [1.06, .06]], { wave, n: 40, mat: 'glaze' });
  const x = c.rand(-.1, .1), z = c.rand(-.1, .1), y = o.color || '#ffb52e'; c.ball(.42, { pos: [x, .15, z], scale: [1, .74, 1], color: y, mat: 'glaze' }); c.ball(.07, { pos: [x - .14, .42, z + .12], scale: [1.6, .5, 1], color: '#fff6cf', mat: 'glow', n: 8 });
  c.hit(c.S.cyl(1.02, .14, .05), { pos: [0, .07, 0] }); c.hit(c.S.egg(.42, .31), { pos: [x, .15, z] }); if (o.face) c.face([x, .3, z + .37], .2);
}

function toaster(c, o) {
  const col = c.main(P.coral, P.teal, P.butter, P.sky, P.cream), S = c.S, w = 2.6, h = 1.75, d = 1.5;
  for (const x of [-.95, .95]) for (const z of [-.5, .5]) c.cyl(.14, .16, { pos: [x, .08, z], color: P.ink });
  c.box(w * .96, .3, d * .96, { pos: [0, .27, 0], color: P.steel, mat: 'metal', b: .08 }); c.box(w, h - .3, d, { pos: [0, .3 + (h - .3) / 2, 0], color: col, mat: 'glaze', b: .34 }); c.box(w * .8, .06, d * .72, { pos: [0, h, 0], color: P.steel, mat: 'metal', b: .03 }); c.hit(S.box(w, h, d, .3), { pos: [0, h / 2 + .02, 0] });
  for (const z of [-.26, .26]) { c.box(1.7, .04, .28, { pos: [0, h + .025, z], color: '#2a1626', b: .015 }); c.box(1.56, .02, .1, { pos: [0, h + .045, z], color: P.ember, mat: 'glow', b: .008 }); if (o.pop) { const up = o.pop === true ? .55 : o.pop; c.at([0, h - .5 + up, z], c.rand(-.03, .03), () => slice(c, 1.35, 1.3, .2, true, o)); } }
  c.box(.06, .8, .1, { pos: [w / 2 + .005, 1.05, 0], color: '#2a1626', b: .02 }); c.box(.3, .14, .4, { pos: [w / 2 + .12, o.pop ? 1.3 : .8, 0], color: P.ink, b: .06 }); c.cyl(.18, .1, { pos: [w / 2 + .02, .5, .42], rot: [0, 0, PI / 2], color: P.gold, mat: 'brass' });
  // It was marked by a teacher, and got a badge for it.
  if (o.face) c.face([0, 1.05, d / 2 + .03], .6); else crest(c, { pos: [0, 1.02, d / 2 + .01], n: [0, 0, 1] }, .72, c.pick([P.plum, P.rose, P.navy])); for (const x of [-.95, .95]) c.box(.07, .8, .05, { pos: [x, 1, d / 2], color: light(col, .5), mat: 'glaze', b: .02 }); return { h: h + .05 };
}
// One slice standing up: two bumps on top, crust all round, pores.
function slice(c, w, h, t, solid, o = {}) {
  const pts = [[-w * .42, 0], [w * .42, 0], [w * .45, .05], [w * .44, h * .55], ...arc(w * .3, h * .76, w * .2, h * .23, -.5, PI * .75, 8), ...arc(-w * .3, h * .76, w * .2, h * .23, PI * .25, PI + .5, 8), [-w * .44, h * .55], [-w * .45, .05]], inner = pts.map(([x, y]) => [x * .88, h * .5 + (y - h * .5) * .88]), crumb = o.color || P.crumb;
  c.ext(pts, t, { color: P.crust, mat: 'crumb', b: t * .28, segs: 2 }); for (const e of [-1, 1]) { c.ext(inner, .05, { pos: [0, 0, e * (t / 2 + .004)], color: mix(crumb, P.toast, .25), mat: 'crumb', b: .015 }); }
  for (let i = 0; i < 12; i++) { const e = i % 2 ? 1 : -1; c.ball(c.rand(.02, .05) * w, { pos: [c.rand(-.34, .34) * w, c.rand(.1, .8) * h, e * (t / 2 + .022)], scale: [1, c.rand(.6, 1), .3], color: mix(P.toast, P.crust, .3), n: 6 }); }
  if (solid) c.hit(c.S.box(w * .92, h * .95, t, .08), { pos: [0, h * .49, 0] });
}
function toast(c, o) {
  const w = 2, h = 2, t = .36; const go = () => slice(c, w, h, t, true, o); if (o.stand) go(); else c.at([0, t / 2, h / 2], [-PI / 2, 0, 0], go);
  if (o.stand) { if (o.face) c.face([0, 1, t / 2 + .05], .45); return { h, r: 1, d: t }; }
  const top = o.top ?? c.pick(['butter', 'jam', 'none', 'butter']); if (top === 'butter') { c.box(.56, .16, .5, { pos: [.05, t + .1, .1], rot: [0, .4, .02], color: P.butter, mat: 'glaze', b: .05 }); c.blob(.55, { pos: [.05, t + .02, .1], scale: [1.1, .06, .9], color: '#ffe48a', mat: 'glaze', flat: .5 }); c.hit(c.S.box(.56, .16, .5, .05), { pos: [.05, t + .1, .1], rot: [0, .4, 0] }); } else if (top === 'jam') { c.blob(.72, { pos: [0, t + .02, 0], scale: [1, .1, 1], amt: .25, color: '#c8284e', mat: 'jelly' }); for (let i = 0; i < 4; i++) c.ball(.07, { pos: [c.rand(-.4, .4), t + .07, c.rand(-.4, .4)], color: '#8d1638', mat: 'glaze', n: 8 }); } return { h: t, r: 1.15 };
}

function kettle(c, o) {
  const col = c.main(P.rose, P.teal, P.brass, P.navy, P.coral), mat = o.color || col !== P.brass ? 'glaze' : 'brass', S = c.S, pts = [[0, .06], [.88, .06], [.96, .14], [.96, .3], [.9, .7], [.72, 1.14], [.5, 1.36]];
  c.turn([[0, 0, P.iron], [.8, 0], [.84, .06], [.9, .08, P.steel], [.97, .16], [.96, .28, col], [.9, .7], [.72, 1.14], [.48, 1.37], [.46, 1.4, P.steel], [.4, 1.44], [.36, 1.44, col], [.22, 1.54], [.08, 1.57], [.07, 1.62, P.ink], [.13, 1.68], [.1, 1.78], [0, 1.8]], { mat, n: c.n(.95, 20) });
  c.tube([[.7, .62, 0], [1.08, .8, 0], [1.3, 1.16, 0], [1.42, 1.3, 0]], u => .2 - .1 * u, { color: col, mat, m: 10, n: 12 }); c.ring(.1, .035, { pos: [1.44, 1.33, 0], rot: [0, 0, -.8], color: P.gold, mat: 'brass' }); c.ball(.1, { pos: [1.52, 1.4, 0], color: P.gold, mat: 'brass' });
  c.tube([[-.66, 1.18, 0], [-.7, 1.75, 0], [-.36, 2.12, 0], [.36, 2.12, 0], [.7, 1.75, 0], [.66, 1.18, 0]], .055, { color: P.steel, mat: 'metal', m: 8, n: 26 }); c.tube([[-.34, 2.13, 0], [0, 2.17, 0], [.34, 2.13, 0]], .11, { color: P.walnut, mat: 'wood', m: 10, n: 8 });
  if (o.face) c.face([0, .62, .93], .4); else { const at = skin(pts, 0, .62, .01); c.cyl(.27, .06, { pos: at.pos, rot: [PI / 2 - .12, 0, 0], color: P.gold, mat: 'brass' }); c.cyl(.21, .07, { pos: [0, .62, at.pos[2] + .012], rot: [PI / 2 - .12, 0, 0], color: P.milk }); c.box(.025, .17, .02, { pos: [.04, .67, at.pos[2] + .05], rot: [-.1, 0, -.6], color: P.rose, b: .005 }); }
  c.hit(S.cone(.97, .5, 1.36, .1), { pos: [0, .7, 0] }); c.hit(S.cone(.42, .12, .4), { pos: [0, 1.55, 0] }); c.hit(S.capsule(.13, .55), { pos: [1.15, .98, 0], rot: [0, 0, -.75] }); c.hit(S.box(1, .16, .16, .07), { pos: [0, 2.12, 0], cam: false }); for (const e of [-1, 1]) c.hit(S.box(.12, .8, .12, .05), { pos: [e * .67, 1.55, 0], cam: false });
}

const SWEETS = [P.rose, P.butter, P.teal, P.coral, P.lilac, P.leaf];
function jar(c, o) {
  const S = c.S, lid = c.main(P.rose, P.teal, P.plum, P.honey, P.navy), what = o.fill || c.pick(['sweets', 'buttons', 'pickles', 'pasta', 'ink']);
  c.turn([[0, 0], [.68, 0], [.78, .08], [.8, .2], [.8, 1.3], [.74, 1.5], [.6, 1.62], [.58, 1.7]], { color: '#d9f2f0', mat: 'glass', flat: true, shadow: false }); c.ring(.6, .05, { pos: [0, 1.66, 0], color: '#e6f7f5', mat: 'glass', shadow: false });
  if (what === 'ink' || what === 'pickles') c.turn(drum(.72, .72, 1.1, .1), { pos: [0, .62, 0], color: what === 'ink' ? '#4a3f9a' : '#b5c65a', mat: 'jelly', shadow: false });
  if (what === 'pickles') for (let i = 0; i < 6; i++) { const a = i * 1.05; c.ball(.15, { pos: [sin(a) * .52, .55 + (i % 3) * .1, cos(a) * .52], scale: [1, 2.4, 1], color: '#5f8c34', mat: 'glaze', n: 9 }); }
  else if (what !== 'ink') for (let l = 0; l < 4; l++) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + l * .45, p = [sin(a) * .56, .2 + l * .29, cos(a) * .56], col = what === 'pasta' ? P.crumb : c.pick(SWEETS), rot = [c.rand(0, 3), c.rand(0, 3), 0]; if (what === 'sweets') c.ball(.2, { pos: p, color: col, mat: 'glaze', n: 9 }); else if (what === 'buttons') c.cyl(.2, .09, { pos: p, rot, color: col, mat: 'glaze', n: 10 }); else c.box(.12, .44, .12, { pos: p, rot, color: col, b: .04 }); }
  c.turn([[.62, 1.68, lid], [.7, 1.7], [.72, 1.76], [.72, 1.9], [.66, 1.97], [.2, 2.0, P.gold], [.18, 2.05], [.2, 2.14], [.12, 2.22], [0, 2.23]], { mat: 'glaze' });
  c.label(.805, .78, 1.0, .52); c.label(.82, .94, .72, .06, { color: lid }); for (const [i, w] of [.6, .66, .42].entries()) c.label(.82, .82 - i * .09, w, .028, { color: P.ink });
  c.hit(S.cyl(.8, 1.62, .12), { pos: [0, .81, 0] }); c.hit(S.cyl(.72, .32, .07), { pos: [0, 1.82, 0] }); c.hit(S.sphere(.18), { pos: [0, 2.08, 0] });
}
function jamjar(c, o) {
  const jam = c.main('#d02a52', '#f08a24', '#7a2f8f', '#4d9a3a'), cloth = c.pick([P.rose, P.teal, P.navy]), a = new THREE.Color(cloth).getHexString(), S = c.S;
  c.turn(drum(.6, .6, .95, .1), { pos: [0, .5, 0], color: jam, mat: 'jelly' }); for (let i = 0; i < 7; i++) c.ball(.09, { pos: [sin(i * .9) * .54, .2 + (i * .37 % .7), cos(i * .9) * .54], color: dark(jam, .35), mat: 'glaze', n: 7 }); c.turn([[0, 0], [.58, 0], [.66, .07], [.68, .16], [.68, .85], [.62, 1.0], [.56, 1.06]], { color: '#e6f7f5', mat: 'glass', flat: true, shadow: false });
  // Gingham cap with a frill.
  c.turn([[.76, .98], [.62, 1.08], [.6, 1.13], [.64, 1.26], [.55, 1.33], [0, 1.36]], { mat: 'cloth', n: 48, paint: (q, i) => ((Math.floor(q / TAU * 24 + .001) + i) % 2 ? '#' + a : P.milk), wave: (q, y) => (y < 1.05 ? 1 + .06 * sin(q * 12) : 1) }); c.ring(.61, .04, { pos: [0, 1.1, 0], color: P.gold, mat: 'brass' });
  c.label(.685, .5, .86, .5); c.ball(.13, { pos: [0, .47, .71], scale: [1, 1, .3], color: jam, mat: 'glaze', n: 12 }); sprig(c, { pos: [0, .58, .725], n: [0, 0, 1] }, .13, P.leaf, -.7); if (o.face) c.face([0, .5, .74], .28); c.hit(S.cyl(.68, 1.04, .1), { pos: [0, .52, 0] }); c.hit(S.cyl(.63, .3, .08), { pos: [0, 1.2, 0] });
}
function peppermill(c, o) {
  const col = c.main(P.walnut, P.rose, P.teal, P.navy), top = o.color ? light(col, .2) : c.pick([P.butter, P.cream, col]); c.turn([[0, 0, P.gold], [.5, 0], [.54, .05], [.5, .12, col], [.5, .3], [.36, .55], [.27, .85], [.3, 1.15], [.42, 1.4], [.4, 1.5, P.gold], [.44, 1.54], [.4, 1.6, top], [.44, 1.75], [.4, 2.0], [.24, 2.18], [.1, 2.22], [.08, 2.27, P.gold], [.13, 2.34], [.1, 2.44], [0, 2.46]], { mat: 'glaze' });
  c.tube([[0, 2.36, 0], [.3, 2.4, 0], [.62, 2.36, 0]], .045, { color: P.gold, mat: 'brass', m: 7 }); c.ball(.11, { pos: [.64, 2.42, 0], color: P.ink, mat: 'glaze' }); if (o.face !== false) c.face([0, 1.8, .42], .28, { shut: c.chance(.5) });
  c.hit(c.S.cone(.52, .3, .8, .06), { pos: [0, .4, 0] }); c.hit(c.S.cone(.28, .42, .75, .06), { pos: [0, 1.12, 0] }); c.hit(c.S.cyl(.42, .72, .14), { pos: [0, 1.86, 0] }); c.hit(c.S.sphere(.13), { pos: [0, 2.34, 0] });
}
function saltshaker(c, o) {
  const col = c.main(P.milk, P.pink, P.mint, P.sky); c.turn([[0, 0, col], [.5, 0], [.57, .07], [.55, .2], [.44, .85], [.42, 1.0, P.steel], [.47, 1.03], [.46, 1.2], [.3, 1.42], [0, 1.5]], { mat: 'glaze', wave: (a, y) => (y > .1 && y < .95 ? 1 - .05 * Math.abs(sin(a * 4)) : 1), n: 32 });
  for (let i = 0; i < 7; i++) { const a = i * TAU / 6, r = i === 6 ? 0 : .2; c.ball(.035, { pos: [sin(a) * r, i === 6 ? 1.5 : 1.45, cos(a) * r], scale: [1, .5, 1], color: P.ink, n: 6 }); } if (o.face !== false) c.face([0, .58, .5], .26); c.hit(c.S.cone(.56, .43, 1.04, .06), { pos: [0, .52, 0] }); c.hit(c.S.cone(.46, .24, .46, .1), { pos: [0, 1.25, 0] });
}
function eggcup(c, o) {
  const col = c.main(P.sky, P.rose, P.butter, P.teal), pts = [[.46, .5], [.62, .75], [.64, 1.0]]; c.turn([[0, 0, P.milk], [.42, 0], [.46, .05], [.4, .12, col], [.18, .26], [.17, .34], [.44, .48], [.61, .74, P.milk], [.65, 1.0, P.gold], [.62, 1.04], [.58, 1.0, P.milk], [.54, .76], [.3, .56], [0, .5]], { mat: 'glaze' }); for (let i = 0; i < 9; i++) dot(c, skin(pts, i * TAU / 9, .66), .055, P.milk); c.hit(c.S.cone(.44, .18, .3), { pos: [0, .15, 0] });
  if (o.egg === false) { c.hit(c.S.bowl(.56, .1, .1), { pos: [0, .95, 0] }); return { h: 1.05 }; }
  c.hit(c.S.cone(.4, .64, .56, .05), { pos: [0, .75, 0] }); c.ball(.52, { pos: [0, 1.08, 0], scale: [1, 1.28, 1], color: '#f6cfa0', mat: 'glaze' }); c.hit(c.S.egg(.52, .67), { pos: [0, 1.08, 0] }); for (let i = 0; i < 9; i++) { const a = c.rand(0, 6), y = c.rand(1.2, 1.6), r = .52 * sqrt(1 - ((y - 1.08) / .67) ** 2); c.ball(.025, { pos: [sin(a) * r, y, cos(a) * r], color: '#c98a55', n: 5 }); } if (o.face !== false) c.face([0, 1.28, .5], .24, { shut: c.chance(.4) });
  // A bobble hat, because eggs go cold.
  if (o.hat ?? c.chance(.5)) { const h = c.pick([P.rose, P.teal, P.plum]); c.turn([[.44, 1.46, P.milk], [.47, 1.5], [.43, 1.57, h], [.34, 1.76], [.12, 1.9], [0, 1.92]], { mat: 'cloth' }); c.ball(.12, { pos: [0, 1.96, 0], color: P.milk, mat: 'cloth' }); }
}
// Hangs down from the ceiling at pos: teacups for candle holders and ladles for arms. up still points up (or pass the ceiling's own normal and flip: true).
function chandelier(c, o) {
  const L = o.length || 1.2, n = o.arms || 6, R = 1.25, y = -L - 1.0, S = c.S, col = c.main(P.rose, P.teal, P.plum), go = () => {
    c.cyl(.26, .12, { pos: [0, -.06, 0], color: P.gold, mat: 'brass', flat: true }); for (let i = 0; i < Math.round(L / .16); i++) c.ring(.075, .024, { pos: [0, -.18 - i * .16, 0], rot: [PI / 2, i % 2 ? PI / 2 : 0, 0], color: P.gold, mat: 'brass', m: 5, n: 10, flat: true });
    c.turn([[0, -.62, P.gold], [.08, -.58], [.1, -.5], [.05, -.42], [.2, -.3, col], [.3, -.12], [.26, .06], [.1, .16, P.gold], [.16, .24], [.1, .4], [.07, .7], [.13, .78], [.05, .9], [0, .92]], { pos: [0, y, 0], mat: 'brass', flat: true }); c.ring(R * .62, .035, { pos: [0, y + .02, 0], color: P.gold, mat: 'brass', flat: true });
    for (let i = 0; i < n; i++) c.at([0, y, 0], i * TAU / n, () => {
      c.tube([[0, -.1, .2], [0, -.34, .55], [0, -.22, 1.0], [0, .06, R]], .045, { color: P.gold, mat: 'brass', m: 7, n: 14, flat: true }); c.turn([[0, .02, P.gold], [.12, .02], [.1, .07, P.milk], [.2, .14], [.25, .28, P.gold], [.23, .3], [.2, .26, P.milk], [0, .12]], { pos: [0, 0, R], mat: 'glaze', flat: true, soft: false, n: 12 }); c.cyl(.07, .34, { pos: [0, .32, R], color: P.cream, flat: true }); flame(c, [0, .56, R], .8);
      c.tube([[0, .62, .06], [0, .18, .45], [0, .22, R * .92]], .018, { color: P.steel, mat: 'metal', m: 5, n: 10, flat: true }); c.ball(.05, { pos: [0, -.42, .55], color: '#bfeaff', mat: 'glass', scale: [1, 1.6, 1], n: 8 });
    });
    c.hit(S.cyl(R + .12, .3, .1), { pos: [0, y - .02, 0], cam: false }); c.lamp([0, y + .1, 0], P.glow, 12, .7, { halo: 1.3, flicker: .12 });
  }; if (o.flip) c.at([0, 0, 0], [PI, 0, 0], go); else go(); return { h: -(L + 1.62), r: R + .2 };
}
// Candle flame, shared by anything that burns.
export function flame(c, pos, s = 1) { c.turn([[0, -.1], [.055, -.05], [.07, .02], [.04, .12], [0, .22]].map(([r, y]) => [r * s, y * s]), { pos, color: '#ffcf6a', mat: 'glow', n: 8 }); c.ball(.03 * s, { pos: [pos[0], pos[1] - .02 * s, pos[2]], scale: [1, 1.6, 1], color: '#fff6d8', mat: 'glow', n: 6 }); }

export { upright };
const def = (h, r, w, d, make, opts = '') => ({ h, r, w, d, make, opts });
export const KITCHEN = {
  teapot: def(2.2, 1.05, 3.4, 2.1, teapot, 'face'), teacup: def(1.44, 1.06, 2.6, 2.1, teacup, 'fill 0..1, face'), saucer: def(.29, 1.8, 3.6, 3.6, saucer, 'trim'), plate: def(.4, 2.2, 4.4, 4.4, plate, 'trim, plain'),
  fork: def(.22, 1.5, .56, 3, fork, 'stand'), spoon: def(.28, 1.5, .75, 3, spoon, 'stand'), knife: def(.15, 1.5, .36, 3, knife, 'stand'),
  ladlebig: def(3.35, .77, 1.5, 1.9, ladlebig, 'fill'), whiskbig: def(2.95, .56, 1.1, 1.1, whiskbig, 'lie'), rollingpin: def(.8, 1.5, 3, .8, rollingpin, 'length'),
  saucepan: def(1.2, 1.2, 4, 2.4, saucepan, 'lid, fill 0..1, face'), stockpot: def(2.25, 1.5, 3.7, 3, stockpot, 'lid, fill 0..1'), fryingpan: def(.48, 1.65, 5.3, 3.3, fryingpan, 'egg'),
  toaster: def(1.8, 1.5, 2.9, 1.5, toaster, 'pop, face'), kettle: def(2.27, .97, 2.4, 1.95, kettle, 'face'), jar: def(2.23, .8, 1.6, 1.6, jar, 'fill: sweets buttons pickles pasta ink'), jamjar: def(1.36, .7, 1.4, 1.4, jamjar, 'face'),
  peppermill: def(2.46, .54, 1.2, 1.1, peppermill, 'face'), saltshaker: def(1.5, .57, 1.1, 1.1, saltshaker, 'face'), eggcup: def(1.75, .65, 1.3, 1.3, eggcup, 'egg, face, hat'), friedegg: def(.46, 1.1, 2.3, 2.3, egg, 'face'), toast: def(.36, 1.15, 1.8, 2, toast, 'stand, top: butter jam none, face'),
  chandelier: def(-2.82, 1.45, 2.9, 2.9, chandelier, 'length, arms, flip'),
};
