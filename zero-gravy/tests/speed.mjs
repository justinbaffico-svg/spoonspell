// Frame cost of each level along its route, per quality tier: node tests/speed.mjs [WxH] [level ...]
import { launch } from './lib.mjs'; import { fileURLToPath } from 'node:url';
const [w, h] = (process.argv[2] || '2560x1440').split('x').map(Number), ids = process.argv.length > 3 ? process.argv.slice(3) : ['hub', 'breakfast', 'quad', 'stairs', 'spin', 'soup', 'pantry', 'drawer', 'gravy'];
for (const id of ids) {
  const { page, done } = await launch({ width: w, height: h, query: `&level=${id}` }); await page.addScriptTag({ path: fileURLToPath(new URL('./bot.js', import.meta.url)) });
  const r = await page.evaluate(async id => {
    const { G } = Bot, v = G.view, gl = v.r.getContext(), px = new Uint8Array(4), out = { 0: [], 2: [] }, step = G.step.bind(G); let t = 0, sim = 0, steps = 0, calls = 0, tris = 0; v.r.info.autoReset = false;
    const time = q => { v.setQuality(q); v.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const a = performance.now(); for (let i = 0; i < 3; i++) { v.r.info.reset(); v.render(); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out[q].push((performance.now() - a) / 3); calls = Math.max(calls, v.r.info.render.calls); tris = Math.max(tris, v.r.info.render.triangles); };
    G.step = dt => { const a = performance.now(); step(dt); sim += performance.now() - a; steps++; t += dt; if (t > 9) { t = 0; time(0); time(2); } }; try { await (await import(`/tests/routes/${id}.js`)).default(Bot); } catch (e) { out.end = e.message.slice(0, 80); } const s = a => { a.sort((x, y) => x - y); return `${a[a.length >> 1]?.toFixed(1)} (worst ${a.at(-1)?.toFixed(1)})`; }; return `sim ${(sim / steps).toFixed(2)}  low ${s(out[0])}  high ${s(out[2])}  draws ${calls}  tris ${(tris / 1e6).toFixed(2)}M ${out.end || ''}`;
  }, id); console.log(id.padEnd(10), r); await done();
}
