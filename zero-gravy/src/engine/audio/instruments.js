// The band. Struck and plucked things are computed once into small buffers and then replayed at
// nearby pitches (very cheap); blown and bowed things are one or two oscillators per note.
import { hz, seeded } from './theory.js';

// ---- making buffers -----------------------------------------------------------------------------
// Sum of decaying sines. modes: [ratio, loudness, seconds to fall 60 dB]
function ring(sr, secs, f, modes, out = new Float32Array(Math.ceil(sr * secs))) {
  for (const [ratio, amp, fall] of modes) {
    const w = 2 * Math.PI * f * ratio / sr; if (w > 2.8) continue;
    const k = Math.exp(-6.91 / (fall * sr)), c = 2 * k * Math.cos(w), kk = k * k, n = Math.min(out.length, Math.ceil(fall * sr * 1.3)); let y1 = -amp * Math.sin(w) / k, y2 = -amp * Math.sin(2 * w) / kk;
    for (let i = 0; i < n; i++) { const y = c * y1 - kk * y2; out[i] += y; y2 = y1; y1 = y; }
  }
  return out;
}
// Filtered noise that fades. lo and hi are rough band edges in Hz.
function hiss(sr, secs, lo, hi, fall, amp, out = new Float32Array(Math.ceil(sr * secs)), from = 0, seed = 5) {
  const rnd = seeded(seed), a = 1 - Math.exp(-2 * Math.PI * hi / sr), b = 1 - Math.exp(-2 * Math.PI * lo / sr), k = Math.exp(-6.91 / (fall * sr)); let l = 0, h = 0, g = amp;
  for (let i = Math.floor(from * sr); i < out.length; i++) { l += a * (rnd() * 2 - 1 - l); h += b * (l - h); out[i] += (l - h) * g; g *= k; } return out;
}
// A sine whose pitch slides from f0 to f1.
function slide(sr, secs, f0, f1, fall, amp, bend = 30, out = new Float32Array(Math.ceil(sr * secs)), from = 0) {
  let ph = 0; const s0 = Math.floor(from * sr); for (let i = s0; i < out.length; i++) { const t = (i - s0) / sr; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-bend * t)) / sr; out[i] += Math.sin(ph) * amp * Math.exp(-6.91 * t / fall); } return out;
}
// Harmonics of a string plucked at a point along its length.
const string = (n, at, fall, dull) => Array.from({ length: n }, (_, i) => [(i + 1) * (1 + .00025 * i * i), Math.abs(Math.sin(Math.PI * (i + 1) * at)) / (i + 1) ** 1.15, fall / (1 + dull * i)]);
function finish(b, sr, peak = .9) { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); const k = peak / (m || 1), a = Math.min(b.length, Math.floor(sr * .0012)), z = Math.floor(sr * .02); for (let i = 0; i < b.length; i++) b[i] *= k * Math.min(1, i / a, (b.length - 1 - i) / z); return b; }

