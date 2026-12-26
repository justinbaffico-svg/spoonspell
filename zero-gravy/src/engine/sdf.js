// Solid shapes described by signed distance. One object gives us collision, gravity direction,
// ray tracing and a matching mesh, so what you see is always what you can stand on.
//
// A shape is { type, d(x, y, z) -> distance (negative inside), R: bounding radius, geo(): BufferGeometry }.
// All shapes are centred on their own origin. Dimensions are full sizes, in metres. The hero is 1.7 tall.
import * as THREE from '../../vendor/three.module.min.js';

const { abs, max, min, sqrt, hypot, sign, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function sphere(r) {
  return { type: 'sphere', r, R: r, d: (x, y, z) => sqrt(x * x + y * y + z * z) - r, geo: () => new THREE.SphereGeometry(r, segs(r, 24, 96), segs(r, 16, 64)) };
}

export function box(w, h, d, round = 0.08) {
  const k = min(round, w / 2, h / 2, d / 2), a = w / 2 - k, b = h / 2 - k, c = d / 2 - k;
  return {
    type: 'box', w, h, depth: d, round: k, R: hypot(w, h, d) / 2,
    d(x, y, z) {
      const X = abs(x) - a, Y = abs(y) - b, Z = abs(z) - c;
      const ox = X > 0 ? X : 0, oy = Y > 0 ? Y : 0, oz = Z > 0 ? Z : 0;
      return sqrt(ox * ox + oy * oy + oz * oz) + min(max(X, Y, Z), 0) - k;
    },
    geo: () => roundedBox(w, h, d, k, k > 0.6 ? 8 : k > 0.2 ? 4 : 2),
  };
}

// Upright cylinder (axis Y) with softened rims.
export function cyl(r, h, round = 0.06) {
  const k = min(round, r, h / 2);
  return {
    type: 'cyl', r, h, round: k, R: hypot(r, h / 2),
    d(x, y, z) {
      const X = sqrt(x * x + z * z) - r + k, Y = abs(y) - h / 2 + k, ox = X > 0 ? X : 0, oy = Y > 0 ? Y : 0;
      return min(max(X, Y), 0) + sqrt(ox * ox + oy * oy) - k;
    },
    geo: () => lathe(rimmed(r, r, h, k), segs(r, 20, 96)),
  };
}

// h is the length of the straight part; total height is h + 2r.
export function capsule(r, h) {
  return { type: 'capsule', r, h, R: h / 2 + r, d(x, y, z) { const Y = y - clamp(y, -h / 2, h / 2); return sqrt(x * x + Y * Y + z * z) - r; }, geo: () => new THREE.CapsuleGeometry(r, h, 10, segs(r, 16, 64)) };
}

// Ring lying flat (axis Y).
export function torus(R, r) {
  return { type: 'torus', ring: R, r, R: R + r, d(x, y, z) { const q = sqrt(x * x + z * z) - R; return sqrt(q * q + y * y) - r; }, geo: () => new THREE.TorusGeometry(R, r, segs(r, 12, 40), segs(R, 32, 128)).rotateX(PI / 2) };
}

// Truncated cone, bottom radius r0, top radius r1.
export function cone(r0, r1, h, round = 0.05) {
  const k = min(round, h / 2, max(r0, r1)), a = max(r0 - k, 0), b = max(r1 - k, 0), H = h / 2 - k, k2x = b - a, k2y = 2 * H, kk = k2x * k2x + k2y * k2y || 1e-9;
  return {
    type: 'cone', r0, r1, h, R: hypot(max(r0, r1), h / 2),
    d(x, y, z) {
      const q = sqrt(x * x + z * z), cx = q - min(q, y < 0 ? a : b), cy = abs(y) - H, t = clamp(((b - q) * k2x + (H - y) * k2y) / kk, 0, 1);
      const ex = q - b + k2x * t, ey = y - H + k2y * t, s = ex < 0 && cy < 0 ? -1 : 1;
      return s * sqrt(min(cx * cx + cy * cy, ex * ex + ey * ey)) - k;
    },
    geo: () => lathe(rimmed(r0, r1, h, k), segs(max(r0, r1), 20, 96)),
  };
}

// Mildly stretched ball (distance is a close estimate, fine for ratios under about 2:1).
export function egg(rx, ry, rz = rx) {
  return {
    type: 'egg', rx, ry, rz, R: max(rx, ry, rz),
    d(x, y, z) { const a = hypot(x / rx, y / ry, z / rz), b = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return b < 1e-9 ? -min(rx, ry, rz) : (a * (a - 1)) / b; },
    geo: () => new THREE.SphereGeometry(1, segs(max(rx, ry, rz), 24, 96), segs(max(rx, ry, rz), 16, 64)).scale(rx, ry, rz),
  };
}

// Hollow ball you can live inside. r is the inner radius, t the wall thickness.
export function shell(r, t = 1) {
  const m = r + t / 2;
  return { type: 'shell', r, t, R: r + t, d: (x, y, z) => abs(sqrt(x * x + y * y + z * z) - m) - t / 2, geo: () => merge([new THREE.SphereGeometry(r + t, 64, 48), flip(new THREE.SphereGeometry(r, 64, 48))]) };
}

// Open-ended tube, axis Y, inner radius r, wall thickness t.
export function pipe(r, h, t = 0.5) {
  const m = r + t / 2;
  return {
    type: 'pipe', r, h, t, R: hypot(r + t, h / 2),
    d(x, y, z) { const X = abs(sqrt(x * x + z * z) - m) - t / 2, Y = abs(y) - h / 2, ox = X > 0 ? X : 0, oy = Y > 0 ? Y : 0; return min(max(X, Y), 0) + sqrt(ox * ox + oy * oy); },
    geo: () => lathe([[r, -h / 2], [r + t, -h / 2], [r + t, -h / 2], [r + t, h / 2], [r + t, h / 2], [r, h / 2], [r, h / 2], [r, -h / 2]], segs(r, 32, 96), true),
  };
}

// Hollow half-ball, open at the top like a mixing bowl. lip: height of the rim above the centre (-r..r).
export function bowl(r, t = 0.4, lip = 0) {
  const w = sqrt(max(r * r - lip * lip, 1e-6));
  return {
    type: 'bowl', r, t, lip, R: r + t,
    d(x, y, z) { const q = sqrt(x * x + z * z); return (lip * q < w * y ? hypot(q - w, y - lip) : abs(hypot(q, y) - r)) - t / 2; },
    geo: () => { const a0 = Math.asin(clamp(lip / r, -1, 1)), pts = [], n = 28; for (let i = 0; i <= n; i++) { const a = -PI / 2 + (a0 + PI / 2) * i / n; pts.push([Math.cos(a) * (r + t / 2), Math.sin(a) * (r + t / 2)]); } for (let i = 1; i < 6; i++) { const a = a0 + PI * i / 6; pts.push([Math.cos(a0) * r + Math.cos(a) * t / 2, Math.sin(a0) * r + Math.sin(a) * t / 2]); } for (let i = n; i >= 0; i--) { const a = -PI / 2 + (a0 + PI / 2) * i / n; pts.push([Math.cos(a) * (r - t / 2), Math.sin(a) * (r - t / 2)]); } return lathe(pts, 64); },
  };
}

// Closed room you stand inside: inner size w,h,d with inner corner radius `round`, wall thickness t.
export function room(w, h, d, t = 1, round = 0.5) {
  const inner = box(w, h, d, round), outer = box(w + 2 * t, h + 2 * t, d + 2 * t, round);
  return { type: 'room', w, h, depth: d, t, round, inner, R: outer.R, d: (x, y, z) => max(outer.d(x, y, z), -inner.d(x, y, z)), geo: () => merge([flip(inner.geo()), outer.geo()]) };
}

// Any 2D outline (counter-clockwise [x, y] points) pushed out along Z. Good for ramps, arches, letters.
export function prism(pts, depth, round = 0) {
  const n = pts.length;
  return {
    type: 'prism', pts, depth, R: hypot(max(...pts.map(p => hypot(p[0], p[1]))), depth / 2),
    d(x, y, z) {
      let D = Infinity, s = 1;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const A = pts[i], B = pts[j], ex = B[0] - A[0], ey = B[1] - A[1], wx = x - A[0], wy = y - A[1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
        D = min(D, bx * bx + by * by); const c1 = y >= A[1], c2 = y < B[1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
      }
      const X = s * sqrt(D), Z = abs(z) - depth / 2, ox = X > 0 ? X : 0, oz = Z > 0 ? Z : 0; return min(max(X, Z), 0) + sqrt(ox * ox + oz * oz) - round;
    },
    geo: () => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: round > 0, bevelSize: round, bevelThickness: round, bevelSegments: 2 }).translate(0, 0, -depth / 2),
  };
}

