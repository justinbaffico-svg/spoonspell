// The serving hatches of the Refectory: a door on a plate, a little turning model of the level it leads to,
// the ladles won there, and how many ladles it wants before it opens.
import * as THREE from '../../../vendor/three.module.min.js';
import { Door } from '../../game/things.js';
import { ladleModel, sign, beam } from '../../game/parts.js';
import { LEVELS } from '../index.js';
const { sin, cos, PI } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);

export const COLORS = { breakfast: '#e8923c', quad: '#4f9a6a', stairs: '#6a62c8', spin: '#2f9fb8', soup: '#d8493a', pantry: '#c8508a', drawer: '#8796b8', gravy: '#8a4a26' };
export const won = save => LEVELS.reduce((n, l) => n + (l.hub || l.hidden ? 0 : (save.levels[l.id] || []).filter(Boolean).length), 0);

// spot: where it stands (world), up, fwd: the way its front faces. total: ladles won so far.
export function hatch(L, id, spot, up, fwd, total) {
  const G = L.G, meta = LEVELS.find(l => l.id === id), open = total >= meta.need, short = meta.need - total, got = G.save.levels[id] || [], q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(fwd), up, fwd)), place = (x, y, z) => V(x, y, z).applyQuaternion(q).add(spot);
  const h = { id, open, spot, up, fwd, meta };
  L.actor(() => {
    const door = h.actor = G.add(new Door(G, { id, pos: spot, up, fwd: fwd.toArray(), color: open ? COLORS[id] : '#6f6880', locked: () => (open ? false : `This hatch wants ${meta.need} ladles. You have ${total}.`) }));
    const row = new THREE.Group(); door.root.add(row);
    // A shaft of light marks the hatch to try next: the first open one that has not been finished.
    const next = LEVELS.find(l => !l.hub && !l.hidden && l.need <= total && !G.save.levels[l.id]?.[0]); if (next?.id === id) door.root.add(beam('#9ff5e6', 13, 1.5)); // the same mint light that means "this way" inside the levels
    // Open: the three ladles to be won inside, golden when they are yours. Shut: how many are wanted.
    if (open) for (let i = 0; i < 3; i++) { const m = ladleModel(false); m.scale.setScalar(.34); m.position.set((i - 1) * .75, 4.75, .1); m.rotation.y = .3; if (!got[i]) m.traverse(o => { if (o.isMesh) o.material = GHOST; }); row.add(m); }
    else { const card = sign(`Needs ${meta.need} ladles`, '#ffe9b0', '#5a3a4a'); card.position.set(0, 1.75, .3); card.scale.setScalar(.72); row.add(card); const more = sign(`${short} to go`, '#ffffff', '#8a4a4a'); more.position.set(0, 1.2, .32); more.scale.setScalar(.5); row.add(more); }
  });
  // The diorama turns above the hatch; asleep and small until the hatch is open.
  const centre = place(0, open ? 7 : 6.2, 0), size = open ? 1.15 : .9, d = L.body({ name: 'diorama ' + id, pos: centre, rot: q, scale: size, update: (b, t) => { b.group.quaternion.copy(q).multiply(TURN.setFromAxisAngle(Y, t * (open ? .45 : .08))); b.group.position.copy(centre).addScaledVector(up, sin(t * 1.1 + meta.need) * .15); } });
  DIORAMAS[id]?.(L, d); if (open) G.view.lamps?.add({ pos: place(0, 5.6, 1.2), color: COLORS[id], radius: 9, power: .8, halo: .3 });
  return h;
}
const Y = V(0, 1, 0), TURN = new THREE.Quaternion(), GHOST = new THREE.MeshStandardMaterial({ color: '#4a4168', roughness: .9, transparent: true, opacity: .55 });

