// Fittings for the Department of Stairs: walls of windows and filing cabinets, signs, the queue-number board,
// clerks on their way to somewhere, and drawers that slide out when you least want them to.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { matFor } from '../../engine/materials.js';
import { Way, along, block, rod, DOWN, STONE, SHADE, BRASS, WOOD } from './stairs.js';

const HAZE = new THREE.Color('#ecd6c4'), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), vec = p => (p.isVector3 ? p.clone() : V(...p)), PI = Math.PI, IVORY = '#f4ead6';
// Turns a thing so that its top points along `up` and its front along `out`.
export const facing = (up, out) => { const u = vec(up), o = vec(out); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(u, o), u, o)); };

// A drawing board in space: place parts by x (right), y (up) and z (out of the wall).
export class Board {
  // far: scenery for the distance. Few materials, no shadows, and colours faded toward the stone so that carpets stand out.
  constructor(body, pos, q, far = false) { this.body = body; this.pos = vec(pos); this.q = q; this.far = far; }
  at(x, y, z) { return V(x, y, z).applyQuaternion(this.q).add(this.pos); }
  put(geo, x, y, z, color, mat = 'stone', rot = null, shadow = true) { if (this.far) { shadow = false; if (mat !== 'glow') { if (mat !== 'stone') mat = 'toy'; color = '#' + new THREE.Color(color).lerp(HAZE, mat === 'stone' ? .3 : .5).getHexString(); } } this.body.deco(geo, { pos: this.at(x, y, z), rot: rot ? this.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))) : this.q, color, mat, shadow }); return this; }
}

// ---- signs ---------------------------------------------------------------------
const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", sans-serif';
function paint(c, lines, o = {}) {
  const g = c.getContext('2d'), W = c.width, H = c.height, b = H * .05; g.fillStyle = o.bg || '#2a1b3d'; g.fillRect(0, 0, W, H); g.strokeStyle = o.trim || '#e8b84e'; g.lineWidth = b * .7; g.strokeRect(b, b, W - b * 2, H - b * 2); g.fillStyle = o.fg || '#fff0cf'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const row = (H - b * 4) / lines.reduce((n, l) => n + (l.k || 1), 0); let y = b * 2; for (const l of lines) { const h = row * (l.k || 1), t = l.t ?? l; let size = h * .82; g.font = `${size}px ${FONT}`; const w = g.measureText(t).width; if (w > W * .86) g.font = `${size *= W * .86 / w}px ${FONT}`; g.fillStyle = l.fg || o.fg || '#fff0cf'; g.fillText(t, W / 2, y + h / 2 + size * .04); y += h; }
}
// A flat sign with words on it, on a body. o: { w, h, bg, fg, trim, glow }
export function sign(body, lines, pos, q, o = {}) {
  const w = o.w || 3, h = o.h || 1, c = document.createElement('canvas'); c.height = 192; c.width = Math.round(Math.min(5, w / h) * 192); paint(c, [].concat(lines), o); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: o.glow ?? .35 })); m.position.copy(vec(pos)).add(V(0, 0, .07).applyQuaternion(q)); m.quaternion.copy(q); body.group.add(m); body.deco(block(w + .16, h + .16, .1), { pos, rot: q, color: BRASS, mat: 'brass' });
  return { mesh: m, set(l) { paint(c, [].concat(l), o); t.needsUpdate = true; } };
}

