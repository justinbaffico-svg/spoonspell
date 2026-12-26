// Puts things on the ceiling, for rooms where the hero can flip. The builder drops things down; this drops them up.
import * as THREE from '../../../vendor/three.module.min.js';
import { Prop, Switch, Plate } from '../../game/things.js';
const vec = p => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);

export function ceiling(L) {
  const { G } = L;
  // First solid above a point.
  const spot = (at, lift = 0) => { const p = vec(at), h = G.space.sweep(p, UP, 60, .02); return { pos: (h ? h.point : p).addScaledVector(DOWN, lift), up: DOWN.clone(), body: h?.c.body.dynamic ? h.c.body : null }; };
  const place = (Kind, at, o) => { const h = {}; L.actor(() => h.actor = G.add(new Kind(G, { ...spot(at), ...o }))); return h; };
  return {
    spot,
    buttons(pts, lift = .6) { L.actor(() => { for (const p of pts) { const s = spot(p, lift); G.coins.put(s.pos, s.up, s.body); } }); },
    prop: (kind, at, o = {}) => place(Prop, at, { kind, ...o }),
    switch: (at, onHit, o = {}) => place(Switch, at, { onHit, ...o }),
    plate: (at, onChange, o = {}) => place(Plate, at, { onChange, ...o }),
    // A creature that lives on the ceiling: same creature, other opinion.
    enemy(type, at, o = {}) { const h = {}; L.actor(() => { const s = spot(at, .05), e = h.actor = G.spawn(type, s.pos, { up: s.up, ...o }), b = e.body; if (b) { b.pos.copy(s.pos); b.flipped = true; b.field = null; b.settle(); b.snapDown(3); e.home?.copy(b.pos); } }); return h; },
  };
}
