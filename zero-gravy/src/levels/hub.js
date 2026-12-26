// The Floating Refectory: the great hall of the school, its far end torn off and drifting beside a whirlpool of gravy.
// The hall is a tube you can walk all the way round. Seven serving hatches stand in one ring; the eighth waits outside.
// More of the hall floats home at 3, 6, 12, 18 and 24 ladles.
import * as THREE from '../../vendor/three.module.min.js';
import { Hall, lancet, rose } from './kit/hall.js';
import { hatch, won, COLORS } from './kit/hatch.js';
import { LEVELS } from './index.js';
import { input } from '../engine/input.js';
import { ladleModel, sign } from '../game/parts.js';
import { whirlpool } from './kit/whirlpool.js';
import { upTo } from './kit/shapes.js';
import { teach, LESSONS } from './kit/welcome.js';
import { coach } from './kit/coach.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI, min } = Math, TOP = 24;

const BACK = -24, BREAK = 11, FRONT = 27, RING = 5.5; // along the hall: back wall, where it is broken off, its old end, the ring of hatches
const TILE = { cream: '#f2dfc0', plum: '#6b3f68', stone: '#d8b79a', stone2: '#c9a184', night: '#2f3d7a', night2: '#36468c', roof: '#8a4a5a', roof2: '#7a3f52', gold: '#ffd35c' };
const hall = new Hall(30, 22, 6.5, 1.3), ragged = i => sin(i * 2.7) * .55 + sin(i * 5.1 + 1) * .5;

export default {
  song: 'hub',
  look: { sky: ['#140f3a', '#33286a', '#8a4a6a'], nebula: ['#7a4fb0', '#d98a4a', .8], stars: .8, hemi: ['#cfc4ff', '#8a5a5a', 1.25], sun: ['#ffe9c4', 2.1], rim: '#ffb870' },
  build(L) {
    const G = L.G, total = min(TOP, won(G.save)), before = G.flag('seen') ?? 0, b = L.body({ name: 'hall' }); hall.pull(b, BACK, FRONT + 5);
    shellOfHall(L, b, total); pieces(L, total); windows(L, b, total); const doors = hatches(L, total);
    tables(L, b); lights(L, b, total); hatStall(L, b); trophies(L, b); toys(L, b); if (total >= TOP || G.save.flags?.['gravy.finished']) party(L); /* also once the last level has been won */
    whirlpool(L, { at: [0, 4, 175], r: 105, count: 12 - Math.round(total / 2), calm: total / TOP });
    // Come back beside the hatch you left by; otherwise start at the head of the tables.
    const back = doors.find(d => d.id === G.from); if (back) { const p = back.spot.clone().addScaledVector(back.fwd, 5).addScaledVector(back.up, .5); L.start(p.toArray(), back.fwd.clone().negate().toArray()); } else L.start([0, -10.5, -15], [0, 0, 1]);
    safety(L); guide(L, doors, total, before);
  },
  begin(G) { G.cam.pitch = .26; },
};

