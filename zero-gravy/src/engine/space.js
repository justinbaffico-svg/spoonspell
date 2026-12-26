// The physical world: Bodies (things with a pose, possibly moving, folding or spinning), the solid
// shapes attached to them, and the gravity fields they carry. Because gravity belongs to a body and
// lives in its local space, a street that folds overhead takes its "down" with it for free.
import * as THREE from '../../vendor/three.module.min.js';
import { gradient, merge } from './sdf.js';
import { matFor } from './materials.js';

const V = () => new THREE.Vector3(), CELL = 8, MARGIN = 2.5, HALF = Math.sqrt(3) * CELL / 2;
const key = (x, y, z) => (x + 512) + (y + 512) * 1024 + (z + 512) * 1048576;
const vec = a => (a?.isVector3 ? a.clone() : a ? new THREE.Vector3(...a) : V());
export const quat = r => (!r ? new THREE.Quaternion() : r.isQuaternion ? r.clone() : new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)));
const t1 = V(), t2 = V(), t3 = V(), m1 = new THREE.Matrix4();

let nextId = 1;
export class Body {
  // o: { name, pos, rot: [x, y, z] radians or Quaternion, scale, parent: Body, update(body, time, dt) }
  // Give `update` (or a moving parent) to make it dynamic. Set body.group.position / quaternion inside it.
  constructor(space, o = {}) {
    this.id = nextId++; this.space = space; this.name = o.name || ''; this.parent = o.parent || null; this.update = o.update || null; this.dynamic = !!(o.dynamic || o.update || o.parent?.dynamic); this.carryAir = !!(o.carryAir ?? o.parent?.carryAir); // carryAir: whoever is in mid-air in this body's pull moves along with it (folding streets)
   
    this.group = new THREE.Group(); this.group.name = this.name; this.group.position.copy(vec(o.pos)); this.group.quaternion.copy(quat(o.rot)); this.group.scale.setScalar(o.scale || 1); this.home = this.group.position.clone(); this.homeQ = this.group.quaternion.clone();
    (this.parent ? this.parent.group : space.root).add(this.group); this.group.updateWorldMatrix(true, false);
    this.colliders = []; this.fields = []; this.batches = new Map(); this.baked = []; this.prev = this.group.matrixWorld.clone(); this.inv = this.group.matrixWorld.clone().invert(); this.step = new THREE.Matrix4(); this.moving = false; this.enabled = true;
  }
  // Adds a solid, visible part. o: { pos, rot, color, mat, solid = true, visible = true, surface, cam = true, tint }
  // surface: { bounce, hurt, ice, conveyor: [x, y, z], tag, onTouch(mover, collider) }. cam: false lets the camera pass through.
  add(shape, o = {}) {
    const m = new THREE.Matrix4().compose(vec(o.pos), quat(o.rot), t1.set(1, 1, 1)); let c = null;
    if (o.solid !== false) { c = new Collider(this, shape, m, o); c.on = this.enabled; c.look = o; this.colliders.push(c); this.space.register(c); }
    if (o.visible !== false) this.paint(shape.geo(), { ...o, matrix: m });
    return c;
  }
  // Adds scenery with no collision, from a shape or any BufferGeometry.
  deco(shapeOrGeo, o = {}) { return this.paint(shapeOrGeo.isBufferGeometry ? shapeOrGeo.clone() : shapeOrGeo.geo(), { ...o, matrix: new THREE.Matrix4().compose(vec(o.pos), quat(o.rot), Array.isArray(o.scale) ? vec(o.scale) : t1.setScalar(o.scale || 1)) }); }
  paint(geo, o) {
    geo.applyMatrix4(o.matrix); const n = geo.attributes.position.count; if (!geo.attributes.color) { const c = new THREE.Color(o.color ?? '#ffffff'), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    // Big still bodies are split into chunks so that off-screen parts are skipped.
    const p = o.matrix.elements, S = this.dynamic ? 1e9 : 40, k = `${o.mat || 'toy'}|${o.shadow === false ? 0 : 1}|${Math.round(p[12] / S)},${Math.round(p[13] / S)},${Math.round(p[14] / S)}`; if (!this.batches.has(k)) this.batches.set(k, []); this.batches.get(k).push(geo);
    if (this.space.ready) this.space.dirty.add(this); return this;
  }
  bake() {
    for (const [k, list] of this.batches) { const [mat, shadow] = k.split('|'), g = merge(list); for (const x of list) x.dispose(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, matFor(mat)); m.castShadow = shadow === '1' && !m.material.userData.noShadow; m.receiveShadow = !m.material.userData.noShadow; this.group.add(m); this.baked.push(m); }
    this.batches.clear(); return this;
  }
  // Attaches gravity. o: { kind, shape, pos, rot, range, priority = 0, g = 30, dir, fn, flip = false }
  //  'point'    toward the centre of `shape` (use on ball planets)
  //  'surface'  toward the nearest skin of `shape` (box, ring, capsule and lumpy planets)
  //  'inside'   toward the nearest inner wall; `shape` is the hollow's inner volume, e.g. room.inner
  //  'dir'      constant `dir` (default [0,-1,0]) inside the volume `shape`
  //  'axis'     inside cylinder volume `shape` (axis Y), away from the axis; `inward: true` for toward it
  //  'fn'       fn(localPoint, outDown) inside the volume `shape`
  //  'zero'     weightless inside the volume `shape`
  // range: how far beyond the shape's skin the pull reaches (point/surface default 12, volumes 0).
  // flip: true lets the Spatula turn the hero upside down here.
  gravity(o) {
    const f = { body: this, kind: o.kind || 'surface', shape: o.shape, m: new THREE.Matrix4().compose(vec(o.pos), quat(o.rot), t1.set(1, 1, 1)), range: o.range ?? (o.kind === 'point' || o.kind === 'surface' || !o.kind ? 12 : 0), priority: o.priority || 0, g: o.g ?? 30, dir: vec(o.dir || [0, -1, 0]).normalize(), fn: o.fn, inward: !!o.inward, flip: !!o.flip, on: this.enabled, inv: new THREE.Matrix4(), rotM: new THREE.Matrix4(), R: o.shape.R };
    if (f.kind === 'zero') f.g = 0; this.fields.push(f); this.space.fields.push(f); this.poseField(f); return f;
  }
  poseField(f) { f.rotM.multiplyMatrices(this.group.matrixWorld, f.m); f.inv.copy(f.rotM).invert(); f.s = this.group.matrixWorld.getMaxScaleOnAxis(); }
  // Recomputes world pose; called every step for dynamic bodies.
  place() {
    this.group.updateMatrix(); this.group.matrixWorld.multiplyMatrices(this.parent ? this.parent.group.matrixWorld : this.space.root.matrixWorld, this.group.matrix);
    this.moving = false; const a = this.prev.elements, b = this.group.matrixWorld.elements; for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-7) { this.moving = true; break; }
    if (this.moving || !this.placed) { this.step.multiplyMatrices(this.group.matrixWorld, this.inv); this.inv.copy(this.group.matrixWorld).invert(); for (const c of this.colliders) c.pose(); for (const f of this.fields) this.poseField(f); this.placed = true; } else this.step.identity();
    this.prev.copy(this.group.matrixWorld);
  }
  // How fast the body's skin is moving at a world point.
  velocityAt(p, dt, out) { return this.moving ? out.copy(p).applyMatrix4(this.step).sub(p).divideScalar(dt) : out.set(0, 0, 0); }
  toWorld(p, out = V()) { return out.copy(p.isVector3 ? p : t3.set(...p)).applyMatrix4(this.group.matrixWorld); }
  dirToWorld(d, out = V()) { return out.copy(d.isVector3 ? d : t3.set(...d)).transformDirection(this.group.matrixWorld); }
  toLocal(p, out = V()) { return out.copy(p).applyMatrix4(this.inv); }
  setEnabled(v) { this.enabled = v; this.group.visible = v; for (const c of this.colliders) c.on = v; for (const f of this.fields) f.on = v; }
  remove() { if (this.gone) return; this.gone = true; this.setEnabled(false); this.space.drop(this); this.group.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); this.group.removeFromParent(); }
}

