// Toy-block rendering: every block, cone, ball and cylinder in the world is an instance.
import * as THREE from '../vendor/three.module.min.js';

// Unit box with 24 shared vertices. The bevel is applied in the vertex shader so it stays
// the same width no matter how the block is stretched.
function bevelBox() {
  const pos = [], nor = [], bev = [], idx = [], id = {};
  const S = [-1, 1];
  for (const x of S) for (const y of S) for (const z of S) for (let a = 0; a < 3; a++) {
    id[`${x},${y},${z},${a}`] = pos.length / 3;
    pos.push(x / 2, y / 2, z / 2);
    nor.push(a === 0 ? x : 0, a === 1 ? y : 0, a === 2 ? z : 0);
    bev.push(a === 0 ? 0 : x, a === 1 ? 0 : y, a === 2 ? 0 : z);
  }
  const P = i => new THREE.Vector3(pos[i * 3] - bev[i * 3] * .1, pos[i * 3 + 1] - bev[i * 3 + 1] * .1, pos[i * 3 + 2] - bev[i * 3 + 2] * .1);
  const tri = (a, b, c) => {
    const A = P(a), B = P(b), C = P(c);
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    if (n.dot(A.add(B).add(C)) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const V = (c, a) => id[`${c[0]},${c[1]},${c[2]},${a}`];
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    for (const s of S) {
      const k = (u, v) => { const o = [0, 0, 0]; o[a] = s; o[b] = u; o[c] = v; return V(o, a); };
      quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1));
    }
    for (const u of S) for (const v of S) {
      const e = (w, f) => { const o = [0, 0, 0]; o[a] = w; o[b] = u; o[c] = v; return V(o, f); };
      quad(e(-1, b), e(1, b), e(1, c), e(-1, c));
    }
  }
  for (const x of S) for (const y of S) for (const z of S) tri(V([x, y, z], 0), V([x, y, z], 1), V([x, y, z], 2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('bev', new THREE.Float32BufferAttribute(bev, 3));
  g.setIndex(idx);
  return g;
}

export const GEO = {
  box: bevelBox(),
  cyl: new THREE.CylinderGeometry(.5, .5, 1, 14),
  cone: new THREE.ConeGeometry(.5, 1, 14),
  ball: new THREE.SphereGeometry(.5, 16, 11),
};

export const rim = { value: new THREE.Color('#8f7bff') };
function rimLit(s) {
  s.uniforms.rimCol = rim;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimCol;')
    .replace('#include <opaque_fragment>', `float rf = 1. - saturate(dot(normal, normalize(vViewPosition)));
    outgoingLight += rimCol * (pow(rf, 3.) * .55 * (.35 + diffuseColor.rgb));
    #include <opaque_fragment>`);
}
const lit = m => { m.onBeforeCompile = rimLit; m.customProgramCacheKey = () => 'rim'; return m; };
function bevelled(mat) {
  mat.onBeforeCompile = s => {
    if (mat.isMeshStandardMaterial) rimLit(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bev;')
      .replace('#include <begin_vertex>', `vec3 transformed = position;
      #ifdef USE_INSTANCING
        mat4 bm = instanceMatrix;
      #else
        mat4 bm = modelMatrix;
      #endif
      vec3 bs = max(vec3(length(bm[0].xyz), length(bm[1].xyz), length(bm[2].xyz)), vec3(1e-4));
      transformed -= bev * min(.09, .28 * min(bs.x, min(bs.y, bs.z))) / bs;`);
  };
  mat.customProgramCacheKey = () => 'bevel-' + mat.type;
  return mat;
}
const std = () => new THREE.MeshStandardMaterial({ roughness: .58, metalness: 0 });
const round = lit(std()), boxy = bevelled(std());
const roundGlow = new THREE.MeshBasicMaterial(), boxGlow = bevelled(new THREE.MeshBasicMaterial());
export const matFor = (shape, glow) => shape === 'box' ? (glow ? boxGlow : boxy) : (glow ? roundGlow : round);

// Coloured materials for characters, cached by colour.
const cache = new Map();
export function paint(color, shape = 'ball', glow = false) {
  const k = color + shape.replace(/cyl|cone|ball/, 'r') + glow;
  if (!cache.has(k)) {
    const m = glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: .55 });
    cache.set(k, shape === 'box' ? bevelled(m) : glow ? m : lit(m));
  }
  return cache.get(k);
}
export function piece(shape, color, x, y, z, sx, sy, sz, glow) {
  const m = new THREE.Mesh(GEO[shape], paint(color, shape, glow));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = !glow; m.receiveShadow = !glow;
  return m;
}

