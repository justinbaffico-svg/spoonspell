// Anything that lives in a level: creatures, breakables, switches, pickups, launchers.
import * as THREE from '../../vendor/three.module.min.js';
import { Mover } from '../engine/space.js';
const V = () => new THREE.Vector3(), m = new THREE.Matrix4(), x = V(), q = new THREE.Quaternion();

// Turns an object so its feet are on a surface: Y along up, Z along fwd.
export function stand(o, pos, up, fwd) { x.crossVectors(up, fwd).normalize(); m.makeBasis(x, up, V().crossVectors(x, up)); o.position.copy(pos); o.quaternion.setFromRotationMatrix(m); }
export function basis(up, fwd, out = new THREE.Quaternion()) { x.crossVectors(up, fwd).normalize(); m.makeBasis(x, up, V().crossVectors(x, up)); return out.setFromRotationMatrix(m); }

export class Actor {
  // o: { pos, up, r (hit radius), foe, target (spells home in on it), body (rides along with it) }
  constructor(G, o = {}) { this.G = G; this.pos = o.pos ? o.pos.clone() : V(); this.up = o.up ? o.up.clone() : new THREE.Vector3(0, 1, 0); this.r = o.r ?? .6; this.foe = !!o.foe; this.target = o.target ?? this.foe; this.dead = false; this.time = 0; this.root = new THREE.Group(); G.scene.add(this.root); if (o.body) this.ride(o.body); }
  // Fixes this actor to a body so that it moves with it.
  ride(b) { this.on = b; this.lp = b.toLocal(this.pos); this.lup = this.up.clone().transformDirection(b.inv); }
  follow() { const b = this.on; if (b?.dynamic) { this.pos.copy(this.lp).applyMatrix4(b.group.matrixWorld); this.up.copy(this.lup).transformDirection(b.group.matrixWorld); } }
  // Centre used for aiming and hits.
  heart(out = V()) { return out.copy(this.pos).addScaledVector(this.up, this.r); }
  update(dt) {}             // called every step
  // Struck by a spell. info: { dmg, dir, force, kind, at, from }. kind: 'zap' 'mega' 'whack' 'slam' 'flip' 'fork' 'roll' 'boom' 'throw'.
  // Return true if the blow landed (so a bolt stops here).
  hit(info) { return false; }
  touch(player) {}          // the hero overlaps this actor
  remove() { this.dead = true; this.root.removeFromParent(); this.root.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); }
}

// A creature on legs: an Actor with a Mover inside.
export class Walker extends Actor {
  constructor(G, o = {}) { super(G, o); this.body = new Mover(G.space, { pos: this.pos, r: o.size ?? this.r, h: o.h ?? (o.size ?? this.r) * 2, turn: o.turn ?? 6 }); this.pos = this.body.pos; this.body.settle(); this.body.snapDown(3); this.up = this.body.up; this.home = this.pos.clone(); this.vel = this.body.vel; }
  // Steers along the ground toward a world direction at a speed.
  drive(dir, speed, accel, dt) { const b = this.body, c = b.climb(); x.copy(dir).addScaledVector(b.up, -dir.dot(b.up)); if (x.lengthSq() > 1e-6) x.setLength(speed); const k = 1 - Math.exp(-accel * dt); b.vel.addScaledVector(b.up, -c).lerp(x, k).addScaledVector(b.up, c); }
  sees(range) { const p = this.G.p; return !p.dead && this.pos.distanceTo(p.pos) < range; }
  // Direction to the hero along the ground.
  toHero(out = V()) { out.copy(this.G.p.pos).sub(this.pos); return out.addScaledVector(this.up, -out.dot(this.up)); }
  // True if there is floor a little way ahead.
  ledgeAhead(dist = 1) { const b = this.body, o = V().copy(this.pos).addScaledVector(b.fwd, dist).addScaledVector(b.up, .6); return !this.G.space.sweep(o, V().copy(b.up).negate(), 2.4, .05); }
  settleRoot() { stand(this.root, this.body.pos, this.body.up, this.body.fwd); }
}
