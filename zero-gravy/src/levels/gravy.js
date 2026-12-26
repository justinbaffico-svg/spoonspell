// The Gravy Boat. A run across the last pieces of the school, on to a ship whose every side is a deck, up masts,
// down into a hold that rolls, out along the whole menu so far, and into the arms of dinner.
import * as THREE from '../../vendor/three.module.min.js';
import { Actor } from '../game/actor.js';
import { Ladle, Whisk } from '../game/things.js';
import { gravyHole } from './kit/gravyhole.js';
import { gravyShip, MAST, DECK, LIP } from './kit/gravyship.js';
import { hold } from './kit/gravybelow.js';
import { menuStrip, COURSES } from './kit/gravymenu.js';
import { gravyArena } from './kit/gravyarena.js';
import { gravyEnding } from './kit/gravyending.js';
import { blob } from './kit/shapes.js';
import { chevrons, napkin } from './kit/drawer-parts.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI } = Math, HALF = PI / 2, a = V(), b = V();

export default {
  song: 'gravy',
  // A petrol-green night, so that the gravy is the only warm thing in the sky and always tells you which way is on.
  look: { sky: ['#04161f', '#0c3d4c', '#2b2a5c'], nebula: ['#1f8f8c', '#5a3a8a', .85], stars: .9, axis: [0, .8, -.6], band: '#7fd0c8', moon: { dir: [-.75, .42, .3], size: 8, kind: 'moon', color: '#e8f4ee' }, fog: ['#0e3340', 110, 640], hemi: ['#d3ecee', '#5a3a62', 1.45], sun: ['#ffe9c6', 2.8], rim: '#8fe6d8', roof: 60 },
  build(L) {
    const hole = L.hole = gravyHole(L, { at: [0, 26, 350], r: 215, tilt: [.42, .22], travel: .55, bits: ['desk', 'tower', 'bookcase', 'teapot', 'chair', 'arch', 'clock', 'globe', 'saucepan', 'column', 'chimney', 'locker'] });
    approach(L); const ship = gravyShip(L); L.shipOn = ship.on; aboard(L, ship); masts(L); const below = hold(L, HOLD); hatches(L, below); const menu = unfold(L); finale(L, hole); washing(L); lumpMoon(L); wayOn(L, ship); L.show = gravyEnding(L, [0, 900, 0]);
    // The hole creeps nearer the further you get, and a little all the time.
    L.every((dt, t) => { const z = L.G.p.pos.y < -400 ? 40 : L.G.p.pos.z; L.far = Math.max(L.far || 0, Math.min(1, (z + 200) / 400)); hole.near = Math.min(1, L.far * .85 + Math.min(.15, t * .0004)); }); L.menu = menu;
  },
  // The game calls this instead of going straight to the results.
  ending(G, done) { G.flag('finished', true); G.after(2.2, () => G.build.show.start(done)); },
};

// ---- the way on: chevrons on the deck, and a shaft of light over whatever wants doing next --------------------------------
function wayOn(L, ship) {
  const G = L.G, D = DECK + .1; chevrons(L, ship, [[[2.6, D, -21.5], [.8, .6]], [[5, D, -19.4], [.9, .4]], [[7.4, D, -17.6], [1, .3]], [[-5, D, -1.4], [1, .5]], [[0, D, 33.2], [0, 1]], [[0, D, 35.6], [0, 1]]]);
  const shafts = [[near(WORLD, 0, 0, 5.4), [0, 0, 1], () => G.p.pos.z < -130], [near(SPUD, 0, 0, 6), [0, 0, 1], () => G.p.pos.z > -132 && G.p.pos.z < -108], [[0, 36.5, MAST.main], [0, 1, 0], () => !L.bells.main && G.p.pos.z > -4], [[0, 36.5, MAST.fore], [0, 1, 0], () => !L.bells.fore && G.p.pos.z > -4], [[0, DECK, 15], [0, 1, 0], () => L.bells.main && L.bells.fore && !L.below.room.live], [[0, 9, 46], [0, 1, 0], () => L.below.room.live && !L.menu.begun && G.p.pos.y > -400]].map(([p, u, on]) => ({ p: V(...p), q: V(...p).addScaledVector(V(...u), 26), on }));
  L.every(() => { if (G.cam.shot || G.over) return; for (const s of shafts) if (s.p.distanceToSquared(G.p.pos) < 6400 && s.on()) G.fx.beam(s.p, s.q, '#ffe28a', { width: .3 }); });
}

