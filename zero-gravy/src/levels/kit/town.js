// Moonlit school-town carpentry: crooked timber houses, shops, cobbles, lamp posts, washing lines and smoke.
// Everything is drawn into the body it stands on, in the body's own space, so a street can fold up with its houses on.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
const { PI, min, max, floor, sin, cos, abs } = Math, Y = new THREE.Vector3(0, 1, 0), BOX = new THREE.BoxGeometry(1, 1, 1), ROD = new THREE.CylinderGeometry(1, 1, 1, 10), KNOB = new THREE.SphereGeometry(1, 9, 7), DISC = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2), C = new THREE.Color();
export const WALLS = ['#f0dcc0', '#e8c1a0', '#d7b7d8', '#b7c6e6', '#f2cf9a', '#c6dccb', '#e6a99c', '#cfc2ea'], ROOFS = ['#3d4a8a', '#5a3f86', '#2f6f86', '#8a3f5e', '#a8543f', '#35588f'], WOOD = ['#5a3546', '#4a3358', '#6b4038'], WARM = ['#ffc66a', '#ffb24d', '#ffd98a', '#ff9f4a'], CLOTHS = ['#f7f0e0', '#f7a8c0', '#7fc6e0', '#ffcf5a', '#c8536b', '#9fd8b0', '#b9a6ff'];
export const shade = (c, k) => '#' + C.set(c).multiplyScalar(k).getHexString();

// A workbench at one spot on a body: x right, y up, z toward the front.
export class Bench {
  constructor(L, body, pos, turn = 0, k = 1) { this.L = L; this.body = body; this.base = new THREE.Vector3(...pos); this.q = new THREE.Quaternion().setFromAxisAngle(Y, turn); this.k = k; }
  spot(x, y, z) { return new THREE.Vector3(x, y, z).multiplyScalar(this.k).applyQuaternion(this.q).add(this.base); }
  turn(r) { const q = this.q.clone(); return r ? q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))) : q; }
  // A cheap crisp box, centred at x, y, z. Scenery only.
  box(w, h, d, x, y, z, color, mat = 'toy', r = null) { this.body.deco(BOX, { pos: this.spot(x, y, z), rot: this.turn(r), scale: [w * this.k, h * this.k, d * this.k], color, mat }); }
  // Any shape, scenery only.
  deco(shape, x, y, z, color, mat = 'toy', r = null) { this.body.deco(shape, { pos: this.spot(x, y, z), rot: this.turn(r), color, mat, scale: this.k }); }
  // Any shape you can bump into. visible false makes a plain stand-in. Sizes are not scaled by k.
  solid(shape, x, y, z, color, mat = 'toy', o = {}) { return this.body.add(shape, { pos: this.spot(x, y, z), rot: this.turn(o.r), color, mat, ...o }); }
  lamp(x, y, z, color = '#ffbf6a', r = 9, power = .5, halo = 1) { const at = this.spot(x, y, z), lamps = this.L.G.view?.lamps, o = { pos: at, color, r, radius: r, power, halo, body: this.body }; if (Array.isArray(lamps)) lamps.push(o); else lamps?.add?.(o); }
}

// One window: glowing pane, frame, cross bars, sill and sometimes a flower box. Its back is at z.
function pane(B, rnd, x, y, z, w, h, o = {}) {
  const lit = o.lit ?? rnd() < .78, frame = o.frame || '#fff3dc'; B.box(w + .22, h + .22, .1, x, y, z + .05, frame, 'toy'); B.box(w, h, .06, x, y, z + .1, lit ? WARM[floor(rnd() * 4)] : '#27356e', lit ? 'glow' : 'glaze');
  B.box(.07, h, .05, x, y, z + .14, frame); B.box(w, .07, .05, x, y + h * .08, z + .14, frame); B.box(w + .42, .1, .26, x, y - h / 2 - .15, z + .12, o.wood || '#6b4038', 'wood');
  if (o.shut) for (const s of [-1, 1]) B.box(w * .45, h + .1, .07, x + s * (w * .72 + .12), y, z + .06, o.shut, 'wood');
  if (o.box) { B.box(w + .3, .24, .28, x, y - h / 2 - .02, z + .24, '#8a4a3a', 'wood'); for (let i = 0; i < 5; i++) B.box(.2, .2, .2, x - w * .45 + i * w * .225, y - h / 2 + .17, z + .26, ['#e0486a', '#ffcf5a', '#f7a8c0', '#6cae48', '#5aa85a'][floor(rnd() * 5)], 'cloth', [rnd(), rnd(), 0]); }
}