// name: { secs, make(sr, hz), damp: stop when the note ends, fixed: percussion with one pitch }
const STRUCK = {
  pluck: { secs: 1.9, make: (sr, f) => hiss(sr, 1.9, 900, 4000, .02, .25, ring(sr, 1.9, f, string(13, .21, 2.1 * (220 / f) ** .35, .3))) },
  pizz: { secs: .6, make: (sr, f) => hiss(sr, .6, 200, 1500, .025, .5, ring(sr, .6, f, string(9, .3, .5 * (260 / f) ** .3, .35))) },
  bass: { secs: 1.5, damp: true, make: (sr, f) => hiss(sr, 1.5, 150, 1200, .03, .35, ring(sr, 1.5, f, [[1, 1, 1.3], [2, .7, .9], [3, .42, .6], [4, .2, .4], [5, .12, .3], [6, .06, .2]])) },
  celesta: { secs: 1.8, make: (sr, f) => ring(sr, 1.8, f, [[1, 1, 1.7], [2, .1, 1], [4, .2, .5], [9.8, .04, .08]]) },
  box: { secs: 1.8, make: (sr, f) => hiss(sr, 1.8, 3000, 9000, .008, .2, ring(sr, 1.8, f, [[1, 1, 1.6], [2.002, .3, 1.1], [5.41, .13, .3], [8.9, .05, .1]])) },
  glass: { secs: 1.6, make: (sr, f) => ring(sr, 1.6, f, [[1, 1, 1.5], [1.004, .5, 1.4], [2.32, .16, .7], [4.25, .1, .35], [6.63, .05, .2]]) },
  marimba: { secs: .8, make: (sr, f) => hiss(sr, .8, 400, 2000, .012, .3, ring(sr, .8, f, [[1, 1, .7 * (300 / f) ** .3], [3.93, .22, .16], [9.3, .07, .06]])) },
  tin: { secs: .5, make: (sr, f) => hiss(sr, .5, 3000, 9000, .006, .4, ring(sr, .5, f, [[1, 1, .4], [2.71, .4, .25], [5.15, .25, .14], [8.3, .12, .07]])) },
  timpani: { secs: 1.5, make: (sr, f) => hiss(sr, 1.5, 60, 700, .05, .8, ring(sr, 1.5, f, [[1, 1, 1.3], [1.5, .5, 1], [1.99, .38, .8], [2.44, .2, .5]])) },
  // the kitchen
  kick: { fixed: 1, make: sr => hiss(sr, .3, 100, 1500, .015, .4, slide(sr, .3, 150, 52, .24, 1)) },
  brush: { fixed: 1, make: sr => hiss(sr, .16, 1800, 8000, .13, 1) },
  sweep: { fixed: 1, make: sr => { const b = hiss(sr, .34, 1500, 6000, 1.2, 1); for (let i = 0; i < b.length; i++) b[i] *= Math.sin(Math.PI * i / b.length) ** 2; return b; } },
  salt: { fixed: 1, make: sr => hiss(sr, .09, 5000, 12000, .06, 1) },
  snare: { fixed: 1, make: sr => hiss(sr, .24, 1200, 7000, .18, 1, ring(sr, .24, 196, [[1, .5, .12], [1.7, .3, .08]])) },
  spoons: { fixed: 1, make: sr => { const b = ring(sr, .2, 1850, [[1, 1, .05], [1.62, .8, .04], [2.9, .4, .025]]), c = new Float32Array(b.length), d = Math.floor(sr * .031); for (let i = 0; i < b.length; i++) c[i] = b[i] * .7 + (i >= d ? b[i - d] : 0); return c; } },
  clink: { fixed: 1, make: sr => ring(sr, .8, 2350, [[1, 1, .6], [2.32, .5, .3], [4.1, .2, .15]]) },
  lid: { fixed: 1, make: sr => hiss(sr, 1.6, 3000, 9000, .5, .5, ring(sr, 1.6, 410, [[1, .5, 1.2], [1.51, .6, 1.4], [2.13, .7, 1.3], [2.87, .6, 1.1], [3.71, .6, 1], [4.93, .5, .8], [6.4, .4, .7], [8.1, .3, .5], [10.7, .25, .4]])) },
  board: { fixed: 1, make: sr => hiss(sr, .14, 300, 2500, .01, .5, ring(sr, .14, 520, [[1, 1, .09], [2.57, .5, .05], [4.6, .2, .03]])) },
  cork: { fixed: 1, make: sr => hiss(sr, .1, 1000, 4000, .012, .3, slide(sr, .1, 260, 780, .08, 1, 40)) },
  drip: { fixed: 1, make: sr => slide(sr, .16, 520, 1500, .12, 1, 16) },
  blub: { fixed: 1, make: sr => slide(sr, .22, 150, 420, .2, 1, 11) },
};
export const isStruck = i => i in STRUCK;
const cache = new Map(), zoneOf = (i, m) => STRUCK[i].fixed ? 60 : Math.round(m / 4) * 4;
export function sample(ctx, inst, zone) {
  const id = inst + zone + '@' + ctx.sampleRate; let b = cache.get(id); if (b) return b;
  const s = STRUCK[inst], d = finish(s.make(ctx.sampleRate, hz(zone)), ctx.sampleRate); b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); cache.set(id, b); return b;
}
// The buffers a song needs, as small jobs that can be spread over several frames.
export function wanted(ctx, song) {
  const seen = new Set(), jobs = []; for (const e of song.events) { const i = song.parts[e.p].i.replace('back:', ''); if (!isStruck(i)) continue; const z = zoneOf(i, e.m), id = i + z; if (seen.has(id) || cache.has(id + '@' + ctx.sampleRate)) continue; seen.add(id); jobs.push(() => sample(ctx, i, z)); } return jobs;
}
const flipped = new Map(); // backwards copies, for the folding quad
function backwards(ctx, inst, zone) { const id = inst + zone + '@' + ctx.sampleRate; let b = flipped.get(id); if (b) return b; const s = sample(ctx, inst, zone).getChannelData(0), n = Math.floor(.4 * ctx.sampleRate), d = new Float32Array(n); for (let i = 0; i < n; i++) d[n - 1 - i] = s[i] * (1 - i / n); b = ctx.createBuffer(1, n, ctx.sampleRate); b.copyToChannel(d, 0); flipped.set(id, b); return b; }
// Plays a struck instrument. Returns the time it falls silent.
export function strike(ctx, out, inst, m, t, d, v) {
  const back = inst.startsWith('back:'); if (back) inst = inst.slice(5); const s = STRUCK[inst], zone = zoneOf(inst, m), src = ctx.createBufferSource(), g = ctx.createGain(), rate = 2 ** ((m - zone) / 12), buf = back ? backwards(ctx, inst, zone) : sample(ctx, inst, zone);
  src.buffer = buf; src.playbackRate.value = rate; g.gain.value = v; let end = t + buf.duration / rate; if (s.damp && t + d + .1 < end) { g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + .09); end = t + d + .1; }
  src.connect(g).connect(out); src.onended = () => g.disconnect(); src.start(t); src.stop(end); return end;
}

