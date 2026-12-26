// The Sorting Office, for the Department of Stairs. One square room with four floors and four bells.
// Each bell tips the whole room a quarter turn, so the wall ahead becomes the floor. The rubber stamps are on shelves that
// stick out of the floors like fences: stand on the near side of one, ring, and you fall on to it. Three stamps and you may go.
import * as THREE from '../../../vendor/three.module.min.js';
import { Way, DOWN, STONE, BRASS, WOOD, block, rod } from './stairs.js';
import { Board, facing, sign } from './office.js';
import { Switch } from '../../game/things.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, HALF = 8, FACES = ['-y', '+x', '+y', '-x'];
const LEDGE = { out: 2.6, tall: 4.4, mid: 5.6, deep: 4.6 }; // where a shelf stands: metres toward the next floor, how high, and how far back it lies
const BELL = [7.2, .6, -4.5, 2.5]; // how far back each bell is: the first is right beside its ring, the next two must be rung with a zap from inside it

// Returns { body, door (one side for L.portal), at(floor, across, up, back) -> world point, state }.
export function sortingOffice(D, at, lampAt, onDone) {
  const { L, G } = D, { S } = L, b = L.body({ name: 'sorting office', pos: at }), state = { floor: 0, stamps: 0, got: [], done: false, missed: 0 };
  b.add(S.room(HALF * 2, HALF * 2, HALF * 2, 1, .3), { color: '#6fa39c', mat: 'stone' });
  // floor i: up is ups[i], and `on` points toward the wall that will be the floor next.
  const floors = FACES.map((key, i) => { const up = V(0, 1, 0).applyAxisAngle(V(0, 0, 1), i * PI / 2).round(), on = up.clone().applyAxisAngle(V(0, 0, 1), -PI / 2).round(); return { key, up, on, paint: DOWN[key], point: (across, high, back) => up.clone().multiplyScalar(high - HALF).addScaledVector(on, across).add(V(0, 0, back)) }; });
  b.gravity({ kind: 'fn', shape: S.box(HALF * 2, HALF * 2, HALF * 2, .01), fn: (p, out) => out.copy(floors[state.floor].up).negate() });
  const boardSign = sign(b, ['FORM 27B', 'STAMPS: 0 OF 3'], V(0, 0, HALF - .06), facing([0, 1, 0], [0, 0, -1]), { w: 5, h: 2, bg: '#241634' });
  floors.forEach((f, i) => { dressFloor(L, b, f, floors[(i + 1) % 4], i); if (i < 3) shelf(D, b, f, floors[i + 1], i, state, boardSign, onDone); });
  const tip = i => { if (state.floor !== i) return; state.floor = (i + 1) % 4; G.emit('flip'); G.cam.shake(.25); if (G.p.grounded) G.p.leave(); if (!state.told) { state.told = true; G.say('It is the room that turns. You only fall. There is a form for the difference.'); }
    if (i < 3 && !state.got[i]) G.after(2.2, () => { if (!state.got[i] && state.floor === i + 1 && state.missed++ < 3) G.say('You missed a shelf. Go round again, and zap the bell from inside the ring.'); }); };
  floors.forEach((f, i) => L.actor(() => G.add(new Switch(G, { pos: b.toWorld(f.point(-1.4, 0, BELL[i])), up: f.up, onHit: () => tip(i) }))));
  L.cam(S.box(HALF * 2, HALF * 2, HALF * 2), at.toArray(), { dist: 8, pitch: .4 });
  L.near(at.clone().add(V(0, -HALF, -4)), 4, () => { G.say('Sorting. Stand in the ring, sound the bell, and collect your stamps on the way down.'); D.board.next(11); });
  lampAt(at.clone().add(V(0, 0, 1)), '#ffe6b8', 16, 1.1); globe(b);
  return { body: b, state, floors, at: (i, across, high, back) => b.toWorld(floors[i].point(across, high, back)), enter: () => { state.floor = 0; }, door: { body: b, pos: [0, -HALF, -HALF], rot: facing([0, 1, 0], [0, 0, 1]), frame: { color: DOWN['+z'].color, trim: BRASS } } };
}

