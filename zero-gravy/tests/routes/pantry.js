// Plays The Upside-Down Pantry through normal inputs and takes all three ladles.
export default async B => {
  const { G, b, V, go, leap, step, wait, tap, note } = B, p = G.p, vec = a => new V(...a);
  // Turns the hero over with the Spatula and waits to land on the other side.
  const flip = (land = true) => { note('flip'); const was = p.flipped; tap('tool'); if (p.flipped === was) { step(20); tap('tool'); } if (p.flipped === was) B.fail('the Spatula did not flip'); if (land) wait(() => p.grounded, 240); step(4); };
  // Runs toward a point, flips there, and keeps running until something is underfoot.
  const cross = (at, to) => { const d = vec(at); for (let i = 0; i < 300 && p.pos.clone().sub(d).setY(0).length() > .9; i++) { b.dir = d.clone().sub(p.pos); b.push = 1; step(); } const was = p.flipped; b.tool = true; note('cross'); for (let i = 0; i < 200; i++) { b.dir = vec(to).sub(p.pos); b.push = Math.min(1, b.dir.clone().setY(0).length() / 2); if (i === 3) b.tool = false; step(); if (i > 12 && p.grounded) break; } B.clear(); if (p.flipped === was) B.fail('mid-air flip failed'); step(4); };
  // Does something that may take a few goes, the way a person would, until it has worked.
  const until = (done, act, n = 8) => { for (let i = 0; i < n && !done(); i++) { try { act(); step(15); } catch (e) { if (done()) return; if (i === n - 1) throw e; B.clear(); step(30); } } if (!done()) B.fail('gave up trying'); };
  // Swims through weightless space to a point.
  const drift = (at, near = 1.6) => { note('drift ' + at); const t = vec(at); for (let i = 0; i < 1800; i++) { const d = t.clone().sub(p.heart(new V())); if (d.length() < near || p.g) break; const up = d.dot(p.up); b.dir = d; b.push = Math.min(1, d.clone().addScaledVector(p.up, -up).length() / 2); b.jump = up > .5; b.dash = up < -.5; step(); if (i === 1799) B.fail('drift timed out'); } B.clear(); };

  // Dry store
  go([0, 0, 6]); leap([1.5, 1.5, 10], { hop: false }); leap([3.4, 3.1, 14.5]); go([0, 0, 19]); leap([0, 0, 28]); B.fight(12); go([-3, 0, 40], { near: 1.2 });
  const land = y => () => p.grounded && Math.abs(p.pos.y - y) < 2; until(() => p.pos.z > 62 && land(0)(), () => { if (!p.flipped) { if (p.pos.z < 46) go([0, 0, 42]); flip(); } B.fight(9); go([0, 12, 65]); flip(); });
  // Jar Jar Jar
  go([4, 0, 80]); go([10, 0, 81]); until(() => G.had(1), () => {
    const q = p.pos, r = Math.hypot(q.x - 20, q.z - 73), steer = to => { flip(false); for (let i = 0; i < 240 && !(p.grounded && i > 9); i++) { const d = vec(to).sub(q).setY(0); b.dir = d; b.push = Math.min(1, d.length() / 1.5); step(); } B.clear(); };
    if (!p.flipped && q.y < 3 && r > 8) { go([20, 0, 83]); steer([20, 0, 82]); } else if (p.flipped && q.y > 16) { go([20, 17, 79.3], { near: .5 }); steer([20, 0, 79]); } else if (!p.flipped && q.y < 3) { go([20, 0, 73], { near: .6 }); steer([20, 0, 73]); }
    else if (p.flipped && q.y < 9) { go([23.4, 0, 73], { near: .5, tall: 9, until: () => !p.grounded }); wait(() => p.grounded, 200); } else if (p.flipped) { go([20, 12.8, 73], { near: .4 }); steer([20, 0, 73]); } else B.ladle(1);
  }, 20); if (p.flipped) flip(); wait(() => p.grounded, 300); step(60);
  go([12, 0, 82]); go([4, 0, 79], { near: 1.2 }); until(() => p.pos.z > 86 && land(0)(), () => { if (!p.flipped) { go([1, 0, 78]); flip(); } go([1, 12, 87], { near: 1 }); flip(); }); go([1, 0, 93]);
  until(() => p.pos.z > 114 && land(0)(), () => { if (p.flipped) return cross([0, 12, 113.4], [0, 0, 122]); if (p.pos.z < 97) leap([0, 0, 101], { near: 3 }); cross([0, 0, 103.4], [0, 12, 111]); }, 12); go([-3, 0, 124], { near: 1.2 });
  // Jam vault: over the jam by the ceiling, and out by jelly
  go([0, 0, 131]); go([0, 0, 139]); B.fight(10); go([0, 0, 141]); go([0, 0, 145]); flip(); until(() => land(0)() && p.pos.z > 150, () => { if (!p.flipped) flip(); go([0, 14, 156.5]); flip(); });
  // The Jelly Remembers
  go([10, 0, 157.5], { max: 2400 }); go([18, 0, 157.5]); const heard = q => (G.actors.filter(o => o.constructor.name === 'Switch').sort((m, n) => m.pos.distanceTo(vec(q)) - n.pos.distanceTo(vec(q)))[0]?.count || 0) > 0; const bell = (x, y, z, form) => { go([x, y, z], { near: 2.2, tall: 2 }); for (let i = 0; i < 12; i++) { b.dir = vec([x, y, z]).sub(p.pos); b.push = .1; b.zap = i % 6 < 2; step(); } B.clear(); step(150); note('bell ' + form); if (!heard([x, y, z])) throw new Error('missed the bell |'); };
  const sugar = () => until(() => p.pos.y > 7 && p.pos.x > 36, () => { if (p.pos.y < 3) { bell(20, 0, 149, 'sugar'); go([30, 0, 152.6]); } leap([30, 4.6, 158], { near: 3.5, tries: 2 }); go([32.4, 4.6, 157.6], { near: .5 }); leap([41, 7.4, 157], { near: 3.5, tries: 1 }); }); sugar(); until(() => heard([43.4, 7.4, 153]), () => { sugar(); bell(43.4, 7.4, 153, 'ball'); });
  const bounceTo = (at, from, first) => { note('bounce to ' + at); for (let t = 0; t < 10; t++) { if (from[1] > 3 && p.pos.y < 3 && first) { sugar(); bell(43.4, 7.4, 153, 'ball'); } if (from[1] < 3 || p.pos.y > 3) go(from, { near: .7 }); let up = false; for (let i = 0; i < 420; i++) { const goal = up ? vec(at) : vec([30, 0, 158]), d = goal.sub(p.pos); b.dir = d; b.push = Math.min(1, d.clone().setY(0).length() / 1.5); step(); if (p.climb() > 15) up = true; if (up && p.grounded) break; } B.clear(); step(5); if (p.pos.distanceTo(vec(at)) < 5) return; go([22, 0, 165], { max: 900, until: () => p.pos.y < 3 }); } B.fail('never bounced there'); };
  until(() => heard([37, 12.4, 170.6]), () => { if (p.pos.y < 12) bounceTo([32, 12.4, 168.5], [38.4, 7.4, 158], true); bell(37, 12.4, 170.6, 'cake'); }); bounceTo([19, 19.6, 158], [30, 12.4, 167]); B.ladle(2);
  go([24, 0, 160], { max: 900, until: () => p.pos.y < 1 }); go([18, 0, 157.5]); go([10, 0, 157.5], { max: 2400 });
  go([0, 0, 170], { max: 2600 }); note('jelly out'); for (let i = 0, up = false; i < 900 && !(p.grounded && p.pos.y > 6.5); i++) { up ||= p.climb() > 15; const d = vec(up && p.pos.y > 5 ? [0, 7, 184] : [0, 0, 175.5]).sub(p.pos); b.dir = d; b.push = Math.min(1, d.clone().setY(0).length() / 1.5); b.jump = !up && d.setY(0).length() < 3.6 && i % 60 < 30; step(); if (p.grounded && p.pos.y < 1) up = false; } B.clear(); go([3, 7, 187], { near: 1.4 });
  // Larder: ring the bell, ride the sand
  go([0, 7, 191]); go([0, 7, 199]);
  const turn = (at) => { note('turn'); for (let t = 0; t < 8; t++) { const n = p.up.clone(); go(() => vec([at[0], p.pos.y, at[1]]), { near: 1.5, tall: 3, max: 600 }); for (let i = 0; i < 40; i++) { b.dir = new V(0, 0, 1); b.push = .05; b.zap = i % 20 < 2; step(); if (p.up.dot(n) < .9) break; } B.clear(); step(165); if (p.up.dot(n) < -.9) return; } B.fail('the timer never turned'); };
  const ride = (cake, out, test) => { note('ride'); for (let t = 0; t < 6; t++) { const body = G.space.bodies.filter(o => o.name === 'sand')[cake]; go(() => { const q = body.group.position.clone(); q.addScaledVector(p.up, .5); return q; }, { near: 1, tall: 3, max: 500, until: () => p.ground?.body === body || body.group.position.clone().sub(p.pos).dot(p.up) > 3.5 }); for (let i = 0; i < 40 && p.ground?.body !== body; i++) { b.dir = body.group.position.clone().sub(p.pos); b.push = .3; step(); } if (p.ground?.body !== body) return false; for (let i = 0; i < 700; i++) { const y = p.pos.clone().sub(vec([0, 24, 0])).dot(p.up); if (y > -3 + (out[3] || 0)) break; const d = body.group.position.clone().sub(p.pos); b.dir = d; b.push = d.addScaledVector(p.up, -d.dot(p.up)).length() > .8 ? .4 : 0; step(); } b.dir = null; go(out.slice(0, 3), { near: 1.2, tall: 6, max: 240, until: test }); if (test()) return true; } return false; };
  until(() => p.pos.z > 216.8, () => { wait(() => p.grounded, 300); turn([0, 201]); ride(0, [0, 24, 218], () => p.pos.z > 216.8); }, 12); wait(() => p.grounded, 400);
  const second = () => { const s = Math.sign(p.up.y); return [6 * s, 224]; };
  until(() => p.pos.z > 239.4, () => { turn(second()); ride(3, [0, 24, 241], () => p.pos.z > 239.4); wait(() => p.grounded || p.g === 0, 400); }, 12); if (p.pos.z < 239.4) B.fail('stuck in the larder');
  // Ice box
  drift([2, 28, 246]); drift([8, 33, 256]); drift([8, 33, 261]); drift([0, 24, 268]); drift([-8, 15, 273]); drift([-8, 15, 278]); drift([0, 26, 284]); drift([0, 28.4, 290], 1); drift([0, 28.4, 294], 1); wait(() => p.grounded, 300);
  // Spice carousel
  go([3, 25, 297], { near: 1.3 }); const wheel = G.space.bodies.find(o => o.name === 'carousel'), S6 = Math.PI / 3, on = (a, r, y) => () => wheel.toWorld([Math.cos(a) * r, y, Math.sin(a) * r]), w = (a, r, y, o) => go(on(a * S6, r, y), { near: 1, tall: 1.6, max: 900, ...o });
  const turned = f => ({ until: () => f() || p.mode === 'fly' }), slices = [
    () => { w(.3, 13.4, 0); w(.8, 13.4, 0, turned(() => p.up.y < .5)); }, () => { w(1, 15.8, 8); w(1.35, 15.8, 9.6); w(1.75, 13.4, 9.6, turned(() => p.up.y < -.5)); }, () => { w(2, 9, 12); w(2.35, 5.6, 12); w(2.8, 4.4, 9.8, turned(() => Math.abs(p.up.y) < .4)); },
    () => { w(3, 3.3, 5); w(3.3, 3.3, 2.4); w(3.8, 5.6, 1, turned(() => p.up.y > .6)); }, () => { w(4, 9, 0); w(4.35, 13.4, 0); w(4.8, 13.2, 1, turned(() => p.up.y < -.5)); }, () => { w(5, 10, 12, { until: () => p.mode === 'fly' || p.pos.y > 37.5, max: 900 }); }];
  until(() => p.pos.y > 37 && p.pos.z > 341, () => {
    wait(() => p.grounded, 300); const l = wheel.toLocal(p.pos, new V()), r = Math.hypot(l.x, l.z); if (r > 16.2 || l.y > 12.6) { if (p.pos.z < 303) go([0, 25, 303]); w(0, 18.8, 0); w(0, 13, 0); return; }
    slices[((Math.round(Math.atan2(l.z, l.x) / S6) % 6) + 6) % 6](); wait(() => p.mode !== 'fly' && p.grounded, 500);
  }, 30);
  // The cupboard door: three bolts
  go([0, 38, 350]); go([0, 38, 357]); B.fight(9); const ring = (x, y, z) => { note('ring ' + [x, y, z]); go([x, y, z], { near: 2.1, tall: 2 }); for (let i = 0; i < 20; i++) { b.dir = vec([x, y, z]).sub(p.pos); b.push = .1; b.zap = i % 10 < 2; step(); } B.clear(); step(20); if (!heard([x, y, z])) throw new Error('missed the bell |'); };
  until(() => heard([-8, 38, 372]), () => { if (!p.flipped && Math.hypot(p.pos.x + 8, p.pos.z - 372) > 3.2) { go([2, 38, 366]); flip(); } if (p.flipped) { go([-8, 52, 372], { near: .6 }); flip(); } ring(-8, 38, 372); });
  until(() => heard([9, 52, 379]), () => { if (!p.flipped) flip(); go([2, 52, 376]); B.fight(9); ring(9, 52, 379); }); go([2, 52, 378]); flip(); B.fight(10);
  until(() => heard([12.6, 45, 386]), () => { if (p.pos.y < 44) jellyLedge(); ring(12.6, 45, 386); }, 12); step(480); until(() => p.up.y < -.5, () => { go([4, 38, 388], { near: 1.4 }); go([0, 38, 391]); go([0, 38, 402], { until: () => p.up.y < -.5, max: 300 }); }); wait(() => p.grounded, 500); step(60);
  function jellyLedge() { note('jelly ledge'); for (let i = 0, up = false; i < 900 && !(p.grounded && p.pos.y > 44); i++) { up ||= p.climb() > 14; const d = vec(up && p.pos.y > 43 ? [12.4, 45, 383] : [7, 38, 383]).sub(p.pos); b.dir = d; b.push = Math.min(1, d.clone().setY(0).length() / 1.5); b.jump = !up && d.setY(0).length() < 3.4 && i % 60 < 30; step(); if (p.grounded && p.pos.y < 39) up = false; } B.clear(); }
  // Up the cookery books and home
  const K = G.space.bodies.find(o => o.name === 'kitchen'), k = (x, y, z) => K.toWorld([x, y, z]).toArray(); go(k(-6, 14, 8), { near: 1.4 }); go(k(-17, 14, 3)); leap(k(-24, 17, 0), { near: 3 }); leap(k(-30, 20, -1), { near: 3 }); leap(k(-36, 23, 1), { near: 3 }); B.whisk(k(-36, 23, 1)); B.ladle(0);
};
