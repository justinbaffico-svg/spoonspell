// Moving scenery for Soup Within Soup: steam that turns into clouds, bubbles, and the things that come tumbling
// past when the pots go over. None of it can hurt or block the hero.
import * as THREE from '../../../vendor/three.module.min.js';
import { Twin, smooth } from './soupbits.js';
import { POT } from './soupkitchen.js';
const a = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);

// Puffs that climb out of the pot. Upstairs they are steam, downstairs the very same puffs are weather.
export class Steam {
  constructor(L, frames, n = 6) {
    const S = L.S; this.puffs = Array.from({ length: n }, (_, i) => { const shape = [[0, 0, 0, 1.5], [1.4, .3, .3, 1.05], [-1.3, .2, -.2, 1.15], [.3, .9, -.4, .95], [2.3, -.1, 0, .6], [-2.2, -.1, .3, .65]]; const t = new Twin(L, frames, { pos: [POT.x, POT.rim, POT.z], paint: body => { for (const [x, y, z, r] of shape) body.deco(S.sphere(r), { pos: [x, y, z], color: '#fff4e2', mat: 'cloth', shadow: false }); } }); t.k = i / n; t.n = i * 2.4; t.wide = 1.5 + (i % 3) * 1.1; return t; });
  }
  update(dt, heat, rate) { for (const p of this.puffs) { p.k = (p.k + dt * .035 * rate) % 1; const k = p.k, size = heat * smooth(k * 5) * smooth((1 - k) * 3.4) * (.45 + k * .9); p.pos.set(POT.x + Math.cos(p.n + k * 2) * p.wide * (1 + k), POT.rim + 1 + k * 15, POT.z + Math.sin(p.n + k * 2) * p.wide * (.7 + k * .5)); for (const id in p.at) { const g = p.at[id].group; g.visible = size > .02; g.scale.setScalar(Math.max(.02, size)); } } }
}

// Fat bubbles that swell on the soup and pop. place(i) gives a point on the surface.
export class Bubbles {
  constructor(L, parent, n, color, place) { const g = new THREE.SphereGeometry(1, 20, 14); this.list = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .12, transparent: true, opacity: .8 })); parent.group.add(m); return { m, t: -L.rnd() * 3, size: 1 }; }); this.place = place; this.rnd = L.rnd; }
  update(dt, heat, G, near) { for (const b of this.list) { b.t += dt * (.35 + heat * .3); if (heat < .3) { b.m.visible = false; continue; } if (b.t < 0) { b.m.visible = false; continue; } if (!b.live) { b.live = true; b.size = .7 + this.rnd() * 2; b.m.position.copy(this.place(this.rnd, a)); } b.m.visible = true; const k = Math.min(1, b.t); b.m.scale.set(b.size * k, b.size * k * (.6 + k * .3), b.size * k); if (b.t >= 1) { b.live = false; b.t = -this.rnd() * 2; b.m.getWorldPosition(a); if (a.distanceTo(near) < 45) G.fx.burst(a, { color: '#c9ee7a', n: 8, speed: 4, size: .5 }); } } }
}

// Crockery and vegetables that overtake the hero on the way out. They obey the same swinging gravity.
export class Tumble {
  constructor(L, origin, names, floor) {
    this.origin = origin; this.floor = floor; this.on = false; this.list = names.map(([name, scale, r], i) => { const body = L.body({ name: 'tumble', pos: [origin.x, -400, 0], dynamic: true }); L.set(name, body, { pos: [0, -r, 0], scale, solid: false, seed: i + 1 }); return { body, r, vel: new THREE.Vector3(), wait: i * .55, axis: X }; });
  }
  start() { this.on = true; }
  stop() { this.on = false; for (const o of this.list) o.body.setEnabled(false); }
  // down: which way things fall now. hero: things start behind and to the side of the hero, never on top.
  update(dt, down, hero, rnd, G) {
    if (!this.on) return; for (const o of this.list) {
      const p = o.body.group.position; if ((o.wait -= dt) > 0) continue; if (!o.live) { o.live = true; const side = rnd() < .5 ? -1 : 1; p.set(hero.x + side * (4 + rnd() * 9), hero.y + 5 + rnd() * 5, hero.z).addScaledVector(down, -7); p.z -= 12; o.vel.set(0, 2, 11 + rnd() * 6); }
      o.vel.addScaledVector(down, 26 * dt); if (o.vel.length() > 34) o.vel.setLength(34); p.addScaledVector(o.vel, dt); const hit = this.floor(p, o.r, a); if (hit) { p.addScaledVector(a, hit); const into = o.vel.dot(a); if (into < 0) { o.vel.addScaledVector(a, -into * 1.45); if (into < -9) G.emit('land', p); } }
      const dx = p.x - hero.x; if (Math.abs(dx) < o.r + 1.6 && p.distanceTo(hero) < 9) o.vel.x += Math.sign(dx || 1) * 40 * dt; // steer round the hero
      o.body.group.rotation.x += o.vel.length() / o.r * dt * .7; o.body.group.rotation.z += dt * 1.3; if (p.distanceTo(hero) > 80 || p.y > 24) { o.live = false; o.wait = .3 + rnd(); }
    }
  }
}
