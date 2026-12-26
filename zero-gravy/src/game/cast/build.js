// Sews, stuffs and hammers together the three heroes. Everything here is still; hero.js makes it move.
// Hero space: feet at y = 0, facing +Z, so the hero's right hand is on the -X side.
import * as THREE from '../../../vendor/three.module.min.js';
import { Kit, Noodle, Cape, strand, V, TAU, ball, dome, box, can, horn, ring, pill, rod, turned, wrap, warp, group, shade, mix, lerp, clamp, solid } from './kit.js';

export const HEROES = {
  wren: { name: 'Wren Tumbledown', perk: 'Quick feet', line: 'Has never walked anywhere in her life.', skin: '#dda074', hair: '#e0622a', coat: '#1f9a90', trim: '#ffd77a', boots: '#5a3a78', dark: '#136a68', iris: '#3f8f5a', socks: ['#fff0d2', '#e2574c'], blush: '#e8604c' },
  moss: { name: 'Moss Underhill-Pike', perk: 'Tidies faster', line: 'Talks to plants. The plants have asked for some space.', skin: '#f3c9a2', hair: '#74bd58', coat: '#c94f6c', trim: '#fff0cf', boots: '#34506b', dark: '#93304f', iris: '#8a5a2c', socks: ['#ffd77a', '#4f8f5c'], blush: '#f0806c' },
  clank: { name: 'Clank', perk: 'One extra biscuit', line: 'Nobody inside. Lovely manners.', skin: '#e2e8f6', hair: '#8794b0', coat: '#d3dcf0', trim: '#ffdc94', boots: '#b4bfdc', dark: '#8794bb', iris: '#ffd76a', socks: ['#d3dcf0', '#8d99ba'], blush: '#ffb03a' },
};

// ---- the coat --------------------------------------------------------------
const PROFILE = [[.28, .49], [.36, .47], [.46, .425], [.57, .378], [.68, .335], [.8, .32], [.9, .295], [.98, .235], [1.05, .15], [1.1, .13]];
export const WAIST = .68;
export function coatR(y) { // radius of the coat at a height
  if (y <= PROFILE[0][0]) return PROFILE[0][1]; for (let i = 1; i < PROFILE.length; i++) if (y <= PROFILE[i][0]) { const [a, ra] = PROFILE[i - 1], [b, rb] = PROFILE[i], k = (y - a) / (b - a); return lerp(ra, rb, k * k * (3 - 2 * k) * .35 + k * .65); } return .13;
}
const fold = (y, a) => .034 * clamp((WAIST - y) / .4) * Math.cos(a * 7 + .4), skirtR = (y, a) => coatR(y) + fold(y, a);
const onCoat = (y, a, lift = 0) => { const r = (y < WAIST ? skirtR(y, a) : coatR(y)) + lift; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
const facing = (y, a) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.atan2(coatR(y - .04) - coatR(y + .04), .08))); // turns +Z to face out of the coat
function lay(k, geo, color, y, a, lift, o = {}, tilt = 0) { const q = facing(y, a); if (tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), tilt)); return k.add(geo, color, onCoat(y, a, lift), q, o); }
function button(k, y, a, r, color, o = {}) { lay(k, turned([[0, -.012], [r, -.012], [r * 1.02, .004], [r * .82, .014], [r * .7, .006], [0, .006]], 18).rotateX(Math.PI / 2), color, y, a, .012, { mat: 'glaze', ...o }); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const q = facing(y, a), p = V(x * r * .26, z * r * .26, .02).applyQuaternion(q), c = onCoat(y, a, .012); k.add(ball(r * .13, r * .13, r * .08, 6), '#5a3420', [c[0] + p.x, c[1] + p.y, c[2] + p.z]); } }
// A dashed line of thread round the coat at a height.
function stitches(k, y, n, color, from = 0, to = TAU) { for (let i = 0; i < n; i++) lay(k, pill(.006, .026, 5), color, y, from + (to - from) * (i + .5) / n, .005, {}, Math.PI / 2); }
// A band that follows the folds, slightly proud of the cloth.
const band = (y0, y1, fat, n = 84) => wrap((v, a, p) => { const t = v * Math.PI, y = lerp(y0, y1, v), r = skirtR(y, a) + fat * Math.pow(Math.sin(t), .6) - .004; p.set(Math.sin(a) * r, y, Math.cos(a) * r); }, n, 8);