// ---- the building ------------------------------------------------------------
function tiles(i, r, out, part) {
  if (out) return (i + r) % 2 ? TILE.roof : TILE.roof2; if (part === 0) return (i + r) % 2 ? TILE.cream : TILE.plum;
  if (part === 4) return (i * 7 + r * 3) % 11 === 0 ? TILE.gold : (i + r) % 2 ? TILE.night : TILE.night2; return (i + (r >> 1)) % 2 ? TILE.stone : TILE.stone2;
}
function shellOfHall(L, b) {
  const { S } = L; b.add(hall.stretch(BACK, BREAK, { jag1: ragged, color: tiles }), { mat: 'glaze', shadow: false });
  for (const z of [-21.6, -10, 2.4, 9.8]) b.add(hall.rib(z, .7, .28, '#a8743f'), { mat: 'wood', shadow: false });
  // End wall, with a round window that looks the same whichever way up you are.
  b.add(S.box(32.6, 24.6, 1.2, 1), { pos: [0, 0, BACK - .5], color: TILE.stone, mat: 'stone', shadow: false }); b.deco(S.torus(7.4, .4), { pos: [0, 0, BACK + .2], rot: [PI / 2, 0, 0], color: '#c9924a', mat: 'brass' });
}
// Eight pieces of the old end of the hall. Each comes home at its own count.
const HOMES = [3, 6, 6, 18, 12, 18, 6, 6];
function pieces(L, total) {
  const G = L.G, seen = G.flag('seen') ?? 0, fresh = HOMES.some(n => n > seen && n <= total); if (total !== seen) G.flag('seen', total); let k = fresh ? 0 : 1;
  HOMES.forEach((need, part) => {
    const a = part * PI / 4 - PI / 2, home = total >= need, isNew = home && need > seen, drift = V(cos(a) * (9 + part % 3 * 3), sin(a) * (8 + part % 2 * 4), 13 + part * 5 % 11), axis = V(sin(part * 2), cos(part), .6).normalize(), lean = .35 + part % 3 * .2, q = new THREE.Quaternion(), mid = V(cos(a) * 15, sin(a) * 11, (BREAK + FRONT) / 2);
    const pose = (m, away, t) => { q.setFromAxisAngle(axis, away * (lean + sin(t * .16 + part) * .12)); m.group.quaternion.copy(q); m.group.position.copy(mid).applyQuaternion(q).negate().add(mid).addScaledVector(drift, away); m.group.position.y += sin(t * .5 + part) * .5 * away; };
    const o = { name: 'hall piece ' + part, ...(home && !isNew ? {} : { update: (m, t) => pose(m, home ? (1 - k) ** 2 * (1 + 2 * k) : 1, t) }) };
    const b = L.body(o); b.unsafe = !home; b.add(hall.stretch(BREAK, FRONT, { parts: [part], jag0: ragged, jag1: i => ragged(i + 20), color: tiles }), { mat: 'glaze', shadow: false });
  });
  if (!fresh) return; // The first visit after a milestone: watch the pieces fly home.
  let wait = .8; L.every(dt => { if ((wait -= dt) < 0) k = min(1, k + dt / 3.4); });
  L.actor(() => { G.cam.cut({ pos: V(-3, 3, -14), look: V(0, 0, 24), time: 5, blend: .9 }); G.after(1, () => G.emit('fold')); G.after(4.2, () => { G.emit('slam'); G.cam.shake(.4); for (let i = 0; i < 8; i++) G.fx.burst(V(cos(i * .785) * 14, sin(i * .785) * 10, BREAK), { n: 16, speed: 5 }); G.say('Another piece of the school. It did not wipe its feet.'); }); });
}
function windows(L, b, total) {
  const G = L.G, put = (m, p, q) => { m.position.copy(p); m.quaternion.copy(q); b.group.add(m); };
  put(rose(7.2, total / TOP), V(0, 0, BACK + .16), new THREE.Quaternion()); G.view.lamps?.add({ pos: V(0, 0, BACK + 4), color: '#ffc07a', radius: 18, power: 1, halo: 0 });
  const art = ['ladle', 'goose', 'pot', 'bun']; let n = 0;
  for (const face of [1, 3]) for (const z of [-17, -1.6]) { const m = lancet(4.6, 9, n + 1, art[n % 4]), p = hall.at(face, 0, z, .04), y = V(0, 1, 0), up = hall.up(face); m.position.copy(p); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(up), y, up)); b.group.add(m); G.view.lamps?.add({ pos: hall.at(face, 0, z, 3), color: ['#ffb060', '#8fb0ff', '#ff90b0'][n % 3], radius: 8, power: .55, halo: 0 }); n++; }
}