// ---- 1. What is left of the school ------------------------------------------------------------------------------
// The path starts off to one side, so that the ship and the hole are in view from the first step.
export const OX = -30, WORLD = V(-36, -9, -145), SPUD = V(-12, -5, -122), CORK = V(-14, -4, -104), HOLD = [0, -700, 0];
const near = (c, x, y, z) => [c.x + x, c.y + y, c.z + z];
function approach(L) {
  const { S } = L, G = L.G, slab = L.floor([OX, 0, -190], [15, 1.6, 20], { color: '#e9d9c0', mat: 'stone', tall: 10 });
  for (let i = 0; i < 24; i++) { const x = i % 4, z = Math.floor(i / 4); if ((x + z) % 2) slab.deco(S.box(3.3, .06, 3.1, .02), { pos: [(x - 1.5) * 3.5, .02, (z - 2.5) * 3.2], color: '#8a4a5a', mat: 'stone' }); }
  L.set('longtable', slab, { pos: [-4.4, 0, -2], turn: HALF, cloth: true }); L.set('column', slab, { pos: [-6, 0, -8] }); L.set('column', slab, { pos: [6, 0, -8], h: 3 }); L.set('banner', slab, { pos: [5.8, 0, 2], turn: -.4 }); L.set('chair', slab, { pos: [3, 0, -5], turn: 1 }); L.set('candle', slab, { pos: [6, 0, 6] });
  L.start([OX, .3, -196], [.12, 0, 1]); L.near([OX, 0, -195], 5, () => G.say('There it is. The gravy. It has its own weather now.')); L.near([OX, 0, -184], 5, () => G.say('And that is the Gravy Boat, with somebody at the helm. Something, I should say.'));
  // First sight: the hole, the ship, and how small everybody is.
  L.near([OX, 0, -196], 6, () => { const e = V(OX - 1.5, 6.5, -211), l = V(0, 14, -20); G.cam.cut({ time: 4.6, blend: 1.3, fov: 50, pos: t => a.copy(e).add(V(t * .8, t * .35, 0)), look: () => l, up: V(0, 1, 0) }); });
  // Stepping stones: bits of corridor, slowly bobbing.
  for (const [x, y, z, w, r, col] of [[OX + 1.5, -.2, -174, 8.4, .08, '#e9c06a'], [OX - 2, -.8, -165.5, 7.8, -.1, '#e08a72'], [OX - 4, -1.4, -157.5, 7.8, .05, '#8fd0a0']]) { const p = L.floor([x, y, z], [w, 1.2, 5.6], { color: col, mat: 'stone', tall: 8, rot: [0, 0, r], body: { update: (m, t) => { m.group.position.y = y + sin(t * .8 + z) * .35; } } }); L.set(z === -174 ? 'locker' : z === -165.5 ? 'lamp' : 'railing', p, { pos: [w / 2 - .8, 0, 1.4], turn: -HALF }); }
  napkin(L, L.floor([OX - 2, -10.5, -168], [1, .2, 1], { color: '#fff3e2', tall: 12, gravity: false }), [0, 0, 0], [22, 30], { foot: -4, colors: ['#fff3e2', '#d8574a', '#ec9a8c'] }); L.near([OX - 2, -10, -165], 9, () => G.say('A tablecloth, stretched. The school does not like to lose people before lunch.'));
  L.buttons([[OX + 1.5, .8, -174], [OX - 2, .2, -165.5], [OX - 4, -.4, -157.5]]);
  // A little world coming apart like an orange. Its peel drifts out and back; the core still pulls.
  const core = L.planet(WORLD.toArray(), 5.4, { color: '#ff9a3c', mat: 'crumb', range: 6.5, priority: 1 }), peel = new THREE.SphereGeometry(7.2, 12, 12, 0, PI * .42, .5, 2.1); for (let i = 0; i < 6; i++) { const dir = i / 6 * PI * 2, c = L.body({ name: 'peel', pos: WORLD.toArray(), update: (m, t) => { const k = 2.6 + sin(t * .5 + i) * 1.1; m.group.position.set(cos(dir) * k, sin(dir) * k, sin(t * .3 + i) * .6 + 1.6).add(WORLD); m.group.rotation.set(sin(t * .4 + i) * .1, 0, dir + sin(t * .3) * .05); } }); c.deco(peel, { rot: [HALF, 0, -PI * .29 + HALF], color: i % 2 ? '#ff7a2c' : '#ffb04a', mat: 'jelly' }); core.gravity({ kind: 'point', shape: S.sphere(5.4), range: 24 }); /* a fainter pull further out, so nobody who bounces high drifts off */ }
  L.every(dt => { if (G.p.pos.z < -60 && Math.random() < dt * 26 && G.p.pos.z < -60 && G.p.pos.y > -400) { a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(6.5).add(WORLD); G.fx.add(a, b.set((Math.random() - .5) * 3, 1, 14), ['#ffb04a', '#ffe28a', '#ff7a2c'], 1.1, 2, { shape: 'crumb', drag: 0 }); } });
  L.buttons(Array.from({ length: 12 }, (_, i) => { const t = i / 12 * PI * 2; return near(WORLD, cos(t) * 6.4, sin(t) * 6.4, 0); })); L.enemy('bunny', near(WORLD, 5, 0, 3)); L.enemy('pea', near(WORLD, -5, 0, -1)); L.enemy('pea', near(WORLD, -5, -2, 1));
  // A potato, being mashed.
  const spud = L.body({ name: 'spud', pos: SPUD.toArray() }), sh = blob([{ shape: S.egg(5, 4, 6) }, { shape: S.sphere(3), pos: [3, 2, -2] }, { shape: S.sphere(2.6), pos: [-3, -1, 3] }], 1.6, { cell: .4 }); spud.add(sh, { color: '#d8b26a', mat: 'crumb' }); spud.gravity({ kind: 'surface', shape: sh, range: 10 }); spud.gravity({ kind: 'point', shape: S.sphere(4), range: 22 }); L.set('fork', spud, { pos: [-2.4, 3.2, -2.6], up: [-.4, .8, -.4], stand: true, scale: 2.6 });
  L.enemy('forkupine', near(SPUD, 0, 6, 3)); L.enemy('bunny', near(SPUD, 6, 0, 2)); L.buttons([[0, 5.5, -3], [0, 5.8, 0], [0, 5.5, 3], [0, 4, 6], [0, 1, 7.4]].map(p => near(SPUD, ...p)));
  L.whisk(near(WORLD, 0, 0, 7), near(SPUD, 0, 5, -2)); L.near(near(WORLD, 0, 6, -2), 4, () => G.say('Mind this one. It is being peeled.'));
  // The corkscrew: a corridor wrung out like a dishcloth.
  const n = 7, twist = L.body({ name: 'corkscrew', pos: CORK.toArray() }), wring = i => i * .52; for (let i = 0; i < n; i++) { const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), wring(i)), z = i * 7.2, shape = S.box(8, 1.8, 7.6, .7); twist.add(shape, { pos: [0, 0, z], rot: q, color: i % 2 ? '#c8d2ea' : '#93a5cf', mat: 'stone' }); twist.gravity({ kind: 'surface', shape: S.box(8, 1.8, 9, .85), pos: [0, 0, z], rot: q, range: 6 }); for (const s of [-1, 1]) L.set(i % 2 ? 'locker' : 'candle', twist, { pos: V(s * 3.2, .9, z + 1).applyQuaternion(q).setZ(z + 1).toArray(), up: V(0, 1, 0).applyQuaternion(q).toArray(), turn: -s * HALF, scale: .8 }); L.buttons([-2, 0, 2].map(d => V(0, 1.4, z + d).applyQuaternion(q).add(CORK))); }
  L.whisk(near(SPUD, 0, 0, 7), near(CORK, 0, 1.4, 0)); L.near(near(CORK, 0, 1, 2), 4, () => G.say('The north corridor. It has been wrung out.')); L.enemy('egghead', V(0, 1.2, 14.4).applyAxisAngle(V(0, 0, 1), wring(2)).add(CORK)); L.check(near(CORK, 0, 1.4, 2.6));
  const last = V(0, 1.4, 0).applyAxisAngle(V(0, 0, 1), wring(6)).add(CORK).add(V(0, 0, 44.6)); L.whisk(last, [0, DECK + .5, -36]);
}

