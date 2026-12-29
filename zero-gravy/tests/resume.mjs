// Can a level be finished by somebody who left at a flag and came back later? The bot plays each level, and the moment it touches
// flag n the whole level is thrown away and entered again at that flag. Then it has to finish. node tests/resume.mjs [level[:flag] ...]
import { launch } from './lib.mjs'; import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), want = process.argv.slice(2), ids = want.length ? want : ['breakfast', 'spin', 'pantry', 'drawer']; let bad = 0;
async function run(id, flag) {
  const { page, errors, done } = await launch({ query: `&level=${id}` }); await page.addScriptTag({ path: path.join(here, 'bot.js') });
  await page.route('**/tests/routes/*.js', r => r.fulfill({ contentType: 'text/javascript', body: readFileSync(path.join(here, 'routes', path.basename(new URL(r.request().url()).pathname)), 'utf8').replace(/\bp = G\.p\b(?!\.)/g, 'p = B.hero') })); // routes keep hold of the hero, who is replaced
  const r = await page.evaluate(async ([id, flag]) => {
    const { G } = Bot; const step = G.step.bind(G), all = G.flags.length, met = []; let went = false; Bot.hero = new Proxy({}, { get: (_, k) => { const v = G.p[k]; return typeof v === 'function' ? v.bind(G.p) : v; }, set: (_, k, v) => { G.p[k] = v; return true; } });
    G.step = dt => { step(dt); const c = G.save.check; if (c && !met.includes(c)) met.push(c); if (flag && c === flag && !went && !G.p.dead) { went = true; G.enter(G.level, null, flag); G.mode = 'play'; } };
    try { await (await import(`/tests/routes/${id}.js`)).default(Bot); return { ok: true, all, met, went, secs: Math.round(Bot.stats.steps / 60), faints: Bot.stats.faints, falls: Bot.stats.falls }; } catch (e) { return { ok: false, all, met, went, e: e.message.slice(0, 260) }; }
  }, [id, flag]); await done(); return { ...r, errors };
}
for (const w of ids) {
  const [id, only] = w.split(':'), first = only ? { ok: true, met: [+only] } : await run(id, 0); if (!first.ok) { console.log('FAIL', id, JSON.stringify(first)); bad++; continue; } const sent = await (async () => { const src = readFileSync(path.join(here, '../src/levels/index.js'), 'utf8'), m = new RegExp(`id: '${id}', resume: (\\{.*?\\}),`).exec(src); return m && Object.keys(Function(`return ${m[1]}`)()).map(Number); })(); if (!sent) { console.log('SKIP', id, 'always starts at the beginning'); continue; } first.met = first.met.filter(n => !sent.includes(n)); if (!only) console.log(id, 'touches flags', first.met.join(' '), 'of', first.all);
  const results = await Promise.all(first.met.map(async n => [n, await run(id, n)])); for (const [n, r] of results) { if (!r.ok || r.errors.length) bad++; console.log(r.ok && !r.errors.length ? 'PASS' : 'FAIL', `${id} from flag ${n}`, JSON.stringify(r)); }
}
process.exit(bad ? 1 : 0);
