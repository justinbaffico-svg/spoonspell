// Original toy cast: peg-doll students, one goose, and assorted household menaces.
import * as THREE from '../vendor/three.module.min.js';
import { piece, paint, GEO } from './blocks.js';

const grp = (...k) => { const g = new THREE.Group(); g.add(...k); return g; };
function lathe(color, pts, seg = 20) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), paint(color));
  m.castShadow = m.receiveShadow = true; return m;
}
export const HEROES = {
  wren: { name: 'Wren Tumbledown', perk: 'Quick feet', skin: '#c98a5e', hair: '#d9622f', coat: '#1f8f88', trim: '#ffd77a', boots: '#3b2a4f' },
  moss: { name: 'Moss Underhill-Pike', perk: 'Tidies faster', skin: '#f0c39a', hair: '#4c8f4a', coat: '#c8536b', trim: '#fff0cf', boots: '#2f4055' },
  clank: { name: 'Clank', perk: 'One extra biscuit', skin: '#aab6cc', hair: '#8794b0', coat: '#8f9cb8', trim: '#ffb03a', boots: '#5a6580' },
};
export const HATS = {
  nightcap: { name: 'Nightcap', cost: 0 }, teacup: { name: 'Teacup', cost: 150 }, mushroom: { name: 'Mushroom', cost: 300 },
  cone: { name: 'Traffic Cone', cost: 500 }, cake: { name: 'Birthday Cake', cost: 800 }, cutlery: { name: 'Cutlery Crown', cost: 1200 },
};
export function hat(id) {
  const g = new THREE.Group(), a = (...p) => g.add(piece(...p));
  if (id === 'teacup') { a('cyl', '#f7f1e6', 0, .2, 0, .82, .5, .82); a('cyl', '#d9622f', 0, .3, 0, .84, .1, .84); a('box', '#f7f1e6', .5, .2, 0, .22, .3, .12); a('cyl', '#7a4526', 0, .46, 0, .7, .02, .7); }
  else if (id === 'mushroom') { a('cyl', '#fff0d8', 0, .05, 0, .7, .2, .7); a('ball', '#c8324a', 0, .22, 0, 1.35, .8, 1.35); for (const [x, y, z] of [[.35, .5, .3], [-.4, .45, .25], [0, .6, -.15], [.1, .4, .55]]) a('ball', '#fff6e4', x, y, z, .22, .14, .22); }
  else if (id === 'cone') { a('box', '#f26a1b', 0, .03, 0, .95, .1, .95); a('cone', '#f26a1b', 0, .55, 0, .7, 1, .7); a('cyl', '#ffffff', 0, .45, 0, .47, .16, .47); }
  else if (id === 'cake') { a('cyl', '#f7b7c8', 0, .16, 0, .95, .34, .95); a('cyl', '#fff6e4', 0, .42, 0, .66, .24, .66); for (let i = 0; i < 3; i++) { const t = i * 2.1; a('cyl', '#5fb3d9', Math.cos(t) * .18, .66, Math.sin(t) * .18, .07, .28, .07); a('ball', '#ffcf5a', Math.cos(t) * .18, .86, Math.sin(t) * .18, .11, .17, .11, true); } }
  else if (id === 'cutlery') { a('cyl', '#e8b93f', 0, .05, 0, .86, .16, .86); for (let i = 0; i < 7; i++) { const t = i / 7 * 6.283, x = Math.cos(t) * .38, z = Math.sin(t) * .38; a('cyl', '#dfe5ee', x, .35, z, .07, .5, .07); a('ball', '#dfe5ee', x, .64, z, .2, .3, .1); } }
  else { a('cyl', '#fff0cf', 0, .04, 0, .92, .2, .92); a('cone', '#f2a93b', 0, .45, 0, .84, .8, .84); const t = piece('cone', '#f2a93b', .28, .78, 0, .42, .62, .42); t.rotation.z = -1.25; g.add(t); a('ball', '#fff0cf', .62, .72, 0, .28, .28, .28); }
  return g;
}
export function makeHero(id, hatId) {
  const c = HEROES[id], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const coat = lathe(c.coat, [[0, .22], [.5, .22], [.52, .3], [.44, .6], [.3, .95], [.2, 1.08], [0, 1.1]]);
  const hem = piece('cyl', c.trim, 0, .27, 0, 1.06, .1, 1.06), collar = piece('ball', c.trim, 0, 1.05, 0, .56, .2, .56);
  body.add(coat, hem, collar); for (const y of [.55, .78]) body.add(piece('ball', c.trim, 0, y, .43 - (y - .55) * .42, .1, .1, .06));
  const head = grp(piece('ball', c.skin, 0, 0, 0, .86, .8, .82), piece('ball', c.hair, 0, .08, -.09, .95, .84, .86));
  if (id === 'clank') { // empty helmet, two friendly lights inside
    head.clear(); head.add(piece('cyl', c.skin, 0, .02, 0, .9, .72, .86), piece('ball', c.skin, 0, .34, 0, .9, .5, .86), piece('box', '#1d1630', 0, .04, .36, .66, .26, .2), piece('cyl', c.trim, 0, -.3, 0, .98, .12, .94), piece('box', c.hair, 0, -.16, .43, .1, .26, .08));
    for (const s of [-1, 1]) head.add(piece('ball', '#ffd76a', s * .15, .05, .45, .13, .15, .06, true), piece('ball', c.trim, s * .47, .05, 0, .12, .2, .2));
  } else for (const s of [-1, 1]) { head.add(piece('ball', '#20152e', s * .15, .02, .4, .1, .14, .06), piece('ball', '#ffffff', s * .15 + .02, .055, .428, .035, .04, .02), piece('ball', '#f08a7a', s * .26, -.1, .34, .13, .07, .05)); }
  if (id !== 'clank') head.add(piece('ball', c.skin, 0, -.06, .42, .12, .1, .1));
  if (id === 'wren') for (const s of [-1, 1]) head.add(piece('ball', c.hair, s * .5, -.12, -.05, .3, .36, .3));
  else if (id === 'moss') head.add(piece('ball', c.hair, 0, .12, .28, .62, .22, .3));
  const h = hat(hatId); h.position.y = .3; head.add(h); head.position.y = 1.42; body.add(head);
  const boots = [-1, 1].map(s => { const b = piece('ball', c.boots, s * .2, .12, .04, .28, .24, .42); root.add(b); return b; });
  const L = piece('ball', c.skin, -.52, .78, .08, .22, .22, .22), R = grp(piece('ball', c.skin, 0, 0, 0, .22, .22, .22)); R.position.set(.52, .78, .12);
  const sp = grp(piece('cyl', '#b9743d', 0, .32, 0, .08, .72, .08), piece('ball', '#d59a5b', 0, .76, 0, .3, .4, .13)); const tip = piece('ball', '#ffe49a', 0, .76, .05, .18, .26, .08, true);
  sp.add(tip); sp.rotation.x = .5; R.add(sp); body.add(L, R);
  return { root, body, head, hat: h, L, R, boots, sp, tip };
}
export function makeGoose() {
  const w = '#f6f1ea', o = '#f08a2c', root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.add(piece('ball', w, 0, .55, -.05, .72, .62, 1), piece('ball', '#ddd3e6', .33, .58, -.1, .16, .4, .72), piece('ball', '#ddd3e6', -.33, .58, -.1, .16, .4, .72), piece('cone', w, 0, .74, -.55, .3, .4, .3));
  const head = grp(piece('cyl', w, 0, -.3, 0, .2, .7, .2), piece('ball', w, 0, .12, .04, .4, .38, .42), piece('ball', o, 0, .08, .32, .2, .13, .36));
  for (const s of [-1, 1]) head.add(piece('ball', '#20152e', s * .16, .18, .14, .07, .1, .07));
  const mono = new THREE.Mesh(new THREE.TorusGeometry(.11, .02, 6, 16), paint('#ffd24a')); mono.position.set(.19, .18, .16); mono.rotation.y = .9;
  head.add(mono, piece('cyl', '#5b3a86', 0, .34, .02, .34, .16, .34), piece('ball', '#ffd24a', 0, .45, .02, .1, .1, .1)); head.position.set(0, 1.15, .32); body.add(head, piece('box', '#c8536b', 0, .8, .4, .2, .12, .1));
  const feet = [-1, 1].map(s => { const f = piece('ball', o, s * .17, .07, .05, .2, .1, .34); root.add(f); return f; });
  return { root, body, head, feet };
}
const eyes = (g, y, z, sx, s = 1, col = '#ffe07a') => { for (const k of [-1, 1]) { g.add(piece('ball', col, k * sx, y, z, .2 * s, .24 * s, .1 * s, true), piece('ball', '#20152e', k * sx * .9, y, z + .05 * s, .09 * s, .13 * s, .06 * s)); } };
export function makeEnemy(type) {
  const g = new THREE.Group(), out = { root: g };
  if (type === 'bunny') {
    g.add(piece('ball', '#8d7fa8', 0, .42, 0, .92, .8, .86), piece('ball', '#a497bd', .3, .3, .2, .46, .4, .4), piece('ball', '#a497bd', -.32, .3, -.1, .44, .46, .44), piece('ball', '#b9adcf', 0, .35, -.44, .32, .32, .32));
    for (const s of [-1, 1]) { const e = piece('ball', '#8d7fa8', s * .2, 1, -.05, .18, .68, .14); e.rotation.z = -s * .22; g.add(e); } eyes(g, .52, .38, .19); g.add(piece('box', '#ffffff', 0, .26, .43, .16, .15, .06));
  } else if (type === 'kettle') {
    g.add(lathe('#c9683c', [[0, .1], [.5, .1], [.62, .35], [.56, .7], [.36, .92], [0, .95]]), piece('cyl', '#e8b25a', 0, .97, 0, .6, .1, .6), piece('ball', '#3b2a4f', 0, 1.1, 0, .2, .2, .2));
    const s = piece('cyl', '#e8b25a', 0, .66, .68, .18, .55, .18); s.rotation.x = .9; g.add(s); eyes(g, .62, .53, .22, 1.1, '#fff0a0');
    const h = new THREE.Mesh(new THREE.TorusGeometry(.42, .06, 8, 18, Math.PI), paint('#3b2a4f')); h.position.y = 1; h.castShadow = true; g.add(h);
  } else if (type === 'snapper') {
    g.add(piece('cyl', '#b5553a', 0, .22, 0, .95, .44, .95), piece('cyl', '#d57a50', 0, .46, 0, 1.08, .14, 1.08)); const neck = new THREE.Group(); neck.position.y = .5; g.add(neck);
    for (let i = 0; i < 4; i++) neck.add(piece('ball', '#4f9e52', 0, .15 + i * .24, 0, .26, .32, .26)); for (const s of [-1, 1]) { const l = piece('ball', '#3f8a49', s * .38, .2, 0, .7, .1, .34); l.rotation.z = s * .4; neck.add(l); }
    const head = new THREE.Group(); head.position.y = 1.15; neck.add(head); const jaw = (s) => { const j = new THREE.Group(); j.add(piece('ball', '#c8427a', 0, s * .13, .22, .86, .4, .95), piece('ball', '#ffd6a0', 0, s * .03, .26, .66, .16, .74)); for (let i = -2; i <= 2; i++) j.add(piece('cone', '#fff8e8', i * .15, -s * .03, .62 - Math.abs(i) * .06, .1, .18, .1)); head.add(j); return j; };
    out.up = jaw(1); out.lo = jaw(-1); out.neck = neck; out.head = head; eyes(out.up, .34, .3, .2, .9);
  } else if (type === 'brolly') {
    g.add(piece('ball', '#5b3a86', 0, .7, 0, .8, 1, .7), piece('ball', '#6d499c', 0, 1.15, 0, .62, .55, .6)); for (const s of [-1, 1]) g.add(piece('ball', '#ffcf5a', s * .2, .12, .05, .28, .24, .4)); eyes(g, 1.2, .28, .16, .8);
    const sh = new THREE.Group(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, q = piece('ball', i % 2 ? '#fff0cf' : '#e0486a', Math.cos(a) * .38, Math.sin(a) * .38, 0, .72, .52, .22); q.rotation.z = a; sh.add(q); } sh.add(piece('ball', '#ffcf5a', 0, 0, .12, .24, .24, .24)); sh.position.set(0, .8, .72); g.add(sh); out.shield = sh;
  } else {
    const b = piece('ball', '#4a90b8', 0, .45, 0, .8, .74, 1.15); g.add(b, piece('ball', '#e9a0a8', 0, .42, .62, .16, .14, .14)); for (const s of [-1, 1]) { g.add(piece('cyl', '#e9a0a8', s * .32, .82, .25, .36, .36, .1)); g.add(piece('cyl', '#ffd24a', s * .42, .18, 0, .1, .36, .36)); g.children.at(-1).rotation.z = Math.PI / 2; } eyes(g, .56, .5, .18, .9);
    for (const c of g.children) if (c.geometry === GEO.cyl && c.scale.z === .1) c.rotation.x = Math.PI / 2;
    const key = grp(piece('cyl', '#ffd24a', 0, .1, 0, .09, .4, .09), piece('ball', '#ffd24a', .17, .38, 0, .32, .32, .08), piece('ball', '#ffd24a', -.17, .38, 0, .32, .32, .08)); key.position.set(0, .78, -.2); g.add(key); out.key = key;
  }
  return out;
}
export function makeSpoon() { const g = grp(piece('cyl', '#ffc83d', 0, -.2, 0, .1, .8, .1, true), piece('ball', '#ffe28a', 0, .36, 0, .42, .56, .16, true)); return g; }
