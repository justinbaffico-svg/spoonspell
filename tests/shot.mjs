import { launch } from './lib.mjs'; const [,, id = 'title', x = '', out = 'a.png', w = '1280', h = '720', secs = '1.5'] = process.argv;
const { page, done, errors } = await launch({ width: +w, height: +h }); if (id !== 'title') await page.evaluate(id => __spoon.play(id), id);
await page.evaluate(([x, s]) => { const { G } = __spoon; G.auto = false; G.manual = true; if (x) { G.p.x = +x; G.p.z = 0; G.p.y = G.w.ground(+x, 0, 99); G.camSnap = true; G.p.inv = 99; } for (let i = 0; i < s * 60; i++) G.step(1 / 60); }, [x, +secs]);
await page.waitForTimeout(500); await page.screenshot({ path: out }); console.log(await page.evaluate(() => JSON.stringify({ calls: __spoon.G.r.info.render.calls, tris: __spoon.G.r.info.render.triangles, mode: __spoon.G.mode })), errors); await done();
