// Runs whichever test suites exist, one after another, and reports the failures.
import { spawnSync } from 'node:child_process'; import { readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), tests = path.join(root, 'tests');
// Order: quick checks first, then the bot that plays the levels, then interface and sound.
const all = readdirSync(tests).filter(f => f.endsWith('.mjs')), first = ['sdf.test.mjs', 'walk.test.mjs'], last = ['run.mjs', 'ui.mjs', 'ui.test.mjs', 'audio.mjs', 'audio.test.mjs'];
const suites = [...first, ...all.filter(f => f.endsWith('.test.mjs') && !first.includes(f) && !last.includes(f)).sort(), ...last].filter(f => all.includes(f)), failed = [];
for (const f of suites) { console.log(`\n== ${f}`); if (spawnSync(process.execPath, [path.join(tests, f)], { cwd: root, stdio: 'inherit' }).status !== 0) failed.push(f); }
console.log(failed.length ? `\nFAILED: ${failed.join(', ')}` : `\nAll ${suites.length} suites passed.`); process.exitCode = failed.length ? 1 : 0;