// A crooked timber house. pos is the middle of its footprint on the ground, the front faces local +z after turning.
// o: { w, d, h: to the eaves, wall, roof, shop: awning colour, sign, flat: flat roof you can stand on, solid, plain: fewer bits, smoke }
export function house(L, body, pos, turn, o = {}) {
  const rnd = L.rnd, B = new Bench(L, body, pos, turn), w = o.w ?? 5, d = o.d ?? 5, h = o.h ?? 7, wall = o.wall || L.pick(WALLS), roof = o.roof || L.pick(ROOFS), wood = o.wood || L.pick(WOOD), low = min(3, h * .45), out = o.flat ? 0 : .22, floors = max(1, floor((h - low) / 2.4)), step = (h - low) / floors;
  // ground floor in brick, upper floors hang out over the street a little
  B.solid(S.box(w, h, d, .1), 0, h / 2, 0, null, 'toy', { visible: false, solid: o.solid !== false, surface: o.surface });
  B.deco(S.box(w, low, d, .1), 0, low / 2, 0, shade(wall, .62), 'stone'); B.deco(S.box(w + out * 2, h - low + .05, d + out * 2, .12), 0, low + (h - low) / 2, 0, wall, 'toy');
  B.box(w + out * 2 + .14, .24, d + out * 2 + .14, 0, low, 0, wood, 'wood'); if (floors > 1 && !o.plain) B.box(w + out * 2 + .1, .16, d + out * 2 + .1, 0, low + step, 0, wood, 'wood');
  const f = d / 2 + out, side = w / 2 + out; for (const s of [-1, 1]) for (const e of o.plain ? [1] : [-1, 1]) B.box(.24, h - low, .24, s * (side - .06), low + (h - low) / 2, e * (f - .06), wood, 'wood');
  // timber braces
  if (!o.plain) for (const s of [-1, 1]) B.box(.15, step * 1.05, .08, s * (side - .62), low + step * .5, f + .02, wood, 'wood', [0, 0, s * -.42]);
  // front: door, shop window and rows of windows
  const cols = max(1, floor(w / 1.9)), gap = w / cols, shut = rnd() < .5 ? shade(roof, 1.25) : null;
  for (let j = 0; j < floors; j++) for (let i = 0; i < cols; i++) pane(B, rnd, (i - (cols - 1) / 2) * gap, low + step * (j + .53), f, .82, min(1.25, step * .55), { shut: cols < 3 && !o.plain ? shut : null, box: !o.plain && rnd() < .35, wood });
  if (!o.plain) for (const s of [-1, 1]) { const q = new Bench(L, body, B.spot(0, 0, 0).toArray(), turn + s * PI / 2); if (d > 3) pane(q, rnd, 0, low + step * .55, w / 2 + out, .8, 1.1, { wood }); }
  // Round the back: smaller windows, a scullery door and a drainpipe, because these streets are seen from every side.
  if (!o.plain) { const q = new Bench(L, body, B.spot(0, 0, 0).toArray(), turn + PI), n = max(1, floor(w / 2.6)); for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) if ((i + j) % 3 < 2) pane(q, rnd, (i - (n - 1) / 2) * (w / n), low + step * (j + .5), f, .7, min(1, step * .45), { wood }); q.box(.95, 2, .12, w * .22, 1, d / 2 + .04, '#4a5a6a', 'wood'); q.box(.7, .8, .1, -w * .2, 1.7, d / 2 + .02, '#ffcf80', 'glow'); q.box(.14, h, .14, w / 2 - .3, h / 2, d / 2 + out + .06, '#3b2f55', 'metal'); }
  const dx = w > 3.4 ? (rnd() < .5 ? -1 : 1) * (w / 2 - .95) : 0, front = d / 2; B.box(1.3, 2.35, .14, dx, 1.17, front + .03, '#fff3dc'); B.box(1.02, 2.1, .12, dx, 1.05, front + .1, o.door || L.pick(['#c8536b', '#2f7f86', '#5a3f86', '#d98a3a', '#3d6a4a']), 'wood'); B.box(.12, .12, .1, dx + .34, 1.05, front + .2, '#ffd36a', 'brass'); B.box(.9, .26, .06, dx, 2.3, front + .1, '#ffcf7a', 'glow'); B.box(1.6, .16, .7, dx, .08, front + .3, '#cfc6e4', 'stone');
  if (o.shop && w > 3.4) {
    const x = -Math.sign(dx) * .7, sw = w - 2.3; B.box(sw + .24, 1.6, .14, x, 1.35, front + .03, wood, 'wood'); B.box(sw, 1.32, .1, x, 1.38, front + .09, '#ffcf80', 'glow'); for (let i = 1; i < 4; i++) B.box(.06, 1.32, .06, x - sw / 2 + i * sw / 4, 1.38, front + .15, wood, 'wood');
    const n = 7, aw = w - .2; for (let i = 0; i < n; i++) B.box(aw / n, .08, 1.35, (i - (n - 1) / 2) * aw / n, 2.62, front + .7, i % 2 ? '#fff3dc' : o.shop, 'cloth', [.38, 0, 0]); for (let i = 0; i < 4; i++) B.box(.3, .3, .3, x - sw * .36 + i * sw * .24, .95 + (i % 2) * .1, front + .15, CLOTHS[floor(rnd() * 7)], 'glaze', [0, i, 0]);
    B.box(.08, .08, 1.1, w / 2 - .3, 3.35, front + .55, '#3b2f55', 'metal'); B.box(.08, .75, .95, w / 2 - .3, 2.9, front + .62, o.shop, 'wood'); B.box(.1, .4, .5, w / 2 - .3, 2.9, front + .62, '#ffe2a0', 'glow');
  } else if (!o.plain) pane(B, rnd, -Math.sign(dx || 1) * (w / 4), 1.55, front - .02, .9, 1.1, { wood });
  if (rnd() < .5 || o.shop) B.lamp(0, 2.2, front + 1.4, '#ffb765', 7, .4, 0);
  // roof
  if (o.flat) { B.box(w + .5, .3, .3, 0, h + .02, d / 2 + .1, wood, 'wood'); B.box(w + .5, .3, .3, 0, h + .02, -d / 2 - .1, wood, 'wood'); for (const s of [-1, 1]) B.box(.3, .3, d + .5, s * (w / 2 + .1), h + .02, 0, wood, 'wood'); B.box(w - .1, .06, d - .1, 0, h + .02, 0, shade(roof, 1.1), 'stone'); }
  else gable(B, rnd, w + out * 2 + .7, d + out * 2 + .5, h, o.pitch ?? min(3.2, w * .5), roof, wood, wall, o);
  return B;
}
// A pitched roof with its gable end to the street, tile courses, a ridge and a chimney.
function gable(B, rnd, w, d, h, rise, color, wood, wall, o) {
  const a = Math.atan2(rise, w / 2), len = Math.hypot(rise, w / 2), tri = S.prism([[-w / 2 + .4, 0], [w / 2 - .4, 0], [0, rise - .15]], d - .7); B.solid(S.prism([[-w / 2, 0], [w / 2, 0], [0, rise]], d - .2), 0, h, 0, null, 'toy', { visible: false, solid: o.solid !== false && o.roofSolid !== false }); B.deco(tri, 0, h, 0, wall, 'toy');
  const rows = o.plain ? 2 : 4; for (const s of [-1, 1]) for (let i = 0; i < rows; i++) { const u = (i + .5) / rows; B.box(len / rows + .16, .16, d + (i % 2) * .08, s * w / 2 * (1 - u), h + rise * u + .06 + .03 * i, 0, shade(color, .82 + .1 * i + rnd() * .1), 'toy', [0, 0, -s * a - s * .05]); }
  B.box(.34, .26, d + .3, 0, h + rise + .1, 0, shade(color, 1.35), 'toy'); for (const e of [-1, 1]) for (const s of [-1, 1]) B.box(len + .1, .22, .14, s * w / 4, h + rise / 2 + .06, e * (d / 2 + .04), wood, 'wood', [0, 0, -s * a]);
  if (!o.plain) { B.deco(S.cyl(.38, .1), 0, h + rise * .42, d / 2 - .3, '#fff3dc', 'toy', [PI / 2, 0, 0]); B.deco(S.cyl(.29, .12), 0, h + rise * .42, d / 2 - .28, '#ffcf7a', 'glow', [PI / 2, 0, 0]); }
  if (o.smoke !== false && rnd() < .75) { const x = (rnd() < .5 ? -1 : 1) * w * .24, top = h + rise + .7; chimney(B, x, h + rise * .3, -d * .22, top - h - rise * .3); }
}
export function chimney(B, x, y, z, tall) { B.box(.72, tall, .72, x, y + tall / 2, z, '#a85a4e', 'stone'); B.box(.92, .18, .92, x, y + tall, z, '#d8cbe0', 'stone'); B.deco(S.cone(.24, .18, .55), x, y + tall + .3, z, '#d9824a', 'glaze'); smoke(B.L, B.body, B.spot(x, y + tall + .6, z)); }

