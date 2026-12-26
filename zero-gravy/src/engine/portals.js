// Seamless doorways between any two places. Look at one and you see out of the other; walk in and you walk out.
//
//   const door = L.portal({
//     a: { body, pos: [0, 0, -8], rot: [0, 0, 0], w: 2.4, h: 3.2 },   // pos: middle of the threshold, in the body's local space
//     b: { body: other, pos: [40, 5, 0], rot: [0, Math.PI, 0] },     // (leave out `body` for world space). w and h default to a's
//     frame: { color: '#c98a4e', trim: '#e0b252' },                  // true, false, or colours. Each side may have its own `frame`
//   });
//   door.setOn(false);                                               // shut: solid again, with a door drawn on it
//
// Each opening is a flat rectangle. In its own space Y runs up the door, and +Z points OUT into the room you look in
// from, so you enter by walking along -Z and leave along the other side's +Z. rot is Euler radians or a Quaternion.
//   * In a wall: put the opening on the wall's surface. A hole is cut through any solid behind it, for this doorway only.
//   * In a floor: rot [-Math.PI / 2, 0, 0] makes +Z point up. A floor door leading to a ceiling door drops you out of a ceiling.
//   * Different directions of "down" on the two sides are fine: speed, up, heading and the camera all turn with you.
//   * Different sizes are fine (keep w / h the same on both): the hero arrives scaled and eases back to normal size.
//   * A moving body carries its opening along.
// More options: upright (true for an ordinary door, false for a hatch in a floor; worked out from the gravity in front if left out),
//  range (how far away the live view is drawn, 45), tint (colour of the haze shown when it is not live),
// cam: false (no camera rule near the door) or a rule such as { pitch, dist }, onPass(side, hero), one side `on: false` to start shut,
//  vanish: true (draws nothing at all while it is shut, so that two doorways can share one opening and take turns).
// At most two live views (three on the best graphics setting) are drawn per frame, biggest on screen first; others show haze.
// A doorway seen through a doorway is drawn too if there is a view to spare. Nothing else is needed: bolts, creatures, the goose and the camera pass through by themselves.
import * as THREE from '../../vendor/three.module.min.js';
import { Body, quat } from './space.js';
import { box } from './sdf.js';
import { clock, lit } from './materials.js';

const V = () => new THREE.Vector3(), M4 = () => new THREE.Matrix4(), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const a = V(), b = V(), c = V(), n = V(), m = M4(), inv = M4(), q = new THREE.Quaternion(), plane = new THREE.Vector4(), corner = new THREE.Vector4(), HALF_TURN = M4().makeRotationY(Math.PI), ONE = new THREE.Vector3(1, 1, 1);
const DEEP = 1.3, AHEAD = 1.5, SMALL = .03, VIEWS = 2; // how far a doorway cuts into the wall, and into the air in front of it

