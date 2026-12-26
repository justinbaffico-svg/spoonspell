// Help for people who have never held this game before: controls taught one at a time, flags that are hard to miss,
// and an opening flight that shows the whole place. (coach.js answers a different question: "where now?")
import * as THREE from '../../../vendor/three.module.min.js';
import { input } from '../../engine/input.js';
const V = () => new THREE.Vector3(), vec = p => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

// Shows a small prompt until the player has done the thing once, then never again on this saved game. Anybody who
// already knows it never sees the prompt at all. steps: [{ id, show, done(p, dt), when(p), wait, max }]
//   done: true once they have managed it. when: only bring it up in the right place. max: seconds before we give up asking.
export function teach(L, steps) {
  const { G } = L, known = G.save.flags ||= {};
  L.every(dt => {
    const p = G.p; if (!p || G.over) return; const busy = p.mode !== 'walk' || p.dead || G.cam.shot; let shown = false;
    for (const s of steps) {
      const key = 'learnt.' + s.id; if (known[key]) continue; if (s.done(p, dt)) { known[key] = true; continue; }
      if (busy || shown || (s.when && !s.when(p))) continue; shown = true; s.t = (s.t || 0) + dt; if (s.t < (s.wait || 0)) continue; if (s.t > (s.wait || 0) + (s.max || 15)) known[key] = true; else G.prompt(s.show);
    }
  });
}
// Lessons that more than one level can use. Each call makes a fresh copy.
const long = (test, secs) => { let t = 0; return (p, dt) => { if (test(p)) t += dt; return t > secs; }; };
export const LESSONS = {
  move: (o = {}) => ({ id: 'move', show: '{move} Run about', done: long(p => p.vel.lengthSq() > 9 && p.grounded, .9), wait: 1.2, max: 40, ...o }),
  look: (o = {}) => ({ id: 'look', show: '{look} Look around', done: long(() => Math.abs(input.lx) + Math.abs(input.ly) > 1e-4, .35), wait: .8, max: 9, ...o }),
  jump: (o = {}) => ({ id: 'jump', show: '{jump} Jump', done: p => p.jumping, wait: .6, max: 25, ...o }),
  hop: (o = {}) => ({ id: 'hop', show: '{jump} in mid-air: hop again', done: p => p.hops > 0 && p.air > 0, wait: .3, max: 14, ...o }),
  glide: (o = {}) => ({ id: 'glide', show: 'Hold {jump} to glide on your hat', done: long(p => p.gliding, .4), wait: .2, max: 14, ...o }),
  zap: (o = {}) => ({ id: 'zap', show: '{zap} Swing your spoon', done: () => !!input.hit.zap, max: 14, ...o }),
  dash: (o = {}) => ({ id: 'dash', show: '{dash} Dash', done: p => p.dashT > 0, wait: 1, max: 10, ...o }),
};

// A checkpoint that counts as soon as somebody walks past it. After that first time it has to be touched, as usual.
export function flag(L, at, r = 5) {
  L.check(at); L.actor(() => { const c = L.G.actors.at(-1); let met = false; L.every(() => { const p = L.G.p; if (met || !p?.grounded || p.dead || p.mode !== 'walk' || p.pos.distanceTo(c.pos) > r) return; met = true; if (!c.done) c.touch(p); }); return c; });
}

// The camera flies along `pts` while looking along `looks`, and ends up behind the hero. Any button, or a second of
// steering, cuts it short. o: { time, fov, up: which way is up at the start (it rolls round to the hero's own) }
export function opening(L, pts, looks, o = {}) {
  const { G } = L, A = new THREE.CatmullRomCurve3(pts.map(vec), false, 'centripetal'), B = new THREE.CatmullRomCurve3(looks.map(vec), false, 'centripetal'), a = V(), b = V(), time = o.time || 6, soft = t => t * t * (3 - 2 * t); let shot = null, push = 0; const roll = new THREE.Vector3(...(o.up || [0, 1, 0])).normalize(), from = roll.clone(), UP = new THREE.Vector3(0, 1, 0);
  const k = t => soft(Math.min(1, t / (time - .4)));
  let begun = false; // the first step sets it off, because entering a level clears the camera
  L.every(dt => {
    if (!begun) { begun = true; G.cam.cut({ pos: t => { roll.copy(from).lerp(UP, soft(Math.min(1, t / time * 1.7))).normalize(); return A.getPoint(k(t), a); }, look: t => B.getPoint(k(t), b), up: roll, fov: o.fov || 60, time, blend: 1.1 }); shot = G.cam.shot; shot.t = 1.1; return; } // already under way as the curtain opens
    if (!shot || G.cam.shot !== shot) return; const I = input; push = Math.hypot(I.mx, I.my) > .4 ? push + dt : 0; if (I.hit.jump || I.hit.zap || I.hit.use || I.hit.dash || push > .9) { shot.time = Math.min(shot.time, shot.t + .9); shot.blend = .9; shot = null; }
  });
}