// ---- 2. On deck, over the side, along the keel --------------------------------------------------------------------
function aboard(L, ship) {
  const G = L.G, { S } = L, on = (z, deg) => { const p = ship.on(z, deg); return p.pos.addScaledVector(p.up, .3); };
  L.check([2.4, DECK + .5, -34]); L.near([0, DECK, -35], 6, () => G.say('Welcome aboard. Shoes off. No, on. Definitely on.'));
  for (const [k, x, z] of [['barrel', -6, -32], ['barrel', -6.8, -30], ['crate', 6, -30], ['crockery', 5, -18], ['crate', -6, -16], ['crate', -4.4, -16], ['fizz', 6.6, -28.4], ['trunk', 7, -14]]) L.prop(k, [x, DECK + .3, z]);
  L.enemy('egghead', [3, DECK + .4, -20]); L.enemy('egghead', [-3, DECK + .4, -18]); L.enemy('kettle', [0, DECK + .4, -14]); L.buttons(L.line([0, DECK + .5, -33], [0, DECK + .5, -28], 5)); L.buttons(L.line([3.4, DECK + .5, -25], [3.4, DECK + .5, -14], 7));
  L.near([0, DECK, -14], 5.5, () => G.say('A napkin ring. Too tall to hop. Gravy wraps the hull, so why not go round?'));
  // Over the starboard side, under the ring, and up the other side.
  L.buttons([on(-15, 100), on(-14.5, 85), on(-14, 70), on(-13.6, 55), on(-13, 40), on(-12, 25)]); L.buttons(L.line([0, -14.6, -13], [0, -14.6, -3], 7)); L.buttons([on(-2, -25), on(-1, -40), on(0, -55), on(0, -70), on(0, -85), on(0, -100)]);
  L.enemy('forkupine', on(-17, 62)); L.enemy('pea', [1, -14.6, -5]); L.enemy('pea', [-1, -14.6, -4]); L.enemy('pea', [0, -14.6, -2]); L.near([0, -14.4, -12], 5, () => G.say('The keel. Nobody has ever dusted down here.')); L.near([0, -14.4, 0], 5, () => G.say('Do not look up. Up is the school dinner.'));
  L.switch([5, DECK + .4, -3.6], () => { if (!ship.gate.open) { ship.gate.open = true; G.emit('gate', ship.gate.group.position); G.say('That lifts the fork gate. In case you left anything back there.'); } }); L.check([-3.4, DECK + .5, -2.6]);
  for (const [k, x, z] of [['barrel', 7, 1], ['crate', -7, 9], ['crockery', -6.4, 12], ['fizz', 7, 12], ['crate', 6, 20]]) L.prop(k, [x, DECK + .3, z]); L.enemy('grinder', [-4, DECK + .4, 10]); L.enemy('brolly', [4, DECK + .4, 21]);
  for (const z of [-31, 0, 33]) for (const s of [-1, 1]) L.set('lamp', ship, { pos: [s * 7.2, DECK, z], scale: .9 }); L.set('bench', ship, { pos: [-7, DECK, -24], turn: HALF }); L.set('chest', ship, { pos: [0, DECK, 38] }); void S;
  // For people who go the wrong way on purpose: the handle is a walk of its own, with something at the top.
  L.buttons([[0, 14.8, -48.6], [0, 17.6, -52], [0, 20, -55], [0, 21.4, -58]]); const hoard = L.prop('trunk', [0, 21.6, -58.6], { buttons: 16 }); L.actor(() => { hoard.actor.secret = true; }); L.near([0, 21, -57.5], 3.4, () => G.say('The handle. You have gone completely the wrong way, and been paid for it.'));
}

