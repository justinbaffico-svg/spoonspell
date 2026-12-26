// Not a level: the hero hops onto (or into) set pieces, to prove that what you see is what you can stand on.
// [piece, lowest and highest the feet may end up, start z, landing x, landing z]
const TRY = [['teacup', .15, .5], ['saucepan', .05, .2], ['toaster', 1.7, 1.85], ['longtable', 1, 1.1], ['plate', .1, .25], ['books', 1.2, 1.8], ['cheese', 1.25, 1.4, 4, 0, -.4], ['cloud', 1.2, 1.9], ['hedge', 1.1, 1.25], ['fountain', .2, .3, 6, 0, 1.7], ['bricks', 1.55, 1.7], ['desk', .9, 1], ['cabinet', 2.05, 2.25], ['sugarcube', .75, .9], ['friedegg', .3, .5]];
export default ({ G, b, V, step, fail, clear, ladle }) => {
  for (const [name, low, high, from = 4, x = 0, z = 0] of TRY) {
    const s = G.gallery.find(o => o.name === name); if (!s) fail('no piece called ' + name); const to = new V(s.pos[0] + x, 0, s.pos[2] + z), aim = () => { b.dir = to.clone().sub(G.p.pos); b.dir.y = 0; return b.dir.length(); };
    G.p.pos.set(s.pos[0] + x, .1, s.pos[2] + from); G.p.vel.set(0, 0, 0); G.p.field = null; G.p.settle(); step(20); aim(); step(6); b.jump = true; step(14); b.jump = false; step(4); aim(); b.jump = true;
    for (let i = 0; i < 100; i++) { const f = aim(); b.push = Math.min(1, f); if (f < 1) b.jump = false; step(); if (G.p.grounded && i > 6 && f < .6) break; } clear(); step(40);
    if (!G.p.grounded || G.p.pos.y < low || G.p.pos.y > high) fail(`${name}: feet at ${G.p.pos.y.toFixed(2)}, wanted ${low} to ${high}`);
  }
  const l = G.actors.find(o => o.constructor.name === 'Ladle'); G.p.pos.copy(l.pos).add(new V(0, .1, -5)); G.p.settle(); step(5); ladle(0);
};
