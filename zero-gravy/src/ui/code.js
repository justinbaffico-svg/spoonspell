// A whole saved game as something short enough to write on your hand: 24 letters and numbers, in six groups of four.
// Links and QR codes carry a longer version of the same thing, with best times as well. No server is involved: the code IS the save.
// The lists below fix what each number means. Only ever add to the end of them, or old codes will bring back the wrong hat.
import { cleanSlot, ladles } from './save.js';
export const HOME = 'https://zerogravy.baffico.me/';
export const PLACES = ['hub', 'breakfast', 'quad', 'stairs', 'spin', 'soup', 'pantry', 'drawer', 'gravy'], PEOPLE = ['wren', 'moss', 'clank'], KIT = ['spatula', 'fork', 'pin', 'whisk'];
export const RACK = ['nightcap', 'teacup', 'mushroom', 'cone', 'friedegg', 'saucepan', 'mortarboard', 'colander', 'teacosy', 'cake', 'toast', 'lampshade', 'jelly', 'cutlery', 'school', 'goose'];
const LEARNT = ['move', 'look', 'jump', 'hop', 'glide', 'zap', 'dash'], VERSION = 1, SHORT = 24, LONG = 63;
export const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O or U, which are too easy to misread

const hash = (bits, seed) => { let h = seed; for (const b of bits) h = Math.imul(h ^ (b + 1), 16777619) >>> 0; return (h ^ h >>> 15) >>> 0; };
// Without this, a new game would be a long row of noughts, and nobody can copy those down.
const stir = (bits, seed) => { let s = seed + 1; return bits.map(b => { s = Math.imul(s, 1103515245) + 12345 >>> 0; return b ^ (s >>> 17 & 1); }); };
const packer = () => { const bits = []; return { bits, put(n, w) { n = Math.max(0, Math.min(2 ** w - 1, Math.floor(n) || 0)); for (let i = w - 1; i >= 0; i--) bits.push(Math.floor(n / 2 ** i) % 2); } }; };
const reader = bits => { let i = 0; return w => { let n = 0; while (w--) n = n * 2 + (bits[i++] || 0); return n; }; };
const letters = bits => { let t = ''; for (let i = 0; i < bits.length; i += 5) t += ABC[parseInt(bits.slice(i, i + 5).join(''), 2)]; return t; };
const seal = (bits, w, seed) => { const sum = hash(bits, seed) % 2 ** w, p = packer(); p.put(sum, w); return letters([...p.bits, ...stir(bits, sum)]); };
const unseal = (text, w, seed) => { const all = [...text].flatMap(c => ABC.indexOf(c).toString(2).padStart(5, '0').split('').map(Number)), sum = reader(all)(w), bits = stir(all.slice(w), sum); return hash(bits, seed) % 2 ** w === sum ? bits : null; };

export function toCode(s, long = false) {
  const p = packer(); p.put(VERSION, 3); p.put(PEOPLE.indexOf(s.hero), 3); p.put(RACK.indexOf(s.hat), 5); for (const h of RACK.slice(1)) p.put(s.hats.includes(h), 1); for (const l of PLACES.slice(1)) for (let i = 0; i < 3; i++) p.put(!!s.levels[l]?.[i], 1); for (const l of PLACES) p.put(s.seen.includes(l), 1);
  for (const t of KIT) p.put(s.tools.includes(t), 1); p.put(KIT.indexOf(s.tool) + 1, 3); p.put(PLACES.indexOf(s.last), 4); p.put(s.check, 5); p.put(s.buttons, 17); p.put(s.time / 60, 13); const head = seal(p.bits, 15, 2166136261); if (!long) return head;
  const q = packer(); for (const l of PLACES.slice(1)) { q.put(s.best[l]?.time, 13); q.put(s.best[l]?.buttons, 10); } return head + seal(q.bits, 11, 40503);
}
// Takes a code or a whole link, typed or pasted, and forgives dashes, spaces, small letters and the usual mix-ups. Returns a checked save, or null.
export function fromCode(text) {
  let t = String(text ?? '').trim(); t = /tray=([\w-]+)/i.exec(t)?.[1] ?? t; t = t.toUpperCase().replace(/[\s\-_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if ((t.length !== SHORT && t.length !== LONG) || [...t].some(c => !ABC.includes(c))) return null;
  const bits = unseal(t.slice(0, SHORT), 15, 2166136261); if (!bits) return null; const r = reader(bits); if (r(3) !== VERSION) return null;
  const s = { hero: PEOPLE[r(3)], hat: RACK[r(5)], hats: RACK.slice(1).filter(() => r(1)), levels: {}, best: {}, flags: {} }; for (const l of PLACES.slice(1)) { const got = [!!r(1), !!r(1), !!r(1)]; if (got.some(Boolean)) s.levels[l] = got; } s.seen = PLACES.filter(() => r(1)); s.tools = KIT.filter(() => r(1)); s.tool = KIT[r(3) - 1]; s.last = PLACES[r(4)]; s.check = r(5); s.buttons = r(17); s.time = r(13) * 60; s.when = Date.now();
  if (t.length === LONG) { const more = unseal(t.slice(SHORT), 11, 40503); if (!more) return null; const m = reader(more); for (const l of PLACES.slice(1)) s.best[l] = { time: m(13), buttons: m(10) }; }
  // What the game would have written down along the way: lessons already learnt, doors already seen opening.
  if (s.time || Object.keys(s.levels).length) for (const k of LEARNT) s.flags['learnt.' + k] = true; if (s.seen.includes('hub')) { s.flags['hub.visits'] = 1; s.flags['hub.seen'] = ladles(s); } if (s.seen.includes('drawer')) s.flags['drawer.seen'] = true; if (s.levels.gravy?.[0]) s.flags['gravy.finished'] = true; return cleanSlot(s);
}
export const spaced = code => code.slice(0, SHORT).match(/.{4}/g).join('-');
export const toLink = s => `${HOME}#tray=${toCode(s, true)}`;
export const headOf = text => (/tray=([\w-]+)/i.exec(text)?.[1] ?? text).toUpperCase().slice(0, SHORT);
