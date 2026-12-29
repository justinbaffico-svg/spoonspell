// Renderer, lights that follow the hero's idea of up, sky, lamps, contact shadows, and the final image.
//
// What a level can set in `look` (everything is optional):
//   sky, nebula, stars, axis, horizon, band, moon   see sky.js
//   fog: [color, near, far]       default: a gentle haze in the middle sky colour; false for none
//   hemi: [above, below, k]       soft light from the hero's up and down, k about 1.3
//   sun: [color, k]               key light, k about 2.6
//   rim: color, rimK: 1           edge light
//   fill: [color, k]              light from the viewer's side that keeps far sides readable
//   slant: .6                     how far the key light leans (0 straight down, 1 about 45 degrees)
//   roof: metres                  things higher than this above the hero cast no shadow. For rooms with ceilings.
//   shadow: metres                half-width of the shadowed area around the hero, default 24
//   reflect: 1                    strength of reflections
//   grade: { ... }                see post.js
import * as THREE from '../../vendor/three.module.min.js';
import { HAND } from './input.js';
import { rim, clock, lit } from './materials.js';
import { Post } from './post.js';
import { Sky } from './sky.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), ease = (rate, dt) => 1 - Math.exp(-rate * dt), toVec = p => (p?.isVector3 ? p.clone() : new THREE.Vector3(...(p || [0, 0, 0])));

// ---- lamps ---------------------------------------------------------------------
// Register as many as you like; the few nearest to the hero shine for real, fading in and out so nothing pops.
//   const l = lamps.add({ pos: [x, y, z], body, color: '#ffc37a', radius: 9, power: 1, flicker: 0, halo: 1 })
// With `body`, pos is in that body's local space and the lamp rides along. l.power can change; l.remove() ends it.
const SLOTS = 4;
export class Lamps {
  constructor() {
    this.list = []; this.lights = Array.from({ length: SLOTS }, () => { const l = new THREE.PointLight('#fff', 0, 10, 1.6); l.visible = false; l.userData.lamp = null; return l; });
    const g = this.g = new THREE.BufferGeometry(); this.cap = 160; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.cap * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.cap * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(this.cap), 1)); g.setDrawRange(0, 0);
    this.halo = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float h; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); float z = -p.z; c = color * smoothstep(.6, 3., z); p.z += min(size * .35, z * .4); gl_Position = projectionMatrix * p; gl_PointSize = min(size * h / max(.5, z), 500.); }', fragmentShader: 'varying vec3 c; void main(){ float r = length(gl_PointCoord - .5) * 2., k = max(0., 1. - r); gl_FragColor = vec4(c * (k * k * .16 + pow(k, 6.) * .3), 1.); }' })); this.halo.frustumCulled = false; this.halo.renderOrder = 5;
  }
  add(o = {}) { const l = { local: toVec(o.pos), body: o.body || null, p: toVec(o.pos), color: new THREE.Color(o.color || '#ffc37a'), radius: o.radius ?? 9, power: o.power ?? 1, flicker: o.flicker || 0, halo: o.halo ?? 1, seed: Math.random() * 99, now: 1, slot: null, remove: () => { const i = this.list.indexOf(l); if (i >= 0) this.list.splice(i, 1); l.gone = true; } }; if (l.body) l.p.copy(l.local).applyMatrix4(l.body.group.matrixWorld); this.list.push(l); for (const x of this.lights) x.visible = true; return l; }
  clear() { this.list.length = 0; for (const l of this.lights) { l.visible = false; l.intensity = 0; l.userData.lamp = null; } this.g.setDrawRange(0, 0); }
  update(at, dt) {
    if (!this.list.length && !this.lights[0].visible) return; const P = this.g.attributes.position, K = this.g.attributes.color, S = this.g.attributes.size; let n = 0;
    for (const l of this.list) { if (l.body) { if (l.body.enabled === false) { l.near = 1e9; continue; } if (l.body.dynamic) l.p.copy(l.local).applyMatrix4(l.body.group.matrixWorld); } l.near = l.p.distanceTo(at) - l.radius * .6 - (l.slot ? 2.5 : 0); const t = clock.value + l.seed; l.now = l.power * (1 - l.flicker * (.5 + .3 * Math.sin(t * 11.3) + .2 * Math.sin(t * 23.7))); if (l.halo && n < this.cap) { P.setXYZ(n, l.p.x, l.p.y, l.p.z); const k = l.now * l.halo; K.setXYZ(n, l.color.r * k, l.color.g * k, l.color.b * k); S.setX(n, l.radius * .55); n++; } }
    this.g.setDrawRange(0, n); P.needsUpdate = K.needsUpdate = S.needsUpdate = true;
    // Pick the nearest without sorting the list or making garbage.
    for (const l of this.list) l.pick = false; for (let i = 0; i < SLOTS; i++) { let best = null; for (const l of this.list) if (!l.pick && l.near < 40 && (!best || l.near < best.near)) best = l; if (best) best.pick = true; }
    for (const x of this.lights) { const l = x.userData.lamp; if (l && (l.gone || !l.pick)) { x.intensity *= Math.exp(-7 * dt); if (x.intensity < .05) { x.intensity = 0; l.slot = null; x.userData.lamp = null; } } }
    for (const l of this.list) if (l.pick && !l.slot) { const x = this.lights.find(x => !x.userData.lamp); if (x) { x.userData.lamp = l; l.slot = x; x.intensity = 0; } }
    for (const x of this.lights) { const l = x.userData.lamp; if (!l) continue; x.position.copy(l.p); x.color.copy(l.color); x.distance = l.radius * 1.7; if (l.pick && !l.gone) x.intensity += (l.now * l.radius * 6 - x.intensity) * ease(6, dt); }
  }
}
export const lamps = new Lamps();