function clothCoat(c, id) {
  const top = new Kit(), low = new Kit(), weave = p => shade(c.coat, Math.sin(p.y * 38) * .015 - .1 * clamp((.5 - p.y) * 2)), cloth = { mat: 'cloth' };
  // skirt, with a dark lining so it never looks hollow
  low.add(wrap((v, a, p) => p.set(...onCoat(lerp(.28, WAIST + .03, v), a)), 84, 14), weave, null, null, cloth).add(wrap((v, a, p) => p.set(...onCoat(lerp(.6, .28, v), a, -.03 - .3 * Math.pow(1 - v, 2))), 60, 8), c.dark, null, null, cloth);
  low.add(band(.26, .35, .024), c.trim, null, null, cloth); stitches(low, .39, 46, c.trim);
  top.add(turned([[.33, WAIST - .02], [.335, WAIST + .02], [coatR(.8), .8], [coatR(.9), .9], [coatR(.98), .98], [.16, 1.04], [.13, 1.07], [0, 1.07]], 48), weave, null, null, cloth);
  // front edge with chunky buttons, and a half belt at the back with two more
  for (const [k, ys] of [[low, [.36, .42, .48, .54, .6, .7]], [top, [.68, .76, .84, .92, .99]]]) k.add(rod(ys.map(y => onCoat(y, .1, .004)), () => [.02, .012], { side: V(1, 0, 0), rings: 16 }), c.dark, null, null, cloth);
  const b = id === 'moss' ? '#8a5a34' : '#ffcf5a'; button(low, .465, -.02, .04, b); button(low, .59, -.02, .038, b); button(top, .745, -.02, .038, b); button(top, .885, -.02, .034, b);
  top.add(wrap((v, a, p) => { const t = v * TAU, r = coatR(.69) + .012 + Math.cos(t) * .014; p.set(Math.sin(a) * r, .69 + Math.sin(t) * .036, Math.cos(a) * r); }, 60, 8), c.dark, null, null, cloth); button(top, .7, Math.PI - .62, .032, b); button(top, .7, Math.PI + .62, .032, b);
  // a kick pleat below it, and a patch from a previous adventure
  low.add(rod([.35, .43, .52, .63].map(y => onCoat(y, Math.PI, .004)), t => [.008 + .016 * (1 - t), .008], { side: V(1, 0, 0), rings: 14 }), c.dark, null, null, cloth);
  const pa = Math.PI + .72, patch = id === 'moss' ? '#ffd77a' : '#f08a5a'; lay(low, box(.13, .12, .02, .01, 2), p => (Math.abs((p.x * 22 + 9) % 1 - .5) < .2 ? shade(patch, .5) : patch), .49, pa, .008, cloth, .2);
  for (let i = 0; i < 12; i++) { const s = i / 12 * 4, e = s | 0, f = (s - e) * .11 - .043, d = .06, [x, y] = [[f, d], [d, -f], [-f, -d], [-d, f]][e], q = facing(.49, pa).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), .2)), at = V(x, y, .022).applyQuaternion(q), o = onCoat(.49, pa, .008); low.add(pill(.006, .022, 5), '#fff6e0', [o[0] + at.x, o[1] + at.y, o[2] + at.z], q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), e % 2 ? .3 : 1.3))); }
  pocket(low, c, -.72, .5); return { top, low };
}
// A pocket with something for afters sticking out of it.
function pocket(k, c, a, y) {
  lay(k, box(.19, .17, .035, .016, 2), shade(c.coat, -.06), y, a, .012, { mat: 'cloth' }); lay(k, box(.205, .045, .05, .016, 2), c.trim, y + .085, a, .012, { mat: 'cloth' });
  const q = facing(y, a), o = V(...onCoat(y, a, .02)), put = (g, col, x, z, d, rot, mat) => { const p = V(x, z, d).applyQuaternion(q).add(o); k.add(g, col, [p.x, p.y, p.z], q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), rot)), { mat }); };
  put(can(.011, .16, .004), '#e8edf5', -.03, .13, .012, .15, 'metal'); put(ball(.036, .05, .013, 14), '#e8edf5', -.044, .235, .012, .15, 'metal'); put(can(.009, .13, .003), '#d8483f', .045, .11, .012, -.2, 'glaze'); put(ball(.03, .03, .012, 10), '#ffcf5a', .06, .19, .012, 0, 'glaze');
}

function plateCoat(c) {
  const top = new Kit(), low = new Kit(), m = { mat: 'metal' }, b = { mat: 'brass' };
  // three overlapping plates make the skirt
  low.add(wrap((v, a, p) => { const y = lerp(.6, .3, v), r = coatR(y) - .03 - .3 * (1 - v) ** 2; p.set(Math.sin(a) * r, y, Math.cos(a) * r); }, 40, 6), '#2a2340');
  [[.28, .43], [.39, .56], [.52, .69]].forEach(([y0, y1], i) => { low.add(wrap((v, a, p) => { const y = lerp(y0, y1, v), r = coatR(y0) + i * .016 - (coatR(y0) - coatR(y1)) * v * .95 + .01 * Math.sin(v * Math.PI) + .014 * Math.cos(a * 8) * (1 - v); p.set(Math.sin(a) * r, y + .012 * Math.cos(a * 8) * (1 - v), Math.cos(a) * r); }, 96, 6), shade(c.coat, i * .05 - .05), null, null, m);
    low.add(wrap((v, a, p) => { const t = v * TAU, r = coatR(y0) + i * .016 + .006 + .014 * Math.cos(a * 8) + Math.cos(t) * .017; p.set(Math.sin(a) * r, y0 + .012 * Math.cos(a * 8) + Math.sin(t) * .014, Math.cos(a) * r); }, 96, 8), c.trim, null, null, b); for (let j = 0; j < 14; j++) { const a = (j + .5) / 14 * TAU, r = coatR(y0) + i * .016 - .004; low.add(ball(.016, .016, .012, 8), c.trim, [Math.sin(a) * r, y0 + .06, Math.cos(a) * r], [0, a, 0], b); } });
  top.add(turned([[.32, .64], [.348, .67], [.35, .76], [.335, .86], [.29, .95], [.22, 1.02], [.19, 1.03], [.18, 1.0], [0, .98]], 48), c.coat, null, null, m).add(ring(.342, .026, 48), '#8a5232', [0, .675, 0], [Math.PI / 2, 0, 0]).add(ring(.2, .03, 36), c.trim, [0, 1.03, 0], [Math.PI / 2, 0, 0], b).add(can(.18, .02, .005), '#150d26', [0, 1.02, 0]);
  top.add(box(.1, .085, .03, .012), c.trim, [0, .675, .36], null, b).add(box(.055, .042, .036, .008), '#8a5232', [0, .675, .362]);
  // breastplate ridge, a proud teapot crest, rivets
  top.add(rod([.72, .8, .88, .95].map(y => onCoat(y, 0, .034)), () => [.014, .014], { rings: 12 }), shade(c.coat, .25), null, null, m);
  const crest = (g, x, y, mat = 'glaze', col = '#d8483f', r) => { const q = facing(.84, -.5), p = V(x, y, .02).applyQuaternion(q), o = onCoat(.84, -.5, .045); top.add(g, col, [o[0] + p.x, o[1] + p.y, o[2] + p.z], r ? q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))) : q, { mat }); };
  crest(ball(.058, .048, .022, 16), 0, 0); crest(ball(.012), 0, .055, 'brass', '#ffd77a'); crest(rod([[.045, -.01, 0], [.075, .01, 0], [.09, .04, 0]], .01), 0, 0); crest(ring(.026, .008, 14), -.066, .004);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lay(top, ball(.016, .016, .012, 8), c.trim, .74 + i * .065, s * (1.1 - i * .05), .034, b);
  top.add(rod([.72, .82, .92].map(y => onCoat(y, Math.PI, .034)), () => [.012, .012], { rings: 10 }), shade(c.coat, -.15), null, null, m);
  pocket(low, { coat: c.dark, trim: c.trim }, -.72, .5); return { top, low };
}

