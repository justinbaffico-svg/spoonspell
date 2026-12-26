// The slow whirlpool of gravy that hangs in the sky beyond the hall, with bits of school going round in it.
import * as THREE from '../../../vendor/three.module.min.js';
import { clock } from '../../engine/materials.js';

const DRAW = `
varying vec2 q; uniform float t, calm;
float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
void main(){
  float r = length(q), a = atan(q.y, q.x); if (r > 1.) discard;
  // Wind the picture up tighter toward the middle and let the inside turn faster.
  float wind = a - 1.5 / (r + .12) - t * .05 / (r + .22); vec2 s = vec2(cos(wind), sin(wind));
  float cloud = n2(s * 2.2 + r * 5.) * .6 + n2(s * 5. + r * 11. + 3.) * .28 + n2(s * 11. + r * 23.) * .12, arm = .5 + .5 * sin(wind * 3. + cloud * 2.4), ridge = pow(arm, 5.);
  vec3 c = mix(vec3(.10, .025, .02), vec3(.42, .15, .045), arm * .8 + cloud * .35); c = mix(c, vec3(.95, .48, .14), ridge * (.35 + cloud * .7)); c += vec3(1., .75, .4) * pow(ridge, 3.) * smoothstep(.45, .75, cloud) * .55;
  c = mix(c, vec3(.55, .32, .6), calm * .35 * arm); c *= smoothstep(.03, .2, r); c += vec3(1., .55, .2) * exp(-abs(r - .13) * 34.) * .8;
  float edge = smoothstep(1., .5, r + (cloud - .5) * .45 + (1. - arm) * .12); gl_FragColor = vec4(c, edge);
}`;

// o: { at, r, count: how much of the school is still going round, calm: 0..1 }
export function whirlpool(L, o) {
  const { G } = L, at = new THREE.Vector3(...o.at), geo = new THREE.CircleGeometry(o.r, 96), mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: clock, calm: { value: o.calm || 0 } }, vertexShader: `varying vec2 q; void main(){ q = position.xy / ${o.r.toFixed(1)}; vec3 p = position; p.z += 26. / (length(q) * 5. + .7); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`, fragmentShader: DRAW }));
  // A funnel needs rings of points to bend, so the disc is remade with many of them.
  mesh.geometry.dispose(); mesh.geometry = new THREE.RingGeometry(.01, o.r, 96, 40); mesh.position.copy(at); mesh.rotation.set(o.tilt?.[0] ?? .18, o.tilt?.[1] ?? .12, 0); mesh.renderOrder = -8; mesh.frustumCulled = false; G.space.root.add(mesh);
  // Lost bits of the school drifting round it.
  const kinds = ['desk', 'chair', 'bookcase', 'tower', 'teacup', 'chimney', 'bench', 'globe', 'clock', 'locker', 'saucepan', 'arch'];
  for (let i = 0; i < (o.count ?? 10); i++) {
    const r = o.r * (.3 + .62 * ((i * .618) % 1)), a0 = i * 2.4, size = 2.2 + (i % 3) * 1.1, spin = .1 + (i % 4) * .06, tip = new THREE.Vector3(Math.sin(i), Math.cos(i * 2), .4).normalize();
    const b = L.body({ name: 'flotsam', pos: at, scale: size, update: (m, t) => { const a = a0 + t * 1.4 / Math.sqrt(r); m.group.position.set(Math.cos(a) * r, Math.sin(a) * r, -3 - (i % 3) * 4).applyQuaternion(mesh.quaternion).add(at); m.group.quaternion.setFromAxisAngle(tip, t * spin + i); } });
    L.set(kinds[i % kinds.length], b, { pos: [0, -.8, 0], solid: false });
  }
  return mesh;
}