// Carpet, the ring to stand in, pigeonholes and parcels. Each floor is furnished for people whose floor it is.
function dressFloor(L, b, f, next, i) {
  const w = new Way(L, b, { p: f.point(0, 0, -HALF), f: [0, 0, 1], u: f.up, solid: false, pull: false }), side = w.r.dot(f.on) > 0 ? 1 : -1; w.carpet(15.6, 0, 7.8, 5);
  const spot = f.point(-1.4, .03, 5), flat = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), f.up); if (i < 3) for (const r of [1.5, 1.15]) b.deco(new THREE.TorusGeometry(r, .09, 8, 40), { pos: spot, rot: flat, color: next.paint.color, mat: r > 1.2 ? 'glaze' : 'glow', shadow: false });
  sign(b, i < 3 ? ['RING', 'FOR DOWN'] : ['RING', 'TO FINISH'], f.point(-3.2, 1.5, Math.min(BELL[i], 6)), facing(f.up, f.on), { w: 1.9, h: .9, bg: next.paint.color, fg: i === 0 ? '#2a1b3d' : '#fff0cf' }); b.deco(rod(.06, 1.1), { pos: f.point(-3.25, .55, Math.min(BELL[i], 6)), rot: w.q, color: BRASS, mat: 'brass' });
  // racks of post along both end walls
  const back = new Board(b, f.point(-5.2 * side * w.r.dot(f.on), 0, HALF), facing(f.up, [0, 0, -1])), P = ['#f4ead6', '#f7d38a', '#bfe0ff', '#ffc4cf']; back.put(block(4, 4.2, .5), 0, 2.2, .2, WOOD, 'wood');
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) { back.put(block(.84, .84, .1), -1.4 + x * .94, .75 + y * .96, .44, '#5a3426', 'wood', null, false); if (L.rnd() < .7) back.put(block(.6, .2 + L.rnd() * .4, .3), -1.4 + x * .94, .55 + y * .96, .55, L.pick(P), 'toy', null, false); }
  for (let n = 0; n < 3; n++) { const k = .5 + L.rnd() * .5; w.deco(block(k * 1.6, k, k * 1.3), side * -(5.6 + n % 2 * .9), k / 2, 3 + n * 1.7, { color: L.pick(['#c98a4e', '#b5703a', '#d8a868']), mat: 'wood' }).deco(block(k * 1.64, k * 1.04, .14), side * -(5.6 + n % 2 * .9), k / 2, 3 + n * 1.7, { color: '#c01f38', mat: 'cloth' }); }
  if (i % 2 === 0) w.set('desk', side * -5.6, 10.5, { face: side * PI / 2, solid: false }); else w.set('chair', side * -5.6, 10.5, { face: side * PI / 2, solid: false }); // not solid: on three floors out of four they would only be in the camera's way
}
// A fence that is really a shelf, with a rubber stamp the size of a person on what will be its top.
function shelf(D, b, f, next, i, state, board, onDone) {
  const { L, G } = D, { S } = L, { out, tall, mid, deep } = LEDGE, q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), next.up);
  const slab = f.point(out + .35, tall / 2, mid); b.add(S.box(...[tall, .7, deep], .1), { pos: slab, rot: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(next.up, V(0, 0, 1)), next.up, V(0, 0, 1))), color: STONE, mat: 'stone', cam: false });
  b.deco(block(tall - .7, .05, deep - .7), { pos: f.point(out - .02, tall / 2, mid), rot: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(next.up, V(0, 0, 1)), next.up, V(0, 0, 1))), color: next.paint.color, mat: 'cloth', shadow: false });
  const at = f.point(out - .05, tall * .58, mid), stamp = L.body({ name: 'stamp', pos: at.clone().applyMatrix4(b.group.matrixWorld), rot: q, update(s, t) { s.group.position.copy(s.home).addScaledVector(next.up, .28 + Math.sin(t * 2.4 + i) * .12); s.group.quaternion.setFromAxisAngle(next.up, t * .9).multiply(q); } });
  stamp.deco(S.roundedBox(1.5, .34, 1.1, .1, 2), { pos: [0, .2, 0], color: next.paint.color, mat: 'toy' }); stamp.deco(S.roundedBox(1.6, .3, 1.2, .1, 2), { pos: [0, .5, 0], color: BRASS, mat: 'brass' }); stamp.deco(new THREE.CylinderGeometry(.17, .26, .8, 14), { pos: [0, 1, 0], color: WOOD, mat: 'wood' }); stamp.deco(new THREE.SphereGeometry(.36, 18, 14), { pos: [0, 1.5, 0], color: WOOD, mat: 'wood' }); stamp.deco(new THREE.TorusGeometry(1.25, .05, 8, 40), { pos: [0, .7, 0], rot: [PI / 2, 0, 0], color: '#ffe9b0', mat: 'glow', shadow: false });
  L.near(at.clone().applyMatrix4(b.group.matrixWorld).addScaledVector(next.up, .6), 2.3, () => {
    stamp.setEnabled(false); state.stamps++; state.got[i] = true; G.emit('plate'); G.emit('ding', G.p.pos); G.cam.shake(.3); G.fx.burst(G.p.heart(), { color: [next.paint.color, '#fff0a8'], n: 34, speed: 7 }); board.set(state.stamps < 3 ? ['FORM 27B', `STAMPS: ${state.stamps} OF 3`] : ['FORM 27B', 'APPROVED']);
    if (state.stamps === 3) { state.done = true; G.say('Approved, in triplicate. Ring once more and leave by the floor you came in on.'); onDone?.(); }
  });
}
// A lamp in the very middle, where nobody can agree which way it hangs.
function globe(b) { b.deco(new THREE.SphereGeometry(.7, 20, 16), { color: '#fff0c8', mat: 'glow', shadow: false }); for (const r of [[0, 0, 0], [PI / 2, 0, 0], [0, PI / 2, 0]]) b.deco(new THREE.TorusGeometry(1.15, .06, 8, 36), { rot: r, color: BRASS, mat: 'brass' }); }