// ---- satchel and strap -----------------------------------------------------
function satchel(id) {
  const k = new Kit(), hide = '#b06a34', dark = '#7f4522', cloth = { mat: 'cloth' }, b = { mat: 'brass' };
  k.add(box(.3, .24, .12, .04, 3), hide, [0, -.02, 0], null, cloth).add(warp(box(.32, .19, .15, .045, 3), p => { if (p.y > 0) p.z *= .92; }), shade(dark, .06), [0, .035, .006], null, cloth);
  for (const x of [-.085, .085]) k.add(box(.036, .2, .165, .012), dark, [x, .0, .006], null, cloth).add(box(.05, .045, .016, .006), '#ffd77a', [x, -.055, .088], null, b);
  for (let i = 0; i < 10; i++) k.add(pill(.0045, .016, 5), '#ffe6b0', [-.128 + i * .0285, -.045, .079], [0, 0, Math.PI / 2]);
  if (id === 'moss') { k.add(can(.055, .075, .012), '#d0703c', [.05, .15, 0]).add(can(.063, .022, .008), '#e08850', [.05, .185, 0]).add(rod([[.05, .19, 0], [.055, .27, .01], [.04, .33, 0]], .009), '#6fae4a'); for (const [x, y, r] of [[.09, .31, -.9], [-.005, .35, .9], [.045, .37, 0]]) k.add(ball(.022, .05, .009, 10), '#86c95c', [x, y, 0], [0, 0, r], { mat: 'glaze' }); }
  else if (id === 'clank') k.add(pill(.034, .3, 12), p => shade('#d9964c', Math.sin(p.y * 60) * .12), [.05, .2, 0], [0, 0, -.35], { mat: 'crumb' }).add(can(.04, .1, .01), '#d8483f', [-.07, .15, 0], null, { mat: 'glaze' }).add(can(.03, .02, .006), '#e8edf5', [-.07, .21, 0], null, { mat: 'metal' });
  else k.add(can(.032, .3, .006), '#fff3d6', [-.03, .17, .01], [0, 0, .5]).add(ring(.034, .008, 14), '#c8536b', [-.05, .2, .01], [Math.PI / 2, .5, 0]).add(box(.028, .26, .01, .003), '#ffcf5a', [.08, .16, -.02], [0, 0, -.25]).add(box(.14, .12, .035, .006), '#5a8fd6', [.03, .11, -.02], [0, 0, .1]);
  return k.bake();
}
function strap(k, color, out = 0) { const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, y = .77 - .235 * Math.sin(a - .12); pts.push(V(...onCoat(y, a, (y > .94 ? .024 : .02) + out))); } k.add(rod(pts, () => [.034, .012], { closed: true, rings: 72, sides: 8, side: V(0, 1, 0) }), color, null, null, { mat: 'cloth' }); }

// ---- heads -----------------------------------------------------------------
export const HEAD = { x: .42, y: .385, z: .4 };
// A point on the front of the head, and the turn that makes +Z face out of it.
export function onFace(x, y, lift = 0, R = HEAD) { const z = Math.sqrt(Math.max(.02, 1 - (x / R.x) ** 2 - (y / R.y) ** 2)) * R.z, n = V(x / R.x ** 2, y / R.y ** 2, z / R.z ** 2).normalize(); return { p: V(x, y, z).addScaledVector(n, lift), q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), n }; }
const blob = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
function put(k, geo, color, x, y, lift, o = {}, tilt = 0) { const f = onFace(x, y, lift); if (tilt) f.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), tilt)); k.add(geo, color, f.p.toArray(), f.q, o); }