export class Collider {
  constructor(body, shape, m, o) { this.body = body; this.shape = shape; this.m = m; this.surface = o.surface || null; this.cam = o.cam !== false; this.on = true; this.inv = new Float64Array(12); this.s = 1; this.c = V(); this.R = shape.R; this.pose(); }
  pose() { m1.multiplyMatrices(this.body.group.matrixWorld, this.m); this.s = m1.getMaxScaleOnAxis(); this.R = this.shape.R * this.s; this.c.setFromMatrixPosition(m1); m1.invert(); const e = m1.elements, i = this.inv; i[0] = e[0]; i[1] = e[4]; i[2] = e[8]; i[3] = e[12]; i[4] = e[1]; i[5] = e[5]; i[6] = e[9]; i[7] = e[13]; i[8] = e[2]; i[9] = e[6]; i[10] = e[10]; i[11] = e[14]; }
  d(x, y, z) { const i = this.inv; return this.shape.d(i[0] * x + i[1] * y + i[2] * z + i[3], i[4] * x + i[5] * y + i[6] * z + i[7], i[8] * x + i[9] * y + i[10] * z + i[11]) * this.s; }
  bound(x, y, z) { const a = x - this.c.x, b = y - this.c.y, c = z - this.c.z; return Math.sqrt(a * a + b * b + c * c) - this.R; }
  normal(x, y, z, out) { const h = 0.004, a = this.d(x + h, y - h, z - h), b = this.d(x - h, y - h, z + h), c = this.d(x - h, y + h, z - h), d = this.d(x + h, y + h, z + h); out.set(a - b - c + d, -a - b + c + d, -a + b - c + d); const l = out.length(); return l > 1e-9 ? out.divideScalar(l) : out.set(0, 1, 0); }
}

