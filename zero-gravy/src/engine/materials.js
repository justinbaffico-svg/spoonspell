// Named materials shared by everything. All geometry carries vertex colours, so one material serves many colours.
//
// How it works: every MeshStandardMaterial in the game (ours, and plain ones made elsewhere for characters)
// passes through `patch` below, which adds coloured rim light and a soft fill so nothing ever goes black.
// Materials from matFor(name) also get a "kind": a scrap of shader that draws surface detail (wood grain,
// toast pores, flowing gravy) from the position inside the object, so no textures or UVs are needed.
import * as THREE from '../../vendor/three.module.min.js';

// Shared by every material. View and sky update these; setting one changes the whole game at once.
export const rim = { value: new THREE.Color('#8f7bff') }, clock = { value: 0 };
export const lit = { fill: { value: new THREE.Color('#5a5080') }, upView: { value: new THREE.Vector3(0, 1, 0) }, rimK: { value: 1 } };

// The peephole: solid things between the camera and the hero dissolve in a soft circle, so the hero is never
// lost behind a pillar. `size` is its radius in metres (0 turns it off). The camera sets these every frame.
export const peep = { eye: { value: new THREE.Vector3() }, hero: { value: new THREE.Vector3() }, up: { value: new THREE.Vector3(0, 1, 0) }, size: { value: 0 } };
const PEEP_VARS = 'uniform vec3 uPeepEye, uPeepHero, uPeepUp; uniform float uPeep;\n';
// `view` is the shader expression for the vector from the surface to the camera, in view space. The floor the hero
// stands on is spared, and other cameras (portals, reflections) are left alone.
const PEEP = view => `
if (uPeep > .01 && distance(cameraPosition, uPeepEye) < .02) {
  vec3 pw = -(${view}) * mat3(viewMatrix), pa = uPeepHero - uPeepEye; float pl = length(pa), pt = dot(pw, pa) / pl;
  if (pt < pl - 1.2 && dot(uPeepEye + pw - uPeepHero, uPeepUp) > -.62) { float pr = uPeep * mix(.55, 1., clamp(pt / pl, 0., 1.)), pd = length(pw - pa / pl * pt); if (smoothstep(pr, pr * .62, pd) > .02 + .98 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard; }
}
`;
const peepInto = u => { u.uPeepEye = peep.eye; u.uPeepHero = peep.hero; u.uPeepUp = peep.up; u.uPeep = peep.size; };