function softHead(c, id) {
  const k = new Kit();
  k.add(warp(ball(HEAD.x, HEAD.y, HEAD.z, 56), p => { const j = clamp(-p.y / .3) * clamp(p.y / .38 + 1.2); p.x *= 1 + .05 * j; }), (p, C) => { C.copy(new THREE.Color(c.skin)); if (p.z > 0) for (const s of [-1, 1]) C.lerp(new THREE.Color(c.blush), .62 * blob(p.x, p.y, s * .255, -.105, .085)); C.lerp(new THREE.Color(c.blush), .12 * clamp(-p.y * 2.5)); return C; });
  put(k, ball(.044, .037, .036, 16), mix(c.skin, c.blush, .32), 0, -.052, .012);
  for (const s of [-1, 1]) k.add(ball(.05, .075, .045, 14), mix(c.skin, c.blush, .18), [s * .425, -.04, .01], [0, 0, s * -.15]);
  if (id === 'wren') for (const [x, y] of [[.19, -.07], [.235, -.045], [.28, -.07], [-.19, -.07], [-.235, -.045], [-.28, -.07], [.235, -.09], [-.235, -.09]]) put(k, ball(.0095, .0085, .004, 6), '#a45a30', x, y, .0);
  hair(k, c, id);
  if (id === 'moss') { for (const s of [-1, 1]) { const f = onFace(s * .152, .0, .062); k.add(ring(.115, .0125, 34), '#e8b04a', f.p.toArray(), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * .26, 0)), { mat: 'brass' }); k.add(rod([[s * .27, .02, .335], [s * .4, .03, .2], [s * .445, .01, .02]], .009), '#e8b04a', null, null, { mat: 'brass' }); } k.add(rod([[-.045, .01, .452], [0, .03, .462], [.045, .01, .452]], .0105), '#e8b04a', null, null, { mat: 'brass' }); }
  return k;
}
// Hair is one thick shell hugging the head; where the face should show it dives under the skin.
function hair(k, c, id) {
  const strandy = (p, n, w = .13) => { const a = Math.atan2(p.x, p.z); return shade(c.hair, Math.sin(a * n + p.y * 9 + Math.sin(p.y * 14) * .8) * w - .02); };
  if (id === 'wren') {
    k.add(warp(ball(1, 1, 1, 90), p => {
      const a = Math.atan2(p.x, p.z), fr = Math.abs(a), part = .07, sweep = p.x > part ? .46 - (p.x - part) ** 2 * .42 : .46 - (part - p.x) ** 2 * .5; // a side parting: two swoops of fringe
      const line = fr < 1.35 ? sweep : lerp(sweep, -1.2, clamp((fr - 1.35) / .3)), show = clamp((p.y - line) / .07 + .5), bulk = 1.09 + .05 * clamp(-p.z) + .018 * Math.sin(a * 13 + p.y * 6) - .03 * Math.exp(-(((p.x - part) / .05) ** 2)) * clamp(p.z * 3) + .05 * Math.exp(-(((p.y - line - .08) / .1) ** 2)) * clamp(p.z * 2);
      const s = lerp(.9, bulk, show * show * (3 - 2 * show)), centre = p.z < 0 ? 1 - .035 * Math.exp(-((p.x / .05) ** 2)) : 1, tuck = p.y < -.45 ? 1 - (-.45 - p.y) * .42 : 1; p.set(p.x * HEAD.x * s * centre * tuck, p.y * HEAD.y * s, p.z * HEAD.z * s * centre * tuck);
    }), p => strandy(p, 24));
    for (const s of [-1, 1]) { k.add(rod([[s * .4, .06, .12], [s * .435, -.06, .13], [s * .415, -.18, .12], [s * .375, -.24, .15]], t => { const r = .042 * Math.pow(Math.sin(Math.PI * clamp(t * .85 + .15)), .8) + .004; return [r, r * .8]; }, { rings: 14 }), p => strandy(p, 24)); k.add(ball(.085, .08, .085, 16), shade(c.hair, -.08), [s * .38, -.17, -.13]); }
  } else {
    // a hedge, more or less
    k.add(warp(ball(1, 1, 1, 80), p => { const a = Math.abs(Math.atan2(p.x, p.z)), line = a < 1.25 ? .4 - .1 * Math.cos(p.x * 9) - .25 * p.x * p.x : lerp(.2, -1.2, clamp((a - 1.25) / .35)), show = clamp((p.y - line) / .08 + .5), s = lerp(.9, 1.07, show); p.set(p.x * HEAD.x * s, p.y * HEAD.y * s, p.z * HEAD.z * s); }), shade(c.hair, -.2));
    const tuft = (x, y, z, r, i) => k.add(warp(ball(r, r * .92, r, 16), p => p.multiplyScalar(1 + .075 * Math.sin(p.x * 52 + i) * Math.sin(p.y * 52) * Math.sin(p.z * 52 + i * 2))), q => shade(c.hair, clamp(q.y / r) * .16 - .1 * clamp(-q.y / r) + ((i * 7) % 5 - 2) * .025), [x, y, z]);
    let i = 0; for (const [e, n, r] of [[-.62, 7, .125], [-.25, 9, .145], [.12, 9, .15], [.45, 9, .14]]) for (let j = 0; j < n; j++) { const span = e > .3 ? TAU : 3.9, a = Math.PI + (n > 1 ? (j / (e > .3 ? n : n - 1) - .5) * span : 0) + (e > .3 ? .2 : 0), q = Math.cos(e); if (e > .3 && Math.cos(a) > .25) continue; tuft(Math.sin(a) * q * .42, Math.sin(e) * .4, Math.cos(a) * q * .4, r * (1 + .12 * Math.sin(j * 5 + e * 9)), i++); }
    for (const [x, y, r] of [[-.25, .235, .09], [-.1, .275, .1], [.08, .27, .1], [.235, .23, .085]]) { const f = onFace(x, y, .02); tuft(f.p.x, f.p.y, f.p.z, r, i++); }
    for (const [x, y, z, r] of [[-.36, .06, -.36, .6], [.42, .02, -.24, -.5], [.1, -.2, -.52, .2], [-.18, .17, -.5, -.3], [.3, -.2, -.42, .9]]) k.add(warp(ball(.05, .016, .085, 12), p => { p.x *= 1 - clamp(p.z / .1) * .7; }), '#9ed65f', [x * 1.08, y, z * 1.06], [.5, Math.atan2(x, z), r], { mat: 'glaze' });
    // resident daisy and ladybird
    const d = V(-.4, .1, -.35), nq = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(-.75, .15, -.62).normalize()); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, p = V(Math.cos(a) * .055, Math.sin(a) * .055, .05).applyQuaternion(nq).add(d); k.add(ball(.034, .018, .009, 10), '#fffaf0', p.toArray(), nq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a))); } k.add(ball(.03, .03, .018, 12), '#ffc93c', V(0, 0, .056).applyQuaternion(nq).add(d).toArray(), nq);
    const l = V(.17, .06, -.53); k.add(ball(.05, .045, .036, 16), p => (Math.abs(p.x) < .005 || Math.hypot(Math.abs(p.x) - .022, p.y - .012) < .01 || Math.hypot(Math.abs(p.x) - .024, p.y + .02) < .009 ? '#2a1b2f' : '#e23a2e'), l.toArray(), [0, Math.PI, 0], { mat: 'glaze' }).add(ball(.022, .018, .02, 10), '#2a1b2f', [l.x, l.y + .045, l.z - .003]);
  }
}
function helmet(c) {
  const k = new Kit(), m = { mat: 'metal' }, b = { mat: 'brass' }, R = .405, at = (a, y, r = R) => V(Math.sin(a) * r, y, Math.cos(a) * r);
  k.add(turned([[.29, -.36], [.36, -.345], [.4, -.26], [.41, -.1], [.408, .08], [.39, .2], [.33, .31], [.2, .385], [0, .41]], 56, 48), p => shade(c.skin, p.y > .13 && p.y < .15 ? -.2 : 0), null, null, m).add(can(.29, .02, .006), '#150d26', [0, -.355, 0]);
  // the visor window: a dark curved panel with a brass lip
  const win = new THREE.CylinderGeometry(R + .012, R + .012, .23, 40, 1, true, -.98, 1.96); k.add(win, '#120a22', [0, .015, 0], null, { mat: 'glaze' }); const lip = []; for (let i = 0; i <= 12; i++) lip.push(at(-.98 + 1.96 * i / 12, .135, R + .012)); lip.push(at(1.05, .015, R + .01)); for (let i = 12; i >= 0; i--) lip.push(at(-.98 + 1.96 * i / 12, -.105, R + .012)); lip.push(at(-1.05, .015, R + .01)); k.add(rod(lip, .0185, { closed: true, rings: 110 }), c.trim, null, null, b);
  for (let i = -3; i <= 3; i++) k.add(pill(.0125, .075 - Math.abs(i) * .008, 8), '#120a22', at(i * .13, -.215 + Math.abs(i) * .012, .408).toArray(), [0, i * .13, 0]);
  k.add(ring(.405, .021, 56), c.trim, [0, -.3, 0], [Math.PI / 2, 0, 0], b); for (let i = 0; i < 14; i++) { const p = at(1.25 + i / 13 * 3.78, -.235, .408); k.add(ball(.0135), c.trim, p.toArray(), null, b); }
  for (const s of [-1, 1]) k.add(can(.075, .05, .014), c.trim, [s * .412, .02, 0], [0, 0, Math.PI / 2], b).add(can(.035, .07, .01), '#8a5232', [s * .415, .02, 0], [0, 0, Math.PI / 2]);
  k.add(rod([[0, .36, .2], [0, .43, 0], [0, .36, -.2], [0, .2, -.37], [0, .0, -.42], [0, -.2, -.41]], t => [.016, .03 * Math.sin(Math.PI * clamp(t * .9 + .1)) + .012], { rings: 28 }), c.trim, null, null, b);
  k.add(can(.045, .1, .012), c.trim, [0, .12, -.43], [-.9, 0, 0], b); return k;
}

