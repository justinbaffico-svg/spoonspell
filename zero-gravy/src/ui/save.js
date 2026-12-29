// Three saves ("lunch trays") and one set of options, kept in the browser. Nothing read back is trusted: every field
// is checked on its own, so a damaged or hand-edited save loses only the damaged part.
import { LEVELS } from '../levels/index.js';
import { HEROES, HATS } from '../game/models.js';
import { KEYS, prefs } from '../engine/input.js';
export const KEY = 'spoonspell-zero-gravy.v1', TOOLS = ['spatula', 'fork', 'pin', 'whisk'];

export const OPTS = { // name: default, or [default, lowest, highest], or [default, [allowed values]]
  music: [.7, 0, 1], sfx: [.9, 0, 1], voice: [1, 0, 1], quality: ['auto', ['auto', 'low', 'medium', 'high']], fov: [55, 45, 75], follow: [1, 0, 2], mouse: [1, .2, 3], touch: [1, .3, 3], thumbs: ['medium', ['small', 'medium', 'large']], trackpad: [1, .2, 3], stick: [1, .2, 3], dead: [.14, .04, .4], rumble: [1, 0, 1], pointer: ['auto', ['auto', 'mouse', 'trackpad']], subs: ['medium', ['small', 'medium', 'large', 'huge']],
  invertX: false, invertY: false, trackFlip: false, lefty: false, calm: false, cozy: false, goose: false, targets: false, extras: false, hudFade: true,
};
const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), has = Object.hasOwn;
const count = (v, max = 1e7) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);

export function cleanOpts(raw) {
  const r = plain(raw), o = {}; for (const k in OPTS) { const d = OPTS[k], v = has(r, k) ? r[k] : undefined;
    if (typeof d === 'boolean') o[k] = typeof v === 'boolean' ? v : d; else if (Array.isArray(d[1])) o[k] = d[1].includes(v) ? v : d[0]; else o[k] = typeof v === 'number' && Number.isFinite(v) ? Math.max(d[1], Math.min(d[2], v)) : d[0]; }
  if (!has(r, 'calm')) o.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; return o;
}
// Changed keys: only real actions, only sensible key codes, and never the same key twice.
export function cleanKeys(raw) {
  const r = plain(raw), out = {}, used = new Set(); for (const a in KEYS) { const v = has(r, a) && Array.isArray(r[a]) ? [...new Set(r[a])].filter(k => typeof k === 'string' && /^[A-Z][A-Za-z0-9]{1,20}$/.test(k) && k !== 'Escape' && !used.has(k)).slice(0, 3) : []; if (v.length) { out[a] = v; v.forEach(k => used.add(k)); } }
  for (const a in KEYS) { if (out[a] || !KEYS[a].some(k => used.has(k))) continue; const left = KEYS[a].filter(k => !used.has(k)); if (!left.length) return {}; out[a] = left; } // an action must never be left without a key
  return out;
}
export function cleanSlot(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null; const r = plain(raw), s = fresh();
  for (const l of LEVELS) { const v = plain(r.levels)[l.id]; if (Array.isArray(v)) s.levels[l.id] = [0, 1, 2].map(i => v[i] === true); const b = plain(plain(r.best)[l.id]); if (count(b.time, 1e6) || count(b.buttons)) s.best[l.id] = { time: count(b.time, 1e6), buttons: count(b.buttons) }; }
  s.seen = LEVELS.map(l => l.id).filter(id => (Array.isArray(r.seen) && r.seen.includes(id)) || s.levels[id]?.some(Boolean));
  s.buttons = count(r.buttons); s.time = count(r.time, 1e8); s.tools = TOOLS.filter(t => Array.isArray(r.tools) && r.tools.includes(t)); s.hats = Object.keys(HATS).filter(h => !HATS[h].cost || (Array.isArray(r.hats) && r.hats.includes(h)));
  if (typeof r.hero === 'string' && has(HEROES, r.hero)) s.hero = r.hero; if (typeof r.hat === 'string' && s.hats.includes(r.hat)) s.hat = r.hat; if (LEVELS.some(l => l.id === r.last)) s.last = r.last; if (TOOLS.includes(r.tool)) s.tool = r.tool; s.check = count(r.check, 31); // which flag of that level they had reached, counting from 1
  for (const [k, v] of Object.entries(plain(r.flags)).slice(0, 2000)) if (/^[a-z]\w*\.[\w.-]{1,60}$/i.test(k) && (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length < 200))) s.flags[k] = v;
  s.when = count(r.when, 1e14); return s;
}
export const fresh = () => ({ hero: 'wren', hat: 'nightcap', hats: Object.keys(HATS).filter(h => !HATS[h].cost), buttons: 0, levels: {}, best: {}, seen: [], tools: [], flags: {}, time: 0, last: 'hub', check: 0, when: 0 });

