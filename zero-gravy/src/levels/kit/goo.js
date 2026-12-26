// Sticky and wobbly things for the pantry: jam that holds your feet, and glass jars.
import * as THREE from '../../../vendor/three.module.min.js';
const V = () => new THREE.Vector3(), at = V();

// Jam: puddle(body, pos, r, up) makes a patch that slows walking and weakens jumps.
export function jam(L) {
  const { G, S } = L; let stuck = 0;
  L.every(dt => {
    const p = G.p, on = p.grounded && p.ground?.surface?.jam; if (on) { p.speedK = .42; stuck = .12; if (p.vel.lengthSq() > 4 && Math.random() < 9 * dt) G.fx.trail(at.copy(p.pos), '#ff5a78', .5); }
    else if (stuck > 0 && (stuck -= dt) <= 0) p.speedK = 1;
  });
  L.actor(() => G.on('jump', () => { if (stuck > 0) { G.p.setClimb(G.p.climb() * .68); G.p.jumping = false; } }));
  return {
    puddle(body, pos, r, up = 1, color = '#c81e3a') { body.add(S.cyl(r, .22, .1), { pos: [pos[0], pos[1] + up * .06, pos[2]], color, mat: 'jelly', shadow: false, surface: { jam: true, tag: 'unsafe' } }); },
    slab(body, pos, size, color = '#c81e3a', surface = {}) { body.add(S.box(...size, .1), { pos, color, mat: 'jelly', shadow: false, surface: { jam: true, tag: 'unsafe', ...surface } }); },
  };
}

// A glass jar big enough to stand in. pos: middle of its closed end. open: 1 stands on its base, -1 hangs mouth down.
// Inner radius r, inner height h.
export function jar(L, body, pos, r, h, open = 1, o = {}) {
  const { S } = L, t = .3, tint = o.color || '#c8f0e4', [x, y, z] = pos, Y = k => y + open * k;
  body.add(S.pipe(r, h + t, t), { pos: [x, Y((h + t) / 2), z], color: tint, mat: 'glass', cam: false });
  body.add(S.cyl(r + t, t, .1), { pos: [x, Y(t / 2), z], color: o.base || tint, mat: o.base ? 'metal' : 'glass', cam: false });
  body.deco(S.torus(r + t * .6, .24), { pos: [x, Y(h + t), z], color: '#eafff6', mat: 'glaze' }); body.deco(S.torus(r + t, .16), { pos: [x, Y(h * .86), z], color: '#eafff6', mat: 'glaze' });
}
