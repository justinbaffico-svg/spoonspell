// Walks a creature over every kind of crease, while still and while the street is moving under it.
import * as THREE from '../vendor/three.module.min.js'; import * as S from '../src/engine/sdf.js'; import { Space, Mover } from '../src/engine/space.js';
import { Fold, Plate, Strip, curl, both, page, MapTower, RollUp, zigzag, boxSquare, melt } from '../src/levels/kit/fold.js';
const { PI, abs, max } = Math, dt = 1 / 60; let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, x); if (!c) bad++; };
const kit = () => { const space = new Space(new THREE.Scene()); return { G: { space, emit() {}, p: null }, space, S, body: o => space.body(o) }; };
// Drives a mover along its heading. Reports how much of the time it was on the ground, its biggest hop and its sharpest turn.
function walk(L, m, secs, speed, o = {}) {
  let g = 0, n = 0, hop = 0, snap = 0, lost = 0; const was = m.pos.clone(), up = m.up.clone(), rel = new THREE.Vector3();
  for (let i = 0; i < secs * 60; i++) { L.space.step(dt); rel.copy(m.pos); const b = m.ground?.body || (m.field?.body.carryAir ? m.field.body : null); if (b?.moving) rel.applyMatrix4(b.step); const c = m.climb(); m.vel.copy(m.fwd).multiplyScalar(speed).addScaledVector(m.up, c); if (o.jump && i % o.jump === 0 && m.grounded) { m.leave(); m.setClimb(12); } up.copy(m.up); m.step(dt); n++; if (m.grounded) g++; hop = max(hop, rel.distanceTo(m.pos)); snap = max(snap, up.angleTo(m.up)); if (m.lost) lost++; if (o.until?.(m)) break; o.each?.(m, i); }
  return { g: g / n, hop, snap, lost, secs: n / 60, s: `ground ${(g / n * 100).toFixed(0)}% hop ${hop.toFixed(2)} turn ${snap.toFixed(2)} lost ${lost} in ${(n / 60).toFixed(1)}s` };
}
const mover = (L, at, fwd) => { L.space.finish(); const m = new Mover(L.space, { pos: at }); m.settle(); m.fwd.set(...fwd); m.square(); m.snapDown(2); return m; };
const onPlate = (m, p) => { const l = p.body.toLocal(m.pos); return abs(l.y) < .5 && l.z > -.6 && l.z < p.len + .6; };