// ---- 3. Two dinner bells, up two masts -------------------------------------------------------------------------------
function masts(L) {
  const G = L.G, rung = {}; L.bells = rung; const ring = k => () => { if (rung[k]) return; rung[k] = true; const n = Object.keys(rung).length; G.emit('gate'); G.say(n < 2 ? 'One bell. The other mast has its twin.' : 'Dinner bells rung. The hatch is open. That is where the noise comes from.'); if (n === 2) L.openHatch(); };
  for (const [k, z] of [['main', MAST.main], ['fore', MAST.fore]]) { L.switch([0, 36.5, z], ring(k)); L.buttons(Array.from({ length: 11 }, (_, i) => { const t = i * .75 + (k === 'main' ? 0 : 2); return [sin(t) * 2.4, 10 + i * 2.2, z + cos(t) * 2.4]; })); }
  L.near([0, DECK, 1], 4.5, () => G.say('The masts are rolling pins. Run straight at one. You will see.')); L.enemy('whiskspider', [2, 23, MAST.main]); L.enemy('forkupine', [-2, 21, MAST.fore]);
  L.cam(L.S.cyl(6, 27), [0, 23, MAST.main], { dist: 10, pitch: .5 }); L.cam(L.S.cyl(6, 27), [0, 23, MAST.fore], { dist: 10, pitch: .5 });
}

