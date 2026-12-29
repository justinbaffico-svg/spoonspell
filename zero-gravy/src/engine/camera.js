// Third-person camera that keeps its own idea of "up" and eases it toward the hero's, so corners and
// folds feel like the world rolling over rather than a cut. The player always has the last word:
// anything automatic waits until they have left the view alone for a moment, then fades in.
import * as THREE from '../../vendor/three.module.min.js';
import { input } from './input.js';
import { peep } from './materials.js';
const V = () => new THREE.Vector3(), q = new THREE.Quaternion(), a = V(), b = V(), c = V(), d = V(), back = V(), look = V(), side = V(), m = new THREE.Matrix4(), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), ease = (r, dt) => 1 - Math.exp(-r * dt), smooth = k => k * k * (3 - 2 * k);
const Z = new THREE.Vector3(0, 0, 1), ID = new THREE.Quaternion();
const DIST = 8.5, PITCH = .42, LIFT = 1.45, HIDE = 1.15; // metres behind, radians down, focus above the feet, and how near is too near to draw the hero

export class Rig {
  constructor(cam) {
    this.cam = cam; this.up = new THREE.Vector3(0, 1, 0); this.f = new THREE.Vector3(0, 0, 1); this.pitch = PITCH; this.dist = 8; this.want = DIST; this.room = DIST; this.focus = V(); this.pos = V(); this.right = new THREE.Vector3(1, 0, 0);
    this.zoom = 1; this.near = 1; /* zoom: scale of the world (portals); near: the player's own pinch */ this.trauma = 0; this.fov = 55; this.time = 0; this.zone = null; this.shot = null; this.aim = 0; this.rollV = 0; this.fly = 0; this.centre = 0; this.held = 0;
    this.calm = false; this.followK = 1; this.fovK = 1; // player options, set by the interface
  }
  // Puts the camera behind a mover at once.
  snap(p) { this.up.copy(p.up); this.f.copy(p.fwd); this.square(); this.focus.copy(p.pos).addScaledVector(p.up, LIFT); this.pitch = this.rest(p).pitch; this.room = this.want; this.rollV = 0; this.fly = 0; this.right.crossVectors(this.f, this.up); }
  shake(v) { if (!this.calm) this.trauma = Math.min(1, this.trauma + v); }
  // Pinch on a trackpad. Positive is further away.
  zoomBy(v) { this.near = clamp(this.near * Math.exp(v * .4), .55, 1.6); }
  // A scripted view: { pos, look, up, fov, time, blend }. Cleared after `time` seconds; null time keeps it until cut(null).
  // One that is cut short by the next still gets its done(), because that may be what lets the hero move again.
  cut(shot) { const old = this.shot; this.shot = null; old?.done?.(); this.shot = shot ? { t: 0, blend: .8, ...shot } : null; }
  // Forgets everything about the last level.
  reset() { this.zone = this.shot = null; this.zoom = 1; this.trauma = this.aim = this.centre = this.held = this.through = 0; this.fov = 55; }
  // A doorway took the hero somewhere else: turn what the camera remembers with it.
  carry(through, turn) { this.right.applyQuaternion(turn); }
  square() { this.f.addScaledVector(this.up, -this.f.dot(this.up)); if (this.f.lengthSq() < 1e-6) this.f.set(this.up.z, this.up.x, this.up.y).cross(this.up); this.f.normalize(); }