// ---- the queue board ---------------------------------------------------------------
// Hangs over the Head Clerk's desk. "Over" follows the hero's own idea of up, and it always turns to face them.
export class QueueBoard {
  constructor(L, body, r = 14) {
    this.G = L.G; this.r = r; this.number = 4; this.shown = 4; this.up = V(0, 1, 0); const g = this.root = new THREE.Group(); body.group.add(g); const box = (w, h, d, x, y, z, color, mat) => { const m = new THREE.Mesh(S.roundedBox(w, h, d, .12, 2), matFor(mat)), n = m.geometry.attributes.position.count, C = new THREE.Color(color); m.geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [C.r, C.g, C.b][i % 3]), 3)); m.position.set(x, y, z); m.castShadow = false; g.add(m); };
    box(11.6, 4.8, .5, 0, 0, -.1, BRASS, 'brass'); box(11, 4.2, .5, 0, 0, 0, '#241634', 'toy'); for (const x of [-4.4, 4.4]) box(.24, 2.6, .24, x, -3.4, -.1, BRASS, 'brass');
    this.canvas = document.createElement('canvas'); this.canvas.width = 1024; this.canvas.height = 384; this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; const f = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 3.95), new THREE.MeshBasicMaterial({ map: this.tex, fog: false })); f.position.z = .27; g.add(f); this.draw(); L.every(dt => this.update(dt));
  }
  draw() { paint(this.canvas, [{ t: 'NOW SERVING', k: .55, fg: '#ffcf7a' }, { t: Math.round(this.shown).toLocaleString('en-GB'), k: 1.25, fg: '#fff6de' }, { t: this.done ? 'THAT IS YOU. DO COME UP.' : 'YOU ARE 7,012', k: .42, fg: '#9fe8d8' }], { bg: '#241634', trim: '#6a4a2a' }); this.tex.needsUpdate = true; }
  next(n) { this.number = n; if (n >= 7012) this.done = true; this.G.emit('ding'); }
  update(dt) {
    const p = this.G.p, cam = this.G.view.cam, d = p.pos.length(); if (d > 120) return; const k = 1 - Math.exp(-2.2 * dt); this.up.lerp(p.up, k).normalize(); this.root.position.copy(this.up).multiplyScalar(this.r); this.root.quaternion.slerp(cam.quaternion, 1 - Math.exp(-5 * dt)); this.root.scale.setScalar(Math.max(.001, Math.min(1, (d - 13) / 6)));
    if (Math.abs(this.number - this.shown) > .01) { const gap = this.number - this.shown; this.shown += Math.sign(gap) * Math.min(Math.abs(gap), Math.max(1, Math.abs(gap) * 1.6) * dt + .01); if (Math.round(this.shown) !== this.last) { this.last = Math.round(this.shown); this.draw(); } }
  }
}