// ---- 4. Down the hatch, and out again -------------------------------------------------------------------------------------
function hatches(L, H) {
  const G = L.G, { S } = L, coam = L.body({ name: 'hatch', pos: [0, DECK, 15] }); for (const s of [-1, 1]) { coam.add(S.box(.5, .7, 4.6, .12), { pos: [s * 2.2, .3, 0], color: '#ffc53d', mat: 'brass' }); coam.add(S.box(4.9, .7, .5, .12), { pos: [0, .3, s * 2.2], color: '#ffc53d', mat: 'brass' }); }
  const down = L.portal({ a: { pos: [0, DECK + .12, 16.8], rot: [-HALF, 0, 0], w: 3.6, h: 3.6, frame: false }, b: { pos: H.local(-11.6, .05).toArray(), rot: [0, 0, 0], w: 3.6, h: 3.6, frame: { color: '#c98a4e', trim: '#ffc53d' } }, tint: '#ffb04a', onPass: () => { H.room.live = true; } }); down.setOn(false); L.openHatch = () => { down.setOn(true); G.fx.burst(V(0, DECK + 1, 15), { n: 60, speed: 11 }); }; L.hatch = down;
  const cabin = L.body({ name: 'cabin door', pos: [0, DECK, 31] }); cabin.add(S.box(6, 5.2, .8, .2), { pos: [0, 2.6, -.75], color: '#c8536b', mat: 'wood' });
  L.portal({ a: { pos: H.local(H.LONG + 11.6, .05).toArray(), rot: [0, PI, 0], w: 3.4, h: 4 }, b: { pos: [0, DECK + .1, 31.1], rot: [0, 0, 0] }, frame: { color: '#8a5a34', trim: '#ffc53d' }, tint: '#ff9a4a' });
  L.near(H.local(-5), 5, () => { H.room.live = true; G.p.setCheck(H.local(-5, .2), V(0, 0, 1)); G.emit('check'); G.say('The hold. It rolls. When the wall comes round, treat it as a floor.'); }); L.near(H.local(8), 6, () => G.say('Wait for the doorway to come round to you. Patience. Like toast.')); L.near(H.local(H.LONG + 6), 5, () => G.say('Up on deck, please. There is something on the menu.'));
  L.enemy('bunny', H.local(8, .5, 2)); L.enemy('egghead', H.local(33, .5, 2)); L.enemy('bunny', H.local(32, .5, -2)); for (const z of [3, 6, 9]) L.buttons([H.local(z)]); L.actor(() => { const R = H.room; for (let s = 0; s < 4; s++) for (const z of [-17, -7, 7, 17]) { const up = V(0, 1, 0).applyAxisAngle(V(0, 0, 1), s * HALF), p = up.clone().multiplyScalar(-H.W / 2 + .7).setZ(z).add(R.group.position); G.coins.put(p, up, R); } });
  L.cam(S.box(19, 18, H.LONG + 24), H.local(H.LONG / 2, 6).toArray(), { dist: 7.5, pitch: .34, dir: null }); L.below = H;
}

