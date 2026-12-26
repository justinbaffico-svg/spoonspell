// The cutlery of destiny. Every utensil is held at the origin and points along +Y.
import * as THREE from '../../../vendor/three.module.min.js';
import { Kit, V, TAU, ball, box, can, horn, ring, pill, rod, turned, warp, shade } from './kit.js';

const grip = (k, color, o = {}) => k // a plump painted handle with two bands and a hanging loop
  .add(turned([[0, -.2], [.032, -.19], [.045, -.1], [.036, .06], [.03, .2], [.022, .3], [0, .31]], 14), color, null, null, { mat: o.mat || 'glaze' })
  .add(can(.043, .025, .01), '#ffd77a', [0, -.13, 0], null, { mat: 'brass' }).add(can(.034, .02, .008), '#ffd77a', [0, .27, 0], null, { mat: 'brass' })
  .add(ring(.026, .008, 14), '#ffd77a', [0, -.215, 0], null, { mat: 'brass' });

const make = {
  spoon(k) {
    const wood = '#c98546';
    k.add(turned([[0, -.2], [.03, -.19], [.036, -.12], [.026, .1], [.024, .34], [.034, .44], [0, .47]], 14), p => shade(wood, Math.sin(p.x * 160 + p.y * 9) * .07), null, null, { mat: 'wood' });
    k.add(can(.036, .05, .012), '#c8536b', [0, -.13, 0]).add(can(.03, .018, .006), '#ffd77a', [0, .3, 0], null, { mat: 'brass' });
    // the bowl: an egg with its front pressed in
    k.add(warp(ball(.145, .19, .075, 28), p => { const d = (p.x / .125) ** 2 + ((p.y - .005) / .168) ** 2; if (p.z > 0) p.z = d < 1 ? .034 - .062 * (1 - d) : Math.min(p.z, .036); }), p => (p.z < .03 && p.z > -.03 && (p.x / .13) ** 2 + (p.y / .172) ** 2 < 1 ? '#a4622f' : '#dc9c58'), [0, .59, 0], [.12, 0, 0], { mat: 'wood' });
    return { tip: [0, .59, .02], glow: .026 };
  },
  spatula(k) {
    grip(k, '#3fa36b'); k.add(rod([[0, .28, 0], [0, .42, .012], [0, .5, .05]], .016), '#dfe5ee', null, null, { mat: 'metal' });
    // slotted blade built from bars so you can see daylight through it
    for (const x of [-.13, -.065, 0, .065, .13]) k.add(box(.036, .3, .02, .009), '#e8edf5', [x, .67, .062], [-.1, 0, 0], { mat: 'metal' });
    k.add(box(.3, .06, .022, .01), '#e8edf5', [0, .515, .046], [-.1, 0, 0], { mat: 'metal' }).add(box(.3, .05, .022, .01), '#e8edf5', [0, .83, .078], [-.1, 0, 0], { mat: 'metal' });
    return { tip: [0, .7, .08], glow: 0 };
  },
  fork(k) {
    grip(k, '#d8483f'); k.add(rod([[0, .28, 0], [0, .42, 0], [0, .52, -.02]], .02), '#dfe5ee', null, null, { mat: 'metal' });
    k.add(warp(ball(.12, .09, .03, 18), p => { p.z -= p.x * p.x * 1.2; }), '#e8edf5', [0, .56, -.015], null, { mat: 'metal' });
    for (const x of [-.09, -.03, .03, .09]) k.add(rod([[x, .57, -.02], [x * 1.05, .68, -.03], [x * 1.05, .8, .005], [x * 1.02, .88, .05]], t => { const r = .017 * (1 - t * .6); return [r, r]; }, { rings: 12 }), '#e8edf5', null, null, { mat: 'metal' });
    return { tip: [0, .85, .04], glow: 0 };
  },
  pin(k) {
    const w = p => shade('#d9a263', Math.sin(p.x * 70 + p.y * 7) * .06);
    k.add(turned([[0, -.2], [.036, -.19], [.044, -.13], [.03, -.03], [.028, .06], [0, .07]], 14), '#c8536b', null, null, { mat: 'glaze' });
    k.add(can(.115, .56, .035), w, [0, .36, 0], null, { mat: 'wood' });
    for (const y of [.1, .62]) k.add(can(.117, .022, .008), '#ffd77a', [0, y, 0], null, { mat: 'brass' });
    k.add(turned([[0, .63], [.028, .64], [.03, .72], [.044, .8], [.034, .86], [0, .87]], 14), '#c8536b', null, null, { mat: 'glaze' });
    return { tip: [0, .5, 0], glow: 0 };
  },
  whisk(k) {
    grip(k, '#4a78d8'); k.add(can(.035, .06, .012), '#dfe5ee', [0, .32, 0], null, { mat: 'metal' });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, c = Math.cos(a), s = Math.sin(a), R = .135; k.add(rod([[.012 * c, .33, .012 * s], [R * .55 * c, .46, R * .55 * s], [R * c, .64, R * s], [R * .72 * c, .78, R * .72 * s], [0, .83, 0], [-R * .72 * c, .78, -R * .72 * s], [-R * c, .64, -R * s], [-R * .55 * c, .46, -R * .55 * s], [-.012 * c, .33, -.012 * s]], .0085, { rings: 34, sides: 6 }), '#eef2f8', null, null, { mat: 'metal' }); }
    return { tip: [0, .64, 0], glow: .035 };
  },
};
export const UTENSILS = Object.keys(make);

// Returns a Group with .tip (an Object3D at the business end) and .spark (a small light that grows with charge).
export function makeUtensil(name = 'spoon') {
  const id = make[name] ? name : 'spoon', k = new Kit(), g = new THREE.Group(), info = make[id](k); k.bake(g); g.name = id;
  g.tip = new THREE.Object3D(); g.tip.position.set(...info.tip); g.add(g.tip);
  g.spark = new Kit().add(ball(.05, .05, .05, 12), '#ffe9ae', null, null, { mat: 'glow' }).bake(); g.spark.rest = info.glow / .05; g.spark.scale.setScalar(Math.max(.001, g.spark.rest)); g.spark.visible = info.glow > 0; g.tip.add(g.spark);
  return g;
}
