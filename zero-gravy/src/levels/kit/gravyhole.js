// The gravy black hole: a dark, glossy ball of nothing in a wide, slowly turning disc of gravy, with a
// bright bent ring round it. hole.near (0..1) brings it closer; hole.shut (0..1) drains it away at the end.
import * as THREE from '../../../vendor/three.module.min.js';
import { clock } from '../../engine/materials.js';
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`;
const DISC = `varying vec2 q; uniform float t, shut; ${NOISE}
void main(){
  float r = length(q), a = atan(q.y, q.x); if (r > 1. || r < .15) discard; float w = a - 2.1 / (r + .16) - t * .09 / (r + .18); vec2 s = vec2(cos(w), sin(w));
  float cl = n2(s * 2.4 + r * 6.) * .55 + n2(s * 6. + r * 13. + 3.) * .3 + n2(s * 14. + r * 30.) * .15, arm = .5 + .5 * sin(w * 3. + cl * 2.8), ridge = pow(arm, 5.), fine = .5 + .5 * sin(r * 90. + cl * 9.);
  vec3 c = mix(vec3(.13, .035, .02), vec3(.55, .2, .05), arm * .75 + cl * .4); c = mix(c, vec3(1.05, .52, .15), ridge * (.3 + cl * .8)); c += vec3(1., .8, .45) * pow(ridge, 3.) * smoothstep(.5, .8, cl) * .7; c *= .86 + fine * .2;
  c += vec3(1.6, .85, .32) * exp(-(r - .15) * 22.); float e = smoothstep(1., .55, r + (cl - .5) * .5 + (1. - arm) * .14) * smoothstep(.15, .17, r) * (1. - shut); gl_FragColor = vec4(c, e);
}`;
// The halo faces the camera: light from behind the ball bent round its edge.
const HALO = `varying vec2 q; uniform float t, shut; ${NOISE}
void main(){ float r = length(q) * 2.6; if (r > 2.6) discard; float a = atan(q.y, q.x), n = n2(vec2(a * 3. + t * .2, r * 4. - t * .3)); float ring = exp(-abs(r - 1.03) * 26.) * 2.2 + exp(-max(0., r - 1.) * 3.2) * .55 * (.7 + n * .6); float inside = smoothstep(1.0, .985, r); vec3 c = vec3(1., .6, .24) * ring * (1. - inside) + vec3(.03, .008, .012) * inside; gl_FragColor = vec4(c, max(inside, min(1., ring)) * (1. - shut)); }`;

// o: { at, r: radius of the disc, tilt: [x, z] radians, travel: how much bigger it gets as it comes, bits: names of set pieces going round }
export function gravyHole(L, o) {
  const { G } = L, root = new THREE.Group(), U = { t: clock, shut: { value: 0 } }, H = { root, near: 0, shut: 0, at: new THREE.Vector3(...o.at), size: 1 }; root.position.copy(H.at); G.space.root.add(root);
  const mat = f => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: f });
  const geo = new THREE.RingGeometry(o.r * .14, o.r, 96, 30), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y) / o.r; geo.attributes.uv.setXY(i, x / o.r * .5 + .5, y / o.r * .5 + .5); P.setZ(i, -o.r * .05 / (r + .1) + Math.sin(Math.atan2(y, x) * 5 + r * 20) * o.r * .006); } geo.computeBoundingSphere();
  const disc = new THREE.Mesh(geo, mat(DISC)); disc.rotation.set(Math.PI / 2 + (o.tilt?.[0] ?? .5), 0, 0); disc.rotation.order = 'ZXY'; disc.rotation.z = o.tilt?.[1] ?? .25; disc.renderOrder = -7; disc.frustumCulled = false;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(o.r * .165 * 5.2, o.r * .165 * 5.2), mat(HALO)); halo.renderOrder = -8; halo.frustumCulled = false; root.add(halo, disc); H.disc = disc;
  // Bits of the school, circling lower and lower.
  const q0 = new THREE.Quaternion(), v = new THREE.Vector3();
  (o.bits || []).forEach((name, i) => { const r0 = o.r * (.3 + .6 * ((i * .618) % 1)), a0 = i * 2.4, tip = new THREE.Vector3(Math.sin(i), Math.cos(i * 2), .4).normalize(), b = L.body({ name: 'flotsam', pos: o.at, scale: 5 + (i % 3) * 2.5, update: (m, t) => { const life = ((t * .012 + i * .17) % 1), r = r0 * (1 - life * .75) * H.size, A = a0 + t * 2.4 / Math.sqrt(r); v.set(Math.cos(A) * r, Math.sin(A) * r, o.r * .03 + (i % 3) * 5).applyQuaternion(disc.getWorldQuaternion(q0)); m.group.position.copy(v).add(root.position); m.group.quaternion.setFromAxisAngle(tip, t * (.2 + i % 4 * .1) + i); m.group.scale.setScalar((5 + (i % 3) * 2.5) * Math.min(1, life * 8, (1 - life) * 5) * (1 - H.shut) + .01); } }); L.set(name, b, { pos: [0, -.8, 0], solid: false }); });
  L.every((dt, t) => { const want = (1 + (o.travel ?? .6) * H.near) * (1 - H.shut * .999); H.size += (want - H.size) * (1 - Math.exp(-(H.shut ? 1.6 : .35) * dt)); root.scale.setScalar(Math.max(.001, H.size)); disc.rotation.y = Math.sin(t * .1) * .04; U.shut.value = H.shut > .9 ? Math.min(1, U.shut.value + dt * .4) : 0; halo.quaternion.copy(G.view.cam.quaternion); });
  return H;
}
