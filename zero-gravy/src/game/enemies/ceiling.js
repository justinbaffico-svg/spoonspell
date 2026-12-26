// Help for creatures that live overhead: finding a ceiling, hanging on a thread, and a private cloud for
// places that forgot to have a ceiling.
import * as THREE from '../../../vendor/three.module.min.js';
import { matFor } from '../../engine/materials.js';
import { blueprint } from './sculpt.js';

const Y = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
// Looks for something solid overhead, with the pull there still pointing away from it (the far side of a drum is
// somebody else's floor, not a ceiling). Returns { point, body } or null. min keeps it from choosing its own hat.
export function overhead(space, pos, up, max = 16, min = 1) { const h = space.sweep(a.copy(pos).addScaledVector(up, min), b.copy(up), max, .05); return h && h.t > .5 && space.gravity(a.copy(h.point).addScaledVector(up, -1), b) && b.dot(up) < -.5 ? { point: h.point, body: h.c.body.dynamic ? h.c.body : null } : null; }

// A point fixed to a body that may move.
export class Pin { constructor(point, body) { this.body = body; this.l = body ? body.toLocal(point) : point.clone(); } at(out) { return this.body ? this.body.toWorld(this.l, out) : out.copy(this.l); } }

const stick = new THREE.CylinderGeometry(1, 1, 1, 8, 1); stick.userData.shared = true; stick.setAttribute('color', new THREE.BufferAttribute(new Float32Array(stick.attributes.position.count * 3).fill(1), 3));
const silk = new Map(); // one material per colour, kept: throwing the last one away means preparing it again, mid-game, for the next spider
// A line between two points: spider silk, or a long string of gum.
export class Thread {
  constructor(G, color, thick) { this.thick = thick; if (!silk.has(color)) silk.set(color, new THREE.MeshStandardMaterial({ color, roughness: .35, emissive: color, emissiveIntensity: .25 })); this.m = new THREE.Mesh(stick, silk.get(color)); this.m.castShadow = true; this.m.frustumCulled = false; this.m.visible = false; G.scene.add(this.m); }
  span(p, q, thick = this.thick) { a.copy(q).sub(p); const l = a.length(); this.m.visible = l > .02; if (l <= .02) return; this.m.position.copy(p).addScaledVector(a, .5); this.m.quaternion.setFromUnitVectors(Y, a.divideScalar(l)); this.m.scale.set(thick, l, thick); }
  hide() { this.m.visible = false; }
  remove() { this.m.removeFromParent(); }
}
export const makeCloud = blueprint(k => { k.mat = 'cloth'; const c = ['#c9b8e8', '#fff6ff']; k.ball(c, 0, .2, 0, 1.5, .9, 1.2).ball(c, .7, .1, .1, 1, .7, .9).ball(c, -.7, .12, -.05, 1.1, .75, .9).ball(c, .25, .45, -.2, .9, .7, .8).ball(c, -.3, .4, .2, .8, .6, .7).ring('#ffd77a', .1, .035, 0, -.32, 0, { mat: 'brass' }); });
