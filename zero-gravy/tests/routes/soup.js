// Plays Soup Within Soup from the doll's house to the fried egg, through the ordinary controls.
export default async B => {
  const { G } = B, S = G.soup, at = (id, p) => { const o = S.layers[id].at; return new B.V(p[0] + o.x, p[1] + o.y, p[2] + o.z); }, shot = B.shot || (async () => {});
  // Stand by the doll's house and hit one of its little things until something is true.
  const whack = (twin, from, done) => { B.go(from, { near: .6 }); const n = G.actors.find(o => o.isNudge && o.on === twin.at.mini); for (let i = 0; i < 40 && !done(); i++) { B.go(from, { near: .5 }); G.p.face(n.pos.clone().sub(G.p.pos), 1); B.b.dir = n.pos.clone().sub(G.p.pos); B.b.push = .05; B.tap('zap'); B.clear(); B.step(26); } if (!done()) B.fail('the little house did not answer'); };
  const dive = id => { B.wait(() => S.now === id && !S.busy && G.p.grounded, 900); B.step(20); };
  const salt = i => () => S.salt.i === i && S.salt.t === 1;

  const live = f => ({ get pos() { return f(); } }), here = p => G.p.pos.distanceTo(p);
  // Stir up a whirlwind, step in, and steer off the top onto a ledge.
  const rise = (from, to) => { B.go(from, { near: .6 }); B.tap('four'); B.b.dir = to.clone().sub(G.p.pos); B.b.push = .1; B.step(6); B.b.push = 0; B.b.tool = true; B.step(25); let i = 0; for (; i < 400; i++) { const w = G.p.tools.whirls?.find(o => !o.dead), high = G.p.pos.y > to.y - .7; B.b.push = 1; B.b.dir = (high || !w ? to.clone() : w.pos.clone()).sub(G.p.pos); if (G.p.pos.y > 2) B.b.tool = false; B.b.jump = high && i % 8 < 6; B.step(); if (G.p.grounded && G.p.pos.y > to.y - .5) break; if (i > 60 && G.p.grounded && !w) B.b.tool = i % 30 < 25; } B.clear(); if (i === 400) B.fail('the whirlwind did not lift us'); };
  // Ride a crouton until the giant spoon comes by, hop on and run up it.
  const spoonRide = async () => {
    const corner = at('B', [27, 0, 22.5]); const near = () => S.croutons.map(c => c.group.position).sort((x, y) => here(x) - here(y))[0]; let c = null; for (let t = 0; t < 12 && !c; t++) { B.fight(12); B.go(corner, { near: 1 }); B.wait(() => here(near()) < 8 || here(corner) > 3, 4000); if (here(corner) > 3) continue; const o = S.croutons.find(q => q.group.position === near()); try { B.leap(live(() => o.group.position.clone()), { near: 2.6, tries: 1 }); c = o; } catch { /* splash: try the next one */ } } await shot('crouton');
    const spoon = S.stirrer.at.sky, spot = () => { let best = null, d = 1e9; for (let k = .4; k < 3; k += .1) { const w = spoon.toWorld(S.stirPoint(k, .08)); if (w.y > -1 && w.y < G.p.pos.y + 2.6 && here(w) < d) { d = here(w); best = w; } } return best; };
    for (let t = 0; t < 6; t++) { B.wait(() => { const s = spot(); B.b.dir = c.group.position.clone().sub(G.p.pos); return s && here(s) < 6; }, 4000); try { B.leap(live(spot), { near: 2.4, tries: 1 }); } catch { continue; } if (G.p.ground?.body === spoon) break; }
    for (let k = 1.5; k < 5.8; k += .35) { const q = k; B.go(live(() => spoon.toWorld(S.stirPoint(q, .1))), { near: 1.4 }); if (k > 2.8 && k < 3.2) await shot('spoon'); } B.ladle(2); await shot('rim'); B.go(at('B', [0, 0, 10]), { until: () => !G.p.grounded || G.p.pos.y < 3 }); B.b.jump = true; for (let i = 0; i < 1500 && !(G.p.grounded && G.p.pos.y < 3); i++) { B.b.dir = at('B', [8, 0, 10]).sub(G.p.pos); B.b.jump = true; B.step(); } B.clear();
  };

  // Does something that may take a few goes, the way a person would, until it has worked.
  const until = (done, act, n = 6) => { for (let i = 0; i < n && !done(); i++) { B.wait(() => !S.busy); if (done()) return; try { act(); B.step(25); } catch (e) { if (done()) return; if (i === n - 1) throw e; B.clear(); B.step(30); } } if (!done()) B.fail('gave up trying'); };

  // Kitchen one: board down, salt to the pot.
  await shot('start'); whack(S.board, [.6, 4, 16], () => S.board.down); whack(S.salt, [2.8, 4, 10], salt(0)); B.step(120); await shot('ramp');
  const up = () => until(() => G.p.pos.y > 9, () => { if (G.p.pos.y > 9) return; B.go([6, 4, 8]); B.go([1, 4, 5]); B.go([1, 10, -11]); }), jumpIn = () => until(() => S.busy || S.now !== 'A', () => { up(); B.go([13.4, 10, -10.8]); B.leap([16.4, 12, -12.6], { near: 1.7 }); B.leap([17, 15, -17], { near: 2 }); B.go([9, 17, -17], { jump: true, max: 400, until: () => S.busy }); });
  up(); await shot('counter'); jumpIn(); dive('B'); await shot('cold');
  // The soup is too low: go back, light the hob from the doll's house, and fetch ladle 1 while the salt is handy.
  B.go(() => S.liftB.pos, { near: 1.6 }); B.tap('use'); dive('A'); B.go([1, 10, -11]); B.go([1, 4, 5]); B.go([6.5, 4, 9]);
  whack(S.dial, [1.8, 4, 16], () => S.isHot); B.step(160); whack(S.dome, [5, 4, 12], () => S.dome.t > 0); whack(S.salt, [2.8, 4, 10], salt(2)); B.step(120); await shot('scale');
  until(() => G.p.pos.y > 18 && G.p.grounded, () => { up(); B.go([13, 10, -10.6]); B.go([19.5, 10, -10.8]); B.leap([21.6, 12, -12.8], { near: 1.7 }); B.leap([25, 15.4, -17], { near: 2.2 }); B.leap([25, 15.4, -4], { near: 3 }); B.leap([24, 18.6, 1], { near: 2.5 }); }, 9); await shot('shelf'); B.ladle(1);
  // Back to the little house for the salt, then down again into warm soup.
  B.go([21.6, 18.6, 6], { near: .5 }); until(() => G.p.pos.y > 3 && G.p.pos.y < 6 && G.p.grounded, () => { if (G.p.pos.y > 18) return B.leap([8, 4, 8], { glide: true, near: 5, tries: 1 }); if (G.p.pos.y > 9) { B.go([13, 10, -10.6]); B.go([1, 10, -11]); } B.go([1, 4, 5]); }); await shot('after');
  whack(S.salt, [2.8, 4, 10], salt(0)); up(); jumpIn(); dive('B'); await shot('hot');
  // Kitchen two: ashore, the whisk, and up on its wind to the worktop.
  until(() => G.p.pos.y > -.5 && G.p.pos.z < 24, () => B.leap([2000, 0, 22], { near: 3 })); B.go(at('B', [-10, 0, 6]), { until: () => G.save.tools.includes('whisk') && G.actors.every(o => o.tool !== 'whisk') }); await shot('whisk');
  await spoonRide();
  B.go(at('B', [-3, 0, 1]), { near: 1 }); B.fight(16); B.go(at('B', [-3, 0, 1])); rise(at('B', [-3, 1.7, -3.4]), at('B', [-3, 10, -13])); await shot('worktopB');
  B.go(at('B', [1.5, 10, -12.6]), { near: .8 }); B.wait(() => true); for (let i = 0; i < 20 && !S.isFrozen; i++) { G.p.face(S.lever.actor.pos.clone().sub(G.p.pos), 1); B.tap('zap'); B.step(30); }
  const climb = () => { if (G.p.pos.y < 9) { B.go(at('B', [-3, 0, 1])); rise(at('B', [-3, 1.7, -3.4]), at('B', [-3, 10, -13])); } B.go(at('B', [14, 10, -10.8])); B.leap(at('B', [17.4, 12.6, -12.6]), { near: 1.6 }); B.leap(at('B', [16.8, 15.2, -16.8]), { near: 1.7 }); }; until(() => S.cubeB.sent !== undefined || S.now === 'C', () => { climb(); B.go(at('B', [13.6, 17.5, -16.8]), { jump: true, max: 400, until: () => S.cubeB.sent !== undefined }); }); await shot('cube'); until(() => S.busy || S.now === 'C', () => { if (G.p.pos.y < 14) climb(); B.go(at('B', [9, 17, -17]), { jump: true, max: 400, until: () => S.busy }); }); dive('C'); await shot('broth');
  // Kitchen three: over the ice, up the side of the stock cube, across to the worktop and up the letters.
  B.go(at('C', [0, 0, 21]), { near: 2 }); B.wait(() => S.cubeC.landed, 1200); await shot('landed'); until(() => G.p.pos.y > 9 && G.p.pos.z < -9, () => { if (G.p.pos.y < 2) { B.go(at('C', [-6, 0, 11.5])); B.go(at('C', [-7, 7, 8.4]), { near: 1.5, jump: true }); } B.go(at('C', [-7, 14.2, 2]), { near: 2 }); B.leap(at('C', [-4, 10, -14]), { near: 4, tries: 2 }); }); B.step(150); await shot('letters'); const inside = () => Math.hypot(G.p.pos.x + 1991, G.p.pos.z + 17) < 5 && G.p.pos.y > 10.8; until(inside, () => { B.go(at('C', [-4, 10, -13])); for (const s of S.steps) if (!inside()) B.leap(live(() => s.group.position.clone()), { near: 1.8, tries: 3 }); B.leap(at('C', [7, 12, -17]), { near: 4, tries: 2 }); }, 9); B.step(50); await shot('smallest'); for (let i = 0; i < 40 && !S.stage; i++) { B.b.dir = S.stuck.pos.clone().sub(G.p.pos); B.b.push = .1; B.tap('zap'); B.clear(); B.step(30); }
  // Everything tips over. Run.
  B.wait(() => S.running, 600); await shot('tip1'); B.go(at('C', [0, 0, 56]), { near: 3, max: 2400, until: () => S.busy || G.p.up.y < .3 }); await shot('tip2'); B.go(at('C', [0, 20, 58]), { near: 1, max: 2400, until: () => S.busy });
  B.wait(() => S.now === 'B' && S.running, 900); await shot('tip3'); for (let i = 0; i < 5 && !S.busy && S.now === 'B'; i++) { const k = i; try { B.leap(live(() => S.now !== 'B' || S.busy ? G.p.pos.clone() : S.surf.toWorld(new B.V([3, -1, 3, -2, 1][k], .6, [27.5, 33, 38.5, 44, 49.5][k] - 30))), { near: 4 }); } catch (e) { if (S.now === 'B' && !S.busy) throw e; } if (i === 2) await shot('tip4'); }
  B.wait(() => S.now === 'A' && !S.busy, 1200); await shot('home'); B.go([-7, 4, 17], { near: 1 }); B.wait(() => S.fried, 900); await shot('egg'); for (let i = 0; i < 900 && !G.had(0); i++) { const d = new B.V(-6, 4, 9).sub(G.p.pos); d.y = 0; B.b.dir = d; B.b.push = Math.min(1, d.length()); B.b.jump = d.length() < 1.6 && i % 70 < 40; B.step(); } B.clear(); if (!G.had(0)) B.fail('no ladle at the end'); await shot('end');
};
