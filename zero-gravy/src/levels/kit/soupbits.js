// Machinery for Soup Within Soup: linked bodies, the dive between layers, letters, and small actors.
import * as THREE from '../../../vendor/three.module.min.js';
import { merge } from '../../engine/sdf.js';
import { Actor } from '../../game/actor.js';
import { Whisk } from '../../game/things.js';
import { beam } from '../../game/parts.js';

export const K = 12; // every pot makes you this many times smaller
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const a = V(), b = V();

// One thing that exists at several sizes. Each copy hangs under a parent frame (the real room, the doll's
// house, the giant sky copy) with exactly the same local pose, so moving one moves them all.
export class Twin {
  // o: { pos, rot, paint(body, kind) }. frames: [{ body, kind: 'real' | 'mini' | 'sky', id }]
  constructor(L, frames, o) {
    this.pos = V(...(o.pos || [0, 0, 0])); this.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))); this.at = {};
    for (const f of frames) {
      const body = L.body({ name: 'twin', parent: f.body, pos: this.pos, rot: this.q, update: c => { c.group.position.copy(this.pos); c.group.quaternion.copy(this.q); } });
      o.paint(body, f.kind); this.at[f.id || f.kind] = body;
    }
  }
  turn(x, y, z) { this.q.setFromEuler(EU.set(x, y, z)); }
}
const EU = new THREE.Euler();

// Something small that answers to a whack. It never hurts anyone. o: { body, at (local), r, onHit(info), label }
export class Nudge extends Actor {
  constructor(G, o) { super(G, { r: o.r || .4, target: true, pos: o.body.toWorld(V(...o.at)), up: V(0, 1, 0), body: o.body }); this.onHit = o.onHit; this.label = o.label; this.isNudge = true; this.cool = 0; this.glint = Math.random() * 2; }
  heart(out = V()) { return out.copy(this.pos); }
  wake() { this.off = false; this.target = true; }
  retire() { this.off = true; this.target = false; } // done its job, so aiming skips it
  update(dt) {
    this.follow(); this.cool -= dt; const G = this.G; if (this.label && !this.off && G.p.pos.distanceTo(this.pos) < 4 && G.p.tools.mark === this) G.prompt(typeof this.label === 'function' ? this.label() : this.label, this);
    if (!this.off && (this.glint -= dt) < 0) { this.glint = 1.6; G.fx.add(this.pos, a.set(0, .5, 0), '#fff3c0', .5 + this.r, .8); }
  }
  // A swing reaches several things in the little house, so only the one being aimed at answers.
  hit(i) { const m = this.G.p.tools.mark; if (this.off || (m && m !== this && m.isNudge)) return false; if (this.cool > 0) return true; this.cool = .35; this.onHit(i); return true; }
}

// Family likeness: a small thing and the big thing it moves wear the same coloured ring, and the big one a shaft of
// light as well. Both beat faster while the small one is being aimed at. o: { color, r, y, rot, nudge() }
export class Kin {
  constructor(L, frames, twin, o) {
    this.o = o; this.G = L.G; this.twin = twin; const [x, y, z] = o.at || [0, .2, 0]; this.k = 0;
    this.rings = new Twin(L, frames, { pos: [0, 0, 0], paint: (body, kind) => { body.deco(L.S.torus(o.r, kind === 'mini' ? .3 : .2), { pos: [x, y, z], rot: o.rot, color: o.color, mat: 'glow', shadow: false }); if (kind === 'real') { this.light = beam(o.color, 16, o.r); this.light.position.set(x, y, z); body.group.add(this.light); } } });
  }
  update(dt, t) {
    const n = this.o.nudge(), G = this.G, on = n && !n.off ? 1 : 0, aimed = on && G.p.tools.mark === n && G.p.pos.distanceTo(n.pos) < 5; this.k += (on - this.k) * ease(5, dt); this.rings.pos.copy(this.twin.pos); this.rings.q.copy(this.twin.q);
    const s = this.k * (1 + Math.sin(t * (aimed ? 11 : 3)) * (aimed ? .16 : .05) + (aimed ? .12 : 0)); for (const id in this.rings.at) { const g = this.rings.at[id].group; g.visible = this.k > .03; g.scale.setScalar(Math.max(.01, s)); } this.light.material.uniforms.k.value = this.k * (aimed ? .7 : .3);
  }
}

// The usual whisk launcher, but it takes you up a layer instead of across a gap.
export class Lift extends Whisk {
  constructor(G, o) { super(G, { ...o, to: o.pos.clone().add(V(0, 9, 0)) }); this.leave = o.leave; }
  update(dt) { super.update(dt); if (this.near && this.on_ && !this.busy) this.G.prompt('{use} Back upstairs', this); }
  go() { this.leave(); }
}

