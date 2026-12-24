import * as THREE from '../vendor/three.module.min.js';
const N = 700, C = new THREE.Color();
export class Fx {
  constructor(scene) {
    this.p = Array.from({ length: N }, () => ({ t: 0 })); this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 3); this.sz = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float h; void main(){ c = color; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = size * h / -m.z; }', fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., 0., d); gl_FragColor = vec4(c * (a * a + smoothstep(.35, 0., d)) * 1.3, 1.); }' });
    this.m = new THREE.Points(g, this.mat); this.m.frustumCulled = false; scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, color, size, life, grav = 0) { C.set(color); Object.assign(this.p[this.i], { x, y, z, vx, vy, vz, r: C.r, g: C.g, b: C.b, size, t: life, life, grav }); this.i = (this.i + 1) % N; }
  spark(x, y, z, color, v = 1, life = .5, size = .34) { this.add(x, y, z, (Math.random() - .5) * v, Math.random() * v, (Math.random() - .5) * v, color, size, life); }
  burst(x, y, z, color, n = 12, v = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(), s = v * (.35 + Math.random() * .65); this.add(x, y, z, Math.cos(a) * s * (1 - u * .5), u * s, Math.sin(a) * s * (1 - u * .5), color, .3 + Math.random() * .4, .4 + Math.random() * .5, 9); } }
  update(dt) {
    this.p.forEach((p, i) => { if (p.t > 0) { p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = Math.max(0, p.t / p.life); this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([p.r * k, p.g * k, p.b * k], i * 3); this.sz[i] = p.size * (.4 + k * .6); } else this.sz[i] = 0; });
    for (const k of ['position', 'color', 'size']) this.g.attributes[k].needsUpdate = true;
  }
}