// 1. Two plates at every angle from a deep valley to a sharp ridge, both ways across.
for (const deg of [-100, -90, -60, -30, 15, 45, 60, 90, 120, 140]) for (const back of [false, true]) {
  const L = kit(), s = new Strip(L, { w: 12, lens: [14, 14], bend: i => (i ? deg * PI / 180 : 0) }), a = s.plates[back ? 1 : 0], b = s.plates[back ? 0 : 1], q = new THREE.Vector3(0, 0, back ? -1 : 1).transformDirection(a.body.group.matrixWorld), m = mover(L, a.at(0, .1, back ? 12 : 2), q.toArray());
  const r = walk(L, m, 5, 8, { until: m => { const z = b.body.toLocal(m.pos).z; return onPlate(m, b) && z > 5 && z < 9; } }); ok(`crease ${deg}${back ? ' back' : ''}`, r.secs < 2.8 && r.g > (abs(deg) > 90 ? .7 : .93) && r.lost === 0 && r.hop < .6, r.s);
}
// 2. A street that curls right over, and a closed loop.
{ const L = kit(), s = new Strip(L, { w: 14, lens: [20, ...Array(8).fill(4), 30], bend: i => (i >= 1 && i <= 9 ? PI / 9 : 0) }), m = mover(L, s.at(4, 0, .1).toArray(), [0, 0, 1]), r = walk(L, m, 9, 8, { until: m => m.up.y < -.999 && s.last.body.toLocal(m.pos).z > 20 }); ok('walk up and over a curl', r.secs < 9 && r.g > .97 && !r.lost, r.s); }
{ const N = 18, L = kit(), s = new Strip(L, { w: 14, lens: Array(N).fill(4.5), bend: i => (i ? 2 * PI / N : 0) }), m = mover(L, [0, .1, 2], [0, 0, 1]); let top = 0; const r = walk(L, m, 22, 8, { each: m => { top = max(top, m.pos.y); } }); ok('laps inside a full loop', r.g > .97 && !r.lost && top > 25, r.s + ` top ${top.toFixed(1)}`); }
// 3. The same curl while it is happening: walking, standing at each place, and jumping.
for (const [n, at, speed, jump] of [['walk into it', 6, 7, 0], ['stand on the first seam', 20, 0, 0], ['stand mid curl', 34, 0, 0], ['stand at the far end', 78, 0, 0], ['jump at the far end', 70, 0, 50], ['run along the end', 56, 6, 0], ['run and jump up the curl', 14, 7, 55]]) {
  const L = kit(), f = new Fold(L, { time: 4 }), s = new Strip(L, { w: 14, lens: [20, ...Array(8).fill(4), 34], folds: [f], bend: i => (i >= 1 && i <= 9 ? PI / 9 * f.k : 0) }), m = mover(L, [0, .1, at], [0, 0, speed && at > 50 ? -1 : 1]); f.to(1); const r = walk(L, m, 6, speed, { jump }); ok('moving curl: ' + n, !r.lost && r.hop < .75 && (jump || r.g > .95) && s.plates.some(p => { const l = p.body.toLocal(m.pos); return l.z > -1 && l.z < p.len + 1 && l.y > -.3 && l.y < 6; }), r.s);
}
// 4. A box that folds up around someone standing, and walking, near its corner.
for (const [n, p, v] of [['middle', [0, .1, 10], 0], ['on the seam', [0, .1, 19.9], 0], ['by the corner', [9, .1, 19], 0], ['walking at the wall', [0, .1, 10], 5], ['walking into the corner', [3, .1, 6], 4]]) {
  const L = kit(), f = new Fold(L, { time: 3 }), base = new Plate(L, { w: 20, len: 20 }), q = { lens: [20] }, B = boxSquare(L, { base, fold: f, sides: { N: q, S: q, E: q, W: q } }), m = mover(L, p, [n.includes('corner') && v ? .5 : 0, 0, 1]); f.to(1); const r = walk(L, m, 7, v, { until: m => v && f.k > .99 && m.pos.y > 12 }); ok('box square: ' + n, !r.lost && r.g > .93 && (!v || m.pos.y > 5), r.s + ` at ${m.pos.toArray().map(x => x.toFixed(1))}`);
}
// 5. Riding a page right over, and walking across the join afterwards.
{ const L = kit(), f = new Fold(L, { time: 3 }), P = page(L, { w: 16, len: 16, fold: f }), m = mover(L, [2, .1, 8], [0, 0, 1]); f.to(1); const r = walk(L, m, 5, 0); ok('ride a page over', r.g > .95 && m.up.y < -.99, r.s); }
// 6. The map tower opens into a path you can run along.
{ const L = kit(), f = new Fold(L, { time: 3 }), base = new Plate(L, { w: 12, len: 10 }), T = new MapTower(L, { pos: [0, 0, 10], w: 8, len: 8, thick: 3, n: 5, fold: f }); L.space.finish(); const top = T.plates[4].body.toWorld([0, 0, 4]); f.to(1); const m = mover(L, [0, .1, 2], [0, 0, 1]); walk(L, m, 5, 0); const r = walk(L, m, 7, 8, { until: m => m.pos.z > 46 }); ok('map tower', m.pos.z > 45 && r.g > .97, r.s + ` folded top ${top.toArray().map(x => x.toFixed(1))}`); }
// 7. An alley that squeezes in and out while you run along it.
{ const L = kit(), n = 8; let t = 0; const s = new Strip(L, { w: 9, lens: [...Array(n).fill(4), 5], tick: (time) => { t = time; }, bend: zigzag(() => .3 + .3 * Math.sin(t * 2), n), folds: [] }), m = mover(L, s.at(1, 0, .1).toArray(), [0, 0, 1]), r = walk(L, m, 9, 8, { until: m => s.last.body.toLocal(m.pos).z > 2 }); ok('accordion alley', !r.lost && r.g > .9 && r.secs < 8, r.s); }
// 8. The rolling street: outrun it, and get carried over by it.
for (const [n, run] of [['outrun', 8], ['caught', 3]]) { const L = kit(), R = new RollUp(L, { w: 12, tall: 9, lens: Array(18).fill(5), rot: [0, PI, 0], pos: [0, 0, 90], tick: (t, dt) => { R.front = Math.min(R.total - 8, R.front + 6.5 * dt); } }); const m = mover(L, [0, .1, 12], [0, 0, 1]), r = walk(L, m, 9, run, { until: m => m.pos.z > 80 }); ok('rolling street: ' + n, run === 8 ? m.pos.z > 80 && r.g > .97 : !r.lost && r.hop < .5, r.s + ` z ${m.pos.z.toFixed(1)}`); }
// 9. A tower on a slab, walked from the wall to the ground and round the rim to the underside.
{ const L = kit(), b = L.body({}), slab = S.box(26, 4, 26, 1.6), shaft = S.box(8, 24, 8, 1.4), sh = melt([{ shape: slab, pos: [0, -2, 0] }, { shape: shaft, pos: [0, 11, 0] }], 5); b.add(slab, { pos: [0, -2, 0] }); b.add(shaft, { pos: [0, 11, 0] }); b.gravity({ kind: 'surface', shape: sh, range: 8 }); const m = mover(L, [0, 14, 4.2], [0, -1, 0]); let under = false; const r = walk(L, m, 8, 8, { until: m => (under = m.up.y < -.99 && m.pos.y < -3.9) }); ok('tower wall to square to underside', under && r.g > .95, r.s); }
process.exitCode = bad ? 1 : 0;
