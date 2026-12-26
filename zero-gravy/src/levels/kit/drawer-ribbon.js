// A racing ribbon: a strip of track laid by a walking "pen", with banked turns, wall-rides and loops.
// Gravity always points into the track, whichever way up that is, so the whole ribbon can be ridden or walked.
//   const r = ribbon(L, { at, heading: [x, y, z], width, steps: [['go', 20], ['turn', 90, 26, 40], ['climb', -14, 40], ['loop', 13, 11]] })
// turn: degrees (+ left), radius, bank in degrees. climb: degrees (+ up), radius. loop: radius, sideways shift (+ left).
import * as THREE from '../../../vendor/three.module.min.js';
const { PI, ceil, abs, min, max, sin, cos } = Math, RAD = PI / 180, Y = new THREE.Vector3(0, 1, 0), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), STEP = 1.6;

// Walks the pen along and notes a frame { p, f, u, bank } every STEP metres.
function lay(o) {
  const p = V(...o.at), f = V(...o.heading).normalize(), u = V(0, 1, 0).addScaledVector(f, -f.y).normalize(), list = [], q = new THREE.Quaternion(), side = V(), note = bank => list.push({ p: p.clone(), f: f.clone(), u: u.clone(), bank });
  note(0); for (const [kind, a, b, c] of o.steps) {
    const len = kind === 'go' ? a : kind === 'loop' ? 2 * PI * a : abs(a) * RAD * b, n = max(1, ceil(len / STEP)), ds = len / n;
    for (let i = 0; i < n; i++) {
      if (kind === 'turn') { q.setFromAxisAngle(Y, a * RAD / n); f.applyQuaternion(q); u.applyQuaternion(q); } else if (kind === 'climb' || kind === 'loop') { side.crossVectors(u, f).normalize(); q.setFromAxisAngle(side, -(kind === 'loop' ? 360 : a) * RAD / n); f.applyQuaternion(q); u.applyQuaternion(q); if (kind === 'loop') p.addScaledVector(side, b / n); }
      p.addScaledVector(f, ds); note(kind === 'turn' ? (c || 0) * -Math.sign(a) : 0);
    }
  }
  // Ease the banking in and out, then lean each frame by it.
  const lean = list.map((_, i) => { let s = 0, n = 0; for (let k = -7; k <= 7; k++) { const e = list[i + k]; if (e) { s += e.bank; n++; } } return s / n; });
  list.forEach((e, i) => { const next = list[min(i + 1, list.length - 1)].p, prev = list[max(i - 1, 0)].p; e.t = next.clone().sub(prev).normalize(); e.n = e.u.clone().addScaledVector(e.t, -e.u.dot(e.t)).normalize().applyAxisAngle(e.t, lean[i] * RAD); e.s = V().crossVectors(e.n, e.t); }); return list;
}

export function ribbon(L, o) {
  const { S } = L, W = o.width || 8, T = .7, list = lay(o), mid = V(); for (const e of list) mid.addScaledVector(e.p, 1 / list.length); const body = L.body({ pos: mid, name: 'ribbon' }), N = list.length, loc = list.map(e => e.p.clone().sub(mid));
  const m = new THREE.Matrix4(), rot = e => new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(e.s, e.n, e.t));
  // What you stand on: short overlapping slabs, and a kerb each side.
  for (let i = 0; i < N - 1; i++) { const a = list[i], b = list[i + 1], c = loc[i].clone().lerp(loc[i + 1], .5), e = { n: a.n.clone().add(b.n).normalize(), t: b.p.clone().sub(a.p).normalize() }, len = b.p.distanceTo(a.p) + .9; e.n.addScaledVector(e.t, -e.n.dot(e.t)).normalize(); e.s = V().crossVectors(e.n, e.t); const r = rot(e), put = (w, h, x, y) => body.add(S.box(w, h, len, .1), { pos: c.clone().addScaledVector(e.s, x).addScaledVector(e.n, y), rot: r, visible: false, surface: { tag: 'unsafe' }, cam: h < 1 && x === 0 }); put(W, T, 0, -T / 2); for (const x of [-1, 1]) put(.5, 1.1, x * (W / 2 + .1), .2); }
  body.paint(strip(list, loc, W, T, o.colors), { mat: o.mat || 'glaze', matrix: new THREE.Matrix4() }); body.paint(kerbs(list, loc, W, o.edge || '#e8b04a'), { mat: 'brass', matrix: new THREE.Matrix4() });
  // Nearest frame to a point in the body's space. Both the gravity volume and its direction ask for this, so remember the last answer.
  const memo = { x: NaN, y: 0, z: 0, i: 0, d: 0 }, near = (x, y, z) => { if (x === memo.x && y === memo.y && z === memo.z) return memo; let bi = 0, bd = Infinity; for (let i = 0; i < N; i++) { const q = loc[i], a = x - q.x, b = y - q.y, c = z - q.z, d = a * a + b * b + c * c; if (d < bd) { bd = d; bi = i; } } memo.x = x; memo.y = y; memo.z = z; memo.i = bi; memo.d = Math.sqrt(bd); return memo; };
  const reach = o.reach || 7.5, R = max(...loc.map(q => q.length())) + reach, tmp = V();
  body.gravity({ kind: 'fn', shape: { type: 'ribbon', R, d: (x, y, z) => near(x, y, z).d - reach }, priority: 3, fn: (q, out) => { const i = near(q.x, q.y, q.z).i, e = list[i], k = max(-1, min(1, tmp.copy(q).sub(loc[i]).dot(e.t) / STEP)), other = list[max(0, min(N - 1, i + Math.sign(k)))]; out.copy(e.n).lerp(other.n, abs(k) * .5).negate(); } });
  const local = V();
  return { body, list, N, length: list.reduce((s, e, i) => s + (i ? e.p.distanceTo(list[i - 1].p) : 0), 0), start: list[0], end: list[N - 1], where(p) { const e = near(...body.toLocal(p, local).toArray()); return { i: e.i, d: e.d }; }, at: (i, x = 0, y = 0) => { const e = list[max(0, min(N - 1, Math.round(i)))]; return e.p.clone().addScaledVector(e.s, x).addScaledVector(e.n, y); } };
}

