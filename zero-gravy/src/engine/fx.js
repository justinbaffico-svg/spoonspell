// Sparkles, crumbs, steam, bubbles, confetti, light trails, beams and shock rings.
//   fx.add(pos, vel, color, size, life, { shape, drag, pull, grow, spin })   one particle; color may be a list to pick from
//     shape: 'glow' (default) 'star' 'crumb' 'steam' 'bubble' 'paper'. pull: a Vector3 acceleration.
//   fx.burst / trail / puff / ring / swirl / orb                quick effects
//   fx.beam(a, b, color, { width, life })                       a bright line; call every frame to hold it
//   fx.shock(pos, up, color, radius)                            a ring that races outward along the ground
//   fx.steam(pos, up, color)  fx.confetti(pos, up, { n, colors })
//   fx.streak(key, pos, color, width)                           ribbon of light behind something; call every frame while it flies
import * as THREE from '../../vendor/three.module.min.js';
import { clock } from './materials.js';
const N = 4096, C = new THREE.Color(), V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), m = new THREE.Matrix4(), rnd = () => Math.random() - .5, pick = c => (Array.isArray(c) ? c[Math.random() * c.length | 0] : c);
const SHAPE = { glow: 0, star: 1, crumb: 2, steam: 3, bubble: 4, paper: 5 }, PARTY = ['#ffcf5a', '#e0486a', '#2fb3a4', '#b9a6ff', '#fff0cf', '#ff9a5a'], STEAM = '#cfc6e6';
const F = 16; // numbers kept per particle: x y z vx vy vz r g b size life left drag shape spin grow
// A unit vector at right angles to `up`, into out.
const across = (up, out) => { out.set(up.y, up.z, up.x).cross(up); if (out.lengthSq() < 1e-6) out.set(1, 0, 0); return out.normalize(); };

const POINT_VS = `attribute vec4 color; attribute vec3 look; varying vec4 c; varying vec2 s; uniform float h;
void main(){ c = color; s = look.yz; vec4 p = modelViewMatrix * vec4(position, 1.); float z = -p.z; gl_Position = projectionMatrix * p; float px = look.x * h / max(.4, z); c *= min(1., px / 1.5) * smoothstep(.25, 1.1, z); gl_PointSize = clamp(px, 1.5, 420.); }`;
// Colour is premultiplied: alpha 0 adds light, alpha 1 covers what is behind. One draw call does both.
const POINT_FS = `varying vec4 c; varying vec2 s;
void main(){
  vec2 q = (gl_PointCoord - .5) * 2.; float r = length(q), k = max(0., 1. - r); vec3 o; float al = 0.; float cs = cos(s.y), sn = sin(s.y); vec2 t = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);
  if (s.x < .5) o = c.rgb * (k * k * .9 + smoothstep(.42, .0, r) * 1.5);
  else if (s.x < 1.5) { vec2 e = abs(t); float ray_ = max(0., 1. - e.x * 1.05 - e.y * 9.) + max(0., 1. - e.y * 1.05 - e.x * 9.); o = c.rgb * (ray_ * ray_ * 1.7 + pow(k, 4.) * 1.8); }
  else if (s.x < 2.5) { float w = .72 + .07 * sin(atan(t.y, t.x) * 3. + s.y) + .08 * sin(atan(t.y, t.x) * 5.); al = smoothstep(w, w - .14, r) * c.a; float lit = .62 + .6 * clamp(-q.y * .7 + -q.x * .4 + .25, 0., 1.); o = c.rgb * lit * al; }
  else if (s.x < 3.5) { float puff_ = k * k * (3. - 2. * k) * (.8 + .2 * sin(t.x * 4. + s.y) * cos(t.y * 5.)); al = puff_ * c.a * .5; o = c.rgb * al * (1.1 - q.y * .25); }
  else if (s.x < 4.5) { float rim_ = smoothstep(.7, .93, r) * smoothstep(1., .95, r), hi = smoothstep(.2, .0, length(q - vec2(-.38, -.42))), lo = smoothstep(.13, .0, length(q - vec2(.42, .4))); vec3 film = .5 + .5 * cos(6.283 * (r * 1.2 + vec3(0., .33, .67)) + s.y); al = rim_ * .35 * c.a; o = (mix(c.rgb, film, .45) * rim_ * 1.1 + c.rgb * smoothstep(1., .5, r) * .05 + hi * 1.6 + lo * .6) * c.a; }
  else { float f = abs(cos(s.y * 1.7)); vec2 e = abs(t) / vec2(.62, .16 + .3 * f); al = step(max(e.x, e.y), 1.) * c.a; o = c.rgb * (.65 + .6 * f) * al; }
  if (max(o.r, max(o.g, o.b)) + al < .002) discard; gl_FragColor = vec4(o, al);
}`;
const premul = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const RIBBON = 48;

