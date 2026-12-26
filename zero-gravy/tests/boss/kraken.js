// Beats the Rinse Kraken through normal inputs. In a level route: await (await import('/tests/boss/kraken.js')).default(B);
export default (B, max = 24000) => {
  const { G, b, step, clear, fail } = B, V = B.V, boss = G.actors.find(o => o.constructor.name === 'Kraken'); if (!boss) fail('no Kraken'); B.note('kraken'); let n = 0, jumpT = 0; const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  const world = (a, h, z) => boss.root.localToWorld(boss.put(new V(), a, h, z));
  while (!boss.dead) {
    const p = G.p, R = boss.R, hl = boss.hl, A = boss.heroA, home = -boss.side * 1; b.zap = b.dash = false; b.push = 1; let dir = null, jump = false;
    const stuck = boss.hoses.find(h => h.state === 'stuck'), rear = boss.hoses.find(h => h.state === 'rear'), plates = G.actors.filter(o => o.constructor.name === 'Plate' && !o.dead && !o.home && o.go), arms = G.actors.filter(o => o.constructor.name === 'SprayArm' && !o.dead && o.go);
    if (boss.plugSpot.live || stuck) { const s = boss.plugSpot.live ? boss.plugSpot : stuck.spot, t = s.heart(new V()); dir = t.sub(p.heart()); const l = dir.length(); if (l < s.r + 1.7) { b.push = .06; b.zap = n % 16 < 3; } }
    else if (rear) { const off = wrap(A - boss.psi - rear.a); dir = world(A + (off >= 0 ? .4 : -.4), 0, hl.z).sub(p.pos); }
    else if (plates.length) { const t = plates.sort((x, y) => x.pos.distanceTo(p.pos) - y.pos.distanceTo(p.pos))[0]; dir = t.pos.clone().sub(p.pos); const l = dir.length(); b.push = l < 12 ? .1 : 0; b.zap = l < 11 && n % 15 < 3; if (l > 14) dir = null; }
    if (!dir) { dir = world(A, 0, home).sub(p.pos); b.push = Math.min(1, dir.length() * .5); }
    for (const x of arms) { const gap = wrap(A - x.ang) * x.dir * R; if (gap > 0 && gap < 2.6) jump = true; }
    if (jump) jumpT = 18; b.jump = jumpT-- > 0; b.dir = dir; step(); if (++n > max) fail('kraken not beaten, hp ' + boss.hp);
  }
  clear(); step(10); return n;
};