// ---- walls ---------------------------------------------------------------------
const DRAWER = ['#7f8f7a', '#8b6f58', '#a5836a', '#6d7f86', '#93816f'];
// A cliff of filing-cabinet drawers, w by h, on the face of a Board.
export function drawers(L, B, x0, y0, w, h, z, o = {}) {
  const dw = o.dw || 2.1, dh = o.dh || 1.15, nx = Math.max(1, Math.round(w / dw)), ny = Math.max(1, Math.round(h / dh)), W = w / nx, H = h / ny; B.put(block(w + .3, h + .3, .5), x0, y0, z + .2, o.frame || '#6b4b3e', 'wood');
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 - w / 2 + (i + .5) * W, y = y0 - h / 2 + (j + .5) * H, out = L.rnd() < (o.open ?? .07) ? .5 + L.rnd() * (o.far ?? 1.3) : .1, c = o.color || DRAWER[(i * 7 + j * 3 + (L.rnd() * 2 | 0)) % DRAWER.length]; B.put(block(W - .14, H - .12, out), x, y, z + .45 + out / 2, c, 'metal', null, out > .2); B.put(block(W * .34, .1, .1), x, y - H * .16, z + .5 + out, BRASS, 'brass', null, false); B.put(block(W * .4, H * .22, .03), x, y + H * .17, z + .46 + out, IVORY, 'toy', null, false); if (out > .2) B.put(block(W - .5, .3, out - .2), x, y + H / 2 + .02, z + .45 + out / 2, IVORY, 'toy', null, false); }
}
function archWindow(L, B, x, y, s) { // stone sheet with an arched hole, brass bars across it
  const w = s * .58, h = s * .5, sh = new THREE.Shape([[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]].map(p => new THREE.Vector2(...p))), hole = new THREE.Path(); hole.moveTo(-w / 2, -h * .75); hole.lineTo(w / 2, -h * .75); hole.lineTo(w / 2, h * .2); hole.absarc(0, h * .2, w / 2, 0, PI, false); hole.lineTo(-w / 2, -h * .75); sh.holes.push(hole);
  B.put(new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 14 }), x, y, -1.6, STONE); const ring = new THREE.TorusGeometry(w / 2 + .25, .28, 6, 20, PI); B.put(ring, x, y + h * .2, .05, IVORY); for (const e of [-1, 1]) B.put(block(.56, h * .95, .5), x + e * (w / 2 + .25), y - h * .275, .05, IVORY); B.put(block(w + 1.6, .6, 1.1), x, y - h * .75 - .3, .3, IVORY);
  for (const e of [-.25, 0, .25]) B.put(block(.12, h * .95 + (e ? w * .42 : w * .5), .12), x + e * w, y - h * .275 + (e ? w * .21 : w * .25), -.8, WOOD, 'wood'); for (const e of [-.4, -.05, .3]) B.put(block(w, .12, .12), x, y + h * e, -.8, WOOD, 'wood');
}
// Little flights and doors climbing the wall in relief, for people who live in it.
function zigzag(L, B, x, y, s, color) {
  B.put(block(s, s, .6), x, y, -.3, STONE); const n = 9, run = s * .62, step = run / n, rise = s * .2 / n; for (let f = 0; f < 4; f++) { const dir = f % 2 ? -1 : 1, y0 = y - s * .44 + f * s * .215; for (let i = 0; i < n; i++) B.put(block(step + .02, rise * (i + 1) + .25, 1.5), x + dir * (-run / 2 + (i + .5) * step), y0 + rise * (i + 1) / 2, .75, i % 2 ? STONE : IVORY); const lx = x + dir * (run / 2 + s * .07); B.put(block(s * .16, .4, 1.7), lx, y0 + s * .2, .85, IVORY); B.put(block(1.3, 2, .16), lx, y0 + s * .2 + 1.2, .05, color, 'wood'); B.put(new THREE.SphereGeometry(.1, 8, 6), lx + .4, y0 + s * .2 + 1.1, .2, BRASS, 'brass'); B.put(block(run, .08, .08), x, y0 + s * .1 + 1.1, 1.45, BRASS, 'brass', [0, 0, dir * Math.atan2(s * .2, run)]); }
}
function niche(L, B, x, y, s, color) { // a tall banner in the wall's own colour, between two lamps
  B.put(block(s, s, .6), x, y, -.3, '#e0d0c0'); B.put(block(s * .42, s * .74, .16), x, y + s * .02, .12, color, 'cloth'); B.put(new THREE.ConeGeometry(s * .21 * Math.SQRT2, s * .16, 4).rotateY(PI / 4).scale(1, 1, .02), x, y - s * .43, .12, color, 'cloth', [PI, 0, 0]); B.put(block(s * .5, .3, .4), x, y + s * .4, .25, BRASS, 'brass'); for (const e of [-1, 1]) B.put(block(s * .02, s * .74, .2), x + e * s * .18, y + s * .02, .14, BRASS, 'brass');
  B.put(new THREE.TorusGeometry(s * .1, .22, 6, 24), x, y + s * .1, .28, IVORY, 'toy'); for (let i = 0; i < 4; i++) B.put(block(s * .045, .3, .2), x - s * .07 + i * s * .045, y + s * .06 + i * s * .025, .3, IVORY, 'toy'); for (const e of [-1, 1]) { B.put(new THREE.SphereGeometry(.55, 10, 7), x + e * s * .33, y, .9, '#ffe0a0', 'glow', null, false); B.put(block(.2, 1.4, .8), x + e * s * .33, y - .9, .4, BRASS, 'brass'); }
}
// One of the six great walls: five by five bays between pilasters. `down` is the key of the gravity that points at it.
// skip(i, j): bays to leave out.
export function greatWall(L, body, half, up, out, down, skip) {
  const B = new Board(body, vec(out).multiplyScalar(-half), facing(up, out), true), N = 5, s = half * 2 / N, c = DOWN[down].color;
  const plan = ['wcwzw', 'zwbwc', 'cbwbz', 'wzbcw', 'wcwzw']; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i - 2) * s, y = (j - 2) * s; if (skip?.(i, j)) continue; const k = plan[(j + (down.charCodeAt(1) % 3)) % N][(i + (down[0] === '+' ? 1 : 0)) % N]; if (k === 'w') archWindow(L, B, x, y, s); else if (k === 'z') zigzag(L, B, x, y, s, c); else if (k === 'b') niche(L, B, x, y, s, c); else { B.put(block(s, s, .6), x, y, -.3, STONE); drawers(L, B, x, y, s * .8, s * .84, 0, { dw: 2.3, dh: 1.5 }); } }
  for (let i = 0; i <= N; i++) { const x = (i - 2.5) * s; for (const [w, h, X, Y] of [[1.6, half * 2, x, 0], [half * 2, 1.3, 0, x]]) B.put(block(w, h, w === 1.6 ? 1.4 : 1), X, Y, w === 1.6 ? .5 : .3, IVORY); }
}

