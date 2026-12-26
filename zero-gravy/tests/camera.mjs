// Plays each level with the bot and reports how often the view is poor: hero hidden because the camera is
// too close, blocked by something solid, or outside the picture. node tests/camera.mjs [level ...]
import { launch } from './lib.mjs'; import { fileURLToPath } from 'node:url';
const ids = process.argv.length > 2 ? process.argv.slice(2) : ['hub', 'breakfast', 'quad', 'stairs', 'spin', 'soup', 'pantry', 'drawer', 'gravy'];
for (const id of ids) {
  const { page, done } = await launch({ query: `&level=${id}` }); await page.addScriptTag({ path: fileURLToPath(new URL('./bot.js', import.meta.url)) });
  const r = await page.evaluate(async id => {
    const { G } = Bot, V = Bot.V, step = G.step.bind(G), n = { all: 0, close: 0, blocked: 0, off: 0, fast: 0 }, spells = []; let run = null, last = null; const h = new V(), d = new V(), f = new V();
    G.step = dt => {
      step(dt); const p = G.p; if (G.mode !== 'play' || p.dead || G.cam.shot) { last = null; return; } n.all++; const c = G.view.cam; c.updateMatrixWorld(); p.heart(h); d.copy(h).sub(c.position); const len = d.length(); d.divideScalar(len || 1); let bad = '';
      if (p.tooClose || len < 1.3) { n.close++; bad = 'close'; } else { const hit = G.space.sweep(c.position, d, len - .6, .02); if (hit && hit.t < len - .6) { if (hit.t < len - 1.2) n.seen = (n.seen || 0) + 1; else { n.blocked++; bad = 'blocked'; } } f.copy(h).project(c); if (Math.abs(f.x) > 1 || Math.abs(f.y) > 1 || f.z > 1) { n.off++; bad = 'off'; } }
      c.getWorldDirection(f); if (last && f.angleTo(last) > .12) n.fast++; last = (last || new V()).copy(f); // more than 7 degrees in one frame reads as a jolt
      if (bad) { if (!run) run = { why: bad, t: G.levelTime, n: 0, at: p.pos.toArray().map(v => +v.toFixed(0)) }; run.n++; } else if (run) { if (run.n > 25) spells.push(run); run = null; }
    };
    let end = 'ok'; try { await (await import(`/tests/routes/${id}.js`)).default(Bot); } catch (e) { end = e.message.slice(0, 120); } const pc = k => (100 * n[k] / n.all).toFixed(1) + '%'; return { end, secs: Math.round(n.all / 60), close: pc('close'), blocked: pc('blocked'), off: pc('off'), dissolved: (100 * (n.seen || 0) / n.all).toFixed(1) + '%', jolts: n.fast, faints: Bot.stats.faints, worst: spells.sort((a, b) => b.n - a.n).slice(0, 6).map(s => `${s.why} ${(s.n / 60).toFixed(1)}s at t=${s.t.toFixed(0)} pos ${s.at}`) };
  }, id);
  console.log(id.padEnd(10), JSON.stringify({ ...r, worst: undefined })); for (const w of r.worst) console.log('            ', w); await done();
}
