// Records the goose. Only lines that are new or changed are recorded, so it is cheap to run again.
//   GEMINI_KEY_FILE=/path/to/key node tools/voice.mjs [--voice en-gb-storyteller-2] [--fresh] [--skip stairs,spin] [--batch] [--dry]
// Needs ffmpeg. Writes assets/voice/<id>.mp3 and lines.json. tools/voice-spoken.json holds what to say for lines
// that show a button symbol, and null for signs that are not speech.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync, mkdirSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { gather } from './voice-lines.mjs'; import { speak, speakMany, loadKey } from './tts.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'assets/voice'), arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] ?? ''; }, has = k => process.argv.includes('--' + k);
const STYLE = 'dry, deadpan and precise, slightly put upon but fond, unhurried comic timing, like a weary headmaster who is secretly enjoying himself', EXCITED = 'dry and precise but urgent, a headmaster raising his voice above a kitchen disaster';
// The same fingerprint as src/engine/voice.js (that file needs a browser, so it is read rather than imported).
const voiceId = new Function(readFileSync(path.join(root, 'src/engine/voice.js'), 'utf8').match(/export function voiceId[\s\S]*?\n/)[0].replace('export ', '') + 'return voiceId;')();
mkdirSync(dir, { recursive: true }); const castFile = path.join(dir, 'cast.json'), was = existsSync(castFile) ? JSON.parse(readFileSync(castFile)) : {}, voice = arg('voice') || was.voice || 'en-gb-storyteller-2'; if (has('fresh') || (was.voice && was.voice !== voice)) for (const f of readdirSync(dir)) if (f.endsWith('.mp3')) rmSync(path.join(dir, f));
const spoken = JSON.parse(readFileSync(path.join(root, 'tools/voice-spoken.json'))), skip = (arg('skip') || '').split(',').filter(Boolean), old = existsSync(path.join(dir, 'lines.json')) ? JSON.parse(readFileSync(path.join(dir, 'lines.json'))) : {}, lines = {}, todo = [], warn = [];
for (const l of gather()) { if (spoken[l.text] === null) continue; const id = voiceId(l.text), say = spoken[l.text] || l.text; if (/\{/.test(say)) { warn.push(l.text); continue; } const have = path.join(dir, id + '.mp3'); if (existsSync(have)) { lines[id] = old[id] || +(+spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', have]).stdout.toString()).toFixed(2); continue; } if (skip.some(s => l.file.includes(s))) continue; todo.push({ id, say }); }
if (warn.length) console.log('These show a button and need a spoken version in tools/voice-spoken.json:\n  ' + warn.join('\n  '));
console.log(`${Object.keys(lines).length} already recorded, ${todo.length} to record with ${voice}`); if (has('dry')) process.exit();
const save = () => { writeFileSync(path.join(dir, 'lines.json'), JSON.stringify(lines)); writeFileSync(castFile, JSON.stringify({ voice })); }, key = todo.length ? loadKey() : null; let done = 0, bad = 0;
// Trims silence at both ends, evens out loudness and writes a small mono file.
function keep(t, wav) {
  const out = path.join(dir, t.id + '.mp3'), tmp = path.join(tmpdir(), `goose-${process.pid}-${t.id}.wav`); writeFileSync(tmp, wav);
  const r = spawnSync('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-i', tmp, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-18:TP=-2:LRA=9', '-ar', '24000', '-ac', '1', '-b:a', '56k', out], { timeout: 20000 }); rmSync(tmp, { force: true }); if (r.status !== 0) throw new Error(String(r.stderr).slice(0, 200));
  const secs = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).stdout.toString(), pace = t.say.length / secs; if (!(secs > .3) || pace < 5 || pace > 24) { rmSync(out, { force: true }); throw new Error(`odd length ${secs} s for "${t.say}"`); } lines[t.id] = +secs.toFixed(2); if (++done % 10 === 0) save();
}
const how = t => (/!/.test(t.say) ? EXCITED : STYLE);
// --batch sends everything to Google's batch service: use it for more than a few lines (the direct way allows about 100 a day).
if (has('batch') && todo.length) { for (let go = 0; go < 3 && todo.length; go++) { const all = todo.splice(0), odd = new Set(), failed = await speakMany(key, all.map(t => ({ id: t.id, text: t.say, style: how(t) })), voice, (id, wav) => { const t = all.find(x => x.id === id); try { keep(t, wav); } catch (e) { odd.add(id); console.log(e.message); } }); save(); todo.push(...all.filter(t => odd.has(t.id) || failed.includes(t.id))); if (todo.length) console.log('trying again:', todo.length); } bad = todo.splice(0).length; }
async function worker() { for (let t; (t = todo.shift());) { try { keep(t, await speak(key, t.say, voice, how(t))); } catch (e) { if ((t.tries = (t.tries || 0) + 1) < 3) todo.push(t); else { bad++; console.log('FAILED', e.message); } } } }
await Promise.all(Array.from({ length: +(arg('jobs') || 4) }, worker)); save();
// recordings nobody uses any more
for (const f of readdirSync(dir)) if (f.endsWith('.mp3') && !lines[f.slice(0, -4)]) rmSync(path.join(dir, f)); console.log(`recorded ${done}, failed ${bad}, ${Object.keys(lines).length} lines, ${(Object.values(lines).reduce((a, b) => a + b, 0) / 60).toFixed(1)} minutes`);