// ---- clerks ------------------------------------------------------------------------
// Small busy people with bowler hats and briefcases, all drawn at once. They walk back and forth along trails, on any surface.
const ZERO = new THREE.Vector3(); let CLERK = null;
function clerkShape() {
  if (CLERK) return CLERK; const parts = [], C = new THREE.Color(), add = (g, x, y, z, color, rx = 0) => { if (rx) g.rotateX(rx); g.translate(x, y, z); const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(color); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); }, ball = (r, x, y, z, c, sy = 1, sz = 1) => add(new THREE.SphereGeometry(r, r > .2 ? 10 : 6, r > .2 ? 7 : 4).scale(1, sy, sz), x, y, z, c);
  add(S.lathe([[0, .14], [.3, .14], [.36, .3], [.33, .62], [.2, .92], [0, .96]], 10), 0, 0, 0, '#3a3352'); add(new THREE.CylinderGeometry(.2, .24, .1, 10), 0, .93, 0, IVORY); add(block(.1, .4, .05), 0, .68, .3, '#d8433f', -.25); ball(.3, 0, 1.2, 0, '#f0c9a0', .95); ball(.06, 0, 1.17, .3, '#e8a88a'); for (const e of [-1, 1]) { ball(.045, e * .11, 1.25, .27, '#22162e'); ball(.13, e * .15, .09, .06, '#22162e', .7, 1.5); ball(.09, e * .4, .55, .04, '#f0c9a0'); }
  add(block(.24, .06, .04), 0, 1.1, .29, '#5a3a2a'); add(new THREE.CylinderGeometry(.42, .42, .05, 12), 0, 1.38, 0, '#22162e'); ball(.29, 0, 1.4, 0, '#22162e', .85); add(new THREE.CylinderGeometry(.295, .295, .07, 12), 0, 1.44, 0, '#c01f38'); add(block(.12, .32, .46), .46, .34, .04, '#8a4f33'); add(block(.13, .05, .1), .46, .52, .04, BRASS);
  return CLERK = S.merge(parts);
}
export class Clerks {
  // at: where the body stands, if not at the origin.
  constructor(L, body, trails, at = null) {
    this.off = at;
    this.G = L.G; this.list = []; for (const { trail, n = 2, under = false, side = 1.3 } of trails) { const pts = along(trail, .7).map(q => (under ? { p: q.p.clone().addScaledVector(q.u, -1.32), u: q.u.clone().negate(), f: q.f } : q)); for (let i = 0; i < n; i++) this.list.push({ pts, at: (i + L.rnd() * .6) / n * (pts.length - 1), dir: i % 2 ? -1 : 1, v: 1.5 + L.rnd() * .9, side, u: V(0, 1, 0), f: V(0, 0, 1), p: V(), wait: 0, walk: L.rnd() * 9 }); }
    const g = clerkShape().clone(); this.m = new THREE.InstancedMesh(g, matFor('toy'), this.list.length); this.m.castShadow = true; this.m.receiveShadow = true; this.m.frustumCulled = false; body.group.add(this.m); this.o = new THREE.Object3D(); L.every(dt => this.update(dt)); this.t = V(); this.b = V(); this.mx = new THREE.Matrix4();
  }
  update(dt) {
    const p = this.G.p, O = this.o; if (this.off && p.pos.distanceTo(this.off) > 60) return; this.list.forEach((c, i) => {
      const n = c.pts.length - 1, near = this.t.copy(c.p).add(this.off || ZERO).distanceToSquared(p.pos) < 4; if (near && c.wait <= 0 && this.G.time > (c.next || 0)) { c.wait = 1.1; c.next = this.G.time + 4; if (this.G.time > (this.quiet || 0)) { this.quiet = this.G.time + 14; this.G.emit('ding', c.p); } } c.wait -= dt;
      if (c.wait <= 0) { c.at += c.dir * c.v * dt / .7; c.walk += c.v * dt * 4.4; if (c.at >= n || c.at <= 0) { c.dir *= -1; c.at = Math.max(0, Math.min(n, c.at)); } }
      const k = Math.min(n - 1, Math.floor(c.at)), a = c.pts[k], b = c.pts[k + 1], s = 1 - Math.exp(-7 * dt); c.p.copy(a.p).lerp(b.p, c.at - k); this.t.copy(a.u).lerp(b.u, c.at - k).normalize(); c.u.lerp(this.t, c.set ? s : 1).normalize(); this.t.copy(a.f).multiplyScalar(c.dir); c.f.lerp(this.t, c.set ? s * .7 : 1); c.f.addScaledVector(c.u, -c.f.dot(c.u)); if (c.f.lengthSq() < 1e-3) c.f.crossVectors(c.u, this.b.set(.3, .5, .8)); c.f.normalize(); c.set = true;
      this.b.crossVectors(c.u, c.f); c.p.addScaledVector(this.b, -c.side); this.mx.makeBasis(this.b, c.u, c.f); O.quaternion.setFromRotationMatrix(this.mx); const hop = c.wait > 0 ? Math.abs(Math.sin(c.wait * 9)) * .3 : Math.abs(Math.sin(c.walk)) * .07; O.rotateZ(c.wait > 0 ? 0 : Math.sin(c.walk) * .09); O.position.copy(c.p).addScaledVector(c.u, hop); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix);
    }); this.m.instanceMatrix.needsUpdate = true;
  }
}

