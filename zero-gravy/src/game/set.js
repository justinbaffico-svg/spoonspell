// Set dressing: schoolhouse and kitchen pieces that levels are decorated with.
// Use from a level: const t = L.set('teapot', body, { pos: [x, y, z], up: [0, 1, 0], turn: 0, scale: 1, color, seed, solid })
// pos is where the piece's base touches, in the body's local space. Missing names draw a plain block, so levels can use a piece before it exists.
// What comes back: { h, r, w, d, top, up, on(x, y, z) } in real metres. h is where a hero would stand on top (finials and flags stick out above).
// Doors, windows, faces and fronts look along +z. Stairs climb toward +z from pos. Fork, spoon and knife lie along z, tip at +z; rolling pin, baguette and carrot lie along x.
// The chandelier hangs down from pos (its h is negative). Small pieces let the camera through; pass cam: true to stop that.
// Things with `text` take capitals, digits and . ! ? + - = ' / : & < >. See it all: ?level=gallery, add &variants, &scenes, &seed=3 or &scale=9.
// ---- size table (from set/*.js) ----
// Sizes below are measured at scale 1, in metres: width (x) x depth (z), then height. The hero is 1.7 tall.
//   name          w x d         h     options (all optional; every piece also takes color, seed, solid, cam, wonk, lamp)
// Kitchen
//   teapot       3.6 x 2.2     2.20   face
//   teacup       2.6 x 2.2     1.54   fill 0..1, face
//   saucer       3.6 x 3.6     0.29   trim
//   plate        4.4 x 4.4     0.40   trim, plain
//   fork         0.6 x 3.0     0.21   stand
//   spoon        0.8 x 3.1     0.28   stand
//   knife        0.4 x 3.0     0.16   stand
//   ladlebig     1.5 x 1.9     3.35   fill
//   whiskbig     1.2 x 1.1     2.95   lie
//   rollingpin   3.0 x 0.8     0.81   length
//   saucepan     4.2 x 2.5     1.20   lid, fill 0..1, face
//   stockpot     3.8 x 3.2     2.25   lid, fill 0..1
//   fryingpan    5.4 x 3.3     0.70   egg
//   toaster      2.9 x 1.6     1.80   pop, face
//   kettle       2.6 x 2.0     2.27   face
//   jar          1.6 x 1.7     2.23   fill: sweets buttons pickles pasta ink
//   jamjar       1.6 x 1.6     1.36   face
//   peppermill   1.3 x 1.1     2.53   face
//   saltshaker   1.1 x 1.1     1.52   face
//   eggcup       1.3 x 1.3     2.08   egg, face, hat
//   friedegg     2.5 x 2.4     0.46   face
//   toast        2.0 x 2.0     0.54   stand, top: butter jam none, face
//   chandelier   2.7 x 3.0    -2.82   length, arms, flip
// Food
//   baguette     4.0 x 0.9     0.71   length, stand
//   cheese       2.1 x 2.5     2.08   flag, face
//   pea          0.8 x 0.8     0.81   face
//   carrot       3.0 x 0.9     1.08   stand, face
//   jellymould   2.7 x 2.7     1.97   bounce, mould, face
//   cookie       1.9 x 1.9     0.34   stand, kind: chip button
//   sugarcube    0.9 x 0.9     0.83   count, face
//   butter       2.8 x 1.5     1.32   dish, face
//   crumbs       2.4 x 2.7     0.41   r, count
// School
//   lamp         1.1 x 1.0     3.76   h, kind: lantern teacup, glow, sign
//   bookcase     2.4 x 0.9     2.76   w, h, d, crest
//   desk         1.7 x 1.1     1.36   w, bare
//   chair        0.8 x 0.8     1.68   
//   chalkboard   2.8 x 1.2     2.48   w, text: string or list
//   bench        2.6 x 0.8     1.24   length, back
//   longtable    6.0 x 1.7     1.05   length, w, cloth, benches
//   banner       1.8 x 0.7     4.12   w, h, wall, text
//   flag         2.3 x 0.6     4.96   h, kind: pennant square
//   clock        1.7 x 0.9     4.19   kind: post tall face, time: [h, m]
//   globe        1.4 x 1.3     2.07   
//   statue       2.1 x 2.2     4.54   who: cook goose, text
//   gargoyle     1.9 x 1.5     1.64   spout
//   cabinet      1.0 x 1.1     2.16   drawers, open: number or true, bare, face
//   locker       0.8 x 0.9     2.30   count, open, numbers
//   trophy       1.5 x 1.0     1.96   text, kind
//   signpost     3.5 x 1.1     3.24   text: list, dirs: list of 1 or -1
//   candle       0.7 x 0.7     1.24   h, count
//   rug          3.4 x 2.2     0.07   w, d, round
//   column       1.4 x 1.4     5.00   h, r, trim
//   railing      3.2 x 0.3     1.33   length, h, end
//   tree         3.2 x 3.3     4.90   h, kind: round broccoli cone, fruit: apple button blossom, autumn
//   hedge        3.3 x 1.2     1.26   length, h, d, flowers
//   fountain     5.3 x 5.3     3.44   fill, pot
// Buildings
//   tower        4.0 x 4.1     9.89   h (walls), r, roof: hat lid flat, roofColor, door
//   bricks       3.0 x 0.9     1.61   w, h, d, cap, crenels
//   arch         4.5 x 1.4     4.54   w and h of the opening, d, t, text
//   window       2.4 x 0.4     2.08   w, h, arched, shutters, box, dark, both: two-sided
//   door         2.1 x 0.6     3.14   w, h, open: true or radians, glow: false to see through it, text
//   stairs       2.2 x 3.5     2.02   steps, rise, run, width, carpet, railing: left right both, open, mat
//   chimney      1.1 x 1.1     2.12   h, smoke
//   rooftop      4.4 x 3.9     2.02   w, d, h, chimney
//   house        5.8 x 5.5     8.95   w, d, storeys, roof: ridge gable steps, shop, text, door, chimney, smoke, sides
// Space
//   rock         3.2 x 3.3     2.68   deco: spoon moss, face
//   cloud        3.4 x 2.1     1.70   w, face
//   moon         3.1 x 3.0     3.00   kind: cheese crescent, face, awake
//   ringdust     8.8 x 9.6     0.29   r, width, count
//   books        2.1 x 2.0     1.58   count, w, spread
// ---- end of table
import * as THREE from '../../vendor/three.module.min.js';
import { bench } from './set/kit.js';
import { KITCHEN } from './set/kitchen.js';
import { FOOD } from './set/food.js';
import { SCHOOL } from './set/school.js';
import { BUILD } from './set/build.js';
import { SPACE } from './set/space.js';
import { scenes } from './set/scenes.js';
const Y = new THREE.Vector3(0, 1, 0), warned = new Set();
// name -> { h, r, w, d, make(ctx, options) }. Sizes are metres at scale 1.
export const SET_INFO = { ...KITCHEN, ...FOOD, ...SCHOOL, ...BUILD, ...SPACE };
export const SET = Object.fromEntries(Object.entries(SET_INFO).map(([k, v]) => [k, v.make]));

