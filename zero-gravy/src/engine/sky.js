// The sky: nebulae painted once per level into a cube of images, with crisp stars and a moon drawn on top
// every frame. It has no horizon unless the level asks for one, so it looks right whichever way up you are.
//
// look keys used here (all optional):
//   sky: [top, middle, bottom]     colours blended along `axis`
//   nebula: [colorA, colorB, k]    two soups of gas; k is strength, default 1
//   stars: 0..1                    how many
//   axis: [x, y, z]                which way "top" lies, default a slight tilt
//   horizon: color                 a soft glowing band around the equator, for levels with one true up
//   band: color                    the galaxy band, or false for none
//   moon: { dir: [x,y,z], size: degrees across, kind: 'moon'|'sun'|'plate'|'egg', color, ring: color }   or a list of up to two
import * as THREE from '../../vendor/three.module.min.js';
import { clock, makeVolumes, volumes } from './materials.js';

const NOISE = `
uniform highp sampler3D uNoise, uCells;
// Smooth lookups: without the curve, big soft shapes would show the grid of the texture.
float n3(vec3 p){ p = p * 64. + .5; vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return textureLod(uNoise, (i + f - .5) / 64., 0.).a; }
float fbm(vec3 p){ return n3(p) * .52 + n3(p * 2.03 + .37) * .26 + n3(p * 4.11 + .71) * .13 + n3(p * 8.3 + .13) * .09; }
`;
const DIR = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * mat3(modelMatrix) * position, 1.); gl_Position = p.xyww; }';
const PAINT = `
varying vec3 vD; uniform vec3 top, mid, low, nebA, nebB, band, horizon, axis, bandN; uniform float nebK, bandK, horK;
${NOISE}
void main(){
  vec3 d = normalize(vD); vec3 w = vec3(n3(d * .13 + .2), n3(d * .13 + .5), n3(d * .13 + .8)) - .5;
  float t = dot(d, axis) * .5 + .5 + w.x * .22 * (1. - horK); vec3 c = mix(low, mid, smoothstep(.02, .5, t)); c = mix(c, top, smoothstep(.45, .98, t));
  // Two clouds of gas, folded by the warp, each with bright filaments along its rim.
  float a = fbm(d * .17 + w * .16), b = fbm(d * .21 - w * .2 + .43), fine = fbm(d * .62 + w * .3);
  float ca = smoothstep(.44, .78, a + (fine - .5) * .32), cb = smoothstep(.46, .8, b + (fine - .5) * .36);
  float ra = pow(1. - abs(2. * fbm(d * .3 + w * .42) - 1.), 7.), rb = pow(1. - abs(2. * fbm(d * .37 - w * .5 + .2) - 1.), 8.);
  float cut = 1. - .55 * smoothstep(.48, .68, fbm(d * .4 + w * .5 + .6));
  c = mix(c, nebA * (.5 + ca * .7), ca * .62 * nebK) ; c = mix(c, nebB * (.5 + cb * .7), cb * .55 * nebK);
  c += (nebA * ra * (.12 + ca * .55) + nebB * rb * (.12 + cb * .55)) * nebK * .8; c *= mix(1., cut, .75 * nebK);
  // A river of far stars.
  float h = dot(d, bandN) + (w.y) * .3, g = exp(-h * h * 16.), lane = smoothstep(.35, .75, fbm(d * .5 + w * .3 + .9));
  c += band * g * bandK * (.12 + .55 * lane);
  c += horizon * horK * (exp(-abs(dot(d, axis)) * 7.) * .9 + exp(-abs(dot(d, axis)) * 26.) * .5);
  gl_FragColor = vec4(max(c, vec3(0.)) * .8, 1.);
}`;
const DOME = `
varying vec3 vD; uniform samplerCube cube; uniform float uTime; uniform vec3 mDir[2], mCol[2], mRing[2], mR[2], mU[2]; uniform vec4 mInfo[2]; // mInfo: sine of radius, kind, ring strength, on
${NOISE}
// One round thing in the sky. q is the position on its face, 1 at the rim.
vec4 disc(int i, vec3 d, inout vec3 sky){
  vec3 M = mDir[i], col = mCol[i]; float R = mInfo[i].x, kind = mInfo[i].y, side = dot(d, M); if (side <= 0.) return vec4(0.);
  vec2 q = vec2(dot(d, mR[i]), dot(d, mU[i])) / R; float r = length(q), aa = max(1e-4, fwidth(r)); vec3 o = vec3(0.); float in_ = 1. - smoothstep(1. - aa, 1. + aa * .5, r);
  sky += col * (kind == 1. ? .5 : .16) * exp(-max(0., r - 1.) * (kind == 1. ? 1.1 : 2.2)) * (1. - in_);
  if (in_ > 0.) {
    vec3 n = vec3(q, sqrt(max(0., 1. - r * r))); float lam = clamp(dot(n, normalize(vec3(-.55, .5, .62))), 0., 1.);
    if (kind < .5) { float a = n3(n * .17 + .3), cr = texture(uCells, n * .21).a, c2 = texture(uCells, n * .53 + .3).a; float pit = smoothstep(.34, .26, cr), rimC = smoothstep(.08, .0, abs(cr - .36)); o = col * (.62 + a * .6) * (1. - pit * .28 + rimC * .16 - smoothstep(.3, .2, c2) * .12) * (.07 + lam * 1.05); }
    else if (kind < 1.5) { float a = n3(n * .3 + uTime * .004); o = col * (1.5 + a * .9 + .5 * n.z); }
    else if (kind < 2.5) { // a porcelain plate with a painted border
      float an = atan(q.y, q.x), w = .012 + aa, well = smoothstep(.64, .6, r), lip = smoothstep(.05, .0, abs(r - .625)); float lines = smoothstep(w, .0, abs(r - .945) - .018) + smoothstep(w, .0, abs(r - .885) - .003) + smoothstep(w, .0, abs(r - .685) - .003);
      float wave = r - .785 - .038 * sin(an * 16.), vine = smoothstep(w, .0, abs(wave) - .004), dots = smoothstep(.028 + aa, .022, length(vec2(fract(an * 16. / 6.2832 + .25) - .5, (r - .785 + .032 * sin(floor(an * 16. / 6.2832 + .25) * 0. + 1.57)) * 7.5) * vec2(.31, .31) * vec2(1., .43))), rose = smoothstep(w, .0, abs(r - .17 - .05 * cos(an * 6.)) - .004) + smoothstep(w, .0, abs(r - .07) - .004) + smoothstep(w, .0, abs(r - .3) - .003);
      float shade = .55 + .5 * dot(normalize(vec3(q * (r < .625 ? .3 : .75), 1.)), normalize(vec3(-.55, .5, .62))); o = col * shade * .82; o = mix(o, mRing[i] * (.35 + .6 * shade), clamp(lines + vine + dots + rose * .7, 0., 1.) * .85); o *= 1. - lip * .22; o += pow(max(0., 1. - length(q - vec2(-.42, .5)) * 2.6), 2.) * .28; }
    else { float wob = .9 + .1 * n3(vec3(q * .16, .4)) , yolk = 1. - smoothstep(.0, .02, length(q - vec2(.06, -.03)) - .42 * wob); o = mix(vec3(1., .97, .9) * (.72 + .3 * lam), mix(vec3(1., .55, .08), vec3(1.3, .95, .3), smoothstep(.5, .0, length(q - vec2(-.08, .12)))) * 1.25, yolk); }
  }
  if (mInfo[i].z > 0.) { vec2 k = vec2(q.x * .94 + q.y * .34, (q.y * .94 - q.x * .34) * 4.2); float e = length(k), band_ = smoothstep(1.35, 1.42, e) * smoothstep(2.25, 2.15, e) * (.55 + .45 * sin(e * 34.)) ; float front = k.y < 0. ? 1. : 1. - in_; o = mix(o, mRing[i], band_ * front * .8); in_ = max(in_, band_ * front * .75); }
  return vec4(o, in_);
}
void main(){
  vec3 d = normalize(vD); float s = uTime * .0035; vec3 w = vec3(n3(d * .4 + s), n3(d * .4 + .4 - s), n3(d * .4 + .7 + s)) - .5; // the gas drifts, very slowly
  vec3 c = textureCube(cube, d + w * .035).rgb; c *= 1. + w.y * .16;
  for (int i = 0; i < 2; i++) if (mInfo[i].w > 0.) { vec4 m = disc(i, d, c); c = mix(c, m.rgb, m.a); }
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255. * max(.25, c.g * 1.5); // breaks up banding in slow gradients
  gl_FragColor = vec4(max(c, vec3(0.)), 1.);
}`;
const BAND = new THREE.Vector3(.62, .35, -.7).normalize(), v = new THREE.Vector3(); // the galaxy lies in the plane at right angles to this
const col = (v, d) => new THREE.Color(v ?? d), vec = a => new THREE.Vector3(...a), KIND = { moon: 0, sun: 1, plate: 2, egg: 3 };