// ---- moving things ----------------------------------------------------------------
// A cabinet beside a walkway whose drawer slides right across it. way: a Way standing at the spot; side: -1 left, 1 right.
export function slider(L, way, z, side, phase, o = {}) {
  const w = way.w, d = 2.2, h = 1.7, q = facing(way.u, way.r.clone().multiplyScalar(-side)), at = way.at(side * (w / 2 + 1.5), 0, z), B = new Board(way.body, at, q); way.body.add(S.box(d + .5, 4.6, 2.8, .08), { pos: B.at(0, 1.6, 0), rot: q, color: '#7d5a48', mat: 'wood' }); drawers(L, B, 0, 3.05, d, 1.3, 1.1, { dw: d, dh: 1.3, open: 0 }); drawers(L, B, 0, -.5, d, .6, 1.1, { dw: d, dh: .6, open: 0 });
  const out = o.reach || w * .8, body = L.body({ name: 'drawer', pos: at, rot: q, update(b, t) { const c = ((t / (o.time || 3.4) + phase) % 1 + 1) % 1, k = c < .4 ? 0 : c < .5 ? (c - .4) * 10 : c < .72 ? 1 : 1 - (c - .72) / .28, s = k * k * (3 - 2 * k), shake = c > .3 && c < .4 ? Math.sin(t * 60) * .04 : 0; b.group.position.copy(at).addScaledVector(dir, s * out + shake); } }), dir = way.r.clone().multiplyScalar(-side);
  body.add(S.box(d - .1, h, out + .6, .06), { pos: [0, h / 2 + .1, 1.4 - (out + .6) / 2 + .15], color: '#8fa08a', mat: 'metal', surface: { tag: 'unsafe' } }); body.deco(block(d - .5, .5, out), { pos: [0, h + .12, 1.2 - out / 2], color: IVORY }); body.deco(block(d * .4, .14, .16), { pos: [0, h * .4, 1.95], color: BRASS, mat: 'brass' }); body.deco(block(d * .5, .4, .06), { pos: [0, h * .72, 1.87], color: IVORY }); return body;
}
// A potted plant, a wall clock and so on come from the shared set. This one is ours: the ticket machine.
export function ticketMachine(body, pos, q) {
  const B = new Board(body, pos, q); body.add(S.box(1.1, 1.9, .8, .16), { pos: B.at(0, .95, 0), rot: q, color: '#c01f38', mat: 'glaze' }); B.put(S.roundedBox(1.3, .3, 1, .1, 2), 0, .12, 0, BRASS, 'brass').put(S.roundedBox(1.24, .22, .94, .08, 2), 0, 1.95, 0, BRASS, 'brass').put(block(.6, .06, .1), 0, 1.05, .41, '#22162e', 'toy').put(block(.4, .5, .02), 0, .82, .5, IVORY, 'toy', [-.35, 0, 0]).put(new THREE.SphereGeometry(.16, 14, 10), 0, 1.45, .42, '#ffd35c', 'glow'); sign(body, ['TAKE A', 'NUMBER'], B.at(0, 2.55, 0), q, { w: 1.7, h: .85, bg: '#c01f38' });
}