// A swirl of soup that closes over the picture like an iris. k = 0 open, 1 shut.
export class Iris {
  constructor(G) {
    this.k = 0; this.want = 0; this.rate = 2; this.time = 0;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, uniforms: { k: { value: 0 }, t: { value: 0 }, asp: { value: 1.7 }, a: { value: new THREE.Color('#d8402a') }, b: { value: new THREE.Color('#ffb066') } },
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform float k, t, asp; uniform vec3 a, b;
        void main(){ vec2 p = v * vec2(asp, 1.); float r = length(p), n = atan(p.y, p.x);
          float arm = sin(n * 3. + r * 5. - t * 9.) * .5 + .5, edge = (1. - k) * (length(vec2(asp, 1.)) + .5) - .25 * arm;
          float on = smoothstep(edge - .05, edge + .05, r); vec3 c = mix(a, b, smoothstep(.35, .8, sin(n * 3. + r * 9. - t * 9.) * .5 + .5) * .55); c += smoothstep(.09, 0., abs(r - edge)) * b * .7;
          gl_FragColor = vec4(c, on * step(.001, k)); }` });
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.m.frustumCulled = false; this.m.renderOrder = 999; this.m.visible = false; G.space.root.add(this.m); this.G = G;
  }
  colors(x, y) { this.mat.uniforms.a.value.set(x); this.mat.uniforms.b.value.set(y); }
  update(dt) {
    this.time += dt; this.k += Math.max(-this.rate * dt, Math.min(this.rate * dt, this.want - this.k)); const u = this.mat.uniforms; u.k.value = this.k; u.t.value = this.time; u.asp.value = this.G.view.cam.aspect; this.m.visible = this.k > .001;
  }
}

// ---- letters ------------------------------------------------------------------
// Strokes on a grid 4 wide and 6 tall, drawn as pasta: round noodles.
const FONT = {
  A: [[0, 0, 2, 6, 4, 0], [.8, 2.2, 3.2, 2.2]], B: [[0, 0, 0, 6, 2.8, 6, 3.6, 4.7, 2.8, 3.3, 0, 3.3], [2.8, 3.3, 4, 1.7, 2.9, 0, 0, 0]], C: [[4, 5, 2.6, 6, 1, 5.6, 0, 3.8, 0, 2.2, 1, .4, 2.6, 0, 4, 1]], D: [[0, 0, 0, 6, 2.2, 6, 4, 4, 4, 2, 2.2, 0, 0, 0]],
  E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3.1, 3, 3.1]], F: [[4, 6, 0, 6, 0, 0], [0, 3.1, 3, 3.1]], G: [[4, 5, 2.6, 6, 1, 5.6, 0, 3.8, 0, 2.2, 1, .4, 2.8, 0, 4, 1, 4, 2.8, 2.4, 2.8]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  I: [[2, 0, 2, 6], [.8, 0, 3.2, 0], [.8, 6, 3.2, 6]], J: [[4, 6, 4, 1.8, 3, .2, 1.4, 0, 0, 1.4]], K: [[0, 0, 0, 6], [4, 6, 0, 2.7], [1.3, 3.7, 4, 0]], L: [[0, 6, 0, 0, 4, 0]], M: [[0, 0, 0, 6, 2, 2.6, 4, 6, 4, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]],
  O: [[1.4, 0, 0, 1.8, 0, 4.2, 1.4, 6, 2.6, 6, 4, 4.2, 4, 1.8, 2.6, 0, 1.4, 0]], P: [[0, 0, 0, 6, 2.8, 6, 4, 4.6, 2.8, 3, 0, 3]], Q: [[1.4, 0, 0, 1.8, 0, 4.2, 1.4, 6, 2.6, 6, 4, 4.2, 4, 1.8, 2.6, 0, 1.4, 0], [2.4, 1.8, 4.2, -.4]], R: [[0, 0, 0, 6, 2.8, 6, 4, 4.6, 2.8, 3, 0, 3], [2, 3, 4, 0]],
  S: [[3.9, 5, 2.6, 6, 1.2, 6, .1, 4.8, 1, 3.5, 3, 2.6, 3.9, 1.3, 2.8, 0, 1.2, 0, 0, 1]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], U: [[0, 6, 0, 1.6, 1.3, 0, 2.7, 0, 4, 1.6, 4, 6]], V: [[0, 6, 2, 0, 4, 6]], W: [[0, 6, 1, 0, 2, 3.6, 3, 0, 4, 6]], X: [[0, 0, 4, 6], [0, 6, 4, 0]], Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]], Z: [[0, 6, 4, 6, 0, 0, 4, 0]],
  '?': [[0, 4.8, 1.2, 6, 2.8, 6, 4, 4.8, 3.6, 3.6, 2, 2.6, 2, 1.7], [2, .1, 2, .3]], '!': [[2, 6, 2, 1.8], [2, .1, 2, .3]],
};
const Y = V(0, 1, 0), glyphs = new Map();
// Geometry of one letter, 1 m tall, standing on its feet and centred. fat: noodle thickness.
export function letter(ch, fat = .085) {
  const id = ch + fat; if (!glyphs.has(id)) {
    const parts = []; for (const s of FONT[ch] || FONT['?']) for (let i = 0; i + 3 < s.length; i += 2) { const p = V((s[i] - 2) / 6, s[i + 1] / 6, 0), q = V((s[i + 2] - 2) / 6, s[i + 3] / 6, 0), d = q.clone().sub(p), g = new THREE.CapsuleGeometry(fat, d.length(), 4, 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, 0); parts.push(g); }
    glyphs.set(id, merge(parts));
  } return glyphs.get(id).clone();
}

// Pasta letters that swim about and settle into words, one word after another.
// o: { at, words, size, face: angle about Y, hold: seconds per word, lean, color }
export class Words {
  constructor(L, o) {
    this.o = { size: 3, hold: 7, lean: .25, ...o }; this.t = 0; this.i = -1; this.root = new THREE.Group(); this.root.position.set(...o.at); this.root.rotation.y = o.face || 0; L.space.root.add(this.root);
    this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.color || '#ffc561').multiplyScalar(1.5) }); this.dim = 1;
    // Enough of each letter for the greediest word.
    const need = {}; for (const w of [...this.o.words, ...(o.secret || [])]) { const n = {}; for (const c of w) if (c !== ' ') { n[c] = (n[c] || 0) + 1; need[c] = Math.max(need[c] || 0, n[c]); } }
    this.list = []; for (const c in need) for (let i = 0; i < need[c]; i++) { const m = new THREE.Mesh(letter(c), this.mat); m.scale.setScalar(this.o.size); const s = { c, m, to: V(), k: L.rnd() * 6.28, used: false, up: 0 }; this.loose(s, L.rnd); m.position.copy(s.to); this.root.add(m); this.list.push(s); }
    this.next(L.rnd); this.rnd = L.rnd;
  }
  loose(s, rnd) { s.used = false; const w = this.o.size * 4; s.to.set((rnd() - .5) * w, -this.o.size * .72, (rnd() - .5) * w * .5 + this.o.size); }
  next(rnd = this.rnd) { this.i = (this.i + 1) % this.o.words.length; this.spell(this.o.words[this.i], rnd); }
  spell(w, rnd = this.rnd) {
    const z = this.o.size, gap = z * .88; for (const s of this.list) this.loose(s, rnd);
    [...w].forEach((c, i) => { const s = this.list.find(l => l.c === c && !l.used); if (s) { s.used = true; s.to.set((i - (w.length - 1) / 2) * gap, 0, 0); } });
  }
  // Says one of the secret words and stops there.
  shout(w) { this.o.words = [w]; this.frozen = false; this.spell(w); }
  // eye: where the reader is. Words always turn to be read.
  update(dt, eye) {
    if (eye) { const want = Math.atan2(eye.x - this.root.position.x, eye.z - this.root.position.z), turn = Math.atan2(Math.sin(want - this.root.rotation.y), Math.cos(want - this.root.rotation.y)); this.root.rotation.y += turn * ease(1.5, dt); }
    if (!this.frozen) { this.t += dt; if (this.t > this.o.hold && this.o.words.length > 1) { this.t = 0; this.next(); } }
    const k = ease(1.3, dt); for (const s of this.list) { if (!this.frozen) s.k += dt; s.m.position.lerp(b.set(s.to.x, s.to.y + Math.sin(s.k * 1.3) * .08 * this.o.size, s.to.z), k); s.up += ((s.used ? 1 : 0) - s.up) * k; s.m.rotation.set(-1.45 + s.up * (1.45 - this.o.lean), Math.sin(s.k * .7) * .12, Math.sin(s.k) * .07 + (1 - s.up) * 2); }
  }
}

// Turns a floating body about a horizontal hinge so that it stays level while the pot round it tips.
export function hingeX(group, pivot, home, angle) { group.quaternion.setFromAxisAngle(X, -angle); group.position.copy(home).sub(pivot).applyQuaternion(group.quaternion).add(pivot); }
const X = V(1, 0, 0);

// A gentle curve through the air between two points, with a corkscrew that fades out.
export function arc(from, to, high, twirl = 0) { return (t, out) => { const u = 1 - t; out.copy(from).multiplyScalar(u).addScaledVector(to, t); out.y += 4 * high * t * u; if (twirl) { const r = twirl * Math.sin(Math.PI * t); out.x += Math.sin(t * 12) * r; out.z += Math.cos(t * 12) * r; } return out; }; }
