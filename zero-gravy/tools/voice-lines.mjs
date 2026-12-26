// Gathers every spoken-looking sentence from the levels, bosses and creatures: node tools/voice-lines.mjs > lines.json
import { readFileSync, readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SKIP = /levels\/(playground|gallery|cast|zoo|arena|index)|kit\/labels|game\/cast\/|game\/models|game\/set\//;
export function strings(src) { // string literals only, with comments, regexes in plain places and templates with holes ignored
  const out = []; let i = 0; while (i < src.length) { const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; } else if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2 || src.length; }
    else if (c === "'" || c === '"' || c === '`') { let s = '', holes = false; const at = i++; while (i < src.length && src[i] !== c) { if (src[i] === '\\') { const e = src[i + 1]; s += e === 'n' ? '\n' : e === 'u' ? String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)) : e; i += e === 'u' ? 6 : 2; } else { if (c === '`' && src[i] === '$' && src[i + 1] === '{') holes = true; s += src[i++]; } } i++; if (!holes) out.push([s, src.slice(Math.max(0, at - 60), at)]); } else i++; } return out;
}
export function gather() {
  const files = readdirSync(path.join(root, 'src'), { recursive: true }).filter(f => /^(levels|game)\//.test(f) && f.endsWith('.js') && !SKIP.test('src/' + f)).sort(), seen = new Map();
  for (const f of files) for (const [s, before] of strings(readFileSync(path.join(root, 'src', f), 'utf8'))) if (/^[A-Z'"{0-9]/.test(s) && /\s/.test(s) && /[.?!'"]$/.test(s) && s.length > 8 && !/[<>=;]|uniform|function|varying/.test(s) && !seen.has(s)) seen.set(s, { text: s, file: f, near: before.replace(/\s+/g, ' ').slice(-34) });
  return [...seen.values()];
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const l = gather(); console.log(JSON.stringify(l, null, 1)); console.error(l.length + ' lines, ' + l.reduce((n, x) => n + x.text.length, 0) + ' characters'); }