// ---- noise volumes ----------------------------------------------------------
// Three small 3D textures replace all noise maths in shaders: one lookup, smooth, and already
// antialiased far away because the graphics card blends the smaller copies.
//   noise  rgb = slope of the noise (for bumps), a = its height
//   cells  rgb = slope, a = distance to the nearest of many scattered points (pores, bubbles)
//   edge   r = distance to the border between two cells (cracks), g = a random number per cell
const N = 64;
export const volumes = { noise: { value: null }, cells: { value: null }, edge: { value: null } };
function texture3D(data, format) {
  const t = new THREE.Data3DTexture(data, N, N, N); t.format = format; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
function random(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Adds one octave of smooth noise that repeats at the edges. `f` is how many bumps fit across the volume.
// Each grid corner holds a random slope (not a random height), which avoids boxy, grid-aligned blotches.
function octave(out, f, amp, rnd) {
  const g = new Float32Array(f * f * f * 3), I0 = new Int32Array(N), I1 = new Int32Array(N), F = new Float32Array(N), D = new Float32Array(N);
  for (let i = 0; i < g.length; i += 3) { const z = rnd() * 2 - 1, t = rnd() * 6.283, q = Math.sqrt(1 - z * z); g[i] = q * Math.cos(t); g[i + 1] = q * Math.sin(t); g[i + 2] = z; }
  for (let i = 0; i < N; i++) { const u = (i + .5) / N * f, a = Math.floor(u), k = u - a; I0[i] = a % f; I1[i] = (a + 1) % f; D[i] = k; F[i] = k * k * k * (k * (k * 6 - 15) + 10); }
  const dot = (i, x, y, z) => g[i * 3] * x + g[i * 3 + 1] * y + g[i * 3 + 2] * z, mix = (a, b, k) => a + (b - a) * k;
  let n = 0; for (let z = 0; z < N; z++) { const z0 = I0[z] * f * f, z1 = I1[z] * f * f, dz = D[z], fz = F[z]; for (let y = 0; y < N; y++) { const y0 = I0[y] * f, y1 = I1[y] * f, dy = D[y], fy = F[y]; for (let x = 0; x < N; x++) {
    const x0 = I0[x], x1 = I1[x], dx = D[x], fx = F[x];
    out[n++] += amp * mix(mix(mix(dot(z0 + y0 + x0, dx, dy, dz), dot(z0 + y0 + x1, dx - 1, dy, dz), fx), mix(dot(z0 + y1 + x0, dx, dy - 1, dz), dot(z0 + y1 + x1, dx - 1, dy - 1, dz), fx), fy), mix(mix(dot(z1 + y0 + x0, dx, dy, dz - 1), dot(z1 + y0 + x1, dx - 1, dy, dz - 1), fx), mix(dot(z1 + y1 + x0, dx, dy - 1, dz - 1), dot(z1 + y1 + x1, dx - 1, dy - 1, dz - 1), fx), fy), fz);
  } } }
}
// Packs a height field with its slope. `steep` scales the slope into the 0..255 range.
function withSlope(h, steep) {
  const out = new Uint8Array(N * N * N * 4), at = (x, y, z) => h[(x & 63) + (y & 63) * N + (z & 63) * N * N], b = v => Math.max(0, Math.min(255, 127.5 + v * steep * 127.5));
  let n = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { out[n] = b(at(x + 1, y, z) - at(x - 1, y, z)); out[n + 1] = b(at(x, y + 1, z) - at(x, y - 1, z)); out[n + 2] = b(at(x, y, z + 1) - at(x, y, z - 1)); out[n + 3] = Math.max(0, Math.min(255, h[n / 4] * 255)); n += 4; }
  return out;
}
export function makeVolumes() {
  if (volumes.noise.value) return; const rnd = random(77), h = new Float32Array(N * N * N); for (const [f, a] of [[4, .55], [8, .32], [16, .2]]) octave(h, f, a, rnd);
  let sq = 0; for (const v of h) sq += v * v; const k = .19 / Math.sqrt(sq / h.length); for (let i = 0; i < h.length; i++) h[i] = Math.max(0, Math.min(1, .5 + h[i] * k)); volumes.noise.value = texture3D(withSlope(h, 5), THREE.RGBAFormat);
  const C = 8, W = N / C, pts = Float32Array.from({ length: C * C * C * 4 }, () => rnd()), f1 = new Float32Array(N * N * N), e = new Uint8Array(N * N * N * 2); let n = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x / W, Y = y / W, Z = z / W, cx = X | 0, cy = Y | 0, cz = Z | 0; let a = 9, b = 9, id = 0;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((cz + k) & 7) * 64 + ((cy + j) & 7) * 8 + ((cx + i) & 7)) * 4, dx = cx + i + pts[q] - X, dy = cy + j + pts[q + 1] - Y, dz = cz + k + pts[q + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < a) { b = a; a = d; id = pts[q + 3]; } else if (d < b) b = d; }
    f1[n] = Math.min(1, Math.sqrt(a)); e[n * 2] = Math.min(255, (Math.sqrt(b) - Math.sqrt(a)) * 255); e[n * 2 + 1] = id * 255; n++;
  }
  volumes.cells.value = texture3D(withSlope(f1, 3), THREE.RGBAFormat); volumes.edge.value = texture3D(e, THREE.RGFormat);
}

