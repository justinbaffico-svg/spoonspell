// The modelling bench for creatures. A blueprint is sculpted once from soft little shapes, joined up into one
// mesh per joint and material, and then shared by every creature of that kind, so a crowd stays cheap to draw.
import * as THREE from '../../../vendor/three.module.min.js';
import { merge, roundedBox } from '../../engine/sdf.js';
import { matFor } from '../../engine/materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), A = new THREE.Color(), B = new THREE.Color(), E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
const UNIT = { ball: new THREE.SphereGeometry(.5, 18, 12), box: roundedBox(1, 1, 1, .1, 1), cyl: new THREE.CylinderGeometry(.5, .5, 1, 18), cone: new THREE.ConeGeometry(.5, 1, 16), dome: new THREE.SphereGeometry(.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2) };

// One part of a creature that moves as a piece: an ear, a lid, a leg. Everything is placed relative to the joint.
class Joint {
  constructor(name, x = 0, y = 0, z = 0, mat = 'toy') { this.name = name; this.at = V(x, y, z); this.mat = mat; this.rot = null; this.shade = true; this.lists = new Map(); this.kids = []; }
  // A child part that can be moved on its own. o: { mat, rot: [x, y, z] }
  joint(name, x, y, z, o = {}) { const j = new Joint(name, x, y, z, o.mat || this.mat); j.rot = o.rot || null; j.shade = o.shade ?? this.shade; this.kids.push(j); return j; }
  // Adds any geometry. color may be a pair [low, high] for a soft fade up the piece. o: { mat, rot }
  add(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, o = {}) {
    const g = geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); M.compose(V(0, 0, 0), Q.identity(), V(sx, sy, sz)); g.applyMatrix4(M); tint(g, color);
    if (o.rot) g.applyMatrix4(M.makeRotationFromEuler(E.set(...o.rot))); g.translate(x, y, z); const mat = o.mat || this.mat; if (!this.lists.has(mat)) this.lists.set(mat, []); this.lists.get(mat).push(g); return this;
  }
  ball(c, x, y, z, sx, sy, sz, o) { return this.add(UNIT.ball, c, x, y, z, sx, sy, sz, o); }
  box(c, x, y, z, sx, sy, sz, o) { return this.add(UNIT.box, c, x, y, z, sx, sy, sz, o); }
  cyl(c, x, y, z, sx, sy, sz, o) { return this.add(UNIT.cyl, c, x, y, z, sx, sy, sz, o); }
  cone(c, x, y, z, sx, sy, sz, o) { return this.add(UNIT.cone, c, x, y, z, sx, sy, sz, o); }
  dome(c, x, y, z, sx, sy, sz, o) { return this.add(UNIT.dome, c, x, y, z, sx, sy, sz, o); }
  // Turned on a potter's wheel from [radius, height] points, bottom to top.
  lathe(c, pts, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 24), c, x, y, z, 1, 1, 1, o); }
  ring(c, R, r, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(R, r, 8, o.seg || 24, o.arc || Math.PI * 2), c, x, y, z, 1, 1, 1, o); }
  // A bent wire through points.
  wire(c, pts, r = .04, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!o.closed), o.seg || 14, r, 7, !!o.closed), c, 0, 0, 0, 1, 1, 1, o); }
  // A flat outline with rounded edges, e.g. a slice of toast. pts are [x, y].
  slab(c, pts, depth, x = 0, y = 0, z = 0, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), b = o.bevel ?? .04; return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -depth / 2), c, x, y, z, 1, 1, 1, o); }
}