// Ramp rising along +X: w long, h high, d deep.
export const ramp = (w, h, d) => prism([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2]], d);

// Several shapes acting as one. parts: [{ shape, pos: [x, y, z] }]. Useful as a gravity source.
export function union(parts) {
  const p = parts.map(o => ({ s: o.shape, x: o.pos?.[0] || 0, y: o.pos?.[1] || 0, z: o.pos?.[2] || 0 }));
  return { type: 'union', parts, R: max(...p.map(o => o.s.R + hypot(o.x, o.y, o.z))), d(x, y, z) { let m = Infinity; for (const o of p) { const v = o.s.d(x - o.x, y - o.y, z - o.z); if (v < m) m = v; } return m; }, geo: () => merge(p.map(o => o.s.geo().translate(o.x, o.y, o.z))) };
}

// Outward direction at a point (normalised gradient), written into out.
const E = 0.004;
export function gradient(shape, x, y, z, out) {
  const a = shape.d(x + E, y - E, z - E), b = shape.d(x - E, y - E, z + E), c = shape.d(x - E, y + E, z - E), d = shape.d(x + E, y + E, z + E);
  out.set(a - b - c + d, -a - b + c + d, -a + b - c + d); const l = out.length(); return l > 1e-9 ? out.divideScalar(l) : out.set(0, 1, 0);
}