export class Space {
  constructor(scene) { this.root = new THREE.Group(); this.root.name = 'space'; scene.add(this.root); this.bodies = []; this.fields = []; this.grid = new Map(); this.dyn = []; this.time = 0; this.dirty = new Set(); this.ready = false; }
  body(o) { const b = new Body(this, o); this.bodies.push(b); return b; }
  register(c) { if (c.body.dynamic) this.dyn.push(c); else this.link(c); }
  link(c) {
    const lo = i => Math.floor((c.c.getComponent(i) - c.R - MARGIN) / CELL), hi = i => Math.floor((c.c.getComponent(i) + c.R + MARGIN) / CELL); c.cells = [];
    for (let x = lo(0); x <= hi(0); x++) for (let y = lo(1); y <= hi(1); y++) for (let z = lo(2); z <= hi(2); z++) { if (c.d((x + .5) * CELL, (y + .5) * CELL, (z + .5) * CELL) > HALF + MARGIN) continue; const k = key(x, y, z); let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(c); c.cells.push(k); }
  }
  drop(b) { if (!this.bodies.includes(b)) return; this.bodies = this.bodies.filter(x => x !== b); /* a new list, because this may happen in the middle of a step */ this.dirty.delete(b); this.fields = this.fields.filter(f => f.body !== b); this.dyn = this.dyn.filter(c => c.body !== b); for (const c of b.colliders) for (const k of c.cells || []) { const a = this.grid.get(k), i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } }
  removeCollider(c) { c.on = false; const at = c.body.colliders.indexOf(c); if (at < 0) return; c.body.colliders.splice(at, 1); const i = this.dyn.indexOf(c); if (i >= 0) this.dyn.splice(i, 1); for (const k of c.cells || []) { const a = this.grid.get(k), j = a.indexOf(c); if (j >= 0) a.splice(j, 1); } }
  finish() { for (const b of this.bodies) b.bake(); this.ready = true; this.step(0); }
  step(dt) { this.time += dt; this.dt = dt; /* how much time the bodies' latest movement took */ if (this.dirty.size) { for (const b of this.dirty) b.bake(); this.dirty.clear(); } for (const b of this.bodies) if (b.dynamic) { if (b.update && dt) b.update(b, this.time, dt); b.place(); } }
  at(x, y, z) { return this.grid.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))) || NONE; }
  // Calls fn(collider, distance) for every solid within `reach` of the point.
  near(p, reach, fn, skip) {
    for (const c of this.at(p.x, p.y, p.z)) { if (!c.on || c.body === skip || c.bound(p.x, p.y, p.z) > reach) continue; const d = c.d(p.x, p.y, p.z); if (d < reach) fn(c, d); }
    for (const c of this.dyn) { if (!c.on || c.body === skip || c.bound(p.x, p.y, p.z) > reach) continue; const d = c.d(p.x, p.y, p.z); if (d < reach) fn(c, d); }
  }
  // Deepest solid touching a ball. Returns { c, d } or null. d is distance from the ball centre to the skin.
  touch(p, r, skip) { let best = null, bd = r; this.near(p, r, (c, d) => { if (d < bd) { bd = d; best = c; } }, skip); return best ? { c: best, d: bd } : null; }
  // Sweeps a ball along a unit direction. Returns { t, point, n, c } or null. o: { skip: Body, cam: true to use camera rules }
  sweep(o, dir, dist, r = 0, opt = {}) {
    const list = new Set(), n = Math.max(1, Math.ceil(dist / (CELL / 2))); for (let i = 0; i <= n; i++) { const t = dist * i / n; for (const c of this.at(o.x + dir.x * t, o.y + dir.y * t, o.z + dir.z * t)) list.add(c); }
    const cand = []; for (const c of [...list, ...this.dyn]) { if (!c.on || c.body === opt.skip || (opt.cam && !c.cam)) continue; t1.copy(c.c).sub(o); const k = Math.max(0, Math.min(dist, t1.dot(dir))); if (t1.addScaledVector(dir, -k).length() < c.R + r) cand.push(c); }
    // Each solid is followed on its own. All together, a ball skimming along a floor takes only tiny steps and gives up long before the wall.
    let far = dist, gap = Infinity, hit = null; for (const c of cand) for (let i = 0, t = 0; i < 160 && t <= far; i++) { const m = c.d(o.x + dir.x * t, o.y + dir.y * t, o.z + dir.z * t) - r; if (m < 0.004) { if (!hit || t < far || m < gap) { far = t; gap = m; hit = c; } break; } t += m; }
    if (!hit) return null; const x = o.x + dir.x * far, y = o.y + dir.y * far, z = o.z + dir.z * far; return { t: far, c: hit, point: V().set(x, y, z), n: hit.normal(x, y, z, V()) };
  }
  // Finds the pull at a point. Writes a unit "down" into out and returns the winning field (or null in open space).
  // `current` gives the field already in charge a small bonus so borders do not flicker.
  gravity(p, out, current = null) {
    let best = null, bs = -Infinity;
    for (const f of this.fields) { if (!f.on) continue; const e = f.inv.elements, x = e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], y = e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], z = e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]; const range = f.range + (f === current ? .5 : 0); if (x * x + y * y + z * z > (f.R + range) ** 2) continue; const d = f.shape.d(x, y, z); if (d > range) continue; const s = f.priority * 1000 - Math.max(d * f.s, f.kind === 'point' || f.kind === 'surface' ? -1 : 0) + (f === current ? .8 : 0); if (s > bs) { bs = s; best = f; } }
    if (!best) return null; const f = best; t2.copy(p).applyMatrix4(f.inv);
    if (f.kind === 'point') out.copy(t2).negate(); else if (f.kind === 'dir') out.copy(f.dir); else if (f.kind === 'axis') { out.set(t2.x, 0, t2.z); if (f.inward) out.negate(); } else if (f.kind === 'fn') f.fn(t2, out); else if (f.kind === 'zero') return f; else { gradient(f.shape, t2.x, t2.y, t2.z, out); if (f.kind === 'surface') out.negate(); }
    out.transformDirection(f.rotM); return f;
  }
  dispose() { this.root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.root.removeFromParent(); }
}
const NONE = [];

