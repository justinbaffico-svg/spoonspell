// The great hall of the Refectory: a long tube with a rounded square cross-section. You can walk from the floor,
// up a wall and onto the ceiling. One end is broken into pieces that float home as the school is mended.
import * as THREE from '../../../vendor/three.module.min.js';
import { basis } from '../../game/actor.js';
const { abs, max, min, hypot, sin, cos, PI, floor } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Signed distance to a rounded rectangle, as seen down the hall.
const rect = (x, y, w, h, k) => { const X = abs(x) - w / 2 + k, Y = abs(y) - h / 2 + k; return hypot(max(X, 0), max(Y, 0)) + min(max(X, Y), 0) - k; };

export class Hall {
  // w, h: inside size. k: corner radius. t: wall thickness.
  constructor(w, h, k, t) { Object.assign(this, { w, h, k, t }); this.loop = this.perimeter(1.15); }
  // Pull toward the nearest wall, all along the hall and a little beyond its ends.
  pull(body, z0, z1) {
    const { w, h, k } = this, d = (x, y) => rect(x, y, w, h, k), e = .01, len = z1 - z0, W = w + 9, H = h + 9;
    const box = { type: 'box', R: hypot(W, H, len) / 2, d: (x, y, z) => max(abs(x) - W / 2, abs(y) - H / 2, abs(z) - len / 2) };
    return body.gravity({ kind: 'fn', shape: box, pos: [0, 0, (z0 + z1) / 2], fn: (p, out) => { out.set(d(p.x + e, p.y) - d(p.x - e, p.y), d(p.x, p.y + e) - d(p.x, p.y - e), 0); if (out.lengthSq() < 1e-12) out.set(0, -1, 0); out.normalize(); } });
  }
  // Points round the cross-section, evenly spaced, starting under the right end of the floor and going anticlockwise.
  // Each has a position, the way into the room, and the part it belongs to: 0 floor, 1 corner, 2 right wall, ... 7 corner.
  perimeter(step) {
    const { w, h, k } = this, a = w / 2 - k, b = h / 2 - k, out = [];
    const flat = (x0, y0, x1, y1, part) => { const n = max(2, Math.round(hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i < n; i++) { const t = i / n; out.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, part }); } };
    const bend = (cx, cy, a0, part) => { const n = max(3, Math.round(k * PI / 2 / step)); for (let i = 0; i < n; i++) { const t = a0 + PI / 2 * i / n; out.push({ x: cx + cos(t) * k, y: cy + sin(t) * k, part }); } };
    flat(-a, -h / 2, a, -h / 2, 0); bend(a, -b, -PI / 2, 1); flat(w / 2, -b, w / 2, b, 2); bend(a, b, 0, 3); flat(a, h / 2, -a, h / 2, 4); bend(-a, b, PI / 2, 5); flat(-w / 2, b, -w / 2, -b, 6); bend(-a, -b, PI, 7);
    for (const p of out) { const e = .01, gx = rect(p.x + e, p.y, w, h, k) - rect(p.x - e, p.y, w, h, k), gy = rect(p.x, p.y + e, w, h, k) - rect(p.x, p.y - e, w, h, k), l = hypot(gx, gy); p.nx = -gx / l; p.ny = -gy / l; }
    return out;
  }
  // A stretch of hall from z0 to z1, or only some of its eight parts. jag0 / jag1: ragged ends (functions of the strip number).
  // color(strip, row, outside, part) picks the colour of each tile. Returns a solid shape.
  stretch(z0, z1, { parts = null, jag0 = null, jag1 = null, color, tile = 1.15 }) {
    const { w, h, k, t } = this, mid = (z0 + z1) / 2, half = (z1 - z0) / 2, a = w / 2 - k, b = h / 2 - k, has = p => !parts || parts.includes(p);
    // Distance outside each of the eight wedges, for pieces that are only part of the ring.
    const wedge = (x, y) => { let m = 1e9; for (const p of parts) { const v = p === 0 ? max(abs(x) - a, y) : p === 1 ? max(a - x, y + b) : p === 2 ? max(abs(y) - b, -x) : p === 3 ? max(a - x, b - y) : p === 4 ? max(abs(x) - a, -y) : p === 5 ? max(x + a, b - y) : p === 6 ? max(abs(y) - b, x) : max(x + a, y + b); m = min(m, v); } return m; };
    const d = (x, y, z) => { const r = rect(x, y, w, h, k); return max(-r, r - t, abs(z - mid) - half, parts ? wedge(x, y) : -1e9); };
    const geo = () => {
      const L = this.loop, n = L.length, pos = [], nor = [], col = [], C = new THREE.Color(), rows = Math.round((z1 - z0) / tile), dz = (z1 - z0) / rows;
      const quad = (A, B, D, E, N, c) => { C.set(c); const u = B.clone().sub(A), v = E.clone().sub(A), front = u.cross(v).dot(N[0]) > 0; for (const i of front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const p = [A, B, D, E][i], m = N[i % N.length]; pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); col.push(C.r, C.g, C.b); } };
      const skin = (p, z, out) => V(p.x - p.nx * (out ? t : 0), p.y - p.ny * (out ? t : 0), z);
      for (let i = 0; i < n; i++) {
        const p = L[i], q = L[(i + 1) % n]; if (!has(p.part)) continue; const s0 = z0 + (jag0 ? jag0(i) : 0), s1 = z1 + (jag1 ? jag1(i) : 0);
        for (const out of [false, true]) { const s = out ? -1 : 1, Np = V(p.nx * s, p.ny * s, 0), Nq = V(q.nx * s, q.ny * s, 0); for (let r = 0; r < rows; r++) { const a0 = r ? z0 + r * dz : s0, a1 = r === rows - 1 ? s1 : z0 + (r + 1) * dz; quad(skin(p, a0, out), skin(q, a0, out), skin(q, a1, out), skin(p, a1, out), [Np, Nq, Nq, Np], color(i, r, out, p.part)); } }
        // Broken ends, and the steps between one ragged strip and the next.
        quad(skin(p, s0), skin(q, s0), skin(q, s0, 1), skin(p, s0, 1), [V(0, 0, -1)], '#c9a889'); quad(skin(p, s1), skin(q, s1), skin(q, s1, 1), skin(p, s1, 1), [V(0, 0, 1)], '#c9a889');
        const j = (i + 1) % n, side = V(q.x - p.x, q.y - p.y, 0).normalize(), next = has(q.part);
        if (!next) quad(skin(q, s0), skin(q, s1), skin(q, s1, 1), skin(q, s0, 1), [side], '#c9a889'); else for (const [jag, z, k] of [[jag0, z0, -1], [jag1, z1, 1]]) if (jag) { const e0 = z + jag(i), e1 = z + jag(j); if (abs(e0 - e1) > .01) quad(skin(q, e0), skin(q, e1), skin(q, e1, 1), skin(q, e0, 1), [side.clone().multiplyScalar((e0 - e1) * k > 0 ? 1 : -1)], '#c9a889'); }
        if (!has(L[(i - 1 + n) % n].part)) quad(skin(p, s0), skin(p, s1), skin(p, s1, 1), skin(p, s0, 1), [side.clone().negate()], '#c9a889');
      }
      const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3)); return g;
    };
    return { type: 'hall', R: hypot(w / 2 + t, h / 2 + t, max(abs(z0), abs(z1))), d, geo };
  }
  // A raised rib all the way round (low enough to run over). Returns geometry for deco.
  rib(z, wide, high, colour) { const s = { ...this }, inner = Object.assign(Object.create(Hall.prototype), s, { w: this.w - high * 2, h: this.h - high * 2, k: this.k - high, t: high + .1 }); inner.loop = inner.perimeter(1.15); return inner.stretch(z - wide / 2, z + wide / 2, { color: () => colour, tile: wide }); }
  // Which way "along the floor, up the right wall, back over the ceiling" runs for somebody whose up is `up`.
  along(up, out = V()) { return out.set(up.y, -up.x, 0).normalize(); }
  // A spot on an inside face. face: 0 floor, 1 right, 2 ceiling, 3 left. u: metres along the face from its middle
  // (going on round the hall: right along the floor, up the right wall, back along the ceiling, down the left wall).
  at(face, u, z, lift = 0) { const { w, h } = this, [x, y, ux, uy] = [[0, -h / 2, 1, 0], [w / 2, 0, 0, 1], [0, h / 2, -1, 0], [-w / 2, 0, 0, -1]][face], up = this.up(face); return V(x + ux * u, y + uy * u, z).addScaledVector(up, lift); }
  up(face) { return [V(0, 1, 0), V(-1, 0, 0), V(0, -1, 0), V(1, 0, 0)][face].clone(); }
  // Which way a fixture on that face is turned when it looks along `fwd`.
  turn(face, fwd = V(0, 0, 1)) { return basis(this.up(face), fwd, new THREE.Quaternion()); }
}

