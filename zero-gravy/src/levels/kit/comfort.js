// Keeps the picture steady. The camera normally turns faster the further it has to go, which for half a turn is dizzying;
// here it has a top speed instead, gentler still when the player has asked for a calm camera.
import * as THREE from '../../../vendor/three.module.min.js';
import * as S from '../../engine/sdf.js';
import { input } from '../../engine/input.js';

const RATE = 5, WAIT = .9; // how eagerly small tilts are followed (radians a second per radian to go); seconds since the player last looked round
const flat = new THREE.Vector3(), side = new THREE.Vector3();

// roll: fastest tilt in radians a second when "down" changes. swing: fastest turn toward the way a camera rule faces.
// Call it last in build(), when every camera rule of the level exists.
export function steadyCamera(L, { roll = 2.1, swing = 1.1 } = {}) {
  const G = L.G; G.views.unshift({ shape: S.box(4000, 4000, 4000), m: new THREE.Matrix4(), o: {} }); // so that places without a rule of their own are covered too
  for (const v of G.views) if (v.o.dir) { v.o.toward = v.o.dir; v.o.dir = null; } // we do the turning, slowly
  L.every(dt => {
    const zone = G.cam.zone, calm = G.save.opts.calm; if (!zone) return;
    const left = G.cam.up.angleTo(G.p.up); zone.eager ??= zone.upRate ?? RATE; zone.upRate = Math.min(zone.eager * (calm ? .7 : 1), roll * (calm ? .6 : 1) / Math.max(.05, left));
    if (!zone.toward || input.looked < WAIT || left > .3 || !G.p.grounded) return;
    flat.copy(zone.toward).addScaledVector(G.cam.up, -zone.toward.dot(G.cam.up)); if (flat.lengthSq() < .01) return; const ang = Math.abs(Math.atan2(side.crossVectors(G.cam.f, flat).dot(G.cam.up), G.cam.f.dot(flat)));
    if (ang > .02) G.cam.turn(zone.toward, Math.min(1, Math.min(swing * (calm ? .6 : 1), ang * 2.5) * dt / ang));
  });
}

// A moment to look: the hero stands still while a camera shot plays. Any press of jump or zap cuts it short.
export function scene(G, secs, shot) {
  const p = G.p, until = G.time + secs; p.mode = 'hold'; if (shot) G.cam.cut({ time: secs + .6, blend: .6, ...shot });
  const wait = () => {
    if (p !== G.p || p.mode !== 'hold' || G.over) return; if (G.time < until && !input.hit.jump && !input.hit.zap) return void G.after(0, wait);
    p.mode = 'walk'; const s = G.cam.shot; if (s && s.time - s.t > s.blend) s.time = s.t + s.blend; // let the shot fade back at once
  };
  G.after(.6, wait);
}
