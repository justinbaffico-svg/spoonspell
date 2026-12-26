// Things that creatures throw. They fall whichever way is down where they are, show a target on the ground
// where they will land, and can be batted back at whoever threw them with a zap or a whack.
import * as THREE from '../../../vendor/three.module.min.js';
import { Actor } from '../actor.js';
import { blueprint } from './sculpt.js';
import { Target } from './marks.js';
import { bits } from './bits.js';
import { noise } from './noises.js';

const V = () => new THREE.Vector3(), a = V(), n = V(), down = V(), p0 = V(), v0 = V(), STEP = 1 / 20;
const KINDS = {
  steam: { r: .34, float: .42, colors: ['#ffffff', '#ffd9c2'], trail: '#ffe9d8', make: blueprint(b => { const j = b.joint('puff', 0, 0, 0); j.ball(['#ff9a6a', '#fff4ea'], 0, 0, 0, .62).ball('#fff4ea', .24, .12, .05, .36).ball('#ffe3cf', -.22, .06, .12, .4).ball('#fff4ea', .02, .26, -.08, .36).ball('#ffb48a', .05, -.2, .1, .4); }) },
  pepper: { r: .2, float: .5, colors: ['#4a3b3f', '#8a6f5a'], trail: '#c9a27a', make: blueprint(b => { const j = b.joint('corn', 0, 0, 0); j.ball(['#33272e', '#77604f'], 0, 0, 0, .4).ball('#93775f', .1, .12, .06, .14).ball('#211820', -.1, .05, .13, .12); }) },
  olive: { r: .3, float: .6, colors: ['#8fae3e', '#e0486a'], trail: '#cde58a', make: blueprint(b => { const j = b.joint('olive', 0, 0, 0, { mat: 'glaze' }); j.ball(['#6d8f2c', '#a9c64c'], 0, 0, 0, .56, .66, .56).ball('#e0486a', 0, .27, 0, .26, .2, .26); }) },
};

export class Shot extends Actor {
  // o: { kind, pos, vel, by: the creature that threw it, spot, spotUp: where it should land }
  constructor(G, o) {
    const K = KINDS[o.kind]; super(G, { pos: o.pos, r: K.r + .12, target: true }); this.K = K; this.vel = o.vel.clone(); this.by = o.by; this.m = K.make(); this.root.add(this.m.root); this.life = 5; this.field = null; this.fall = o.secs || 1; this.down = V().copy(o.by.up).negate(); this.lost = 0; if (o.spot) { this.mark = new Target(G); this.spot = o.spot; this.spotUp = o.spotUp; }
  }
  heart(out = V()) { return out.copy(this.pos); }
  update(dt) {
    const G = this.G, p = G.p; this.time += dt; if ((this.life -= dt) < 0) return this.burst(); const f = G.space.gravity(this.pos, down, this.field); if (f) { this.field = f; if (f.g) this.down.copy(down); this.lost = 0; } else if ((this.lost += dt) > 2) return this.remove();
    if (this.back) { const t = this.by; if (!t.dead) { t.heart(a).sub(this.pos).normalize().multiplyScalar(19); this.vel.lerp(a, 1 - Math.exp(-9 * dt)); } } else this.vel.addScaledVector(this.down, (f ? f.g : 0) * this.K.float * dt);
    this.pos.addScaledVector(this.vel, dt); const k = Math.min(1, this.time * 6); this.root.position.copy(this.pos); this.root.scale.setScalar(k * (1 + Math.sin(this.time * 19) * .07)); this.m.root.rotation.set(this.time * 5, this.time * 3, 0); if (Math.random() < dt * 22) G.fx.trail(this.pos, this.K.trail, .5); if (this.mark && !this.back) this.mark.put(this.spot, this.spotUp, .95, Math.min(1, this.time / this.fall));
    if (this.back) { for (const o of G.actors) if (o.foe && !o.dead && o.heart(a).distanceTo(this.pos) < o.r + this.r + .15) { o.hit({ at: this.pos, r: this.r, dmg: 2, dir: this.vel.clone().normalize(), force: 11, kind: 'throw', from: this }); noise(G, 'whack', this.pos); return this.burst(); } }
    else if (!p.dead && p.heart(a).distanceTo(this.pos) < this.r + .55) { p.hurt(this.pos); return this.burst(); }
    if (this.time > .15 && G.space.touch(this.pos, this.K.r * .7)) this.burst();
  }
  // Returned to sender.
  hit(i) { if (this.back || this.dead) return false; this.back = true; this.life = 2.5; this.mark?.hide(); const d = i.dir ? a.copy(i.dir) : a.copy(this.vel).negate().normalize(); this.vel.copy(d).multiplyScalar(15).addScaledVector(this.down, -4); noise(this.G, 'whack', this.pos); this.G.fx.burst(this.pos, { color: '#ffe28a', n: 10, speed: 5 }); return true; }
  burst() { if (this.dead) return; const near = this.pos.distanceTo(this.G.p.pos) < 40; if (near) { bits(this.G).crumbs(this.pos, a.copy(this.down).negate(), { shape: 'ball', colors: this.K.colors, n: 5, size: this.K.r * .7, speed: 3, spread: .2 }); this.G.fx.burst(this.pos, { color: this.K.colors, n: 8, speed: 3, size: .6 }); noise(this.G, 'puff', this.pos); } this.remove(); }
  remove() { this.mark?.remove(); this.mark = null; super.remove(); }
}

// Lobs something from `from` so that it comes down on `at`, however the pull bends on the way.
export function lob(G, by, kind, from, at, secs) {
  const K = KINDS[kind], f = G.space.gravity(from, down, null), g = f ? f.g * K.float : 0, vel = V().copy(at).sub(from).divideScalar(secs).addScaledVector(down, -g * secs / 2);
  for (let tries = 0; tries < 3; tries++) { p0.copy(from); v0.copy(vel); let fl = f; for (let t = 0; t < secs; t += STEP) { fl = G.space.gravity(p0, down, fl); if (fl) v0.addScaledVector(down, fl.g * K.float * STEP); p0.addScaledVector(v0, STEP); } vel.addScaledVector(n.copy(at).sub(p0), 1 / secs); }
  G.space.gravity(at, down, null); const up = V().copy(down).negate(), h = G.space.sweep(a.copy(at).addScaledVector(up, 1), down, 6, .05); return G.add(new Shot(G, { kind, pos: from.clone(), vel, by, secs, spot: h ? h.point.clone() : null, spotUp: h ? h.n.clone() : up }));
}
// Throws something straight along a direction.
export function toss(G, by, kind, from, vel) { return G.add(new Shot(G, { kind, pos: from.clone(), vel, by })); }
