// World: solids + collision, scenery builders, breakable props, buildable piles, gates.
import * as THREE from '../vendor/three.module.min.js';
import { Batch, Pool, rng, matFor, GEO, freeShapes } from './blocks.js';
import { sfx } from './audio.js';

export const THEMES = {
  yard:  { bg: '#2c2350', fog: ['#3a2d66', 26, 74], hemi: ['#a9a3ff', '#4a2f55', 1.25], sun: ['#cfd8ff', 2.3], a: '#8c86b8', b: '#7d77ac', edge: '#5c5590', under: '#463e74', wall: ['#a59cc9', '#978dc0', '#b3a9d2'], roof: '#c8536b', leaf: ['#2f8f80', '#3aa58c', '#58b98f'], cloud: '#6b5a9e', rim: '#8f7bff', song: 'yard' },
  green: { bg: '#123c46', fog: ['#1b5457', 26, 74], hemi: ['#b5ffe2', '#35503a', 1.3], sun: ['#fff0c4', 2.3], a: '#c98a63', b: '#bd7c57', edge: '#8a5540', under: '#5d3d3a', wall: ['#eaf2dc', '#dbe8cf', '#cfe0c4'], roof: '#3f9a7a', leaf: ['#3d9950', '#62b356', '#2f7f5c'], cloud: '#3d8a86', rim: '#7dffd0', song: 'green' },
  attic: { bg: '#3a1c30', fog: ['#5a2b3a', 26, 74], hemi: ['#ffd0a0', '#4a2540', 1.2], sun: ['#ffdca8', 2.4], a: '#b9794a', b: '#ab6c42', edge: '#7c4836', under: '#532f35', wall: ['#8a5560', '#7d4a58', '#965f66'], roof: '#d59a3b', leaf: ['#7a5a9e', '#8d6bb0', '#6a4c8c'], cloud: '#7e4258', rim: '#ffb070', song: 'attic' },
};
const pick = (r, a) => a[Math.floor(r() * a.length)];

