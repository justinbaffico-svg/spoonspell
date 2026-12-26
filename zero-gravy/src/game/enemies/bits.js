// What is left when a creature falls apart: its real ears, lids and eyes, plus a handful of crumbs. Pieces feel
// whatever pull is around them, so bits of a kettle roll round a planet and rain up from a ceiling.
import * as THREE from '../../../vendor/three.module.min.js';
import { Actor } from '../actor.js';
import { roundedBox, merge, flip } from '../../engine/sdf.js';
import { matFor } from '../../engine/materials.js';

const V = () => new THREE.Vector3(), a = V(), n = V(), S = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(), CAP = 150, WHOLE = 48, rnd = () => Math.random() - .5;
const white = g => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const SHAPES = { box: () => roundedBox(1, .6, .8, .1, 1), ball: () => new THREE.SphereGeometry(.5, 10, 8), shard: () => { const cap = r => new THREE.SphereGeometry(r, 5, 3, 0, Math.PI * 2, 0, .8).translate(0, -.62, 0).scale(1, .9, .8); return merge([cap(.75), flip(cap(.7))]); }, disc: () => new THREE.CylinderGeometry(.5, .5, .2, 12) };

// The one pool of pieces for the current level.
export function bits(G) { if (!G.bitBox || G.bitBox.dead || G.bitBox.space !== G.space) G.bitBox = G.add(new Bits(G)); return G.bitBox; }

class Bits extends Actor {
  constructor(G) { super(G, { r: 0 }); this.space = G.space; this.sets = new Map(); this.list = []; this.tick = 0; }
  heart(out = V()) { return out.set(1e6, 1e6, 1e6); } // never in anybody's way
  // Crumbs. o: { shape, mat, colors, n, size, speed, dir }
  crumbs(pos, up, o) {
    const k = (o.shape || 'box') + '|' + (o.mat || 'toy'); let s = this.sets.get(k); if (!s) { const m = new THREE.InstancedMesh(white(SHAPES[o.shape || 'box']()), matFor(o.mat || 'toy'), CAP); m.count = 0; m.setColorAt(0, C.set('#fff')); m.frustumCulled = false; m.castShadow = true; this.root.add(m); this.sets.set(k, s = { m, n: 0 }); }
    for (let i = 0; i < o.n; i++) this.push({ s, c: o.colors[i % o.colors.length], size: o.size * (.6 + Math.random() * .7), pos: V().copy(pos).add(a.set(rnd(), rnd(), rnd()).multiplyScalar(o.spread || .5)), q: new THREE.Quaternion().random() }, up, o.speed || 5, o.dir);
  }
  // A real part of a model, taken off and thrown.
  part(obj, up, speed, dir) { this.G.scene.attach(obj); if (this.list.reduce((t, b) => t + !!b.obj, 0) >= WHOLE) { obj.removeFromParent(); return; } this.push({ obj, k: obj.scale.clone(), size: .3, pos: obj.position, q: obj.quaternion }, up, speed, dir); }
  push(b, up, speed, dir) {
    b.v = V().set(rnd(), rnd(), rnd()).multiplyScalar(speed * 1.3).addScaledVector(up, speed * (.7 + Math.random() * .6)); if (dir) b.v.addScaledVector(dir, speed * .8); b.axis = V().set(rnd(), rnd(), rnd()).normalize(); b.w = 5 + Math.random() * 12; b.down = V().copy(up).negate(); b.g = 24; b.field = null; b.t = 0; b.life = 1.5 + Math.random() * 1.1; b.i = Math.random() * 6 | 0; this.list.push(b);
  }
  update(dt) {
    const L = this.list, sp = this.G.space; this.tick++; for (const s of this.sets.values()) s.n = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i]; b.t += dt; if (b.t > b.life) { b.obj?.removeFromParent(); L[i] = L[L.length - 1]; L.pop(); continue; }
      if ((this.tick + b.i) % 6 === 0) { b.field = sp.gravity(b.pos, b.down, b.field); b.g = b.field ? b.field.g * .8 : 0; } b.v.addScaledVector(b.down, b.g * dt); b.pos.addScaledVector(b.v, dt);
      const hit = sp.touch(b.pos, b.size * .45); if (hit) { hit.c.normal(b.pos.x, b.pos.y, b.pos.z, n); b.pos.addScaledVector(n, b.size * .45 - hit.d); const into = b.v.dot(n); if (into < 0) { b.v.addScaledVector(n, -into * 1.5).multiplyScalar(.72); b.w *= .6; } }
      b.q.premultiply(Q.setFromAxisAngle(b.axis, b.w * dt)); const k = Math.min(1, (b.life - b.t) * 3.5); if (b.obj) b.obj.scale.copy(b.k).multiplyScalar(k); else if (b.s.n < CAP) { M.compose(b.pos, b.q, S.setScalar(b.size * k)); b.s.m.setMatrixAt(b.s.n, M); b.s.m.setColorAt(b.s.n++, C.set(b.c)); }
    }
    for (const s of this.sets.values()) { if (!s.n && !s.m.count) continue; s.m.count = s.n; s.m.instanceMatrix.needsUpdate = s.m.instanceColor.needsUpdate = true; }
  }
  remove() { for (const b of this.list) b.obj?.removeFromParent(); this.list.length = 0; for (const s of this.sets.values()) s.m.dispose(); super.remove(); }
}
