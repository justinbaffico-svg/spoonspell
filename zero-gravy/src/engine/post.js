// The final image: HDR scene with antialiasing, contact shading, bloom, lens warp, colour grade, vignette,
// then a smoothing and sharpening upscale to the real screen size.
//   post.flash('#fff', .8)   a flash of colour that fades by itself
//   post.warp(1)             a radial lens stretch that eases back (launches, portals, folding moments)
//   post.hurt(1)             red edges
//   post.grade({...})        set from look.grade, see `grade` below
import * as THREE from '../../vendor/three.module.min.js';
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mk = (fs, u, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, defines, depthTest: false, depthWrite: false, toneMapped: false });
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() }), F = v => ({ value: v }), C = c => ({ value: new THREE.Color(c) });
const HALF = { type: THREE.HalfFloatType, depthBuffer: false }, MIPS = 6;

// Contact shading: how much of the space just above each point is blocked by nearby things. Half size.
const AO = `
uniform highp sampler2D depth; uniform vec2 ray, texel, lens; uniform float reach;
// The point in view space at a picture position, taken from the exact centre of a depth pixel (in between, flat floors would show stripes).
vec3 at(vec2 u){ ivec2 i = clamp(ivec2(u / texel), ivec2(0), ivec2(1. / texel) - 1); float z = lens.x / (texelFetch(depth, i, 0).r - lens.y); return vec3(((vec2(i) + .5) * texel * 2. - 1.) * ray * z, z); }
void main(){
  vec2 v = (floor(gl_FragCoord.xy) * 2. + .5) * texel; vec3 p = at(v); if (p.z > 140.) { gl_FragColor = vec4(1., 999., 0., 1.); return; }
  vec3 l = at(v - vec2(texel.x, 0.)), r = at(v + vec2(texel.x, 0.)), d = at(v - vec2(0., texel.y)), u = at(v + vec2(0., texel.y));
  vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, dy = abs(d.z - p.z) < abs(u.z - p.z) ? p - d : u - p; vec3 n = normalize(cross(dy, dx));
  float px = clamp(reach / p.z / ray.y * .5, 0., .16), spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sum = 0.;
  for (int i = 0; i < TAPS; i++) { float k = (float(i) + .5) / float(TAPS), a = spin + float(i) * 2.399963; vec2 o = vec2(cos(a), sin(a)) * k * px * vec2(ray.y / ray.x, 1.); vec3 q = at(v + o) - p; float dd = dot(q, q); sum += max(0., dot(q, n) / sqrt(dd + 1e-6) - .12) * max(0., 1. - dd / (reach * reach)); }
  float ao = clamp(1. - sum * 2.1 / float(TAPS), 0., 1.); gl_FragColor = vec4(mix(ao, 1., smoothstep(70., 130., p.z)), p.z, 0., 1.);
}`;
const AO_BLUR = `uniform sampler2D t; uniform vec2 d; void main(){ vec2 c = texture2D(t, v).rg; float s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(t, v + d * float(i)).rg; float k = exp(-float(i * i) * .12) * max(0., 1. - abs(q.g - c.g) / (.03 * c.g + .05)); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.g, 0., 1.); }`;
// Bloom goes down and back up a chain of ever smaller images, which gives a wide glow without flicker.
const DOWN = `uniform sampler2D t; uniform vec2 d; uniform float knee; vec3 g(float x, float y){ return min(texture2D(t, v + vec2(x, y) * d).rgb, vec3(12.)); }
vec3 weigh(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b)) * .25 * step(.001, knee)); }
void main(){ vec3 c = weigh(g(0., 0.)) * .125 + (weigh(g(-1., 1.)) + weigh(g(1., 1.)) + weigh(g(-1., -1.)) + weigh(g(1., -1.))) * .125 + (weigh(g(-2., 2.)) + weigh(g(2., 2.)) + weigh(g(-2., -2.)) + weigh(g(2., -2.))) * .03125 + (weigh(g(0., 2.)) + weigh(g(0., -2.)) + weigh(g(-2., 0.)) + weigh(g(2., 0.))) * .0625;
  if (knee > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(knee * .8, knee * 1.7, l) + .012; } gl_FragColor = vec4(max(c, vec3(0.)), 1.); }`;