// ---- mesh helpers ----------------------------------------------------------
function segs(r, lo, hi) { return Math.round(clamp(12 + r * 8, lo, hi)); }
const rimmed = (r0, r1, h, k) => {
  const H = h / 2, p = [[0, -H]], n = 4; // bottom centre, soft rim, wall, soft rim, top centre
  for (let i = 0; i <= n; i++) { const a = -PI / 2 + (PI / 2) * i / n; p.push([max(0, r0 - k + Math.cos(a) * k), -H + k + Math.sin(a) * k]); }
  for (let i = 0; i <= n; i++) { const a = (PI / 2) * i / n; p.push([max(0, r1 - k + Math.cos(a) * k), H - k + Math.sin(a) * k]); }
  p.push([0, H]); return p;
};
export function lathe(pts, seg = 24, hard = false) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); if (hard) return hardEdges(g); return g;
}
function hardEdges(g) { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; }
export function flip(g) { const n = g.attributes.normal; for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } } else { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + k]; p[i + k] = p[i + 6 + k]; p[i + 6 + k] = t; } } return g; }

export function roundedBox(w, h, d, r, s = 2) {
  const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal, b = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const dir = new THREE.Vector3(edge(x, n), edge(y, n), edge(z, n)).normalize(); P.setXYZ(i, b[0] * sgn(x) + dir.x * r, b[1] * sgn(y) + dir.y * r, b[2] * sgn(z) + dir.z * r); N.setXYZ(i, dir.x, dir.y, dir.z);
  }
  return g;
}
// Maps a unit-cube grid coordinate to a rim direction: 0 at the start of the rim, 1 on the outer face.
const sgn = v => (v < 0 ? -1 : 1);
function edge(v, n) { const s = (n - 1) / 2, i = Math.round((abs(v) - 0.5 / n) * n); return sgn(v) * (s ? Math.tan((i / s) * PI / 4) : 0); }

// Joins geometries, keeping position, normal and (if present) color.
export function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), hasC = list.some(g => g.attributes.color), col = hasC ? new Float32Array(nv * 3).fill(1) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
  for (const g of list) { const n = g.attributes.position.count; pos.set(g.attributes.position.array.subarray(0, n * 3), v * 3); nor.set(g.attributes.normal.array.subarray(0, n * 3), v * 3); if (col && g.attributes.color) col.set(g.attributes.color.array.subarray(0, n * 3), v * 3); if (g.index) for (let k = 0; k < g.index.count; k++) idx[i++] = g.index.array[k] + v; else for (let k = 0; k < n; k++) idx[i++] = k + v; v += n; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