// ---- shader pieces ------------------------------------------------------------
const VERT = `
varying vec3 vObj, vObjN; uniform float uTime;`;
const VERT_POS = `
vObj = position; vObjN = normal;
#ifdef USE_INSTANCING
  vObj += instanceMatrix[3].xyz * .37; // so that neighbours do not look identical
#endif
#ifdef ZG_WOBBLE
  { float w = sin(uTime * 3.1 + dot(position, vec3(2.1, 1.3, 1.7))) + .6 * sin(uTime * 4.3 + dot(position, vec3(-1.1, 2.6, 1.9))); transformed += objectNormal * w * .022; }
#endif
`;
const FRAG = `
varying vec3 vObj, vObjN;
uniform float uTime, uRimK; uniform vec3 uRim, uFill, uUpView; uniform mat3 normalMatrix;
uniform highp sampler3D uNoise, uCells, uEdge;
const mat3 TILT = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
vec4 nz(vec3 p){ vec4 t = texture(uNoise, p); return vec4(t.rgb * 2. - 1., t.a); }
// Same, turned to an odd angle so that nothing lines up with floors and walls. Use nz only for directional grain.
vec4 nr(vec3 p){ vec4 t = nz(TILT * p); return vec4(t.rgb * TILT, t.a); }
vec4 cl(vec3 p){ vec4 t = texture(uCells, p); return vec4(t.rgb * 2. - 1., t.a); }
float luma(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
`;
// Runs right after the vertex colour is known. Kinds may change C (colour), and set zBump, zRough, zGlow, zAlpha.
const DETAIL = kind => `
vec3 zBump = vec3(0.); float zRough = 0., zRim = 1., zAlpha = 1.; vec3 zGlow = vec3(0.);
// How sharply the surface bends here: 0 on flats, large on rounded edges. Used for worn, light-catching edges.
float zCurve = min(40., length(fwidth(vNormal)) / max(1e-4, length(fwidth(vViewPosition)))), zEdge = smoothstep(2.5, 9., zCurve) * smoothstep(-.7, .2, dot(normalize(vNormal), uUpView));
{ vec3 C = diffuseColor.rgb, P = vObj; ${kind} diffuseColor.rgb = max(C, vec3(0.)); }
`;
const KINDS = {
  // Matte paint with faint brush strokes, warm and cool drift, and lighter rubbed edges.
  toy: { o: { roughness: .46 }, mirror: 1.95, f: `
    vec4 a = nr(P * .083), b = nr(P * .71 + .3), s = nz(P * vec3(.9, 5.5, .9));
    C *= 1. + (a.a - .5) * .2 + (b.a - .5) * .05 + (s.a - .5) * .03; C *= mix(vec3(.96, .99, 1.05), vec3(1.05, 1., .94), a.a);
    C = mix(C, C * 1.22 + .035, zEdge * .55); zRough = (b.a - .5) * .12 + (s.a - .5) * .06; zBump = b.rgb * .012 + s.rgb * .006;` },
  // Porcelain: glossy, with a slow ripple in the glaze and a scatter of kiln speckles.
  glaze: { o: { roughness: .1 }, mirror: 4.16, f: `
    vec4 a = nr(P * .11), b = nr(P * .37); vec4 d = cl(P * .8); float id = texture(uEdge, P * .8).g, dot_ = smoothstep(.17, .1, d.a) * step(.72, id);
    C *= 1. + (a.a - .5) * .2; C = mix(C, C * .55 + vec3(.02, .01, .0), dot_ * .55); C = mix(C, C * 1.15 + .05, zEdge * .4);
    zRough = (b.a - .5) * .08; zBump = b.rgb * .035;` },
  // Brushed steel.
  metal: { o: { roughness: .22, metalness: 1 }, mirror: 3.77, f: `
    vec4 a = nr(P * .21), s = nz(P * vec3(.35, 9., .35)); C = C * .88 + .06; C *= 1. + (a.a - .5) * .22 + (s.a - .5) * .12; C = mix(C, C * 1.25 + .06, zEdge * .5);
    zRough = (a.a - .5) * .22 + (s.a - .5) * .2; zBump = s.rgb * vec3(.02, .035, .02) + a.rgb * .03;` },
  // Old polished brass: warm, slightly hammered, browner in the hollows.
  brass: { o: { roughness: .24, metalness: 1 }, mirror: 4.03, f: `
    vec4 a = nr(P * .17), h = cl(P * .55), b = nr(P * .8); C *= vec3(1.12, 1., .82); float patina = smoothstep(.52, .8, a.a);
    C = mix(C, C * vec3(.62, .55, .5), patina * .55); C = mix(C, C * 1.3 + .05, zEdge * .55); zRough = patina * .2 + (b.a - .5) * .14; zBump = h.rgb * .055 + b.rgb * .02;` },
  // Grain runs along the body's X axis; rings are centred on it.
  wood: { o: { roughness: .5 }, mirror: 2.08, f: `
    vec4 w = nz(P * vec3(.035, .19, .19)), fib = nz(P * vec3(.55, 6.5, 6.5)); float r = length(P.yz + vec2(1.7, .6)) * 2.3 + (w.a - .5) * 5.5 + P.x * .08;
    float aa = fwidth(r), g = fract(r), ring = smoothstep(0., .72, g) * (1. - smoothstep(.86, 1., g)); ring = mix(ring, .42, smoothstep(.35, 1., aa));
    C *= mix(vec3(1.16, 1.12, 1.04), vec3(.62, .52, .45), ring * .72); C *= 1. + (fib.a - .5) * .34; C = mix(C, C * 1.25 + .03, zEdge * .6);
    zRough = (fib.a - .5) * .3 + ring * .08; zBump = fib.rgb * vec3(.02, .07, .07);` },
  // Mottled stone with pits and a few hairline cracks.
  stone: { o: { roughness: .86 }, f: `
    vec4 a = nr(P * .06), b = nr(P * .31 + .2), c = nr(P * 1.7); vec3 q = P * .085 + b.rgb * .012; float crack = 1. - smoothstep(.0, .05 , texture(uEdge, q).r);
    float fadeC = smoothstep(.03, .004, length(fwidth(q))); crack *= smoothstep(.45, .65, a.a) * fadeC; C *= .88 + (a.a - .5) * .3 + (b.a) * .24; C *= mix(vec3(.93, .97, 1.08), vec3(1.07, 1.01, .92), b.a);
    C *= 1. + (c.a - .5) * .2; C *= 1. - crack * .55; C = mix(C, C * 1.35 + .04, zEdge * .7); zRough = (c.a - .5) * .2; zBump = b.rgb * .12 + c.rgb * .12;` },
  // Toast and biscuit: open pores, scorched patches and pale crumbs.
  crumb: { o: { roughness: .92 }, f: `
    vec4 a = nr(P * .07), b = nr(P * .5), p1 = cl(P * .42 + b.rgb * .01), p2 = cl(P * 1.15 + .4); float k1 = smoothstep(.36, .12, p1.a), k2 = smoothstep(.42, .1, p2.a);
    C *= .92 + (a.a - .5) * .55 + (b.a - .5) * .25; C = mix(C, C * vec3(.62, .42, .26), smoothstep(.55, .85, a.a) * .6); C = mix(C, C * vec3(.5, .37, .28), k1 * .8 + k2 * .35 * (1. - k1));
    C = mix(C, C * 1.12 + vec3(.05, .035, .01), smoothstep(.55, .8, p2.a) * .6); C = mix(C, C * vec3(.72, .56, .42), zEdge * .5); zBump = -p1.rgb * k1 * .55 - p2.rgb * (.12 + k2 * .3) + b.rgb * .08; zRough = .05;` },
  // Set jelly: glows through at the edges, deep in the middle, with tiny trapped bubbles.
  jelly: { o: { roughness: .1, transparent: true, opacity: 1 }, mirror: 3.90, wobble: true, f: `
    vec4 a = nr(P * .16 + uTime * .006), bub = cl(P * .9); float face = saturate(dot(normalize(vNormal), normalize(vViewPosition))), id = texture(uEdge, P * .9).g;
    float b1 = smoothstep(.2, .12, bub.a) * step(.6, id); vec3 deep = C * C * 1.1 + C * .12, thin = C * 1.25 + .05; C = mix(thin, deep, pow(face, 1.6) * .75); zGlow = thin * (.3 + .35 * pow(1. - face, 2.)) + b1 * thin * .5; C *= .8 + a.a * .4;
    zAlpha = mix(.97, .8, face); zBump = a.rgb * .1; zRim = .8;` },
  // Woven cloth with a velvety edge.
  cloth: { o: { roughness: 1 }, mirror: 0.50, f: `
    vec4 a = nr(P * .13), b = nr(P * .9); vec3 n = abs(vObjN); vec2 w = (n.y > max(n.x, n.z) ? P.xz : n.x > n.z ? P.zy : P.xy) * 78.; float fade = 1. - smoothstep(.6, 2.2, max(fwidth(w.x), fwidth(w.y)));
    float weave = (sin(w.x + 3.1416 * floor(w.y / 3.1416)) * .5 + .5) * abs(sin(w.y)); C *= .95 + (a.a - .5) * .4 + (b.a - .5) * .15 + (weave - .32) * .3 * fade;
    float f = 1. - saturate(dot(normalize(vNormal), normalize(vViewPosition))); zGlow = C * f * f * .55; C = mix(C, C * 1.15 + .02, zEdge * .4); zBump = b.rgb * .1 + a.rgb * .12;` },
  // Clear glass: you see its edges and reflections.
  glass: { o: { roughness: .04, transparent: true, depthWrite: false }, mirror: 4.55, f: `
    vec4 b = nr(P * .3); float f = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); zAlpha = .16 + .5 * pow(f, 2.5) + zEdge * .16; zGlow = C * (.05 + .3 * pow(f, 3.)); zBump = b.rgb * .03; zRim = 1.3;` },
  // Gravy: slow thick folds, a skin that catches the light, islands of froth.
  gravy: { o: { roughness: .1 }, mirror: 4.68, f: `
    float t = uTime; vec3 q = P * .062; vec4 w = nr(q * .6 + vec3(.0, t * .006, t * .004)); vec4 a = nr(q + w.rgb * .05 + t * vec3(.009, .006, .004)), b = nr(q * 2.3 - w.rgb * .09 - t * vec3(.008, .014, .01));
    float h = a.a * .7 + b.a * .3, sheen = smoothstep(.5, .62, h) * smoothstep(.75, .62, h); C *= mix(.62, 1.3, smoothstep(.28, .72, h)); C = mix(C, C * 1.5 + vec3(.05, .03, .01), sheen * .35);
    float cream = smoothstep(.58, .74, nr(q * 1.4 + w.rgb * .16 - t * .003).a) * (.4 + .6 * smoothstep(.4, .62, b.a)); vec3 bp = P * .62 + w.rgb * .25 + t * vec3(.012, .009, .0); vec4 bub = cl(bp); float on = step(.62, texture(uEdge, bp).g), R = .17 + .09 * a.a, dome_ = smoothstep(R, R - .05, bub.a) * on, rimB = smoothstep(.05, .0, abs(bub.a - R)) * on;
    C = mix(C, C * 1.25 + vec3(.1, .065, .035), cream * .6); C = mix(C, C * 1.5 + .05, dome_ * .35 + rimB * .5); zRough = cream * .16; zBump = a.rgb * .2 + b.rgb * .1 - bub.rgb * dome_ * .5; zGlow = C * .07;` },
  // Soup: brighter and creamier, with swirls of cream.
  soup: { o: { roughness: .17 }, mirror: 3.38, f: `
    float t = uTime; vec3 q = P * .055; vec4 w = nr(q * .7 + vec3(t * .005, .0, t * .006)); vec4 a = nr(q + w.rgb * .07 + t * vec3(.007, .004, .008)), b = nr(q * 2.6 - w.rgb * .12 + t * vec3(-.01, .008, .0));
    float s = a.a * .72 + b.a * .28, cream = smoothstep(.5, .66, s) * (.45 + .55 * smoothstep(.35, .7, b.a)); C *= .78 + s * .5; C = mix(C, C * .55 + vec3(.5, .43, .32), cream * .62); vec4 bub = cl(P * .55 + w.rgb * .15 + t * .01);
    float dots = smoothstep(.2, .15, bub.a) * step(.55, texture(uEdge, P * .55 + w.rgb * .15 + t * .01).g); C = mix(C, C * 1.35 + .06, dots * .7); zBump = a.rgb * .16 + b.rgb * .08 - bub.rgb * dots * .3; zGlow = C * .15; zRough = cream * .12;` },
  // Dusty chalk with soft strokes.
  chalk: { o: { roughness: 1 }, mirror: 0.50, f: `
    vec4 a = nr(P * .3), s = nz(P * vec3(1.1, 1.1, 5.)), c = nr(P * 3.7); float dust = s.a * .5 + c.a * .5; C *= .84 + dust * .34 + (a.a - .5) * .2; C = mix(C, vec3(luma(C)) * .4 + C * .6 + .1, smoothstep(.5, .75, dust) * .5);
    C = mix(C, C * 1.15 + .08, zEdge * .7); zBump = c.rgb * .14 + s.rgb * .07;` },
};
// After all lights: rim light tinted by the level, and a soft light from the viewer's side.
const RIM = `
reflectedLight.indirectSpecular *= ZG_MIRROR;
{ float f = 1. - saturate(dot(geometryViewDir, normal)), sky = dot(normal, uUpView) * .5 + .5, flat_ = .3 + .7 * smoothstep(.02, .12, zCurve);
  vec3 body = diffuseColor.rgb; reflectedLight.indirectDiffuse += material.diffuseColor * uFill * (.45 + .55 * (1. - f)) * (.75 + .25 * sky);
  totalEmissiveRadiance += zGlow + uRim * uRimK * zRim * pow(f, 3.2) * (.3 + .7 * sky) * flat_ * (.28 + .9 * body) * .85; }
`;
function patch(s, kind) {
  makeVolumes(); const K = KINDS[kind], u = s.uniforms; u.uTime = clock; u.uRim = rim; u.uRimK = lit.rimK; u.uFill = lit.fill; u.uUpView = lit.upView; u.uNoise = volumes.noise; u.uCells = volumes.cells; u.uEdge = volumes.edge; peepInto(u);
  s.vertexShader = (K?.wobble ? '#define ZG_WOBBLE\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>' + VERT_POS);
  let f = s.fragmentShader.replace('#include <common>', '#include <common>\n#define ZG_MIRROR ' + (K?.mirror ?? 1.9).toFixed(2) + '\n' + PEEP_VARS + FRAG).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + PEEP('vViewPosition')).replace('#include <color_fragment>', '#include <color_fragment>' + DETAIL(K?.f || 'zRim = 1.5;')).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>' + RIM);
  if (K) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + zRough, .04, 1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - normalMatrix * zBump);');
  if (K?.o.transparent) f = f.replace('#include <opaque_fragment>', 'diffuseColor.a = clamp(zAlpha + luma(totalSpecular) * .8, 0., 1.);\n#include <opaque_fragment>');
  s.fragmentShader = f;
}
// Hooks every standard material in the game, unless someone gave a material its own onBeforeCompile.
THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (s) { patch(s, this.userData.kind); };
THREE.MeshStandardMaterial.prototype.customProgramCacheKey = function () { return Object.hasOwn(this, 'onBeforeCompile') ? this.onBeforeCompile.toString() : 'zg:' + (this.userData.kind || ''); };

