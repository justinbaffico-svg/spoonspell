// Two rooms that cannot exist, for the Department of Stairs. Both are built the ordinary way up in their own space.
//   perpetual  a square staircase that goes up all the way round and arrives where it began. The way out is down.
//   shaft      a stairwell whose floor is its own ceiling. You fall past the same three landings until the bells are rung.
import * as THREE from '../../../vendor/three.module.min.js';
import { Way, along, DOWN, STONE, BRASS, WOOD, block, rod } from './stairs.js';
import { Board, Clerks, facing, sign } from './office.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = [0, 1, 0], PI = Math.PI;
const FORWARD = [0, 0, 1], BACK = [0, 0, -1];
const glowBall = (body, pos, r = .3) => body.deco(new THREE.SphereGeometry(r, 14, 10), { pos, color: '#fff0c8', mat: 'glow', shadow: false });

// ---- the perpetual staircase ----------------------------------------------------------
// Four flights round a square hall. The arch at the top of the last one opens out of the arch at the foot of the first.
const LAPS = ['Forty steps up, and here we are at the bottom. Typical.', 'Up again. I admire your optimism, if nothing else.', 'Three laps. There is a prize for that. Nobody has ever claimed it.', 'I shall wait here. You will be back in a moment.'];
const RISE4 = 12, ARCH = V(-7.5, 0, -5), DOOR = { w: 3.6, h: 4.8 };

