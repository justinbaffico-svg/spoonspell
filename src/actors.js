// Enemies and the Big Untidy.
import * as THREE from '../vendor/three.module.min.js';
import { makeEnemy } from './models.js';
import { piece, freeShapes } from './blocks.js';
import { sfx } from './audio.js';
const ang = (a, b) => { let d = (b - a) % 6.283; if (d > 3.1416) d -= 6.283; if (d < -3.1416) d += 6.283; return d; };
const STAT = { bunny: [1, .45, .9, 3], bigbunny: [4, .85, 1.7, 8], kettle: [3, .6, 1.1, 6], snapper: [3, .55, 1.9, 6], winder: [3, .55, 1, 6], brolly: [3, .55, 1.4, 8] };

export class Enemy {
  constructor(G, s) {
    const [hp, r, h, coins] = STAT[s.type]; Object.assign(this, { G, type: s.type, x: s.x, z: s.z, y: s.y ?? G.w.ground(s.x, s.z, s.top ?? 99), hx: s.x, hz: s.z, hy: 0, vx: 0, vy: 0, vz: 0, hp, r, h, coins, yaw: -1.5, t: Math.random() * 2, st: 'idle', flash: 0, squash: 0, pop: 0, awake: !!s.awake, grounded: true });
    this.fly = 0; this.guard = s.type === 'brolly'; this.big = s.type === 'bigbunny'; this.m = makeEnemy(this.big ? 'bunny' : s.type); this.m.root.scale.setScalar(.01); G.actors.add(this.m.root); this.size = this.big ? 1.9 : 1; this.hy = this.y;
  }
  hit(d, dx, dz, kb = 5, up = 3, heavy = false) {
    if (this.dead) return; if (this.guard && !heavy) { this.squash = .5; this.awake = true; sfx('click'); this.G.fx.burst(this.x + Math.sin(this.yaw) * .7, this.y + .9, this.z + Math.cos(this.yaw) * .7, '#cfd8ff', 8, 4); if (!this.told) { this.told = true; if (!this.G.toldGuard) { this.G.toldGuard = true; this.G.say('Its umbrella blocks small zaps. Get close, slam, or hold for a big one!'); } } return; }
    if (this.guard) { this.guard = false; this.m.shield.visible = false; this.G.w.chips(this.x, this.y + 1, this.z, ['#e0486a', '#fff0cf'], 9, .4); this.G.shake(.2); d = 1; } this.hp -= d; if (kb > 8 && this.type !== 'snapper') { this.fly = .75; this.vx = this.vz = 0; } this.squash = 1; this.awake = true; const l = Math.hypot(dx, dz) || 1; if (this.type !== 'snapper') { this.vx += dx / l * kb; this.vz += dz / l * kb; this.vy = up; this.grounded = false; } sfx('bonk');
    if (this.type === 'winder' && this.st === 'dash') this.st = 'dizzy', this.t = 1.2;
    if (this.hp <= 0) this.die();
  }
  die() {
    const { G } = this; this.dead = true; freeShapes(this.m.root); this.m.root.removeFromParent(); sfx('poof'); const C = { bunny: ['#8d7fa8', '#b9adcf'], bigbunny: ['#8d7fa8', '#b9adcf'], kettle: ['#c9683c', '#e8b25a'], snapper: ['#c8427a', '#4f9e52'], brolly: ['#5b3a86', '#e0486a'], winder: ['#4a90b8', '#ffd24a'] }[this.type];
    G.w.chips(this.x, this.y + .5, this.z, C, this.big ? 14 : 8, .34); G.fx.burst(this.x, this.y + .7, this.z, C[1], 14, 5); G.coins(this.x, this.y + .6, this.z, this.coins); G.combo(2); G.shake(.12);
    if (this.big) for (const s of [-1, 1]) G.spawn({ type: 'bunny', x: this.x + s * .7, z: this.z, y: this.y + .3, awake: true });
  }
  update(dt) {
    const { G, m } = this, p = G.p; this.t -= dt; this.pop = Math.min(1, this.pop + dt * 4); this.squash = Math.max(0, this.squash - dt * 4);
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), sees = this.awake || (d < 11 && Math.abs(p.y - this.y) < 2.5); if (sees && !p.dead) this.awake = true; if (d > 17) this.awake = false;
    if (d > 40) { m.root.visible = false; return; } m.root.visible = true; const active = this.awake && !p.dead; let want = this.yaw, sy = 1, tilt = 0;
    if (active) want = Math.atan2(dx, dz);
    if (this.fly > 0) { // launched: bowl over anything in the way
      this.fly -= dt; want = this.yaw + dt * 16; tilt = Math.sin(this.fly * 20) * .5; G.fx.spark(this.x, this.y + .5, this.z, '#ffe2a0', 1, .3); if (Math.hypot(this.vx, this.vz) > 5) { for (const e of G.enemies) if (e !== this && !e.dead && !(e.fly > 0) && Math.hypot(e.x - this.x, e.z - this.z) < e.r + this.r + .25 && Math.abs(e.y - this.y) < 1.4) { e.hit(1, this.vx, this.vz, 11, 6, true); G.combo(1); } for (const q of [...G.w.props]) if (Math.hypot(q.x - this.x, q.z - this.z) < q.r + this.r + .3 && Math.abs(q.y - this.y) < 1.4) { G.smash(q); break; } } if (this.grounded) { this.vx *= .88; this.vz *= .88; }
    } else if (this.type === 'brolly') {
      if (this.t < 0) { if (this.st === 'idle' && active && d < 2.6) { this.st = 'wind'; this.t = .45; } else if (this.st === 'wind') { this.st = 'poke'; this.t = .3; this.vx = Math.sin(this.yaw) * 11; this.vz = Math.cos(this.yaw) * 11; } else if (this.st === 'poke') { this.st = 'idle'; this.t = 1; } }
      if (this.st === 'idle') { const sp = active && d > 1.8 ? (this.guard ? 2.4 : 3.6) : 0; this.vx = dx / (d || 1) * sp; this.vz = dz / (d || 1) * sp; sy = 1 + Math.sin(G.time * 12) * .04 * (sp ? 1 : 0); } else if (this.st === 'wind') { this.vx = this.vz = 0; tilt = -.3; } else { tilt = .3; want = this.yaw; } if (active && d < 1.1 && Math.abs(p.y - this.y) < 1.2 && this.st === 'poke') G.hurt(this.x, this.z);
    } else if (this.type === 'bunny' || this.big) {
      if (this.grounded) { this.vx *= .75; this.vz *= .75; if (this.t < 0) { const a = active ? Math.atan2(dx, dz) + (Math.random() - .5) * .5 : Math.random() * 6.3, sp = active ? (this.big ? 4.4 : 5) : 1.8; if (G.w.ground(this.x + Math.sin(a) * 1.6, this.z + Math.cos(a) * 1.6, this.y + .4) > this.y - 1) { this.vx = Math.sin(a) * sp; this.vz = Math.cos(a) * sp; this.vy = this.big ? 8 : 6.5; this.grounded = false; } this.t = active ? .45 + Math.random() * .4 : 1 + Math.random() * 1.5; } sy = 1 - Math.max(0, .18 - Math.max(0, this.t)) * 1.6; } else sy = 1.12;
      if (active && d < this.r + .6 && Math.abs(p.y - this.y) < 1.2) G.hurt(this.x, this.z);
    } else if (this.type === 'kettle') {
      this.vx *= .85; this.vz *= .85; if (active && this.t < 0) { if (this.st !== 'aim') { this.st = 'aim'; this.t = .55; } else { this.st = 'idle'; this.t = 1.7 + Math.random() * .6; const T = .95; G.shoot(this.x + Math.sin(this.yaw) * .8, this.y + 1.1, this.z + Math.cos(this.yaw) * .8, (dx + p.vx * .35) / T, (p.y + .5 - this.y - 1.1) / T + 7 * T, dz / T, 'steam'); this.squash = 1; sfx('steam'); } }
      if (this.st === 'aim') { sy = 1 + Math.sin(this.t * 60) * .05; tilt = -.2; } if (active && d < 1 && Math.abs(p.y - this.y) < 1) G.hurt(this.x, this.z);
    } else if (this.type === 'snapper') {
      const near = active && d < 3.1 && Math.abs(p.y - this.y) < 1.6; if (this.st === 'idle' && near && this.t < 0) { this.st = 'wind'; this.t = .55; } else if (this.st === 'wind' && this.t < 0) { this.st = 'bite'; this.t = .28; sfx('chomp'); this.lock = this.yaw; if (d < 2.7 && Math.abs(p.y - this.y) < 1.3) G.hurt(this.x, this.z); } else if (this.st === 'bite' && this.t < 0) { this.st = 'idle'; this.t = 1.1; }
      const lean = this.st === 'wind' ? -.55 : this.st === 'bite' ? 1.25 : Math.sin(G.time * 2 + this.hx) * .1, open = this.st === 'wind' ? .75 : this.st === 'bite' ? .02 : .22 + Math.sin(G.time * 3 + this.hx) * .08; m.neck.rotation.x += (lean - m.neck.rotation.x) * Math.min(1, dt * 18); m.up.rotation.x = -open; m.lo.rotation.x = open; m.head.rotation.x = -m.neck.rotation.x * .6;
    } else {
      m.key.rotation.y += dt * (this.st === 'dash' ? 22 : this.st === 'wind' ? 40 : 3);
      if (this.st === 'idle') { this.vx *= .8; this.vz *= .8; if (active && this.t < 0 && Math.abs(p.y - this.y) < 1.5) { this.st = 'wind'; this.t = .7; } } else if (this.st === 'wind') { this.vx *= .8; this.vz *= .8; tilt = -.18; if (this.t < 0) { this.st = 'dash'; this.t = 1.15; this.dir = Math.atan2(dx, dz); } }
      else if (this.st === 'dash') { want = this.dir; const a = this.dir; if (G.w.ground(this.x + Math.sin(a), this.z + Math.cos(a), this.y + .4) < this.y - 1) { this.st = 'dizzy'; this.t = 1; this.vx = this.vz = 0; } else { this.vx = Math.sin(a) * 10.5; this.vz = Math.cos(a) * 10.5; } if (Math.random() < .4) G.fx.spark(this.x, this.y + .15, this.z, '#ffd77a', 1.5, .3); if (this.wall) { this.st = 'dizzy'; this.t = 1.5; sfx('bonk'); G.shake(.15); for (const q of G.w.props) if (Math.hypot(q.x - this.x, q.z - this.z) < q.r + 1.3 && Math.abs(q.y - this.y) < 1) { G.smash(q); break; } } else if (this.t < 0) { this.st = 'idle'; this.t = .8; } }
      else { this.vx *= .8; this.vz *= .8; want = this.yaw + dt * 9; if (this.t < 0) { this.st = 'idle'; this.t = .5; } } if (this.st !== 'dizzy' && active && d < 1.05 && Math.abs(p.y - this.y) < 1) G.hurt(this.x, this.z);
    }
    if (this.type !== 'snapper') { this.vy -= 28 * dt; if (Math.hypot(this.vx, this.vz) > 14) { this.vx *= .8; this.vz *= .8; } const ox = this.x, oz = this.z; G.w.move(this, dt); if (!(this.fly > 0) && this.grounded && G.w.ground(this.x, this.z, this.y + .2) < this.y - 1) { this.x = ox; this.z = oz; this.vx = this.vz = 0; } if (this.y < p.y - 9 && this.hy > this.y + 8 && this.awake) { this.x = p.x; this.y = p.y + 1; this.z = p.z - 1; G.combo(3); this.big = false; this.die(); return; } if (this.y < -14 || this.y < p.y - 30) { this.x = this.hx; this.z = this.hz; this.y = G.w.ground(this.hx, this.hz, 99); this.vy = this.vx = this.vz = 0; } }
    this.yaw += ang(this.yaw, want) * Math.min(1, dt * (this.type === 'snapper' && this.st === 'bite' ? 0 : 8)); const q = this.squash, S = this.size * (this.pop < 1 ? this.pop * (2 - this.pop) : 1); m.root.position.set(this.x, this.y, this.z); m.root.rotation.set(tilt, this.yaw, 0); m.root.scale.set(S * (1 + q * .25) / Math.sqrt(sy), S * sy * (1 - q * .3), S * (1 + q * .25) / Math.sqrt(sy));
  }
}