function build(name, o) { const K = KINDS[name], m = new THREE.MeshStandardMaterial({ ...K.o, ...o }); m.name = name; m.userData.kind = name; m.shadowSide = THREE.FrontSide; /* closes the gap of light under things that stand on a floor */ if (name === 'glass') m.userData.noShadow = true; return m; }
// Unlit and bright enough to bloom.
function glow(o) {
  const m = new THREE.MeshBasicMaterial(o); m.name = 'glow'; m.userData.noShadow = true; m.toneMapped = false;
  m.onBeforeCompile = s => { peepInto(s.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGN, vGP;').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 gn = normal;\n#ifdef USE_INSTANCING\ngn = mat3(instanceMatrix) * gn;\n#endif\n#ifdef USE_SKINNING\ngn = objectNormal;\n#endif\nvGN = normalMatrix * gn; vGP = -mvPosition.xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGN, vGP;\n' + PEEP_VARS).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + PEEP('vGP')).replace('#include <opaque_fragment>', 'float gf = pow(abs(dot(normalize(vGN), normalize(vGP))), 1.5); outgoingLight *= 1.5 + 1. * gf; outgoingLight += .16 * gf * max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));\n#include <opaque_fragment>'); };
  return m;
}
const cache = new Map();
export const MATERIALS = [...Object.keys(KINDS), 'glow'];
export function matFor(name) { if (!cache.has(name)) cache.set(name, name === 'glow' ? glow({ vertexColors: true }) : KINDS[name] ? build(name, { vertexColors: true }) : matFor('toy')); return cache.get(name); }
// The same surfaces in one fixed colour, for models whose geometry has no vertex colours: tinted('brass', '#e0b050').
export function tinted(name, color) { const k = name + color; if (!cache.has(k)) cache.set(k, name === 'glow' ? glow({ color }) : build(KINDS[name] ? name : 'toy', { color })); return cache.get(k); }