// Each about 2.4 m across, built from the same pieces as the level itself.
const DIORAMAS = {
  breakfast(L, b) {
    const { S } = L; for (let i = 0; i < 3; i++) b.deco(S.cyl(.62, .2, .09), { pos: [0, -.25 + i * .2, 0], color: i % 2 ? '#d2934a' : '#e8b56a', mat: 'crumb' }); b.deco(S.box(.34, .12, .34, .05), { pos: [0, .3, 0], color: '#ffe27a', mat: 'glaze' });
    b.deco(S.torus(.3, .13), { pos: [1.15, .2, .2], rot: [.9, 0, .3], color: '#ff7fb0', mat: 'glaze' }); L.set('friedegg', b, { pos: [-1, -.1, .5], scale: .34, solid: false }); L.set('teapot', b, { pos: [.1, -.2, -1.15], scale: .3, solid: false }); b.deco(S.sphere(.14), { pos: [-.7, .6, -.6], color: '#ffcf3f' });
  },
  quad(L, b) {
    const { S } = L; for (let k = 0; k < 3; k++) { const a = k * 1.25 - 1.25, at = (x, y, z) => [x, -.35 + sin(k * .9) * .35 + y * cos(a) - z * sin(a) * .0, (k - 1) * .85]; b.deco(S.box(1.5, .08, .84, .03), { pos: at(0, 0, 0), rot: [-k * .45 + .45, 0, 0], color: '#7fae6a' }); for (const s of [-1, 1]) L.set('house', b, { pos: at(s * .52, .04, 0), scale: .2, solid: false, seed: k * 2 + s }); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { b.deco(S.box(.42, .5 + k % 2 * .2, .5, .04), { pos: [s * .5, -.02 + sin(k * .9) * .35, (k - 1) * .85], rot: [-k * .45 + .45, 0, 0], color: ['#c8705a', '#e0b27a', '#a8608a'][(k + (s > 0)) % 3] }); b.deco(S.cone(.36, .02, .34, .02), { pos: [s * .5, .42 + sin(k * .9) * .35, (k - 1) * .85], rot: [-k * .45 + .45, .78, 0], color: '#4f5f8a' }); }
  },
  stairs(L, b) { const { S } = L; for (let side = 0; side < 4; side++) for (let i = 0; i < 5; i++) { const a = side * PI / 2, x = -.8 + i * .32, y = -.5 + ((side * 5 + i) % 10) * .1, p = V(x, y, .8).applyAxisAngle(Y, a); b.deco(S.box(.34, .12, .5, .03), { pos: p, rot: [0, a, 0], color: ['#8f86e0', '#c9c2ff', '#6a62c8', '#e0a05a'][side] }); b.deco(S.box(.3, .6, .06, .02), { pos: p.clone().multiplyScalar(.82).setY(y - .25), rot: [0, a, 0], color: '#f0e6d0' }); } b.deco(S.box(.36, .62, .06, .04), { pos: [0, .25, 0], color: '#c8536b' }); },
  spin(L, b) { const { S } = L; b.deco(S.pipe(.85, 1, .12), { rot: [PI / 2, 0, 0], color: '#dfe8f2', mat: 'metal' }); b.deco(S.torus(.95, .1), { pos: [0, 0, .5], rot: [PI / 2, 0, 0], color: '#2f9fb8', mat: 'glaze' }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.deco(S.box(.3, .06, .8, .02), { pos: [sin(a) * .78, cos(a) * .78, 0], rot: [0, 0, -a], color: i % 2 ? '#7fd0c4' : '#fff2da' }); } for (let i = 0; i < 9; i++) b.deco(S.sphere(.08 + (i % 3) * .05), { pos: [sin(i * 2.4) * .5, cos(i * 2.4) * .5, .1 * (i % 4)], color: '#dff6ff', mat: 'glaze' }); },
  soup(L, b) { const { S } = L; [[.95, -.35, '#d8493a'], [.6, .05, '#f0a02c'], [.32, .38, '#4f9a8a']].forEach(([r, y, c]) => { b.deco(S.pipe(r * .9, r * .8, r * .1), { pos: [0, y, 0], color: c, mat: 'glaze' }); b.deco(S.cyl(r * .92, .04), { pos: [0, y + r * .18, 0], color: '#ff9a3c', mat: 'glow' }); for (const s of [-1, 1]) b.deco(S.torus(r * .16, r * .05), { pos: [s * r * 1.05, y + r * .2, 0], rot: [PI / 2, 0, 0], color: c, mat: 'glaze' }); }); },
  pantry(L, b) { const { S } = L; for (const s of [-1, 1]) { b.deco(S.box(1.9, .1, .8, .03), { pos: [0, s * .85, 0], color: '#a86c3b', mat: 'wood' }); for (let i = 0; i < 3; i++) { const c = ['#c8508a', '#4f9a6a', '#e8923c'][(i + (s > 0 ? 1 : 0)) % 3], x = (i - 1) * .58 + s * .06, h = .42 + (i % 2) * .16; b.deco(S.cyl(.22, h, .06), { pos: [x, s * (.8 - h / 2), 0], color: c, mat: 'glaze' }); b.deco(S.cyl(.2, .08, .03), { pos: [x, s * (.76 - h), 0], color: '#ffd35c', mat: 'brass' }); } } },
  drawer(L, b) { ['fork', 'knife', 'spoon', 'fork', 'knife', 'spoon', 'knife'].forEach((n, i) => { const a = i * .9; L.set(n, b, { pos: [cos(a) * .7 * (i ? 1 : 0), -1, sin(a) * .7 * (i ? 1 : 0)], turn: a, scale: .5 + (i % 3) * .14, stand: true, solid: false }); }); b.deco(L.S.cyl(1.05, .14, .06), { pos: [0, -1, 0], color: '#8a5a3a', mat: 'wood' }); },
  gravy(L, b) { const { S } = L; b.deco(S.cyl(1.1, .12, .06), { pos: [0, -.6, 0], color: '#a85a24', mat: 'gravy' }); b.deco(S.egg(.95, .42, .5), { pos: [0, -.25, 0], color: '#fff4ea', mat: 'glaze' }); b.deco(S.cone(.1, .3, .5, .05), { pos: [-1.05, .05, 0], rot: [0, 0, .9], color: '#fff4ea', mat: 'glaze' }); b.deco(S.torus(.24, .07), { pos: [1, 0, 0], rot: [PI / 2, 0, 0], color: '#fff4ea', mat: 'glaze' }); b.deco(S.cyl(.04, 1.4), { pos: [.05, .75, 0], color: '#8f5a32', mat: 'wood' }); b.deco(S.box(.04, .8, .8, .02), { pos: [.05, .85, 0], color: '#c8536b', mat: 'cloth' }); },
};