// ---- blown, bowed and sung ----------------------------------------------------------------------
const WAVES = { reed: n => n % 2 ? 1 / n ** 1.1 : .06 / n, bassoon: n => [.55, 1, .85, .6, .35, .22, .15, .1, .07, .05][n - 1] || 0, bowed: n => 1 / n ** 1.15, voice: n => 1 / n ** 1.6, squeeze: n => (n % 2 ? 1 : .55) / n ** .95 };
const waves = new WeakMap();
function wave(ctx, name) { let m = waves.get(ctx); if (!m) waves.set(ctx, m = {}); if (m[name]) return m[name]; const n = 24, re = new Float32Array(n + 1), im = new Float32Array(n + 1); for (let i = 1; i <= n; i++) im[i] = WAVES[name](i); return m[name] = ctx.createPeriodicWave(re, im); }
// a attack, r release, sus level held, det detune of a second player in cents, vib vibrato depth in cents, body: filters shared by all notes of the part
const BLOWN = {
  clarinet: { wave: 'reed', a: .03, r: .08, sus: .8, vib: 7, scoop: -40, body: [['lowpass', 2300, .6]] },
  bassoon: { wave: 'bassoon', a: .025, r: .07, sus: .75, vib: 6, scoop: -50, body: [['peaking', 480, 1.4, 5], ['lowpass', 1900, .7]] },
  strings: { wave: 'bowed', a: .09, r: .18, sus: .9, det: 9, vib: 8, body: [['lowpass', 2600, .5], ['highpass', 140, .5]] },
  choir: { wave: 'voice', a: .22, r: .4, sus: .9, det: 13, vib: 11, body: [['peaking', 650, 2, 9], ['peaking', 1080, 3, 7], ['lowpass', 2800, .6]] },
  brass: { wave: 'bowed', a: .045, r: .1, sus: .72, det: 5, vib: 4, scoop: -60, swell: true, body: [['peaking', 1200, .8, 3]] },
  squeeze: { wave: 'squeeze', a: .04, r: .06, sus: .9, det: 14, vib: 0, body: [['peaking', 900, 1, 4], ['lowpass', 2700, .6]] },
  whistle: { wave: null, a: .06, r: .12, sus: .9, vib: 22, scoop: -120, body: [] },
};
// Things all notes of one part share: tone filters and the vibrato.
export function body(ctx, inst, out) {
  const b = BLOWN[inst]; if (!b) return { in: out, stop() {} }; let first = null, prev = null;
  for (const [type, f, q, gain] of b.body) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (gain) n.gain.value = gain; if (prev) prev.connect(n); else first = n; prev = n; } prev?.connect(out);
  let lfo = null, depth = null; if (b.vib) { lfo = ctx.createOscillator(); lfo.frequency.value = 4.9 + inst.length * .06; depth = ctx.createGain(); depth.gain.value = b.vib; lfo.connect(depth); lfo.start(); } return { in: first || out, depth, stop() { lfo?.stop(); prev?.disconnect(); } };
}
export function blow(ctx, bd, inst, m, t, d, v) {
  const b = BLOWN[inst], f = hz(m), g = ctx.createGain(), end = t + Math.max(d, b.a + .02) + b.r, hold = end - b.r, oscs = []; let to = g, filt = null;
  if (b.swell) { filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.Q.value = .8; filt.frequency.setValueAtTime(f * 1.5, t); filt.frequency.linearRampToValueAtTime(Math.min(7000, f * (3 + 4 * v)), t + .07); filt.frequency.setTargetAtTime(f * 2.6, t + .08, .2); filt.connect(g); to = filt; }
  for (const cents of b.det ? [-b.det, b.det] : [0]) { const o = ctx.createOscillator(); if (b.wave) o.setPeriodicWave(wave(ctx, b.wave)); o.frequency.value = f; if (b.scoop) { o.detune.setValueAtTime(cents + b.scoop, t); o.detune.linearRampToValueAtTime(cents, t + .05); } else o.detune.value = cents; bd.depth?.connect(o.detune); o.connect(to); o.start(t); o.stop(end + .01); oscs.push(o); }
  const lvl = v * (b.det ? .5 : 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + b.a); g.gain.setTargetAtTime(lvl * b.sus, t + b.a, .15); g.gain.cancelScheduledValues(hold); g.gain.setValueAtTime(lvl * b.sus + lvl * (1 - b.sus) * Math.exp(-(hold - t - b.a) / .15), hold); g.gain.linearRampToValueAtTime(0, end); g.connect(bd.in);
  oscs[0].onended = () => { g.disconnect(); filt?.disconnect(); for (const o of oscs) bd.depth?.disconnect(o.detune); }; return end;
}
