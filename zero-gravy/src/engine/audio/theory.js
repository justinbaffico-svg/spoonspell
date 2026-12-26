// Turns written music (text) into a flat, time-sorted list of notes that the player can schedule.
// Melodies:  'f#4:2 d5 | -:1.5 a4:.5 d5'   note:beats, one beat if left out, '-' is a rest, '|' is a bar line (checked).
// Chords:    'D G,A7 Bb%2'                 one word per bar, a comma splits the bar, %2 makes a two-beat bar.
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 7, 10, 14], sus4: [0, 5, 7] };
const FIGHT = 2.4; // fight layers must be heard over a full band
export const hz = m => 440 * 2 ** ((m - 69) / 12);
export function seeded(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function pitch(s) { const m = /^([a-g])([#b]?)(\d)$/.exec(s); if (!m) throw new Error('bad note ' + s); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
// A melody is an array of { m: midi or null for a rest, d: beats, bar: true on the first note of a bar }.
export function tune(text) {
  const out = []; let bar = true;
  for (const w of text.trim().split(/\s+/)) { if (w === '|') { bar = true; continue; } const [n, d] = w.split(':'); out.push({ m: n === '-' ? null : pitch(n), d: d ? +d : 1, bar }); bar = false; }
  return out;
}
const asTune = x => typeof x === 'string' ? tune(x) : x, bare = n => ({ m: n.m, d: n.d });
// Ways to bend a melody. These are what make a tune fold, flip and sink with its level.
export const up = (x, k) => asTune(x).map(n => ({ ...n, m: n.m === null ? null : n.m + k }));
export const mirror = x => asTune(x).map(bare).reverse();                                     // backwards in time
export const invert = (x, axis) => asTune(x).map(n => ({ ...n, m: n.m === null ? null : 2 * axis - n.m })); // upside down
export const stretch = (x, k) => asTune(x).map(n => ({ ...n, d: n.d * k }));
export const join = (...xs) => xs.flatMap(asTune);

export function chord(s) {
  const [name, bass] = s.split('/'), m = /^([A-G])([#b]?)(.*)$/.exec(name), q = m && QUALITY[m[3]]; if (!q) throw new Error('bad chord ' + s);
  const pc = (l, a) => (STEP[l.toLowerCase()] + (a === '#' ? 1 : a === 'b' ? 11 : 0)) % 12, root = pc(m[1], m[2]);
  return { root, pcs: q.map(i => (root + i) % 12), bass: bass ? pc(bass[0], bass[1]) : root };
}
const shift = (c, k) => ({ root: (c.root + k + 120) % 12, bass: (c.bass + k + 120) % 12, pcs: c.pcs.map(p => (p + k + 120) % 12) });
// Lowest note of a pitch class at or above a floor.
export const above = (pc, floor) => floor + ((pc - floor) % 12 + 12) % 12;
// Close voicing of n chord notes around a centre. Because the window never moves, neighbouring chords join smoothly.
export function voicing(c, centre, n = 3) {
  const all = []; for (let m = centre - 11; m <= centre + 12; m++) if (c.pcs.includes(m % 12)) all.push(m);
  all.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre)); return all.slice(0, n).sort((a, b) => a - b);
}

// ---- accompaniment patterns: each returns (bar) -> [[beat, midi, beats, velocity, free?], ...]
const spanAt = (bar, b) => { let s = bar.spans[0]; for (const x of bar.spans) if (x.at <= b + 1e-6) s = x; return s; };
export const P = {
  // Root on the first beat, fifth on alternate bars of the same chord.
  bass: (floor = 36, d = 1.2, v = .9) => bar => bar.spans.map(s => [s.at, above(bar.again && !s.at && s.ch.bass === s.ch.root ? s.ch.pcs[2] : s.ch.bass, floor), Math.min(d, s.d), v]),
  two: (floor = 36, d = .8, v = .9) => bar => [0, bar.beats / 2].map((b, i) => { const s = spanAt(bar, b); return [b, above(i && s.at < b ? s.ch.pcs[2] : s.ch.bass, floor), d, v]; }),
  on: (beats, centre = 62, d = .4, v = .6, n = 3) => bar => beats.filter(b => b < bar.beats).flatMap(b => voicing(spanAt(bar, b).ch, centre, n).map(m => [b, m, d, v])),
  pad: (centre = 62, n = 3, v = .6) => bar => bar.spans.flatMap(s => voicing(s.ch, centre, n).map(m => [s.at, m, s.d * .97, v])),
  arp: (centre, step, order, v = .6, d = step * 1.6) => bar => { const out = [], n = Math.max(...order.filter(i => i !== null)) + 1; for (let i = 0, b = 0; b < bar.beats - 1e-6; i++, b += step) { const k = order[i % order.length]; if (k !== null) out.push([b, voicing(spanAt(bar, b).ch, centre, n)[k] ?? centre, d, v * (i ? .85 : 1)]); } return out; },
  // Walking bass: root, third, fifth, then a step into the next chord.
  walk: (floor = 36, v = .85) => bar => { const c = bar.spans[0].ch, r = above(c.bass, floor), near = pc => { const m = above(pc, r - 5); return m; }, to = above(bar.next.bass, floor), last = near(c.pcs[2]); return [[0, r, .9, v], [1, near(c.pcs[1]), .9, v * .8], [2, last, .9, v * .9], [3, to > last ? to - 1 : to + 1, .9, v * .8, true]]; },
  // A stubborn figure in semitones from the root; its neighbours are meant to grate.
  riff: (offsets, step, floor = 36, v = .8) => bar => { const out = []; for (let i = 0; i * step < bar.beats - 1e-6; i++) { const o = offsets[i % offsets.length], b = i * step; if (o !== null) out.push([b, above(spanAt(bar, b).ch.root, floor) + o, step * .9, v * (i % 4 ? .8 : 1), true]); } return out; },
  // Drum steps across the bar: x loud, o medium, - ghost, . nothing. Several bars may be given; they rotate.
  hits: (...bars) => bar => { const s = bars[bar.i % bars.length], out = []; for (let i = 0; i < s.length; i++) { const v = { x: 1, o: .62, '-': .32 }[s[i]], b = i * bar.beats / s.length; if (v) out.push([b, 60, .2, v]); } return out; },
  // The same steps on a tuned drum: each stroke takes the root of its chord.
  beat: (floor, ...bars) => { const h = P.hits(...bars); return bar => h(bar).map(([b, , d, v]) => [b, above(spanAt(bar, b).ch.bass, floor), d, v]); },
  // Only on some bars of the section: P.at([0, 4], pattern)
  at: (bars, pat) => bar => bars.includes(bar.i) ? pat(bar) : [],
};

// Compiles { bpm, meter, up, swing, parts, form: [section...] } into { len, events, chords, parts }.
export function compile(name, src) {
  const names = Object.keys(src.parts), parts = names.map(k => { const q = { name: k, g: .3, pan: 0, rev: .2, ...src.parts[k] }; if (q.heat) q.g *= FIGHT; return q; }), events = [], chords = [], bars = []; let time = 0, seed = 7; for (const c of name) seed = seed * 31 + c.charCodeAt(0) | 0; const rnd = seeded(seed);
  for (const sec of src.form) {
    const meter = sec.meter ?? src.meter ?? 4, beat = 60 / (sec.bpm ?? src.bpm), key = (src.up || 0) + (sec.up || 0), swing = sec.swing ?? src.swing ?? .5;
    const list = []; let at = 0;
    for (const w of sec.chords.trim().split(/\s+/)) { const [cs, own] = w.split('%'), beats = own ? +own : meter, halves = cs.split(','); list.push({ i: list.length, at, beats, spans: halves.map((c, i) => ({ at: i * beats / halves.length, d: beats / halves.length, ch: shift(chord(c), key) })) }); at += beats; }
    list.forEach((b, i) => { b.next = (list[i + 1] || list[0]).spans[0].ch; b.again = i > 0 && list[i - 1].spans.at(-1).ch.root === b.spans[0].ch.root && !list[i - 1].again; });
    const total = at, secs = b => { const w = Math.floor(b + 1e-6), f = b - w; return time + (w + (swing === .5 ? f : f < .5 ? f * 2 * swing : swing + (f - .5) * 2 * (1 - swing))) * beat; };
    for (const b of list) { bars.push(time + b.at * beat); for (const s of b.spans) chords.push({ t: time + (b.at + s.at) * beat, d: s.d * beat, ...s.ch }); }
    for (const [part, content] of Object.entries(sec.play)) {
      const p = names.indexOf(part); if (p < 0) throw new Error(`${name}: no part ${part}`); const P_ = parts[p];
      const put = (b, m, d, v, free) => { const n = P_.oct ? m + 12 * P_.oct : m, t = secs(b) + (rnd() - .5) * .012 - (P_.pre || 0), e = { t: Math.max(0, t), d: secs(b + d) - secs(b), m: n, v: v * (.92 + rnd() * .16), p, free: !!free }; if (P_.shepard) spread(e, events); else events.push(e); };
      const layers = Array.isArray(content) && !(content[0]?.d) ? content : [content]; // one line, or several at once
      for (const c of layers) {
        if (typeof c === 'function') for (const bar of list) for (const [b, m, d, v, free] of c(bar)) put(bar.at + b, m, d, v, free);
        else { let b = 0; const starts = new Set(list.map(x => x.at.toFixed(3))); for (const n of asTune(c)) { if (n.bar && !starts.has(b.toFixed(3))) throw new Error(`${name}/${part}: bar line off at beat ${b}`); if (n.m !== null) put(b, n.m + key, n.d, b % 1 ? .8 : .95, false); b += n.d; } if (Math.abs(b - total) > .01) throw new Error(`${name}/${part}: ${b} beats, section has ${total}`); }
      }
    }
    time += total * beat;
  }
  // A bright start: notes before a pre-roll are simply clamped, so sort after everything is placed.
  events.sort((a, b) => a.t - b.t); return { name, len: time, events, chords, bars, parts, gain: src.gain ?? 1 };
}
// Endless stairs: a note sounds in several octaves whose loudness depends only on height, so after
// climbing twelve steps the music is exactly where it began.
function spread(e, out) { const pc = e.m % 12; for (let m = 36 + pc; m < 104; m += 12) { const w = Math.exp(-(((m - 70) / 11) ** 2)); if (w > .12) out.push({ ...e, m, v: e.v * w }); } }