export class World {
  constructor(scene, themeId, seed = 7) {
    this.root = new THREE.Group(); scene.add(this.root); this.T = THEMES[themeId]; this.r = rng(seed);
    this.batch = new Batch(); this.pool = new Pool(this.root); this.solids = new Set(); this.grid = new Map();
    this.props = []; this.piles = []; this.gates = []; this.plates = []; this.boxes = []; this.movers = []; this.pendulums = []; this.lamps = []; this.debris = []; this.spin = []; this.says = []; this.checks = []; this.spoons = []; this.spawns = []; this.exit = null; this.time = 0; this.length = 0;
  }
  // ---- collision ---------------------------------------------------------
  solid(x0, y0, z0, x1, y1, z1, extra) {
    const s = { x0, y0, z0, x1, y1, z1, vx: 0, vy: 0, vz: 0, ...extra, cells: [] };
    this.solids.add(s); if (!s.dyn) this.link(s); return s;
  }
  link(s) { for (let i = Math.floor(s.x0 / 6); i <= Math.floor(s.x1 / 6); i++) { if (!this.grid.has(i)) this.grid.set(i, new Set()); this.grid.get(i).add(s); s.cells.push(i); } }
  remove(s) { if (!s) return; this.solids.delete(s); for (const c of s.cells) this.grid.get(c)?.delete(s); }
  near(x0, x1) {
    const out = new Set(); for (let i = Math.floor(x0 / 6); i <= Math.floor(x1 / 6); i++) for (const s of this.grid.get(i) || []) out.add(s);
    for (const m of this.movers) out.add(m.s); for (const b of this.boxes) if (b.s) out.add(b.s); return out;
  }
  ground(x, z, y, r = 0) {
    let h = -Infinity, hit = null; for (const s of this.near(x - r, x + r)) if (!s.ghost && x + r > s.x0 && x - r < s.x1 && z + r > s.z0 && z - r < s.z1 && s.y1 <= y + .5 && s.y1 > h) { h = s.y1; hit = s; }
    this.hit = hit; return h;
  }
  // Moves a square-footed body with stepping. Returns the solid stood on, if any.
  move(b, dt, step = .45) {
    const R = b.r, list = this.near(b.x - R - 2, b.x + R + 2); b.wall = false;
    for (const ax of ['x', 'z']) {
      b[ax] += b['v' + ax] * dt;
      for (const s of list) {
        if (s === b.skip || (s.ghost && !b.hero)) continue;
        if (b.x + R <= s.x0 || b.x - R >= s.x1 || b.z + R <= s.z0 || b.z - R >= s.z1 || b.y >= s.y1 - .001 || b.y + b.h <= s.y0) continue;
        if (s.y1 - b.y <= step && b.vy <= .1 && !s.ghost) { b.y = s.y1; continue; }
        const lo = s[ax + '0'] - R, hi = s[ax + '1'] + R; b[ax] = Math.abs(b[ax] - lo) < Math.abs(b[ax] - hi) ? lo : hi; b.wall = true; b['v' + ax] = 0;
      }
    }
    const py = b.y; b.y += b.vy * dt; let on = null;
    for (const s of list) {
      if (s === b.skip || s.ghost) continue;
      if (b.x + R <= s.x0 || b.x - R >= s.x1 || b.z + R <= s.z0 || b.z - R >= s.z1) continue;
      const tol = .12 + Math.abs(s.vy) * dt * 2;
      if (b.vy <= 0 || s.vy > 0) { if (py >= s.y1 - tol && b.y <= s.y1 + (b.grounded ? .06 : 0) && b.vy <= Math.max(0, s.vy) + .01) { b.y = s.y1; b.vy = 0; on = s; } }
      if (b.vy > 0 && py + b.h <= s.y0 + .05 && b.y + b.h > s.y0) { b.y = s.y0 - b.h; b.vy = 0; }
    }
    b.grounded = !!on; return on;
  }
  // ---- scenery -----------------------------------------------------------
  floor(x0, z0, x1, z1, h, o = {}) {
    const { T, r, batch: B } = this; this.length = Math.max(this.length, x1);
    for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) {
      const w = Math.min(2, x1 - x), d = Math.min(2, z1 - z), c = new THREE.Color(((x - x0) / 2 + (z - z0) / 2) % 2 < 1 ? T.a : T.b).offsetHSL((r() - .5) * .015, 0, (r() - .5) * .035);
      B.add('box', c.getStyle(), x + w / 2, h - .25, z + d / 2, w, .5, d);
      const south = z + 2 >= z1, side = x === x0 || x + 2 >= x1;
      if (south || side) { let y = h - .5; for (let i = 0; i < 4; i++) { const t = .8 + r() * .7; if (i && r() < i * .22) break; B.add('box', i ? T.under : T.edge, x + w / 2, y - t / 2, z + d / 2 - i * .12, w - i * .22, t, d - i * .22); y -= t; } }
    }
    return this.solid(x0, h - 2.5, z0, x1, h, z1);
  }
  bricks(x0, x1, z, y0, hgt, o = {}) {
    const { T, r, batch: B } = this;
    for (let row = 0; row < hgt; row++) for (let x = x0 - (row % 2); x < x1; x += 2) {
      const a = Math.max(x, x0), b = Math.min(x + 2, x1); if (b - a < .4) continue;
      if (o.crumble && row > hgt - 3 && r() < .35) continue;
      B.add('box', pick(r, T.wall), (a + b) / 2, y0 + row + .5, z + (r() - .5) * .08, b - a, 1, 1);
    }
  }
  lamp(x, y, z, color = '#ffc35a') {
    const B = this.batch; B.add('cyl', '#3b2a4f', x, y + 1, z, .16, 2, .16); B.add('cyl', '#3b2a4f', x, y + .1, z, .6, .2, .6);
    B.add('ball', color, x, y + 2.2, z, .56, .62, .56, 0, true); B.add('cone', '#3b2a4f', x, y + 2.68, z, .8, .4, .8); this.lamps.push({ x, y: y + 2.2, z, color });
  }
  window(x, y, z, s = 1) {
    const B = this.batch, c = pick(this.r, ['#ffc45c', '#ffb347', '#ffd98a']);
    B.add('box', '#3b2a4f', x, y, z, 1.5 * s, 2 * s, .3); B.add('box', c, x, y, z + .1, 1.15 * s, 1.7 * s, .2, 0, true); B.add('cyl', '#3b2a4f', x, y + s, z, 1.5 * s, .3, 1.5 * s, 0, false, Math.PI / 2); B.add('cyl', c, x, y + .9 * s, z + .1, 1.15 * s, .2, 1.15 * s, 0, true, Math.PI / 2);
    B.add('box', '#3b2a4f', x, y + .2, z + .22, .12, 2.3 * s, .08); this.shaft(x, y, z + .3, s);
  }
  shaft(x, y, z, s) { (this.shafts ||= []).push([x, y, z, s]); }
  tower(x, z, y, h, w) {
    const { T, batch: B, r } = this; for (let i = 0; i < h; i++) B.add('cyl', pick(r, T.wall), x, y + i + .5, z, w + (i % 3 === 0 ? .25 : 0), 1, w + (i % 3 === 0 ? .25 : 0));
    B.add('cyl', T.edge, x, y + h + .2, z, w + .8, .4, w + .8); B.add('cone', T.roof, x, y + h + .4 + w * .85, z, w + 1, w * 1.7, w + 1); B.add('ball', '#ffcf5a', x, y + h + .5 + w * 1.7, z, .4, .4, .4, 0, true);
    for (let i = 2; i < h - 1; i += 3) this.window(x + (i % 2 ? .3 : -.3), y + i + .6, z + w / 2, .62);
  }
  tree(x, y, z, s = 1) {
    const { T, r, batch: B } = this; B.add('cyl', '#7c4a3a', x, y + .6 * s, z, .4 * s, 1.2 * s, .4 * s);
    if (r() < .5) for (let i = 0; i < 3; i++) B.add('cone', T.leaf[i], x, y + (1.6 + i * .85) * s, z, (2.2 - i * .5) * s, 1.5 * s, (2.2 - i * .5) * s, r());
    else for (let i = 0; i < 4; i++) B.add('ball', pick(r, T.leaf), x + (r() - .5) * 1.1 * s, y + (1.7 + r() * .9) * s, z + (r() - .5) * s, 1.4 * s, 1.25 * s, 1.4 * s);
  }
  tuft(x, y, z) { const { T, r, batch: B } = this; for (let i = 0; i < 3; i++) B.add('cone', pick(r, T.leaf), x + (r() - .5) * .6, y + .2, z + (r() - .5) * .4, .22, .4 + r() * .3, .22, 0, false, (r() - .5) * .5, (r() - .5) * .5); if (r() < .4) B.add('ball', pick(r, ['#ffd77a', '#f7a8c0', '#9fe0ff']), x, y + .5, z, .2, .2, .2, 0, true); }
  gear(x, y, z, s, speed, color) {
    const g = new THREE.Group(), m = matFor('cyl'); const add = (geo, sx, sy, sz, px, py, rz, c) => { const o = new THREE.Mesh(GEO[geo], matFor(geo).clone()); o.material.onBeforeCompile = matFor(geo).onBeforeCompile; o.material.customProgramCacheKey = matFor(geo).customProgramCacheKey; o.material.color.set(c); o.scale.set(sx, sy, sz); o.position.set(px, py, 0); o.rotation.z = rz; if (geo === 'cyl') o.rotation.x = Math.PI / 2; o.castShadow = false; g.add(o); };
    add('cyl', s * 1.7, .5, s * 1.7, 0, 0, 0, color); add('cyl', s * .5, .8, s * .5, 0, 0, 0, '#3b2a4f'); for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283; add('box', s * .34, s * .34, .5, Math.cos(t) * s * .95, Math.sin(t) * s * .95, t, color); }
    g.position.set(x, y, z); this.root.add(g); this.spin.push({ g, speed });
  }
  // North wall + invisible rail keep the play space readable; south side stays open and low.
  back(x0, x1, z, h, style) {
    const { r, batch: B, T } = this; this.solid(x0, h - 2, z - 1, x1, h + 14, z);
    if (style === 'glass') {
      this.bricks(x0, x1, z - .5, h, 1); for (let x = x0; x <= x1; x += 4) { B.add('box', T.wall[0], x, h + 4, z - .5, .35, 7, .35); if (x < x1) { const c = pick(r, ['#a6f0d8', '#bdf5df', '#8fe6cf']); (this.glass ||= []).push([Math.min(x + 2, x1), h + 4, z - .5, 3.7, 5.8]); B.add('ball', pick(r, T.leaf), x + 2, h + 1.8, z - 2.2, 3.4, 3 + r() * 3, 2, 0); if (r() < .5) B.add('ball', pick(r, ['#ff8fb0', '#ffd35c', '#c79bff']), x + 1 + r() * 2, h + 3 + r(), z - 1.2, .7, .7, .5, 0, true); } }
      B.add('box', T.wall[1], (x0 + x1) / 2, h + 7.4, z - .5, x1 - x0, .4, .6);
    } else if (style === 'attic') {
      this.bricks(x0, x1, z - .5, h, 6, { crumble: true }); for (let x = x0 + 3; x < x1; x += 7) { B.add('box', '#6e4136', x, h + 4, z + .1, .7, 8, .7); if (r() < .7) this.gear(x + 3.4, h + 2.6 + r() * 1.6, z + .15, .9 + r() * .7, (r() < .5 ? -1 : 1) * (.3 + r() * .6), pick(r, ['#e0a53c', '#c9683c', '#b9a05a'])); }
    } else {
      this.bricks(x0, x1, z - .5, h, 5, { crumble: true }); for (let x = x0 + 3; x < x1 - 1; x += 6) this.window(x, h + 2.3, z + .05);
      for (let x = x0 + 6; x < x1; x += 12) B.add('box', T.edge, x, h + 2.6, z + .1, .9, 5.2, .9);
    }
  }
  fence(x0, x1, z, h) {
    const { T, batch: B, r } = this; this.solid(x0, h, z, x1, h + 9, z + .5, { ghost: true });
    for (let x = x0 + .5; x < x1; x += 1) if (r() < .92) B.add('box', pick(r, [T.edge, T.edge, T.roof]), x, h + .28, z + .25, .42, .56 + r() * .2, .3); B.add('box', T.edge, (x0 + x1) / 2, h + .32, z + .3, x1 - x0, .14, .14);
  }
  block(x, y, z, w, h, d, color, solid = true) { this.batch.add('box', color, x, y + h / 2, z, w, h, d); if (solid) this.solid(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2); }
  sideWall(x, z0, z1, h, gz, gw = 3.2, tall = 4) { // wall across the path with a gap
    for (const [a, b] of [[z0, gz - gw / 2], [gz + gw / 2, z1]]) { if (b - a < .1) continue; this.solid(x - .5, h - 1, a, x + .5, h + tall + 6, b); for (let y = 0; y < tall - 1; y++) for (let z = a; z < b - .01; z += 1.5) { const e = Math.min(b, z + 1.5); if (y === tall - 2 && this.r() < .35) continue; this.batch.add('box', pick(this.r, this.T.wall), x, h + y + .5, (z + e) / 2, 1, 1, e - z); } }
  }
  // ---- breakables --------------------------------------------------------
  prop(type, x, z, y = null, extra = {}) {
    if (y === null) y = this.ground(x, z, 99); const P = PROPS[type], r = this.r, parts = [];
    P.make((shape, color, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => parts.push(this.pool.add(shape, color).at(x + px, y + py, z + pz).size(sx, sy, sz).rot(rx, ry, rz).put()), r);
    const p = { type, x, y, z, r: P.r, h: P.h, hp: P.hp || 1, coins: P.coins, parts, ...extra }; if (!P.soft) p.s = this.solid(x - P.r, y, z - P.r, x + P.r, y + P.h, z + P.r); this.props.push(p); return p;
  }
  shatter(parts, x, y, z, force = 6, life = 1.1) {
    for (const p of parts) { const a = Math.atan2(p.z - z, p.x - x) + (Math.random() - .5); const f = force * (.4 + Math.random() * .7);
      this.debris.push({ p, vx: Math.cos(a) * f, vy: 4 + Math.random() * 5, vz: Math.sin(a) * f, wx: (Math.random() - .5) * 14, wz: (Math.random() - .5) * 14, t: life + .7 + Math.random() * 1.2, k: 1, g: this.ground(p.x, p.z, p.y + .5) }); }
  }
  chips(x, y, z, colors, n = 6, size = .28) { const a = []; for (let i = 0; i < n; i++) { const s = size * (.6 + Math.random() * .8); a.push(this.pool.add(Math.random() < .7 ? 'box' : 'ball', colors[i % colors.length]).at(x + (Math.random() - .5) * .6, y + Math.random() * .6, z + (Math.random() - .5) * .6).size(s, s, s).put()); } this.shatter(a, x, y, z, 5, .7); }
  // ---- buildable piles ---------------------------------------------------
  pile(kind, x, z, o = {}) {
    const y = o.y ?? this.ground(x, z, 99), parts = [], r = this.r, K = PILES[kind];
    K.make((shape, color, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
      const a = r() * 6.283, d = Math.sqrt(r()) * 1.25, p = this.pool.add(shape, color);
      parts.push({ p, sx, sy, sz, to: [px, py, pz, rx, ry, rz], from: [x + Math.cos(a) * d, y + Math.min(sx, sy, sz) / 2 + r() * .55, z + Math.sin(a) * d, r() * .5, r() * 6, r() * .5], j: r() * 6, done: false });
    }, { x, y, z, ...o }, this);
    parts.sort((a, b) => a.to[1] - b.to[1] || a.to[0] - b.to[0]);
    const q = { kind, x, y, z, parts, t: 0, need: o.need || K.need || 1.5, built: false, on: o.on !== false, o, onBuilt: o.onBuilt }; this.piles.push(q); this.posePile(q, 0); return q;
  }
  posePile(q, time) {
    const n = q.parts.length, k = q.t / q.need; if (q.built) return;
    q.parts.forEach((a, i) => {
      const s = i / n * .72, u = Math.max(0, Math.min(1, (k - s) / .28)), e = u * u * (3 - 2 * u), [f, t] = [a.from, a.to];
      if (u >= 1 && !a.done) { a.done = true; sfx('click'); } if (u < 1) a.done = false;
      const hop = !q.on ? 0 : u === 0 ? Math.max(0, Math.sin(time * 5 + a.j)) * .16 : 0, sc = q.on ? 1 : 0;
      const L = i => f[i] + (t[i] - f[i]) * e; a.p.at(L(0), L(1) + hop + Math.sin(e * Math.PI) * 1.8, L(2)).rot(L(3) + Math.sin(e * Math.PI) * 3, L(4), L(5)).size(a.sx, a.sy, a.sz).put(sc * (1 + (u > .85 && u < 1 ? .15 : 0)));
    });
  }
  finishPile(q) { q.t = q.need; this.posePile(q, 0); for (const a of q.parts) { const [x, y, z, rx, ry, rz] = a.to; a.p.at(x, y, z).rot(rx, ry, rz).put(); } q.built = true; PILES[q.kind].done?.(this, q); }
  // ---- gadgets -----------------------------------------------------------
  gate(x, gz, h, cond) {
    const parts = []; for (let i = 0; i < 5; i++) parts.push(this.pool.add('box', i % 2 ? '#e0a53c' : '#c98a35').at(x, h + 1.5, gz - 1.28 + i * .64).size(.34, 3, .5).put()); for (const y of [.8, 2.2]) parts.push(this.pool.add('box', '#5b3a86').at(x, h + y, gz).size(.5, .3, 3.2).put());
    this.batch.add('box', this.T.roof, x, h + 3.35, gz, 1.3, .6, 4.4); this.batch.add('ball', '#ffcf5a', x, h + 3.95, gz, .6, .6, .6, 0, true); this.lamps.push({ x, y: h + 3.6, z: gz + 1, color: '#ffcf5a' });
    const g = { x, z: gz, y: h, parts, cond, open: false, t: 0, s: this.solid(x - .5, h - 1, gz - 1.7, x + .5, h + 10, gz + 1.7) }; this.gates.push(g); return g;
  }
  openGate(g) { if (g.open) return; g.open = true; this.remove(g.s); sfx('gate'); }
  plate(x, z, id) { const y = this.ground(x, z, 99); this.batch.add('box', '#3b2a4f', x, y + .04, z, 2, .1, 2); const p = { x, y, z, id, down: false, a: this.pool.add('box', '#ffcf5a').at(x, y + .14, z).size(1.6, .2, 1.6).put(), b: this.pool.add('ball', '#fff0b8').at(x, y + .26, z).size(.5, .1, .5).put() }; this.plates.push(p); return p; }
  box(x, z, y = null) {
    if (y === null) y = this.ground(x, z, 99); const mk = (c, s) => this.pool.add('box', c), parts = [[mk('#2fb3a4'), 0, 0, 0, 1.2, 1.2, 1.2], [mk('#ffe28a'), 0, 0, .58, .5, .5, .1], [mk('#ffe28a'), 0, .58, 0, .5, .1, .5], [mk('#1c7f78'), 0, -.52, 0, 1.28, .2, 1.28], [mk('#1c7f78'), 0, .5, 0, 1.28, .16, 1.28]];
    const b = { x, y, z, vy: 0, home: [x, y, z], held: false, parts, s: this.solid(x - .6, y, z - .6, x + .6, y + 1.2, z + .6, { dyn: true, box: true }) }; this.boxes.push(b); this.poseBox(b); return b;
  }
  poseBox(b, tilt = 0) { for (const [p, x, y, z, w, h, d] of b.parts) p.at(b.x + x, b.y + .6 + y, b.z + z).rot(0, 0, tilt).size(w, h, d).put(); Object.assign(b.s, { x0: b.x - .6, x1: b.x + .6, y0: b.y, y1: b.y + 1.2, z0: b.z - .6, z1: b.z + .6 }); b.s.ghosted = b.held; }
  mover(x, y, z, w, d, ax, dist, period, phase = 0) {
    const c = this.T.roof, P = [[this.pool.add('box', '#ffd77a'), 0, -.2, w, .4, d], [this.pool.add('box', c), 0, -.55, w - .5, .35, d - .5], [this.pool.add('ball', '#fff0b8'), 0, -.85, .7, .5, .7]];
    const m = { x, y, z, ax, dist, period, phase, P, cx: x, cy: y, cz: z, w, d, s: this.solid(x - w / 2, y - .6, z - d / 2, x + w / 2, y, z + d / 2, { dyn: true, mover: true }) }; this.movers.push(m); return m;
  }
  pendulum(x, y, z, phase, period = 3) {
    const g = new THREE.Group(); const rod = new THREE.Mesh(GEO.box, matFor('box')); rod.scale.set(.18, 6, .18); rod.position.y = -3; const bob = new THREE.Mesh(GEO.cyl, matFor('cyl').clone()); bob.material.onBeforeCompile = matFor('cyl').onBeforeCompile; bob.material.color.set('#e8a93a'); bob.scale.set(2, .5, 2); bob.rotation.z = Math.PI / 2; bob.position.y = -6.2; bob.castShadow = true;
    const eye = new THREE.Mesh(GEO.cyl, matFor('cyl', true).clone()); eye.material.color.set('#ff7a4d'); eye.scale.set(1, .56, 1); eye.rotation.z = Math.PI / 2; eye.position.y = -6.2; g.add(rod, bob, eye); g.position.set(x, y + 7.2, z); this.root.add(g); this.batch.add('box', '#6e4136', x, y + 7.4, z, .8, .6, 1.4); this.pendulums.push({ g, x, y: y + 7.2, z, phase, period, bx: x, by: y + 1, bz: z });
  }
  checkpoint(x, z) { const y = this.ground(x, z, 99); this.batch.add('cyl', '#5b3a86', x, y + .1, z, 1.7, .2, 1.7); this.batch.add('box', '#7c4a3a', x, y + .9, z - .7, .16, 1.6, .16); const f = this.pool.add('box', '#8d7fa8').at(x + .5, y + 1.4, z - .7).size(.9, .55, .08).put(); this.checks.push({ x, y, z, f, on: false }); }
  // Bits of the school that floated off: they fill the void past the ends of a level and behind its gaps.
  isle(x, y, z, s) {
    const { T, r, batch: B } = this, R = 2.2 * s; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const d = Math.hypot(i / 3.4, j / 2.4); if (d > 1.02) continue; const h = (1.15 - d) * 3.4 * s * (.7 + r() * .5); B.add('box', (i + j) % 2 ? T.a : T.b, x + i * R, y - .4 * s, z + j * R, R, .8 * s, R); B.add('box', r() < .5 ? T.edge : T.under, x + i * R, y - .8 * s - h / 2, z + j * R, R * .92, h, R * .92); }
    const k = r(); if (k < .5) this.tower(x + (r() - .5) * 3 * s, z - R, y, Math.round((4 + r() * 4) * s), 3.4 * s); else if (k < .75) { this.bricks(x - 2 * R, x + 2 * R, z - R, y, 4, { crumble: true }); this.window(x, y + 2.2, z - R + .55); }
    for (let i = 0; i < 2; i++) this.tree(x + (i ? 1 : -1) * R * (1 + r()), y, z + R * r(), 1.1 * s);
  }
  outskirts(title) {
    const B = this.batch, add = B.add, mist = new THREE.Color(this.T.fog[0]), c = new THREE.Color(); // hazy, so nobody mistakes them for somewhere to jump to
    B.add = (shape, color, ...a) => add.call(B, shape, c.set(color).lerp(mist, title ? .3 : a[7] ? .35 : .62).getStyle(), ...a);
    this.scatter(title); delete B.add;
  }
  scatter(title) {
    const { r } = this, walls = [...this.solids].filter(s => s.y1 - s.y0 === 16).map(s => [s.x0, s.x1]), x0 = Math.min(...[...this.solids].map(s => s.x0)), x1 = this.length, high = x => { for (let d = 0; d < 40; d += 2) for (const u of [x - d, x + d]) { const h = this.ground(u, 0, 99); if (h > -50) return h; } return 0; };
    if (title) { for (const [x, y, z, s] of [[-37, 1, -12, 1.2], [38, -1, -9, 1.3], [-60, 6, -24, 1.5], [61, 8, -26, 1.5], [-50, -7, 0, 1], [53, -8, 2, 1], [-84, 2, -30, 1.7], [86, 0, -32, 1.7]]) this.isle(x, y, z, s); return; }
    for (let x = x0 - 17, i = 0; x > x0 - 52; x -= 13, i++) this.isle(x, high(x) - 10 - (i % 2) * 4 - r() * 2, -9 - (i % 2) * 17 - r() * 5, 1 + r() * .3);
    for (let x = x1 + 18, i = 0; x < x1 + 53; x += 13, i++) this.isle(x, high(x) - 10 - (i % 2) * 4 - r() * 2, -9 - (i % 2) * 17 - r() * 5, 1 + r() * .3);
    for (let x = x0 + 6; x < x1 - 6; x += 9) if (!walls.some(w => x > w[0] - 2 && x < w[1] + 2)) this.isle(x, high(x) - 13 - r() * 4, -26 - r() * 9, 1.1 + r() * .4);
  }
  // ---- finish ------------------------------------------------------------
  bake(title = false) {
    const { T, r, batch: B } = this; for (let i = 0; i < this.length / 3.2; i++) { const x = r() * (this.length + 40) - 20, z = r() * 34 - 20, s = 4 + r() * 6, y = -9 - r() * 5; if (title || (x > -6 && x < this.length + 6)) B.add('ball', T.cloud, x, y, z, s * 1.7, s * .7, s); }
    for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const s = 5 + r() * 7; B.add('ball', T.cloud, (e < 0 ? -20 : this.length + 20) + e * r() * 46, -20 - r() * 7, r() * 50 - 40, s * 1.8, s * .7, s); }
    this.outskirts(title); B.build(this.root);
    const quad = new THREE.PlaneGeometry(1, 1), O = new THREE.Object3D();
    if (this.glass) { const m = new THREE.InstancedMesh(quad, new THREE.MeshBasicMaterial({ color: '#a6f5dc', transparent: true, opacity: .16, depthWrite: false }), this.glass.length); this.glass.forEach((g, i) => { O.position.set(g[0], g[1], g[2]); O.rotation.set(0, 0, 0); O.scale.set(g[3], g[4], 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); this.root.add(m); }
    if (this.shafts) { // moonlit window light spilling into the room
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ float e = smoothstep(0., .25, v.x) * smoothstep(1., .75, v.x); gl_FragColor = vec4(vec3(1., .72, .36) * e * v.y * v.y * .2, 1.); }' });
      const m = new THREE.InstancedMesh(quad, mat, this.shafts.length); this.shafts.forEach(([x, y, z, s], i) => { O.position.set(x, y - 1.2 * s, z + 1.5 * s); O.rotation.set(-.85, 0, 0); O.scale.set(1.5 * s, 4.6 * s, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.computeBoundingSphere(); this.root.add(m); this.shaftMesh = m;
    }
  }
  update(dt) {
    this.time += dt; const t = this.time; for (const s of this.spin) s.g.rotation.z += s.speed * dt;
    for (const m of this.movers) {
      const k = (1 - Math.cos((t / m.period + m.phase) * 6.283)) / 2, o = { x: m.cx, y: m.cy, z: m.cz }; m.cx = m.x; m.cy = m.y; m.cz = m.z; m['c' + m.ax] += k * m.dist; const s = m.s;
      s.vx = (m.cx - o.x) / dt; s.vy = (m.cy - o.y) / dt; s.vz = (m.cz - o.z) / dt; s.x0 = m.cx - m.w / 2; s.x1 = m.cx + m.w / 2; s.y1 = m.cy; s.y0 = m.cy - .6; s.z0 = m.cz - m.d / 2; s.z1 = m.cz + m.d / 2;
      for (const [p, x, y, w, h, d] of m.P) p.at(m.cx + x, m.cy + y, m.cz).size(w, h, d).put();
    }
    for (const p of this.pendulums) { const a = Math.sin((t / p.period + p.phase) * 6.283) * 1.15; p.g.rotation.x = a; p.bz = p.z - Math.sin(a) * 6.2; p.by = p.y - Math.cos(a) * 6.2; }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i], p = d.p; d.t -= dt; const K = this.kick; if (K && Math.abs(p.x - K.x) < .8 && Math.abs(p.z - K.z) < .8 && Math.abs(p.y - K.y) < 1 && Math.hypot(K.vx, K.vz) > 2) { d.vx = K.vx * 1.25 + (Math.random() - .5) * 3; d.vz = K.vz * 1.25 + (Math.random() - .5) * 3; d.vy = 3 + Math.random() * 3; d.wx = d.vz * 2; d.wz = -d.vx * 2; } d.vy -= 26 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt; p.rx += d.wx * dt; p.rz += d.wz * dt; const half = Math.min(p.sx, p.sy, p.sz) / 2;
      if (p.y < d.g + half && d.vy < 0 && p.y > d.g - 1) { p.y = d.g + half; d.vy *= -.42; d.vx *= .6; d.vz *= .6; d.wx *= .5; d.wz *= .5; } if (d.t < 0) { p.free(); this.debris.splice(i, 1); } else p.put(Math.min(1, d.t * 3.5));
    }
    for (const g of this.gates) if (g.open && g.t < 1) { g.t = Math.min(1, g.t + dt * 1.4); for (const p of g.parts) { p.oy ??= p.y; p.y = p.oy - g.t * g.t * 3.6; p.put(); if (g.t >= 1) p.free(); } }
    for (const q of this.piles) if (!q.built && q.on && Math.abs(q.x - this.focusX) < 36) this.posePile(q, t);
  }
  dispose() { freeShapes(this.root); this.batch.dispose(); this.pool.dispose(); this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); this.root.removeFromParent(); }
}

