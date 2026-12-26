// Walks right round the hall, rides the toys, checks every stage of the mended school, then leaves by the first hatch.
export default async B => {
  const { G } = B, find = n => G.space.bodies.find(b => b.name === n), up = (x, y) => Math.abs(G.p.up.x - x) + Math.abs(G.p.up.y - y) < .3, check = (ok, what) => { if (!ok) B.fail(what); };
  // Up the right wall, over the ceiling, down the left wall and home.
  B.go([0, -11, 2.4], { near: 1.5 }); B.go([15, 0, 1.6], { near: 1.5 }); check(up(-1, 0), 'not on the wall'); B.go([0, 11, 1.6], { near: 2 }); check(up(0, -1), 'not on the ceiling');
  // Play the piano up there.
  let notes = 0; G.on('note', () => notes++); B.go([6, 11, -13.4], { near: 1.2 }); B.go([-6, 11, -13.4], { near: 1.2 }); check(notes > 6, 'piano silent');
  B.go([-15, 0, -13], { near: 1.5 }); B.go([-2, -11, -11.5], { near: 2 });
  // The gravy carries you all the way round without walking.
  B.go([0, -11, -6.5], { near: .5 }); B.clear(); let top = false; for (let i = 0; i < 900 && !(top && G.p.up.y > .98); i++) { B.step(); if (G.p.up.y < -.9) top = true; } check(top, 'gravy did not go round');
  // Bounce onto the chandelier.
  B.go([-2.6, -11, -1.4], { near: .8 }); const lamp = () => find('chandelier').toWorld([0, -14.8, 0]); let got = false;
  for (let t = 0; t < 6 && !got; t++) { B.go([-2.8, -11, -1.4], { near: .6 }); B.b.dir = new B.V(-1, 0, 0); B.b.push = .6; B.b.jump = true; let hi = false; for (let i = 0; i < 260; i++) { if (G.p.climb() > 18) hi = true; if (i > 12) B.b.jump = false; if (hi) { B.b.dir = lamp().sub(G.p.pos); B.b.push = G.p.pos.y > -4.6 ? 1 : 0; } B.step(); if (hi && G.p.grounded) break; } B.clear(); got = G.p.ground?.body === find('chandelier'); if (!got) { B.wait(() => G.p.grounded); B.go([0, -11, 2.2], { near: 2, max: 3000 }); } } check(got, 'never reached the chandelier');
  // Every stage of the mending, coming back through the first hatch.
  const ids = ['breakfast', 'quad', 'stairs', 'spin', 'soup', 'pantry', 'drawer', 'gravy'], keep = JSON.stringify(G.save.levels);
  for (const n of [0, 3, 6, 12, 18, 24]) { ids.forEach((id, i) => { G.save.levels[id] = [0, 1, 2].map(k => i * 3 + k < n); }); await G.start('hub', 'breakfast'); B.step(400); check(G.p.grounded && G.p.up.y > .9, 'bad landing at ' + n + ' ladles'); B.go([0, -11, -13], { near: 2 }); }
  G.save.levels = JSON.parse(keep); await G.start('hub'); B.step(60);
  B.go([0, -11, 3.9], { near: .7 }); for (let i = 0; i < 90 && G.level.id === 'hub'; i++) { B.b.use = i % 6 < 2; B.step(); } B.clear(); for (let i = 0; i < 200 && G.level.id === 'hub'; i++) await new Promise(r => setTimeout(r, 20)); check(G.level.id === 'breakfast', 'hatch did not open');
};
