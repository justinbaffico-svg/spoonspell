// Plays The Cutlery Drawer through normal inputs and takes all three ladles.
export default async B => {
  const { G, b, V, go, leap, step, wait, tap, note } = B, p = G.p, vec = a => (a.isVector3 ? a.clone() : new V(...a)), body = n => G.space.bodies.find(o => o.name === n);
  const flat = (a, to = p.pos) => { const d = vec(a).sub(to); return d.addScaledVector(p.up, -d.dot(p.up)).length(); };
  // Runs toward a point until something is true, without minding falls or slides.
  const push = (at, until, max = 900, o = {}) => { note(o.note || 'push ' + (typeof at === 'function' ? '' : at)); for (let i = 0; i < max; i++) { if (until()) { B.clear(); return true; } b.dir = vec(typeof at === 'function' ? at(i) : at).sub(p.pos); b.push = 1; b.jump = !!o.jump?.(i); if (o.tool) b.tool = true; step(); } B.clear(); if (o.soft) return false; B.fail('push timed out'); };
  wait(() => p.mode === 'walk', 900);
  // Terrace
  go([0, 0, 13]); push([0, -5, 26], () => p.pos.z > 24 && p.pos.y < -2, 400, { jump: i => i < 14 }); push([0, 0, 38], () => p.pos.z > 37.5 && p.grounded && p.up.y > .9, 500, { jump: i => p.pos.z > 32 && i % 40 < 22 });
  go([-2, 0, 40]); leap([-2, 1.8, 44], { near: 2 }); leap([1.4, 3, 47.4], { near: 2 }); go([-1, 0, 53], { until: () => p.pos.z > 52 && p.pos.y < 1 }); B.fight(8); go([-3, 0, 57.5], { near: 1.2 }); go([0, 0, 59]);
  // Knives
  push([0, -13, 102], () => p.pos.z > 101, 700, { jump: i => i < 8 || (p.pos.z > 80 && p.pos.z < 86 && i % 30 < 6) }); push([2.6, -16, 114], () => p.pos.z > 110 && p.grounded, 400, { jump: i => i < 16 }); push(() => [2 + (p.pos.z - 111) * .21 + .6, 0, p.pos.z + 8], () => p.pos.z > 142.5, 700); push([7, -28, 153], () => p.pos.z > 150 && p.grounded, 400, { jump: i => i < 16 }); push(() => [7 - (p.pos.z - 151) * .2 + 1, 0, p.pos.z + 8], () => p.pos.z > 184 && p.grounded, 900); go([-4, -38, 188], { near: 1.4 });
  B.fight(12, [0, -38, 200]);
  // Spoon Feeding
  go([0, -38, 214]); go([-2, -38, 222], { near: 1.3 }); note('ring for service'); const seat = () => body('catapult').toWorld([0, 1.2, -5.2]); push(seat, () => flat(seat()) < .8 && p.grounded, 400, { jump: i => flat(seat()) < 4.6 && i % 50 < 20 }); const bell = G.actors.find(a => a.constructor.name === 'Switch' && a.pos.distanceTo(new V(-5, -32.6, 230.5)) < 3);
  for (let i = 0; i < 200 && p.mode !== 'fly'; i++) { b.dir = bell.pos.clone().sub(p.pos); b.push = .08; b.zap = i < 60 && i % 20 < 2; step(); } B.clear(); if (p.mode !== 'fly') B.fail('the spoon did not fire'); wait(() => p.mode !== 'fly' && p.grounded, 600); B.ladle(1); go([41, -13, 260]); B.whisk([43, -13, 259.5]);
  // Ferry
  const ferry = body('ferry'); go([10, -38, 200]); go([15.6, -38, 196]); wait(() => ferry.group.position.x < 25.8 && !ferry.moving, 2400); go(() => ferry.toWorld([0, 0, 0]), { near: 1.4 }); wait(() => ferry.group.position.x > 43.8, 2400); go([56, -38, 196]); go([59, -38, 197]);
  // Fork towers
  tap('two'); const swing = (hook, from, land) => { note('hook ' + hook); for (let t = 0; t < 6; t++) { go(from, { near: 1 }); const h = vec(hook); G.cam.f.copy(h.clone().sub(p.pos)).setY(0).normalize(); for (let i = 0; i < 90 && p.mode === 'walk'; i++) { b.dir = h.clone().sub(p.pos); b.push = .03; if (i > 40) b.tool = i % 30 < 3; step(); } B.clear(); for (let i = 0; i < 300 && (p.mode !== 'walk' || !p.grounded); i++) step(); if (p.pos.distanceTo(vec(land)) < 4) return; } B.fail('hook missed'); };
  swing([67, -31, 191.5], [59, -38, 197], [72.4, -27, 186.4]); swing([80, -19.5, 176.5], [72.4, -27, 185.8], [84, -16, 166.8]); swing([77, -8.5, 157.5], [83, -16, 166.4], [70.6, -5, 152.6]); swing([61.5, 2, 150.5], [69.5, -5, 152.5], [57, 4, 150]);
  // Magnet rack: hop on in time with the beat
  go([56, 4, 152]); const wall = () => p.up.z > .8; push([53, 4, 143], wall, 300); wait(() => p.grounded, 120); const pads = G.space.bodies.filter(o => o.name === 'magnet'), on = i => pads[i].fields[0].on; go([50, 9, 143], { near: 1 });
  for (let i = 1; i < 6; i++) { const at = pads[i].group.position; note('pad ' + i); wait(() => (i === 5 ? G.build.pads.age(4) < 2 : G.build.pads.age(i) < .5), 600); push([at.x, at.y, 143], () => flat(at) < 1.4 && p.grounded, 200); if (!wall()) B.fail('fell off the rack'); }
  push([-2, 4, 150], () => p.up.y > .8 && p.grounded, 400, { jump: i => i > 10 && i % 40 < 20 }); go([-2, 4, 152], { near: 1.4 });
  // Corkscrew
  const screw = body('corkscrew'), h = screw.colliders[0].shape, q = new V(); go([-4.6, 4, 150]); push([-7, 4.2, 150.4], () => p.grounded && p.field?.body === screw, 200, { jump: i => i < 6 });
  note('corkscrew'); for (let k = 0; k < 3000; k++) { let bi = 0, bd = 1e9; const l = screw.toLocal(p.pos); for (let a = 0; a < 20.4; a += .06) { const d = h.at(a, q).distanceToSquared(l); if (d < bd) { bd = d; bi = a; } } if (bi > 20.12) break; b.dir = screw.toWorld(h.at(Math.min(20.42, bi + .22), q)).sub(p.pos); b.push = 1; step(); } B.clear();
  push([-14, 41, 166], () => p.up.y > .9 && p.grounded && p.pos.y > 40, 500, { jump: i => i % 50 < 24 }); go([-17, 41, 166], { near: 1.4 });
  // On a Roll
  go([-20, 41, 169]); tap('three'); const T = G.build.track, ride = () => { for (let i = 0; i < 4200; i++) { const w = T.where(p.pos); if (w.i > T.N - 4) break; b.dir = T.at(w.i + 5).sub(p.pos); b.push = 1; b.tool = true; step(); if (p.lost > 1) break; } B.clear(); }; note('race'); ride(); step(120); B.ladle(2); step(30); const e = T.at(T.N - 1).add(T.end.f.clone().multiplyScalar(8)); B.whisk(e.toArray());
  // Grater
  go([-15, 41, 175]); go([-14, 41, 179]); leap([-12, 41, 186]); leap([-14, 41, 190.6], { near: 3 }); go([-14.5, 41, 188.6]);
  const F = 193.5 - 1.3, X = -14, Y = 41, steps = [[-6.4, 2.3], [-1, 5.1], [4.5, 8.4], [0, 11.8], [-5.5, 15], [0, 18.3], [5, 18.3], [-1, 21.4], ['cheese', 24.5], [.4, 27.7], ['cheese', 30.8], [0, 34], [5, 37], [4, 40]];
  // One hop to a step. If it is missed, carry on from the highest step still below.
  for (let n = 0, tries = 0; n < steps.length; tries++) {
    const [x, y] = steps[n], slab = x === 'cheese' && G.space.bodies.filter(o => o.name === 'cheese step')[y > 28 ? 1 : 0], to = vec([slab ? 0 : X + x, Y + y, y === 40 ? 197 : F]); note('lip ' + y); if (tries > 60) B.fail('grater step missed');
    if (slab) wait(() => Math.abs(slab.group.position.x - slab.home.x) < .8 && slab.group.position.x > slab.home.x === y < 28, 500);
    for (let i = 0; i < 120; i++) { if (slab) to.copy(slab.group.position); b.dir = to.clone().sub(p.pos); b.push = Math.min(1, flat(to)); b.jump = i < 22 || (i > 26 && i < 60); step(); if (i > 30 && p.grounded) break; } B.clear(); step(6);
    if (Math.abs(p.pos.y - to.y) < 1.2 && p.grounded) n++; else { wait(() => p.grounded, 400); n = 0; while (n < steps.length - 1 && Y + steps[n][1] < p.pos.y + .8) n++; }
  }
  go([-8, 81, 197], { near: 1.4 });
  // To the tallest fork
  tap('two'); go([-13, 81, 201]); note('rings'); for (let t = 0; t < 5 && !(p.pos.z > 255 && p.grounded); t++) { G.cam.f.set(.1, 0, 1); for (let i = 0; i < 700; i++) { const nxt = G.actors.filter(a => a.isHook && a.pos.z > p.pos.z + 1 && a.pos.y > 84).sort((x, y) => x.pos.z - y.pos.z)[0]; b.dir = (nxt ? nxt.pos.clone() : vec([6, 91, 262])).sub(p.pos); b.push = p.grounded ? .04 : 1; b.tool = i > 30 && i % 12 < 3; step(); if (i > 60 && p.grounded && p.mode === 'walk' && (p.pos.z > 255 || p.pos.y < 72)) break; } B.clear(); step(20); if (p.pos.z < 255) { B.whisk([-6, 67, 236]); go([-13, 81, 201]); } }
  B.ladle(0);
};