const UP = `uniform sampler2D t; uniform vec2 d; uniform float k; vec3 g(float x, float y){ return texture2D(t, v + vec2(x, y) * d).rgb; }
void main(){ vec3 c = g(0., 0.) * 4. + (g(-1., 0.) + g(1., 0.) + g(0., 1.) + g(0., -1.)) * 2. + g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.); gl_FragColor = vec4(c / 16. * k, 1.); }`;
const MIX = `
uniform sampler2D t, glow, ao; uniform float aoK, bloom, hurt, flashK, warp, aspect, exposure, contrast, saturation, vignette, time; uniform vec3 flashC, shade, light;
vec3 tone(vec3 c){ // keeps toy colours saturated, rolls highlights off softly toward white
  c *= exposure; float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .56) return c;
  float n = 1. - .1936 / (p + .44 - .56); c *= n / p; return mix(c, vec3(n), 1. - 1. / (.22 * (p - n) + 1.)); }
void main(){
  vec2 q = v - .5; float r2 = dot(q * vec2(min(aspect, 1.8), 1.), q * vec2(min(aspect, 1.8), 1.)); vec2 u = v; vec3 c;
  if (warp > .002) { // stretch toward the rim, with a little colour split and streaking
    u = .5 + q * (1. - warp * .42 * r2 - warp * .05); c = vec3(0.); vec2 s = q * r2 * warp * .11; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5);
    for (int i = 0; i < 6; i++) { float k = (float(i) + j) / 6.; vec3 w = vec3(1.6 - k * 1.2, 1., .4 + k * 1.2); c += texture2D(t, u - s * k).rgb * w; } c /= 6.;
  } else c = texture2D(t, u).rgb;
  c = min(c, vec3(40.));
  if (aoK > 0.) { float a = mix(1., texture2D(ao, u).r, aoK * (1. - smoothstep(1., 2.2, max(c.r, max(c.g, c.b))))); c *= mix(vec3(.2, .13, .27), vec3(1.), a); }
  c += texture2D(glow, u).rgb * bloom;
  float vg = smoothstep(.12, .95, r2 * 1.5); c *= 1. - vg * vignette; c = mix(c, vec3(.85, .06, .12), hurt * smoothstep(.02, .55, r2)); c = mix(c, flashC, flashK);
  float l = dot(c, vec3(.3, .59, .11)); c *= mix(shade, light, smoothstep(.0, .75, l)); c = max(vec3(0.), mix(vec3(l), c, saturation)); c = tone(c); l = dot(c, vec3(.3, .59, .11)); vec3 k = c * (l * (3. - 2. * l)); c = mix(c, mix(k, c * c * (3. - 2. * c), .3), contrast); // contrast mostly by brightness, so hues stay as painted
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(.41666)) - .055, step(.0031308, c)); float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); gl_FragColor = vec4(c + (n - .5) / 255., dot(c, vec3(.3, .59, .11)));
}`;
// Smooths remaining jagged edges, then sharpens a touch, at the size of the real screen.
const FINISH = `
uniform sampler2D t; uniform vec2 d; uniform float sharp;
void main(){
  vec4 m = texture2D(t, v); float n = texture2D(t, v + vec2(0., d.y)).a, s = texture2D(t, v - vec2(0., d.y)).a, e = texture2D(t, v + vec2(d.x, 0.)).a, w = texture2D(t, v - vec2(d.x, 0.)).a;
  float hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), range = hi - lo; vec3 c = m.rgb;
  if (range > max(.05, hi * .13)) {
    float ne = texture2D(t, v + d).a, sw = texture2D(t, v - d).a, nw = texture2D(t, v + vec2(-d.x, d.y)).a, se = texture2D(t, v + vec2(d.x, -d.y)).a;
    vec2 g = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)); float soft = max((nw + ne + sw + se) * .03125, .0078); g = clamp(g / (min(abs(g.x), abs(g.y)) + soft), -6., 6.) * d;
    vec3 a = .5 * (texture2D(t, v + g * (1. / 3. - .5)).rgb + texture2D(t, v + g * (2. / 3. - .5)).rgb), b = a * .5 + .25 * (texture2D(t, v - g * .5).rgb + texture2D(t, v + g * .5).rgb); float l = dot(b, vec3(.3, .59, .11)); c = l < lo || l > hi ? a : b;
  } else { vec3 around = (texture2D(t, v + vec2(0., d.y)).rgb + texture2D(t, v - vec2(0., d.y)).rgb + texture2D(t, v + vec2(d.x, 0.)).rgb + texture2D(t, v - vec2(d.x, 0.)).rgb) * .25; c += (c - around) * sharp; }
  gl_FragColor = vec4(c, 1.);
}`;

