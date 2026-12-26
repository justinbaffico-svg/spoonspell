// Moving parts of the Cutlery Drawer: the drawer itself, knives to slide down, and magnets that keep time.
import * as THREE from '../../../vendor/three.module.min.js';
const smooth = k => k * k * (3 - 2 * k), v = new THREE.Vector3(), w = new THREE.Vector3();

// Somebody in the kitchen keeps opening and shutting the drawer. k runs from 0 (shut, dark) to 1 (open, moonlit).
export function drawerCycle(L, o = {}) {
  const { G } = L, OPEN = o.open ?? 9, SHUT = o.shut ?? 7, SLIDE = o.slide ?? 3.4, ALL = OPEN + SHUT + SLIDE * 2, s = { k: 1, moving: 0, t: 0, onMove: null, wide: 0 }; let sun = 0, hemi = 0, was = 0;
  L.actor(() => { sun = G.view.sun.intensity; hemi = G.view.hemi.intensity; });
  // The time comes from the level clock, so bodies can ask for the position in their own update.
  // It begins shut and a moment from opening. Once `wide` is set, the drawer opens and stays open.
  const T0 = ALL - SLIDE - 2.6, phase = time => (time + T0) % ALL;
  s.at = time => { const t = phase(time), stay = s.wide ? smooth(Math.min(1, (time - s.wide) / 3)) : 0; return Math.max(stay, t < OPEN ? 1 : t < OPEN + SLIDE ? 1 - smooth((t - OPEN) / SLIDE) : t < OPEN + SLIDE + SHUT ? 0 : smooth((t - OPEN - SLIDE - SHUT) / SLIDE)); };
  L.every(() => {
    const t = phase(L.space.time); s.t = t; s.k = s.at(L.space.time); s.moving = s.wide ? 0 : t >= OPEN && t < OPEN + SLIDE ? -1 : t >= OPEN + SLIDE + SHUT ? 1 : 0;
    if (s.moving !== was) { if (s.moving) { G.emit('fold'); s.onMove?.(s.moving); } else if (was) { G.emit(s.k ? 'open' : 'land'); G.cam.shake(.2); } was = s.moving; }
    const light = .6 + .4 * s.k; if (sun) { G.view.sun.intensity = sun * light; G.view.hemi.intensity = hemi * (.9 + .1 * s.k); }
  });
  return s;
}

// A knife lying as a slide between two points: icy, and it carries you downhill in a shower of sparks.
export function slide(L, body, a, b, width = 5) {
  const { S } = L, A = v.set(...a).clone(), B = w.set(...b).clone(), d = B.clone().sub(A), len = d.length(); d.divideScalar(len); const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), up = new THREE.Vector3().crossVectors(d, right), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, d)), mid = A.clone().add(B).multiplyScalar(.5), at = (x, y, z) => mid.clone().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(d, z);
  body.add(S.box(width, .9, len, .3), { pos: at(0, -.45, 0), rot: q, color: '#dfe8f4', mat: 'metal', surface: { ice: true, tag: 'unsafe', slide: d.clone() } });
  body.deco(S.box(.9, .35, len - 1, .15), { pos: at(width / 2 + .3, -.5, 0), rot: q, color: '#ffffff', mat: 'metal' }); body.deco(S.box(width * .16, .06, len * .84, .03), { pos: at(-width * .28, .02, 0), rot: q, color: '#8fa3c4', mat: 'metal' });
  body.add(S.box(width * .8, 1.9, 7, .7), { pos: at(0, -.7, -len / 2 - 2.8), rot: q, color: '#7a1f35', mat: 'glaze' }); for (const z of [-1.8, .4]) body.deco(S.cyl(.42, 2.1), { pos: at(0, -.7, -len / 2 - 2.8 + z), rot: q, color: '#e8b04a', mat: 'brass' });
  return { at: (z, x = 0, y = 0) => at(x, y, -len / 2 + z), len, d };
}
// Runs all slides: speed, sparks and noise.
export function slides(L, o = {}) {
  const G = L.G, pull = o.pull || 27; let hum = 0;
  L.every(dt => {
    const p = G.p, s = p.grounded && p.ground?.surface?.slide; if (!s) return; p.vel.addScaledVector(s, pull * dt); const fast = p.vel.length();
    if (fast > 6) for (const side of [-.25, .25]) if (Math.random() < fast * 2.4 * dt) { v.copy(p.pos).addScaledVector(w.crossVectors(p.up, p.fwd), side).addScaledVector(p.up, .08); w.copy(p.vel).multiplyScalar(-.25).addScaledVector(p.up, 2 + Math.random() * 3); w.x += Math.random() * 3 - 1.5; w.z += Math.random() * 3 - 1.5; G.fx.add(v, w, ['#ffe28a', '#ffffff', '#ffb35c'], .4, .4); }
    if ((hum -= dt) < 0 && fast > 8) { hum = .3; G.emit('roll'); }
  });
}

