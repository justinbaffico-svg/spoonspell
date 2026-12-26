// The bot plays levels start to finish. node tests/run.mjs [level ...]   All levels with a route run by default.
import { launch } from './lib.mjs'; import { readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), want = process.argv.slice(2), ids = want.length ? want : readdirSync(path.join(here, 'routes')).map(f => f.replace('.js', '')); let bad = 0;
for (const id of ids) {
  const { page, errors, done } = await launch({ query: `&level=${id}` }); await page.addScriptTag({ path: path.join(here, 'bot.js') });
  const r = await page.evaluate(async id => { try { const route = (await import(`/tests/routes/${id}.js`)).default; await route(Bot); return { ok: true, secs: Math.round(Bot.stats.steps / 60), ...Bot.stats, ladles: Bot.G.save.levels[id] }; } catch (e) { return { ok: false, e: e.message, stack: e.message.includes('|') ? '' : e.stack }; } }, id);
  if (!r.ok || errors.length) bad++; console.log(r.ok ? 'PASS' : 'FAIL', id, JSON.stringify(r), errors.length ? errors : ''); await done();
}
process.exitCode = bad ? 1 : 0;
