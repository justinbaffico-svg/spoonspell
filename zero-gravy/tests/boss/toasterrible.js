// Beats the Toasterrible through normal inputs. In a level route: await (await import('/tests/boss/toasterrible.js')).default(B);
export default (B, max = 16000) => {
  const { G, b, step, clear, fail } = B, d = new B.V(), boss = G.actors.find(o => o.constructor.name === 'Toasterrible'); if (!boss) fail('no Toasterrible'); B.note('toasterrible'); let n = 0, log = {};
  while (!boss.dead) {
    const p = G.p, slices = G.actors.filter(o => o.constructor.name === 'Slice' && !o.home && !o.dead && o.alt < 3), waves = G.actors.filter(o => o.constructor.name === 'Wave' && !o.dead); let jump = false; b.push = 1; b.zap = false; b.dash = false;
    for (const w of waves) { const h = w.map.dist(w.body.toLocal(p.pos)); if (h.d > w.d && h.d - w.d < 2.6) jump = true; }
    if (boss.jam) { const t = boss.nose.getWorldPosition(new B.V()); b.dir = d.copy(t).sub(p.pos).clone(); const far = boss.reached({ at: p.heart(), r: 1.3 }) ? 0 : 1; b.push = far ? 1 : .05; b.zap = !far && n % 16 < 3; if (far && boss.box.d(p.pos.x, p.pos.y, p.pos.z) < .8) b.dir.addScaledVector(d.copy(p.fwd).cross(p.up), 9); }
    else {
      const s = slices.sort((x, y) => x.pos.distanceTo(p.pos) - y.pos.distanceTo(p.pos))[0], l = s ? s.pos.distanceTo(p.pos) : 99; if (s && l < 12) { b.dir = d.copy(s.pos).sub(p.pos).clone(); b.push = .12; b.zap = n % 15 < 3; } else { const away = d.copy(p.pos).sub(boss.pos), g = boss.gap(); b.dir = away.clone(); b.push = g < 9 ? 1 : 0; }
    }
    if (jump) log.jump = 16; b.jump = (log.jump = (log.jump || 0) - 1) > 0; step(); if (++n > max) fail('boss not beaten, hp ' + boss.hp);
  }
  clear(); step(10); return n;
};