// ---- face parts: eyes, brows and mouths that hero.js moves about ----------
function eyes(c, metal) {
  const ink = '#24132f', bent = (flip, w = .062, h = .04, col = ink, r = .0135) => rod([-1, -.6, 0, .6, 1].map(x => V(x * w, (1 - x * x) * h * flip, 0)), t => { const q = r * (.55 + .45 * Math.sin(Math.PI * t)); return [q, q]; }, { rings: 14, color: col });
  return [-1, 1].map(s => {
    const g = new THREE.Group(), open = new THREE.Group(), pupil = new THREE.Group(); g.add(open);
    if (metal) { const l = new Kit().add(ball(.062, .075, .02, 20), p => mix('#fff4c4', '#ffb52e', clamp(Math.hypot(p.x / .062, p.y / .075) ** 3)), null, null, { mat: 'glow' }).bake(); pupil.add(l); open.add(pupil); }
    else {
      open.add(new Kit().add(ball(.083, .106, .03, 26), '#fffaf2', null, null, { mat: 'glaze' }).add(rod([-1, -.6, 0, .6, 1].map(x => V(x * .085, .068 + (1 - x * x) * .045, .012)), t => [.011 + .004 * Math.sin(t * 3.1), .012], { rings: 12, color: ink }), null).bake());
      pupil.add(new Kit().add(ball(.058, .077, .026, 24), p => (Math.hypot(p.x / .058, p.y / .077) > .93 ? ink : p.y < -.012 - .3 * Math.abs(p.x) ? mix(c.iris, '#ffe9a0', clamp(-p.y * 5)) : ink), [0, 0, .013], null, { mat: 'glaze' }).add(ball(.0205, .0225, .008, 12), '#ffffff', [.018, .03, .037], null, { mat: 'glow' }).add(ball(.0095, .0095, .005, 8), '#ffffff', [-.02, -.028, .036], null, { mat: 'glow' }).bake()); open.add(pupil);
    }
    const glow = metal ? 'glow' : 'glaze', col = metal ? '#ffcf5a' : ink, happy = new Kit().add(bent(1, .066, .06, col, metal ? .017 : .015), null, [0, -.02, .012], null, { mat: glow }).bake(), shut = new Kit().add(bent(-1, .066, .034, col, metal ? .015 : .013), null, [0, 0, .012], null, { mat: glow }).bake();
    const x = new Kit().add(rod([[s * -.055, .05, .012], [s * -.02, .03, .012], [s * .045, 0, .012], [s * -.02, -.03, .012], [s * -.055, -.05, .012]].map(p => [-p[0], p[1], p[2]]), .0145, { rings: 20, color: col }), null, null, null, { mat: glow }).bake(); // scrunched up: > <
    g.add(happy, shut, x); return { g, open, pupil, happy, shut, x, s };
  });
}
function brows(c, metal) { return [-1, 1].map(s => { const k = new Kit(); if (metal) k.add(box(.17, .036, .03, .012), '#cbd5ea', null, null, { mat: 'metal' }); else k.add(rod([[-.058, -.004, 0], [0, .012, .006], [.062, -.012, 0]].map(p => [p[0] * s, p[1], p[2]]), t => { const r = .014 + .009 * Math.sin(t * Math.PI); return [r, r * .8]; }, { rings: 10, sides: 8 }), shade(c.hair, -.25)); const g = k.bake(); g.userData.s = s; return g; }); }
function mouths(metal) {
  const g = new THREE.Group(), line = new THREE.Group(), open = new THREE.Group(); g.add(line, open);
  if (metal) { for (let i = -3; i <= 3; i++) open.add(new Kit().add(pill(.0095, .062 - Math.abs(i) * .008, 8), '#ffb52e', V(Math.sin(i * .13) * .413, Math.abs(i) * .012, Math.cos(i * .13) * .413 - .408).toArray(), [0, i * .13, 0], { mat: 'glow' }).bake()); return { g, line, open, metal }; }
  line.add(new Kit().add(rod([-1, -.7, -.3, 0, .3, .7, 1].map(x => V(x * .066, x * x * .036 - .02, -x * x * .012)), t => { const r = .0115 * (.6 + .4 * Math.sin(Math.PI * t)); return [r, r]; }, { rings: 18, color: '#5a2030' }), null).bake());
  open.add(new Kit().add(warp(ball(.072, .08, .016, 28), p => { if (p.y > 0) p.y *= .32; p.x *= 1 + .12 * clamp(p.y / .03 + .4); }), '#5a1230').add(ball(.044, .028, .013, 16), '#f27a80', [0, -.046, .009], null, { mat: 'glaze' }).add(warp(ball(.05, .0135, .009, 18), p => { if (p.y > 0) p.y *= .6; }), '#fffaf2', [0, .012, .0145], null, { mat: 'glaze' }).bake()); return { g, line, open };
}