// ---- soft round shadows straight below things ---------------------------------------
class Blobs {
  constructor(scene) {
    this.cap = 64; const g = new THREE.CircleGeometry(1, 20); g.rotateX(-Math.PI / 2); this.k = new THREE.InstancedBufferAttribute(new Float32Array(this.cap), 1); g.setAttribute('k', this.k);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: {}, vertexShader: 'attribute float k; varying float a; varying vec2 q; void main(){ a = k; q = position.xz; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); p.xyz *= 1. - .03 / max(1., -p.z); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float a; varying vec2 q; void main(){ float r = length(q), s = 1. - smoothstep(.15, 1., r); gl_FragColor = vec4(.07, .02, .12, s * s * a); }' }), this.cap);
    this.m.frustumCulled = false; this.m.renderOrder = -5; this.m.count = 0; scene.add(this.m); this.n = 0;
  }
  // Marks last for one step of the clock, then the list starts again.
  begin() { if (this.at !== clock.value) { this.at = clock.value; this.n = 0; } }
  add(pos, up, r, k) { this.begin(); if (this.n >= this.cap) return; b.set(up.y, up.z, up.x).cross(up).normalize(); a.crossVectors(b, up); m.makeBasis(b.multiplyScalar(r), c.copy(up).multiplyScalar(r), a.multiplyScalar(r)).setPosition(pos.x + up.x * .03, pos.y + up.y * .03, pos.z + up.z * .03); this.m.setMatrixAt(this.n, m); this.k.setX(this.n++, k); }
  flush() { this.m.count = this.n; if (this.n) { this.m.instanceMatrix.needsUpdate = true; this.k.needsUpdate = true; } }
}

