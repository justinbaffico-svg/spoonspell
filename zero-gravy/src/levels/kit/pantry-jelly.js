// A jelly that remembers the last thing that hit it: it keeps that thing's shape and that thing's bounce.
//   const j = memoryJelly(L, [x, y, z], { hang: 22 });  j.drop('sugar')  j.remember('cake')
import * as THREE from '../../../vendor/three.module.min.js';

export function memoryJelly(L, at, o = {}) {
  const { S, G } = L, hang = o.hang ?? 22, color = '#e23a5e', [x, y, z] = at;
  // shape, height of its centre, how hard it throws you (nothing for sugar: sugar is very firm)
  const FORMS = {
    dent: { shape: S.cyl(4.4, 1.2, .5), lift: .7, bounce: 13 },
    sugar: { shape: S.box(6.4, 4.4, 6.4, .7), lift: 2.2 },
    ball: { shape: S.egg(4.7, 3), lift: 1.9, bounce: 25 },
    cake: { shape: S.cyl(4.6, 1.7, .6), lift: .95, bounce: 36 },
  };
  const dish = L.body({ pos: at }); dish.add(S.cyl(5.6, .5, .2), { pos: [0, .05, 0], color: '#fff3d6', mat: 'glaze' }); dish.deco(S.torus(5.5, .28), { pos: [0, .35, 0], color: '#e8b04a', mat: 'brass' });
  let now = null, wobble = 0, time = 0;
  for (const [name, f] of Object.entries(FORMS)) {
    f.body = L.body({ pos: [x, y + .25, z], name: 'jelly ' + name });
    f.body.add(f.shape, { pos: [0, f.lift, 0], color, mat: 'jelly', cam: false, surface: { bounce: f.bounce, tag: 'unsafe', onSlam: () => { wobble = 1; } } });
  }
  function remember(name) { if (!FORMS[name]) return; now = name; wobble = 1; for (const k in FORMS) FORMS[k].body.setEnabled(k === name); }

  // The things that hang above it, waiting to make an impression.
  const drops = {
    sugar: { x: -7, make: b => { b.add(S.box(3.2, 3.2, 3.2, .3), { color: '#ffffff', mat: 'crumb', solid: false }); } },
    ball: { x: 0, make: b => { b.add(S.sphere(1.9), { color: '#7fd08a', mat: 'glaze', solid: false }); for (let i = 0; i < 3; i++) b.deco(S.torus(1.86, .16), { rot: [i * 1.05, 0, .5], color: '#fff3d6', mat: 'glaze' }); } },
    cake: { x: 7, make: b => { b.add(S.cyl(2.2, 1.5, .3), { color: '#5b2f22', mat: 'crumb', solid: false }); b.deco(S.cyl(2.3, .5, .2), { pos: [0, .75, 0], color: '#fff6e8', mat: 'glaze' }); for (let i = 0; i < 6; i++) b.deco(S.sphere(.3), { pos: [Math.cos(i * 1.05) * 1.5, 1.15, Math.sin(i * 1.05) * 1.5], color: '#e0384f', mat: 'glaze' }); } },
  };
  for (const [name, d] of Object.entries(drops)) {
    d.home = new THREE.Vector3(x + d.x, y + hang, z); d.t = -1; d.body = L.body({ pos: d.home, name: 'drop ' + name }); d.make(d.body); d.body.deco(S.cyl(.09, 12), { pos: [0, 7, 0], color: '#f3e2bd', mat: 'cloth' });
  }
  function drop(name) { const d = drops[name]; if (!d || d.t >= 0) return false; d.t = 0; G.emit('whack', d.home); return true; }

  L.every(dt => {
    time += dt; wobble *= Math.exp(-2.4 * dt); const w = Math.sin(time * 17) * wobble * .22; FORMS[now].body.group.scale.set(1 + w, 1 - w * 1.2, 1 + w);
    for (const [name, d] of Object.entries(drops)) {
      if (d.t < 0) continue; d.t += dt; const g = d.body.group, slide = Math.min(1, d.t / .7), floor = y + 3; g.position.x = d.home.x - d.x * slide * slide * (3 - 2 * slide);
      const fall = Math.max(0, d.t - .8); let h = d.home.y - 16 * fall * fall;
      if (h <= floor && !d.hit) { d.hit = true; remember(name); G.emit('bounce', d.home); G.cam.shake(.35); G.fx.burst(new THREE.Vector3(x, y + 3, z), { n: 46, speed: 9, color: ['#ff6a88', '#ffd0dc', '#ffffff'] }); }
      if (d.hit) { d.up = (d.up || 0) + dt; h = floor + Math.min(d.home.y - floor, d.up * d.up * 9); if (d.up > 1.6) { const k = Math.min(1, (d.up - 1.6) / .8); g.position.x = x + d.x * k; if (k === 1) { d.t = -1; d.hit = false; d.up = 0; } } }
      g.position.y = Math.max(floor, h);
    }
  });
  remember('dent'); wobble = 0;
  return { drop, remember, get now() { return now; } };
}