// The picture in the doorway: the other room's image at the same place on the screen, or a haze when there is none.
const SURFACE = {
  vertexShader: 'varying vec4 vClip; varying vec3 vPos; void main(){ vPos = position; vClip = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = vClip; }',
  fragmentShader: `varying vec4 vClip; varying vec3 vPos; uniform sampler2D view; uniform float live, shut, time; uniform vec3 tint; uniform vec2 size;
    void main(){
      vec2 p = vPos.xy / size; float edge = min(1. - abs(p.x) * 2., 1. - abs(p.y) * 2.);
      float swirl = .5 + .5 * sin(length(p) * 16. - time * 1.4 + atan(p.y, p.x) * 2.); vec3 haze = tint * (.22 + .5 * smoothstep(0., 1., edge) + .1 * swirl);
      vec2 panel = abs(fract(vec2(p.x + .5, (p.y + .5) * 2.) ) - .5) * 2.; float groove = smoothstep(.74, .78, max(panel.x, panel.y)) - smoothstep(.8, .84, max(panel.x, panel.y)); vec3 door = tint * (.5 - groove * .25); door = mix(door, vec3(.95, .7, .25), smoothstep(.02, .015, length((p - vec2(.38, -.04)) * vec2(size.x / size.y, 1.)) - .012));
      vec3 col = mix(haze, texture2D(view, vClip.xy / vClip.w * .5 + .5).rgb, live); gl_FragColor = vec4(mix(col, door, shut), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

// One opening.
class Side {
  get open() { return this.door.on && this.on; } // may somebody go in on this side?
  constructor(o, body) {
    this.body = body; this.w = o.w; this.h = o.h; this.on = o.on !== false; this.local = M4().compose(new THREE.Vector3(...(o.pos?.isVector3 ? o.pos.toArray() : o.pos || [0, 0, 0])), quat(o.rot), ONE);
    this.world = M4(); this.inv = M4(); this.turn = new THREE.Quaternion(); this.through = M4(); this.k = 1; this.mid = V(); this.score = 0; this.out = null; // out: the other side
  }
  place() { this.world.multiplyMatrices(this.body.group.matrixWorld, this.local); this.inv.copy(this.world).invert(); this.mid.set(0, this.h / 2, 0).applyMatrix4(this.world); }
  link() { this.k = this.out.h / this.h; m.makeScale(this.k, this.k, this.k); this.through.copy(this.out.world).multiply(HALF_TURN).multiply(m).multiply(this.inv); this.turn.setFromRotationMatrix(m.extractRotation(this.through)); }
  // Distance to the space cut out of the wall behind the opening (negative inside). `under` cuts a little below the
  // threshold too, so that feet standing exactly on the floor do not catch on the wall.
  hole(x, y, z, under) {
    const e = this.inv.elements, X = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) - this.w / 2, H = (this.h + under) / 2, Y = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13] - H + under) - H, z0 = e[2] * x + e[6] * y + e[10] * z + e[14], Z = Math.max(-z0 - DEEP, z0 - AHEAD); // it reaches a little way into the room, but never as far as the wall opposite
    const u = X > 0 ? X : 0, v = Y > 0 ? Y : 0, w = Z > 0 ? Z : 0; return Math.sqrt(u * u + v * v + w * w) + Math.min(Math.max(X, Y, Z), 0);
  }
  // Where a path from p to s goes in through the front: 0..1, or -1 if it does not.
  crossing(p, s, slack = .15) {
    a.copy(p).applyMatrix4(this.inv); b.copy(s).applyMatrix4(this.inv); if (a.z < 0 || b.z >= 0) return -1; const t = a.z / (a.z - b.z), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    return Math.abs(x) < this.w / 2 + slack && y > -slack && y < this.h + slack ? t : -1;
  }
  // True in the shallow pocket just behind the opening, which really belongs to the other room.
  pocket(p) { a.copy(p).applyMatrix4(this.inv); return a.z < 0 && a.z > -DEEP && Math.abs(a.x) < this.w / 2 + .3 && a.y > -.3 && a.y < this.h + .3; }
}

// Copies of the meshes of something that is half way through a door, shown at the far side.
class Ghost {
  constructor(scene) { this.root = new THREE.Group(); this.root.name = 'portal ghost'; scene.add(this.root); this.pool = []; }
  show(src, M) {
    let i = 0; src.updateMatrixWorld(true); src.traverseVisible(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return; let g = this.pool[i]; if (!g) { g = new THREE.Mesh(); g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false; this.pool.push(g); this.root.add(g); }
      g.geometry = o.geometry; g.material = o.material; g.castShadow = false; /* a hero is over a hundred small parts, and half a hero throws no shadow worth drawing them all again for */ g.receiveShadow = o.receiveShadow; g.renderOrder = o.renderOrder; g.matrixWorld.multiplyMatrices(M, o.matrixWorld); g.visible = true; i++;
    }); for (; i < this.pool.length; i++) this.pool[i].visible = false;
  }
  hide() { for (const g of this.pool) g.visible = false; }
}

export class Portals {
  constructor(G) {
    this.G = G; this.space = G.space; this.view = G.view; this.sides = []; this.links = []; this.seen = new WeakMap(); this.ready = false; this.zoom = null; this.main = M4(); // main: from the hero's room to the camera's room
    this.eyes = []; this.targets = []; this.blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.blank.needsUpdate = true;
    this.hero = new Ghost(G.scene); this.pet = new Ghost(G.scene); this.keep = { pos: V(), quat: new THREE.Quaternion(), scale: V(), sun: V(), aim: V(), hemi: V(), up: V(), side: V(), sky: M4(), shade: V() };
    this.patchSweep(); G.ticks.push(dt => this.tick(dt)); this.before = () => this.draw(); this.after = () => this.restore(); this.view.before.push(this.before); this.view.after.push(this.after);
  }
  add(o) {
    const wall = o.a, make = s => { const body = s.body || new Body(this.space, {}); if (!s.body) this.space.bodies.push(body); return new Side({ w: wall.w ?? 2.4, h: wall.h ?? 3.2, ...s }, body); }, A = make(o.a), B = make(o.b), door = { a: A, b: B, on: o.on !== false, onPass: o.onPass, cam: o.cam, upright: o.upright, vanish: !!o.vanish, range: o.range ?? 45 };
    A.out = B; B.out = A; door.setOn = v => { door.on = v; };
    for (const [s, from] of [[A, o.a], [B, o.b]]) {
      s.door = door; s.tint = new THREE.Color(from.tint || o.tint || '#f0c890'); s.place(); this.surface(s); const f = from.frame ?? o.frame; if (f) frame(s, f === true ? {} : f);
      s.sill = s.body.add(box(s.w + .5, .3, 1.1, .02), { ...at(s, 0, -.15, -.5), visible: false, cam: false }); // a sill to stand on while half way through
      if (o.cam !== false) this.G.views.unshift(s.rule = { shape: box(s.w + 3, s.h + 4, 7, .1), m: M4().makeTranslation(0, -s.h / 2, -3.2).multiply(s.inv), o: { dist: Math.min(7, s.h * 2.2), pitch: .14, ...o.cam } });
    }
    A.link(); B.link(); this.sides.push(A, B); this.links.push(door); return door;
  }
  surface(s) {
    const mat = new THREE.ShaderMaterial({ ...SURFACE, side: THREE.DoubleSide, uniforms: { view: { value: this.blank }, live: { value: 0 }, shut: { value: 0 }, time: clock, tint: { value: s.tint }, size: { value: new THREE.Vector2(s.w, s.h) } } });
    // A shallow box rather than a flat card, so the picture still fills the screen while the camera slips through it.
    s.mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w - .01, s.h - .01, .3), mat); s.mesh.position.set(0, s.h / 2, -.13).applyMatrix4(s.local); s.mesh.quaternion.setFromRotationMatrix(s.local); s.body.group.add(s.mesh);
  }
  // Is this solid in the way of someone walking in?
  fills(k, s) { const whole = k.whole || k.d.bind(k); /* as it was before any doorway was cut */ for (const z of [-.04, -.35, -.8]) for (const x of [-.45, -.2, 0, .2, .45]) for (const y of [.04, .3, .6, .96]) { b.set(x * s.w, y * s.h, z).applyMatrix4(s.world); if (whole(b.x, b.y, b.z) < .1) return true; } return false; }
  // Opens the solids behind each doorway. Done late, so walls may be added after the portal.
  carve() {
    this.ready = true; for (const s of this.sides) {
      const reach = Math.hypot(s.w, s.h) + DEEP, f = this.space.gravity(a.set(0, .8, .6).applyMatrix4(s.world), b), upright = s.door.upright ?? (f?.g && b.dot(c.set(0, 1, 0).transformDirection(s.world)) < -.7), floor = a.set(0, -.12, .4).applyMatrix4(s.world).clone(); if (s.rule && !upright) Object.assign(s.rule.o, { pitch: 1.38, dist: 6.5 }, s.door.cam); // look straight down into a door in the floor
      for (const B of this.space.bodies) { if (B.dynamic && B !== s.body) continue; for (const k of B.colliders) {
        if (k === s.sill || k.bound(s.mid.x, s.mid.y, s.mid.z) > reach || !this.fills(k, s)) continue; const raw = k.d.bind(k); k.whole ||= raw; const under = upright && k.d(floor.x, floor.y, floor.z) > 0 ? .6 : 0; k.d = (x, y, z) => (s.open ? Math.max(raw(x, y, z), -s.hole(x, y, z, under)) : raw(x, y, z));
      } }
    }
  }

  // ---- moving things through ---------------------------------------------------
  tick(dt) {
    if (!this.ready) this.carve(); for (const d of this.links) if (d.a.body.dynamic || d.b.body.dynamic) { d.a.place(); d.b.place(); d.a.link(); d.b.link(); }
    const G = this.G, p = G.p; if (!p) return; const goose = G.goose || p.goose;
    const s = this.crossed(p, a.copy(p.pos).addScaledVector(p.up, p.h / 2)); if (s && p.mode !== 'fly' && !p.dead) this.pass(s, p);
    for (const o of G.actors) if (o !== goose && !o.on && !o.dead) this.carry(o); if (goose?.pos) this.carry(goose); for (const o of p.tools?.bolts || []) if (o.on) this.carry(o); else this.seen.delete(o);
    if (this.zoom) { const z = this.zoom, k = 1 - Math.exp(-3.2 * dt); z.hero += (1 - z.hero) * k; const cam = z.cam; z.cam += (1 - z.cam) * k; G.cam.zoom *= z.cam / cam; p.model.root.scale.setScalar(z.hero); if (Math.abs(z.hero - 1) < .003) { p.model.root.scale.setScalar(1); G.cam.zoom /= z.cam; this.zoom = null; } }
  }
  // Remembers where a thing was last step and returns the side it has just gone in through.
  crossed(o, at) {
    const old = this.seen.get(o); if (!old) { this.seen.set(o, at.clone()); return null; } const from = c.copy(old), to = n.copy(at); old.copy(at); if (from.distanceToSquared(to) > 9) return null;
    for (const s of this.sides) if (s.open && s.mid.distanceToSquared(to) < (s.h + s.w + 3) ** 2 && s.crossing(from, to) >= 0) return s; return null;
  }
  // Creatures, bolts, thrown things: anything with a `pos`.
  carry(o) {
    const s = this.crossed(o, a.copy(o.pos).addScaledVector(o.up || ONE, o.body?.h ? o.body.h / 2 : 0)); if (!s) return; const w = o.body?.pos ? o.body : null; this.move(s, new Set([o.pos, w?.pos]), new Set([o.vel, o.dir, o.up, w?.vel, w?.up, w?.fwd, w?.down])); if (w) { w.field = null; w.ground = null; } o.field = null; o.target = o.target?.isVector3 || o.target?.pos ? null : o.target;
    this.seen.get(o).copy(a.copy(o.pos).addScaledVector(o.up || ONE, w ? w.h / 2 : 0));
  }
  move(s, points, dirs) { for (const v of points) if (v?.isVector3) v.applyMatrix4(s.through); for (const v of dirs) if (v?.isVector3) v.applyQuaternion(s.turn); }
  pass(s, p) {
    const G = this.G, rig = G.cam, view = this.view, feet = Math.abs(b.set(0, 1, 0).transformDirection(s.world).dot(p.up)) > .7; if (!feet) p.pos.addScaledVector(p.up, p.h / 2);
    this.move(s, [p.pos, rig.focus, rig.pos, view.sun.position, view.sun.target.position], [p.vel, p.up, p.fwd, p.down, p.groundN, p.wallN, rig.up, rig.f, view.sunDir, view.hemi.position, view.up, view.side]);
    this.G.scene.environmentRotation?.setFromRotationMatrix(m.extractRotation(s.through).multiply(inv.makeRotationFromEuler(this.G.scene.environmentRotation)));
    if (!feet) p.pos.addScaledVector(p.up, -p.h / 2); p.look.premultiply(s.turn); p.field = null; p.ground = null; p.lost = 0; rig.carry?.(s.through, s.turn, s.k); this.seen.get(p).copy(p.pos).addScaledVector(p.up, p.h / 2);
    rig.cam.position.applyMatrix4(s.through); rig.cam.quaternion.premultiply(s.turn);
    if (Math.abs(s.k - 1) > .02) { rig.zoom *= s.k; rig.room *= s.k; const z = this.zoom ||= { hero: 1, cam: 1 }; z.hero *= s.k; z.cam *= s.k; p.model.root.scale.setScalar(z.hero); }
    p.model.root.position.copy(p.pos); p.model.root.quaternion.copy(p.look); s.door.onPass?.(s === s.door.a ? 'a' : 'b', p); G.emit('portal', p.pos);
  }
  // The camera's collision ray carries on into the next room when it leaves through a doorway, up to three doors deep.
  patchSweep() {
    const S = this.space, raw = S.sweep.bind(S), at = V(), way = V(), end = V(); S.sweep = (o, dir, dist, r = 0, opt = {}) => {
      if (!opt.cam) return raw(o, dir, dist, r, opt); at.copy(o); way.copy(dir); let done = 0, left = dist, k = 1, from = null; // k: size of this room compared with the first
      for (let hop = 0; hop < 4; hop++) {
        let side = null, t0 = 0, hit = null; if (!hop) for (const s of this.sides) if (s.open && s.pocket(at)) { side = s; break; }
        if (!side) { hit = raw(at, way, left, r * Math.min(1, k), opt); end.copy(at).addScaledVector(way, left); let far = (hit ? hit.t + r : left) / left; for (const s of this.sides) { if (!s.open || s === from || hop === 3 || s.mid.distanceToSquared(at) > (left + s.h + s.w) ** 2) continue; const t = s.crossing(at, end, -.1); if (t >= 0 && t < far) { side = s; far = t; } } t0 = side ? far * left : 0; }
        if (!side) { if (!hit) return null; hit.t = done + hit.t / k; return hit; }
        at.addScaledVector(way, t0 + .01).applyMatrix4(side.through); way.applyQuaternion(side.turn); done += t0 / k; left = (left - t0) * side.k; k *= side.k; from = side.out; if (left <= .02) return null;
      } return null;
    };
  }

  // Is there an open doorway between these two points?
  parted(from, to) { for (const s of this.sides) if (s.open && (s.pocket(from) || s.crossing(from, to, .2) >= 0)) return true; return false; }

  // ---- drawing -------------------------------------------------------------------
  // Which doorways can be seen from a camera, best first.
  visible(cam, skip, first, via) {
    const list = [], eye = V().setFromMatrixPosition(cam.matrixWorld), from = !via && this.G.cam.through ? this.G.p.heart(V()) : eye; // a camera looking in through a dissolved wall sees what the hero could
    for (const s of this.sides) {
      if (s === skip || !s.open || !s.body.enabled || !s.out.body.group.visible) continue; const d = eye.distanceTo(s.mid); if (d > s.door.range && s !== first) continue; a.copy(eye).applyMatrix4(s.inv); if (a.z < -.05 && s !== first) continue; const area = this.bounds(s, cam); if (area < .0004 && s !== first) continue;
      if (s !== first && d > 3 && !this.clear(from, s, via)) continue; s.score = s === first ? 1e9 : area; s.fade = s === first ? 1 : clamp((s.door.range - d) / (s.door.range * .25), 0, 1); list.push(s);
    } return list.sort((x, y) => y.score - x.score);
  }
  // Is any part of the opening in plain sight? If the view comes in `via` a door, only the stretch beyond that door counts.
  clear(from, s, via) { for (const [x, y] of SPOTS) { b.set(x * s.w, y * s.h, .12).applyMatrix4(s.world); let eye = from; if (via) { a.copy(from).applyMatrix4(via.inv); n.copy(b).applyMatrix4(via.inv); const t = a.z < 0 ? (.05 - a.z) / Math.max(1e-6, n.z - a.z) : 0; if (t > 1 || Math.abs(a.x + (n.x - a.x) * t) > via.w / 2 || Math.abs(a.y + (n.y - a.y) * t - via.h / 2) > via.h / 2) continue; eye = entry.copy(from).lerp(b, t); } const d = c.copy(b).sub(eye).length(); if (!this.space.sweep(eye, c.divideScalar(d), d, 0)) return true; } return false; }
  paint(s, target) { const u = s.mesh.material.uniforms; u.view.value = target ? target.texture : this.blank; u.live.value = target ? s.fade : 0; u.shut.value = s.open ? 0 : 1; s.mesh.visible = s.open || !s.door.vanish; }
  target(i) {
    const t = this.targets[i] ||= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.view.post.main?.samples ?? 4 }), main = this.view.post.main; this.view.r.getDrawingBufferSize(size); const w = this.view.post.on && main ? main.width : size.x, h = this.view.post.on && main ? main.height : size.y; if (t.width !== w || t.height !== h) t.setSize(w, h); return t;
  }
  // The part of the screen a doorway covers, as x0, y0, x1, y1 in -1..1. Returns its area, 0 if it is not on screen at all.
  bounds(s, cam) {
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(s.world); let x0 = 1, y0 = 1, x1 = -1, y1 = -1, behind = 0; for (let i = 0; i < 8; i++) { corner.set((i & 1 ? .5 : -.5) * s.w, i & 2 ? s.h : 0, i & 4 ? .03 : -.3, 1).applyMatrix4(m); if (corner.w < .12) { behind++; continue; } const x = corner.x / corner.w, y = corner.y / corner.w; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (behind === 8) return 0; if (behind) { x0 = y0 = -1; x1 = y1 = 1; } rect[0] = clamp(x0, -1, 1); rect[1] = clamp(y0, -1, 1); rect[2] = clamp(x1, -1, 1); rect[3] = clamp(y1, -1, 1); return Math.max(0, rect[2] - rect[0]) * Math.max(0, rect[3] - rect[1]);
  }
  // Only that part is drawn.
  fit(t, s, cam) { this.bounds(s, cam); const X = Math.floor((rect[0] * .5 + .5) * t.width) - 2, Y = Math.floor((rect[1] * .5 + .5) * t.height) - 2; t.scissor.set(Math.max(0, X), Math.max(0, Y), Math.ceil((rect[2] * .5 + .5) * t.width) - X + 2, Math.ceil((rect[3] * .5 + .5) * t.height) - Y + 2); t.scissorTest = true; }
  // Points the spare camera out of the far side of `s`, as seen by `cam`, hiding everything behind that door.
  aim(s, world, projection, out) {
    out.matrixWorld.multiplyMatrices(s.through, world); out.matrixWorldInverse.copy(out.matrixWorld).invert(); out.projectionMatrix.copy(projection); const E = s.out;
    a.setFromMatrixPosition(out.matrixWorld).applyMatrix4(E.inv); if (a.z > -.25 * s.k) { out.projectionMatrixInverse.copy(out.projectionMatrix).invert(); return out; } // almost in the doorway: an ordinary near plane is right
    n.set(0, 0, 1).transformDirection(E.world); b.set(0, 0, -.02).applyMatrix4(E.world).applyMatrix4(out.matrixWorldInverse); m.copy(out.matrixWorldInverse); n.transformDirection(m); plane.set(n.x, n.y, n.z, -b.dot(n));
    const P = out.projectionMatrix.elements, x = (Math.sign(plane.x) + P[8]) / P[0], y = (Math.sign(plane.y) + P[9]) / P[5], w = (1 + P[10]) / P[14], k = 2 / (plane.x * x + plane.y * y - plane.z + plane.w * w); P[2] = plane.x * k; P[6] = plane.y * k; P[10] = plane.z * k + 1; P[14] = plane.w * k; out.projectionMatrixInverse.copy(out.projectionMatrix).invert(); return out;
  }
  // Light belongs to the hero's room; T carries it to the room being drawn, so a room looks the same from both sides of a door.
  light(T, cam) {
    const v = this.view, k = this.keep, C = v.sun.shadow.camera; v.sun.position.copy(k.sun).applyMatrix4(T); v.sun.target.position.copy(k.aim).applyMatrix4(T); v.hemi.position.copy(k.hemi).transformDirection(T); C.up.copy(k.shade).transformDirection(T); v.up?.copy(k.up).transformDirection(T);
    this.G.scene.environmentRotation.setFromRotationMatrix(m.extractRotation(T).multiply(k.sky)); lit.upView.value.copy(k.up).transformDirection(T).transformDirection(cam.matrixWorldInverse); v.r.shadowMap.needsUpdate = true;
  }
  // Hides the scenery that cannot be seen through the opening from here (plus a margin, for its shadows). Returns what it hid.
  narrow(s, cam) {
    const E = s.out, off = this.off ||= [], eye = entry.setFromMatrixPosition(cam.matrixWorld); off.length = 0; a.copy(eye).applyMatrix4(E.inv); if (a.z > -.6) return off; // in the doorway itself everything shows
    CORNERS.forEach(([x, y], i) => rim[i].set(x * E.w, y * E.h, 0).applyMatrix4(E.world).sub(eye)); c.copy(E.mid).sub(eye); for (let i = 0; i < 4; i++) { edges[i].crossVectors(rim[i], rim[(i + 1) % 4]).normalize(); if (edges[i].dot(c) < 0) edges[i].negate(); }
    for (const b of this.space.bodies) if (b.group.visible) for (const k of b.baked) { const S = k.geometry.boundingSphere; if (!k.visible || !S) continue; a.copy(S.center).applyMatrix4(b.group.matrixWorld).sub(eye); if (edges.some(e => e.dot(a) < -S.radius * b.group.scale.x - 5)) { k.visible = false; off.push(k); } } return off;
  }
  shoot(s, cam, T, t) { const r = this.view.r, was = s.out.mesh.visible, off = this.narrow(s, cam); s.out.mesh.visible = false; this.light(T, cam); r.setRenderTarget(t); r.render(this.G.scene, cam); s.out.mesh.visible = was; for (const k of off) k.visible = true; }
  draw() {
    const G = this.G, view = this.view; if (G.space !== this.space) return this.dispose(); const p = G.p, cam = view.cam, k = this.keep; if (!p || !this.ready) return; cam.updateMatrixWorld();
    k.pos.copy(cam.position); k.quat.copy(cam.quaternion); k.scale.copy(cam.scale); k.sun.copy(view.sun.position); k.aim.copy(view.sun.target.position); k.hemi.copy(view.hemi.position); k.shade.copy(view.sun.shadow.camera.up); if (view.up) k.up.copy(view.up); k.sky.makeRotationFromEuler(G.scene.environmentRotation); this.dirty = true; view.blobs?.flush();
    this.ghosts(p); const first = this.straddle(p, cam); for (const s of this.sides) this.paint(s, null);
    this.used = 0; const list = this.visible(cam, null, first).slice(0, VIEWS); this.spare = VIEWS + (view.tier > 1 ? 1 : 0) - list.length;
    const shots = list.map(s => [this.look(s, cam, this.main, 0), s.fade]); list.forEach((s, i) => { s.fade = shots[i][1]; this.paint(s, shots[i][0]); });
    this.light(this.main, cam);
  }
  // Draws what a camera sees through one doorway, with any doors in that view drawn first while there are views to spare.
  look(s, cam, T, depth) {
    const t = this.target(this.used++), C = this.eyes[depth] ||= Object.assign(new THREE.PerspectiveCamera(), { matrixAutoUpdate: false, matrixWorldAutoUpdate: false }), T1 = M4().multiplyMatrices(s.through, T), fade = s.fade; this.aim(s, cam.matrixWorld, this.view.cam.projectionMatrix, C);
    let inner = this.spare > 0 ? this.visible(C, s.out, null, s.out)[0] : null; if (inner?.score < SMALL) inner = null; /* a door that small, seen through a door, can stay hazy */ if (inner) { this.spare--; const pic = this.look(inner, C, T1, depth + 1); this.paint(inner, pic); }
    this.fit(t, s, cam); this.shoot(s, C, T1, t); if (inner) this.paint(inner, null); s.fade = fade; return t;
  }
  // While the hero is through a door and the camera is not (or the other way round), the picture is taken from the camera's own room.
  straddle(p, cam) {
    this.main.identity(); if (p.dead || G_shot(this.G)) return null; const from = [V().copy(p.pos).addScaledVector(p.up, p.h * .55), this.G.cam.focus.clone()]; let last = null;
    for (let hop = 0; hop < 3; hop++) {
      let side = null, best = 2, who = null; for (const s of this.sides) { if (!s.open || s === last) continue; for (const f of from) { const t = s.crossing(f, cam.position, .2); if (t >= 0 && t < best) { best = t; side = s; who = f; } } } if (!side) break;
      const gate = V().copy(who).lerp(cam.position, best).applyMatrix4(side.through).addScaledVector(n.set(0, 0, 1).transformDirection(side.out.world), .01); from.length = 0; from.push(gate);
      m.multiplyMatrices(side.through, cam.matrixWorld); m.decompose(cam.position, cam.quaternion, cam.scale); cam.updateMatrixWorld(); this.main.premultiply(side.through); last = side.out;
    } return last;
  }
  ghosts(p) {
    if (G_shot(this.G)) { this.hero.hide(); this.pet.hide(); return; } // a camera shot looks from somewhere else entirely
    const near = o => { a.copy(o.pos).addScaledVector(o.up, .8); for (const s of this.sides) { if (!s.open) continue; b.copy(a).applyMatrix4(s.inv); if (Math.abs(b.z) < 1.3 && Math.abs(b.x) < s.w / 2 + .6 && b.y > -1 && b.y < s.h + 1) return s; } return null; }, s = !p.dead && near(p); if (s) this.hero.show(p.model.root, s.through); else this.hero.hide();
    const g = this.G.goose || p.goose, gs = g?.pos && g.root && near({ pos: g.pos, up: g.up || p.up }); if (gs) this.pet.show(g.root, gs.through); else this.pet.hide();
  }
  restore() { if (!this.dirty) return; this.dirty = false; const v = this.view, k = this.keep; v.cam.position.copy(k.pos); v.cam.quaternion.copy(k.quat); v.cam.scale.copy(k.scale); v.cam.updateMatrixWorld(); v.sun.position.copy(k.sun); v.sun.target.position.copy(k.aim); v.hemi.position.copy(k.hemi); v.sun.shadow.camera.up.copy(k.shade); v.up?.copy(k.up); this.G.scene.environmentRotation.setFromRotationMatrix(k.sky); }
  dispose() { const cut = (l, f) => { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); }; cut(this.view.before, this.before); cut(this.view.after, this.after); for (const t of this.targets) t?.dispose(); this.blank.dispose(); for (const s of this.sides) s.mesh.material.dispose(); this.hero.root.removeFromParent(); this.pet.root.removeFromParent(); }
}
const CORNERS = [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]], rim = [V(), V(), V(), V()], edges = [V(), V(), V(), V()], rect = [0, 0, 0, 0], size = new THREE.Vector2(), entry = new THREE.Vector3(), SPOTS = [[0, .5], [-.4, .15], [.4, .15], [-.4, .85], [.4, .85]], G_shot = G => G.cam.shot && !(G.cam.shot.t < .02);

// A pose for a part given in the opening's own space.
function at(s, x, y, z, turn = null) { const p = new THREE.Vector3(x, y, z).applyMatrix4(s.local), r = new THREE.Quaternion().setFromRotationMatrix(s.local); if (turn) r.multiply(turn); return { pos: p, rot: r }; }
// A plain solid door frame. Levels may leave it out and build their own around the opening.
export function frame(s, o = {}) {
  const t = o.size ?? .28, d = o.depth ?? .5, mat = o.mat || 'wood', color = o.color || '#9a5f3c', trim = o.trim || '#e8b84e', { w, h, body } = s, y = o.floor ? 0 : t;
  for (const x of [-1, 1]) { body.add(box(t, h + t, d, .06), { ...at(s, x * (w + t) / 2, (h + t) / 2, 0), color, mat }); body.deco(box(t * .4, h, .06, .02), { ...at(s, x * (w / 2 + t * .3), h / 2, d / 2 + .02), color: trim, mat: 'brass' }); }
  body.add(box(w + t * 2.6, t, d + .12, .08), { ...at(s, 0, h + t / 2, 0), color, mat }); body.deco(box(w + t * 2.6, t * .3, .06, .02), { ...at(s, 0, h + t * .5, d / 2 + .08), color: trim, mat: 'brass' });
  if (o.floor) body.add(box(w + t * 2.6, t, d + .12, .08), { ...at(s, 0, -t / 2, 0), color, mat });
}

// Called by the level builder.
export function addPortal(G, o) { return (G.space.portals ||= new Portals(G)).add(o); }