// Magnet pads on a wall. pads: [{ pos, beat: 0 | 1 | null }]. Standing on one, the wall is down. Pads on beat 0 and 1 take turns; null is always on.
// face: which way the wall looks (unit vector). size: pad width.
export function magnets(L, pads, o) {
  const { S, G } = L, face = new THREE.Vector3(...o.face), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), face), size = o.size || 8, tall = o.tall || 7, HOLD = o.hold || 3.7, SHARE = o.share || 1.1, HALF = HOLD - SHARE, ALL = HALF * 2, list = [], age = m => (m.beat === null ? 0 : (L.space.time - m.beat * HALF + ALL) % ALL); // seconds since a pad came on
  for (const m of pads) {
    const b = L.body({ pos: m.pos, rot: q, name: 'magnet' }), red = m.beat === 1; b.add(S.box(size, 1, size, .35), { pos: [0, -.5, 0], color: '#3c4666', mat: 'metal' });
    b.deco(S.torus(size * .3, .3), { pos: [0, -.05, 0], color: '#e8b04a', mat: 'brass' });
    const lit = L.body({ pos: m.pos, rot: q }), color = m.beat === null ? '#ffcf5a' : red ? '#ff5a70' : '#5fc8ff'; lit.deco(S.cyl(size * .27, .1), { pos: [0, 0, 0], color, mat: 'glow' }); for (const e of [-1, 1]) { lit.deco(S.box(size * .92, .14, .22, .05), { pos: [0, .02, e * size * .45], color, mat: 'glow' }); lit.deco(S.box(.22, .14, size * .92, .05), { pos: [e * size * .45, .02, 0], color, mat: 'glow' }); }
    const f = b.gravity({ kind: 'dir', shape: S.box(size + 1.4, tall + 1, size + 1.4), pos: [0, tall / 2, 0], priority: 2 }); list.push({ ...m, b, lit, f, on: true, color });
  }
  L.every(dt => {
    const t = L.space.time % ALL; for (const m of list) {
      if (m.beat === null) continue; const s = age(m), on = s < HOLD, last = on && s > HOLD - .7; if (on !== m.on) { m.on = on; m.f.on = on; if (m.b.group.position.distanceTo(G.p.pos) < 30) G.emit(on ? 'plate' : 'ui', m.b.group.position); }
      m.lit.group.visible = on && (!last || Math.sin(t * 40) > 0); if (on && Math.random() < 5 * dt) { v.set(Math.random() - .5, .6, Math.random() - .5).multiplyScalar(size); v.y = 3.5; m.b.toWorld(v, v); w.copy(face).multiplyScalar(-7); G.fx.add(v, w, m.color, .35, .45); }
    }
  });
  list.age = i => age(list[i]); return list;
}