const JUNK = ['#c8536b', '#1f8f88', '#e0a53c', '#5b3a86', '#4a90b8', '#f7b7c8', '#9fd8e8', '#7c4a3a', '#fff0cf', '#58b98f'];
export class Boss {
  constructor(G, o) {
    Object.assign(this, { G, x: o.x, z: o.z, y: G.w.ground(o.x, o.z, 99), layers: 3, st: 'intro', t: 2.2, vy: 0, yaw: 0, air: 0, squash: 0, r: 2.6, n: 0, rings: [], tears: 0 }); this.hx = o.x; this.hz = o.z; this.gy = this.y;
    this.g = new THREE.Group(); this.bits = []; const r = G.w.r; G.actors.add(this.g);
    for (let i = 0; i < 90; i++) { const k = i / 90, ph = Math.acos(1 - 2 * k), th = i * 2.4, R = 1.9 + r() * .35, sh = ['box', 'box', 'ball', 'cyl'][i % 4], s = .7 + r() * .6, m = piece(sh, JUNK[i % 10], Math.sin(ph) * Math.cos(th) * R * 1.12, 2.1 + Math.cos(ph) * R, Math.sin(ph) * Math.sin(th) * R, s, s * (sh === 'box' ? .55 : .9), s); if (m.position.z > .9 && Math.abs(m.position.x) < 1.5 && m.position.y > 1.1 && m.position.y < 3.7) { m.position.x += Math.sign(m.position.x || 1) * 1.3; m.position.z -= 1.1; } m.rotation.set(r() * 3, r() * 3, r() * 3); this.g.add(m); this.bits.push(m); }
    this.g.add(piece('ball', '#3b2448', 0, 2.1, 0, 3.9, 3.7, 3.7)); this.eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.add(piece('ball', '#fff3c4', 0, 0, 0, 1, 1.15, .5, true), piece('ball', '#20152e', 0, 0, .2, .46, .6, .24)); e.position.set(s * .72, 2.75, 1.95); this.g.add(e); return e; }); this.brow = [-1, 1].map(s => { const b = piece('box', '#7c4a3a', s * .75, 3.5, 2.05, 1.1, .26, .4); b.rotation.z = s * .3; this.g.add(b); return b; });
    this.g.add(piece('box', '#20152e', 0, 1.65, 2, 1.3, .5, .3)); for (let i = 0; i < 4; i++) this.g.add(piece('box', '#fff6e4', -.45 + i * .3, 1.78, 2.14, .22, .24, .1)); const h = piece('cone', '#e8e2f2', .4, 4.7, 0, 1.6, 1.6, 1.6); h.rotation.z = -.25; this.g.add(h);
    this.arms = [-1, 1].map(s => { const a = new THREE.Group(); for (let i = 0; i < 4; i++) a.add(piece('ball', i % 2 ? '#fff0cf' : '#c8536b', s * i * .5, -i * .3, .2 * i, .9, .8, .9)); a.position.set(s * 2.1, 2.5, .4); this.g.add(a); return a; });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 56), new THREE.MeshBasicMaterial({ color: '#ffb84d', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; m.visible = false; G.actors.add(m); this.rings.push({ m, R: 0, on: false }); }
  }
  bonk(dx, dz) { this.squash = Math.max(this.squash, .5); sfx('bonk'); if (this.st === 'dizzy' && this.tears < 18) { this.tears++; this.G.coins(this.x + (Math.random() - .5) * 2, this.y + 3, this.z + 2, 1); } this.G.fx.burst(this.x - dx * .1, this.y + 2, this.z + 1.8, '#fff0b8', 5, 3); }
  blast() { // struck by a Tidy Cannon
    const { G } = this; this.layers--; this.squash = 1; this.y = this.gy; this.vy = 0; sfx('boom'); G.shake(.7); G.hitstop = .12; this.bits.splice(0, 30).forEach((m, i) => { m.removeFromParent(); G.w.chips(this.x + (Math.random() - .5) * 3, this.y + 1 + Math.random() * 3, this.z + 1, [JUNK[i % 10]], 1, .7); }); G.coins(this.x, this.y + 3, this.z + 1, 14); G.fx.burst(this.x, this.y + 2, this.z + 1, '#ffd77a', 50, 11);
    if (this.layers <= 0) { this.st = 'dead'; this.t = 1.6; G.say('It is coming apart! Tidily!'); } else { this.st = 'dizzy'; this.t = 4; this.tears = 0; G.say(this.layers === 2 ? 'Direct hit! Zap it while it is dizzy, then find the next heap.' : 'One more cannon! It looks cross.'); }
  }
  ring(R = 0) { const r = this.rings.find(r => !r.on); if (r) { r.on = true; r.R = R + 1.5; r.m.visible = true; } }
  update(dt) {
    const { G } = this, p = G.p; this.t -= dt; this.squash = Math.max(0, this.squash - dt * 2.6); const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), rage = 3 - this.layers, S = .72 + this.layers * .12; let sy = 1, want = Math.atan2(dx, Math.abs(dz) + 5);
    if (this.st === 'intro') { this.y = this.gy + Math.max(0, this.t - 1.2) * 16; if (this.y === this.gy && !this.landed) { this.landed = true; sfx('slam'); G.shake(.8); this.squash = 1; } if (this.t < 0) this.next(); }
    else if (this.st === 'walk') { const sp = 1.9 + rage * .7; if (d > 3) { this.x += dx / d * sp * dt; this.z += dz / d * sp * dt; } this.x = Math.max(105, Math.min(125, this.x)); this.z = Math.max(-6, Math.min(4, this.z)); sy = 1 + Math.sin(G.time * 9) * .05; if (this.t < 0) this.attack(); }
    else if (this.st === 'crouch') { sy = .72; if (this.t < 0) { this.st = 'leap'; this.vy = 15; sfx('jump'); } }
    else if (this.st === 'leap') { this.vy -= 30 * dt; this.y += this.vy * dt; sy = 1.12; if (this.y <= this.gy) { this.y = this.gy; sfx('slam'); G.shake(.55); this.squash = 1; this.ring(); G.fx.burst(this.x, this.y + .2, this.z, '#ffcf7a', 30, 9); if (rage && this.again-- > 0) { this.st = 'crouch'; this.t = .45; } else { this.st = 'walk'; this.t = 2.2 - rage * .35; } } }
    else if (this.st === 'throw') { if (this.t < 0) { const T = 1.15; G.shoot(this.x, this.y + 4, this.z + .6, (dx + (Math.random() - .5) * 3 + p.vx * .5) / T, (p.y + .4 - this.y - 4) / T + 7 * T, (dz + (Math.random() - .5) * 2) / T, 'sock'); this.squash = .6; if (--this.shots > 0) this.t = .42; else { this.st = 'walk'; this.t = 2.1 - rage * .3; } } }
    else if (this.st === 'dizzy') { want = this.yaw + dt * 3; sy = .9; if (Math.random() < .2) G.fx.spark(this.x + (Math.random() - .5) * 2.5, this.y + 4.6, this.z, '#ffe28a', 1, .6); if (this.t < 0) { G.nextCannon(); this.next(); } }
    else if (this.st === 'dead') { sy = 1 + Math.sin(this.t * 50) * .1; if (this.t < 0) { this.gone = true; this.g.removeFromParent(); freeShapes(this.g); for (const r of this.rings) { r.m.removeFromParent(); r.m.geometry.dispose(); r.m.material.dispose(); } sfx('boom'); sfx('crumble'); G.shake(1); G.w.chips(this.x, this.y + 2, this.z, JUNK, 46, .7); G.fx.burst(this.x, this.y + 2.4, this.z, '#ffd77a', 110, 14); G.coins(this.x, this.y + 2.5, this.z, 50); G.bossDead(); return; } }
    if (d < this.r * S + .35 && p.y < this.y + 3.2 && this.st !== 'dizzy' && this.st !== 'dead' && !(this.st === 'leap' && this.y > p.y + 1.7)) G.hurt(this.x, this.z);
    for (const r of this.rings) if (r.on) { r.R += dt * (8 + rage); r.m.position.set(this.x, this.gy + .25, this.z); r.m.scale.set(r.R, r.R, 3); r.m.material.opacity = Math.min(1, (17 - r.R) / 5); if (Math.abs(d - r.R) < .55 && p.y < this.gy + .55) G.hurt(this.x, this.z); if (r.R > 17) { r.on = false; r.m.visible = false; } }
    this.yaw += ang(this.yaw, want) * Math.min(1, dt * 4); const q = this.squash; this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.yaw; this.g.scale.set(S * (1 + q * .22), S * sy * (1 - q * .28), S * (1 + q * .22)); const diz = this.st === 'dizzy'; this.eyes.forEach((e, i) => { e.scale.y = diz ? .35 : 1; e.rotation.z = diz ? G.time * 6 * (i ? 1 : -1) : 0; }); this.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (this.st === 'leap' || this.st === 'throw' ? 1.3 : diz ? -.5 : Math.sin(G.time * 5 + i * 3) * .3); });
  }
  next() { this.st = 'walk'; this.t = 1.3; }
  attack() { const k = this.n++ % 3, rage = 3 - this.layers; if (k === 0) { this.st = 'crouch'; this.t = .65; this.again = rage; } else if (k === 1) { this.st = 'throw'; this.t = .5; this.shots = 3 + rage; } else { this.st = 'walk'; this.t = 1; if (this.G.enemies.filter(e => !e.dead).length < 3) for (const s of [-1, 1]) this.G.spawn({ type: rage > 1 && s > 0 ? 'winder' : 'bunny', x: Math.max(103, Math.min(127, this.x + s * 4.5)), z: 3, awake: true }); } }
}
