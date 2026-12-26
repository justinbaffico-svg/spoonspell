// The cast, and the small building blocks (piece, paint) that other files make simple toys from.
// The heroes, hats and utensils themselves live in game/cast/. The goose has its own file, goose.js.
import * as THREE from '../../vendor/three.module.min.js';
import { roundedBox } from '../engine/sdf.js';
import { tinted } from '../engine/materials.js';
export { HEROES } from './cast/build.js';
export { HATS, makeHat } from './cast/hats.js';
export { UTENSILS, makeUtensil } from './cast/utensils.js';
export { Hero, Bits, makeHero, poseTitle } from './cast/hero.js';
export { makeGoose, poseGooseTitle } from './goose.js';

// Shared shapes, one unit across. `userData.shared` stops an actor from throwing them away when it leaves.
const GEO = { box: roundedBox(1, 1, 1, .08, 2), cyl: new THREE.CylinderGeometry(.5, .5, 1, 28), cone: new THREE.ConeGeometry(.5, 1, 28), ball: new THREE.SphereGeometry(.5, 28, 20) };
for (const g of Object.values(GEO)) g.userData.shared = true;

// A material in one colour. kind: any name from engine/materials.js; glow: true for unlit and bright.
export function paint(color, glow, kind = 'toy') { return tinted(glow ? 'glow' : kind, color); }
// One simple shape: piece('ball', '#ff8800', x, y, z, width, height, depth, glow?)
export function piece(shape, color, x, y, z, sx, sy, sz, glow, kind) { const m = new THREE.Mesh(GEO[shape], paint(color, glow, kind)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = !glow; return m; }

// A plain fluffy stand-in, for creatures that have no model of their own yet.
export function makeEnemy(type) {
  const root = new THREE.Group(); root.add(piece('ball', '#8d7fa8', 0, .42, 0, .92, .8, .86));
  for (const s of [-1, 1]) { const ear = piece('ball', '#8d7fa8', s * .2, 1, -.05, .18, .68, .14); ear.rotation.z = -s * .22; root.add(ear, piece('ball', '#ffe07a', s * .19, .52, .38, .2, .24, .1, true)); }
  return { root, pose() {} };
}