export class Sky {
  constructor(scene, r) {
    this.r = r; const C = () => ({ value: new THREE.Color() }), F = v => ({ value: v }), V3 = () => ({ value: new THREE.Vector3() }), two = make => ({ value: [make(), make()] });
    const box = new THREE.BoxGeometry(2, 2, 2); this.root = new THREE.Group(); this.root.name = 'sky'; scene.add(this.root);
    this.paint = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, vertexShader: DIR, fragmentShader: PAINT, uniforms: { top: C(), mid: C(), low: C(), nebA: C(), nebB: C(), band: C(), horizon: C(), axis: V3(), bandN: V3(), nebK: F(1), bandK: F(1), horK: F(0), uNoise: volumes.noise, uCells: volumes.cells } });
    this.easel = new THREE.Scene(); const e = new THREE.Mesh(box, this.paint); e.frustumCulled = false; this.easel.add(e);
    this.dome = new THREE.Mesh(box, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: DIR, fragmentShader: DOME, uniforms: { cube: F(null), uTime: clock, mDir: two(() => new THREE.Vector3(0, 1, 0)), mR: two(() => new THREE.Vector3(1, 0, 0)), mU: two(() => new THREE.Vector3(0, 0, 1)), mCol: two(() => new THREE.Color()), mRing: two(() => new THREE.Color()), mInfo: two(() => new THREE.Vector4()), uNoise: volumes.noise, uCells: volumes.cells } }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 900; this.root.add(this.dome); this.stars = this.makeStars(4200); this.root.add(this.stars);
  }
  makeStars(n) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n * 2), tint = ['#fff4dc', '#ffd9a8', '#cfe0ff', '#ffc6d8', '#ffffff'].map(x => new THREE.Color(x));
    for (let i = 0; i < n; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - z * z), far = i % 5 < 2; v.set(q * Math.cos(a), q * Math.sin(a), z); if (far) v.addScaledVector(BAND, -v.dot(BAND) * (.8 + .2 * Math.random())).normalize(); p.set([v.x, v.y, v.z], i * 3); const t = tint[i % tint.length]; c.set([t.r, t.g, t.b], i * 3); s[i * 2] = far ? 1.2 + Math.random() * 1.6 : i % 43 === 0 ? 11 + Math.random() * 9 : 1.6 + Math.random() ** 4 * 4.2; s[i * 2 + 1] = Math.random() * 100; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('star', new THREE.BufferAttribute(s, 2)); this.count = n;
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: clock, px: { value: 1 }, k: { value: 1 }, mDir: this.dome.material.uniforms.mDir, mInfo: this.dome.material.uniforms.mInfo },
      vertexShader: 'attribute vec2 star; attribute vec3 color; uniform float uTime, px, k; uniform vec3 mDir[2]; uniform vec4 mInfo[2]; varying vec3 vC; varying float vBig; float clear(int i){ return mInfo[i].w * step(sqrt(1. - mInfo[i].x * mInfo[i].x), dot(position, mDir[i])); } void main(){ vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; float s = star.x * px, tw = .72 + .28 * sin(uTime * (.8 + fract(star.y) * 2.4) + star.y); vBig = step(9., star.x); gl_PointSize = max(s, 1.8); vC = color * tw * k * min(1., s / 1.8) * (vBig > 0. ? 1.5 : .95) * (1. - max(clear(0), clear(1))); }',
      fragmentShader: 'varying vec3 vC; varying float vBig; void main(){ vec2 q = abs(gl_PointCoord - .5) * 2.; float r = length(q), a = smoothstep(1., 0., r); a *= a; if (vBig > 0.) { float g = max(0., 1. - r); a = pow(g, 5.) * 1.6 + g * g * (.012 / (q.x + .02) + .012 / (q.y + .02)) * .9; } gl_FragColor = vec4(vC * a, 1.); }' }));
    m.frustumCulled = false; m.renderOrder = -900; return m;
  }
  // Paints a level's sky. Called by View.setLook.
  set(L, size = 640) {
    makeVolumes(); const s = L.sky || ['#1b1440', '#4a2f7a', '#c86a8a'], u = this.paint.uniforms, n = L.nebula || []; u.top.value.set(s[0]); u.mid.value.set(s[1]); u.low.value.set(s[2]); u.nebA.value.copy(col(n[0], s[2])); u.nebB.value.copy(n[1] ? col(n[1]) : col(s[1]).offsetHSL(.12, .1, .12)); u.nebK.value = n[2] ?? 1;
    u.axis.value.copy(vec(L.axis || (L.horizon ? [0, 1, 0] : [.25, .9, .35]))).normalize(); u.bandN.value.copy(BAND); u.bandK.value = L.band === false ? 0 : .55; u.band.value.copy(L.band ? col(L.band) : col(s[2]).lerp(col('#ffe9d0'), .45)); u.horizon.value.copy(col(L.horizon === true ? s[2] : L.horizon || '#000')); u.horK.value = L.horizon ? 1 : 0;
    if (!this.cube || this.cube.width !== size) { this.cube?.dispose(); this.cube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }); this.eye = new THREE.CubeCamera(.1, 10, this.cube); }
    this.eye.update(this.r, this.easel); const d = this.dome.material.uniforms; d.cube.value = this.cube.texture; const moons = [].concat(L.moon || []);
    for (let i = 0; i < 2; i++) { const m = moons[i]; d.mInfo.value[i].w = 0; if (!m) continue; const D = d.mDir.value[i].copy(vec(m.dir || [.5, .45, .7])).normalize(), R = d.mR.value[i].set(0, 1, 0).cross(D); if (R.lengthSq() < .01) R.set(1, 0, 0); R.normalize(); d.mU.value[i].crossVectors(D, R); d.mCol.value[i].set(m.color || { sun: '#ffd58a', plate: '#f4ecff' }[m.kind] || '#e9dcc4'); d.mRing.value[i].set(m.ring || { plate: '#5f7fd8' }[m.kind] || '#ffcf9a'); d.mInfo.value[i].set(Math.sin((m.size || 14) * Math.PI / 360), KIND[m.kind] ?? 0, m.ring && m.kind !== 'plate' ? 1 : 0, 1); }
    const k = L.stars ?? .7; this.stars.geometry.setDrawRange(0, Math.round(this.count * Math.min(1, k * 1.2))); this.stars.visible = k > 0; this.stars.material.uniforms.k.value = .5 + .7 * k;
  }
  update(pxH) { this.stars.material.uniforms.px.value = pxH / 1000; }
}