function tint(g, color) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), pair = Array.isArray(color); A.set(pair ? color[0] : color); if (pair) { B.set(color[1]); g.computeBoundingBox(); }
  const lo = pair ? g.boundingBox.min.y : 0, tall = pair ? g.boundingBox.max.y - lo || 1 : 1, P = g.attributes.position;
  for (let i = 0; i < n; i++) { const k = pair ? (P.getY(i) - lo) / tall : 0; c[i * 3] = A.r + (B.r - A.r) * k * pair; c[i * 3 + 1] = A.g + (B.g - A.g) * k * pair; c[i * 3 + 2] = A.b + (B.b - A.b) * k * pair; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

// blueprint(b => { ...sculpt... }) returns make(), and make() returns { root, parts, <jointName>: Object3D }.
export function blueprint(sculpt) {
  let plan = null;
  const bake = j => ({ name: j.name, at: j.at, rot: j.rot, shade: j.shade, meshes: [...j.lists].map(([mat, list]) => { const geo = merge(list); geo.computeBoundingSphere(); geo.userData.shared = true; for (const g of list) g.dispose(); return { mat, geo }; }), kids: j.kids.map(bake) });
  const build = (p, m) => { const o = new THREE.Group(); o.name = p.name; o.position.copy(p.at); if (p.rot) o.rotation.set(...p.rot); for (const { mat, geo } of p.meshes) { const s = new THREE.Mesh(geo, matFor(mat)); s.receiveShadow = !s.material.userData.noShadow; s.castShadow = p.shade && s.receiveShadow; /* eyes and brows are too small to miss a shadow */ o.add(s); m.meshes.push(s); } for (const k of p.kids) o.add(build(k, m)); if (p.name) { m[p.name] = o; m.parts.push(o); } return o; };
  return () => { if (!plan) { const b = new Joint(''); sculpt(b); plan = bake(b); } const m = { parts: [], meshes: [] }; m.root = build(plan, m); return m; };
}

// Eyes with somewhere to look, brows with an opinion, and spare faces for sleeping and being bonked.
// o: { y, z, gap: half the distance between the eyes, s: size, brow: colour, tilt: lean back, white, pupil }
export function face(j, o = {}) {
  const s = o.s || .26, gap = o.gap || .2, y = o.y || 0, z = o.z || 0, white = o.white || '#fffaf0', ink = o.pupil || '#20152e';
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'R' : 'L', e = j.joint('eye' + n, k * gap, y, z, { mat: 'glaze', shade: false }); e.ball(white, 0, 0, 0, s, s * 1.14, s * .8).ball(ink, -k * s * .06, 0, s * .27, s * .5, s * .6, s * .34).ball('#ffffff', s * .1, s * .14, s * .43, s * .15, s * .17, s * .08);
    if (o.brow) j.joint('brow' + n, k * gap, y + s * .74, z + s * .22, { shade: false }).box(o.brow, 0, 0, 0, s * 1.05, s * .25, s * .3);
  }
  const shut = j.joint('shut', 0, y, z + s * .3, { shade: false }), ouch = j.joint('ouch', 0, y, z + s * .36, { shade: false });
  for (const k of [-1, 1]) { shut.ring(ink, s * .36, s * .08, k * gap, s * .1, 0, { arc: Math.PI, rot: [0, 0, Math.PI], seg: 10 }); for (const t of [-1, 1]) ouch.box(ink, k * gap, t * s * .16, 0, s * .66, s * .17, s * .15, { rot: [0, 0, t * k * .5] }); }
}

const damp = (r, dt) => 1 - Math.exp(-r * dt);
// Drives a face made above. mood: 'ok' 'cross' 'scared' 'asleep' 'happy' 'ouch' 'dizzy'
export class Face {
  constructor(m) { this.m = m; this.blink = Math.random() * 3; this.t = Math.random() * 9; this.lx = this.ly = this.br = 0; this.wide = 1; this.by = m.browL?.position.y || 0; }
  update(dt, mood, lx, ly) {
    const m = this.m, shut = mood === 'asleep' || mood === 'happy', ouch = mood === 'ouch', open = !shut && !ouch, k = damp(12, dt); this.t += dt; if ((this.blink -= dt) < -.12) this.blink = 1.5 + Math.random() * 3.5;
    m.shut.visible = shut; m.shut.scale.y = mood === 'happy' ? -1 : 1; m.ouch.visible = ouch; m.eyeL.visible = m.eyeR.visible = open; this.lx += (lx - this.lx) * k; this.ly += (ly - this.ly) * k; this.wide += ((mood === 'scared' ? 1.28 : mood === 'cross' ? .92 : 1) - this.wide) * k;
    if (open) for (const e of [m.eyeL, m.eyeR]) { const s = e === m.eyeL ? 1 : -1; if (mood === 'dizzy') e.rotation.set(Math.sin(this.t * 11) * .7, Math.cos(this.t * 11) * .7 * s, 0); else e.rotation.set(-this.ly * .6, this.lx * .75, 0); e.scale.set(this.wide, this.blink < 0 && mood !== 'dizzy' ? .12 : this.wide, this.wide); }
    if (m.browL) { const a = mood === 'cross' ? .5 : mood === 'scared' || mood === 'dizzy' ? -.45 : -.12; this.br += (a - this.br) * k; m.browL.visible = m.browR.visible = !shut; m.browL.rotation.z = this.br; m.browR.rotation.z = -this.br; m.browL.position.y = m.browR.position.y = this.by + (mood === 'scared' ? .07 : mood === 'cross' ? -.03 : .035); }
  }
}