// ---- hands and boots -------------------------------------------------------
// The grip runs along Y through the origin; the wrist is at (0, 0, -.1).
function hands(c, s, metal) {
  const skin = metal ? '#c4cee2' : c.skin, tip = metal ? shade(skin, .15) : mix(c.skin, c.blush, .25), mat = { mat: metal ? 'metal' : 'toy' }, g = new THREE.Group(), cuff = k => { k.add(turned([[.07, -.125], [.098, -.12], [.106, -.085], [.09, -.06], [.06, -.055]], 22).rotateX(Math.PI / 2), metal ? c.trim : c.trim, null, null, { mat: metal ? 'brass' : 'cloth' }); return k; };
  const fist = cuff(new Kit()).add(ball(.07, .074, .06, 18), skin, [0, 0, -.045], null, mat), open = cuff(new Kit()).add(ball(.036, .07, .068, 18), skin, [0, 0, -.025], null, mat);
  for (let i = 0; i < 4; i++) { const y = .054 - i * .036, r = .0225 - (i === 3 ? .003 : 0); fist.add(rod([[s * .056, y, -.045], [s * .07, y, .005], [s * .045, y, .053], [-s * .005, y, .062], [-s * .034, y, .04]], r, { rings: 14, sides: 9 }), p => mix(skin, tip, clamp(p.z * 12)), null, null, mat); open.add(rod([[0, y * .95, .02], [s * .006, y * 1.25, .085], [-s * .006, y * 1.5, .135 - Math.abs(i - 1.4) * .014]], t => [r, r * (1 - .25 * t)], { rings: 9, sides: 9 }), p => mix(skin, tip, clamp((p.z - .06) * 12)), null, null, mat).add(ball(r * .95, r * .95, r, 9), tip, [-s * .006, y * 1.5, .135 - Math.abs(i - 1.4) * .014], null, mat); }
  fist.add(rod([[-s * .05, .03, -.04], [-s * .066, .045, .01], [-s * .035, .056, .056]], .0245, { rings: 10 }), skin, null, null, mat); open.add(rod([[-s * .01, .05, -.02], [-s * .02, .1, .03], [-s * .02, .118, .066]], .024, { rings: 10 }), skin, null, null, mat).add(ball(.023), skin, [-s * .02, .118, .066], null, mat);
  const F = fist.bake(), O = open.bake(); g.add(F, O); return { g, fist: F, open: O };
}
function boot(c, metal) {
  const k = new Kit(), m = { mat: metal ? 'metal' : 'toy' };
  k.add(warp(ball(.108, .1, .185, 30), p => { if (p.y < -.045) p.y = -.045 + (p.y + .045) * .1; if (p.z > 0) p.y *= 1 + .18 * clamp(p.z / .18); if (p.z < 0) p.x *= .92; }), c.boots, [0, .075, .045], null, m);
  k.add(turned([[.088, .07], [.082, .14], [.088, .22], [.1, .235], [.098, .25], [.07, .25]], 24), c.boots, [0, 0, -.03], null, m).add(warp(can(.112, .034, .012), p => { p.z *= 1.68; }), metal ? c.dark : '#2f2140', [0, .018, .045]);
  k.add(ring(.09, .021, 24), c.trim, [0, .235, -.03], [Math.PI / 2, 0, 0], { mat: metal ? 'brass' : 'cloth' });
  if (metal) for (const z of [.02, .08, .14]) k.add(warp(ring(.1, .008, 20, Math.PI), p => { p.x *= 1.02 - z * 1.2; p.y *= .9 - z; }), c.trim, [0, .075, z], null, { mat: 'brass' }); else for (const [y, z] of [[.17, .062], [.145, .088], [.13, .118]]) k.add(pill(.0085, .05, 6), c.trim, [0, y, z], [0, 0, Math.PI / 2]);
  return k.bake();
}