// ---- hatches ------------------------------------------------------------
function hatches(L, total) {
  const face = [['breakfast', 0, 0], ['quad', 1, -2.6], ['stairs', 1, 2.6], ['spin', 2, -4.2], ['soup', 2, 4.2], ['pantry', 3, -2.6], ['drawer', 3, 2.6]], fwd = V(0, 0, -1);
  const list = face.map(([id, f, u]) => hatch(L, id, hall.at(f, u, RING), hall.up(f), fwd, total));
  // The last hatch is on a jetty of its own, out toward the whirlpool.
  const { S } = L, jetty = L.body({ name: 'jetty', pos: [0, -11, 24] }); jetty.add(S.cyl(5.5, 1.2, .4), { pos: [0, -.6, 4], color: '#fff2da', mat: 'glaze' }); jetty.add(S.box(3.6, .5, 17, .1), { pos: [0, -.27, -5], color: '#a8743f', mat: 'wood' }); jetty.gravity({ kind: 'dir', shape: S.box(13, 16, 22), pos: [0, 5, 0], priority: 1 });
  list.push(hatch(L, 'gravy', V(0, -11, 29), V(0, 1, 0), fwd, total)); return list;
}

// ---- furniture ------------------------------------------------------------
function tables(L, b) {
  const lay = ['teapot', 'jamjar', 'eggcup', 'teacup', 'cheese', 'saltshaker', 'jellymould', 'toast']; let n = 0;
  for (const x of [-6.8, 6.8]) for (const z of [-14.4]) {
    const t = L.set('longtable', b, { pos: [x, -11, z], turn: PI / 2, benches: true, cloth: true, length: 8 });
    for (const k of [-3.4, -2.3, -1.2, 0, 1.1, 2.3, 3.4]) { L.set(n % 2 ? 'plate' : lay[(n * 3) % lay.length], b, { ...t.on(k, 1.02, (n % 3 - 1) * .3), scale: n % 2 ? .26 : .42, turn: n, solid: false }); n++; }
  }
  b.deco(L.S.box(5.4, .05, 14, .02), { pos: [0, -10.99, -15], color: '#8a2f4a', mat: 'cloth' }); for (const x of [-2.5, 2.5]) b.deco(L.S.box(.14, .06, 14, .02), { pos: [x, -10.98, -15], color: TILE.gold, mat: 'cloth' });
  // Each wall is still the room it used to be: a library on the left, a kitchen dresser on the right, lessons on the ceiling.
  const on = (name, face, u, z, o = {}) => L.set(name, b, { pos: hall.at(face, u, z), up: hall.up(face), ...o });
  for (const [i, u] of [-2.6, 0, 2.6].entries()) on('bookcase', 3, u, BACK + 1.4, { turn: 0, seed: i }); on('globe', 3, -3.4, -11.8, {}); on('desk', 3, 1.5, -12.4, { turn: 1.2 }); on('lamp', 3, 3.6, -13, {});
  on('cabinet', 1, 3.2, BACK + 1.4, {}); on('cabinet', 1, 1.8, BACK + 1.4, { drawers: 4 }); on('stockpot', 1, -2, BACK + 2.2, { fill: .8 }); on('kettle', 1, -3.2, -12, { turn: 1 }); on('saucepan', 1, 2.4, -12.2, { fill: .7, turn: -1 }); on('ladlebig', 1, 0, -11.5, {});
  on('chalkboard', 2, 0, BACK + 2, { text: ['LUNCH', 'is up'], scale: 1.3 }); for (const u of [-6, 6]) { on('desk', 2, u, BACK + 5, {}); on('chair', 2, u, BACK + 3.8, {}); }
  for (const x of [-10.4, 10.4]) L.set('column', b, { pos: [x * .93, -11, 9.7], h: 3.4 }); L.set('statue', b, { pos: [10.2, -10.6, -18.5], turn: -2.2, who: 'goose', scale: .9 }); 
}
// Lamps come on, floor first, as ladles are won.
function lights(L, b, total) {
  const list = []; for (const f of [0, 2, 1, 3]) for (const z of [3.6, -9.6, -20]) for (const u of f % 2 ? [0] : [-9.6, 9.6]) list.push([f, u, z]);
  const lit = 4 + Math.round(total / TOP * (list.length - 4)); list.forEach(([f, u, z], i) => { if (f % 2 || (f === 0 && z === -20)) return; L.set('lamp', b, { pos: hall.at(f, u, z), up: hall.up(f), kind: i % 2 ? 'lantern' : 'teacup', glow: i < lit }); });
}
function hatStall(L, b) {
  const { S, G } = L, at = V(-8.2, -11, BACK + 2.6); b.add(S.box(4.4, 1.05, 1.1, .15), { pos: [at.x, at.y + .52, at.z], color: '#7a3f6a', mat: 'wood' }); b.add(S.box(4.7, .14, 1.4, .06), { pos: [at.x, at.y + 1.1, at.z], color: TILE.gold, mat: 'brass' }); for (const s of [-1, 1]) b.add(S.cyl(.11, 3.6), { pos: [at.x + s * 2.15, at.y + 1.8, at.z + .5], color: '#fff2da', mat: 'glaze' });
  for (let i = 0; i < 7; i++) b.deco(S.box(.7, .14, 2.4, .06), { pos: [at.x - 2.1 + i * .7, at.y + 3.65, at.z + .1], rot: [.2, 0, 0], color: i % 2 ? '#fff2da' : '#c8536b', mat: 'cloth' }); for (let i = 0; i < 7; i++) b.deco(S.cyl(.35, .12, .05), { pos: [at.x - 2.1 + i * .7, at.y + 3.32, at.z + 1.27], rot: [PI / 2, 0, 0], color: i % 2 ? '#fff2da' : '#c8536b', mat: 'cloth' });
  // Hats on pegs, for show: a topper, a cone, a boater.
  for (const [i, c] of ['#3b2a4f', '#2f9f8f', '#e8923c', '#c8536b'].entries()) { const x = at.x - 1.5 + i, y = at.y + 1.2; b.deco(S.cyl(.34, .07, .03), { pos: [x, y, at.z], color: c, mat: 'cloth' }); b.deco(i % 2 ? S.cone(.26, .03, .6, .03) : S.cyl(.22, .34, .05), { pos: [x, y + (i % 2 ? .3 : .19), at.z], color: c, mat: 'cloth' }); b.deco(S.torus(.24, .035), { pos: [x, y + .07, at.z], color: TILE.gold }); }
  // The goose runs the stall but is always out with you, so the sign does the talking.
  const card = sign('Hats. Honk for service.'); card.position.set(at.x, at.y + 4.35, at.z + .6); card.scale.setScalar(1.45); b.group.add(card); G.view.lamps?.add({ pos: V(at.x, at.y + 3, at.z + 1.4), color: '#ffc070', radius: 7, power: .6, halo: .4 });
  const spot = V(at.x, at.y, at.z + 2); L.every(() => { if (G.p.mode === 'walk' && G.p.pos.distanceTo(spot) < 2.2) { G.prompt('{use} Try on hats'); if (input.hit.use) G.ui.wardrobe?.(); } });
}
// Every ladle won stands on the shelf under the window, grouped by hatch.
function trophies(L, b) {
  const { S, G } = L, ids = LEVELS.filter(l => !l.hub && !l.hidden).map(l => l.id), z = BACK + 1.2; b.add(S.box(13.6, .5, 1.3, .1), { pos: [2.6, -10.75, z], color: '#5a3324', mat: 'wood' }); b.add(S.box(13, .5, .8, .1), { pos: [2.6, -10.3, z - .2], color: '#7a4a30', mat: 'wood' });
  L.actor(() => ids.forEach((id, i) => { const x = -3 + i * 1.6; for (let k = 0; k < 3; k++) { const has = G.save.levels[id]?.[k], m = ladleModel(false); m.scale.setScalar(has ? .5 : .42); m.position.set(x + (k - 1) * .46, -10.02, z - .15); m.rotation.y = k * .3 - .3; if (!has) m.traverse(o => { if (o.isMesh) o.material = DUSTY; }); b.group.add(m); } b.deco(S.box(1.4, .22, .06, .02), { pos: [x, -10.72, z + .67], color: COLORS[id], mat: 'glaze' }); }));
}
const DUSTY = new THREE.MeshStandardMaterial({ color: '#3a2a40', roughness: 1 });