// ---- a creature that walks on any surface ----------------------------------
const q1 = new THREE.Quaternion(), n1 = V(), low = V(), high = V(), was = V(), pv = V(), back = V(); // back is stepUp's own: sweep() reuses t1
export class Mover {
  // pos is at the feet. up is the creature's own up. fwd is a unit heading, always square to up.
  // vel is measured relative to whatever it is standing on.
  constructor(space, o = {}) { this.space = space; this.pos = vec(o.pos); this.vel = V(); this.up = new THREE.Vector3(0, 1, 0); this.fwd = new THREE.Vector3(0, 0, 1); this.down = new THREE.Vector3(0, -1, 0); this.r = o.r ?? .4; this.h = o.h ?? 1.7; this.field = null; this.g = 30; this.ground = null; this.groundN = V(); this.wall = null; this.wallN = V(); this.ceil = false; this.grounded = false; this.air = 0; this.lost = 0; this.turn = o.turn ?? 9; this.snap = o.snap ?? .5; this.flipped = false; this.skip = o.skip || null; this.touches = []; }
  mid(out = V()) { return out.copy(this.pos).addScaledVector(this.up, this.h / 2); }
  // Stands the creature upright for the gravity at its position, instantly.
  settle() { const f = this.space.gravity(this.mid(n1), this.down, null); if (f) { this.field = f; this.g = f.g; if (this.flipped && f.flip) this.down.negate(); this.align(1e9, 1); } return this; }
  align(rate, dt, pivot = 0) { // turn `up` toward -down, carrying heading (and, on the ground, momentum) with it
    n1.copy(this.down).negate(); let a = this.up.angleTo(n1); if (a < 1e-4) return; if (a > 3.1) { q1.setFromAxisAngle(this.fwd.clone().cross(this.up).normalize(), Math.min(a, rate * dt)); } else { q1.setFromUnitVectors(this.up, n1); if (rate * dt < 1) { const k = Math.min(1, Math.max(rate * dt, (2.2 * dt) / a)); q1.slerp(IDENT, 1 - k); } }
    if (pivot) this.pos.addScaledVector(this.up, pivot); this.up.applyQuaternion(q1).normalize(); this.fwd.applyQuaternion(q1); if (this.grounded) this.vel.applyQuaternion(q1); this.square(); if (pivot) this.pos.addScaledVector(this.up, -pivot);
  }
  square() { this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)); if (this.fwd.lengthSq() < 1e-6) this.fwd.set(this.up.y, this.up.z, this.up.x).cross(this.up); this.fwd.normalize(); }
  // Turn the heading toward a world direction.
  face(dir, k) { n1.copy(dir).addScaledVector(this.up, -dir.dot(this.up)); if (n1.lengthSq() < 1e-6) return; n1.normalize(); const c = this.fwd.dot(n1); if (c < -.999) this.fwd.addScaledVector(t1.crossVectors(this.up, this.fwd), .05); this.fwd.lerp(n1, Math.min(1, k)); this.square(); }
  climb() { return this.vel.dot(this.up); } // speed along up
  setClimb(v) { this.vel.addScaledVector(this.up, v - this.vel.dot(this.up)); }
  leave(dt = this.space.dt || 1 / 60) { if (this.grounded && this.ground?.body.moving && !this.ground.body.carryAir) this.vel.add(this.ground.body.velocityAt(this.pos, dt, pv)); this.grounded = false; this.ground = null; }
  step(dt) {
    const S = this.space; this.touches.length = 0; this.wall = null; this.ceil = false;
    if (this.grounded && this.ground) { const b = this.ground.body; if (!this.ground.on) this.leave(dt); else if (b.moving) { this.pos.applyMatrix4(b.step); q1.setFromRotationMatrix(m1.extractRotation(b.step)); this.fwd.applyQuaternion(q1); this.up.applyQuaternion(q1); this.vel.applyQuaternion(q1); this.square(); } } else if (this.field?.body.carryAir && this.field.body.moving && this.field.on) { const b = this.field.body; this.pos.applyMatrix4(b.step); q1.setFromRotationMatrix(m1.extractRotation(b.step)); this.fwd.applyQuaternion(q1); this.up.applyQuaternion(q1); this.vel.applyQuaternion(q1); this.square(); }
    const f = S.gravity(this.mid(n1), t3, this.field); if (f) { this.field = f; this.g = f.g; if (f.g) { this.down.copy(t3); if (this.flipped) { if (f.flip) this.down.negate(); else this.flipped = false; } } this.lost = 0; } else { this.lost += dt; this.g = 6; }
    if (this.g) this.align(this.grounded ? 16 : this.turn, dt, this.grounded ? 0 : this.h / 2);
    if (this.floating) { /* the owner drives vel itself */ } else this.vel.addScaledVector(this.down, this.g * dt * (this.gScale ?? 1));
    const n = Math.min(8, Math.max(1, Math.ceil(this.vel.length() * dt / (this.r * .6)))), wasG = this.grounded; was.copy(this.pos); const drop = this.climb(); let floor = null;
    for (let i = 0; i < n; i++) { this.pos.addScaledVector(this.vel, dt / n); floor = this.solve(dt, wasG) || floor; }
    if (floor) { if (!wasG && floor.body.moving && !floor.body.carryAir) { this.vel.sub(floor.body.velocityAt(this.pos, dt, pv)); this.setClimb(Math.max(0, drop - pv.dot(this.up))); /* the fall as felt by the floor, so landing on one that sinks away does not bounce */ } this.ground = floor; this.grounded = true; this.air = 0; }
    else if (wasG && this.climb() <= 1 && (this.snapDown() || this.wrapEdge())) { this.air = 0; }
    else { if (wasG) this.leave(dt); this.grounded = false; this.ground = null; this.air += dt; }
    return this.grounded;
  }
  solve(dt, wasG) {
    const S = this.space, r = this.r; let floor = null;
    for (let it = 0; it < 5; it++) {
      low.copy(this.pos).addScaledVector(this.up, r); let hit = S.touch(low, r, this.skip), hi = false; if (this.h > r * 2.4) { high.copy(this.pos).addScaledVector(this.up, this.h - r); const b = S.touch(high, r, this.skip); if (b && (!hit || b.d < hit.d)) { hit = b; hi = true; } } if (!hit) break;
      const p = hi ? high : low, c = hit.c, depth = r - hit.d; c.normal(p.x, p.y, p.z, n1); const k = n1.dot(this.up); this.touches.push(c);
      if (k > .6 && !hi) { this.pos.addScaledVector(this.up, Math.min(depth / k, r)); if (this.climb() < 0) this.setClimb(0); floor = c; this.groundN.copy(n1); }
      else {
        if (!hi && k > -.2 && wasG && this.stepUp(n1)) { floor = c; continue; }
        this.pos.addScaledVector(n1, depth + .0005); c.body.velocityAt(p, dt, pv); const into = this.vel.dot(n1) - pv.dot(n1); if (into < 0) this.vel.addScaledVector(n1, -into); if (k < -.5) this.ceil = true; else { this.wall = c; this.wallN.copy(n1); }
      }
    }
    return floor;
  }
  stepUp(n) { // hop small ledges while walking into them
    if (this.vel.dot(n) > -.5) return false; const s = .42; back.copy(this.pos); low.copy(this.pos).addScaledVector(this.up, this.r + s).addScaledVector(n, -.12); if (this.space.touch(low, this.r - .02, this.skip)) return false;
    if (this.h > this.r * 2.4) { high.copy(low).addScaledVector(this.up, this.h - this.r * 2); if (this.space.touch(high, this.r - .02, this.skip)) return false; } this.pos.copy(low).addScaledVector(this.up, -this.r); if (this.snapDown(s + .05)) return true; this.pos.copy(back); return false;
  }
  // Ran off a sharp edge of a walk-all-over body: swing round onto the next face instead of flying off.
  wrapEdge() {
    const f = this.field; if (!f || f.kind !== 'surface' || this.flipped) return false; low.copy(this.pos).addScaledVector(this.up, this.r); if (!this.space.gravity(low, t2, f)) return false;
    const h = this.space.sweep(low, t2, this.snap + this.r, this.r - .01, { skip: this.skip }); if (!h) return false; this.down.copy(t2); this.align(1e9, 1); this.pos.copy(h.point).addScaledVector(this.up, -this.r); this.ground = h.c; this.groundN.copy(h.n); this.grounded = true; if (this.climb() < 0) this.setClimb(0); return true;
  }
  snapDown(d = this.snap) { low.copy(this.pos).addScaledVector(this.up, this.r); t2.copy(this.up).negate(); const h = this.space.sweep(low, t2, d, this.r - .01, { skip: this.skip }); if (!h || h.n.dot(this.up) < .55) return false; this.pos.addScaledVector(this.up, -h.t); this.ground = h.c; this.groundN.copy(h.n); this.grounded = true; if (this.climb() < 0) this.setClimb(0); return true; }
}
const IDENT = new THREE.Quaternion();
