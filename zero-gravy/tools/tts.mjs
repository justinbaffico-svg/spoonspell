// One call to Gemini text-to-speech. The key is read from a file and never written anywhere.
// Used only to record lines while building the game; the game itself never contacts Google.
import { readFileSync } from 'node:fs';
export function loadKey() { const f = process.env.GEMINI_KEY_FILE, k = f ? readFileSync(f, 'utf8').trim() : process.env.GEMINI_API_KEY; if (!k) throw new Error('Set GEMINI_KEY_FILE (path to a file holding the key) or GEMINI_API_KEY.'); return k; }
export const MODEL = 'gemini-3.8-flash-tts';
// Requests are spaced out to stay under the limit of about ten a minute (TTS_GAP is the gap in milliseconds).
let next = 0; const GAP = +(process.env.TTS_GAP || 6300); async function turn() { const at = Math.max(Date.now(), next); next = at + GAP; await new Promise(f => setTimeout(f, at - Date.now())); }
// Returns a WAV file as a Buffer. style is a separate field so that it is acted on, not read aloud.
export async function speak(key, text, voice, style, model = MODEL) {
  for (let go = 0; ; go++) { await turn();
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', { method: 'POST', signal: AbortSignal.timeout(40000), headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ model, input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice }] } }) }).catch(e => ({ ok: false, status: 0, json: async () => ({ error: { message: e.message } }) }));
    const j = await r.json().catch(() => ({})); if (!r.ok && process.env.TTS_LOG) console.error(new Date().toISOString().slice(11, 19), r.status, (j.error?.message || '').slice(0, 260)); if (r.ok) { const a = (j.steps || []).filter(s => s.type === 'model_output').flatMap(s => s.content || []).filter(c => c.type === 'audio').at(-1); if (a?.data) return Buffer.from(a.data, 'base64'); if (go > 3) throw new Error('no audio: ' + JSON.stringify(j).slice(0, 300)); }
    else if (go > 9 || (r.status >= 400 && r.status < 500 && r.status !== 429)) throw new Error(r.status + ' ' + (j.error?.message || '').slice(0, 300)); await new Promise(f => setTimeout(f, (r.status === 429 ? 15000 : 1500) * (go + 1)));
  }
}
// Many lines through Google's batch service: slower to start, half the price, and not counted in the daily limit.
// items: [{ id, text, style }]. Calls got(id, wavBuffer) for each finished line. Returns the ids that failed.
const API = 'https://generativelanguage.googleapis.com/v1beta/';
export async function speakMany(key, items, voice, got, { size = 40, model = MODEL } = {}) {
  const H = { 'x-goog-api-key': key, 'content-type': 'application/json' }, jobs = [], failed = [], call = async (url, o = {}) => { const r = await fetch(url, { headers: H, signal: AbortSignal.timeout(120000), ...o }), j = await r.json(); if (!r.ok) throw new Error(r.status + ' ' + (j.error?.message || '').slice(0, 300)); return j; };
  for (let i = 0; i < items.length; i += size) { const part = items.slice(i, i + size), body = { batch: { displayName: `lines-${i}`, inputConfig: { requests: { requests: part.map(t => ({ metadata: { key: t.id }, request: { contents: [{ role: 'user', parts: [{ text: t.text, speechMetadata: { style: t.style } }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } } })) } } } }; const j = await call(`${API}models/${model}:batchGenerateContent`, { method: 'POST', body: JSON.stringify(body) }); jobs.push({ name: j.name, part }); console.log('sent', part.length, 'lines as', j.name); }
  while (jobs.length) {
    await new Promise(f => setTimeout(f, 12000)); for (const job of [...jobs]) {
      let j; try { j = await call(API + job.name); } catch (e) { console.log('waiting:', e.message); continue; } const state = j.metadata?.state || ''; if (!j.done && !/SUCCEEDED|FAILED|CANCELLED|EXPIRED/.test(state)) continue; jobs.splice(jobs.indexOf(job), 1);
      const list = (j.response || j.metadata?.output)?.inlinedResponses?.inlinedResponses || [], seen = new Set(); for (const r of list) { const a = r.response?.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data; if (a && r.metadata?.key) { seen.add(r.metadata.key); await got(r.metadata.key, Buffer.from(a, 'base64')); } else if (r.error) console.log(r.metadata?.key, r.error.message?.slice(0, 160)); }
      const miss = job.part.filter(t => !seen.has(t.id)); failed.push(...miss.map(t => t.id)); console.log(job.name, state, seen.size, 'of', job.part.length);
    }
  } return failed;
}
