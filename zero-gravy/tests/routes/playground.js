// Tries every utensil and machine in the test yard through ordinary inputs, then finishes the level.
export default async B => {
  const { G, b, step, tap, go, clear, fail, V } = B, X = 120, T = G.testLog, p = () => G.p, tools = G.save.tools;
  const ok = (what, yes, extra = '') => { if (!yes) fail(`${what} ${extra}`); };
  // Starts a small test at a spot, on foot and facing a way.
  const put = (x, y, z, f = [0, 0, 1]) => { clear(); const h = p(); h.tools.drop(); h.mode = 'walk'; h.pos.set(x, y, z); h.vel.set(0, 0, 0); h.field = null; h.flipped = false; h.grounded = false; h.ground = null; h.lost = 0; h.settle(); h.face(new V(...f), 1); G.cam.snap(h); h.inv = 5; h.tools.toolCd = 0; step(8); };
  const pick = t => { if (!tools.includes(t)) tools.push(t); h().select(t); }, h = () => p().tools, find = (name, near) => G.actors.filter(o => o.constructor.name === name && !o.dead).sort((x, y) => x.pos.distanceTo(near) - y.pos.distanceTo(near))[0], held = tools.slice();

  // running all the way round a very small planet
  put(0, 32.8, 0); let off = 0; for (let i = 0; i < 240; i++) { b.my = 1; step(); if (!p().grounded) off++; } ok('tiny planet run', off < 5 && Math.abs(p().pos.distanceTo(new V(0, 30, 0)) - 2.6) < .1, off);
  // jump heights
  put(X - 8, .1, 8); let top = 0; b.jump = true; for (let i = 0; i < 70; i++) { step(); top = Math.max(top, p().pos.y); } ok('jump height', top > 2.4 && top < 2.9, top); clear(); step(60); top = 0; b.jump = true; step(24); b.jump = false; step(2); b.jump = true; for (let i = 0; i < 60; i++) { step(); top = Math.max(top, p().pos.y); } ok('whisk-hop height', top > 4 && top < 5.2, top);
  // scrambling on to a ledge that is a little too high to jump
  put(X - 2, .1, 6, [0, 0, -1]); b.dir = new V(0, 0, -1); for (let i = 0; i < 200 && p().pos.y < 3.4; i++) { b.jump = i % 40 < 20; step(); } b.jump = false; step(25); clear(); ok('ledges', p().pos.y > 3.3 && p().grounded, p().pos.y);

  // spatula: slap a switch, then stand on a ceiling, run, and come back
  pick('spatula'); put(X - 11, .1, 10.4); tap('tool'); step(20); ok('flip switch', T.switchflip); put(180, .2, 2); tap('tool'); step(70); ok('on the ceiling', p().flipped && p().grounded && p().pos.y > 9.9, p().pos.y); b.my = 1; step(40); ok('runs on the ceiling', p().grounded && p().pos.z > 5, p().pos.z); clear(); tap('tool'); step(80); ok('back to the floor', !p().flipped && p().grounded && p().up.y > .99);
  // fork: swing to a hook, and to one that sets the hero down on a mark; ring a switch
  pick('fork'); put(X + 6, .1, -12, [0, 0, -1]); step(12); ok('fork sees a hook', h().catch_?.isHook); tap('tool'); let zipped = false; top = 0; for (let i = 0; i < 110; i++) { step(); zipped ||= p().mode === 'zip'; top = Math.max(top, p().pos.y); } ok('zip', zipped && top > 7, top); put(X + 24, .1, -8, [0, 0, -1]); step(12); tap('tool'); step(160); ok('hook with a landing', p().pos.distanceTo(new V(X + 27, 0, -26)) < 3, p().pos.toArray());
  put(X - 8, .1, 8); step(12); tap('tool'); step(40); ok('fork switch', T.switchfork);
  // rolling pin: speed, two walls, clutter
  pick('pin'); put(240, .1, -34); b.my = 1; b.tool = true; top = 0; const walls = () => G.actors.filter(o => o.isWall && o.pos.x > 200).length; for (let i = 0; i < 330 && walls(); i++) { step(); top = Math.max(top, p().vel.length()); } ok('pin speed', top > 16 && top < 27.5, top); ok('pin breaks walls', walls() === 0, walls()); for (let i = 0; i < 60; i++) step(); ok('pin stays on the track', p().pos.y > -1 && p().rolling); clear(); step(30); ok('pin put away', !p().rolling);
  put(X - 5, .1, 9.5); b.my = 1; b.tool = true; step(40); ok('roll switch', T.switchroll); clear();
  // whisk: carry something off, then ride one up
  pick('whisk'); put(X - 12, .1, 17); tap('tool'); step(50); ok('whirlwind gathers', h().whirls.some(w => w.load?.size)); step(260); put(X - 14, .1, -2); b.my = 1; tap('tool'); b.my = 1; top = 0; for (let i = 0; i < 90; i++) { step(); top = Math.max(top, p().pos.y); } ok('whirlwind lift', top > 7.5 && top < 11, top);

  // plates, steam, a bubble, two heaps, a tray, a turntable
  put(X - 24, .1, 10); go([X - 24, 0, 12]); step(20); ok('plate', T.plate === true); go([X - 20, 0, 12], { near: .5 }); step(10); ok('plate that springs back', T.stay === true); go([X - 20, 0, 8]); step(90); ok('sprang back', T.stay === false);
  put(X - 24, .3, 2); top = 0; for (let i = 0; i < 140; i++) { step(); top = Math.max(top, p().pos.y); } ok('steam', top > 8 && top < 10.5, top); put(X - 10, .1, .4); b.my = 1; for (let i = 0; i < 90 && p().mode !== 'ride'; i++) step(); ok('bubble boards', p().mode === 'ride'); clear(); B.wait(() => p().mode === 'walk' && p().grounded, 600); ok('bubble carries', p().pos.x > X + 6, p().pos.x);
  put(X + 4, .1, 7); B.heap([X + 4, 0, 10]); ok('bench built', T.heap && find('Heap', p().pos) !== undefined); put(X + 12, .1, 7); B.heap([X + 12, 0, 10]); ok('steps built', T.heap2?.colliders.length === 4);
  const disc = G.space.bodies.find(o => o.spin), start = new V(X + 21, .7, 0); put(...start.toArray()); step(90); ok('turntable carries', p().grounded && p().pos.distanceTo(start) > 2); const tray = G.space.bodies.find(o => o.ride && o.ride.on), on = () => tray.group.position; put(on().x, on().y + .1, on().z); b.jump = true; step(20); clear(); B.wait(() => p().grounded, 200); ok('hop on a moving tray', p().ground?.body === tray, p().pos.toArray());
  // clutter: a chain of fizz, a stack, and a wall that only a big zap opens
  const fizz = () => G.actors.filter(o => o.kind === 'fizz' && o.pos.z > 24).length, before = fizz(); put(X - 24, .1, 23.6); tap('zap'); step(140); ok('fizz chain', before - fizz() >= 4, `${before} -> ${fizz()}`); put(X + 8, .1, 17); tap('zap'); step(40); ok('wall shrugs off a small zap', find('Prop', new V(X + 8, 0, 22)).isWall); b.zap = true; step(60); b.zap = false; step(50); ok('wall falls to a big zap', !G.actors.some(o => o.isWall && !o.dead && o.pos.x < 200));
  // a gift, taken with an empty drawer
  tools.length = 0; put(X - 26, .1, -20, [0, 0, -1]); go([X - 26, 0, -23], { near: 1.2, until: () => p().mode === 'hold' }); step(200); ok('gift', tools.includes('spatula') && p().mode === 'walk'); tools.splice(0, tools.length, ...held);
  // the second player's goose: sweeps up buttons and dazes a creature
  put(X + 17, .1, 13, [0, 0, -1]); G.save.opts.goose = true; const goose = p().helper, onScreen = v => v.clone().project(G.view.cam), row = G.coins.list.filter(o => Math.abs(o.p.z - 6) < 1 && o.p.x > X + 13 && o.p.x < X + 22), had = G.buttons; ok('buttons to sweep', row.length > 2, row.length); for (const o of row) { const s = onScreen(o.p); goose.test = { x: s.x, y: s.y }; step(18); } step(60); ok('goose gathers buttons', G.buttons - had >= 3, G.buttons - had); const foe = G.spawn('bunny', new V(X + 17, .2, 8)); let dazed = false; foe.hit = i => dazed ||= i.kind === 'honk'; step(10); const s = onScreen(foe.heart()); goose.test = { x: s.x, y: s.y }; step(20); goose.test.honk = true; step(3); ok('goose honk', dazed); delete foe.hit; foe.remove(); goose.test = null; G.save.opts.goose = false; step(2);
  // drum: carried round while standing, and running keeps its footing
  put(300, -8.7, 0); off = 0; for (let i = 0; i < 200; i++) { b.mx = 1; step(); if (!p().grounded) off++; } ok('drum run', off < 25, off); clear();

  // and now the level itself
  put(0, 9.2, 0); go([5, 7.5, 3], { near: 1.5 }); B.whisk([4, 8, 7]); go([26, 6, 3]); B.whisk([26, 0, 6]); go([60, 0, -12]); B.wait(() => G.space.time % 12.56 < 3 || G.space.time % 12.56 > 12, 4000); B.ladle(0);
};