// ---- smoke and steam ---------------------------------------------------------
export function smoke(L, body, local, o = {}) {
  const V = L.THREE.Vector3, p = new V(), v = new V(); if (!L.smokes) { L.smokes = []; L.every(dt => { const h = L.G.p.pos; for (const s of L.smokes) { if (Math.random() > dt * s.rate || !s.body.enabled) continue; p.copy(s.at).applyMatrix4(s.body.group.matrixWorld); if (p.distanceTo(h) > 75) continue; v.set(sin(L.G.time * .7) * .5, 1.5, .3).transformDirection(s.body.group.matrixWorld).multiplyScalar(s.up); L.G.fx.add(p, v, s.color, s.size, 1.8 + Math.random(), { drag: .3 }); } }); }
  L.smokes.push({ body, at: local, rate: o.rate ?? 5, up: o.up ?? 1.7, size: o.size ?? 1.1, color: o.color || ['#4a4468', '#3f3a62', '#54486a'] });
}

// ---- ground ------------------------------------------------------------------
// A cobbled patch: one little pillow of stone per cobble, laid in staggered rows. z runs 0..len, x is centred.
export function cobbles(L, body, o) {
  const { w, len } = o, cw = o.cell ?? .82, rows = max(1, Math.round(len / (cw * .72))), dz = len / rows, cols = Math.round(w / cw), dx = w / cols, P = [], N = [], K = [], I = [], pal = (o.colors || ['#7d78ad', '#8c86bd', '#6d6a9f', '#9a90c4', '#75709f']).map(c => new THREE.Color(c)), y = o.y ?? .03;
  const quad = (a, b, c, d, n, col) => { const i = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); N.push(...n); K.push(col.r, col.g, col.b); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols + (r % 2); i++) {
    const x0 = max(-w / 2, -w / 2 + (i - (r % 2) / 2) * dx) + .03, x1 = min(w / 2, -w / 2 + (i + 1 - (r % 2) / 2) * dx) - .03; if (x1 - x0 < .1) continue; const z0 = r * dz + .03, z1 = (r + 1) * dz - .03, e = .09, t = y + L.rnd() * .025, b = y - .07, col = pal[floor(L.rnd() * pal.length)], u = .62, v = .78;
    quad([x0 + e, t, z1 - e], [x1 - e, t, z1 - e], [x1 - e, t, z0 + e], [x0 + e, t, z0 + e], [0, 1, 0], col); quad([x0, b, z0], [x0, b, z1], [x0 + e, t, z1 - e], [x0 + e, t, z0 + e], [-v, u, 0], col); quad([x1, b, z1], [x1, b, z0], [x1 - e, t, z0 + e], [x1 - e, t, z1 - e], [v, u, 0], col); quad([x0, b, z1], [x1, b, z1], [x1 - e, t, z1 - e], [x0 + e, t, z1 - e], [0, u, v], col); quad([x1, b, z0], [x0, b, z0], [x0 + e, t, z0 + e], [x1 - e, t, z0 + e], [0, u, -v], col);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); body.deco(g, { pos: o.pos || [0, 0, 0], rot: o.rot, mat: 'stone', shadow: false });
}
// Mown stripes of lawn.
export function lawn(body, x, z, w, d, o = {}) { const n = max(2, Math.round(w / 2.2)); for (let i = 0; i < n; i++) body.deco(BOX, { pos: [x - w / 2 + (i + .5) * w / n, o.y ?? .02, z], scale: [w / n, .08, d], color: i % 2 ? '#3f8a5e' : '#357a58', mat: 'cloth', shadow: false }); if (o.kerb !== false) for (const [kw, kd, kx, kz] of [[w + .5, .25, 0, d / 2 + .12], [w + .5, .25, 0, -d / 2 - .12], [.25, d, w / 2 + .12, 0], [.25, d, -w / 2 - .12, 0]]) body.deco(BOX, { pos: [x + kx, .04, z + kz], scale: [kw, .16, kd], color: '#cfc6e4', mat: 'stone', shadow: false }); }
// Road down the middle, paved walks either side, gutters between. For street plates.
export function paving(L, body, w, len, road = 8, o = {}) {
  cobbles(L, body, { w: road, len, ...o }); const s = (w - road) / 2; if (s < .4) return; for (const e of [-1, 1]) { const x = e * (road / 2 + s / 2); body.deco(BOX, { pos: [e * (road / 2 + .12), .045, len / 2], scale: [.24, .13, len], color: '#d8cfee', mat: 'stone', shadow: false }); const n = max(1, Math.round(len / 1.8)); for (let i = 0; i < n; i++) body.deco(BOX, { pos: [x + e * .12, .015, (i + .5) * len / n], scale: [s - .3, .06, len / n - .06], color: shade('#a79ccb', .9 + L.rnd() * .18), mat: 'stone', shadow: false }); }
}

