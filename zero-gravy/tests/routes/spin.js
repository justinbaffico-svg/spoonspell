// The bot's way through The Spin Cycle, in legs so that any part can be tried alone: run(B, from, to).
const X = -60;
export const legs = {
  corridor: { at: null, async run(B, H) {
    const { G } = B, cars = G.space.bodies.filter(b => b.name === 'corridor'), flat = (car, off) => { const a = Math.abs(((car.angle - off) % Math.PI + Math.PI) % Math.PI); return Math.min(a, Math.PI - a) < .42; };
    const to = z => { if (G.p.pos.z < z - 1) H.run([X, 0, z]); }; // skips what is behind, so the leg can start again from a checkpoint
    to(0); to(31); to(40.8); if (G.p.pos.z < 44) { B.fight(5, null, 2500); H.hold([X, 0, 41], () => flat(cars[1], 0)); to(48); } if (G.p.pos.z < 58) { H.hold([X, 0, 54], () => flat(cars[1], Math.PI / 2)); to(61); } to(68.3); to(107); B.go([X, 0, 111]);
  } },
  drum: { at: [X, 0, 111], async run(B, H) {
    const { G } = B; B.go([-50, 0, 117]); H.run([-42, 0, 117]); const d = G.space.bodies.find(b => b.name === 'drum'), c = d.group.position;
    // Walk round to the ceiling, where the door is, then out of it.
    const top = x => () => { const a = Math.atan2(G.p.pos.z - c.z, c.y - G.p.pos.y), n = Math.min(Math.PI, Math.max(0, a) + .5) - .12; return [x, c.y - Math.cos(n) * 8.9, c.z + Math.sin(n) * 8.9]; };
    H.run([-20, 0, 117], { max: 200, soft: true }); H.run(top(-13), { max: 1500, until: () => G.p.pos.y > 17 && Math.abs(G.p.pos.z - 117) < 1.6 && Math.abs(G.p.pos.x + 13) < 2 }); H.run([-5, 17.8, 117], { max: 200, until: () => G.p.pos.x > -8 }); B.wait(() => G.p.grounded && G.p.up.y > .9, 400);
  } },
  bells: { at: [-5, 0, 117], async run(B, H) {
    const { G } = B, bells = () => G.actors.filter(o => o.constructor.name === 'Switch' && Math.abs(o.pos.z - 117) < 14 && o.pos.y > -2 && o.pos.y < 28 && o.pos.x < 40), near = () => bells().sort((a, b) => a.pos.distanceTo(G.p.pos) - b.pos.distanceTo(G.p.pos))[0];
    const ring = o => { B.go(() => o.pos, { near: 2.2, tall: 2, max: 1200 }); B.b.dir = o.pos.clone().sub(G.p.pos); B.b.push = .1; B.tap('zap'); B.clear(); B.step(20); };
    H.run([5, 0, 117]); let o = near(); ring(o); if (G.p.field?.kind !== 'axis') B.fail('the bell did not turn down outward');
    for (let k = 0; G.p.pos.y < 18; k++) { o = near(); B.go(() => o.pos, { near: 1.8, tall: 2, max: 1200 }); B.wait(() => o.pos.y > 25.2 || k > 0, 2400); } // ride up beside the bell
    H.stay(() => o.pos, () => o.pos.y > 25.3, 2400); ring(o); H.fall([18, 12, 117]); if (G.p.pos.y < 11) B.fail('missed the island'); B.go([24, 12, 117]); B.go([30, 12, 117]); B.go([36, 12, 117]);
  } },
  rack: { at: [36, 12, 117], async run(B, H) {
    B.go([50, 12, 109]); H.run([50, 12, 93]); H.run([50, 12, 82]); H.run([50, 12, 72]); const coins = B.G.space.bodies.filter(b => b.name === 'coin');
    for (const [i, z] of [[0, 67], [1, 60], [2, 53]]) { B.go([50, 12, z + 3.4]); B.wait(() => { const c = coins[i], x = c.group.position.x - 50; return Math.abs(x) > 6 && Math.sign(x) * (x - (c.was ?? x)) >= 0 || (c.was = x, false); }, 900); H.run([50, 12, z - 3.4]); }
  } },
  top: { at: [50, 12, 78], async run(B, H) { B.whisk([55, 12, 80]); H.run([50, 40, 70]); B.leap([53, 41, 65.5], { near: 1.4, hop: false }); B.leap([46, 40, 63], { near: 1.6 }); H.run([46, 40, 57.5]); B.leap([50, 41.5, 55], { near: 1.4, hop: false }); B.leap([54, 40, 52], { near: 1.5, hop: false }); H.run([54, 40, 45.5]); B.leap([50, 41, 42], { near: 1.4, hop: false }); B.leap([47, 43, 38], { near: 1.4 }); B.leap([51, 45, 34.5], { near: 1.4 }); B.leap([50, 47, 29.5], { near: 2 }); B.ladle(2); B.whisk([52.5, 47, 26.5]); } },
  wheels: { at: [50, 12, 49], skip: true, async run(B, H) { if (B.G.p.pos.z < 25) return; B.go([50, 12, 47]); H.over([50, 17, 11]); } },
  pin: { at: [50, 17, 11], async run(B, H) {
    const { G } = B, road = [[50, 17, 3], [50, 15.6, -8], [45, 13, -20], [33, 9.5, -28], [18, 5, -30], [5, 0, -24], [-2, -5, -10], [-2, -10.5, 6], [-1, -16, 22], [0, -20.6, 36], [0, -21.9, 46]]; B.go([50, 17, 6]); B.step(10); if (!G.save.tools.includes('pin')) B.fail('no Rolling Pin');
    for (const p of road) H.run(p, { near: 3, tall: 3, smash: true });
  } },
  filter: { at: [0, -22, 48], async run(B, H) {
    const { G } = B; B.go([0, -22, 67], { until: () => G.p.pos.y < -25, max: 400 }); B.wait(() => G.p.grounded, 600); for (const p of [[14, -50, 56], [-16, -50, 60], [2, -50, 90]]) { B.go(p, { near: 1.8, tall: 1.5 }); B.b.dir = new B.V(...p).sub(G.p.pos); B.b.push = .1; B.tap('zap'); B.clear(); B.step(12); } B.ladle(1);
    H.hold([15, -50, 81], () => G.p.pos.y > -21, 1500); H.run([15, -22, 70], { max: 300 });
  } },
  arms: { at: [0, -22, 48], async run(B, H) {
    const { G } = B, arms = G.space.bodies.filter(b => b.name === 'arm'); const [A, C] = G.build.stands; H.aboard(arms[0], 15); H.off(arms[0], A); H.hopOn(arms[1], A); H.off(arms[1], C); H.hopOn(arms[2], C); H.off(arms[2], [-24, -15.5, 83.9]);
  } },
  basket: { at: [-24, -15.5, 84], async run(B, H) {
    const { G } = B, b = G.space.bodies.find(q => q.name === 'basket'), at = p => () => b.toWorld(p); const steps = [[3.5, 4.2, -4.8], [5, 6.4, .4], [4.6, 8.6, 5], [0, 10.8, 5.4], [-4.7, 13, 4.8], [-5.2, 15.2, 0], [-4.6, 17.4, -4.8], [0, 19.6, -5.2], [4.7, 21.8, -4.6], [4.6, 24, .6], [-.5, 25.75, 1]];
    for (const p of steps) H.jump(at(p)); B.whisk(b.toWorld([-1.5, 26, 1]));
  } },
  rinse: { at: [-20, 25, 82], async run(B, H) { H.swim([-20, 34, 76]); H.swim([-14, 44, 64]); H.swim([-9, 52.6, 55], { land: true }); B.go([-7, 50, 51]); } },
  vents: { at: [-7, 50, 51], async run(B, H) { H.glide([2, 52, 46]); H.glide([11, 52, 40]); H.glide([18.5, 56, 34]); H.glide([28, 56, 30]); } },
  boss: { at: [30, 56, 30], async run(B, H) { B.go([30, 56, 36]); H.run([30, 56, 45], { max: 300, soft: true }); B.step(300); (await import('/tests/boss/kraken.js')).default(B); B.wait(() => B.G.actors.some(o => o.constructor.name === 'Ladle' && o.index === 0) || B.G.had(0), 1200); B.step(60); B.ladle(0); } },
};

