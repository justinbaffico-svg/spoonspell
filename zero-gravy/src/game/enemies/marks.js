// Little signs that say what a creature is thinking (a "!", dizzy stars, a snore) and where trouble will land.
import * as THREE from '../../../vendor/three.module.min.js';
import { blueprint } from './sculpt.js';

const makeBang = blueprint(b => { b.mat = 'glow'; b.cone('#ffcf3a', 0, .46, 0, .24, .56, .24, { rot: [Math.PI, 0, 0] }).ball('#ffcf3a', 0, 0, 0, .19); });
const makeZed = blueprint(b => { b.mat = 'glow'; b.box('#cfe6ff', 0, .15, 0, .3, .08, .06).box('#cfe6ff', 0, -.15, 0, .3, .08, .06).box('#cfe6ff', 0, 0, 0, .38, .08, .06, { rot: [0, 0, .85] }); });
const makeStars = blueprint(b => { b.mat = 'glow'; for (let i = 0; i < 3; i++) { const t = i * 2.094, x = Math.cos(t) * .5, z = Math.sin(t) * .5; for (let k = 0; k < 3; k++) b.box('#ffe28a', x, 0, z, .24, .07, .07, { rot: [0, -t, k * 1.047] }); } });

export class Marks {
  constructor(parent, y, k = 1) { this.parent = parent; this.y = y; this.k = k; this.on = null; this.made = {}; this.t = 0; }
  // kind: 'bang' 'stars' 'zed' or null. y moves the sign while it is shown.
  show(kind) { if (kind === this.on) return; if (this.on) this.made[this.on].visible = false; this.on = kind; this.t = 0; if (!kind) return; let o = this.made[kind]; if (!o) { o = this.made[kind] = { bang: makeBang, stars: makeStars, zed: makeZed }[kind]().root; this.parent.add(o); } o.visible = true; }
  update(dt) {
    if (!this.on) return; const o = this.made[this.on], t = this.t += dt, k = this.k; if (this.on === 'bang') { const s = Math.min(1, t * 9), over = 1 + Math.sin(Math.min(1, t * 4) * Math.PI) * .5; o.scale.setScalar(s * over * k); o.position.set(0, this.y + .15 + Math.sin(Math.min(1, t * 4) * Math.PI) * .25, 0); }
    else if (this.on === 'stars') { o.scale.setScalar(k); o.position.set(0, this.y + .05 + Math.sin(t * 5) * .05, 0); o.rotation.y = t * 5; } else { const c = (t * .55) % 1; o.position.set(.25 + c * .4 + Math.sin(c * 9) * .1, this.y + c * .9, 0); o.scale.setScalar(k * Math.sin(c * Math.PI) * 1.2 + .001); }
  }
}

// A soft red target on the ground: "do not stand here". Shared by lobbed shots and things that drop.
const ringGeo = new THREE.RingGeometry(.8, 1, 40), dotGeo = new THREE.CircleGeometry(.8, 32); ringGeo.userData.shared = dotGeo.userData.shared = true; const Z = new THREE.Vector3(0, 0, 1), up_ = new THREE.Vector3();
export class Target {
  constructor(G, color = '#ff5a3c') { this.G = G; const m = o => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, opacity: o, polygonOffset: true, polygonOffsetFactor: -4 }); this.root = new THREE.Group(); this.a = new THREE.Mesh(ringGeo, m(.9)); this.b = new THREE.Mesh(dotGeo, m(.3)); this.root.add(this.a, this.b); this.root.visible = false; G.scene.add(this.root); }
  // k runs 0..1 as the danger gets closer: the middle fills up.
  put(pos, up, r, k) { const o = this.root; o.visible = true; up_.copy(up); o.position.copy(pos).addScaledVector(up_, .07); o.quaternion.setFromUnitVectors(Z, up_); o.scale.setScalar(r); this.b.scale.setScalar(Math.max(.05, k)); this.b.material.opacity = .25 + k * .4; }
  hide() { this.root.visible = false; }
  remove() { this.root.removeFromParent(); } // the materials are not disposed, or the shader would be rebuilt for the next target
}