export function perpetual(D, at, rot, lampAt) {
  const { L, G } = D, { S } = L, paint = DOWN['+y'], b = L.body({ name: 'perpetual staircase', pos: at, rot });
  b.add(S.room(21, 22, 21, 1, .3), { pos: [0, 11, 0], color: '#5f78b8', mat: 'stone' }); b.gravity({ kind: 'dir', shape: S.box(21, 24, 21, .01), pos: [0, 11, 0] });
  const w = new Way(L, b, { p: ARCH, f: FORWARD, color: paint, pull: false }), corners = [];
  for (let i = 0; i < 4; i++) { w.flat(3, { rails: i > 0 }).stairs(10).flat(1); corners.push(w.at(0, 0, 2.5)); w.turn('L', 5); }
  archways(b, S, paint); hallFloor(D, b, paint); walls(b, corners);
  const top = ARCH.clone().setY(RISE4), state = { laps: 0, out: false }, signs = notices(b);
  const pass = () => { state.laps++; signs.landing.set(state.laps === 1 ? ['WAY OUT:', 'DOWN'] : ['STILL', 'DOWN']); G.say(LAPS[Math.min(state.laps, 4) - 1]); if (state.laps === 3) G.after(.5, () => G.spill(G.p.pos.clone().addScaledVector(G.p.up, 1), G.p.up, 40)); }; // three laps earn a prize
  const loop = L.portal({ a: { body: b, pos: top, rot: facing(UP, BACK), ...DOOR }, b: { body: b, pos: ARCH, rot: facing(UP, FORWARD) }, frame: false, tint: '#90c8ff', upright: true, vanish: true, onPass: pass });
  const show = out => { if (out === state.out) return; state.out = out; loop.setOn(!out); D.wayOut.setOn(out); signs.arch.set(out ? ['WAY OUT'] : ['UPSTAIRS']); signs.arch.mesh.material.emissiveIntensity = out ? .9 : .35; if (out) G.emit('ding', b.toWorld(ARCH)); };
  // The arch at the bottom changes its mind only when the hero is well away from it, so nobody sees it happen.
  L.every(() => { const p = b.toLocal(G.p.pos); if (Math.abs(p.x) > 11 || Math.abs(p.z) > 11 || p.y < -2 || p.y > 24) return; if (p.y > RISE4 / 2) show(false); else if (state.laps && p.distanceTo(ARCH) > 9) show(true); });
  const wall = (p, r, fn) => L.near(b.toWorld(p), r, fn, { again: true });
  wall(corners[0], 3, () => { if (state.laps < 2 || state.told) return; state.told = true; G.say('The way out is down. With stairs it generally is.'); G.cam.cut({ time: 2.6, blend: .01, pos: b.toWorld(V(-3.4, 3.4, 3.5)), look: b.toWorld(V(-7.4, 2.3, -5)), up: b.dirToWorld(V(0, 1, 0)), fov: 56 }); });
  const up = b.dirToWorld(V(0, 1, 0)), high = b.toWorld(V(8.6, 19.6, 8.8)), low = b.toWorld(V(-4, 2, -3.5));
  L.near(b.toWorld(V(-2.5, 0, -4)), 2.6, () => { G.say('The Perpetual Staircase. It goes up. That is all it does.'); D.board.next(7); D.scene(G, 3.4, { time: 4, blend: 1.1, fov: 72, pos: t => high.clone().addScaledVector(up, -t * .9), look: low, up }); });
  const world = w.trail.map(t => ({ p: b.toWorld(t.p), u: b.dirToWorld(t.u), f: b.dirToWorld(t.f) })), pts = along(world, 2.6);
  L.actor(() => { for (const q of pts) G.coins.put(q.p.clone().addScaledVector(q.u, .6), q.u); });
  new Clerks(L, b, [{ trail: w.trail, n: 5, side: 1.4 }], at);
  for (const [x, y, z] of [[0, 9, 0], [-7.5, 5, 7.5], [7.5, 14, 0], [-7.5, 5, -3]]) lampAt(b.toWorld(V(x, y, z)), x ? '#ffd9a0' : '#cfe2ff', x ? 9 : 17, x ? .8 : 1.1);
  return { body: b, trail: world, arch: b.toWorld(ARCH), state, entry: { body: b, pos: [10.5, 0, -4], rot: facing(UP, [-1, 0, 0]), w: 3.6, h: 4.8, frame: { color: paint.color, trim: BRASS } }, exit: { body: b, pos: ARCH, rot: facing(UP, FORWARD), ...DOOR, frame: false } };
}
// Two stout gatehouses, one above the other, to hold the two arches.
function archways(b, S, paint) {
  for (const [y, dir, h, deep] of [[0, -1, 7.2, 5.5], [RISE4, 1, 8.6, 1.5]]) { // the lower one goes right back to the wall, so that there is no dead end behind it
    const z = ARCH.z + dir * deep / 2, x = ARCH.x; b.add(S.box(5.9, h, deep, .08), { pos: [x + .02, y + h / 2, z], color: STONE, mat: 'stone' }); const face = ARCH.z - dir * .06;
    for (const e of [-1, 1]) b.add(S.box(.42, DOOR.h + .4, .5, .06), { pos: [x + e * (DOOR.w / 2 + .21), y + DOOR.h / 2 + .2, face], color: paint.color, mat: 'wood', cam: false }); b.add(S.box(DOOR.w + 1.3, .5, .6, .08), { pos: [x, y + DOOR.h + .3, face], color: paint.color, mat: 'wood', cam: false });
  }
  const side = facing(UP, [1, 0, 0]), B = new Board(b, V(ARCH.x + 2.97, 0, -7.8), side); sign(b, ['\u2190 STAIRS', 'NO OTHER WAY'], B.at(0, 3.5, .04), side, { w: 3.6, h: 1.5, bg: '#1f3f86' }); B.put(block(5.2, .3, .16), 0, 1.1, .06, WOOD, 'wood').put(block(5.2, .22, .2), 0, 6.8, .06, BRASS, 'brass'); // the first thing seen from the door
  b.add(S.box(5, .9, 1.6, .05), { pos: [ARCH.x, RISE4 - .5, ARCH.z + .75], color: STONE, mat: 'stone' });
}
// What stands in the middle: a tall clock that is never right, benches, and a statue of the last person to reach the top.
function hallFloor(D, b, paint) {
  const { L } = D, { S } = L, lay = new Way(L, b, { p: V(10.4, 0, -4), f: [-1, 0, 0], color: paint, pull: false, solid: false }); lay.carpet(15.6, 0, 7.8, 3.1);
  for (const [r, h, c, m] of [[3.1, .4, STONE, 'stone'], [2.5, .8, paint.color, 'cloth']]) b.add(S.cyl(r, h, .1), { pos: [1.2, h / 2, 2.6], color: c, mat: m }); L.set('statue', b, { pos: [1.2, .8, 2.6], turn: -2.2, scale: 1.5, who: 'goose' }); sign(b, ['HE NEARLY', 'MADE IT'], V(.05, 1.15, .05), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -2.7, 0)), { w: 1.8, h: .7, bg: '#1f3f86' });
  L.set('bench', b, { pos: [6, 0, 8.6], turn: PI }); L.set('bench', b, { pos: [9, 0, 4.5], turn: -PI / 2 }); L.set('clock', b, { pos: [-2.6, 0, 9.2], turn: PI, kind: 'tall' }); L.set('bookcase', b, { pos: [2.6, 0, 9.7], turn: PI }); L.set('globe', b, { pos: [8.8, 0, 8.6] });
  for (const [x, z, k] of [[7.4, -7.6, 'crate'], [8.7, -8.4, 'books'], [2, -8.8, 'pot'], [3.4, -9, 'pot'], [-3.4, 8.4, 'books']]) L.prop(k, b.toWorld(V(x, .5, z)).toArray());
}
// Tall windows onto a night that is not outside, and clocks that disagree.
function walls(b, corners) {
  const night = '#243a86', wall = (out, along) => new Board(b, V(...out).multiplyScalar(-10.5).add(V(0, 0, 0)), facing(UP, out)), sides = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]];
  sides.forEach((out, s) => { const B = wall(out); for (const x of [-5.6, 0, 5.6]) { const y = 15.6; B.put(block(2.8, 6, .16), x, y, .06, night, 'glaze', null, false).put(new THREE.CircleGeometry(1.4, 20, 0, PI), x, y + 3, .15, night, 'glaze', null, false).put(new THREE.TorusGeometry(1.5, .18, 6, 18, PI), x, y + 3, .14, STONE); for (const e of [-1, 1]) B.put(block(.36, 6, .4), x + e * 1.5, y, .14, STONE); B.put(block(3.6, .4, .7), x, y - 3.1, .3, STONE); for (let i = 0; i < 5; i++) B.put(new THREE.SphereGeometry(.05 + i % 3 * .03, 6, 5), x - 1 + (i * 1.37 + s) % 2, y - 2 + (i * 2.1 + x) % 4.6, .17, '#fff6d8', 'glow', null, false); B.put(block(.1, 6, .1), x, y, .2, BRASS, 'brass', null, false); }
    for (const y of [1.1, 10.8]) B.put(block(21, .3, .3), 0, y, .1, y < 5 ? WOOD : BRASS, y < 5 ? 'wood' : 'brass', null, false); });
  corners.forEach((c, i) => { const out = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]][i], B = new Board(b, c.clone().addScaledVector(V(...out), -2.86).add(V(0, 3.3, 0)), facing(UP, out)); if (i === 0) return; B.put(new THREE.CylinderGeometry(.95, .95, .16, 28).rotateX(PI / 2), 0, 0, .1, BRASS, 'brass').put(new THREE.CylinderGeometry(.8, .8, .18, 28).rotateX(PI / 2), 0, 0, .12, '#fff6de', 'toy').put(block(.09, .62, .04), 0, 0, .24, '#22162e', 'toy', [0, 0, i * 2.3]).put(block(.07, .8, .04), 0, 0, .26, '#c01f38', 'toy', [0, 0, i * 4.1 + 1]); });
}
function notices(b) {
  const landing = sign(b, ['KEEP', 'GOING'], V(-7.5, 5.7, 10.36), facing(UP, BACK), { w: 3.4, h: 1.5, bg: '#1f3f86' }); // straight ahead at the top of the first flight
  const arch = sign(b, ['UPSTAIRS'], V(ARCH.x, 6.1, ARCH.z + .12), facing(UP, FORWARD), { w: 3.6, h: .9, bg: '#1c9257' }); sign(b, ['UPSTAIRS'], V(ARCH.x, RISE4 + 6.1, ARCH.z - .12), facing(UP, BACK), { w: 3.6, h: .9, bg: '#1f3f86' }); return { landing, arch };
}

