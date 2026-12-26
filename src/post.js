// Mobile-sized post stack: bloom, tilt-shift "miniature" blur, vignette and colour grade.
import * as THREE from '../vendor/three.module.min.js';
const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });

export class Post {
  constructor(r) {
    this.r = r; this.on = true; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.a = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(4, 4, o)); this.b = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(4, 4, o));
    this.soft = new THREE.WebGLRenderTarget(4, 4, o); this.soft2 = new THREE.WebGLRenderTarget(4, 4, o);
    this.bright = mk(`uniform sampler2D t; uniform vec2 d; vec3 g(vec2 o){ return min(texture2D(t, v + o * d).rgb, vec3(6.)); } void main(){ vec3 c = (g(vec2(1.)) + g(vec2(-1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.))) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.82, 1.5, l), 1.); }`, { t: T(), d: V2() });
    this.copy = mk(`uniform sampler2D t; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(6.)), 1.); }`, { t: T() });
    this.blur = mk(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .227;
      c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * .316;
      c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`, { t: T(), d: V2() });
    this.out = mk(`uniform sampler2D t, s, b0, b1, b2; uniform float tilt, focus, hurt, aspect;
      void main(){
        vec3 c = texture2D(t, v).rgb;
        float k = smoothstep(.2, .52, abs(v.y - focus)) * tilt;
        c = mix(c, texture2D(s, v).rgb, k);
        c += texture2D(b0, v).rgb * .35 + texture2D(b1, v).rgb * .4 + texture2D(b2, v).rgb * .5;
        vec2 q = (v - .5) * vec2(min(aspect, 1.25), 1.); float vg = smoothstep(.25, .95, length(q));
        c *= 1. - vg * .55; c = mix(c, vec3(.75, .12, .16), hurt * vg);
        float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.14);
        c = mix(c, c * vec3(.93, .92, 1.12), 1. - smoothstep(0., .5, l));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { t: T(), s: T(), b0: T(), b1: T(), b2: T(), tilt: { value: 1 }, focus: { value: .46 }, hurt: { value: 0 }, aspect: { value: 1 } });
    this.out.toneMapped = true;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.quad.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.quad);
  }
  size(w, h) {
    this.main.setSize(w, h); this.out.uniforms.aspect.value = w / h;
    const q = Math.max(1, Math.min(w, h) / 1100); this.bright.uniforms.d.value.set(q / w, q / h); // above 1100 lines the glow and blur keep their size on screen, at no extra cost
    [4, 8, 16].forEach((k, i) => { const x = Math.max(2, w / k / q | 0), y = Math.max(2, h / k / q | 0); this.a[i].setSize(x, y); this.b[i].setSize(x, y); });
    this.soft.setSize(w / 3 / q | 0, h / 3 / q | 0); this.soft2.setSize(w / 3 / q | 0, h / 3 / q | 0);
  }
  pass(m, src, dst) { m.uniforms.t.value = src; this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.sc, this.cam); }
  gauss(a, b) { const d = this.blur.uniforms.d.value; d.set(1 / a.width, 0); this.pass(this.blur, a.texture, b); d.set(0, 1 / a.height); this.pass(this.blur, b.texture, a); }
  render(scene, cam) {
    const r = this.r; if (!this.on) { r.setRenderTarget(null); r.render(scene, cam); return; }
    r.setRenderTarget(this.main); r.render(scene, cam);
    this.pass(this.bright, this.main.texture, this.a[0]); this.gauss(this.a[0], this.b[0]);
    for (const i of [1, 2]) { this.pass(this.copy, this.a[i - 1].texture, this.a[i]); this.gauss(this.a[i], this.b[i]); }
    if (this.out.uniforms.tilt.value > 0) { this.pass(this.copy, this.main.texture, this.soft); this.gauss(this.soft, this.soft2); }
    const u = this.out.uniforms; u.s.value = this.soft.texture; [0, 1, 2].forEach(i => u['b' + i].value = this.a[i].texture);
    this.pass(this.out, this.main.texture, null);
  }
}
