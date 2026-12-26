// Hats. Brim sits at y = 0 and fits a head about .42 wide. Each one is silly in its own way.
import * as THREE from '../../../vendor/three.module.min.js';
import { Kit, Noodle, Soft, strand, V, TAU, ball, dome, box, can, horn, ring, pill, rod, turned, wrap, warp, group, shade, mix, lerp, clamp, solid } from './kit.js';

export const HATS = {
  nightcap: { name: 'Nightcap', cost: 0, line: 'Technically you are still in bed.' },
  teacup: { name: 'Teacup', cost: 60, line: 'Still warm. Do not nod.' },
  mushroom: { name: 'Mushroom', cost: 90, line: 'Grew there. Nobody has the heart to say anything.' },
  cone: { name: 'Traffic Cone', cost: 120, line: 'For your safety, and against everyone else\'s.' },
  friedegg: { name: 'Fried Egg', cost: 150, line: 'Sunny side up. Head side down.' },
  saucepan: { name: 'Upturned Saucepan', cost: 180, line: 'Rings beautifully when it rains.' },
  mortarboard: { name: 'Mortarboard', cost: 220, line: 'You have graduated from Lunch, with honours.' },
  colander: { name: 'Colander', cost: 260, line: 'Lets the good ideas drain straight out.' },
  teacosy: { name: 'Tea Cosy', cost: 300, line: 'The teapot is furious.' },
  cake: { name: 'Birthday Cake', cost: 350, line: 'It is somebody\'s birthday. Statistically.' },
  toast: { name: 'Tower of Toast', cost: 400, line: 'Four slices high. Two over the legal limit.' },
  lampshade: { name: 'Lampshade', cost: 460, line: 'You are the life and soul of the living room.' },
  jelly: { name: 'Jelly', cost: 520, line: 'It wobbles when you are lying.' },
  cutlery: { name: 'Cutlery Crown', cost: 640, line: 'Heavy is the head that lays the table.' },
  school: { name: 'Tiny School', cost: 800, line: 'Lessons are at nine. Mind your head, and theirs.' },
  goose: { name: 'Another Goose', cost: 999, line: 'The first goose has been told. It went badly.' },
};

const glaze = { mat: 'glaze' }, brass = { mat: 'brass' }, metal = { mat: 'metal' }, cloth = { mat: 'cloth' }, glow = { mat: 'glow' }, crumb = { mat: 'crumb' };
const spin = (n, fn) => { for (let i = 0; i < n; i++) fn(i / n * TAU, i); };
const lid = (k, color, r = .4) => k.add(can(r, .02, .008), color, [0, .012, 0]); // closes the underside

