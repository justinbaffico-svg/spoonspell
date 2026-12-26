// Plays The Folding Quad: all three ladles, through the same controls a player has.
export default async B => {
  const { G, b, V } = B, T = G.build.quad, P = p => G.p.pos.distanceTo(p.isVector3 ? p : new V(...p));
  // Walks along a strip by its own metres, so overhead streets are followed the way they bend.
  const along = (s, a, z, x = 0, o = {}) => { const n = Math.max(1, Math.round(Math.abs(z - a) / 4)); for (let i = 1; i <= n; i++) B.go(() => s.at(a + (z - a) * i / n, x, .1), { near: 1.3, max: 900, ...o }); };
  const pl = (p, x, z, o = {}) => B.go(() => p.at(x, .1, z), { near: .9, ...o });
  // Stands next to a spatula bell and slaps it until it rings.
  const flip = (h, o = {}) => { const s = h.actor, was = s.count; pick('spatula'); for (let t = 0; t < 14 && s.count === was; t++) { B.go(() => s.pos, { near: 1.7, max: 400, ...o }); b.dir = s.pos.clone().sub(G.p.pos); b.push = .3; B.step(3); B.clear(); B.tap('tool'); B.step(26); } if (s.count === was) B.fail('bell did not ring'); };
  const pick = t => { for (let i = 0; i < 5 && G.p.tools.current !== t; i++) B.tap('next'); };
  const still = f => B.wait(() => !f.moving && f.t > f.time + .3, 1500);
  // the quad, then ladle 2 over the rooftops
  B.go([0, 0, -12]); B.go([-19, 0, -14]); B.go([-18.6, 0, -23.2]); B.leap([-22.6, 1.5, -23.2], { near: 1.4, hop: false }); B.leap([-25.6, 3.1, -20.6], { near: 1.3, hop: false }); B.leap([-30, 4.6, -21], { near: 3 }); B.go([-31, 4.6, -18.2]); B.leap([-31, 7, -13.4], { near: 2.6 }); B.go([-31.4, 7, -8.8]); B.leap([-32, 9.4, -2], { near: 2.4 });
  B.note('washing line'); B.go([-31.4, 9.4, 1.6], { near: .6 }); for (let t = 0; t < 6 && G.p.pos.y < 12; t++) { b.dir = new V(-31, 9, 4.7).sub(G.p.pos); b.jump = true; B.step(10); b.jump = false; for (let i = 0; i < 200; i++) { const d = new V(-31, 12.4, G.p.pos.y > 12 || G.p.climb() > 4 ? 10 : 4.7).sub(G.p.pos); b.dir = d; b.push = Math.min(1, Math.hypot(d.x, d.z)); B.step(); if (G.p.grounded && !G.p.ground?.surface?.bounce) break; } B.clear(); if (G.p.pos.y < 12) B.go([-31.4, 9.4, 1.6], { near: .6, max: 700 }); }
  B.go([-31, 12.4, 12]); B.leap([-31.6, 12.4, 18.4], { near: 2.4 }); B.go([-31, 12.4, 22]); B.leap([-31, 15, 28], { near: 2.6 }); B.ladle(2);
  // High Street goes up and over
  B.leap([-21, 0, 24], { near: 6 }); B.go([-12, 0, 24]); B.go([0, 0, 24]); B.go([0, 0, 42]); still(T.high); along(T.street, 14, 50, .4); B.fight(9); along(T.street, 50, 80, .4); B.fight(12); along(T.street, 80, 92); B.fight(12); B.go(() => T.street.last.at(-3.6, .1, 20), { near: 1.1 }); along(T.street, 92, T.street.length - 6.4, 0); B.step(150);
  if (!G.save.tools.includes('spatula')) B.fail('spatula not taken'); 
  // ladle 1: hop off the ceiling, fold the cricket lawn up to the allotment, then walk back over
  B.go(() => T.page.last.at(6.9, .1, 14)); B.note('down to the quad'); b.dir = new V(-1, 0, 0); for (let i = 0; i < 240 && !(G.p.up.y > .9 && G.p.grounded); i++) B.step(); B.clear(); B.wait(() => G.p.grounded && G.p.up.y > .9, 400);
  B.go([4, 0, 4], { near: 1.5 }); B.go([23, 0, 2], { near: 1.5 }); along(T.lawn, 2, 30); B.fight(16); along(T.lawn, 30, 34); flip(T.lawnBell); still(T.lawnFold); B.go(() => T.lawn.last.at(0, .1, 12)); B.go(() => T.plot.at(3, .1, 7), { near: 1 }); B.ladle(1);
  B.go(() => T.plot.at(-6, .1, 7)); B.go(() => T.lawn.last.at(2, .1, 11)); flip(T.lawnBell); still(T.lawnFold); along(T.lawn, 34, 0); B.go([20, 0, 2], { near: 1.5 });
  B.go([4, 0, 10], { near: 2 }); B.go([4, 0, 24], { near: 1.5 }); B.go([0, 0, 42]); along(T.street, 14, T.street.length - 3, .4); B.go(() => T.page.last.at(0, .1, 6)); flip(T.pageBell); B.step(10); still(T.turn);
  // up on the top side: the book, the steps, the library
  B.go([32, 30, 18], { near: 1.2 }); pl(T.a, 0, 11.5); pl(T.a, 5.4, 14); flip(T.bookBell); still(T.book); B.leap(T.a.at(-3, .8, 14), { near: 3 }); pl(T.a, -7, 20.8, { tall: 1.4 });
  const top = i => { const [x, z, h] = T.steps[i]; return T.a.at(x, h + .82, z); }; B.leap(top(0), { near: 1.8 }); B.leap(top(1), { near: 1.8 }); B.leap(top(2), { near: 1.8 }); B.leap(T.a.at(5.4, 7.5, 25), { near: 2 }); flip(T.libraryBell); still(T.topple);
  B.leap(T.a.at(9, 0, 18), { near: 6 }); pl(T.a, 12.5, 16); along(T.library, 0, 16); B.go([79, 30, 16], { near: 1.2 }); B.fight(16); B.go([86, 30, 13]); flip(T.mapBell); still(T.map); B.go([91, 30, 17.6]); B.go([112, 30, 18]); B.go([131, 30, 18]);
  // packed
  B.go([142, 30, 18], { near: 2 }); still(T.boxFold); B.wait(() => !G.cam.shot, 600); B.step(80); B.fight(13); const E = T.sides.E; pl(T.box, 6, 9); along(E, 0, 16, 3); along(E, 16, 26, 3); B.fight(9); along(E, 26, 30, 3); flip(T.lidBell); still(T.north); still(T.flap); along(E, 32, 0, 3); pl(T.box, 4, 8); pl(T.box, 0, 17); along(T.sides.N, 0, 26); B.go([148, 30, 60], { near: 1.2 });
  // breathe out
  const n = T.alley; B.wait(() => Math.cos(T.alleyT()) > .2 && Math.sin(T.alleyT()) < 0, 1200); along(n, 0, 42, 0, { max: 500 }); B.wait(() => T.squeeze() < .1, 1200); B.go(() => n.last.at(0, .1, 4.4), { near: .8 }); B.leap([145, 30, 111], { near: 3 });
  // the rolling street, twice if need be
  B.go([148, 30, 113], { near: 1.2 }); B.go([145, 30, 118]); for (let t = 0; t < 6; t++) { B.wait(() => T.running === 0 && G.p.mode === 'walk' && G.p.grounded, 900); B.go([139, 30, 118]); const R = T.roll; B.note('chase'); const c = T.caught || 0; for (let i = 0; i < 1500 && T.running !== 2 && (T.caught || 0) === c; i++) { const s = 135 - G.p.pos.x; b.dir = new V(-1, 0, (118 - G.p.pos.z) * .12); b.push = 1; const gap = [27.5, 57.5].some(g => s > g - 4 && s < g - .2 && 0) || [30, 60].some(g => s > g - 1.4 && s < g + 2), box = [20, 43, 72].some(g => s > g - 4 && s < g - 1); b.jump = gap || box || (!G.p.grounded && G.p.climb() > 0); B.step(); } B.clear(); if (T.running === 2 || T.running === 4) break; }
  if (T.running !== 2) B.fail('never outran the street'); B.wait(() => G.p.grounded); const g = T.g0; pl(g, 5, 5, { near: 1.2 }); B.fight(14); B.wait(() => T.rest > 2 && T.roll.front <= -14, 1200); pl(g, 1.8, 3.4); flip(T.loopBell); still(T.loop); B.wait(() => !G.cam.shot, 900);
  // round the wheel, up on to the ceiling, over the edge and on to the bottom, which is the top
  const N = T.ring; pl(g, 4, 9); pl(g, 4, 18); pl(g, 3.4, 24); along(N, 0, 47, 3.4); const C = T.clock; pl(C, 7, 6); pl(C, 9, 13); B.note('over the edge'); for (let i = 0; i < 400 && !(G.p.up.y > .97 && G.p.pos.y > 60); i++) { b.dir = new V(1, 0, 0).transformDirection(C.body.group.matrixWorld); const l = C.body.toLocal(G.p.pos); if (l.x > 12) b.dir.set(0, 1, 0); if (l.y < -1.6) b.dir.set(-1, 0, 0).transformDirection(C.body.group.matrixWorld); B.step(); } B.clear(); B.ladle(0);
};
