// Recorded speech. assets/voice/lines.json maps each line's id to its length in seconds; the recording is <id>.mp3 beside it.
// A line without a recording simply falls back to the goose's babble, so text can change freely while the game is being made.
import { playSpeech, stopSpeech } from './audio.js';
const BASE = './assets/voice/', KEEP = 24; let lines = {}, current = 0; const ready = new Map();

// A short fingerprint of the exact text as written in the code, {placeholders} included.
export function voiceId(text) { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193) >>> 0; b = Math.imul(b ^ c, 0x5bd1e995) >>> 0; } return a.toString(36).padStart(7, '0') + b.toString(36).padStart(7, '0'); }
export async function loadVoices() { try { const r = await fetch(BASE + 'lines.json'); if (r.ok) lines = await r.json(); } catch {} }
// Seconds the recording lasts, or 0 if there is none.
export const voiced = text => lines[voiceId(text)] || 0;
function fetchLine(id) { if (!ready.has(id)) { ready.set(id, fetch(`${BASE}${id}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null)); if (ready.size > KEEP) ready.delete(ready.keys().next().value); } return ready.get(id); }
// Fetches a line ahead of time, so that it starts the moment its card appears.
export function readyVoice(text) { if (voiced(text)) fetchLine(voiceId(text)); }
// Says a line. Returns its length, or 0 if there is no recording. A newer line cuts an older one short.
export function sayVoice(text) { const secs = voiced(text); hushVoice(); if (!secs) return 0; const turn = ++current; fetchLine(voiceId(text)).then(data => { if (data && turn === current) playSpeech(data.slice(0), secs, () => turn === current); }); return secs; }
export function hushVoice() { current++; stopSpeech(); }