// ---- street furniture ----------------------------------------------------------
export function lampPost(L, body, x, z, o = {}) {
  const B = new Bench(L, body, [x, o.y || 0, z], o.turn || 0), h = o.h ?? 3.9; if (o.solid !== false) B.solid(S.cyl(.16, h), 0, h / 2, 0, null, 'toy', { visible: false, cam: false }); const rod = (r, l, y, color, mat) => body.deco(ROD, { pos: B.spot(0, y, 0), scale: [r, l, r], color, mat }); rod(.3, .35, .17, '#2c2a55', 'metal'); rod(.09, h, h / 2, '#2c2a55', 'metal'); B.box(.9, .07, .07, 0, h - .55, 0, '#2c2a55', 'metal');
  B.deco(S.cone(.2, .36, .62, .04), 0, h + .3, 0, o.color || '#ffd08a', 'glow'); B.deco(S.cone(.46, .06, .34, .03), 0, h + .78, 0, '#2c2a55', 'metal'); body.deco(KNOB, { pos: B.spot(0, h + 1, 0), scale: .09, color: '#ffd36a', mat: 'brass' }); body.deco(DISC, { pos: B.spot(0, .08, 0), scale: [1.5, 1, 1.5], color: '#c9a08e', mat: 'stone', shadow: false }); B.lamp(0, h + .2, 0, '#ffb765', 10, .55);
}
// Clothes strung between two points of a body. Flaps are still; the joke is that they hang whichever way is down.
export function washing(L, body, a, b, n = 6) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), len = D.length(), turn = Math.atan2(D.x, D.z), at = u => A.clone().addScaledVector(D, u).setY(A.y + D.y * u - sin(u * PI) * len * .05); let p = at(0);
  for (let i = 1; i <= 8; i++) { const q = at(i / 8), m = p.clone().add(q).multiplyScalar(.5), l = p.distanceTo(q); body.deco(BOX, { pos: m, rot: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), q.clone().sub(p).normalize()), scale: [.04, .04, l], color: '#efe6d8', mat: 'cloth' }); p = q; }
  for (let i = 0; i < n; i++) { const u = (i + .8) / (n + .6), m = at(u), h = .7 + L.rnd() * .6, w = .5 + L.rnd() * .4, col = L.pick(CLOTHS), rot = new THREE.Quaternion().setFromAxisAngle(Y, turn).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (L.rnd() - .5) * .16)); if (i % 3 === 2) { for (const s of [-1, 1]) body.deco(BOX, { pos: [m.x + sin(turn) * s * .17, m.y - .5, m.z + cos(turn) * s * .17], rot, scale: [.05, .95, .26], color: col, mat: 'cloth' }); } else body.deco(BOX, { pos: [m.x, m.y - h / 2, m.z], rot, scale: [.05, h, w], color: col, mat: 'cloth' }); }
}
// A rack of school bicycles.
export function bikes(L, body, pos, turn = 0, n = 4) {
  const B = new Bench(L, body, pos, turn), ring = S.torus(.36, .035); B.box(n * .75, .08, .08, 0, .6, -.3, '#cfd6e6', 'metal'); for (const s of [-1, 1]) B.box(.08, .6, .08, s * n * .37, .3, -.3, '#cfd6e6', 'metal'); B.solid(S.box(n * .75, 1, 1.4, .1), 0, .5, 0, null, 'toy', { visible: false, cam: false });
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .72, c = L.pick(['#e0486a', '#2fb3a4', '#ffcf5a', '#5a7fe0']); for (const z of [-.52, .52]) B.deco(ring, x, .38, z, '#2c2a40', 'toy', [0, 0, PI / 2]); B.box(.06, .06, .9, x, .72, 0, c, 'glaze', [.12, 0, 0]); B.box(.06, .06, .75, x, .52, .12, c, 'glaze', [-.6, 0, 0]); B.box(.06, .5, .06, x, .62, -.4, c, 'glaze', [.2, 0, 0]); B.box(.2, .08, .32, x, .95, .34, '#5a3546', 'cloth'); B.box(.56, .05, .06, x, .98, -.42, '#cfd6e6', 'metal'); }
}
export const bush = (L, body, x, z, r = .7, y = 0) => { for (let i = 0; i < 3; i++) body.deco(S.sphere(r * (.7 + L.rnd() * .3)), { pos: [x + (L.rnd() - .5) * r, y + r * .55, z + (L.rnd() - .5) * r], color: L.pick(['#3f8a5e', '#4f9a62', '#2f7458']), mat: 'cloth' }); };
// Picket fence between two points on the ground of a body. Solid.
export function fence(L, body, a, b, o = {}) { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), turn = Math.atan2(-dz, dx), h = o.h ?? 1, B = new Bench(L, body, [(a[0] + b[0]) / 2, o.y || 0, (a[1] + b[1]) / 2], turn), n = max(2, Math.round(len / .6)), c = o.color || '#f3e6d0'; B.solid(S.box(len, h, .2, .05), 0, h / 2, 0, null, 'toy', { visible: false, cam: false }); for (const y of [.35, .75]) B.box(len, .09, .07, 0, y * h, 0, c, 'wood'); for (let i = 0; i <= n; i++) B.box(.16, h, .09, -len / 2 + i * len / n, h / 2, .05, c, 'wood'); }
// Lettering-free shop sign: a glowing board with a coloured rim.
export function arrow(B, x, y, z, color = '#ffcf5a', r = [0, 0, 0]) { B.deco(S.prism([[-.9, -.22], [.2, -.22], [.2, -.55], [.95, 0], [.2, .55], [.2, .22], [-.9, .22]], .12), x, y, z, color, 'glow', r); }
