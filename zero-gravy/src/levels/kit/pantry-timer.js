// The giant egg timer. It hangs in the middle of a round room and decides which way is down for all of it.
// Turn it over and the room's gravity goes round with it, while its sand (being pantry sand) falls up.
//   const t = eggTimer(L, { at: [x, y, z] of the room's middle, R: room radius, len: room length, z: where the timer hangs });
import * as THREE from '../../../vendor/three.module.min.js';
import { Switch } from '../../game/things.js';
const smooth = k => k * k * (3 - 2 * k);

export function eggTimer(L, o) {
  const { S, G } = L, [cx, cy, cz] = o.at, R = o.R, SECS = 2.6; let half = 0, from = 0, t = 1, warm = 0; // half: how many half turns so far
  const body = L.body({ pos: [cx, cy, o.z], name: 'egg timer', update: (b, time, dt) => { if (t < 1) { t = Math.min(1, t + dt / SECS); if (t === 1) { warm = half === 1 ? 5 : 3; G.emit('land'); G.cam.shake(.3); } } else warm -= dt; b.group.rotation.z = Math.PI * (from + (half - from) * smooth(t)); } });
  // The volume lies on its side, so its own +Z is the timer's downward.
  body.gravity({ kind: 'dir', dir: [0, 0, 1], shape: S.cyl(R + .4, o.len), rot: [Math.PI / 2, 0, 0], pos: [0, 0, cz - o.z], priority: 2 });
  const H = 13.2, brass = '#e8b04a', wood = '#8a4a2a';
  for (const s of [1, -1]) {
    body.add(S.cyl(5.6, 1.1, .3), { pos: [0, s * (H - .6), 0], color: wood, mat: 'wood', cam: false }); body.deco(S.torus(5.6, .3), { pos: [0, s * (H - .6), 0], color: brass, mat: 'brass' });
    body.add(S.egg(4.3, 5.4), { pos: [0, s * 6.1, 0], color: '#d8fff0', mat: 'glass', cam: false }); body.deco(S.torus(1.3, .3), { pos: [0, s * 1, 0], color: brass, mat: 'brass' });
    L.actor(() => { const pos = body.toWorld([0, s * H, 0]), up = new THREE.Vector3(0, s, 0); G.add(new Switch(G, { pos, up, body, onHit: turn })); });
  }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; body.add(S.cyl(.32, H * 2 - 1.6), { pos: [Math.cos(a) * 4.9, 0, Math.sin(a) * 4.9], color: brass, mat: 'brass', cam: false }); }
  // What is left in each bulb. The heaps swap over as the sand runs.
  const heaps = [1, -1].map(s => { const b = L.body({ parent: body, pos: [0, s * 6.1, 0] }); b.deco(S.egg(3.5, 4.4), { color: '#f2c66a', mat: 'crumb' }); return { b, s, k: s > 0 ? 1 : .2 }; });

  function turn() { if (t < 1) return false; from = half; half++; t = 0; G.emit('fold', body.group.position); G.cam.shake(.4); state.onTurn?.(half); return true; }
  const state = {
    body, turn, get half() { return half; }, get turning() { return t < 1; }, get running() { return t >= 1 && warm <= 0; },
    // Which way sand is falling in the world right now: +1 up, -1 down.
    get sand() { return half % 2 ? -1 : 1; },
    // A cake of sand that always falls the wrong way. While the room is turning it
    // tumbles to the new floor, so one ring of the bell is always enough to catch it there.
    cake(x, z, r, speed, c = {}) {
      const top = Math.sqrt(R * R - x * x) + .15; // sunk into the planks, so that it is a step and not a wall
      let y = top;
      const b = L.body({ pos: [cx + x, cy + y, z], name: 'sand', update: (B, time, dt) => { if (t < 1) { const d = -state.sand * top - y; y += Math.sign(d) * Math.min(Math.abs(d), 15 * dt); } else if (state.running) { const goal = state.sand * top, d = goal - y; y += Math.sign(d) * Math.min(Math.abs(d), speed * dt); if (Math.abs(d) > .1 && Math.random() < 14 * dt) G.fx.trail(tmp.set(cx + x + (Math.random() - .5) * r * 2, cy + y - state.sand * .6, z + (Math.random() - .5) * r * 2), '#ffd98a', .5); } B.group.position.y = cy + y; } });
      b.add(S.cyl(r, 1, .25), { color: c.color || '#f2c66a', mat: 'crumb', cam: false }); b.deco(S.torus(r * .98, .14), { color: '#c98a3a', mat: 'crumb' }); return b;
    },
  };
  L.every(dt => { if (state.running) for (const h of heaps) h.k += ((h.s === (half % 2 ? -1 : 1) ? 1 : .22) - h.k) * (1 - Math.exp(-.35 * dt)); for (const h of heaps) { h.b.group.scale.setScalar(h.k); } if (state.running && Math.random() < 30 * dt) G.fx.trail(tmp.set(cx, cy + (Math.random() - .5) * 5, o.z), '#ffe2a0', .5); });
  return state;
}
const tmp = new THREE.Vector3();
