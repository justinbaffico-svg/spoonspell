// Moving scenery: trays and lifts that follow a path, and turntables. Used through L.tray, L.mover and L.spinner.
import * as THREE from '../../vendor/three.module.min.js';
import * as S from '../engine/sdf.js';
const vec = p => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)), smooth = k => k * k * (3 - 2 * k), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4();

// A platform that visits each point in turn, slowing down at every stop.
export function rail(L, points, o) {
  const pts = points.map(vec), stops = o.loop ? pts.length : pts.length - 1, speed = o.speed ?? 4, pause = o.pause ?? 1, ride = { on: o.on !== false, leg: 0, dir: 1, t: 0, wait: o.delay ?? pause, at: 0 };
  const leg = i => [pts[i % pts.length], pts[(i + 1) % pts.length]];
  const body = L.body({ pos: pts[0], rot: o.rot, ...o.body, update: (b, time, dt) => {
    if (!ride.on) return; if (ride.wait > 0) { ride.wait -= dt; return; } const [A, B] = leg(ride.leg), len = Math.max(.01, A.distanceTo(B)); ride.t = Math.min(1, ride.t + dt * speed / len);
    const k = ride.dir > 0 ? ride.t : 1 - ride.t; b.group.position.lerpVectors(A, B, pause > 0 ? smooth(k) : k); if (o.face) { v.copy(B).sub(A).multiplyScalar(ride.dir).setY(0); if (v.lengthSq() > .01) { q.setFromRotationMatrix(m.lookAt(v, O, Y)); b.group.quaternion.slerp(q, 1 - Math.exp(-3 * dt)); } }
    if (ride.t < 1) return; ride.t = 0; ride.wait = pause; ride.at = ride.dir > 0 ? (ride.leg + 1) % pts.length : ride.leg; o.onArrive?.(ride.at);
    if (o.loop) ride.leg = (ride.leg + 1) % stops; else if (ride.leg + ride.dir < 0 || ride.leg + ride.dir >= stops) ride.dir *= -1; else ride.leg += ride.dir;
  } });
  body.ride = ride; body.unsafe = true; const [w, h, d] = Array.isArray(o.size) ? o.size : [4, .5, 4], shape = o.shape || (Array.isArray(o.size) || !o.size ? S.box(w, h, d, Math.min(.16, h / 2)) : o.size), H = shape.h ?? h;
  body.add(shape, { pos: [0, -H / 2, 0], color: o.color || '#e0b04c', mat: o.mat, surface: o.surface });
  if (o.tray) { for (const [x, z, a, b] of [[0, d / 2 - .1, w, .2], [0, -d / 2 + .1, w, .2], [w / 2 - .1, 0, .2, d], [-w / 2 + .1, 0, .2, d]]) body.add(S.box(a, .22, b, .1), { pos: [x, .08, z], color: '#ffd35c', mat: 'brass' }); for (const s of [-1, 1]) body.deco(new THREE.TorusGeometry(.55, .1, 10, 24, Math.PI), { pos: [s * w / 2, -.05, 0], rot: [0, 0, -s * Math.PI / 2], color: '#ffd35c', mat: 'brass' }); }
  pull(body, o, w, d); return body;
}
const O = new THREE.Vector3();

// A disc that turns about its own Y axis (tilt it with rot or axis).
export function turntable(L, pos, o) {
  const r = o.r ?? 5, h = o.h ?? .6, shape = o.shape || S.cyl(r, h, Math.min(.2, h / 3)), tilt = new THREE.Quaternion(); if (o.axis) tilt.setFromUnitVectors(Y, vec(o.axis).normalize()); else if (o.rot) tilt.setFromEuler(new THREE.Euler(...o.rot));
  const body = L.body({ pos, rot: tilt, ...o.body, update: (b, t, dt) => { b.angle += b.spin * dt; b.group.quaternion.copy(tilt).multiply(q.setFromAxisAngle(Y, b.angle)); } }); body.angle = 0; body.spin = o.speed ?? .6;
  body.add(shape, { pos: [0, -(shape.h ?? h) / 2, 0], color: o.color || '#fff6e6', mat: o.mat || 'glaze', surface: o.surface });
  if (!o.shape && o.plain !== true) { body.deco(S.torus(r * .96, .07), { pos: [0, .01, 0], color: o.trim || '#ffb35c' }); body.deco(S.torus(r * .5, .05), { pos: [0, 0, 0], color: o.trim || '#ffb35c' }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; body.deco(S.sphere(.22), { pos: [Math.cos(a) * r * .73, 0, Math.sin(a) * r * .73], scale: [1, .25, 1], color: i % 2 ? '#c8536b' : '#2fb3a4' }); } }
  pull(body, o, r * 2, r * 2); return body;
}
// gravity: true gives the ride its own ordinary down (needed only where the level has none); a number sets how high it reaches.
function pull(body, o, w, d) { if (!o.gravity) return; const t = o.gravity === true ? 7 : o.gravity; body.gravity({ kind: 'dir', shape: S.box(w + 2, t + 3, d + 2), pos: [0, t / 2 - 1.5, 0], priority: o.priority }); }