const W = ['#c98a4e', '#b87840', '#d79c60'];
export const PROPS = {
  crate:  { r: .6, h: 1.2, coins: 3, make: a => { a('box', W[1], 0, .6, 0, 1.05, 1.05, 1.05); for (const s of [-1, 1]) { a('box', W[2], 0, .6 + s * .48, 0, 1.2, .22, 1.2); a('box', W[0], s * .5, .6, .5, .22, .8, .22); } a('box', W[2], 0, .6, .53, .9, .2, .1, 0, 0, .7); } },
  barrel: { r: .5, h: 1.2, coins: 3, make: a => { a('cyl', '#a9623a', 0, .3, 0, .95, .5, .95); a('cyl', '#b87040', 0, .75, 0, 1.02, .4, 1.02); a('cyl', '#a9623a', 0, 1.05, 0, .92, .3, .92); a('cyl', '#5b5a7a', 0, .55, 0, 1.08, .1, 1.08); a('cyl', '#5b5a7a', 0, .95, 0, 1.06, .1, 1.06); } },
  fizz:   { r: .5, h: 1.2, coins: 4, make: a => { a('cyl', '#e0486a', 0, .3, 0, .95, .55, .95); a('cyl', '#c8324a', 0, .82, 0, 1, .5, 1); a('cyl', '#ffcf5a', 0, .56, 0, 1.08, .12, 1.08); a('ball', '#ffcf5a', 0, .8, .46, .34, .4, .14); a('cyl', '#fff6e4', 0, 1.1, 0, .8, .12, .8); a('cyl', '#3b2a4f', 0, 1.28, 0, .12, .3, .12); a('ball', '#ff9a4a', 0, 1.48, 0, .24, .28, .24); } },
  pot:    { r: .45, h: .8, coins: 2, make: (a, r) => { const c = pick(r, ['#d0663f', '#4a90b8', '#e0a53c']); a('cyl', c, 0, .3, 0, .7, .6, .7); a('cyl', c, 0, .65, 0, .9, .2, .9); a('ball', '#3aa58c', 0, .95, 0, .7, .6, .7); a('ball', '#ff9ab8', .18, 1.15, .15, .22, .22, .22); a('ball', '#ffe07a', -.2, 1.05, .2, .2, .2, .2); } },
  books:  { r: .5, h: 1.1, coins: 3, make: (a, r) => { for (let i = 0; i < 5; i++) { const c = pick(r, ['#c8536b', '#1f8f88', '#e0a53c', '#5b3a86', '#4a90b8']); a('box', c, (r() - .5) * .15, .12 + i * .22, 0, 1, .2, .75, 0, (r() - .5) * .6); } a('box', '#fff6e4', .05, 1.2, 0, .5, .08, .4, 0, .4, .1); } },
  bench:  { r: .55, h: .7, coins: 3, make: a => { a('box', W[0], 0, .55, 0, 1.3, .18, .8); for (const s of [-1, 1]) for (const t of [-1, 1]) a('box', W[1], s * .5, .25, t * .28, .18, .5, .18); a('box', W[2], 0, 1, -.35, 1.3, .3, .14); } },
  pillow: { r: .6, h: 1, coins: 2, make: (a, r) => { for (let i = 0; i < 5; i++) a('ball', pick(r, ['#f7b7c8', '#fff0cf', '#9fd8e8', '#c9b3ee']), (r() - .5) * .5, .2 + i * .22, (r() - .5) * .4, 1.1 - i * .1, .4, .9, 0, r() * 3); } },
  trunk:  { r: .7, h: 1.1, hp: 2, coins: 10, make: a => { a('box', '#5b3a86', 0, .4, 0, 1.4, .8, 1); a('box', '#6d499c', 0, .9, 0, 1.45, .35, 1.05); a('box', '#ffcf5a', 0, .75, .52, .3, .35, .1); for (const s of [-1, 1]) a('box', '#ffcf5a', s * .5, .55, 0, .14, 1.1, 1.1); } },
  clock:  { r: .5, h: 2, hp: 2, coins: 8, make: a => { a('box', '#7c4a3a', 0, .8, 0, .9, 1.6, .7); a('box', '#8d5846', 0, 1.8, 0, 1.1, .8, .8); a('cyl', '#fff6e4', 0, 1.8, .4, .7, .1, .7, Math.PI / 2); a('box', '#20152e', 0, 1.88, .47, .06, .26, .04); a('box', '#20152e', .08, 1.8, .47, .2, .06, .04); a('ball', '#ffcf5a', 0, .7, .36, .3, .3, .1); } },
  wall:   { r: .75, h: 2.4, hp: 2, coins: 4, make: (a, r) => { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) a('box', pick(r, ['#d9a86c', '#c8955a']), s * .38 + (i % 2 ? .1 : -.1), .4 + i * .8, 0, .74, .78, 1.4); a('box', '#7c4a3a', 0, 1.2, .72, .12, 1.6, .06, 0, 0, .5); a('box', '#7c4a3a', .1, 1.5, .72, .1, .9, .06, 0, 0, -.6); } },
};