const make = {
  nightcap(h, k) {
    k.add(wrap((v, a, p) => { const t = v * TAU, r = .078 + .013 * Math.sin(a * 11 + Math.sin(t) * 2) * Math.sin(t * 2 + a * 5); p.set(Math.sin(a) * (.395 - Math.cos(t) * r * -1), Math.sin(t) * r * 1.15 + .02, Math.cos(a) * (.395 + Math.cos(t) * r)); }, 72, 14), '#fff3da', null, null, cloth);
    const at = [[0, .0, 0], [0, .17, 0], [-.02, .36, -.03], [-.1, .52, -.08], [-.25, .6, -.14], [-.41, .52, -.2], [-.49, .34, -.23]].map(p => V(...p)), beads = at.map((p, i) => ({ at: p, pin: i < 2, k: [0, 0, 460, 320, 210, 130, 80][i] })), s = new Soft(beads, at.slice(1).map((_, i) => [i, i + 1]), { drag: 5, g: 14, r: 0 });
    const tail = new Noodle({ stripes: 9, per: 3, sides: 22, r: t => { const r = .4 * Math.pow(1 - t, .85) + .045; return [r, r]; }, color: (t, a, i) => (i % 2 ? '#fbe3a6' : '#f0a437') }), m = tail.mesh(), pom = new Kit().add(warp(ball(.125, .125, .125, 22), p => p.multiplyScalar(1 + .07 * Math.sin(p.x * 60) * Math.sin(p.y * 60) * Math.sin(p.z * 60 + 1))), '#fff3da', null, null, cloth).bake();
    h.loose.push({ meshes: [m, pom], soft: s, draw(M4, k2) { tail.bend(s.points, V(1, 0, 0).transformDirection(M4), k2); pom.position.copy(s.points[6]); pom.scale.setScalar(k2); } });
  },
  teacup(h, k) {
    k.add(turned([[0, -.01], [.3, -.01], [.5, .045], [.56, .09], [.545, .1], [.4, .05], [0, .04]], 40), p => (Math.hypot(p.x, p.z) > .515 ? '#e2b04a' : '#fbf6ec'), null, null, glaze);
    k.add(turned([[.2, .04], [.25, .06], [.22, .1], [.36, .2], [.43, .36], [.45, .5], [.435, .505], [.415, .48], [.39, .36], [.2, .14], [0, .13]], 40), p => (p.y > .485 ? '#e2b04a' : '#fbf6ec'), null, null, glaze);
    spin(7, (a, i) => { const s = Math.sin(a), c = Math.cos(a); k.add(ball(.05, .05, .018, 12), i % 2 ? '#e0607c' : '#5a8fd6', [s * .405, .3, c * .405], [-.35 * 0, a, 0], glaze); for (const d of [-.6, .6]) k.add(ball(.03, .016, .012, 8), '#4f9e62', [Math.sin(a + d * .24) * .41, .27, Math.cos(a + d * .24) * .41], [0, a, d], glaze); });
    k.add(rod([[.41, .42, 0], [.56, .45, 0], [.63, .34, 0], [.55, .22, 0], [.37, .23, 0]], .032), '#fbf6ec', null, null, glaze);
    const tea = new Kit().add(can(.405, .02, .005), '#a45a25', null, null, glaze).add(box(.09, .07, .09, .02), '#ffffff', [.1, .02, -.12], [.3, .4, .2]).add(ring(.13, .006, 18), '#d08b4a', [.1, .012, -.12], [Math.PI / 2, 0, 0]).bake(); tea.position.y = .43; h.root.add(tea);
    h.string(V(-.3, .5, -.33), V(-.2, -1, -.25), 5, .42, '#fff6e4', new Kit().add(box(.12, .14, .015, .006), '#e0607c').add(ball(.03, .03, .012, 10), '#fff6e4').bake());
    h.update = (dt, s) => { tea.rotation.z = -s.tilt.z * 1.6 + Math.sin(s.time * 2.3) * .03; tea.rotation.x = -s.tilt.x * 1.6; };
  },
  mushroom(h, k) {
    k.add(turned([[.3, .0], [.4, .015], [.41, .07], [.33, .16], [0, .17]], 30), '#fbead0');
    k.add(warp(dome(.68, .46, .68, 40, 0, Math.PI * .56), p => { const a = Math.atan2(p.x, p.z), e = 1 - clamp(p.y / .3); p.y += Math.sin(a * 5) * .025 * e; }), '#d2354c', [0, .16, 0], null, glaze);
    k.add(turned([[.3, .16], [.52, .1], [.66, .1], [.672, .13]], 60), p => (Math.sin(Math.atan2(p.x, p.z) * 30) > 0 ? '#ffe9c9' : '#eec79c'));
    k.add(warp(dome(.67, .05, .67, 60, Math.PI / 2, Math.PI), p => { p.y *= .4; }), p => (Math.sin(Math.atan2(p.x, p.z) * 30) > 0 ? '#ffe9c9' : '#e6b98c'), [0, .12, 0]);
    for (const [a, e, s] of [[.2, .55, .11], [1.4, .35, .14], [2.4, .8, .09], [3.1, .42, .15], [4.1, .75, .1], [4.8, .3, .13], [5.6, .5, .1], [2.2, .22, .08], [0, 1.45, .13], [3.7, .18, .07], [.85, .2, .08]]) { const y = Math.sin(e), r = Math.cos(e), n = V(Math.sin(a) * r / .68, y / .46, Math.cos(a) * r / .68).normalize(); k.add(ball(s, s * .28, s, 16), '#fff6e4', [Math.sin(a) * r * .68, .16 + y * .46, Math.cos(a) * r * .68], new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n), glaze); }
    // a snail who lives here now
    const sn = new Kit().add(warp(ball(.12, .045, .055, 16), p => { if (p.y < 0) p.y *= .4; }), '#e8c27a').add(ball(.075, .08, .045, 16), '#8a5fc0', [-.02, .085, 0], null, glaze).add(ring(.04, .013, 16), '#c9a6f0', [-.02, .085, .035], null, glaze).add(ring(.04, .013, 16), '#c9a6f0', [-.02, .085, -.035], null, glaze); for (const z of [-.025, .025]) sn.add(rod([[.09, .03, z], [.12, .11, z * 1.4]], .008), '#e8c27a').add(ball(.016), '#2a1b38', [.122, .118, z * 1.4], null, glaze);
    const snail = sn.bake(); h.root.add(snail); h.update = (dt, s) => { const a = 2.6 + Math.sin(s.time * .13) * 1.1, e = 1.05, d = Math.cos(s.time * .13) > 0 ? 1 : -1; snail.position.set(Math.sin(a) * Math.cos(e) * .68, .16 + Math.sin(e) * .47, Math.cos(a) * Math.cos(e) * .68); snail.rotation.set(-.35 * Math.cos(a) * -1, a + (d > 0 ? 0 : Math.PI), 0); snail.scale.x = 1 + Math.sin(s.time * 4) * .06; };
  },
  cone(h, k) {
    k.add(box(1.0, .07, 1.0, .035, 3), '#e85a1a', [0, .02, 0], null, glaze);
    k.add(turned([[.42, .04], [.4, .08], [.09, .96], [.06, 1.0], [0, 1.0]], 36, 40), p => ((p.y > .3 && p.y < .48) || (p.y > .66 && p.y < .78) ? '#fff8ec' : '#f56a1c'), null, null, glaze);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.add(can(.05, .02, .008), '#c34410', [x * .4, .06, z * .4]);
    k.add(warp(ball(.07, .02, .05, 12), p => { p.y += p.x * .2; }), '#fffdf4', [.12, .72, .14], [.4, 0, -.4]); // a gull has been
  },
  friedegg(h, k) {
    const w = new Kit(); w.add(wrap((v, a, p) => { const R = (.6 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5) + .03 * Math.sin(a * 8 + 2)) * (v < .5 ? v * 2 : 2 - v * 2 + (v === 1 ? 0 : 0)), top = v >= .5, r = Math.max(0, R), drop = -(.2 - .1 * Math.cos(a)) * Math.pow(r / .6, 3) + .012 * Math.sin(a * 6) * r; p.set(Math.sin(a) * r, drop + (top ? .055 * Math.sqrt(Math.max(0, 1 - (r / .68) ** 2)) : -.02) + .1, Math.cos(a) * r); }, 64, 20), p => (Math.hypot(p.x, p.z) > .56 && p.y < .06 ? '#e8b878' : '#fffaf0'), null, null, glaze);
    w.add(dome(.235, .19, .235, 28), '#ffb21f', [.03, .13, -.03], null, glaze).add(ball(.045, .02, .06, 10), '#fff3c4', [-.05, .3, .04], [.3, 0, .35], glow);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .08 + (i * .37 % 1) * .4; w.add(ball(.009, .006, .009, 6), '#3b2a2f', [Math.sin(a) * r, r < .22 ? .31 - r * r * 1.9 : .165 - r * r * .2, Math.cos(a) * r]); }
    const egg = w.bake(); h.root.add(egg); h.update = (dt, s) => { egg.scale.set(1 - s.bounce * .5, 1 + s.bounce * 1.4, 1 - s.bounce * .5); };
  },
  saucepan(h, k) {
    k.add(turned([[.44, -.02], [.47, .0], [.46, .03], [.45, .3], [.43, .4], [.36, .43], [0, .435]], 40), p => (p.y < .035 ? '#eaeef6' : '#3f7fc4'), null, null, glaze);
    k.add(can(.36, .012, .004), '#2c2a3c', [0, .438, 0]).add(ring(.25, .008, 30), '#57546d', [0, .446, 0], [Math.PI / 2, 0, 0]).add(ring(.14, .008, 24), '#57546d', [0, .446, 0], [Math.PI / 2, 0, 0]); lid(k, '#dfe5ee', .43);
    const d = V(-.55, .12, -.8).normalize(), at = r => [d.x * r, .23 + d.y * r * .6, d.z * r]; k.add(rod([at(.4), at(.62), at(.85), at(1.12)], t => { const r = .034 + .02 * Math.sin(t * 3.1); return [r * 1.25, r * .75]; }, { rings: 16, side: V(.8, 0, -.55) }), '#2c2438', null, null, glaze).add(ball(.05), '#c9ccd8', at(.45), null, metal).add(ring(.035, .011, 14), '#c9ccd8', at(1.15), [0, Math.atan2(d.x, d.z) + Math.PI / 2, 0], metal);
    for (const [a, l] of [[.9, .2], [1.2, .12], [4.4, .16], [2.4, .13]]) k.add(pill(.028, l, 8), '#e0633a', [Math.sin(a) * .447, .4 - l / 2, Math.cos(a) * .447], null, glaze).add(ball(.036, .042, .03, 10), '#e0633a', [Math.sin(a) * .452, .39 - l, Math.cos(a) * .452], null, glaze); // yesterday's soup
  },
  mortarboard(h, k) {
    const ink = '#2f2a56'; k.add(turned([[.4, -.05], [.425, -.03], [.42, .12], [.36, .22], [0, .24]], 32), ink, null, null, cloth).add(can(.43, .035, .012), '#ffd77a', [0, -.02, 0], null, cloth);
    k.add(box(1.0, .045, 1.0, .02, 2), p => shade(ink, .06), [0, .26, 0], [.03, Math.PI / 4, .02], cloth).add(box(.92, .012, .92, .005), '#453f7a', [0, .286, 0], [.03, Math.PI / 4, .02], cloth).add(ball(.045, .025, .045, 12), '#ffd77a', [0, .3, 0], null, brass);
    k.add(rod([[0, .3, 0], [-.2, .305, -.2], [-.42, .292, -.42], [-.5, .25, -.5]], .012), '#ffd77a', null, null, cloth);
    const t = new Kit().add(ball(.036), '#ffcf5a', null, null, cloth).add(horn(.055, .025, .17, .008), p => (Math.sin(Math.atan2(p.x, p.z) * 9) > 0 ? '#ffd77a' : '#e8a93c'), [0, -.1, 0], null, cloth).bake(); h.string(V(-.5, .25, -.5), V(0, -1, 0), 5, .26, '#ffd77a', t);
  },
  colander(h, k) {
    k.add(dome(.47, .43, .47, 40), '#8fd3dc', null, null, glaze).add(ring(.47, .032, 40), '#fff3e0', [0, .01, 0], [Math.PI / 2, 0, 0], glaze).add(turned([[.2, .4], [.2, .47], [.17, .47], [.16, .4]], 26), '#fff3e0', null, null, glaze); lid(k, '#3f7f92', .45);
    for (const [e, n] of [[.28, 16], [.55, 13], [.84, 9]]) spin(n, (a, i) => { const b = a + e * 2, r = Math.cos(e), y = Math.sin(e), nv = V(Math.sin(b) * r / .47, y / .43, Math.cos(b) * r / .47).normalize(); k.add(ball(.026, .007, .026, 10), '#1f3350', [Math.sin(b) * r * .473, y * .433, Math.cos(b) * r * .473], new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), nv)); });
    for (const s of [-1, 1]) k.add(rod([[s * .46, .03, -.1], [s * .62, .05, -.08], [s * .64, .05, .08], [s * .46, .03, .1]], .026), '#fff3e0', null, null, glaze);
    // somebody forgot to finish draining
    const pasta = (a, l) => h.string(V(Math.sin(a) * .475, .09, Math.cos(a) * .475), V(Math.sin(a) * .3, -1, Math.cos(a) * .3), 6, l, '#ffe3a0', null, .017); pasta(2.6, .5); pasta(3.3, .62); pasta(3.9, .44); pasta(.9, .3);
    k.add(rod([[-.1, .42, .05], [.1, .5, .1], [.13, .47, -.1], [-.08, .52, -.08], [-.12, .47, .08], [.05, .53, .06], [.1, .48, 0]], .017, { rings: 40 }), '#ffe3a0', null, null, glaze).add(ball(.095, .085, .095, 16), '#8a4527', [0, .56, 0], null, crumb).add(ball(.06, .03, .06, 12), '#d8402f', [.01, .63, 0], null, glaze);
  },
  teacosy(h, k) {
    const knit = (p, base) => { const a = Math.atan2(p.x, p.z), rib = Math.cos(a * 14); return shade(base, rib * .09 - .03); };
    k.add(wrap((v, a, p) => { const e = v * Math.PI / 2, r = Math.cos(e) * (.47 + .018 * Math.cos(a * 14)) * (1 + .06 * Math.sin(e * 2)); p.set(Math.sin(a) * r, Math.sin(e) * .5, Math.cos(a) * r); }, 112, 26), p => knit(p, ['#4aa7a0', '#fff0d2', '#e2795b', '#4aa7a0', '#ffd077', '#4aa7a0'][Math.min(5, Math.floor(p.y / .5 * 6))]), null, null, cloth);
    k.add(wrap((v, a, p) => { const t = v * TAU, r = .055 + .01 * Math.cos(a * 28); p.set(Math.sin(a) * (.455 + Math.cos(t) * r), Math.sin(t) * r + .02, Math.cos(a) * (.455 + Math.cos(t) * r)); }, 112, 10), '#fff0d2', null, null, cloth);
    k.add(warp(ball(.13, .12, .13, 22), p => p.multiplyScalar(1 + .1 * Math.sin(p.x * 55) * Math.sin(p.y * 55 + 1) * Math.sin(p.z * 55))), '#e2795b', [0, .58, 0], null, cloth);
    k.add(rod([[.42, .13, 0], [.58, .18, 0], [.67, .32, 0], [.76, .39, 0]], t => { const r = .085 - .042 * t; return [r, r]; }, { rings: 14, sides: 14 }), '#fbf6ec', null, null, glaze).add(can(.03, .015, .004), '#5b3a22', [.77, .4, 0], [0, 0, -.7]);
    k.add(rod([[-.42, .32, 0], [-.62, .36, 0], [-.68, .22, 0], [-.56, .09, 0], [-.42, .1, 0]], .035), '#fbf6ec', null, null, glaze);
  },
  cake(h, k) {
    k.add(turned([[0, -.02], [.5, -.02], [.56, .02], [.55, .035], [.46, .02], [0, .02]], 40), p => (Math.hypot(p.x, p.z) > .52 ? '#e2b04a' : '#fbf6ec'), null, null, glaze);
    const tier = (y, r, hgt, cake, ice) => { k.add(can(r, hgt, .03), cake, [0, y + hgt / 2, 0], null, crumb).add(wrap((v, a, p) => { const drip = .4 + .32 * Math.max(0, Math.sin(a * 7)) ** 2 + .12 * Math.sin(a * 3 + 1), e = v * 1.5; if (v < .5) { p.set(Math.sin(a) * (r + .016), y + hgt * (1 - drip * (1 - v * 2)), Math.cos(a) * (r + .016)); } else { const q = (v - .5) * 2; p.set(Math.sin(a) * (r + .016) * (1 - q), y + hgt + .02 * Math.sin(Math.min(1, q * 4) * 1.57), Math.cos(a) * (r + .016) * (1 - q)); } }, 84, 16), ice, null, null, glaze); };
    tier(.02, .43, .26, '#f0c27c', '#f9a8c2'); tier(.28, .29, .2, '#f0c27c', '#fff6e8');
    spin(12, a => k.add(ball(.036, .032, .036, 10), '#fff6e8', [Math.sin(a) * .36, .305, Math.cos(a) * .36], null, glaze)); spin(5, a => k.add(ball(.04), '#d22f45', [Math.sin(a + .4) * .24, .52, Math.cos(a + .4) * .24], null, glaze));
    for (let i = 0; i < 34; i++) { const a = i * 2.39, y = .09 + (i * .31 % 1) * .14; k.add(pill(.007, .024, 5), ['#5fb3d9', '#ffcf5a', '#7fd39a', '#b48cf0'][i % 4], [Math.sin(a) * .45, y + .08, Math.cos(a) * .45], [0, a, i]); }
    const flames = []; [[0, 0], [.13, 0], [-.07, .11], [-.07, -.11]].forEach(([x, z], i) => { const c = ['#5fb3d9', '#ff9a5a', '#7fd39a', '#b48cf0'][i]; k.add(turned([[.022, .48], [.022, .7], [.012, .71], [0, .71]], 12, 12), p => (Math.sin(p.y * 90 + Math.atan2(p.x, p.z)) > 0 ? c : '#fff6e8'), [x, 0, z]); const f = new Kit().add(turned([[0, 0], [.024, .03], [.026, .055], [.012, .1], [0, .13]], 12), p => (p.y < .05 ? '#ffd45e' : '#ff9a3c'), null, null, glow).bake(); f.position.set(x, .715, z); h.root.add(f); flames.push(f); });
    h.update = (dt, s) => flames.forEach((f, i) => { const n = Math.sin(s.time * 17 + i * 2) * .12 + Math.sin(s.time * 29 + i * 5) * .08; f.scale.set(1 - n * .5, 1 + n + clamp(s.speed / 14) * .2, 1 - n * .5); f.rotation.set(clamp(-s.wind.z * .06, -1, 1), 0, clamp(-s.wind.x * -.06, -1, 1)); });
  },
  toast(h, k) {
    const slices = [], slice = i => { const s = new THREE.Shape(), w = .4, d = .36; s.moveTo(-w + .06, -d); s.lineTo(w - .06, -d); s.quadraticCurveTo(w, -d, w, -d + .07); s.lineTo(w * .95, .08); s.bezierCurveTo(w * 1.22, .14, w * 1.15, .42, w * .6, .42); s.lineTo(-w * .6, .42); s.bezierCurveTo(-w * 1.15, .42, -w * 1.22, .14, -w * .95, .08); s.lineTo(-w, -d + .07); s.quadraticCurveTo(-w, -d, -w + .06, -d); const T = new Kit(), geo = (k2, depth) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -depth / 2); g.scale(k2, k2, 1); g.rotateX(-Math.PI / 2); return g; }; T.add(geo(1, .07), '#d08a44', null, null, crumb).add(geo(.88, .084), i % 2 ? '#ffd394' : '#ffdca4', null, null, crumb); return T; };
    for (let i = 0; i < 4; i++) { const T = slice(i); if (i === 1) T.add(wrap((v, a, p) => { const r = (.36 + .06 * Math.sin(a * 4) + .03 * Math.sin(a * 7)) * Math.sin(v * Math.PI); p.set(Math.sin(a) * r, .07 - Math.cos(v * Math.PI) * .02 - Math.max(0, r - .36) * .9, Math.cos(a) * r); }, 48, 12), '#c22a4d', null, null, glaze); if (i === 3) T.add(box(.2, .07, .17, .025), '#ffe27a', [.02, .11, 0], [0, .4, .05], glaze).add(warp(ball(.2, .02, .17, 22), p => { const a = Math.atan2(p.x, p.z); p.x *= 1 + .2 * Math.sin(a * 3); p.z *= 1 + .2 * Math.cos(a * 4); }), '#ffd65c', [.03, .068, 0], null, glaze); const g = T.bake(); g.position.y = .06 + i * .125; g.userData.y = [.1, 1.0, -.35, .5][i]; g.rotation.y = g.userData.y; slices.push(g); h.root.add(g); }
    h.update = (dt, s) => slices.forEach((g, i) => { const e = i * i * .035; g.position.x = clamp(-s.tilt.z * e * 9, -.2, .2) + Math.sin(i * 2) * .025; g.position.z = clamp(s.tilt.x * e * 9, -.2, .2); g.position.y = .06 + i * (.125 + Math.max(0, s.bounce) * .35); g.rotation.z = Math.sin(s.time * 2 + i) * .015; });
  },
  lampshade(h, k) {
    k.add(wrap((v, a, p) => { const r = lerp(.58, .3, Math.pow(v, .8)) + .014 * Math.cos(a * 26); p.set(Math.sin(a) * r, -.04 + v * .56, Math.cos(a) * r); }, 130, 12), p => (Math.cos(Math.atan2(p.x, p.z) * 26) > 0 ? '#ffcf8f' : '#f0a56a'), null, null, cloth);
    k.add(ring(.585, .024, 44), '#b1455f', [0, -.035, 0], [Math.PI / 2, 0, 0], cloth).add(ring(.31, .02, 34), '#b1455f', [0, .52, 0], [Math.PI / 2, 0, 0], cloth).add(can(.3, .02, .008), '#ffe9b8', [0, .5, 0], null, glow).add(can(.56, .012, .004), '#ffdf9c', [0, 0, 0], null, glow).add(can(.03, .1, .01), '#ffd77a', [0, .56, 0], null, brass).add(ball(.05, .06, .05, 14), '#ffd77a', [0, .64, 0], null, brass);
    spin(36, (a, i) => k.add(horn(.02, .008, .085, .004), i % 2 ? '#ffd77a' : '#b1455f', [Math.sin(a) * .59, -.095, Math.cos(a) * .59], null, cloth).add(ball(.017), '#ffd77a', [Math.sin(a) * .59, -.05, Math.cos(a) * .59], null, cloth));
    h.string(V(-.36, -.04, -.36), V(0, -1, 0), 6, .34, '#ffd77a', new Kit().add(ball(.036, .045, .036, 12), '#fff3da', null, null, glaze).bake(), .009);
  },
  jelly(h, k) {
    k.add(turned([[0, -.03], [.48, -.03], [.56, .015], [.55, .03], [.44, .01], [0, .01]], 40), '#fbf6ec', null, null, glaze); const J = new Kit();
    const bump = (v, a, p, y0, r0, r1, hh, n) => { const e = v * Math.PI / 2, r = lerp(r0, r1, v) * (1 + .055 * Math.abs(Math.cos(a * n / 2))) * Math.pow(Math.cos(e), .22); p.set(Math.sin(a) * r, y0 + hh * Math.sin(e), Math.cos(a) * r); };
    J.add(wrap((v, a, p) => bump(v, a, p, 0, .43, .36, .32, 12), 96, 18), '#f0436f', null, null, { mat: 'jelly' }).add(wrap((v, a, p) => bump(v, a, p, .29, .3, .24, .24, 9), 90, 16), '#ff7f50', null, null, { mat: 'jelly' });
    J.add(turned([[0, .5], [.13, .52], [.15, .56], [.09, .6], [.1, .63], [.04, .68], [0, .7]], 20), '#fff8ea', null, null, glaze).add(ball(.055), '#c91f3c', [0, .71, 0], null, glaze).add(rod([[0, .75, 0], [.03, .81, 0], [.08, .84, 0]], .007), '#4f8a42');
    for (const [a, r, y, c] of [[.5, .25, .12, '#ffd34d'], [2, .27, .2, '#9be06a'], [3.6, .25, .1, '#ffd34d'], [5, .24, .17, '#7a5fd0'], [2.8, .15, .38, '#9be06a'], [.2, .15, .4, '#ffd34d']]) J.add(ball(.052), c, [Math.sin(a) * r, y, Math.cos(a) * r], null, glaze);
    const j = J.bake(); j.position.y = .02; h.root.add(j); h.update = (dt, s) => { const w = Math.sin(s.time * 13) * .012 + s.bounce * 1.5; j.scale.set(1 - w * .55, 1 + w, 1 - w * .55); j.rotation.set(s.tilt.x * 1.5, 0, s.tilt.z * 1.5); };
  },
  cutlery(h, k) {
    k.add(turned([[.42, -.04], [.45, -.03], [.44, .04], [.45, .12], [.43, .135], [.41, .12], [.41, -.03]], 48), '#ffcb52', null, null, brass); lid(k, '#8c2f50', .41); k.add(dome(.4, .2, .4, 30), '#a8365c', [0, .05, 0], null, cloth);
    spin(10, (a, i) => { const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], rot = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), .16)), s = '#e8edf5', part = (g, x, y, z = 0, c = s, m = metal) => { const p = V(x, y, z).applyQuaternion(rot); k.add(g, c, [Math.sin(a) * .43 + p.x, .1 + p.y, Math.cos(a) * .43 + p.z], rot, m); };
      part(turned([[.02, -.02], [.014, .1], [.012, .22], [.018, .28], [0, .29]], 10), 0, 0); if (i % 3 === 0) { part(ball(.07, .1, .022, 16), 0, .37); } else if (i % 3 === 1) { part(ball(.055, .045, .016, 14), 0, .3); for (const x of [-.04, 0, .04]) part(pill(.01, .12, 6), x, .4); } else { part(warp(ball(.036, .16, .01, 14), p => { if (p.x < 0) p.x *= .3; }), 0, .4); }
      k.add(ball(.036, .036, .022, 12), ['#e0486a', '#3fc7b4', '#8f7bff'][i % 3], at(.455, .045), [0, a, 0], glaze); });
  },
  school(h, k) {
    const wall = '#b9a7e6', roof = '#c23f6d', win = new Kit(), stone = (g, p, r) => k.add(g, c => shade(wall, (Math.sin(Math.floor(c.y * 26) * 4 + Math.floor(Math.atan2(c.x, c.z) * 5) * 2.4) * .1)), p, r);
    k.add(turned([[0, -.03], [.42, -.03], [.52, .01], [.47, .06], [0, .08]], 34), '#5fae6a').add(turned([[0, -.14], [.3, -.1], [.44, -.02], [0, 0]], 24), '#8a5f4a');
    stone(box(.5, .3, .3, .015), [0, .2, 0]); k.add(rod([[-.27, .37, 0], [.27, .37, 0]], 1e-3), roof); const gable = new THREE.CylinderGeometry(.21, .21, .54, 3, 1).rotateY(Math.PI).rotateZ(Math.PI / 2).toNonIndexed(); gable.computeVertexNormals(); k.add(gable.rotateX(Math.PI / 2 * 0), roof, [0, .42, 0], [0, 0, 0], glaze);
    for (const [x, z, r, hh] of [[-.3, .1, .09, .46], [.3, .1, .09, .4], [.05, -.16, .11, .62]]) { stone(can(r, hh, .01), [x, .04 + hh / 2, z]); k.add(horn(r * 1.4, .004, r * 2.7, .004), roof, [x, .04 + hh + r * 1.3, z], null, glaze).add(ball(.018), '#ffd77a', [x, .05 + hh + r * 2.72, z], null, brass); for (const [q, y] of [[0, .6], [1.6, .75], [3.1, .55], [3.6, .8], [-1.6, .5]]) win.add(pill(r * .24, r * .32, 6), '#ffd873', [x + Math.sin(q) * r * .93, .04 + hh * y, z + Math.cos(q) * r * .93], null, glow); }
    for (const x of [-.15, .15]) for (const y of [.14, .25]) for (const s of [-1, 1]) win.add(box(.055, .07, .02, .008), '#ffd873', [x, y, s * .148], null, glow);
    k.add(box(.1, .14, .03, .02), '#6b3d2e', [0, .13, .15]).add(can(.055, .02, .006), '#fff6e4', [0, .29, .152], [Math.PI / 2, 0, 0]).add(box(.006, .035, .008, .002), '#2a1b38', [0, .305, .166]).add(box(.024, .006, .008, .002), '#2a1b38', [.01, .29, .166]);
    for (const [a, r, s] of [[.9, .4, .07], [2.2, .4, .09], [3.9, .4, .075], [5.4, .41, .06]]) k.add(ball(s, s * 1.2, s, 12), '#3f9458', [Math.sin(a) * r, .06 + s, Math.cos(a) * r]); win.bake(h.root);
    const flag = new Kit().add(box(.13, .07, .006, .002), '#ffcf5a', [.065, 0, 0], null, cloth).bake(); flag.position.set(.05, 1.03, -.16); k.add(can(.007, .16, .002), '#ffd77a', [.05, 1.0, -.16], null, brass); h.root.add(flag); h.update = (dt, s) => { flag.rotation.y = Math.atan2(-s.wind.z, s.wind.x + .4) + Math.sin(s.time * 7) * .3; };
  },
  goose(h, k) {
    // nest
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .36 + (i % 4) * .03, y = .0 + (i % 5) * .024; k.add(rod([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a + .5) * (r + .035), y + .03, Math.cos(a + .5) * (r + .035)], [Math.sin(a + 1) * r, y, Math.cos(a + 1) * r]], .017, { rings: 6, sides: 5 }), ['#d9a95c', '#b98343', '#ecc781'][i % 3]); } lid(k, '#a8743c', .38);
    const w = '#fbf7f0'; k.add(warp(ball(.33, .27, .4, 26), p => { if (p.z < 0) p.y += p.z * p.z * .9; }), p => shade(w, -.05 * clamp(-p.y * 4)), [0, .25, -.02]).add(horn(.1, .02, .2, .02), '#e4dcec', [0, .42, -.44], [-1.0, 0, 0]); for (const s of [-1, 1]) k.add(warp(ball(.06, .17, .28, 18), p => { p.y -= p.z * p.z * 1.2; }), p => shade('#e9e2f0', -.12 * clamp(-p.z * 4)), [s * .3, .28, -.05], [.2, 0, s * .15]);
    const hd = new Kit().add(ball(.12, .115, .13, 20), w, [0, .3, .02]).add(rod([[0, -.1, -.02], [0, .05, .03], [0, .18, .0], [0, .3, .02]], t => [.1 - t * .025, .1 - t * .025], { sides: 14 }), w).add(warp(ball(.06, .03, .12, 14), p => { p.y -= Math.max(0, p.z) * .15; }), '#f08a2c', [0, .29, .17], null, glaze); for (const s of [-1, 1]) hd.add(ball(.024, .032, .014, 10), '#20152e', [s * .1, .33, .085], [0, s * 1.1, 0], glaze).add(ball(.007), '#ffffff', [s * .112, .343, .098], null, glow);
    hd.add(turned([[.08, .39], [.085, .4], [.06, .47], [.02, .56], [0, .57]], 16), p => (Math.floor(p.y * 26) % 2 ? '#fbe3a6' : '#f0a437'), null, null, cloth).add(ring(.08, .022, 18), '#fff3da', [0, .4, 0], [Math.PI / 2, 0, 0], cloth).add(ball(.03), '#fff3da', [0, .59, 0], null, cloth); // its own nightcap, naturally
    const neck = hd.bake(); neck.position.set(0, .42, .24); h.root.add(neck); let turn = 0; h.update = (dt, s) => { const q = Math.floor(s.time / 1.7), want = [0, .9, -.6, 2.6, -1.2, .3, -2.4][q % 7]; turn += (want - turn) * (1 - Math.exp(-9 * dt)); neck.rotation.set(-s.tilt.x + Math.max(0, Math.sin(s.time * 1.7)) * .06, turn, -s.tilt.z); neck.scale.y = 1 + s.bounce * .6; };
  },
};

