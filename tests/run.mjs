import { launch } from './lib.mjs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), only = process.argv[2]; let bad = 0; const ok = (n, c, x = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${x}`); if (!c) bad++; };
const { page, errors, done } = await launch(); await page.addScriptTag({ path: path.join(here, 'bot.js') });
for (const id of ['yard', 'green', 'attic', 'rush']) { if (only && only !== id) continue; for (let i = 0; i < (only ? 5 : 2); i++) { const r = await page.evaluate(id => { try { return { ok: true, ...Bot(id) }; } catch (e) { return { ok: false, e: e.message }; } }, id); ok(`play ${id} start to finish #${i + 1}`, r.ok, JSON.stringify(r)); } }
ok('no page errors', !errors.length, errors.join('\n')); await done(); process.exitCode = bad ? 1 : 0;
