// Scenic flights and buttons that hang in the air.
import * as THREE from '../../../vendor/three.module.min.js';
const vec = p => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

// Buttons exactly where they are put (L.buttons drops them on the ground instead).
export function float(L, pts, up = [0, 1, 0], body = null) {
  L.actor(() => { for (const p of pts) L.G.coins.put(vec(p), vec(up), body); });
}

// A ring of buttons around an axis, handy for flying or jumping through.
export function hoop(L, at, axis, r, n) {
  const c = vec(at), z = vec(axis).normalize(), x = new THREE.Vector3(z.y, z.z, z.x).cross(z).normalize(), y = z.clone().cross(x);
  float(L, Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return c.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); }), y);
}

// A whisk whose flight goes through chosen points (`via`) on its way, with buttons strung along it.
// o: { time, buttons, on, note: what the goose says as it leaves }
export function tour(L, at, to, via, o = {}) {
  const handle = L.whisk(at, to, o.on === false ? { on: false } : {});
  L.actor(() => {
    const w = handle.actor, G = L.G, end = w.to, up = w.toUp || w.up;
    const route = from => new THREE.CatmullRomCurve3([from, from.clone().addScaledVector(w.up, 5), ...via.map(vec), end.clone().addScaledVector(up, 6), end], false, 'centripetal');
    w.go = () => {
      const line = route(G.p.pos.clone()), time = o.time || line.getLength() / 34; line.arcLengthDivisions = 300;
      G.p.fly({ time, up, at: (t, out) => line.getPointAt(Math.min(1, Math.max(0, t)), out) });
      G.fx.burst(w.pos.clone().addScaledVector(w.up, 1.5), { n: 40, speed: 9 }); if (o.note) G.say(o.note); o.onGo?.();
    };
    const n = o.buttons ?? 0; if (!n) return; const line = route(w.pos.clone());
    for (let i = 0; i < n; i++) G.coins.put(line.getPointAt(.12 + .72 * i / n), up);
  });
  return handle;
}

// Turns the camera toward `goal` while the hero is near `at`, so the next place to go is always in view.
export function outlook(L, at, goal, r = 4.5, o = {}) {
  L.actor(() => {
    const s = L.spot(at), dir = vec(goal).sub(s.pos).normalize(), rise = Math.asin(dir.dot(s.up)), flat = dir.addScaledVector(s.up, -dir.dot(s.up));
    L.cam(L.S.sphere(r), s.pos, { pitch: Math.max(-.32, Math.min(.42, .22 - rise * .75)), dist: 9, ...(flat.length() > .3 ? { dir: flat.normalize().toArray() } : {}), ...o });
  });
}