// Hides small things that are too far away to matter. Runs just before each picture and undoes itself when they come near.
export function hideFar(G, reach = 56) {
  const space = G.space, list = G.view.before, eye = V(), fn = () => { if (G.space !== space) { list.splice(list.indexOf(fn), 1); return; } G.view.cam.getWorldPosition(eye); for (const o of G.actors) { if (!o.root || o.index !== undefined || o.isHook) continue; const far = o.pos.distanceTo(eye) > reach && o.pos.distanceTo(G.p.pos) > reach; if (far && o.root.visible) { o.root.visible = false; o.hidFar = true; } else if (!far && o.hidFar) { o.root.visible = true; o.hidFar = false; } } }; list.unshift(fn);
}

// Rooms that stand apart in space: only the one the hero is in, and those its doorways open on to, are drawn.
// rooms: { name: { at: middle, r: how far it reaches, to: [names next door] } }. A body belongs to the first room that holds it.
export function nearbyRooms(L, rooms) {
  const G = L.G, space = G.space, list = G.view.before, names = Object.keys(rooms), holds = p => names.find(n => p.distanceTo(rooms[n].at) < rooms[n].r), home = new Map(), at = V(); let was = null;
  L.actor(() => { for (const b of G.space.bodies) { const n = holds(b.group.getWorldPosition(at)); if (n) home.set(b, n); } });
  // Runs just before each picture, because a doorway may have moved the hero since the last step began.
  const fn = () => { if (G.space !== space) { list.splice(list.indexOf(fn), 1); return; } const n = G.p && holds(G.p.pos); if (!n || n === was || !home.size) return; was = n; for (const [b, room] of home) b.group.visible = b.enabled && (room === n || rooms[n].to.includes(room)); }; list.unshift(fn);
}