// Assembles all parts for a hero into groups that hero.js can pose.
export function buildHero(id) {
  const c = HEROES[id], metal = id === 'clank', coat = metal ? plateCoat(c) : clothCoat(c, id), h = { c, id, metal, soft: [] };
  strap(coat.top, '#8a4f28', metal ? .022 : 0); h.top = coat.top.bake(); h.skirt = new THREE.Group(); h.skirt.position.y = WAIST; const low = coat.low.bake(); low.position.y = -WAIST; h.skirt.add(low);
  h.bag = group(satchel(id)); h.bag.position.set(.415, .62, -.13); h.bag.children[0].position.set(.055, -.11, -.02); h.bag.children[0].rotation.set(.0, 1.85, 0); h.bag.children[0].rotation.order = 'YXZ'; h.bag.children[0].rotation.x = -.2;
  h.head = new THREE.Group(); (metal ? helmet(c) : softHead(c, id)).bake(h.head); h.eyes = eyes(c, metal); h.brows = brows(c, metal); h.mouth = mouths(metal); h.face = new THREE.Group(); h.face.add(...h.eyes.map(e => e.g), ...h.brows, h.mouth.g); h.head.add(h.face);
  h.hands = [1, -1].map(s => hands(c, s, metal)); h.boots = [1, -1].map(() => boot(c, metal));
  const arm = t => (metal ? shade(c.dark, Math.sin(t * 60) > 0 ? .3 : -.1) : c.coat);
  h.arms = [1, -1].map(s => { const n = new Noodle({ rings: 14, sides: 14, r: t => { const r = metal ? .062 + .008 * Math.cos(t * 60) : t < .5 ? .1 - .02 * t : .09 - .012 * (t - .5); return [r, r]; }, color: arm }); return { n, m: n.mesh(metal ? 'metal' : 'cloth') }; });
  h.legs = [1, -1].map(() => { const n = new Noodle({ stripes: 6, per: 2, sides: 12, r: () => [.066, .066], color: (t, a, i) => c.socks[i % 2] }); return { n, m: n.mesh(metal ? 'metal' : 'cloth') }; });
  if (metal) h.pads = [1, -1].map(() => new Kit().add(warp(dome(.125, .1, .125, 24, 0, 1.75), p => { p.y += .0; }), c.coat, null, null, { mat: 'metal' }).add(ring(.122, .014, 28), c.trim, [0, -.012, 0], [Math.PI / 2, 0, 0], { mat: 'brass' }).add(ball(.02), c.trim, [0, .1, 0], null, { mat: 'brass' }).bake());
  dressings(h, c); return h;
}
// Scarf, capes, plaits and plume: the parts that lag behind and make the hero read as alive from the back.
function dressings(h, c) {
  const knot = new Kit();
  if (h.id === 'wren') {
    const sc = ['#ffcf5a', '#f4623a', '#fff0d2', '#d8405e'], knit = (t, a, i) => sc[i % 4], loop = (y, r, f, tilt, n) => { const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pts.push(V(Math.sin(a) * r, y + Math.sin(a * 2 + n) * .012 + Math.cos(a) * tilt, Math.cos(a) * r)); } return rod(pts, () => [f, f * .92], { closed: true, rings: 72, sides: 12, color: t => sc[Math.floor(t * 20 + n) % 4] }); };
    knot.add(loop(1.035, .195, .068, -.02, 0), null, null, null, { mat: 'cloth' }).add(loop(1.105, .18, .056, .025, 2), null, null, null, { mat: 'cloth' }).add(ball(.07, .075, .06, 18), '#f4623a', [.12, 1.05, -.2], null, { mat: 'cloth' });
    for (const [x, len, n, k, dx] of [[.15, .86, 15, 7, .25], [.07, .62, 11, 10, -.15]]) { const s = strand(V(x, 1.04, -.225), V(dx, -.72, -.62).normalize(), 8, len, { k, drag: 3.2, g: 13, r: .05 }), nd = new Noodle({ stripes: n, per: 3, sides: 12, r: t => [.075 + .02 * t, .02], color: knit }), m = nd.mesh(); h.soft.push({ soft: s, bone: 'body', meshes: [m], draw(M) { nd.bend(s.points, V(1, 0, .35).transformDirection(M)); } }); }
    // plaits with yellow bows
    for (const s of [-1, 1]) { const st = strand(V(s * .38, -.17, -.14), V(s * .32, -1, -.12).normalize(), 6, .5, { k: 22, drag: 3.4, g: 15, r: .07 }), nd = new Noodle({ rings: 44, sides: 14, r: t => { const r = (.082 - .02 * t) * (.8 + .24 * Math.abs(Math.sin(t * Math.PI * 5.5))) * clamp((1 - t) * 9 + .25); return [r, r * .86]; }, color: (t, a) => shade(c.hair, Math.sin(a * 2 + t * Math.PI * 11) * .16) }), m = nd.mesh();
      const bow = new Kit(); for (const q of [-1, 1]) bow.add(warp(ball(.062, .042, .024, 16), p => { p.y *= .45 + Math.abs(p.x) * 11; }), '#ffd24a', [q * .055, 0, 0], [0, 0, q * .25], { mat: 'cloth' }).add(box(.034, .085, .014, .006), '#f0b832', [q * .03, -.055, -.01], [0, 0, q * .45], { mat: 'cloth' }); bow.add(ball(.027), '#f0b832', null, null, { mat: 'cloth' }).add(turned([[0, -.13], [.03, -.1], [.048, -.05], [.03, 0]], 14), shade(c.hair, .08)); const b = bow.bake();
      h.soft.push({ soft: st, bone: 'head', meshes: [m, b], draw() { nd.bend(st.points, V(1, 0, 0)); const p = st.points, d = V().copy(p[5]).sub(p[4]).normalize(); b.position.copy(p[5]).addScaledVector(d, -.03); b.quaternion.setFromUnitVectors(V(0, -1, 0), d); } }); }
  } else {
    const moss = h.id === 'moss', len = moss ? .66 : .68, cape = new Cape({ w: 7, h: 7, fine: 4, k: 9, drag: 3.6, g: 15, r: .03, size: .8,
      at: (u, v) => { const a = u * (1.32 - .3 * v), y = 1.05 - v * len - .03 * u * u, r = coatR(y) + (moss ? .066 : .082) + .06 * v + .035 * (1 - v) ** 3; return V(Math.sin(a) * r, y, -Math.cos(a) * r - .01); },
      color: moss ? (u, v, out) => (!out ? '#f2c25c' : v > .93 || Math.abs(u) > .93 ? '#fff0cf' : v > .84 && v < .885 ? '#fff0cf' : ((Math.round((u + 1) * 12) + (Math.round(v * 24) >> 1) * 3) % 6 === 0 && Math.round(v * 24) % 4 === 2 ? '#a5d86a' : shade('#2f8a5c', .06 * Math.sin(u * 9)))) : (u, v, out) => { if (v > .86 && v < .93) return '#3f7fc4'; const x = Math.floor((u + 1) * 5.99) % 2, y = Math.floor(v * 11.99) % 2; return x && y ? '#d8343f' : x || y ? '#f0a0a0' : '#fff8ee'; } });
    h.soft.push({ soft: cape.soft, bone: 'body', meshes: [cape.m], draw() { cape.draw(); } });
    if (moss) { knot.add(rod(Array.from({ length: 9 }, (_, i) => { const a = -1.5 + 3 * i / 8; return V(Math.sin(a + Math.PI) * .2, 1.05 + .012 * Math.cos(a * 3), Math.cos(a + Math.PI) * .2); }), () => [.04, .035], { rings: 30, sides: 12 }), '#fff0cf', null, null, { mat: 'cloth' }).add(rod([[-.19, 1.05, .04], [-.09, 1.0, .19], [0, .985, .235], [.09, 1.0, .19], [.19, 1.05, .04]], .02, { rings: 24 }), '#fff0cf', null, null, { mat: 'cloth' }); for (const [x, r] of [[-.035, .7], [.035, -.7], [0, 0]]) knot.add(warp(ball(.03, .06, .014, 14), p => { p.x *= 1 - clamp(p.y / .06) * .6; }), '#8fd05c', [x, .99, .262], [.2, 0, r], { mat: 'glaze' }); knot.add(ball(.02), '#ffcf5a', [0, .97, .28], null, { mat: 'brass' }); }
    else { for (const s of [-1, 1]) knot.add(ball(.036, .036, .024, 14), c.trim, [s * .2, 1.03, .06], null, { mat: 'brass' });
      // a feather duster, worn with total dignity
      for (const [i, [x, up, len]] of [[-.62, .1, .4], [.62, .1, .4], [-.36, .55, .5], [.36, .55, .5], [0, .95, .56], [0, .2, .46], [-.2, -.35, .34], [.2, -.35, .34]].entries()) {
        const s = strand(V(x * .05, .165 + up * .02, -.47), V(x, up + .35, -.85).normalize(), 5, len, { k: 190, fade: .6, drag: 3, g: 15, r: .02 }), nd = new Noodle({ rings: 16, sides: 10, r: t => { const w = Math.pow(Math.sin(Math.PI * clamp(t * .8 + .2)), .7); return [.012 + .075 * w, .008 + .022 * w]; }, color: (t, a) => mix(i % 2 ? '#ff7f6a' : '#ff9a4c', '#e2387c', clamp(t * 1.3 - .1 + .3 * Math.abs(Math.cos(a)) * (Math.sin(t * 40) > 0 ? 1 : -.3))) }), m = nd.mesh();
        h.soft.push({ soft: s, bone: 'head', meshes: [m], draw(M) { nd.bend(s.points, V(1, 0, x * .8).transformDirection(M)); } });
      }
    }
  }
  h.knot = knot.bake();
}