export class Fx {
  constructor(scene) {
    this.scene = scene; this.n = 0; this.d = new Float32Array(N * F); const g = this.g = new THREE.BufferGeometry(), at = (k, n) => { const x = new THREE.BufferAttribute(new Float32Array(N * n), n); x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, x); return x; }; this.pos = at('position', 3); this.col = at('color', 4); this.look = at('look', 3); g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({ ...premul, uniforms: { h: { value: 800 } }, vertexShader: POINT_VS, fragmentShader: POINT_FS }); this.m = new THREE.Points(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 10; scene.add(this.m);
    this.pull = V(); this.beams = []; this.rings = []; this.ribbons = new Map(); this.flat = new THREE.PlaneGeometry(1, 1);
  }
  // ---- particles ------------------------------------------------------------------
  add(pos, vel, color, size = .4, life = .6, o = {}) {
    if (this.n >= N) this.n = N - 1; const d = this.d, i = this.n++ * F, s = SHAPE[o.shape] ?? 0; C.set(pick(color)); const k = s < 2 ? 1.35 : 1; d[i] = pos.x; d[i + 1] = pos.y; d[i + 2] = pos.z; d[i + 3] = vel.x; d[i + 4] = vel.y; d[i + 5] = vel.z; d[i + 6] = C.r * k; d[i + 7] = C.g * k; d[i + 8] = C.b * k; d[i + 9] = size; d[i + 10] = d[i + 11] = life; d[i + 12] = o.drag ?? 1.5; d[i + 13] = s; d[i + 14] = (o.spin ?? (s === 2 || s === 5 ? 9 : 1)) * (Math.random() < .5 ? -1 : 1); d[i + 15] = o.grow ?? 0;
    if (o.pull) { d[i + 3] += 0; (this.pulls ||= new Float32Array(N * 3)).set([o.pull.x, o.pull.y, o.pull.z], (this.n - 1) * 3); } else if (this.pulls) this.pulls.fill(0, (this.n - 1) * 3, this.n * 3);
  }
  burst(pos, { color = '#ffe28a', n = 14, speed = 5, size = .45, life = .7, shape, up, pull } = {}) { for (let i = 0; i < n; i++) { a.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(speed * (.4 + Math.random() * .6)); if (up) a.addScaledVector(up, speed * .5); this.add(pos, a, color, size * (.6 + Math.random() * .8), life * (.5 + Math.random() * .7), { drag: 3, shape: shape || (i % 3 ? 'glow' : 'star'), pull }); } }
  trail(pos, color, size = .45) { a.set(rnd(), rnd(), rnd()).multiplyScalar(.8); b.copy(pos).addScaledVector(a, .15); const star = Math.random() < .25; this.add(b, a, color, size * (star ? 1.25 : .8), .45, star ? STAR : undefined); }
  puff(pos, up, color = '#cfc4ff') { across(up, c); a.crossVectors(up, c); const e = a.clone(); for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283 + Math.random() * .4; b.copy(c).multiplyScalar(Math.cos(t)).addScaledVector(e, Math.sin(t)); a.copy(pos).addScaledVector(b, .25).addScaledVector(up, .12); b.multiplyScalar(1.6 + Math.random()).addScaledVector(up, .5); this.add(a, b, color, .42 + Math.random() * .2, .42 + Math.random() * .2, DUST); } }
  ring(pos, up, k, speed, color, size = .7) { across(up, b); a.crossVectors(up, b); const t = k * 6.283; a.multiplyScalar(Math.sin(t)).addScaledVector(b, Math.cos(t)); b.copy(pos).addScaledVector(a, .5).addScaledVector(up, .15); this.add(b, a.multiplyScalar(speed), color, size, .38); }
  swirl(pos, up, t, color) { across(up, b); a.crossVectors(up, b); const R = 1.2 - Math.min(.8, t); a.multiplyScalar(Math.sin(t * 14) * R).addScaledVector(b, Math.cos(t * 14) * R).add(pos); this.add(a, b.copy(up), color, .5, .3, Math.random() < .35 ? STAR : undefined); }
  steam(pos, up, color = STEAM, k = 1) { a.set(rnd(), rnd(), rnd()).multiplyScalar(.5 * k).addScaledVector(up, (1.1 + Math.random() * .8) * k); b.set(rnd(), rnd(), rnd()).multiplyScalar(.25 * k).add(pos); this.add(b, a, color, .55 * k, 1.5 + Math.random() * .8, MIST); }
  bubbles(pos, up, n = 6, color = '#bff3ff') { for (let i = 0; i < n; i++) { a.set(rnd(), rnd(), rnd()).multiplyScalar(2.2).addScaledVector(up, 1 + Math.random()); this.add(pos, a, color, .16 + Math.random() * .3, 1.1 + Math.random() * 1.3, SOAP); } }
  crumbs(pos, up, color = '#c98a4e', n = 10, speed = 5) { this.pull.copy(up).multiplyScalar(-16); for (let i = 0; i < n; i++) { a.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(speed * (.3 + Math.random() * .7)).addScaledVector(up, speed * .7); this.add(pos, a, color, .12 + Math.random() * .2, .7 + Math.random() * .5, { shape: 'crumb', drag: .5, pull: this.pull }); } }
  confetti(pos, up, { n = 60, colors = PARTY, speed = 9 } = {}) { this.pull.copy(up).multiplyScalar(-6.5); for (let i = 0; i < n; i++) { a.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(speed * (.2 + Math.random() * .5)).addScaledVector(up, speed * (.5 + Math.random() * .7)); this.add(pos, a, colors, .2 + Math.random() * .16, 1.8 + Math.random() * 1.4, { shape: 'paper', drag: 1.9, pull: this.pull, spin: 5 + Math.random() * 9 }); } }
  // A glowing ball mesh that the caller moves.
  orb(color, r = .5) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2) })); m.visible = false; this.scene.add(m); return m; }
  // ---- beams and shock rings ----------------------------------------------------------
  beam(from, to, color = '#8ff5e2', o = {}) {
    let x = this.beams.find(x => x.t <= 0); if (!x) { if (this.beams.length > 23) return; const mat = new THREE.ShaderMaterial({ ...premul, side: THREE.DoubleSide, uniforms: { a: { value: V() }, b: { value: V() }, col: { value: new THREE.Color() }, k: { value: 1 }, w: { value: .1 }, t: clock }, vertexShader: 'uniform vec3 a, b; uniform float w; varying vec2 q; void main(){ q = vec2(uv.x, uv.y * 2. - 1.); vec4 A = viewMatrix * vec4(a, 1.), B = viewMatrix * vec4(b, 1.), p = mix(A, B, uv.x); vec3 s = normalize(cross(B.xyz - A.xyz, p.xyz) + 1e-6); p.xyz += s * w * q.y * 2.; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 col; uniform float k, t; varying vec2 q; void main(){ float e = max(0., 1. - abs(q.y)), core = smoothstep(.55, .95, e), p = (.85 + .15 * sin(q.x * 40. - t * 30.)) * smoothstep(0., .03, q.x) * smoothstep(1., .97, q.x); gl_FragColor = vec4((col * (e * e * .7 + core * 1.4) + core * .5) * k * p, 0.); }' }); x = { t: 0, mesh: new THREE.Mesh(this.flat, mat), u: mat.uniforms }; x.mesh.frustumCulled = false; x.mesh.renderOrder = 9; x.mesh.userData.keep = true; /* used again in the next level */ this.scene.add(x.mesh); this.beams.push(x); }
    x.t = x.life = o.life ?? .05; x.fresh = true; x.mesh.visible = true; x.u.a.value.copy(from); x.u.b.value.copy(to); x.u.col.value.set(color); x.u.w.value = o.width ?? .12; x.u.k.value = 1;
  }
  shock(pos, up, color = '#ffd77a', radius = 4) {
    let x = this.rings.find(x => x.t <= 0); if (!x) { if (this.rings.length > 15) return; const mat = new THREE.ShaderMaterial({ ...premul, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; vec4 p = modelViewMatrix * vec4(position, 1.); p.xyz *= .985; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 col; uniform float k; varying vec2 q; void main(){ float r = length(q), e = 1. - pow(1. - k, 2.5), d = (r - e * .95) / .16, band = d > 0. ? max(0., 1. - d * 3.) : exp(d * 1.6), spokes = .8 + .2 * sin(atan(q.y, q.x) * 18.); gl_FragColor = vec4(col * band * spokes * (1. - k) * step(r, 1.) * 1.5, 0.); }' }); x = { t: 0, mesh: new THREE.Mesh(new THREE.CircleGeometry(1, 48), mat), u: mat.uniforms }; x.mesh.renderOrder = 8; x.mesh.userData.keep = true; this.scene.add(x.mesh); this.rings.push(x); }
    x.t = x.life = .3 + radius * .045; across(up, b); a.crossVectors(up, b); m.makeBasis(b, a, up); x.mesh.quaternion.setFromRotationMatrix(m); x.mesh.position.copy(pos).addScaledVector(up, .12); x.mesh.scale.setScalar(radius); x.u.col.value.set(color); x.u.k.value = 0; x.mesh.visible = true;
  }
  // ---- ribbons --------------------------------------------------------------------------
  streak(key, pos, color = '#ffe28a', width = .5) {
    let r = this.ribbons.get(key); if (!r) { const g = new THREE.BufferGeometry(), n = RIBBON * 2, idx = []; for (let i = 0; i < RIBBON - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); for (const k of ['position', 'next']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { e[i * 2] = i % 2 ? 1 : -1; e[i * 2 + 1] = (i >> 1) / (RIBBON - 1); } g.setAttribute('edge', new THREE.BufferAttribute(e, 2)); g.setIndex(idx);
      const mat = new THREE.ShaderMaterial({ ...premul, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color() }, w: { value: .5 }, k: { value: 1 } }, vertexShader: 'attribute vec3 next; attribute vec2 edge; uniform float w; varying vec2 q; void main(){ q = edge; vec4 A = viewMatrix * vec4(position, 1.), B = viewMatrix * vec4(next, 1.); vec3 s = cross(B.xyz - A.xyz, A.xyz); s = length(s) > 1e-5 ? normalize(s) : vec3(0.); A.xyz += s * edge.x * w * (1. - edge.y) * sqrt(clamp(edge.y * 14., 0., 1.)); gl_Position = projectionMatrix * A; }', fragmentShader: 'uniform vec3 col; uniform float k; varying vec2 q; void main(){ float e = 1. - abs(q.x), f = pow(1. - q.y, 1.6); gl_FragColor = vec4((col * e * .9 + smoothstep(.6, 1., e) * .7) * f * k, 0.); }' });
      r = { pts: Array.from({ length: RIBBON }, V), n: 0, mesh: new THREE.Mesh(g, mat), g, u: mat.uniforms, k: 0 }; r.mesh.frustumCulled = false; r.mesh.renderOrder = 7; r.mesh.userData.keep = true; this.scene.add(r.mesh); this.ribbons.set(key, r); }
    if (r.k <= 0) { r.n = 0; for (const p of r.pts) p.copy(pos); } r.held = true; r.k = 1; r.u.col.value.set(color); r.u.w.value = width; r.head = (r.head || V()).copy(pos); r.mesh.visible = true;
  }
  stepRibbon(r, dt) {
    if (!r.held) { r.k -= dt * 3; if (r.k <= 0) { r.mesh.visible = false; return; } } r.held = false; r.u.k.value = Math.max(0, r.k); r.acc = (r.acc || 0) + dt; const P = r.pts; while (r.acc > 1 / 60) { r.acc -= 1 / 60; const last = P.pop(); last.copy(r.head); P.unshift(last); } P[0].copy(r.head); // sampled at a fixed rate so its length does not depend on the display
    const A = r.g.attributes.position, B = r.g.attributes.next; for (let i = 0; i < RIBBON; i++) { const p = P[i], q = P[Math.min(RIBBON - 1, i + 1)], o = P[Math.max(0, i - 1)]; for (const j of [i * 2, i * 2 + 1]) { A.setXYZ(j, p.x, p.y, p.z); B.setXYZ(j, p.x + q.x - o.x, p.y + q.y - o.y, p.z + q.z - o.z); } } A.needsUpdate = B.needsUpdate = true;
  }
  // Puts out everything at once, for a change of level.
  clear() { this.n = 0; this.g.setDrawRange(0, 0); for (const x of [...this.beams, ...this.rings]) { x.t = 0; x.mesh.visible = false; } for (const r of this.ribbons.values()) { r.k = 0; r.mesh.visible = false; } }
  // ---- each step ------------------------------------------------------------------------
  update(dt) {
    const d = this.d, G = this.pulls; for (let n = 0; n < this.n; n++) {
      const i = n * F; if ((d[i + 11] -= dt) <= 0) { const l = --this.n; if (l !== n) { d.copyWithin(i, l * F, l * F + F); G?.copyWithin(n * 3, l * 3, l * 3 + 3); } n--; continue; } // the last one fills the gap, so only living particles are ever touched
      const f = Math.exp(-d[i + 12] * dt); if (G) { d[i + 3] += G[n * 3] * dt; d[i + 4] += G[n * 3 + 1] * dt; d[i + 5] += G[n * 3 + 2] * dt; } d[i + 3] *= f; d[i + 4] *= f; d[i + 5] *= f; d[i] += d[i + 3] * dt; d[i + 1] += d[i + 4] * dt; d[i + 2] += d[i + 5] * dt;
    }
    const P = this.pos.array, K = this.col.array, L = this.look.array; for (let n = 0; n < this.n; n++) {
      const i = n * F, k = Math.max(0, d[i + 11] / d[i + 10]), s = d[i + 13], solid = s > 1.5, e = solid ? Math.min(1, k * 4) * Math.min(1, (1 - k) * 8 + (s === 3 ? 0 : 1)) : k, age = d[i + 10] - d[i + 11]; P[n * 3] = d[i]; P[n * 3 + 1] = d[i + 1]; P[n * 3 + 2] = d[i + 2];
      const c = solid ? 1 : e; K[n * 4] = d[i + 6] * c; K[n * 4 + 1] = d[i + 7] * c; K[n * 4 + 2] = d[i + 8] * c; K[n * 4 + 3] = e; L[n * 3] = d[i + 9] * (solid ? 1 + d[i + 15] * (1 - k) : .4 + k * .6); L[n * 3 + 1] = s; L[n * 3 + 2] = age * d[i + 14] + d[i + 10] * 40;
    }
    this.g.setDrawRange(0, this.n); if (this.n) for (const x of [this.pos, this.col, this.look]) { x.clearUpdateRanges(); x.addUpdateRange(0, this.n * x.itemSize); x.needsUpdate = true; }
    for (const x of this.beams) if (x.t > 0) { if (x.fresh) x.fresh = false; else x.t -= dt; x.u.k.value = Math.max(0, x.t / x.life); if (x.t <= 0) x.mesh.visible = false; }
    for (const x of this.rings) if (x.t > 0) { x.t -= dt; x.u.k.value = 1 - Math.max(0, x.t / x.life); if (x.t <= 0) x.mesh.visible = false; } for (const r of this.ribbons.values()) if (r.k > 0) this.stepRibbon(r, dt);
  }
}
const STAR = { shape: 'star' }, DUST = { shape: 'steam', drag: 4, grow: 1.2 }, MIST = { shape: 'steam', drag: .7, grow: 1.6, spin: .5 }, SOAP = { shape: 'bubble', drag: 1.2, spin: .6 };