export class Save {
  constructor() {
    let raw = {}; this.memory = false; this.repaired = false; try { const t = localStorage.getItem(KEY); if (t) raw = JSON.parse(t); if (t && (!raw || typeof raw !== 'object')) throw 0; } catch { this.repaired = true; raw = {}; this.rescue(); }
    raw = plain(raw); const slots = Array.isArray(raw.slots) ? raw.slots : []; this.slots = [0, 1, 2].map(i => cleanSlot(slots[i])); this.slot = [0, 1, 2].includes(raw.slot) && this.slots[raw.slot] ? raw.slot : -1; prefs.keys = cleanKeys(raw.keys); this.seenControls = raw.seenControls === true;
    // The object the whole game holds on to. Changing slot refills it; it is never replaced.
    this.live = { ...fresh(), opts: cleanOpts(raw.opts) }; if (this.slot >= 0) this.fill(this.slots[this.slot]);
  }
  // Keeps an unreadable save under another name, in case somebody can mend it by hand.
  rescue() { try { localStorage.setItem(KEY + '.damaged', localStorage.getItem(KEY).slice(0, 2e5)); } catch {} }
  fill(s) { const o = this.live.opts, copy = structuredClone(s || fresh()); for (const k of Object.keys(this.live)) if (k !== 'opts') delete this.live[k]; Object.assign(this.live, copy); this.live.opts = o; }
  use(i) { if (!this.slots[i]) this.slots[i] = fresh(); this.slot = i; this.fill(this.slots[i]); this.store(); }
  erase(i) { this.slots[i] = null; if (this.slot === i) { this.slot = -1; this.fill(null); } this.store(); }
  // Writes everything down. Returns false when the browser will not keep it (private window, full disk).
  store() {
    if (this.slot >= 0) { const { opts, ...s } = this.live; s.when = Date.now(); this.slots[this.slot] = cleanSlot(s); } if (this.memory) return true;
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, slot: this.slot, slots: this.slots, opts: this.live.opts, keys: prefs.keys, seenControls: this.seenControls })); this.failed = false; return true; } catch { const first = !this.failed; this.failed = true; if (first) this.onFail?.(); return false; }
  }
  // Puts a checked save on tray i.
  place(i, s) { this.slots[i] = s; if (this.slot === i) this.fill(s); this.store(); }
  exportText(i) { return JSON.stringify({ game: 'spoonspell-zero-gravy', v: 1, save: this.slots[i] }, null, 1); }
  // Returns true if the text held a save and it was put on tray i.
  importText(i, text) { let d; try { d = JSON.parse(text); } catch { return false; } if (plain(d).game !== 'spoonspell-zero-gravy') return false; const s = cleanSlot(d.save); if (!s) return false; this.place(i, s); return true; }
}
export const ladles = s => Object.entries(s.levels).reduce((n, [, l]) => n + l.filter(Boolean).length, 0);
export const ALL_LADLES = LEVELS.filter(l => !l.hidden).reduce((n, l) => n + l.ladles.length, 0);
export const clock = t => { const h = t / 3600 | 0, m = (t / 60 | 0) % 60, s = String(Math.floor(t % 60)).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