export class Post {
  constructor(r) {
    this.r = r; this.on = !!(r.extensions.get('EXT_color_buffer_float') || r.extensions.get('EXT_color_buffer_half_float')); /* a few graphics chips cannot draw into such buffers: then the plain picture, instead of a black one */ this.tier = 2; this.last = 0; this.calm = false; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.w = this.h = this.W = this.H = 4;
    this.down = Array.from({ length: MIPS }, () => new THREE.WebGLRenderTarget(4, 4, HALF));
    this.aoA = new THREE.WebGLRenderTarget(4, 4, HALF); this.aoB = new THREE.WebGLRenderTarget(4, 4, HALF); this.flat = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const ao = taps => mk(AO, { depth: T(), ray: V2(), texel: V2(), lens: V2(), reach: F(1.1) }, { TAPS: taps }); this.aoM = [null, ao(8), ao(14)]; this.aoBlur = mk(AO_BLUR, { t: T(), d: V2() });
    this.downM = mk(DOWN, { t: T(), d: V2(), knee: F(0) }); this.upM = mk(UP, { t: T(), d: V2(), k: F(1) }); this.upM.blending = THREE.AdditiveBlending; this.upM.transparent = true;
    this.out = mk(MIX, { t: T(), glow: T(), ao: T(), aoK: F(0), bloom: F(.12), hurt: F(0), flashK: F(0), flashC: C('#fff'), warp: F(0), aspect: F(1), exposure: F(1.07), contrast: F(.45), saturation: F(1.1), vignette: F(.35), shade: C('#fff'), light: C('#fff'), time: F(0) });
    this.fin = mk(FINISH, { t: T(), d: V2(), sharp: F(.18) }); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad); this.build();
  }
  // The main picture buffer. Lower tiers take fewer edge samples; the finishing pass makes up for it.
  build() {
    const samples = [2, 4, 4][this.tier]; if (this.main?.samples === samples) return; this.main?.depthTexture?.dispose(); this.main?.dispose();
    this.main = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType) });
  }
  // look.grade: { exposure 1, contrast .45 (0..1), saturation 1.06, vignette .35, bloom 1, shadows: color, lights: color }
  // shadows and lights tint dark and bright parts; keep them near white, for example '#e8e4ff'.
  grade(g = {}) { const u = this.out.uniforms; u.exposure.value = 1.02 * (g.exposure ?? 1); u.contrast.value = g.contrast ?? .45; u.saturation.value = g.saturation ?? 1.06; u.vignette.value = g.vignette ?? .35; u.bloom.value = .12 * (g.bloom ?? 1); u.shade.value.set(g.shadows || '#f0ecff'); u.light.value.set(g.lights || '#fffaf2'); }
  flash(color = '#fff', k = 1) { const u = this.out.uniforms; k *= this.calm ? .35 : 1; if (k < u.flashK.value) return; u.flashC.value.set(color); u.flashK.value = Math.min(1, k); }
  warp(k = 1) { const u = this.out.uniforms.warp; u.value = Math.max(u.value, Math.min(1.5, k) * (this.calm ? .25 : 1)); }
  hurt(k = 1) { this.out.uniforms.hurt.value = Math.max(this.out.uniforms.hurt.value, k * .8); }
  // w, h: size the scene is drawn at. W, H: size of the canvas.
  size(w, h, W = w, H = h) {
    this.w = w; this.h = h; this.W = W; this.H = H; this.build(); this.main.setSize(w, h); this.flat.setSize(w, h); this.out.uniforms.aspect.value = w / h; const half = x => Math.max(2, x >> 1); this.aoA.setSize(half(w), half(h)); this.aoB.setSize(half(w), half(h));
    let x = half(w), y = half(h); for (let i = 0; i < MIPS; i++) { this.down[i].setSize(x, y); x = half(x); y = half(y); }
  }
  pass(m, src, dst) { if (m.uniforms.t) m.uniforms.t.value = src; this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.sc, this.cam); }
  contact(cam) {
    const m = this.aoM[this.tier], u = m.uniforms, t = Math.tan(cam.fov * Math.PI / 360), n = cam.near, f = cam.far, b = this.aoBlur.uniforms.d.value; u.depth.value = this.main.depthTexture; u.ray.value.set(t * cam.aspect, t); u.texel.value.set(1 / this.w, 1 / this.h); u.lens.value.set(n * f / (n - f), f / (f - n)); // turns stored depth back into metres
    this.pass(m, null, this.aoA); b.set(1 / this.aoA.width, 0); this.pass(this.aoBlur, this.aoA.texture, this.aoB); b.set(0, 1 / this.aoA.height); this.pass(this.aoBlur, this.aoB.texture, this.aoA);
  }
  bloom() {
    const r = this.r, D = this.down, d = this.downM.uniforms, u = this.upM.uniforms; let src = this.main;
    for (let i = 0; i < MIPS; i++) { d.d.value.set(1 / src.width, 1 / src.height); d.knee.value = i ? 0 : 1; this.pass(this.downM, src.texture, D[i]); src = D[i]; }
    // on the way up each step is added onto the image already stored at that size
    const keep = r.autoClear; r.autoClear = false; for (let i = MIPS - 2; i >= 0; i--) { u.d.value.set(1 / D[i + 1].width, 1 / D[i + 1].height); u.k.value = 1.05; this.pass(this.upM, D[i + 1].texture, D[i]); } r.autoClear = keep; return D[0].texture;
  }
  fade() { const now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000), u = this.out.uniforms, ease = (k, rate) => { u[k].value *= Math.exp(-rate * dt); if (u[k].value < .002) u[k].value = 0; }; this.last = now; ease('flashK', 5); ease('warp', 3.2); ease('hurt', 2.8); }
  render(scene, cam) {
    const r = this.r, u = this.out.uniforms; if (!this.on) { r.setRenderTarget(null); r.render(scene, cam); return; } r.setRenderTarget(this.main); r.render(scene, cam); this.info = { ...r.info.render }; this.fade();
    u.aoK.value = this.tier > 0 ? 1 : 0; if (this.tier > 0) { this.contact(cam); u.ao.value = this.aoA.texture; } u.glow.value = this.bloom(); this.pass(this.out, this.main.texture, this.flat);
    this.fin.uniforms.d.value.set(1 / this.w, 1 / this.h); this.pass(this.fin, this.flat.texture, null);
  }
}