// Chevrons set into a floor, pointing the way on. list: [[x, y, z] on the surface, [dx, dz] the way they point].
export function chevrons(L, body, list, color = '#ffcf5a') {
  const { S } = L, bar = S.box(.42, .08, 1.7, .03); for (const [[x, y, z], [dx, dz]] of list) { const a = Math.atan2(dx, dz); for (const s of [-1, 1]) { const t = a + s * .85; body.deco(bar, { pos: [x + Math.sin(a) * .5 - Math.sin(t) * .7, y + .03, z + Math.cos(a) * .5 - Math.cos(t) * .7], rot: [0, t, 0], color, mat: 'glow', shadow: false }); } }
}
// Strings of little warm lights from one place to another. list: [from, to, how far they sag].
export function fairyLights(L, body, list, colors = ['#ffd98a', '#ffb35c', '#ff8fa8', '#9fe6ff']) {
  const bulb = new THREE.SphereGeometry(.75, 8, 6), wire = new THREE.CylinderGeometry(.07, .07, 1, 4), up = new THREE.Vector3(0, 1, 0); let n = 0;
  for (const [a, b, sag] of list) { const N = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 9), at = i => { const k = i / N; return new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k); };
    for (let i = 0; i < N; i++) { const p = at(i), q = at(i + 1), d = q.clone().sub(p), l = d.length(); body.deco(wire, { pos: p.clone().add(q).multiplyScalar(.5), rot: new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), scale: [1, l, 1], color: '#3a2a4a', mat: 'toy', shadow: false }); if (i) body.deco(bulb, { pos: p.clone().add(new THREE.Vector3(0, -.9, 0)), scale: [1, 1.35, 1], color: colors[n++ % colors.length], mat: 'glow', shadow: false }); } }
}

// A napkin stretched between four pegs. Whoever misses a tray or a ring is thrown back to where they last stood, with every biscuit still in hand. foot: how far down the pegs reach.
export function napkin(L, b, [x, y, z], [w, d], o = {}) {
  const { S } = L, foot = o.foot ?? -64, [c0, c1, c2] = o.colors || ['#fff3e2', '#4f8fd0', '#7fb4e4']; b.add(S.box(w, .5, d, .2), { pos: [x, y, z], color: c0, mat: 'cloth', surface: { tag: 'unsafe', onTouch: p => toss(L.G, p) } }); for (let i = 1; i < 6; i++) b.deco(S.box(w - .4, .54, .8, .1), { pos: [x, y + .01, z - d / 2 + i * d / 6], color: c1, mat: 'cloth' }); for (let i = 1; i < 8; i++) b.deco(S.box(.8, .55, d - .4, .1), { pos: [x - w / 2 + i * w / 8, y + .02, z], color: c2, mat: 'cloth' });
  for (const s of [-1, 1]) for (const t of [-1, 1]) { b.deco(S.cyl(.35, y + 1.2 - foot, .1), { pos: [x + s * (w / 2 + .4), (y + 1.2 + foot) / 2, z + t * (d / 2 + .4)], color: '#e8b04a', mat: 'brass' }); b.deco(S.sphere(.75), { pos: [x + s * (w / 2 + .4), y + 1.6, z + t * (d / 2 + .4)], color: '#ff7fa0', mat: 'glaze' }); }
}
function toss(G, p) {
  if (p.mode !== 'walk' || p.dead) return; const s = p.safe || p.check, to = s.pos.clone(), up = (s.up || p.up).clone(), from = p.pos.clone(); if (s.body) { to.applyMatrix4(s.body.group.matrixWorld); up.transformDirection(s.body.group.matrixWorld); } to.addScaledVector(up, .3); const d = from.distanceTo(to), high = 5 + d * .12;
  p.vel.set(0, 0, 0); p.fly({ time: Math.min(1.7, .8 + d * .03), up, quiet: true, keep: 0, at: (t, out) => out.lerpVectors(from, to, t).addScaledVector(up, Math.sin(t * Math.PI) * high) }); p.lost = 0; G.emit('bounce', from); G.cam.shake(.2); G.fx.confetti(from, up, { n: 24 });
}