// Some hats perch on top of the head rather than fitting round it.
const UP = { teacup: .13, friedegg: .1, lampshade: .05, toast: .04, cutlery: .03, goose: .04, jelly: .05, school: .06 };

// Returns { root, loose, update(dt, state), step(dt, matrix, env, k) }. Loose meshes (tails, tassels) go wherever the
// matrix leads: add them to the hat's owner, or call show() to hang them on the hat itself for a shop window.
export function makeHat(id = 'nightcap') {
  const h = { id, root: new THREE.Group(), loose: [], update() {} }, k = new Kit();
  // Hangs a string with something on the end of it.
  h.string = (at, dir, n, len, color, end, r = .008) => { const s = strand(at, dir.normalize(), n, len, { k: 6, drag: 2.5, g: 18 }), line = new Noodle({ rings: n * 3, sides: 6, r, color }), m = line.mesh('toy'); h.loose.push({ meshes: end ? [m, end] : [m], soft: s, draw(M4, k2) { line.bend(s.points, V(1, 0, 0), k2); if (end) { const p = s.points, a = p[n - 1], b = p[n - 2]; end.position.copy(a); end.quaternion.setFromUnitVectors(V(0, -1, 0), V().copy(a).sub(b).normalize()); end.scale.setScalar(k2); } } }); };
  (make[id] || make.nightcap)(h, k); k.bake(h.root); h.up = UP[id] || 0;
  h.step = (dt, M4, env, k2 = 1) => { for (const l of h.loose) { l.soft.step(dt, M4, env); l.draw(M4, k2); } };
  h.show = () => { for (const l of h.loose) h.root.add(...l.meshes); return h; };
  return h;
}
