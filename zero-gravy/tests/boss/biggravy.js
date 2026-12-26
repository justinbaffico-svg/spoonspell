// Beats Big Gravy through normal inputs, using the fork and the rolling pin if the save has them.
export default (B, max = 40000) => {
  const { G, b, step, clear, fail } = B, V = B.V, boss = G.actors.find(o => o.constructor.name === 'BigGravy'); if (!boss) fail('no Big Gravy'); B.note('biggravy'); let n = 0, jumpT = 0; const has = t => G.save.tools.includes(t), pickTool = t => { if (has(t) && G.p.tools.current !== t) G.p.tools.select(t); };
  while (!boss.dead) {
    const p = G.p, h = boss.hl, find = k => G.actors.filter(o => o.constructor.name === k && !o.dead && !o.home).sort((x, y) => x.pos.distanceTo(p.pos) - y.pos.distanceTo(p.pos)); b.zap = b.dash = b.use = b.tool = false; b.push = 1; let to = [0, 0, Math.min(7, boss.edge * .4)], dir = null, jump = false;
    const lumps = find('Lump'), balls = find('Dumpling').filter(o => o.go), corks = find('Cork');
    if (boss.puddle && !boss.trunk.root.visible) to = null; else if (boss.puddle) { b.use = true; }
    if (boss.crownSpot.live) { dir = boss.crownSpot.heart(new V()).sub(p.heart()); if (dir.length() < 3.5) { b.push = .06; b.zap = n % 16 < 3; } }
    else if (boss.shade.visible && Math.hypot(h.x - boss.shade.position.x, h.z - boss.shade.position.z) < 4.2) to = [h.x + (h.x > 0 ? -6 : 6), 0, h.z];
    else if (balls.length && balls[0].pos.distanceTo(p.pos) < 12 && balls[0].z > h.z - 1) { dir = balls[0].pos.clone().sub(p.pos); if (has('pin') && balls[0].grow === 1) { pickTool('pin'); b.tool = true; } else { b.push = .05; b.zap = n % 15 < 3; } }
    else if (lumps.length && (lumps[0].t >= 1 || lumps[0].t > .8) && lumps[0].pos.distanceTo(p.pos) < 13 && !boss.shut) { dir = lumps[0].pos.clone().sub(p.pos); b.push = dir.length() > 9 ? 1 : .08; b.zap = n % 15 < 3; }
    else if (lumps.length && lumps[0].t < 1 && Math.hypot(h.x - lumps[0].x, h.z - lumps[0].z) < 3) to = [h.x + (h.x > lumps[0].x ? 5 : -5), 0, h.z];
    else if (corks.length) { if (has('fork')) { pickTool('fork'); dir = corks[0].pos.clone().sub(p.pos); b.push = dir.length() > 17 ? .8 : .08; b.tool = n % 40 < 3; } else { dir = corks[0].pos.clone().sub(p.pos); b.push = dir.length() > 13 ? .8 : .06; b.zap = n % 12 < 3; } }
    for (const w of G.actors.filter(o => o.constructor.name === 'Wave' && !o.dead)) { const q = w.map.dist(w.body.toLocal(p.pos)); if (q.d > w.d && q.d - w.d < 2.6) jump = true; } const lay = boss.arms.find(x => x.state === 'lay'); if (lay && lay.low < 2 && lay.z > h.z && lay.z - h.z < 3) jump = true;
    if (!dir) { dir = to ? boss.w(...to).sub(p.pos) : new V(); b.push = Math.min(1, dir.length() * .5); } if (jump) { jumpT = 20; } b.jump = jumpT-- > 0; b.dir = dir; step(); if (++n > max) fail('Big Gravy not beaten, hp ' + boss.hp + ' stage ' + boss.stage);
  }
  clear(); step(10); return n;
};
