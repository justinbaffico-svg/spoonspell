// Shapes with pieces missing: walls with doorways, curved panels, pie slices, and a coiled wire.
// Same contract as engine/sdf.js: { type, d(x, y, z), R, geo() }.
import * as THREE from '../../../vendor/three.module.min.js';
const { min, max, abs, hypot, sqrt, sin, cos, atan2, PI } = Math, TAU = PI * 2;

// A flat wall standing in the XY plane, t thick along Z, with openings in it.
// outline: { w, h } for a rectangle or { r } for a disc. holes: [{ x, y, r }] round or [{ x, y, w, h }] square.
export function panel(outline, t, holes = []) {
  const rect = (o, x, y) => max(abs(x) - o.w / 2, abs(y) - o.h / 2), edge = (o, x, y) => (o.r ? hypot(x, y) - o.r : rect(o, x, y));
  return {
    type: 'panel', R: hypot(outline.r || hypot(outline.w, outline.h) / 2, t / 2),
    d(x, y, z) { let m = max(edge(outline, x, y), abs(z) - t / 2); for (const o of holes) m = max(m, -edge(o, x - (o.x || 0), y - (o.y || 0))); return m; },
    geo() {
      const trace = (p, o) => { const x = o.x || 0, y = o.y || 0; if (o.r) p.absarc(x, y, o.r, 0, TAU, false); else { const a = o.w / 2, b = o.h / 2; p.moveTo(x - a, y - b); p.lineTo(x + a, y - b); p.lineTo(x + a, y + b); p.lineTo(x - a, y + b); p.closePath(); } return p; };
      const s = trace(new THREE.Shape(), outline); for (const o of holes) s.holes.push(trace(new THREE.Path(), o));
      return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -t / 2);
    },
  };
}

// Part of an upright tube wall: inner radius r, from angle a0 to a1 (radians, x = cos, z = sin, less than half a turn).
export function arcWall(r, h, t, a0, a1) {
  const s0 = sin(a0), c0 = cos(a0), s1 = sin(a1), c1 = cos(a1), m = r + t / 2;
  return {
    type: 'arc', R: hypot(r + t, h / 2),
    d(x, y, z) { const tube = max(abs(sqrt(x * x + z * z) - m) - t / 2, abs(y) - h / 2); return max(tube, x * s0 - z * c0, z * c1 - x * s1); },
    geo() {
      const n = max(3, Math.ceil((a1 - a0) * (r + t) / 1.2)), P = [], put = (a, R, y) => [cos(a) * R, y, sin(a) * R], quad = (A, B, C, D) => P.push(...A, ...B, ...C, ...A, ...C, ...D), o = r + t, H = h / 2;
      for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; quad(put(a, o, -H), put(a, o, H), put(b, o, H), put(b, o, -H)); quad(put(b, r, -H), put(b, r, H), put(a, r, H), put(a, r, -H)); quad(put(a, r, H), put(b, r, H), put(b, o, H), put(a, o, H)); quad(put(a, o, -H), put(b, o, -H), put(b, r, -H), put(a, r, -H)); }
      quad(put(a0, r, -H), put(a0, r, H), put(a0, o, H), put(a0, o, -H)); quad(put(a1, o, -H), put(a1, o, H), put(a1, r, H), put(a1, r, -H));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
    },
  };
}

// A slice of cake, for gravity volumes: centred on angle `a`, `half` radians either side, between radii r0 and r1, h tall.
export function slice(a, half, r0, r1, h) {
  const mx = cos(a), mz = sin(a), sh = sin(half), ch = cos(half);
  return { type: 'slice', R: hypot(r1, h / 2), d(x, y, z) { const f = x * mx + z * mz, s = abs(z * mx - x * mz), q = hypot(x, z); return max(s * ch - f * sh, q - r1, r0 - q, abs(y) - h / 2); }, geo: () => new THREE.BufferGeometry() };
}

// A corkscrew wire: tube of radius r coiled at radius R round the Y axis, climbing `pitch` per turn.
export function helix(R, r, pitch, turns) {
  const H = pitch * turns, slope = R * TAU / hypot(R * TAU, pitch), k = pitch / TAU;
  const at = (a, out = new THREE.Vector3()) => out.set(cos(a) * R, a * k - H / 2, sin(a) * R);
  return {
    type: 'helix', R: hypot(R + r, H / 2 + r), at, turns, pitch,
    d(x, y, z) {
      const q = hypot(x, z), th = atan2(z, x), n = Math.round(((y + H / 2) / k - th) / TAU), a = min(TAU * turns, max(0, th + n * TAU));
      const whole = abs(a - th - n * TAU) < 1e-6; if (whole) return hypot(q - R, (y + H / 2 - a * k) * slope) - r;
      return hypot(x - cos(a) * R, y - (a * k - H / 2), z - sin(a) * R) - r;
    },
    geo() {
      const c = new THREE.Curve(); c.getPoint = (t, out = new THREE.Vector3()) => at(t * TAU * turns, out);
      const tube = new THREE.TubeGeometry(c, Math.ceil(turns * 56), r, 16, false).toNonIndexed(), caps = [0, TAU * turns].map(a => { const s = new THREE.SphereGeometry(r, 16, 12).toNonIndexed(), p = at(a); return s.translate(p.x, p.y, p.z); });
      return join([tube, ...caps]);
    },
  };
}

// Joins loose triangles (position and normal only).
export function join(list) {
  const pos = [], nor = []; for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