// ---- the stairwell without a bottom ------------------------------------------------------
const WIDE = 15, TALL = 36, HOLE = 9.6, LEDGES = [[8, 0], [18.5, 2], [28, 1]]; // height of each landing and which wall it is on
export function shaft(D, at, rot, lampAt) {
  const { L, G } = D, { S } = L, paint = DOWN['-x'], b = L.body({ name: 'stairwell', pos: at, rot }), n = { rung: 0, deep: 0 };
  b.add(S.room(WIDE, TALL, WIDE, 1, .3), { pos: [0, TALL / 2, 0], color: '#8fc0a2', mat: 'stone' }); b.gravity({ kind: 'dir', shape: S.box(WIDE + 1, TALL + 4, WIDE + 1, .01), pos: [0, TALL / 2, 0] });
  const edge = [0, 0, HOLE / 2], floor = { body: b, pos: edge, rot: facing(BACK, UP), w: HOLE, h: HOLE, frame: false }, roof = { body: b, pos: [0, TALL, HOLE / 2], rot: facing(BACK, [0, -1, 0]), frame: false }, boards = [];
  const count = side => { n.deep += side === 'a' ? 1 : -1; for (const s of boards) s.set(['FLOOR', n.deep ? `${-n.deep}`.replace('-', '−') : '0']); if (n.deep === -10) G.say('Floor minus ten. Soft furnishings, regrets, the good biscuits.'); if (Math.abs(n.deep) === 2 && !n.rung) G.say('No bottom, I am afraid. Budget cuts. Steer to a landing and ring its bell.'); };
  const loop = L.portal({ a: floor, b: { ...roof, on: false }, tint: '#90e0b0', upright: false, cam: false, vanish: true, onPass: count });
  // The hatch from the floor above shares the roof with the loop, so they take turns: hatch while the hero is above, loop once they and the camera are inside.
  L.every(() => { const y = Math.max(b.toLocal(G.p.pos).y, b.toLocal(G.cam.pos).y), away = b.toLocal(G.p.pos).length() > TALL + 9; if (away) loop.b.on = false; else if (y < TALL - 3) loop.b.on = true; D.hatch.setOn(!loop.b.on); });
  LEDGES.forEach(([y, side], i) => ledge(D, b, y, side, i, paint, boards)); rims(b); lining(b);
  const ring = lamp => { n.rung++; G.emit('gate'); if (n.rung < 3) { G.say(n.rung === 1 ? 'One. To go up again, fall down again.' : 'Two. The floor is becoming nervous.'); return; } loop.setOn(false); D.drop.setOn(true); G.cam.shake(.3); for (const s of boards) s.set(['GROUND', 'FLOOR']); G.say('The floor has been located. Fall at your convenience.'); };
  LEDGES.forEach(([y, side]) => { const p = onLedge(y, side, -1.9, 5.6); L.switch(b.toWorld(p).toArray(), t => { if (t === 1) ring(); }); }); L.hook(b.toWorld(V(0, 23, 0)).toArray());
  L.cam(S.box(TALL + 6, WIDE + 4, WIDE + 4), at.clone().addScaledVector(b.dirToWorld(V(0, 1, 0)), TALL / 2).toArray(), { pitch: .98, dist: 8.5, fov: 64 });
  L.near(b.toWorld(V(0, TALL - 6, 0)), 9, () => { G.say('The stairwell. The stairs have been taken away for cleaning.'); D.board.next(9); });
  L.actor(() => { for (const [y, side] of LEDGES) for (let i = 0; i < 5; i++) { const p = onLedge(y, side, -1.8, 5.2).lerp(V(0, y + 9, 0), i / 6); G.coins.put(b.toWorld(p.add(V(0, .6, 0))), b.dirToWorld(V(0, 1, 0))); } });
  for (const [y, side] of LEDGES) lampAt(b.toWorld(onLedge(y, side, 0, 4.6).add(V(0, 3, 0))), '#ffe0a0', 11, 1);
  return { body: b, n, ledges: LEDGES.map(([y, side]) => b.toWorld(onLedge(y, side, -1.9, 5.6))), middle: y => b.toWorld(V(0, y, 0)), exit: { ...floor, frame: false }, entry: { body: b, pos: [0, TALL, 1.9], rot: facing(BACK, [0, -1, 0]), frame: false } };
}
const SIDES = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
// A point on a landing: r to the right along the wall, d out from the middle of the shaft.
function onLedge(y, side, r, d) { const out = V(...SIDES[side]), x = V(0, 1, 0).cross(out); return out.multiplyScalar(d).addScaledVector(x, r).add(V(0, y, 0)); }
function ledge(D, b, y, side, i, paint, boards) {
  const { L } = D, { S } = L, out = V(...SIDES[side]), q = facing(UP, out.clone().negate()), B = new Board(b, out.clone().multiplyScalar(WIDE / 2).add(V(0, y, 0)), q);
  b.add(S.box(8, .9, 3.8, .08), { pos: B.at(0, -.45, 1.9), rot: q, color: STONE, mat: 'stone' }); B.put(block(6.6, .06, 2.8), 0, .02, 1.7, paint.color, 'cloth', null, false); for (const e of [-1, 1]) { B.put(block(6.6, .08, .12), 0, .03, 1.7 + e * 1.3, BRASS, 'brass', null, false); B.put(block(.7, 1.5, 1.2), e * 2.8, -1.4, .6, STONE); B.put(rod(.09, 2.6, 8), e * 3.5, 1.3, .7, BRASS, 'brass').put(new THREE.SphereGeometry(.34, 14, 10), e * 3.5, 2.8, .7, '#fff0c8', 'glow', null, false); }
  B.put(block(2.6, 4, .2), -1.9, 2, .08, WOOD, 'wood').put(block(1.9, 3.2, .1), -1.9, 1.9, .2, '#7d4a35', 'wood').put(new THREE.SphereGeometry(.13, 10, 8), -1.1, 1.7, .32, BRASS, 'brass'); sign(b, [['STATIONERY'], ['STATIONARY'], ['NOT THIS ONE']][i], B.at(-1.9, 4.5, .1), q, { w: 2.8, h: .6 });
  boards.push(sign(b, ['FLOOR', '0'], B.at(1.9, 3.4, .08), q, { w: 2.2, h: 1.7, bg: '#14523a' })); sign(b, ['RING'], B.at(1.9, 1.9, .08), q, { w: 1.5, h: .6, bg: '#c01f38' });
}
// Brass lips round the hole in the floor and the hole in the roof.
function rims(b) { for (const y of [.06, TALL - .06]) for (const [x, z, w, d] of [[0, 1, HOLE + .6, .3], [0, -1, HOLE + .6, .3], [1, 0, .3, HOLE], [-1, 0, .3, HOLE]]) b.deco(block(w, .14, d), { pos: [x * (HOLE / 2 + .15), y, z * (HOLE / 2 + .15)], color: BRASS, mat: 'brass', shadow: false }); }
// Stringers and treads left sticking out of the walls where the stairs used to be.
function lining(b) {
  const FRAMES = ['#c01f38', '#1f78d6', '#dcb600', '#7a3fc8', '#ce6c00'];
  SIDES.forEach((o, s) => { const out = V(...o), B = new Board(b, out.clone().multiplyScalar(WIDE / 2), facing(UP, out.clone().negate())); // striped paper, and portraits of clerks who took the stairs home with them
    for (let i = 0; i < 6; i++) B.put(block(.9, TALL, .05), -4.5 + i * 1.8, TALL / 2, .02, '#a9d3b4', 'toy', null, false);
    for (let i = 0; i < 6; i++) { const y = 3 + i * 6 + s * 1.4, x = (i + s) % 2 ? 3.4 : -3.6; if (y > TALL - 2 || LEDGES.some(([h, k]) => k === s && y > h - 2.4 && y < h + 5.4)) continue; B.put(block(1.9, 2.4, .2), x, y, .1, BRASS, 'brass', null, false).put(block(1.5, 2, .12), x, y, .18, FRAMES[(i + s) % 5], 'toy', null, false).put(new THREE.SphereGeometry(.42, 12, 9).scale(1, 1.1, .3), x, y + .1, .24, '#f0c9a0', 'toy', null, false).put(new THREE.SphereGeometry(.7, 12, 9).scale(1, .7, .2), x, y - .72, .22, '#3a3352', 'cloth', null, false).put(new THREE.CylinderGeometry(.62, .62, .07, 14).scale(1, 1, .3), x, y + .48, .28, '#22162e', 'cloth', null, false).put(new THREE.SphereGeometry(.4, 12, 8).scale(1, .85, .3), x, y + .5, .28, '#22162e', 'cloth', null, false); for (const e of [-1, 1]) B.put(new THREE.SphereGeometry(.05, 6, 5), x + e * .15, y + .14, .37, '#22162e', 'toy', null, false); } });
  SIDES.forEach((o, s) => { const out = V(...o), q = facing(UP, out.clone().negate()), B = new Board(b, out.multiplyScalar(WIDE / 2), q); for (let i = 0; i < 18; i++) { const y = 1.4 + s * 9 + i * .5; if (y < TALL - .5) B.put(block(.62, .16, .5), 6.4 - i * .72, y, .2, i % 2 ? STONE : '#cfe0d2', 'stone', null, false); } for (const y of [4.5, 13.5, 22.5, 31.5]) B.put(block(WIDE, .24, .24), 0, y, .1, BRASS, 'brass', null, false); for (const x of [-5.4, 5.4]) B.put(block(.5, TALL, .3), x, TALL / 2, .1, '#4f8a6c', 'wood', null, false); });
}
