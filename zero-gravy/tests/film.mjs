// Photographs a bot run as contact sheets, to review a level the way a player sees it.
//   node tests/film.mjs breakfast outdir [seconds between frames = 4]      (needs Python with PIL for the sheets)
import { launch } from './lib.mjs'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const [, , id, dir = '.', every = '4'] = process.argv; mkdirSync(dir, { recursive: true });
const { page, errors, done } = await launch({ width: 1120, height: 630, query: `&level=${id}` }); await page.addScriptTag({ path: fileURLToPath(new URL('./bot.js', import.meta.url)) });
let n = 0; await page.exposeFunction('keep', (url, note) => { writeFileSync(`${dir}/${id}-${String(n++).padStart(3, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64')); });
const r = await page.evaluate(async ([id, every]) => { const { G } = Bot, c = document.querySelector('#c'), step = G.step.bind(G), shots = []; let t = 0; G.step = dt => { step(dt); t += dt; if (t >= every) { t = 0; for (const k of ['hurt', 'warp', 'flashK']) G.view.post.out.uniforms[k].value = 0; G.view.render(); shots.push(c.toDataURL('image/jpeg', .8)); } }; let out; try { await (await import(`/tests/routes/${id}.js`)).default(Bot); out = 'finished in ' + Math.round(Bot.stats.steps / 60) + ' s'; } catch (e) { out = e.message; } for (const s of shots) await keep(s); return out; }, [id, +every]);
console.log(id, r, n, 'frames', errors.length ? errors : ''); await done();
execFileSync('python3', ['-c', `
import glob
from PIL import Image
f=sorted(glob.glob('${dir}/${id}-[0-9]*.jpg')); W,H=480,270
for s in range(0,len(f),20):
    g=f[s:s+20]; o=Image.new('RGB',(W*4,H*((len(g)+3)//4)))
    for i,p in enumerate(g): o.paste(Image.open(p).resize((W,H)),((i%4)*W,(i//4)*H))
    o.save('${dir}/${id}-sheet%d.jpg'%(s//20))
`]);