const O = new THREE.Object3D(), C = new THREE.Color();

// Scenery that never moves, split into chunks along x so off-screen parts are culled.
export class Batch {
  constructor() { this.groups = new Map(); this.meshes = []; }
  add(shape, color, x, y, z, sx, sy, sz, ry = 0, glow = false, rx = 0, rz = 0) {
    const k = `${shape}|${glow ? 1 : 0}|${Math.floor(x / 20)}`;
    if (!this.groups.has(k)) this.groups.set(k, []);
    this.groups.get(k).push([color, x, y, z, sx, sy, sz, rx, ry, rz]);
  }
  build(parent) {
    for (const [k, list] of this.groups) {
      const [shape, glow] = k.split('|');
      const m = new THREE.InstancedMesh(GEO[shape], matFor(shape, glow === '1'), list.length);
      list.forEach((p, i) => {
        O.position.set(p[1], p[2], p[3]); O.scale.set(p[4], p[5], p[6]); O.rotation.set(p[7], p[8], p[9]);
        O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(p[0]));
      });
      m.castShadow = m.receiveShadow = glow !== '1';
      m.computeBoundingSphere();
      parent.add(m); this.meshes.push(m);
    }
    this.groups.clear();
  }
  dispose() { for (const m of this.meshes) { m.removeFromParent(); m.dispose(); } this.meshes = []; }
}

// Blocks that move: breakable props, piles, debris, gates.
export class Pool {
  constructor(parent, caps = { box: 2600, cyl: 700, cone: 300, ball: 700 }) {
    this.sets = {};
    for (const shape in caps) {
      const m = new THREE.InstancedMesh(GEO[shape], matFor(shape), caps[shape]);
      m.setColorAt(0, C.set('#fff')); m.count = 0; m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      parent.add(m); this.sets[shape] = { m, free: [], top: 0, cap: caps[shape] };
    }
  }
  add(shape, color) {
    const s = this.sets[shape];
    const i = s.free.length ? s.free.pop() : s.top < s.cap ? s.top++ : -1;
    if (i >= 0) { s.m.count = s.top; s.m.setColorAt(i, C.set(color)); s.m.instanceColor.needsUpdate = true; }
    return new Part(s, i, shape, color);
  }
  dispose() { for (const k in this.sets) { this.sets[k].m.removeFromParent(); this.sets[k].m.dispose(); } }
}
class Part {
  constructor(set, i, shape, color) {
    Object.assign(this, { set, i, shape, color, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, rx: 0, ry: 0, rz: 0 });
  }
  at(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  size(x, y, z) { this.sx = x; this.sy = y; this.sz = z; return this; }
  rot(x, y, z) { this.rx = x; this.ry = y; this.rz = z; return this; }
  put(k = 1) {
    if (this.i < 0) return this;
    O.position.set(this.x, this.y, this.z); O.scale.set(this.sx * k, this.sy * k, this.sz * k); O.rotation.set(this.rx, this.ry, this.rz);
    O.updateMatrix(); this.set.m.setMatrixAt(this.i, O.matrix); this.set.m.instanceMatrix.needsUpdate = true;
    return this;
  }
  free() { if (this.i < 0) return; this.put(0); this.set.free.push(this.i); this.i = -1; }
}

export function rng(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Frees shapes made for one level or character, leaving the shared block geometry alone.
const SHARED = new Set(Object.values(GEO));
export function freeShapes(root) { root.traverse(o => { if (o.geometry && !SHARED.has(o.geometry)) o.geometry.dispose(); }); }
