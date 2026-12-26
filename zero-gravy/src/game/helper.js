// The goose helper: a second player, however small, flies a goose about the screen. It cannot be hurt and nothing
// can go wrong. Buttons it passes over fly to the hero, and any button makes it honk, which dazes creatures.
// Steered by a second controller (either stick), or by the mouse while the hero is played with a controller.
// A shoulder button on the second controller swaps between this and walking about as the goose (goose.js, guest).
import * as THREE from '../../vendor/three.module.min.js';
import { Actor } from './actor.js';
import { makeGoose } from './goose.js';
import { input, guestPad, prefs } from '../engine/input.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), ray = V(), ease = (r, dt) => 1 - Math.exp(-r * dt), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), q = new THREE.Quaternion(), E = new THREE.Euler();
const REACH = 34, GRAB = .1, SHOUT = .3; // metres into the picture; and, as parts of the screen's height, how close is close enough
const mouse = { x: 0, y: 0, moved: false, click: false };
addEventListener('mousemove', e => { if (!prefs.guest || input.device === 'keys') return; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; mouse.moved = true; });
addEventListener('pointerdown', () => { if (prefs.guest && input.device !== 'keys') mouse.click = true; });

export class Helper extends Actor {
  constructor(G) { super(G, { r: 0 }); this.x = -.35; this.y = .35; this.vx = 0; this.vy = 0; this.idle = 99; this.cd = 0; this.k = 0; this.honk = 0; this.down = false; this.walking = false; this.test = null; /* { x, y, honk } for the tests */ this.root.visible = false; }
  // The goose leaves the hero's side and takes to the air, so it is only ever seen in one place.
  get flying() { return this.root.visible; }
  build() { this.goose = makeGoose(); this.goose.root.position.y = -.5; this.hold = new THREE.Group(); this.hold.add(this.goose.root); this.root.add(this.hold); this.S = { vel: V(), grounded: false, talk: 0, look: null, flap: 1, alarm: 0 }; }
  heart(out = V()) { return out.copy(this.pos); }
  // Where the second player wants the goose to go.
  read(dt) {
    const p = guestPad(), t = this.test; let honk = false, x = 0, y = 0; if (t) { this.vx = (t.x - this.x) * 9; this.vy = (t.y - this.y) * 9; if (Math.hypot(t.x - this.x, t.y - this.y) > .01) this.idle = 0; honk = !!t.honk; t.honk = false; }
    else if (p) { x = Math.abs(p.ax[0]) + Math.abs(p.ax[1]) > Math.abs(p.ax[2]) + Math.abs(p.ax[3]) ? p.ax[0] : p.ax[2]; y = Math.abs(p.ax[0]) + Math.abs(p.ax[1]) > Math.abs(p.ax[2]) + Math.abs(p.ax[3]) ? p.ax[1] : p.ax[3]; const d = Math.hypot(x, y); if (d < .18) x = y = 0; else this.idle = 0; this.vx += (x * 1.9 / this.G.view.cam.aspect * 1.6 - this.vx) * ease(9, dt); this.vy += (-y * 1.9 - this.vy) * ease(9, dt); const on = p.v.some((v, i) => (i < 4 || i === 6 || i === 7) && v > .5); honk = on && !this.down; this.down = on; const swap = p.v[4] > .5 || p.v[5] > .5; if (swap && !this.swap) { this.walking = !this.walking; this.idle = this.walking ? 99 : 0; } this.swap = swap; if (this.walking) { this.vx = this.vy = 0; this.idle = 99; honk = false; } }
    else if (input.device !== 'keys') { if (mouse.moved) { this.idle = 0; mouse.moved = false; } if (this.idle < 6) { this.vx = (mouse.x - this.x) * 14; this.vy = (mouse.y - this.y) * 14; } honk = mouse.click; } else this.idle = 99;
    mouse.click = false; this.x = clamp(this.x + this.vx * dt, -.97, .97); this.y = clamp(this.y + this.vy * dt, -.92, .92); if (honk) { this.idle = 0; this.shout(); }
  }
  update(dt) {
    const G = this.G; if (!G.save.opts.goose) { this.root.visible = false; return; } if (!this.goose) this.build(); this.time += dt; this.idle += dt; this.cd -= dt; this.honk = Math.max(0, this.honk - dt * 2); this.read(dt); this.k += ((this.idle < 10 ? 1 : 0) - this.k) * ease(5, dt); this.root.visible = this.k > .02; if (!this.root.visible) return;
    // It hangs in the picture about as far off as the hero, in front of whatever is there.
    const cam = G.view.cam, eye = cam.position; this.aim(ray); const far = clamp(eye.distanceTo(G.p.pos) * .85, 3, 12), hit = G.space.sweep(eye, ray, far, .35), want = Math.max(1.6, hit ? hit.t - .2 : far); this.depth = (this.depth || far) + (want - (this.depth || far)) * ease(want < this.depth ? 14 : 4, dt); this.pos.copy(eye).addScaledVector(ray, this.depth);
    this.root.position.copy(this.pos); this.root.scale.setScalar(this.k * this.depth * .13 * (1 + this.honk * .3)); const turn = clamp(this.vx * 1.1, -1.25, 1.25); q.setFromEuler(E.set(clamp(-this.vy * .35, -.5, .5) + this.honk * -.3, turn || .5, -this.vx * .18)); this.root.quaternion.slerp(b4.copy(cam.quaternion).multiply(q), ease(10, dt)); this.hold.position.y = Math.sin(this.time * 7) * .05; const P = this.S; P.vel.set(this.vx * 5, this.vy * 5, 0).applyQuaternion(cam.quaternion); P.talk = this.honk > 0 ? 1 : 0; this.goose.pose(P, dt);
    if (Math.random() < dt * (12 + Math.hypot(this.vx, this.vy) * 26)) G.fx.trail(this.pos, ['#ffe28a', '#fff6e6', '#f7a8c0'], .35); this.gather();
  }
  aim(out) { const cam = this.G.view.cam; return out.set(this.x, this.y, .5).unproject(cam).sub(cam.position).normalize(); }
  // How far a world point is from the goose, in screen heights; 9 if behind the camera or too far in.
  off(p) { const cam = this.G.view.cam; if (p.distanceTo(cam.position) > REACH) return 9; b.copy(p).project(cam); return b.z > 1 ? 9 : Math.hypot((b.x - this.x) * cam.aspect, b.y - this.y) / 2; }
  gather() { const G = this.G, L = G.coins.list; let sent = 0; for (let i = 0; i < L.length && sent < 3; i++) { const o = L[i]; if (o.fly || (o.v && o.t < .4) || this.off(o.p) > GRAB) continue; const eye = G.view.cam.position, d = o.p.distanceTo(eye), h = G.space.sweep(eye, a.copy(o.p).sub(eye).divideScalar(d), d - .4, .02); if (h) continue; G.coins.call(i); sent++; G.fx.burst(o.p, { color: ['#ffe28a', '#fff6e6'], n: 6, speed: 2.5, size: .35 }); } }
  shout() { if (this.cd > 0) return; const G = this.G; this.cd = .7; this.honk = 1; this.goose.honk(); G.emit('goose', this.pos); for (let i = 0; i < 20; i++) G.fx.ring(this.pos, a.copy(ray).negate(), i / 20, 5, i % 2 ? '#ffe28a' : '#f7a8c0', .5); for (const o of [...G.actors]) if (o.foe && !o.dead && this.off(o.heart(a)) < SHOUT) { const at = o.heart(V()); o.hit({ at, r: 1, dmg: 0, dir: at.clone().sub(G.view.cam.position).normalize(), force: 3, kind: 'honk', from: this }); G.fx.burst(at, { color: '#ffe28a', n: 10, speed: 3 }); } }
}
const b4 = new THREE.Quaternion();
