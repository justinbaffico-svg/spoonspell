// Follows the level's own trails: up the walls, down the up staircase, through the cupboards, across by fork, and in at the top.
export default async B => {
  const { G, V } = B, M = G.build.map, R = [300, 0, 0], W = [0, 0, 300], C1 = [300, 0, 200], C2 = [300, 0, 240], add = (p, q) => p.map((v, i) => v + q[i]), P = p => (p.isVector3 ? p : new V(...p));
  const follow = (w, from = 1, to = w.trail.length) => { for (let i = from; i < to; i++) { const t = w.trail[i], was = w.trail[i - 1]; if (was?.gap) B.leap(t.p.clone().addScaledVector(t.f, 1), { near: 2.4, hop: false, run: 1 }); else if (t.gap) B.go(t.p.clone().addScaledVector(t.f, -.5), { near: .4 }); else B.go(t.p, { near: 1, tall: 1.2 }); } };
  const index = (w, p) => w.trail.findIndex(t => t.p.distanceTo(p) < .1);
  // Walk into a doorway until the world changes.
  const through = p => { let was = G.p.pos.clone(), gone = false; B.go(p, { near: .1, max: 600, hop: false, until: () => { gone = G.p.pos.distanceTo(was) > 2; was = G.p.pos.clone(); return gone; } }); if (!gone) B.fail('that door led nowhere'); B.step(10); };
  const face = d => { G.p.face(d.clone(), 1); G.cam.snap(G.p); B.step(12); };
  const near = f => G.actors.filter(f).sort((p, q) => p.pos.distanceTo(G.p.pos) - q.pos.distanceTo(G.p.pos))[0];
  const hook = (h, done) => { for (let n = 0; n < 8; n++) { face(P(h).clone().sub(G.p.pos)); B.tap('tool'); B.step(4); for (let i = 0; i < 40 && G.p.mode === 'walk'; i++) B.step(); B.wait(() => G.p.mode === 'walk', 400); if (done()) return; } B.fail('the fork did not reach'); };
  const ring = () => { const s = near(o => o.constructor.name === 'Switch'); B.go(s.pos, { near: 2.2 }); face(s.pos.clone().sub(G.p.pos)); B.tap('zap'); B.wait(() => s.count > 0, 60); };
  // entrance, red stairs, yellow wall
  B.go([0, -16, -36]); B.go([9, -16, -36]); const a = M.a, land = index(a, M.yellow.p), fork = index(a, M.fork1.p); follow(a, 1, land + 1); B.fight(9);
  // ladle 2: down the staircase that goes up, before the counter shuts, and let it carry us back
  B.go([28, 1, -17]); follow(M.race); B.ladle(2); for (const t of [...M.race.trail].reverse().slice(1)) B.go(t.p, { near: 1.2, max: 3000 }); B.go([28, 1, -17]); follow(a, fork);
  // the first bell, then up on to the ceiling, over the desk and round to the filing
  ring(); B.wait(() => M.bridge.fields[0].on, 400); B.go(M.afterBridge.p, { near: 1 }); const c = M.c, blue = index(c, M.blueLanding.p), yellow = index(c, M.yellow2.p), door = index(c, M.cupboard.p); follow(c, 1, blue + 1); B.fight(12); follow(c, blue + 1, yellow + 1); B.go(M.yellow2.at(0, 0, 3)); B.fight(9); follow(c, yellow + 1, door + 1); B.fight(11);
  B.go(M.cupboard.p.clone().addScaledVector(M.cupboard.f, 3)); through(M.cupboard.p.clone().addScaledVector(M.cupboard.f, 12)); // square on, not round the back of an open door
  // the waiting room, three times round
  B.go(add(W, [-4, -8, 6])); through(add(W, [-4, -8, 11])); B.fight(9); B.go(add(W, [8, 4, 5])); through(add(W, [8, 4, 11])); B.fight(9); B.go(add(W, [1, 8, 5])); through(add(W, [1, 8, 11]));
  // the perpetual staircase: all the way up, which is the bottom; then the only way out, which is down
  const T = M.loop.trail; for (const t of T) B.go(t.p, { near: 1 }); through(T.at(-1).p.clone().addScaledVector(T[0].f, 6)); for (const t of T.slice(1, 5)) B.go(t.p, { near: 1 }); B.step(20); for (const t of T.slice(0, 4).reverse()) B.go(t.p, { near: 1 }); through(T[0].p.clone().addScaledVector(T[0].f, -3));
  // the archive: through the short corridor for the fork, back round by the long one for the cupboard in the cupboard
  B.fight(20); B.go(add(R, [0, -12, -18])); B.fight(12); through(add(R, [0, -12, -12])); through([300, -2.2, 156]); B.go(add(R, [0, -12, 24.4]), { until: () => G.save.tools.includes('fork') }); B.wait(() => G.save.tools.includes('fork') && G.p.mode === 'walk', 600);
  B.go(add(R, [-8, -12, 25])); B.go(add(R, [-18, -12, 18])); B.fight(14); B.go(add(R, [-17.5, -12, 6])); through(add(R, [-24, -12, 6])); B.go(add(C1, [0, -3, 0])); through(add(C1, [0, -3, 6])); B.ladle(1); B.go(add(C2, [0, -3, -2.4])); through(add(C2, [0, -3, -7])); B.go(add(C1, [0, -3, -2])); through(add(C1, [0, -3, -7]));
  B.go(add(R, [-18, -12, 18])); B.go(add(R, [-7, -12, 29.6])); B.go(add(R, [0, -12, 29.6])); through(add(R, [0, -12, 33.2]));
  // the stairwell with no bottom: fall on to each landing in turn, falling round again for the ones that went by
  const flat = d => d.addScaledVector(G.p.up, -d.dot(G.p.up)); for (const l of M.well.ledges) { for (let n = 0; ; n++) { const d = P(l).clone().sub(G.p.pos), low = d.dot(G.p.up) > 1; if (G.p.grounded && !low && d.length() < 1.8) break; B.b.dir = low && !(G.p.grounded || G.p.pos.distanceTo(M.well.middle(0)) < 9) ? flat(M.well.middle(0).sub(G.p.pos)) : low ? flat(M.well.middle(0).sub(G.p.pos)) : d; B.b.push = Math.min(1, flat(B.b.dir.clone()).length()); B.step(); if (n > 1500) B.fail('never reached that landing'); } B.clear(); ring(); }
  for (let n = 0; G.p.pos.z < -200; n++) { B.b.dir = flat(M.well.middle(0).sub(G.p.pos)); B.b.push = Math.min(1, B.b.dir.length()); B.step(); if (n > 900) B.fail('the stairwell kept its bottom'); } B.clear(); B.wait(() => G.p.grounded && G.p.up.x > .9, 400);
  // through the open air
  B.go([-34, 13, 12.4]); hook([-29.5, 12.5, 24], () => G.p.up.z < -.9 && G.p.pos.z > 30); B.wait(() => G.p.grounded, 300); B.fight(10); follow(M.p);
  // the sorting office: stand in the ring, sound the bell, land on the shelf with the stamp; three times, then once more for the way out
  const O = M.office, wall = M.p.trail.at(-1).p, f = M.p.f.clone(); through(wall.clone().addScaledVector(f, 8)); for (let i = 0; i < 4; i++) { B.wait(() => G.p.grounded && G.p.up.y * O.floors[i].up.y + G.p.up.x * O.floors[i].up.x > .95, 400); B.go(O.at(i, -1.4, 0, 4.6), { near: .4 }); B.step(20); const s = near(o => o.constructor.name === 'Switch'); B.G.p.face(s.pos.clone().sub(G.p.pos), 1); B.tap('zap'); B.wait(() => s.count > 0, 90); if (i < 3) { B.wait(() => G.p.grounded && G.p.up.dot(O.floors[i + 1].up) > .95, 500); B.go(O.at(i, 2.5, 2.5, 5.6), { near: .6, until: () => O.state.stamps > i }); B.wait(() => O.state.stamps > i, 100); B.go(O.at(i, 2, 5.6, 5.6), { near: 1, max: 400, until: () => G.p.pos.distanceTo(O.at(i, 2, 0, 5.6)) > 5.4 }); } }
  B.wait(() => G.p.grounded && G.p.up.y > .95, 400); B.go(O.at(0, 0, 0, -5)); through(O.at(0, 0, 0, -11)); B.wait(() => M.rings, 200); B.wait(() => G.p.mode === 'walk', 400); B.step(120); B.go(wall.clone().addScaledVector(M.p.r, 2.4));
  hook([-6, -5, 25], () => G.p.pos.distanceTo(new V(-6, -5, 25)) < 8); hook([8, -4, 29], () => G.p.pos.x > 14); B.wait(() => G.p.grounded, 300); B.fight(10); follow(M.q);
  // the last bell and the last stairs
  B.go([0, -14, 37]); ring(); B.wait(() => M.grand.set, 600); for (const t of M.grandWay.trail) B.go(t.p.clone().add(new V(0, -14, 32)), { near: 1 }); B.go([0, 0, 6]); B.go([0, 4, 6], { near: 1.5 }); B.go([0, 6, 4], { near: 1.5 }); B.ladle(0);
};
