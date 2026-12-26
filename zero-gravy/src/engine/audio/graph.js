// Mixing desk: music and effect buses, room echo, tone of the place, limiter. Works the same on a live
// AudioContext and on an OfflineAudioContext, which is how the tests listen to it.
import { seeded } from './theory.js';
// secs: tail, wet: how much echo effects get, bright: tail colour (Hz), taps: hard echoes [seconds, loudness], top: lowpass on everything, ring: [Hz, dB] a resonance
export const SPACES = {
  open: { secs: .8, wet: .1, bright: 5000, taps: [], top: 20000, ring: [500, 0] },
  hall: { secs: 2.3, wet: .32, bright: 4200, taps: [[.031, .5], [.047, .4]], top: 20000, ring: [500, 0] },
  pot: { secs: .9, wet: .42, bright: 2600, taps: [[.009, .9], [.018, .7], [.027, .5], [.036, .4]], top: 9000, ring: [430, 4] },
  drum: { secs: 1.3, wet: .4, bright: 6500, taps: [[.014, .9], [.029, .7], [.043, .6], [.058, .45], [.088, .3]], top: 14000, ring: [760, 3] },
  underwater: { secs: 1.6, wet: .5, bright: 900, taps: [], top: 620, ring: [260, 4] },
};
const irs = new Map();
export function echo(ctx, key, { secs, bright, taps }) {
  const id = key + '@' + ctx.sampleRate; if (irs.has(id)) return irs.get(id);
  const sr = ctx.sampleRate, n = Math.floor(sr * secs), b = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), rnd = seeded(91 + c * 17), a = 1 - Math.exp(-2 * Math.PI * bright / sr), k = Math.exp(-6.91 / n); let y = 0, g = 1; for (let i = 0; i < n; i++) { y += a * (rnd() * 2 - 1 - y); d[i] = y * g * Math.min(1, i / (sr * .006)); g *= k; } for (const [t, v] of taps) d[Math.floor(sr * t * (1 + c * .07))] += v; }
  irs.set(id, b); return b;
}
// Straight up to 0.6, then bends so that nothing can pass 0.97.
function softCurve() { const n = 2049, c = new Float32Array(n), reach = 4; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * reach, a = Math.abs(x); c[i] = Math.sign(x) * (a < .6 ? a : .6 + .37 * Math.tanh((a - .6) / .37)); } return { c, reach }; }

export const LOUD = { sfx: .62, music: .58 }; // the balance between effects and music with both sliders full
export function makeGraph(ctx) {
  const gain = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; }, conv = b => { const c = ctx.createConvolver(); c.buffer = b; return c; };
  const G = { ctx, music: gain(), duck: gain(), sfx: gain(), voice: gain(), wet: gain(), sum: gain(), noise: null };
  const top = ctx.createBiquadFilter(); top.type = 'lowpass'; top.frequency.value = 20000; top.Q.value = .5; const res = ctx.createBiquadFilter(); res.type = 'peaking'; res.Q.value = 1.6; res.gain.value = 0;
  const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -10; glue.ratio.value = 6; glue.knee.value = 8; glue.attack.value = .004; glue.release.value = .16;
  const { c, reach } = softCurve(), soft = ctx.createWaveShaper(); soft.curve = c; const into = gain(.72 / reach); // .72 undoes most of the compressor's built-in make-up gain
  G.sum.connect(top).connect(res).connect(glue).connect(into).connect(soft).connect(ctx.destination);
  // music room: always the same warm little theatre
  const theatre = conv(echo(ctx, 'theatre', { secs: 1.7, bright: 3200, taps: [[.023, .3], [.037, .25]] })); G.wet.connect(theatre).connect(G.duck); const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 2600; air.gain.value = 5; G.duck.connect(air).connect(G.music).connect(G.sum); G.sfx.connect(G.sum);
  G.voice.connect(G.sum); // speech stays dry and clear in every room
  let room = null; const rooms = {};
  G.space = (name, secs = .5) => {
    const s = SPACES[name]; if (!s || room === name) return; const t = ctx.currentTime, old = rooms[room]; room = name; let r = rooms[name];
    if (!r) { r = rooms[name] = { send: gain(0), c: conv(echo(ctx, name, s)) }; r.send.connect(r.c).connect(G.sum); } clearTimeout(r.off); G.sfx.connect(r.send); r.send.gain.setTargetAtTime(s.wet, t, secs / 3);
    if (old) { old.send.gain.setTargetAtTime(0, t, secs / 3); old.off = setTimeout(() => G.sfx.disconnect(old.send), secs * 4000); } // an idle room costs nothing
    top.frequency.setTargetAtTime(Math.min(s.top, ctx.sampleRate * .45), t, secs / 3); res.frequency.setTargetAtTime(s.ring[0], t, secs / 3); res.gain.setTargetAtTime(s.ring[1], t, secs / 3);
  };
  const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = n.getChannelData(0), rnd = seeded(3); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; G.noise = n; return G;
}