export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = true; r.setClearColor('#000', 1);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, .1, 900); this.post = new Post(r); this.sky = new Sky(this.scene, r); this.blobs = new Blobs(this.scene);
    this.hemi = new THREE.HemisphereLight('#a9a3ff', '#4a2f55', 1); this.sun = new THREE.DirectionalLight('#fff1d8', 2.6); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.bias = -.0004; s.normalBias = .045; this.scene.add(this.hemi, this.sun, this.sun.target);
    this.lamps = lamps; this.scene.add(...lamps.lights, lamps.halo); this.up = new THREE.Vector3(0, 1, 0); this.side = new THREE.Vector3(.5, 0, .85).normalize(); this.sunDir = new THREE.Vector3(.4, 1, .3).normalize(); this.studio = this.makeStudio();
    // quality: the best tier allowed (0 light, 1 normal, 2 lavish). `auto` lowers sharpness, then tier, if frames run late.
    this.quality = 2; this.scale = 1; const Q = globalThis.location?.search || ''; this.auto = !/[?&]test\b/.test(Q) || /[?&]auto\b/.test(Q); this.tier = this.auto ? this.firstTier() : 2; this.asked = 2; this.pace = { avg: 0, bad: 0, good: 0, wait: 2, last: 0, fails: 0 }; this.reach = 60; this.setLook({}); this.resize();
  }
  // ---- level look ---------------------------------------------------------------
  setLook(L = {}) {
    this.look = L; const s = L.sky || ['#1b1440', '#4a2f7a', '#c86a8a'], F = L.fog; this.scene.fog = F === false ? null : F ? new THREE.Fog(...F) : new THREE.Fog(s[1], 45, 520);
    const h = L.hemi || ['#d8d2f4', '#8a6a80', 1.3]; this.hemi.color.set(h[0]); this.hemi.groundColor.set(h[1]).lerp(this.hemi.color, .22); this.hemi.intensity = h[2] * .52; const k = L.sun || ['#fff0d6', 2.6]; this.sun.color.set(k[0]); this.sun.intensity = k[1] * 1.36;
    rim.value.set(L.rim || '#a58bff'); lit.rimK.value = L.rimK ?? 1; const fill = L.fill || []; lit.fill.value.set(fill[0] || h[0]).lerp(this.sun.color, fill[0] ? 0 : .35).multiplyScalar((fill[1] ?? 1) * .2); this.reach = this.look.roof ?? 60;
    this.post.grade(L.grade); lamps.clear(); this.sky.set(L, this.quality && !HAND ? 768 : 512); this.reflections(L); this.fresh = this.cold = true;
  }
  // A little photo studio around the sky: soft boxes above and beside, so glaze, brass and steel have something to mirror.
  makeStudio() {
    const sc = new THREE.Scene(), plain = (o = {}) => new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide, ...o }), panel = (w, h, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plain()); p.position.set(x, y, z); p.lookAt(0, 0, 0); sc.add(p); return p; };
    const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { cube: { value: null }, above: { value: new THREE.Color() }, below: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform samplerCube cube; uniform vec3 above, below; void main(){ vec3 n = normalize(d); vec3 c = textureCube(cube, n).rgb * 1.1 + mix(below, above, smoothstep(-.6, .7, n.y)) * .42; c += above * .35 * exp(-abs(n.y - .02) * 9.); gl_FragColor = vec4(c, 1.); }' })); sc.add(room);
    return { sc, room, key: panel(9, 7, 6, 12, 7), top: panel(5, 12, -8, 12, -3), strip: panel(2.2, 13, -14, 3, 5), back: panel(3, 12, 9, 2, -13), gen: new THREE.PMREMGenerator(this.r), env: null };
  }
  reflections(L) {
    const S = this.studio, u = S.room.material.uniforms; u.cube.value = this.sky.cube.texture; u.above.value.copy(this.hemi.color); u.below.value.copy(this.hemi.groundColor); S.key.material.color.copy(this.sun.color).multiplyScalar(9); S.top.material.color.copy(this.sun.color).lerp(this.hemi.color, .5).multiplyScalar(4); S.strip.material.color.copy(this.hemi.color).multiplyScalar(5); S.back.material.color.copy(rim.value).multiplyScalar(6);
    S.env?.dispose(); S.env = S.gen.fromScene(S.sc, .02, .1, 60); this.scene.environment = S.env.texture; this.scene.environmentIntensity = .26 * (L.reflect ?? 1);
  }
  // ---- size and speed --------------------------------------------------------------
  // Where to begin before anything has been measured: what worked last time, else a guess from the graphics card's name.
  firstTier() {
    try { const t = localStorage.getItem('zg.tier'); if (t !== null) return Math.max(0, Math.min(2, +t || 0)); } catch { /* storage may be blocked */ }
    const gl = this.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); return /swiftshader|llvmpipe|basic render/i.test(name) ? 0 : HAND || /intel|iris|uhd|mali|adreno|vega \d\b/i.test(name) ? 1 : 2;
  }
  // Left to itself, a phone stops at the middle tier: the difference is hard to see in the hand and easy to feel as heat. High is there for the asking.
  top = HAND ? 1 : 2;
  setQuality(q) { this.quality = q; this.tier = this.auto ? Math.min(q, this.top) : q; this.scale = 1; this.pace.fails = 0; this.resize(); }
  resize() {
    if (this.tier > this.quality || this.asked !== this.quality) { this.tier = this.quality; this.asked = this.quality; } const w = innerWidth, h = innerHeight, area = w * h, cap = (HAND ? [.8e6, 1.6e6, 2.6e6] : [1.5e6, 2.6e6, 8e6])[this.tier], screen = (HAND ? [1.5e6, 2.6e6, 3.6e6] : [2.1e6, 3.8e6, 8.4e6])[this.tier], full = Math.min(devicePixelRatio || 1, Math.sqrt(screen / area)), dpr = Math.min(full, 2, Math.sqrt(cap / area)) * this.scale;
    if (this.out?.w !== w || this.out?.h !== h || this.out?.full !== full) { this.out = { w, h, full }; this.r.setPixelRatio(full); this.r.setSize(w, h, false); } this.post.tier = this.tier; this.post.size(Math.round(w * dpr), Math.round(h * dpr), Math.round(w * full), Math.round(h * full));
    const s = this.sun.shadow, n = (HAND ? [1024, 1536, 2048] : [1536, 2048, 3072])[this.tier]; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pxH = h * dpr; this.sky.update(this.pxH); lamps.halo.material.uniforms.h.value = this.pxH;
  }
  // Watches the time between frames. Late for a while: draw fewer pixels, then a lower tier. On time for long: try going back up, less and less often if that keeps failing.
  keepPace() {
    const P = this.pace, now = performance.now(), ms = now - P.last; P.last = now; if (!this.auto || ms > 250 || ms < 1) return; P.avg += (ms - P.avg) * .05; if ((P.wait -= ms / 1000) > 0) return;
    // A phone saving its battery shows 30 pictures a second whatever we do. If drawing far less changed nothing, put the picture back and stop asking.
    if (P.calm) return; const late = P.avg > 19; if (late && P.bad > 300 && P.from && Math.abs(P.avg - 33.3) < 1.6 && Math.abs(P.from.avg - 33.3) < 1.6 && this.scale < P.from.scale - .2) { this.tier = P.from.tier; this.scale = P.from.scale; P.calm = true; this.keepTier(); this.resize(); return; } P.bad = late ? P.bad + ms : Math.max(0, P.bad - ms * 2); P.good = P.avg < 17.4 ? P.good + ms : 0;
    if (P.bad > (P.avg > 32 ? 400 : 1200)) { P.from ||= { avg: P.avg, tier: this.tier, scale: this.scale }; if (this.scale > .72) this.scale -= .14; else if (this.tier > 0) { this.tier--; this.scale = 1; } else if (this.scale > .55) this.scale -= .1; else { P.bad = 0; return; } if (P.raised) P.fails++; P.raised = false; P.bad = P.good = 0; P.wait = 1.5; P.avg = 16; this.keepTier(); this.resize(); }
    else if (P.good > 3000 && P.from) P.from = null; else if (P.good > 12000 * (1 + P.fails * 2) && P.fails < 4 && (this.scale < 1 || this.tier < Math.min(this.quality, this.top))) { if (this.scale < 1) this.scale = Math.min(1, this.scale + .14); else { this.tier++; this.scale = .86; } P.raised = true; P.good = 0; P.wait = 1.5; this.keepTier(); this.resize(); }
  }
  keepTier() { try { localStorage.setItem('zg.tier', this.tier); } catch { /* storage may be blocked */ } }
  // ---- each frame --------------------------------------------------------------------
  // A soft dark patch on the ground at pos. Call every step for anything that stands or hovers. k is darkness 0..1.
  blob(pos, up, r = .6, k = .5) { this.blobs.add(pos, up, r, k); }
  // Keeps light and shadow above the hero whichever way up they are. The light turns only when "up" turns,
  // never when the camera does, so shadows lie still on flat ground.
  follow(p, rig, dt) {
    // A level opens with the light over the viewer's left shoulder.
    this.marks(p); clock.value += dt; const ang = this.up.angleTo(p.up); if (this.fresh) { this.up.copy(p.up); this.side.copy(rig.f).multiplyScalar(-.7).addScaledVector(b.crossVectors(rig.f, p.up), -.72); this.fresh = false; } else if (ang > 3.1) { q.setFromAxisAngle(this.side, ang * ease(4, dt)); this.up.applyQuaternion(q); } else if (ang > 1e-4) { const k = ang < .002 ? 1 : ease(4, dt); q.setFromUnitVectors(this.up, p.up); q.slerp(ID, 1 - k); this.up.applyQuaternion(q).normalize(); this.side.applyQuaternion(q); }
    const up = this.up, side = this.side.addScaledVector(up, -this.side.dot(up)); if (side.lengthSq() < 1e-6) side.set(up.y, up.z, up.x).cross(up); side.normalize(); this.sunDir.copy(up).addScaledVector(side, this.look.slant ?? .62).normalize(); this.hemi.position.copy(up); this.aim(p, rig, dt);
    // reflections turn with "up" too: the studio's ceiling stays overhead
    a.crossVectors(up, side); m.makeBasis(a, up, side).transpose(); const E = this.scene.environmentRotation.setFromRotationMatrix(m); E.set(-E.x, -E.y, -E.z); // three.js negates the angles itself, so hand it the inverse, negated
    lamps.update(p.pos, dt); this.watch(p, dt);
  }
  // Indoors the ceiling would shade everything, so when there is something overhead in every direction,
  // only things below it cast shadows. Looked up a few times a second.
  ceiling(p, dt) {
    if ((this.peek = (this.peek || 0) - dt) > 0 || !p.space) return this.lid ?? 60; this.peek = .25; let low = 60; b.copy(p.pos).addScaledVector(p.up, 2.2);
    for (let i = 0; i < 4; i++) { if (i === 0) a.copy(this.up); else if (i === 1) a.copy(this.sunDir); else a.copy(this.up).multiplyScalar(1.4).addScaledVector(c.crossVectors(this.up, this.side), i === 2 ? 1 : -1).normalize(); const h = p.space.sweep(b, a, 40, .05); if (!h) return this.lid = 60; low = Math.min(low, h.t * a.dot(this.sunDir) + 1.6); }
    return this.lid = Math.max(3, low * .9);
  }
  // Points the shadow camera, moving it in whole shadow-pixels so edges do not crawl.
  aim(p, rig, dt) {
    const s = this.sun.shadow, C = s.camera, R = this.look.shadow ?? 24, D = this.sunDir; const want = this.look.roof ?? this.ceiling(p, dt); this.reach += (want - this.reach) * ease(5, dt);
    C.up.copy(this.side); b.crossVectors(C.up, D).normalize(); c.crossVectors(D, b); a.copy(p.pos).addScaledVector(rig.f, R * .3); const px = 2 * R / s.mapSize.x, x = Math.round(a.dot(b) / px) * px, y = Math.round(a.dot(c) / px) * px, z = a.dot(D); this.sun.target.position.set(0, 0, 0).addScaledVector(b, x).addScaledVector(c, y).addScaledVector(D, z);
    const back = Math.min(60, this.reach + 1); this.sun.position.copy(this.sun.target.position).addScaledVector(D, back); if (C.right !== R || C.far !== back + 70) { C.left = C.bottom = -R; C.right = C.top = R; C.near = .5; C.far = back + 70; C.updateProjectionMatrix(); }
  }
  // Round shadows under the hero and nearby creatures; the hero's also shows where a jump will land.
  marks(p) {
    const B = this.blobs; B.begin(); if (p.space && p.mode !== 'fly' && !p.dead) { a.copy(p.up).negate(); const h = p.space.sweep(b.copy(p.pos).addScaledVector(p.up, .5), a, 16, .05); if (h) { const d = Math.max(0, h.t - .5); B.add(h.point.addScaledVector(h.n, -.05), h.n, .62 + d * .05, .62 / (1 + d * .1)); } }
    for (const o of p.G?.actors || []) if (o.foe && !o.dead && !o.hides && o.pos.distanceToSquared(p.pos) < 1600) B.add(o.pos, o.up, Math.max(.4, o.r * 1.35), .5);
  }
  // Small lens effects that belong to the hero: a stretch on launch, red edges when hurt.
  watch(p, dt) { this.post.calm = !!p.G?.save?.opts?.calm; if (p.mode === 'fly' && this.was !== 'fly') this.post.warp(.9); if (p.mode === "fly") { this.post.warp(.22); p.G?.fx.streak("hero", a.copy(p.pos).addScaledVector(p.up, .85), "#ffe28a", .42); } this.was = p.mode; if ((p.squint || 0) > (this.sq || 0) + .1) this.post.hurt(1); this.sq = p.squint || 0; }
  // Lists of functions called around the main picture (portals draw their views in `before`).
  before = []; after = [];
  // The first picture of a level prepares every material in it, seen or not, so nothing stutters later.
  warmUp() { this.cold = false; this.r.setRenderTarget(this.post.main); this.r.compile(this.scene, this.cam); }
  render() { if (this.cold && !this.fresh) this.warmUp(); for (const f of [...this.before]) f(this); this.keepPace(); lit.upView.value.copy(this.up).transformDirection(this.cam.matrixWorldInverse); this.blobs.flush(); this.post.render(this.scene, this.cam); for (const f of [...this.after]) f(this); }
}
const ID = new THREE.Quaternion();
