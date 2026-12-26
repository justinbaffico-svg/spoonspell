// A patient friend for people who have not seen the level before. It watches one question, "what is there to do
// now?", and helps a little more the longer the answer stays the same: first a shaft of light over the next thing,
// then a line from the goose, then a plainer one. As soon as something changes it goes quiet again.
//   coach(L, { now: () => 'name of the present job' or null, jobs: { name: { at, wait, say } } })
//   at: [x, y, z], a Vector3, or a function returning one (null hides the light). wait: seconds before the light comes up.
//   up: [x, y, z] or a function, for places with another idea of down. size, tall: how wide and high (1 = 40 m) the light is.
//   say: [[seconds, line], ...]. Each line is said once in a visit, and the clock only runs while the hero is free to act.
import * as THREE from '../../../vendor/three.module.min.js';
import { beam } from '../../game/parts.js';
const at = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3();

export function coach(L, o) {
  const { G } = L, state = { job: null, t: 0, pause: 0, quiet: false }, said = new Set(), light = beam(o.color || '#9ff5e6', o.tall || 40, 1), ring = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 8, 56).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: o.color || '#9ff5e6', transparent: true, opacity: .8, depthWrite: false })), k = light.material.uniforms.k;
  L.actor(() => { G.space.root.add(light, ring); light.visible = ring.visible = false; return light; }); let shown = 0;
  L.every(dt => {
    const p = G.p; if (!p) return; const name = G.over ? null : o.now(), job = o.jobs[name]; if (name !== state.job) { state.job = name; state.t = 0; }
    const busy = p.mode !== 'walk' || p.dead || G.cam.shot || state.quiet; if (!busy) state.t += dt;
    const spot = job && !busy ? (typeof job.at === 'function' ? job.at() : job.at) : null; if (spot && state.t > (job.wait ?? 5)) { spot.isVector3 ? at.copy(spot) : at.set(...spot); const far = Math.min(1, Math.max(0, (at.distanceTo(p.pos) - 2) / 6)); shown += (.12 + .88 * far - shown) * (1 - Math.exp(-2.5 * dt)); } else shown *= Math.exp(-6 * dt);
    light.visible = ring.visible = shown > .02; if (light.visible) { const d = G.view.cam.position.distanceTo(at); light.position.copy(at); if (job?.up) up.set(...(typeof job.up === 'function' ? job.up() : job.up)); else if (job) up.copy(UP); light.quaternion.setFromUnitVectors(UP, up); ring.quaternion.copy(light.quaternion); k.value = shown * .5; const s = job?.size || 1, w = s * (1 + d * .012); light.scale.set(w, job?.tall || 1, w); ring.position.copy(at).addScaledVector(up, .25 + Math.sin(G.time * 3) * .15); ring.scale.setScalar(s * (1.1 + Math.sin(G.time * 3) * .12)); ring.material.opacity = shown * .85; }
    if (job?.say && !busy) for (const [t, line] of job.say) if (state.t > t && !said.has(line)) { said.add(line); G.say(line); break; }
  });
  return state;
}