  // The view this place asks for when nobody is steering: higher on tiny planets, so that the ground ahead does
  // not hide behind the horizon, and closer in drums and rooms.
  rest(p) {
    const z = this.zone || {}, f = p.field, s = f?.shape, k = f?.s || 1; let pitch = PITCH, dist = DIST;
    if (f && (f.kind === 'point' || f.kind === 'surface')) { const R = (s.r && s.type !== 'pipe' ? s.r : s.R) * k, tight = clamp(6.5 / R - .4, 0, 1); pitch += .52 * tight; dist += 2.4 * tight; }
    else if (f && (f.kind === 'axis' || f.kind === 'inside')) { const R = s.type === 'box' ? Math.min(s.w, s.h, s.depth) / 2 : s.r || s.R; dist = clamp(R * k * .95, 4.5, DIST); pitch = .36; }
    return { pitch: z.pitch ?? pitch, dist: z.dist ?? dist };
  }
  update(dt, p, G) {
    this.time += dt; const z = this.zone || {}, rest = this.rest(p), flying = p.mode === 'fly', speed = p.vel.length(); this.fly += ((flying ? 1 : 0) - this.fly) * ease(flying ? 2.5 : 3, dt); this.aim += ((p.aiming ? 1 : 0) - this.aim) * ease(10, dt);
    this.tilt(dt, p, z); this.steerView(dt); this.follow(dt, p, z, rest, speed, flying); this.track(dt, p, z, flying);
    this.want = rest.dist * this.zoom * this.near * (1 - this.aim * .52) * (1 + this.fly * (.35 + .5 * (p.path?.wide || 0))) * (p.rolling ? 1.12 : 1); this.boom(dt, G, p, flying); this.show(dt, p, z, speed);
  }
  // Rolls toward the hero's up. It gathers and loses speed gently, and big turns take longer, so the eye can follow.
  tilt(dt, p, z) {
    const ang = this.up.angleTo(p.up); if (ang < 1e-4) { this.rollV = 0; return; } const rate = z.upRate ?? (p.mode === 'fly' ? 2.2 : p.grounded ? 6 : 4.2) * (this.calm ? .6 : 1) * (ang > 1.6 ? .8 : 1), goal = ang * rate; this.rollV += (goal - this.rollV) * ease(ang > .5 ? 9 : 22, dt); const step = Math.min(ang, this.rollV * dt);
    if (ang > 3.05) q.setFromAxisAngle(this.f, step); else { q.setFromUnitVectors(this.up, p.up); q.slerp(ID, 1 - step / ang); } this.up.applyQuaternion(q).normalize(); this.f.applyQuaternion(q); this.square();
  }
  // Mouse, trackpad and right stick.
  steerView(dt) { if (input.lx) { q.setFromAxisAngle(this.up, -input.lx); this.f.applyQuaternion(q); this.centre = 0; } if (input.ly) this.pitch = clamp(this.pitch + input.ly, -1.15, 1.4); }
  // Drifts round behind the hero. `calm` fades in after the player last touched the view, so it never tugs against them.
  follow(dt, p, z, rest, speed, flying) {
    const wait = input.device !== 'keys' || input.pointer === 'trackpad' ? .7 : 1.6, left = clamp((input.looked - wait) / .9, 0, 1), pathDir = p.path?.dir; if (input.hit.recenter) this.centre = .45;
    if (this.centre > 0) { this.centre -= dt; this.turn(p.fwd, ease(11, dt)); this.pitch += (rest.pitch - this.pitch) * ease(9, dt); return; }
    if (z.dir) this.turn(z.dir, ease(2.5, dt) * Math.max(left, input.looked > .4 ? .35 : 0));
    else if (flying && p.preT >= 0 && pathDir) this.turn(pathDir, ease(2.2, dt)); else if (flying) this.turn(p.vel, ease(2.2 * clamp(input.looked, .15, 1), dt));
    else if (left && speed > 2 && (p.grounded || p.rolling) && !p.aiming) { const lr = Math.abs(p.fwd.dot(side.crossVectors(this.f, this.up))), ahead = p.fwd.dot(this.f); if (ahead > -.72) this.turn(p.fwd, ease((p.rolling ? 2.6 : 1.5) * this.followK * left * Math.min(1, lr + .12), dt)); } // running at the camera leaves it be
    const fall = p.grounded || flying ? 0 : clamp((-p.climb() - 9) / 22, 0, .22), up = p.tools?.catch_?.isHook && !p.aiming ? -.2 : 0, goal = flying ? .3 : rest.pitch + fall + up; // look down at a long drop, and up at a hook
    if (z.pitch !== undefined) this.pitch += (goal - this.pitch) * ease(2.5, dt) * Math.max(left, .15); else this.pitch += (goal - this.pitch) * ease(flying ? 1.6 : (up || fall ? 1.6 : .7) * Math.min(1, speed / 5 + (up ? .6 : 0)), dt) * left;
  }
  // The point looked at: quick from side to side, lazy up and down during a jump so the ground does not bob.
  track(dt, p, z, flying) {
    b.copy(p.pos).addScaledVector(p.up, (z.lift ?? LIFT) * Math.min(1, this.zoom)); if (z.lead) b.addScaledVector(p.vel, z.lead); a.copy(this.focus).sub(b); if (a.length() > 14) { this.focus.copy(b); return; }
    const h = a.dot(this.up), kh = ease(flying ? 13 : 17, dt), kv = ease(p.grounded || flying || p.mode !== 'walk' || h > 0 ? 10 : 3.5, dt); a.addScaledVector(this.up, -h); this.focus.addScaledVector(a, -kh).addScaledVector(this.up, -h * kv); const lag = b.sub(this.focus).dot(this.up); if (lag > 2.1) this.focus.addScaledVector(this.up, lag - 2.1);
  }
  // Holds the camera out behind the focus, pulling in at once when something is in the way and easing back out.
  boom(dt, G, p, flying) {
    look.copy(this.f).multiplyScalar(Math.cos(this.pitch)).addScaledVector(this.up, -Math.sin(this.pitch)).normalize(); side.crossVectors(look, this.up).normalize(); d.copy(this.focus).addScaledVector(side, this.aim * .75).addScaledVector(this.up, this.aim * .25); // over the shoulder when aiming
    if (flying) d.addScaledVector(side, Math.sin(Math.min(1, p.pathT) * Math.PI) * 2.2 * (p.path?.wide || 0)); // a slight sweep past the hero in flight
    const sp = G.space, cam = { cam: true }; p.heart(b); a.copy(d).sub(b); const l = a.length(); if (l > .05 && l < 6) { const h = sp.sweep(b, a.divideScalar(l), l, .22, cam); if (h) d.copy(b).addScaledVector(a, Math.max(0, h.t - .02)); } // never start from inside a wall
    back.copy(look).negate(); const hit = sp.sweep(d, back, this.want, .3, cam); let free = hit ? Math.max(.3, hit.t - .05) : this.want; const far = !flying && hit && free < 3.4 ? this.beyond(sp, hit.t) : 0; if (far) { free = far; if (!this.through) this.room = Math.max(this.room, far - 1); } this.through = far;
    if (free < this.room) { this.held = .18; this.room += (free - this.room) * ease(flying ? 7 : 30, dt); if (!flying && hit && this.room > free + .5) this.room = free + .5; } else if ((this.held -= dt) <= 0) this.room += (free - this.room) * ease(3.5, dt);
    this.pos.copy(d).addScaledVector(back, this.room); this.clear(sp, d); const s = Math.min(1, this.zoom), t = a.copy(this.pos).sub(p.pos).dot(p.up); a.addScaledVector(p.up, -clamp(t, .3, 1.8)); p.tooClose = !this.shot && a.length() < HIDE * s;
  }
  // In tight places a thin wall behind the hero would press the camera into their hat. If there is open space just past
  // it, stand there instead and look through (materials.js dissolves a peephole). Returns the distance, or 0.
  beyond(sp, wall) {
    for (const dist of [Math.min(this.want, 6.5), Math.min(this.want, 5), 4]) { a.copy(d).addScaledVector(back, dist); if (dist < wall + .8 || sp.touch(a, .4)) continue; const h = sp.sweep(a, look, dist - wall, .1, { cam: true }); if (h && dist - h.t - wall < 1.8) return dist; } return 0;
  }
  // Last resort against looking out from inside something solid (a planet swinging past, a wall closing in).
  clear(sp, from) { if (sp.portals?.parted(from, this.pos)) return; /* seen through a doorway: what is solid here is not solid there */ for (let i = 0; i < 3; i++) { let best = null, bd = .24; sp.near(this.pos, .24, (k, dist) => { if (k.cam && dist < bd) { bd = dist; best = k; } }); if (!best) return; best.normal(this.pos.x, this.pos.y, this.pos.z, a); this.pos.addScaledVector(a, .25 - bd); } }
  // Shake, scripted shots and lens.
  show(dt, p, z, speed) {
    const cam = this.cam; this.trauma = Math.max(0, this.trauma - dt * 1.6); const s = this.trauma ** 2 * .35, n = f => Math.sin(this.time * f) * s; cam.position.copy(this.pos).addScaledVector(side, n(67)).addScaledVector(this.up, n(83)); m.lookAt(cam.position, b.copy(cam.position).add(look), this.up); cam.quaternion.setFromRotationMatrix(m); if (s) cam.quaternion.multiply(q.setFromAxisAngle(Z, n(59) * .12));
    let fov = z.fov ?? (55 + (this.calm ? 0 : Math.min(13, Math.max(0, speed - 9) * .9)) - this.aim * 10); if (this.shot) fov = this.playShot(dt, fov); this.fov += (fov - this.fov) * ease(5, dt); const asp = cam.aspect, wide = asp > 2 ? 1 - Math.min(.2, (asp - 2) * .12) : asp < .8 ? 1.36 : asp < 1.4 ? 1.15 : 1; cam.fov = this.fov * wide * this.fovK; cam.updateProjectionMatrix();
    peep.eye.value.copy(cam.position); p.heart(peep.hero.value); peep.up.value.copy(p.up); peep.size.value = this.shot || p.mode === 'fly' ? 0 : this.through ? 2.3 : .95;
  }
  playShot(dt, fov) {
    const h = this.shot, cam = this.cam; h.t += dt; const k0 = Math.min(1, h.t / Math.max(.001, h.blend)), k1 = h.time ? clamp((h.time - h.t) / h.blend, 0, 1) : 1, k = smooth(Math.min(k0, k1)), hp = typeof h.pos === 'function' ? h.pos(h.t) : h.pos, hl = typeof h.look === 'function' ? h.look(h.t) : h.look; m.lookAt(hp, hl, h.up || this.up); q.setFromRotationMatrix(m); cam.position.lerp(hp, k); cam.quaternion.slerp(q, k); if (h.fov) fov += (h.fov - fov) * k; if (h.time && h.t > h.time) { this.shot = null; h.done?.(); } return fov;
  }
  turn(dir, k) { a.copy(dir).addScaledVector(this.up, -dir.dot(this.up)); if (a.lengthSq() < .001) return; a.normalize(); const ang = Math.atan2(c.crossVectors(this.f, a).dot(this.up), this.f.dot(a)); q.setFromAxisAngle(this.up, ang * k); this.f.applyQuaternion(q); }
  // World direction for a move stick, square to the hero's up. "Right" is right on the screen; while the picture is
  // still rolling over and that would be ambiguous, it keeps meaning what it meant a moment ago.
  steer(x, y, up, out) {
    const bot = input.bot?.dir; if (bot) { out.copy(bot).addScaledVector(up, -bot.dot(up)); return out.lengthSq() > 1e-8 ? out.normalize().multiplyScalar(input.bot.push ?? 1) : out.set(0, 0, 0); }
    a.crossVectors(this.f, this.up); a.addScaledVector(up, -a.dot(up)); if (a.lengthSq() < .12) a.copy(this.right).addScaledVector(up, -this.right.dot(up)); if (a.lengthSq() < .12) a.crossVectors(this.f, up); if (a.lengthSq() < .01) a.set(up.y, up.z, up.x).cross(up); a.normalize(); this.right.copy(a); b.crossVectors(up, a); return out.copy(a).multiplyScalar(x).addScaledVector(b, y);
  }
}
