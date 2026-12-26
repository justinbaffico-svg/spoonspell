// The Gravy Boat: a porcelain gravy boat the size of a street, with rolling pins for masts and tablecloths
// for sails. Deck, sides, keel, spout, handle and masts are one smooth skin, and all of it can be walked on.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { gradient } from '../../engine/sdf.js';
import { blob, limb, curve, upTo } from './shapes.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI } = Math, HALF = PI / 2;
export const DECK = 6, MAST = { mizzen: -25, main: 5, fore: 25 }, TOP = 35, RING = -9, LIP = V(0, 14.1, 58.6);
const CHINA = '#fbf4e6', BLUE = '#3f6fd0', GOLD = '#ffc53d', WOOD = '#c98a4e';

export function gravyShip(L) {
  const { G } = L, ship = L.body({ name: 'gravy boat' });
  const hull = limb([[0, 3, -40], [0, 1, -30], [0, 0, -12], [0, 0, 10], [0, 1.5, 28], [0, 4, 40]], [7.5, 10.5, 12, 12, 10, 6.5]), spout = curve([[0, 2, 38], [0, 5, 49], [0, 11, 59]], 6), loop = curve([[0, 4, -42], [0, 13, -49], [0, 19, -58], [0, 12, -65], [0, 0, -61], [0, -4, -45]], 14);
  const mast = z => ({ shape: S.capsule(1.55, 27), pos: [0, 20, z], k: 2.4 }), yard = (y, z, w) => ({ shape: S.capsule(.95, w), pos: [0, y, z], rot: [0, 0, HALF], k: 1.4 });
  const skin = blob([{ shape: hull }, { shape: S.box(70, 30, 130, .5), pos: [0, DECK + 15, 0], cut: true, k: 2.2 }, { shape: S.box(11, 2.8, 42, 1.3), pos: [0, -12.6, 0], k: 2 }, { shape: limb(spout, spout.map((_, i) => 6 - i * .42)), k: 3 }, { shape: limb(loop, loop.map(() => 1.7)), k: 2 }, mast(MAST.mizzen), mast(MAST.main), mast(MAST.fore), yard(22, MAST.main, 18), yard(26, MAST.fore, 14)], 2, {
    cell: .72, color: (x, y, z) => (Math.abs(x) < 10 && y > DECK + 1.6 && z < 40 && z > -42 ? (y > 31 ? '#c8536b' : WOOD) : y < -11.8 ? '#e9ddc8' : CHINA) });
  ship.add(skin, { mat: 'glaze' }); ship.gravity({ kind: 'surface', shape: skin, range: 13 }); ship.skin = skin;
  // Where the outside of the hull is, going out from the keel line at a height and an angle: { pos, up }
  const out = V(), on = (z, deg, y0 = 0) => { const a = deg * PI / 180, d = V(sin(a), -cos(a), 0); let r = 3; for (let i = 0; i < 60; i++) { const k = skin.d(d.x * r, y0 + d.y * r, z); if (k > -.02) break; r -= k * .8; } const p = V(d.x * r, y0 + d.y * r, z); gradient(skin, p.x, p.y, p.z, out); return { pos: p, up: out.clone() }; };
  ship.on = on; paintwork(ship, on); boards(ship); rigging(L, ship); napkinRing(L, ship); oars(L, on); return ship;
}
// Gold rim, portholes and a willow-pattern band, laid on the glaze.
function paintwork(b, on) {
  for (const s of [-1, 1]) { const rim = Array.from({ length: 40 }, (_, i) => { const p = on(-42 + i * 2.1, s * 118, 1); return p.pos.addScaledVector(p.up, .02); }); b.deco(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim), 120, .24, 8), { color: GOLD, mat: 'brass' });
    const low = Array.from({ length: 40 }, (_, i) => on(-42 + i * 2.1, s * 62).pos); b.deco(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(low), 120, .16, 6), { color: BLUE, mat: 'glaze' });
    for (let z = -34; z <= 34; z += 5.5) { if (Math.abs(z - RING) < 4) continue; const p = on(z, s * 88), q = upTo(p.up); b.deco(S.torus(1.15, .2), { pos: p.pos, rot: q, color: GOLD, mat: 'brass' }); b.deco(S.cyl(1.05, .12, .04), { pos: p.pos, rot: q, color: '#ffb04a', mat: 'glow' }); }
    for (let z = -37; z <= 37; z += 3.4) { if (Math.abs(z - RING) < 4) continue; const p = on(z, s * 74), q = upTo(p.up); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; b.deco(S.egg(.3, .1, .3), { pos: p.pos.clone().add(V(cos(a) * .45, 0, sin(a) * .45).applyQuaternion(q)), rot: q, color: BLUE, mat: 'glaze' }); } b.deco(S.egg(.2, .14, .2), { pos: p.pos, rot: q, color: GOLD, mat: 'glaze' }); } }
  const lip = 24, c = LIP.clone().add(V(0, -2.9, .4)); b.deco(S.torus(3.05, .3), { pos: c, rot: [HALF - .55, 0, 0], color: GOLD, mat: 'brass' }); void lip;
}
// Deck boards: chopping boards sunk into the porcelain.
function boards(b) {
  for (let z = -38; z < 36; z += 2.5) { if (Math.abs(z - RING) < 3) continue; const half = Math.min(8.4, 8.4 - Math.max(0, Math.abs(z) - 26) * .28); for (const x of [-1, 0, 1]) { const w = half * 2 / 3; b.deco(S.box(w - .12, .16, 2.36, .05), { pos: [x * w, DECK + .03, z + (x ? .5 : 0)], color: ['#c98a4e', '#b9773f', '#d39a5e'][Math.abs(Math.round(z * 1.7 + x * 5)) % 3], mat: 'wood' }); } }
}
// Checked tablecloths, billowing. Built with two faces so both sides are lit properly.
function cloth(w, h, belly, colors) {
  const nx = 18, ny = 15, P = [], C = [], N = [], c = new THREE.Color(), p = (i, j, face, out) => { const u = i / nx - .5, v = j / ny; return out.set(u * w * (1 - v * .1), -v * h + sin(u * 9) * .16 * v, sin(v * PI * .82) * belly * (1 - u * u * 2.2) + face * .06); }, q = [V(), V(), V(), V()], n = V(), t = V();
  for (const face of [0, 1]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p(i, j, face, q[0]); p(i + 1, j, face, q[1]); p(i, j + 1, face, q[2]); p(i + 1, j + 1, face, q[3]); n.copy(q[2]).sub(q[0]).cross(t.copy(q[1]).sub(q[0])).normalize(); if (!face) n.negate(); c.set(colors[i % 2 && j % 2 ? 0 : i % 2 || j % 2 ? 2 : 1]); for (const k of face ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) { P.push(q[k].x, q[k].y, q[k].z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
function rigging(L, ship) {
  const red = ['#e0483e', '#fff6e4', '#f0948a'], blue = ['#3f6fd0', '#fff6e4', '#93b0ea'], teal = ['#2fa394', '#fff6e4', '#8fd6ca'];
  ship.deco(cloth(18, 13, 4.2, red), { pos: [0, 21.6, MAST.main + 1.5], mat: 'cloth' }); ship.deco(cloth(14, 15.5, 3.8, blue), { pos: [0, 25.6, MAST.fore + 1.5], mat: 'cloth' }); ship.deco(cloth(13, 15, 3.4, teal), { pos: [0, 28, MAST.mizzen + 1.6], mat: 'cloth' }); ship.deco(S.capsule(.5, 13), { pos: [0, 28.2, MAST.mizzen + 1.5], rot: [0, 0, HALF], color: '#e0b070', mat: 'wood' });
  for (const z of Object.values(MAST)) { ship.deco(S.torus(1.62, .3), { pos: [0, 30.8, z], color: GOLD, mat: 'brass' }); ship.deco(S.torus(1.9, .4), { pos: [0, 8.4, z], color: GOLD, mat: 'brass' }); for (const s of [-1, 1]) ship.deco(S.cyl(.07, 27.5, .02), { pos: [s * 4.6, 18.8, z - 4], rot: [.3, 0, s * .32], color: '#ffe08a' }); }
  // Blocks to go round on the way up the masts.
  for (const [z, y, s] of [[MAST.main, 13, 1], [MAST.main, 17, -1], [MAST.main, 26, 1], [MAST.fore, 13, -1], [MAST.fore, 18, 1], [MAST.fore, 29.4, -1]]) ship.add(S.box(4.6, 1, 2.2, .35), { pos: [0, y, z + s * 2.1], color: '#ffd76a', mat: 'glaze' });
}
// A silver napkin ring too tall to jump, clamped round the ship. The only way past is underneath, by the keel.
function napkinRing(L, ship) {
  const ring = blob([{ shape: S.pipe(11.2, 3.2, 6.6), rot: [HALF, 0, 0] }, { shape: S.box(8.4, 14, 8, .4), pos: [0, -17, 0], cut: true, k: .5 }], .5, { cell: 2 }); ship.add(ring, { pos: [0, 0, RING], visible: false, surface: { tag: 'unsafe' } });
  // Drawn as a smooth, bevelled arc rather than from the collision shape, so its edges are crisp.
  const R1 = 17.4, R0 = 11.6, h1 = Math.asin(4.6 / R1), h0 = Math.asin(4.6 / R0), arc = new THREE.Shape(); arc.absarc(0, 0, R1, -HALF + h1, HALF * 3 - h1, false); arc.absarc(0, 0, R0, HALF * 3 - h0, -HALF + h0, true); arc.closePath();
  const band = new THREE.ExtrudeGeometry(arc, { depth: 2.4, bevelEnabled: true, bevelSize: .4, bevelThickness: .4, bevelSegments: 4, curveSegments: 90 }).translate(0, 0, -1.2); band.deleteAttribute('uv'); ship.deco(band, { pos: [0, 0, RING], color: '#dfe6f0', mat: 'metal' });
  for (let i = 0; i < 26; i++) { const a = -HALF + .42 + i / 25 * (PI * 2 - .84); ship.deco(S.sphere(.42), { pos: [cos(a) * 17.7, sin(a) * 17.7, RING], color: i % 2 ? GOLD : '#c8536b', mat: 'glaze' }); for (const s of [-1, 1]) ship.deco(S.torus(.7, .13), { pos: [cos(a) * 14.6, sin(a) * 14.6, RING + s * 1.64], rot: [HALF, 0, 0], color: GOLD, mat: 'brass' }); }
  const gate = L.body({ name: 'fork gate', pos: [0, DECK - .4, RING], update: (b, t, dt) => { b.lift = b.lift || 0; if (b.open && b.lift < 1) { b.lift = Math.min(1, b.lift + dt / 1.6); b.group.position.y = DECK - .4 + b.lift * b.lift * 5.6; } } }); gate.add(S.box(21, 6.6, .7, .1), { pos: [0, 3.2, 0], visible: false, cam: false });
  for (let x = -9; x <= 9; x += 3) { gate.deco(S.box(2, .7, .5, .16), { pos: [x, 3.4, 0], color: '#dfe6f0', mat: 'metal' }); gate.deco(S.capsule(.2, 2.6), { pos: [x, 5, 0], color: '#dfe6f0', mat: 'metal' }); for (const s of [-.75, -.25, .25, .75]) gate.deco(S.cone(.06, .16, 3.2, .03), { pos: [x + s, 1.7, 0], color: '#dfe6f0', mat: 'metal' }); } ship.gate = gate;
}
// Spoons and forks for oars, rowing out of time.
function oars(L, on) {
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = [-34, -27, -20, 6, 14, 22][i], p = on(z, s * 96), q = upTo(V(s, -.12, 0)); const b = L.body({ name: 'oar', pos: p.pos, rot: q, update: (m, t) => { m.group.quaternion.setFromEuler(E.set(sin(t * 1.1 + i * .3) * .34, 0, cos(t * 1.1 + i * .3) * .16)).premultiply(q); } }); b.deco(S.capsule(.3, 12), { pos: [0, 5, 0], color: '#e6ecf4', mat: 'metal' }); b.deco(S.torus(.7, .22), { color: GOLD, mat: 'brass' });
    if (i % 2) b.deco(S.egg(1.2, 1.9, .4), { pos: [0, 12.6, 0], color: '#e6ecf4', mat: 'metal' }); else { b.deco(S.box(2.2, 1, .4, .2), { pos: [0, 11.4, 0], color: '#e6ecf4', mat: 'metal' }); for (const x of [-.85, -.28, .28, .85]) b.deco(S.cone(.18, .07, 2.4, .04), { pos: [x, 13, 0], color: '#e6ecf4', mat: 'metal' }); } }
}
const E = new THREE.Euler();