// ---- 5. The menu unfolds: the whole game, one course at a time ---------------------------------------------------------------
function unfold(L) {
  const G = L.G, strip = menuStrip(L, [LIP.x, LIP.y + .1, LIP.z + 2]); L.check([-3, DECK + .5, 36]);
  L.near([0, 9, 45], 6.5, () => { if (strip.begun) return; strip.begun = true; const p = G.p; p.mode = 'hold'; G.emit('charged'); const look = V(0, 26, 80), eye = V(74, 40, 22); G.cam.cut({ time: 9.6, blend: 1.2, fov: 62, pos: t => a.copy(eye).add(V(-t * 1.6, t * 1.4, t * 2.2)), look: () => look.lerp(strip.at(16 * 9 - 6, 0, 0), .012), up: V(0, 1, 0) }); G.after(1, () => { G.say("Oh, very good. It has brought out the menu. You have already had most of it."); strip.open(); }); G.after(9.2, () => { if (p.mode === 'hold') p.mode = 'walk'; }); });
  // Life on the courses arrives once they are open and flat enough to stand on.
  strip.ready = () => {
    const foe = (type, s, x = 0) => { const q = L.spot(strip.at(s, x, 1.2), .05); G.spawn(type, q.pos, { up: q.up }); }, coin = (s, x = 0, y = .7) => { const i = Math.min(8, Math.floor(s / 16)), P = strip.plates[i], p = strip.at(s, x, y), up = P.body.dirToWorld([0, 1, 0]); G.coins.put(p, up, P.body); };
    for (let s = 4; s < 140; s += 3) coin(s, sin(s * .21) * 3.4, 1); foe('toastghost', 28, 3); foe('bunny', 42, -3); foe('bunny', 44, 3); foe('kettle', 60, 3.5); foe('pea', 74, 2); foe('pea', 75, 0); foe('pea', 74, -2); foe('grinder', 106, 0); foe('forkupine', 120, -2); G.emit('win'); const e = L.spot(strip.at(139, 0, .5)), to = L.spot([ARENA.x, ARENA.y + .5, ARENA.z - 9], .4); L.lastWhisk = G.add(new Whisk(G, { pos: e.pos, up: e.up, to: to.pos, toUp: to.up, arc: .26, time: 3.6 }));
    COURSES.forEach((c, i) => { if (LINES[c]) G.zones.push({ p: strip.at(i * 16 + 5, 0, .5), r: 6, fn: () => G.say(LINES[c]) }); }); const mid = strip.at(66, 0, .3); G.zones.push({ p: mid, r: 6, fn: () => { G.p.setCheck(mid, strip.plates[4].body.dirToWorld([0, 0, 1])); G.emit('check'); } });
  };
  return strip;
}
const LINES = { breakfast: 'To start: breakfast. You were very good at breakfast.', quad: 'Then the quad, lightly folded.', stairs: 'Stairs. All of them still go up.', spin: 'The Spin Cycle. I was sick in my hat.', soup: 'Soup. There is less of it than there was.', pantry: 'Something from the pantry. Upside down by now, naturally.', drawer: 'Cutlery. Start from the outside and work in.', gravy: 'And here is the main. It would like a word.' };

// ---- 6. Dinner -----------------------------------------------------------------------------------------------------------------
const ARENA = V(64, 34, 176);
function finale(L, hole) {
  const G = L.G, A = gravyArena(L, ARENA.toArray(), { onTidy: k => { hole.shut = k ? 1 : .35; if (k) { G.emit('fold'); L.G.fx.confetti?.(G.p.heart(V(0, 0, 0)), G.p.up, { n: 90 }); } } }); const boss = L.boss('biggravy', [ARENA.x, ARENA.y + 1, ARENA.z + 8], { arena: A, prize: 0, song: 'final' });
  L.near([ARENA.x, ARENA.y, ARENA.z - 9], 5, () => { const p = G.p; p.setCheck(V(ARENA.x, ARENA.y + .3, ARENA.z - 9), V(0, 0, 1)); G.after(.5, () => boss.actor.wake()); });
}