// Same place, same name: same piece, every time, without disturbing the level's own random numbers.
function seedOf(name, p) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); for (const v of p.toArray()) h = Math.imul(h ^ Math.round(v * 50), 16777619); return h >>> 0; }

// Builds a piece and returns { h, r, w, d, top, up, on(x, y, z) } with real (scaled) sizes.
// on() turns a point in the piece's own unscaled metres into { pos, up } for stacking: L.set('teacup', body, { ...desk.on(.4, .8, 0) }).
let game = null; // the last game a piece was made for, so that the helpers below can register lamps too
export function dress(name, body, o = {}, rnd, G = game) {
  game = G;
  const base = new THREE.Vector3(...(o.pos?.isVector3 ? o.pos.toArray() : o.pos || [0, 0, 0])), up = new THREE.Vector3(...(o.up?.isVector3 ? o.up.toArray() : o.up || [0, 1, 0])).normalize(), q = new THREE.Quaternion().setFromUnitVectors(Y, up).multiply(new THREE.Quaternion().setFromAxisAngle(Y, o.turn || 0)), k = o.scale || 1;
  // Lamps register with the renderer when it keeps a list; everything still works without one.
  // Small things never push the camera about; anything taller than the hero's view of it does.
  const kind = SET_INFO[name]; if (kind && o.cam === undefined && Math.max(Math.abs(kind.h), kind.r * 2) * k < 3.3) o = { ...o, cam: false };
  const lamp = l => G?.view?.lamps?.add?.(l);
  const ctx = bench({ body, o, k, q, base, seed: o.seed ?? seedOf(name, base), lamp }), on = (x = 0, y = 0, z = 0) => ({ pos: new THREE.Vector3(x, y, z).multiplyScalar(k).applyQuaternion(q).add(base).toArray(), up: up.toArray() });
  let real = { h: 1, r: .6 };
  if (kind) real = { h: kind.h, r: kind.r, w: kind.w, d: kind.d, ...(kind.make(ctx, o) || {}) }; else { if (!warned.has(name)) { warned.add(name); console.info('set piece not made yet: ' + name); } ctx.box(1, 1, 1, { base: [0, 0, 0], b: .1, color: o.color || '#b9a6ff', solid: true }); }
  const info = { name, on, up: up.toArray(), unit: real }; for (const key in real) info[key] = typeof real[key] === 'number' ? real[key] * k : real[key]; info.top = on(0, real.h, 0).pos; return info;
}

// Ready-made arrangements; every option is explained in set/scenes.js. In a level use L.scene.streetFront(body, { ... }) and so on.
const kit = scenes((name, body, o) => dress(name, body, o));
export const { streetFront, scatter, brickRing, gardenPatch, tableSetting, studyNook } = kit;
export const sceneKit = G => { game = G; return kit; };