// ---- stained glass, painted once on a canvas ------------------------------------------------------------
const JEWELS = ['#e8453c', '#f0a02c', '#ffd65a', '#2f9f8f', '#3d6fd0', '#8a4fc0', '#e86a9a', '#7fd0c4'];
function pane(ctx, pts, fill) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
function rays(ctx, x, y, r0, r1, n, colors, off = 0) { for (let i = 0; i < n; i++) { const p = []; for (const [r, s] of [[r0, 0], [r0, 1], [r1, 1], [r1, .5], [r1, 0]]) { const a = (i + s + off) / n * PI * 2; p.push([x + cos(a) * r, y + sin(a) * r]); } pane(ctx, p, colors[i % colors.length]); } }
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// Pictures for the middle of a window, drawn about (0, 0) at a size of roughly 200.
const PICTURES = {
  ladle(c) { c.beginPath(); c.roundRect(-13, -130, 26, 190, 12); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 78, 62, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(8, -132, 28, PI * .9, PI * 2.2); c.lineWidth *= 2; c.stroke(); },
  goose(c) { c.beginPath(); c.moveTo(-90, 60); c.bezierCurveTo(-60, 130, 80, 130, 90, 40); c.bezierCurveTo(60, 10, 20, 40, 0, 10); c.bezierCurveTo(-20, -40, 10, -60, 0, -100); c.bezierCurveTo(-10, -140, -70, -130, -66, -90); c.lineTo(-110, -78); c.lineTo(-62, -68); c.bezierCurveTo(-40, -30, -70, 10, -90, 60); c.fill(); c.stroke(); c.fillRect(-72, -182, 66, 48); c.strokeRect(-72, -182, 66, 48); c.fillRect(-90, -136, 102, 12); c.strokeRect(-90, -136, 102, 12); c.beginPath(); c.arc(-46, -100, 13, 0, 7); c.stroke(); },
  pot(c) { c.beginPath(); c.moveTo(-80, -30); c.lineTo(80, -30); c.bezierCurveTo(100, 110, -100, 110, -80, -30); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, -30, 84, 22, 0, 0, 7); c.fill(); c.stroke(); for (const x of [-40, 0, 40]) { c.beginPath(); c.moveTo(x, -62); c.bezierCurveTo(x - 24, -90, x + 24, -110, x, -140); c.stroke(); } },
  bun(c) { c.beginPath(); c.arc(0, 10, 92, PI, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.roundRect(-96, 18, 192, 50, 24); c.fill(); c.stroke(); for (const [x, y] of [[-40, -30], [0, -55], [38, -28], [-8, -20]]) { c.beginPath(); c.ellipse(x, y, 9, 5, .5, 0, 7); c.stroke(); } },
};
const painted = new Map(), once = (key, paint) => { if (!painted.has(key)) painted.set(key, paint()); return painted.get(key); }; // pictures are kept between visits
// A pointed window, w by h metres, lying flat with its top toward +Y and its face toward +Z.
export function lancet(w, h, seed, picture) { return glass(once(`lancet ${w} ${h} ${seed} ${picture}`, () => paintLancet(w, h, seed, picture)), w, h); }
function paintLancet(w, h, seed, picture) {
  const W = 512, H = Math.round(W * h / w), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); let s = seed * 977 + 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = a => a[floor(rnd() * a.length)];
  c.beginPath(); c.moveTo(0, H); c.lineTo(0, W * .8); c.quadraticCurveTo(0, W * .25, W / 2, 0); c.quadraticCurveTo(W, W * .25, W, W * .8); c.lineTo(W, H); c.closePath(); c.clip(); c.strokeStyle = '#1b1026'; c.lineWidth = 7; c.lineJoin = 'round';
  // Diamond panes behind, a sunburst round the picture, and a border of jewels.
  const base = pick([['#2c4fa8', '#2f7fb8', '#4a3a9a'], ['#7a2f8a', '#a8407a', '#4a3a9a'], ['#1f7f78', '#2f9f8f', '#2c5fa8']]), g = W / 5; for (let y = -1; y < H / g + 1; y++) for (let x = -1; x < 6; x++) for (const o of [0, .5]) { const X = (x + o) * g, Y = (y + o) * g; pane(c, [[X, Y - g / 2], [X + g / 2, Y], [X, Y + g / 2], [X - g / 2, Y]], shade(pick(base), .7 + rnd() * .7)); }
  const cy = H * .55; rays(c, W / 2, cy, 150, 205, 16, ['#ffd65a', '#f0a02c', '#ffe9a0', '#e8703c']); c.beginPath(); c.arc(W / 2, cy, 152, 0, 7); c.fillStyle = '#fff0c9'; c.fill(); c.stroke(); c.save(); c.translate(W / 2, cy); c.fillStyle = pick(['#c8536b', '#2f9f8f', '#e0862c']); PICTURES[picture](c); c.restore();
  rays(c, W / 2, W * .42, 18, 74, 8, ['#e8453c', '#ffd65a']); for (let y = 0; y < H; y += 48) for (const x of [0, W - 30]) pane(c, [[x, y], [x + 30, y], [x + 30, y + 48], [x, y + 48]], pick(JEWELS)); for (let x = 30; x < W - 30; x += 50) pane(c, [[x, H - 34], [x + 50, H - 34], [x + 50, H], [x, H]], pick(JEWELS));
  c.lineWidth = 16; c.strokeStyle = '#2a1a30'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, W * .8); c.quadraticCurveTo(0, W * .25, W / 2, 0); c.quadraticCurveTo(W, W * .25, W, W * .8); c.lineTo(W, H); c.closePath(); c.stroke(); return texture(cv);
}
// The great round window at the end of the hall. whole: 0..1, how many of its panes are back in place.
export function rose(r, whole) { return glass(once('rose ' + Math.ceil(whole * 4), () => paintRose(whole)), r * 2, r * 2); }
function paintRose(whole) {
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), M = N / 2; c.strokeStyle = '#1b1026'; c.lineWidth = 8; c.lineJoin = 'round';
  c.beginPath(); c.arc(M, M, M - 4, 0, 7); c.clip(); c.fillStyle = '#241640'; c.fillRect(0, 0, N, N);
  const rings = [[425, 505, 40, ['#e8453c', '#f0a02c', '#ffd65a', '#f0a02c']], [330, 425, 24, ['#3d6fd0', '#8a4fc0', '#2f9f8f']], [235, 330, 16, ['#ffd65a', '#e86a9a', '#ffe9a0', '#e8703c']], [165, 235, 12, ['#2f9f8f', '#3d6fd0']]]; rings.forEach(([a, b, n, cols], k) => { if (whole > k / rings.length - .01 || k === 0) rays(c, M, M, a, b, n, cols, k % 2 ? .5 : 0); });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; c.beginPath(); c.arc(M + cos(a) * 378, M + sin(a) * 378, 34, 0, 7); c.fillStyle = i % 2 ? '#fff0c9' : '#ff9a7a'; c.fill(); c.stroke(); }
  c.beginPath(); c.arc(M, M, 165, 0, 7); c.fillStyle = '#fff0c9'; c.fill(); c.stroke(); c.save(); c.translate(M + 14, M + 34); c.fillStyle = '#8f9cc8'; PICTURES.goose(c); c.restore(); return texture(cv);
}
function texture(cv) { const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; }
function glass(map, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); m.material.color.setScalar(1.25); return m; }