// ---- toys ------------------------------------------------------------
function toys(L, b) {
  const { S, G } = L;
  // A stream of gravy that runs right round the hall: stand on it and be carried over the ceiling.
  const stream = b.add(hall.rib(-6.5, 3, .14, '#8a4212'), { mat: 'gravy', shadow: false, surface: { ice: true, tag: 'unsafe' } }), way = V(0, 0, 0); let ride = 0;
  for (const dz of [-1.75, 1.75]) b.add(hall.rib(-6.5 + dz, .4, .3, '#fff2da'), { mat: 'glaze', shadow: false });
  L.every(dt => { const p = G.p, on = p.grounded && p.ground === stream; ride += ((on ? 1 : 0) - ride) * (1 - Math.exp(-3 * dt)); if (!on) return; hall.along(p.up, way); p.pos.addScaledVector(way, 11 * ride * dt); if (Math.hypot(input.mx, input.my) < .1 && !input.bot?.dir) { p.vel.multiplyScalar(Math.exp(-7 * dt)); p.pos.z += (-6.5 - p.pos.z) * (1 - Math.exp(-2 * dt)); } if (Math.random() < 14 * dt) G.fx.trail(p.pos, '#ffb050', .5); });
  L.near([0, -11, -6.5], 2.2, () => G.say('The gravy goes all the way round. So, now, do you.'));
  // A piano on the ceiling, played with the feet.
  const scale = [0, 2, 4, 5, 7, 9, 11], N = 14, z = -13.4, wide = 1.18; b.add(S.box(N * wide + .8, .3, 4.4, .1), { pos: [0, 11 - .02, z], color: '#5a3324', mat: 'wood' });
  const key = (note, at, shape, lift, color) => {
    let down = 0, was = false; const k = L.body({ name: 'key', pos: at, rot: hall.turn(2), update: (m, t, dt) => {
      const on = G.p?.grounded && G.p.ground?.body === m; if (on && !was) { G.emit('note', m.group.position, note); G.fx.burst(G.p.pos, { color: ['#ff7a7a', '#ffc04a', '#7fe08a', '#7fc8ff', '#c79aff'][note % 5], n: 10, speed: 4 }); }
      was = on; down += ((on ? 1 : 0) - down) * (1 - Math.exp(-18 * dt)); m.group.position.copy(at).addScaledVector(hall.up(2), -down * .14);
    } }); k.add(shape, { pos: [0, lift, 0], color, mat: 'glaze' });
  };
  for (let i = 0; i < N; i++) {
    const u = (i - (N - 1) / 2) * wide, note = 60 + scale[i % 7] + 12 * (i / 7 | 0); key(note, hall.at(2, u, z), S.box(wide - .08, .4, 3.8, .07), .16, '#fff6e6');
    if (![2, 6].includes(i % 7) && i < N - 1) key(note + 1, hall.at(2, u + wide / 2, z + .85), S.box(.6, .36, 2.1, .08), .46, '#2a1a34');
  }
  // A chandelier big enough to ride. The jelly under it throws you up there, or all the way to the ceiling.
  const pivot = V(0, 11, -1.4), rope = 15, lamp = L.body({ name: 'chandelier', pos: pivot, update: (m, t) => { m.group.rotation.set(sin(t * .8) * .13, 0, 0); } }); lamp.unsafe = true;
  lamp.add(S.cyl(3.1, .4, .15), { pos: [0, -rope, 0], color: '#a8743f', mat: 'wood' }); lamp.add(S.torus(3.1, .22), { pos: [0, -rope, 0], color: TILE.gold, mat: 'brass' }); lamp.deco(S.cyl(.09, rope), { pos: [0, -rope / 2, 0], color: TILE.gold, mat: 'brass' }); lamp.add(S.sphere(.55), { pos: [0, -rope - .4, 0], color: TILE.gold, mat: 'brass' });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; L.set('candle', lamp, { pos: [cos(a) * 2.75, -rope + .2, sin(a) * 2.75], scale: .8, solid: false }); } lamp.gravity({ kind: 'dir', shape: S.cyl(3.6, 5), pos: [0, -rope + 2.4, 0], priority: 2 });
  G.view.lamps?.add({ pos: V(0, -rope + 1.6, 0), body: lamp, color: '#ffc070', radius: 11, power: .7, halo: .35 });
  // Around the chandelier the floor keeps its pull until just past half way up, so the leap is easy to steer.
  b.gravity({ kind: 'dir', shape: S.cyl(8.6, 13), pos: [0, -5, -1.4], priority: 1 });
  L.jelly(b, [-5.4, -11, -1.4], { r: 1.7, power: 25.5, color: '#7fd0c4' }); L.near([-5.4, -10, -1.4], 2.4, () => G.say('That jelly was set in the ceiling. It would like to go back.'));
  // Buttons up the wall, for anyone who has not yet tried walking there.
  L.buttons([...Array.from({ length: 5 }, (_, i) => V(0, -10.5, -12 + i * 3)), ...Array.from({ length: 7 }, (_, i) => hall.at(0, 3 + i * 1.4, 2.4, .5)), ...Array.from({ length: 5 }, (_, i) => hall.at(1, -4 + i * 2, 2.4, .5)), ...Array.from({ length: 9 }, (_, i) => hall.at(2, -8 + i * 2, 2.4, .5))]);
}
// All twenty-four ladles: the school is whole, and lunch is served.
function party(L) {
  const { S, G } = L, b = L.body({ name: 'party' }), hues = ['#c8536b', '#ffcf5a', '#2f9f8f', '#6a62c8', '#e8923c'];
  for (const z of [-15, -3, 8, 20]) for (let i = 0; i <= 22; i++) { const t = i / 22, x = -13 + 26 * t, y = 7.6 - sin(t * PI) * 2.6; b.deco(S.prism([[-.34, 0], [.34, 0], [0, -.75]], .05), { pos: [x, y, z], color: hues[i % 5], mat: 'cloth' }); }
  b.add(S.cyl(2.4, 1.1, .2), { pos: [0, -10.4, 14], color: '#fff2da', mat: 'glaze' }); b.add(S.cyl(1.7, 1, .2), { pos: [0, -9.4, 14], color: '#f7a8c0', mat: 'glaze' }); b.add(S.cyl(1, .9, .2), { pos: [0, -8.5, 14], color: '#fff2da', mat: 'glaze' }); L.set('ladlebig', b, { pos: [0, -8.05, 14], scale: .6 });
  let wait = 1; L.every(dt => { if ((wait -= dt) > 0) return; wait = .35 + Math.random() * .7; const p = V((Math.random() - .5) * 60, (Math.random() - .3) * 34, 50 + Math.random() * 40); G.fx.burst(p, { color: [L.pick(hues), '#fff0c0'], n: 60, speed: 16, size: 1.6, life: 1.6 }); for (let i = 0; i < 5; i++) G.fx.burst(V((Math.random() - .5) * 18, 6, -12 + Math.random() * 26), { color: hues, n: 5, speed: 2, life: 1.5 }); });
}

