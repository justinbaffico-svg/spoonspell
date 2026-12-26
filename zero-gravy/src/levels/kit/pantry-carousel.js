// A spice carousel: a turning drum cut into six slices, and in each slice "down" is somewhere else.
// Slices in order: 0 down (door in the rim), 1 outward, 2 up, 3 inward, 4 down, 5 up and out through the pepper hole.
import * as THREE from '../../../vendor/three.module.min.js';
import { panel, arcWall, slice } from './cut.js';
const SIX = Math.PI / 3, { cos, sin } = Math;

export function carousel(L, at, o = {}) {
  const { S } = L, R = 16, H = 12, HUB = 3.3, GAP = 4.8, speed = o.speed ?? .1; let going = false;
  const b = L.body({ pos: at, name: 'carousel', rot: [0, Math.PI / 2, 0], update: (B, t, dt) => { if (going || (going = L.G.p && L.G.p.pos.z > at[2] - R - 11)) B.group.rotation.y += speed * dt; } }); // waits with its door at the dock until somebody comes
  const on = (a, r, y) => [cos(a) * r, y, sin(a) * r];
  b.add(S.cyl(R + .5, 1, .3), { pos: [0, -.5, 0], color: '#4f3f86', mat: 'wood' });
  const hole = { x: cos(5 * SIX) * 10, y: sin(5 * SIX) * 10, r: 2.3 };
  b.add(panel({ r: R + .5 }, 1, [hole]), { pos: [0, H + .5, 0], rot: [Math.PI / 2, 0, 0], color: '#2f6f78', mat: 'wood' });
  b.add(S.cyl(HUB, H), { pos: [0, H / 2, 0], color: '#e8b04a', mat: 'brass' });
  for (const y of [0, H]) b.deco(S.torus(R + .5, .4), { pos: [0, y ? H + .5 : -.5, 0], color: '#e8b04a', mat: 'brass' });
  // Walls between slices, each with a gap in the corner where both slices' floors meet.
  const gaps = [['out', 'low'], ['out', 'high'], ['in', 'high'], ['in', 'low'], ['out', 'low'], null], L0 = HUB, L1 = R - .2, tones = ['#ff9a7a', '#ffd35c', '#a8e08a', '#8fd0f0', '#c9a6f0', '#f79ac0'];
  gaps.forEach((g, i) => {
    const a = i * SIX + SIX / 2, wall = (r0, r1, y0, y1) => b.add(S.box(r1 - r0, y1 - y0, .5, .1), { pos: on(a, (r0 + r1) / 2, (y0 + y1) / 2), rot: [0, -a, 0], color: tones[i], mat: 'glaze' });
    if (!g) return wall(L0, L1, 0, H); const out = g[0] === 'out', low = g[1] === 'low', g0 = out ? L1 - GAP : L0, g1 = out ? L1 : L0 + GAP; wall(out ? L0 : g1, out ? g0 : L1, 0, H); wall(g0, g1, low ? GAP : 0, low ? H : H - GAP);
    // A brass frame so that the way on can be seen from the far side of the slice.
    const e = out ? g0 : g1; b.deco(S.box(.35, GAP, .9, .1), { pos: on(a, e, low ? GAP / 2 : H - GAP / 2), rot: [0, -a, 0], color: '#ffcf5a', mat: 'glow' }); b.deco(S.box(GAP, .35, .9, .1), { pos: on(a, (g0 + g1) / 2, low ? GAP : H - GAP), rot: [0, -a, 0], color: '#ffcf5a', mat: 'glow' });
  });
  // The rim is glass, so from inside you can see how wrong you are.
  const door = .21, glass = (a0, a1, y0, y1) => b.add(arcWall(R - .2, y1 - y0, .4, a0, a1), { pos: [0, (y0 + y1) / 2, 0], color: '#cfeee2', mat: 'glass', cam: false });
  glass(-SIX / 2, -door, 0, H); glass(door, SIX / 2, 0, H); glass(-door, door, 5.4, H); for (let i = 1; i < 6; i++) glass(i * SIX - SIX / 2, i * SIX + SIX / 2, 0, H);
  for (const s of [-1, 1]) b.deco(S.box(.4, 5.4, .5, .12), { pos: on(s * door, R + .1, 2.7), rot: [0, -s * door, 0], color: '#ffcf5a', mat: 'glow' }); b.deco(S.box(.5, .4, 6.8, .12), { pos: on(0, R + .1, 5.4), color: '#ffcf5a', mat: 'glow' });
  for (let i = 0; i < 6; i++) b.deco(S.box(.6, H, .6, .15), { pos: on(i * SIX + SIX / 2, R, H / 2), rot: [0, -(i * SIX + SIX / 2), 0], color: '#e8b04a', mat: 'brass' });
  const dirs = [[0, -1, 0], on(SIX, 1, 0), [0, 1, 0], on(3 * SIX, -1, 0), [0, -1, 0], [0, 1, 0]];
  dirs.forEach((dir, i) => { const tall = i === 5 ? 3 : 0; b.gravity({ kind: 'dir', dir, shape: slice(i * SIX, SIX / 2, 0, R + .1, H + tall), pos: [0, (H + tall) / 2, 0], priority: 2 }); });
  // The pepper hole, with a collar. Anything that comes up it gets sneezed.
  const top = [hole.x, H + 1, hole.y]; b.deco(S.torus(hole.r + .2, .35), { pos: top, color: '#ffcf5a', mat: 'glow' });
  return { body: b, on, top, R, H, SIX };
}