export const PILES = {
  bridge: { need: 1.7, label: 'a bridge', make: (a, o) => { const n = o.len, y = o.y; for (let i = 0; i < n; i++) a('box', W[i % 3], o.bx + i + .5, y - .16, o.z, .92, .3, 3); for (const s of [-1, 1]) { for (let i = 0; i <= n; i += 3) a('box', '#7c4a3a', o.bx + Math.min(n - .2, i + .2), y + .35, o.z + s * 1.45, .22, .8, .22); a('box', '#ffd77a', o.bx + n / 2, y + .7, o.z + s * 1.45, n, .14, .14); } }, done: (w, q) => w.solid(q.o.bx - .2, q.y - .4, q.z - 1.5, q.o.bx + q.o.len + .2, q.y, q.z + 1.5) },
  stairs: { need: 1.7, label: 'some stairs', make: (a, o) => { const n = o.steps; for (let i = 0; i < n; i++) { const h = (i + 1) * o.rise / n; a('box', W[i % 3], o.bx + i * 1.4 + .7, o.y + h - .2, o.z, 1.4, .4, 3); a('box', '#a59cc9', o.bx + i * 1.4 + .7, o.y + (h - .4) / 2, o.z - .8, 1.2, Math.max(.1, h - .4), 1); a('box', '#978dc0', o.bx + i * 1.4 + .7, o.y + (h - .4) / 2, o.z + .8, 1.2, Math.max(.1, h - .4), 1); } }, done: (w, q) => { const o = q.o; for (let i = 0; i < o.steps; i++) w.solid(o.bx + i * 1.4, q.y - .5, q.z - 1.5, o.bx + (i + 1) * 1.4 + .01, q.y + (i + 1) * o.rise / o.steps, q.z + 1.5); } },
  bouncer: { need: 1.3, label: 'a bouncy mushroom', make: (a, o) => { const { bx: x, y, bz: z } = o; a('cyl', '#fff0d8', x, y + .3, z, 1.1, .6, 1.1); a('cyl', '#ffd6a0', x, y + .62, z, 1.7, .16, 1.7); a('ball', '#e0486a', x, y + .72, z, 2.7, .9, 2.7); for (let i = 0; i < 6; i++) { const t = i * 1.05; a('ball', '#fff6e4', x + Math.cos(t) * .82, y + 1.02, z + Math.sin(t) * .82, .36, .16, .36); } a('ball', '#fff6e4', x, y + 1.14, z, .5, .14, .5); }, done: (w, q) => w.solid(q.o.bx - 1.15, q.y, q.o.bz - 1.15, q.o.bx + 1.15, q.y + 1.05, q.o.bz + 1.15, { bounce: q.o.power || 21 }) },
  box: { need: 1.2, label: 'a floaty box', make: (a, o) => { const { x, y, z } = o; a('box', '#2fb3a4', x, y + .6, z, 1.2, 1.2, 1.2); a('box', '#ffe28a', x, y + .6, z + .58, .5, .5, .1); a('box', '#1c7f78', x, y + .08, z, 1.28, .2, 1.28); a('box', '#1c7f78', x, y + 1.1, z, 1.28, .16, 1.28); a('box', '#ffe28a', x, y + 1.18, z, .5, .1, .5); }, done: (w, q) => { for (const a of q.parts) a.p.free(); w.box(q.x, q.z, q.y); } },
  door: { need: 2.2, label: 'the way out', make: (a, o) => { const { bx: x, y, bz: z } = o; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) a('box', i % 2 ? '#a59cc9' : '#c6bde0', x + s * 1.5, y + .5 + i, z, .9, .96, 1.1); for (let i = 0; i < 7; i++) { const t = Math.PI * i / 6; a('box', i % 2 ? '#ffcf5a' : '#e0a53c', x + Math.cos(t) * 1.5, y + 4 + Math.sin(t) * 1.4, z, .85, .7, 1.1, 0, 0, t + Math.PI / 2); } a('box', '#5b3a86', x, y + .1, z + .4, 3.6, .2, 2.2); a('ball', '#fff0b8', x, y + 5.9, z, .6, .6, .6); }, done: (w, q) => w.openExit(q.o.bx, q.y, q.o.bz) },
  cannon: { need: 2.4, label: 'the Tidy Cannon', make: (a, o) => { const { x, y, z } = o; a('box', '#5b3a86', x, y + .3, z, 1.6, .5, 1.6); for (const s of [-1, 1]) a('cyl', '#7c4a3a', x + s * .85, y + .5, z, 1, .25, 1, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) a('cyl', i % 2 ? '#ffcf5a' : '#2fb3a4', x, y + 1 + i * .42, z, 1 - i * .08, .4, 1 - i * .08); a('cyl', '#ffcf5a', x, y + 2.7, z, 1.15, .2, 1.15); a('ball', '#fff0b8', x, y + 2.8, z, .7, .4, .7); } },
};