// ---- Optional: the washing up, and the lumps --------------------------------------------------------------------------------------
// Eight teetering stacks of dirty plates. Smash the lot (or tidy with a slam) and the last ladle is yours.
class Washing extends Actor {
  constructor(G, o) { super(G, { ...o, r: .9, target: true }); this.done = o.done; const B = G.space.body({ pos: this.pos, rot: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), this.up) }); this.B = B; o.L.set('saucer', B, { pos: [0, 0, 0], solid: false, scale: .55 }); o.L.set('plate', B, { pos: [.05, .16, 0], solid: false, scale: .42 }); o.L.set('saucer', B, { pos: [-.06, .34, .04], solid: false, scale: .5 }); o.L.set('plate', B, { pos: [0, .5, 0], solid: false, scale: .38 }); o.L.set('teacup', B, { pos: [.05, .68, 0], solid: false, scale: .55 });  }
  update(dt) { this.time += dt; if (this.G.p.pos.distanceTo(this.pos) < 14 && Math.random() < dt * 5) this.G.fx.trail(this.heart(a), '#bfe9ff', .8); }
  hit() { if (this.dead) return false; const G = this.G; G.emit('smash', this.pos); G.fx.burst(this.heart(a), { color: ['#ffffff', '#8fb8ff', '#ffe28a'], n: 34, speed: 9 }); G.spill(this.heart(a), this.up, 6); this.B.remove(); this.remove(); this.done(this); return true; }
}
function washing(L) {
  const G = L.G, total = 8; let n = 0; const at = [[OX - 6, 1, -187], near(WORLD, -6, -1, -2), near(SPUD, 6, 1, -3), [-6.6, DECK + .3, -36], [-6, DECK + .3, 3], [6.6, DECK + .3, 28], [1.2, 35.8, MAST.mizzen], [-2.4, -14.6, 12]];
  L.dishes = at; for (const p of at) L.actor(() => { const s = L.spot(p); return G.add(new Washing(G, { L, pos: s.pos, up: s.up, done: w => { n++; if (n < total) G.say(n === 1 ? `Washing up. ${total - 1} more stacks like that, if you are offering.` : `${total - n} to go. You missed a bit.`); else { G.say('All washed up. There is a ladle at the bottom of the sink. There always is.'); G.add(new Ladle(G, { index: 2, pos: w.pos.clone(), up: w.up.clone() })); G.emit('built', w.pos); } } })); });
}
// A moon made of lumps, just off the end of the main yard. Its far side is where the cook hid a ladle.
export const LUMP = V(21, 26, MAST.main);
function lumpMoon(L) {
  const { S } = L, G = L.G, m = L.body({ name: 'lumps', pos: LUMP.toArray() }), parts = [{ shape: S.sphere(3) }]; for (let i = 0; i < 7; i++) { const y = 1 - i / 3, r = Math.sqrt(1 - Math.min(1, y * y)), t = i * 2.4; parts.push({ shape: S.sphere(1.3 + (i % 3) * .25), pos: [cos(t) * r * 2.6, y * 2.6, sin(t) * r * 2.6] }); }
  const sh = blob(parts, .9, { cell: .34 }); m.add(sh, { color: '#9a5420', mat: 'gravy' }); m.gravity({ kind: 'surface', shape: sh, range: 5.6, priority: 1 }); m.gravity({ kind: 'point', shape: S.sphere(3), range: 16 }); L.ladle(1, [LUMP.x + 6, LUMP.y, LUMP.z]); L.whisk([LUMP.x, LUMP.y, LUMP.z + 6], [5, DECK + .5, 9]); L.enemy('bunny', [LUMP.x, LUMP.y - 5, LUMP.z]); L.near([7, 23.5, MAST.main], 3, () => G.say('Those are the lumps. Every one of them was whisked by hand. Badly.')); L.buttons([[4, 23.6, MAST.main], [6, 23.6, MAST.main], [8, 23.6, MAST.main]]);
}