// ---- nobody falls out of lunch ------------------------------------------------------------
function safety(L) {
  const G = L.G; L.every(() => { const p = G.p; if (p.hp < p.maxHp) p.heal(1); if (p.lost > .45 && p.mode !== 'fly') { const from = p.pos.clone(), to = V(0, -10.6, -3); p.fly({ time: 1.7, up: V(0, 1, 0), at: (t, out) => out.copy(from).lerp(to, t * t * (3 - 2 * t)).add(V(0, sin(t * PI) * 3, 0)) }); G.say('Nobody falls out of lunch. It is a rule.'); } });
}
// Where to go next. A hatch that has just opened gets the camera, the light and a line; otherwise the goose passes a remark,
// and mentions the way only to somebody who has been standing about.
const WHERE = { breakfast: 'straight ahead, on the floor', quad: 'up the right-hand wall. Walk up it', stairs: 'up the right-hand wall. Walk up it', spin: 'on the ceiling. Any wall will take you', soup: 'on the ceiling. Any wall will take you', pantry: 'on the left-hand wall. Left is up, there', drawer: 'on the left-hand wall. Left is up, there', gravy: 'outside, on the jetty. Do wipe your feet' };
function guide(L, doors, total, before) {
  const G = L.G, fresh = doors.filter(d => d.meta.need > before && d.meta.need <= total), next = doors.find(d => d.open && !G.save.levels[d.id]?.[0]), first = !total;
  teach(L, [LESSONS.move(), LESSONS.look()]);
  coach(L, { now: () => next?.id, jobs: next ? { [next.id]: { at: null, say: [[first ? 16 : 24, `${next.meta.name} is ${WHERE[next.id]}.`]] } } : {} });
  if (!fresh.length) return remarks(L, total); const d = fresh.find(x => x === next) || fresh.at(-1), late = HOMES.some(n => n > before && n <= total) ? 5.6 : 1.1; // the hall's own reunion comes first
  L.actor(() => G.after(late, () => {
    if (G.level.id !== 'hub') return; const at = (f, u) => d.spot.clone().addScaledVector(d.fwd, f).addScaledVector(d.up, u); G.cam.cut({ pos: at(10.5, 5), look: at(0, 3.1), up: d.up.clone(), time: 4, blend: 1 }); G.say(`${fresh.length > 1 ? 'More hatches are open. ' : ''}${d.meta.name}${fresh.length > 1 ? '' : ' has opened. It'} is ${WHERE[d.id]}.`);
    G.after(1.1, () => { G.emit('gate', d.spot); for (let i = 0; i < 24; i++) G.fx.ring(d.spot, d.up, i / 24, 7, '#9ff5e6', .9); G.fx.burst(at(0, 2.5), { color: [COLORS[d.id], '#ffe9b0', '#9ff5e6'], n: 60, speed: 8 }); });
  }));
}
// One line on arrival, never the same twice running.
const QUIPS = [
  [0, 'This is the Refectory. What is left of it. The orange hatch is open, if you are hungry.'],
  [1, 'Back already. The floor is still on the floor, mostly.'], [1, 'Please walk on the walls. The floor has just been mopped.'], [1, 'A ladle. Splendid. Only the other twenty-three, then.'],
  [3, 'Some of the hall has come home. It looks tired.'], [3, 'The piano is on the ceiling. It was always flat. Now it is upside down.'], [6, 'Do not feed the whirlpool. It has had the east wing.'],
  [6, 'The library now meets on the left wall. Whisper sideways.'], [12, 'Half a school. We are open for half days.'], [12, 'I have counted the ladles twice. I had nothing else on.'],
  [18, 'Nearly a school again. I shall need a bigger hat.'], [18, 'The gravy is sulking. That means it is working.'], [24, 'Every ladle home. The school is whole. Seconds, anybody?'],
];
function remarks(L, total) {
  const G = L.G, n = G.flag('visits') ?? 0; G.flag('visits', n + 1); const best = QUIPS.filter(q => q[0] <= total && q[0] >= (total >= TOP ? TOP : total >= 3 ? 3 : total ? 1 : 0)), line = best[n % best.length][1]; L.actor(() => G.after(1.4, () => { if (G.level.id === 'hub' && !G.cam.shot) G.say(line); }));
}