// Moves the stock bot does not have.
export function helpers(B) {
  const { G, b, V, step, clear, fail } = B, v = p => (typeof p === 'function' ? v(p()) : p.isVector3 ? p.clone() : new V(...p)), down = new V(), probe = new V(); let held = 0;
  const flat = d => d.clone().addScaledVector(G.p.up, -d.dot(G.p.up)), floorAhead = far => { probe.copy(G.p.pos).addScaledVector(G.p.up, .8).addScaledVector(G.p.fwd, far); down.copy(G.p.up).negate(); return G.space.sweep(probe, down, 3.2, .05); };
  const foe = r => G.actors.some(o => o.foe && !o.dead && o.pos.distanceTo(G.p.pos) < r);
  const press = () => { if (held > 0) { held--; b.jump = held > 6; } }, jump = () => { if (held <= 0) held = 20; };
  const H = {
    // Runs to a point, jumping gaps and anything in the way.
    run(p, o = {}) { let n = 0, stuck = 0; const last = new V(); held = 0; B.note('run ' + JSON.stringify(p)); for (;;) { const t = v(p), d = t.sub(G.p.pos), f = flat(d); if (f.length() < (o.near || .9) && Math.abs(d.dot(G.p.up)) < (o.tall || 2.5)) break; if (o.until?.()) break; b.dir = d; b.push = 1; if (o.smash) b.tool = true; else b.zap = foe(5) && n % 16 < 2; press(); if (G.p.grounded && !floorAhead(1.1)) jump(); stuck = G.p.pos.distanceTo(last) < .04 ? stuck + 1 : Math.max(0, stuck - 2); if (stuck > 12) { jump(); } last.copy(G.p.pos); step(); if (++n > (o.max || 1500)) { if (o.soft) break; clear(); fail('run timed out'); } } clear(); },
    // Keeps close to a point until something is true.
    hold(p, until, max = 2400) { let n = 0; B.note('hold'); while (!until()) { const d = v(p).sub(G.p.pos), f = flat(d); b.dir = d; b.push = Math.min(1, f.length()); if (f.length() < .3) b.push = 0; step(); if (++n > max) { clear(); fail('hold timed out'); } } clear(); },
    stay(p, until, max) { H.hold(p, until, max); },
    // Falls toward a landing place.
    fall(p) { B.note('fall'); for (let i = 0; i < 500; i++) { const d = v(p).sub(G.p.pos), f = flat(d); b.dir = d; b.push = Math.min(1, f.length() * .4); step(); if (G.p.grounded && i > 20 && G.p.up.y > .9) break; } clear(); },
    // One good jump with a hop in the middle, aimed at a moving place.
    jump(p, o = {}) { B.note('jump ' + JSON.stringify(v(p).toArray().map(x => +x.toFixed(1)))); for (let t = 0; t < 6; t++) { b.dir = v(p).sub(G.p.pos); b.push = .3; step(2); b.jump = true; step(15); b.jump = false; step(5); b.jump = true; for (let i = 0; i < 200; i++) { const d = v(p).sub(G.p.pos), f = flat(d); b.dir = d; b.push = Math.min(1, f.length() * .7); if (i > 8 && f.length() < 1.2) b.jump = false; step(); if (G.p.grounded && i > 4) break; } clear(); step(4); const d = v(p).sub(G.p.pos); if (d.length() < (o.near || 2.4)) return; } fail('jump missed'); },
    // Over the plate wheels: keep heading forward in their own ground, hop when the next one is near.
    over(p) { B.note('over'); for (let i = 0; i < 2400; i++) { const d = v(p).sub(G.p.pos), up = G.p.up, own = G.p.field?.kind === 'surface', last = G.p.pos.z < 31; if (d.length() < 2.5) { clear(); return; } b.dir = own ? new V(0, 0, up.y < 0 ? 1 : -1).addScaledVector(new V(0, 1, 0), up.z < 0 ? -.01 : .01) : d; b.push = 1; press(); if (G.p.grounded && (own ? (last ? up.z < -.12 && up.z > -.5 : up.z < -.45 && up.z > -.9) && up.y > 0 : !floorAhead(1.1) || (G.p.pos.y < 16.5 && G.p.pos.z < 19))) jump(); step(); } fail('over timed out'); },
    // Gets on a turning arm at a distance from its middle.
    aboard(arm, r) { B.note('aboard'); const spot = () => arm.spot(G.p.pos, r); for (let t = 0; t < 40; t++) { let n = 0; while (flat(spot().sub(G.p.pos)).length() > 5 && n++ < 1200) { b.dir = arm.name && G.p.grounded && G.p.ground?.body.name === 'arm' ? null : spot().sub(G.p.pos); if (!b.dir) { b.dir = G.p.ground.body.spot(G.p.pos, r).sub(G.p.pos); b.push = Math.min(1, b.dir.length() * .6); } else b.push = 1; step(); } b.dir = spot().sub(G.p.pos); b.push = 1; b.jump = true; step(15); b.jump = false; step(4); b.jump = true; for (let i = 0; i < 150; i++) { const d = spot().sub(G.p.pos), f = flat(d); b.dir = d; b.push = Math.min(1, f.length()); if (f.length() < .8) b.jump = false; step(); if (G.p.grounded && i > 4) break; } clear(); step(3); if (G.p.ground?.body === arm) return; } fail('never got aboard'); },
    // Waits on a stand for an arm to come by, then hops on to the end of it.
    hopOn(arm, at) { B.note('hop on'); for (let t = 0; t < 12; t++) { const edge = () => { const e = arm.group.position.clone().setY(v(at).y).sub(v(at)).setLength(2).add(v(at)); return e; }; H.hold(edge, () => G.p.grounded && G.p.pos.y > v(at).y - 1 && flat(arm.spot(G.p.pos, 21).sub(G.p.pos)).length() < 5, 1500); b.dir = arm.spot(G.p.pos, 21).sub(G.p.pos); b.push = 1; b.jump = true; for (let i = 0; i < 120; i++) { const d = arm.spot(G.p.pos, 21).sub(G.p.pos), f = flat(d); b.dir = d; b.push = Math.min(1, f.length()); if (i > 10) b.jump = false; step(); if (G.p.grounded && i > 4) break; } clear(); step(3); if (G.p.ground?.body === arm) return; H.jump(at, { near: 4 }); } fail('never hopped on'); },
    // Rides an arm until a place is near, then jumps to it.
    off(arm, p) { B.note('off'); for (let i = 0; i < 4000; i++) { const d = v(p).sub(G.p.pos); if (G.p.grounded && flat(d).length() < 8.5) { H.jump(p, { near: 4 }); return; } b.dir = arm.spot(G.p.pos, 21.5).sub(G.p.pos); b.push = Math.min(1, b.dir.length() * .6); step(); } fail('never got off'); },
    // Weightless: rise with jump, sink with dash.
    swim(p, o = {}) { B.note('swim ' + p); for (let i = 0; i < 1800; i++) { const d = v(p).sub(G.p.pos), up = d.dot(G.p.up); if (o.land ? G.p.grounded && i > 60 && d.length() < 6 : d.length() < 2.4) { clear(); return; } b.dir = d; b.push = Math.min(1, flat(d).length() * .5); b.jump = up > .5 && i % 45 > 3; b.dash = up < -.5; step(); } clear(); fail('swim timed out'); },
    // Rides steam and glides across to a platform.
    glide(p) { B.note('glide ' + p); for (let i = 0; i < 1500; i++) { const d = v(p).sub(G.p.pos), f = flat(d); if (f.length() < 1.2) { clear(); step(4); return; } b.dir = d; b.push = 1; if (G.p.grounded) { press(); if (!floorAhead(1.1)) jump(); } else { b.jump = i % 40 > 2; } step(); } clear(); fail('glide timed out'); },
  }; return H;
}
export async function run(B, from = null, to = null) { const H = helpers(B), names = Object.keys(legs); let i = from ? names.indexOf(from) : 0; if (from && legs[from].at) { const p = B.G.p; p.pos.set(...legs[from].at); p.field = null; p.settle(); p.vel.set(0, 0, 0); p.setCheck(p.pos.clone(), p.fwd); B.step(10); } for (; i < names.length; i++) { const s0 = B.stats.steps; for (let t = 0; ; t++) { const f0 = B.stats.faints; try { await legs[names[i]].run(B, H); break; } catch (e) { B.clear(); if (B.stats.faints > f0 && t < 3) { console.info(`leg ${names[i]} again after a faint`); B.wait(() => !B.G.p.dead && B.G.p.grounded, 600); continue; } e.message = `[${names[i]}] ` + e.message; throw e; } } console.info(`leg ${names[i]} ${((B.stats.steps - s0) / 60).toFixed(1)}s hp ${B.G.p.hp} faints ${B.stats.faints} falls ${B.stats.falls}`); if (names[i] === to) break; } }
export default async B => run(B);