// The visible band: chequered top with arrows, plain underside.
function strip(list, loc, W, T, colors = ['#c22b45', '#d8405a', '#ffe9b8']) {
  const pos = [], nor = [], col = [], C = colors.map(c => new THREE.Color(c)), COLS = 8, P = (i, x, y) => loc[i].clone().addScaledVector(list[i].s, x).addScaledVector(list[i].n, y);
  const quad = (a, b, c, d, n0, n1, k) => { for (const [v, n] of [[a, n0], [b, n1], [c, n1], [a, n0], [c, n1], [d, n0]]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(k.r, k.g, k.b); } };
  for (let i = 0; i < list.length - 1; i++) {
    const n0 = list[i].n, n1 = list[i + 1].n;
    for (let j = 0; j < COLS; j++) { const x0 = -W / 2 + W * j / COLS, x1 = x0 + W / COLS, arrow = i % 10 === (j < COLS / 2 ? j : COLS - 1 - j) && j > 0 && j < COLS - 1, k = arrow || j === 0 || j === COLS - 1 ? C[2] : C[(i >> 2) & 1]; quad(P(i, x0, 0), P(i + 1, x0, 0), P(i + 1, x1, 0), P(i, x1, 0), n0, n1, k); }
    const m0 = n0.clone().negate(), m1 = n1.clone().negate(); quad(P(i, W / 2, -T), P(i + 1, W / 2, -T), P(i + 1, -W / 2, -T), P(i, -W / 2, -T), m0, m1, C[0]);
  }
  return geo(pos, nor, col);
}
function kerbs(list, loc, W, color) {
  const pos = [], nor = [], col = [], C = new THREE.Color(color), AROUND = 8;
  for (const s of [-1, 1]) for (let i = 0; i < list.length - 1; i++) for (let j = 0; j < AROUND; j++) { const at = (k, a) => { const e = list[k], n = e.s.clone().multiplyScalar(cos(a)).addScaledVector(e.n, sin(a)); return [loc[k].clone().addScaledVector(e.s, s * (W / 2 + .1)).addScaledVector(e.n, .25).addScaledVector(n, .42), n]; }, a0 = j / AROUND * 2 * PI, a1 = (j + 1) / AROUND * 2 * PI, A = at(i, a0), B = at(i, a1), D = at(i + 1, a0), E = at(i + 1, a1); for (const [v, n] of [A, B, E, A, E, D]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(C.r, C.g, C.b); } }
  return geo(pos, nor, col);
}
function geo(pos, nor, col) { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }

// A race along a ribbon against the clock. o: { limit: seconds, onStart, onWin(time), onLose(time) }. Cutting corners does not count.
export function race(L, track, o) {
  const G = L.G, s = { on: false, t: 0, best: 0, won: false }, END = track.N - 5;
  L.every(dt => {
    const p = G.p, w = track.where(p.pos), here = w.d < 9;
    if (!s.on) { if (here && w.i >= 3 && w.i < 9 && p.grounded) { s.on = true; s.t = 0; s.best = w.i; G.emit('check', p.pos); o.onStart?.(); } return; }
    s.t += dt; if (here && w.i > s.best && w.i < s.best + 14) s.best = w.i; const left = o.limit - s.t;
    G.prompt(left > 0 ? `${left.toFixed(1)}   ${Math.round(s.best / END * 100)}%` : 'Too slow. The goose has gone home.');
    if (s.best >= END) { s.on = false; if (left > 0) { s.won = true; o.onWin?.(s.t); } else o.onLose?.(s.t); } else if (left < -4 || p.dead || (here && w.i < 3) || (!here && p.grounded && s.t > 1)) s.on = false;
  });
  return s;
}
