// Plays Breakfast in Orbit from start to finish and takes all three ladles.
export default async B => {
  const { G, V } = B, body = n => G.space.bodies.find(b => b.name === n), on = (n, x, y, z) => () => body(n).toWorld([x, y, z]), at = (n, x, y, z) => on(n, x, y, z)();
  const whisks = () => G.actors.filter(o => o.constructor.name === 'Whisk');
  const slab = (x, f, h = 0) => { const F = [[0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1]][f]; return [78 + x, 16 + F[1] * (3.5 + h), 200 + F[2] * (3.5 + h)]; };

  const pats = (x, y, z) => at('butter pats', x, y, z), top = (n, k = 0) => () => body(n).toWorld([0, k, 0]);
  // Runs up to the yolk, lands on it and steers the bounce toward a point.
  B.bounce ||= to => { B.note('yolk'); for (let t = 0; t < 6; t++) { const c = body('yolk').group.position; B.b.dir = c.clone().sub(G.p.pos); B.b.push = 1; B.b.jump = true; let up = 0; for (let i = 0; i < 200; i++) { B.step(); const top = G.p.climb(); if (top > 17) up = 1; B.b.dir = (up ? B.v(to) : c).clone().sub(G.p.pos); const f = B.b.dir.clone().addScaledVector(G.p.up, -B.b.dir.dot(G.p.up)); B.b.push = Math.min(1, f.length() * .5); if (i > 14) B.b.jump = false; if (up && i % 3 === 0 && top < 0) break; } for (let i = 0; i < 120 && !G.p.grounded; i++) { const d = B.v(to).sub(G.p.pos); B.b.dir = d; B.b.push = Math.min(1, Math.hypot(d.x, d.z)); B.step(); } B.clear(); B.step(5); if (G.p.pos.distanceTo(B.v(to)) < 3) return; }
    B.note('sugar lump'); for (let t = 0; t < 9; t++) { B.go(pats(-5.2, 1, -2.4), { near: 1 }); B.leap(pats(-5.4, 2.2, .9), { near: 1.7 }); B.leap(pats(-4.8, 3.6, 4.3), { near: 1.7 }); B.hopTo(to, true); if (G.p.pos.distanceTo(B.v(to)) < 3.4) return; } B.fail('bounce missed'); };

  // One jump toward a point, whether or not it gets there. twice: with the whisk-hop as well.
  B.hopTo ||= (to, twice) => { B.note('hop to ' + B.v(to).toArray().map(x => x.toFixed(0))); const aim = () => { const d = B.v(to).sub(G.p.pos); B.b.dir = d; B.b.push = Math.min(1, Math.hypot(d.x, d.z)); }; aim(); B.step(3); B.b.jump = true; for (let i = 0; i < 260; i++) { aim(); if (i === 13 && twice) B.b.jump = false; if (i === 18 && twice) B.b.jump = true; if (i > 30) B.b.jump = false; B.step(); if (i > 6 && G.p.grounded) break; } B.clear(); B.step(6); };

  // Pancakes: over the edge and underneath, then launch.
  B.go([0, 4.4, 6], { near: 1.6 }); B.go([0, 0, 8], { near: 1.6 }); B.go([0, -4.4, 6], { near: 1.6 }); B.whisk([0, -5, 0]);
  // Sugar cube: top, side, front.
  B.go(at('sugar', 6, 1, 1), { near: 1.5 }); B.whisk(at('sugar', 0, 0, 7));
  // Teapot: round to the spout and up it.
  B.go(at('teapot', 7, 4, 0), { near: 2 }); B.go(at('teapot', 11.2, 5, 0), { near: 2 }); B.whisk(at('teapot', 16.2, 9.6, 0));
  // Doughnut: half way round, through the hole.
  const dough = (a, m) => { const n = body('doughnut'), up = new V(0, 1, 0).applyQuaternion(n.group.quaternion), top = new V(0, 1, 0).addScaledVector(up, -up.y).normalize(), side = top.clone().cross(up), out = top.multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)); return n.group.position.clone().addScaledVector(out, 12 + Math.cos(m) * 3.6).addScaledVector(up, Math.sin(m) * 3.6); };
  // The bread roll sometimes gives people a lift; jump off it and carry on.
  const roll = () => G.p.grounded && G.p.field?.body.name === 'bread roll', ring = (a, m) => { for (let t = 0; t < 12; t++) { B.go(dough(a, m), { near: 2, until: roll }); if (!roll()) return; B.b.dir = B.v(dough(a, m)).sub(G.p.pos); B.b.jump = true; B.step(20); B.b.jump = false; B.step(4); B.b.jump = true; B.step(50); B.clear(); B.wait(() => G.p.grounded); } };
  for (let a = .4; a < 3; a += .4) ring(a, 0); ring(3.1, -.8); B.whisk(dough(Math.PI, -Math.PI / 2));
  // Ladle 1: under the egg, down to the bun, round the back.
  B.go([97, -2, 116], { near: 1.5, until: () => G.p.up.y < .4 }); B.go([101, -4, 118], { near: 1.5 }); B.whisk([108, -4, 120]); B.go([119, -40, 112], { near: 1.5 }); B.ladle(1); B.go([112, -40, 104.5], { near: 2 }); B.whisk(at('bun', 0, 2.5, -7));
  // Bounce on the yolk, up the butter pats, into the shell.
  B.go(pats(0, 1, -5.5), { near: 1.2 }); B.bounce(pats(0, 5, 8.4));
  B.leap(pats(3.2, 6.7, 15.8)); B.leap(pats(-1.4, 9.1, 21.8), { near: 3 }); B.leap(top('drifting pat')(), { near: 4 }); B.leap(pats(.2, 9.4, 33.8), { near: 3 });
  B.go(at('eggshell', 0, -8.8, 0), { near: 4, hop: true }); B.whisk(at('eggshell', 0, -8.8, 0));
  // Ladle 2: the tower of crumbs.
  B.whisk([97.5, 20, 202]); const step = i => { const a = i * .64 + 2.4; return [110 + Math.cos(a) * 7.6, 7.4 + i * 1.95, 230 + Math.sin(a) * 7.6]; };
  // Climbs from whichever crumb it is standing on, so a slip only means going back to the bottom, as it would for anyone.
  for (let t = 0; t < 90 && G.p.pos.y < 29.5; t++) { let i = -1; for (let k = 0; k < 12; k++) if (Math.abs(G.p.pos.y - step(k)[1]) < .7 && G.p.pos.distanceTo(B.v(step(k))) < 3.4) i = k; const steam = G.actors.find(o => o.constructor.name === 'Vent' && o.open); if (i < 0 && steam && G.p.pos.y < 8) { const c = Math.cos(1.2), s = Math.sin(1.2); B.go([110 + c * 7, 6, 230 + s * 7], { near: 2, max: 500 }); for (let k = 0; k < 400 && G.p.pos.y < 14.7; k++) { B.b.dir = steam.pos.clone().sub(G.p.pos); B.b.push = .4; B.step(); } for (let k = 0; k < 400 && !G.p.grounded; k++) { B.b.dir = new V(-c, 0, -s); B.b.push = 1; B.step(); } B.clear(); continue; } if (i < 0 && G.p.pos.y > 14 && G.p.pos.y < 15.5) { let a = Math.atan2(G.p.pos.z - 230, G.p.pos.x - 110), left = ((5 - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; for (const n = Math.ceil(Math.abs(left) / .5), d = left / (n || 1); Math.abs(left) > .01; left -= d) { B.go([110 + Math.cos(a += d) * 3.5, 14.6, 230 + Math.sin(a) * 3.5], { near: 1, until: () => G.p.pos.y < 13 }); if (G.p.pos.y < 13) break; } B.hopTo(step(4)); continue; } if (i < 0 && G.p.pos.y > 22) { B.hopTo(step(G.p.pos.y > 22 ? 9 : 8), true); continue; } if (i < 0) { let a = Math.atan2(G.p.pos.z - 230, G.p.pos.x - 110), left = ((1.7 - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; for (const n = Math.ceil(Math.abs(left) / .5), d = left / (n || 1); Math.abs(left) > .01; left -= d) B.go([110 + Math.cos(a += d) * 7.4, 6, 230 + Math.sin(a) * 7.4], { near: 1.3 }); } B.hopTo(i > 10 ? [110, 30.6, 230] : step(i + 1), i > 10); } B.ladle(2); B.go([104, 6, 224], { near: 2.5, max: 2500 }); B.whisk([107, 7, 223]);
  // Toast rack: follow the gaps.
  for (const [x, f, g] of [[12, 0, 1], [5, 1, 2], [-2, 2, 3], [-9, 3, 0]]) { B.go(slab(x + 3.4, g), { near: 1.3 }); B.go(slab(x - 2.5, g), { near: 1.3 }); }
  B.heap(slab(-17.5, 0)); B.step(80); B.go([44, 19.5, 200]); B.go([36, 19.5, 200]); B.whisk([34, 20, 200]);
  // The Toasterrible, and the ladle it was sitting on.
  await (await import('/tests/boss/toasterrible.js')).default(B); B.wait(() => G.actors.some(o => o.constructor.name === 'Ladle' && o.index === 0) || G.had(0)); B.ladle(0);
};
