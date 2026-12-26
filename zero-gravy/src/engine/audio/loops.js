// Sounds that go on: rolling, steam, gravy, the turning drum. Each maker wires itself to `out` and
// returns { pitch(p), stop() }; loudness is handled by the caller. Pitch 1 is normal.
import { seeded } from './theory.js';
const cache = new Map();
// A few seconds of bubbles that join up with themselves, made once.
function bubbles(ctx, rate, low, high) {
  const id = [rate, low, high, ctx.sampleRate].join(); if (cache.has(id)) return cache.get(id); const sr = ctx.sampleRate, n = sr * 4, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), rnd = seeded(rate * 97);
  for (let k = 0; k < rate * 4; k++) { const from = Math.floor((k + rnd() * .8) * n / (rate * 4)), f = low * (high / low) ** rnd(), secs = 26 / f * (.7 + rnd() * .6), v = .25 + rnd() * .45, len = Math.floor(secs * sr); let ph = 0; for (let i = 0; i < len; i++) { const x = i / len; ph += 2 * Math.PI * f * (1 + 1.5 * x * x) / sr; d[(from + i) % n] += Math.sin(ph) * v * Math.sin(Math.PI * Math.sqrt(x)) ** 2; } }
  cache.set(id, b); return b;
}
class Kit { // collects nodes so that they can all be stopped together
  constructor(graph, out) { this.graph = graph; this.c = graph.ctx; this.out = out; this.on = []; this.pitched = []; }
  start(n) { n.start(); this.on.push(n); return n; }
  buf(buffer) { const s = this.c.createBufferSource(); s.buffer = buffer; s.loop = true; this.pitched.push([s.playbackRate, 1]); return this.start(s); }
  osc(f, type = 'sine') { const o = this.c.createOscillator(); o.type = type; o.frequency.value = f; this.pitched.push([o.frequency, f]); return this.start(o); }
  noise() { const s = this.c.createBufferSource(); s.buffer = this.graph.noise; s.loop = true; return this.start(s); }
  filt(type, f, q = 1) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; this.pitched.push([b.frequency, f]); return b; }
  gain(v) { const g = this.c.createGain(); g.gain.value = v; return g; }
  // Makes a parameter sway by `depth` at `f` Hz.
  sway(param, f, depth) { const o = this.c.createOscillator(), g = this.gain(depth); o.frequency.value = f; o.connect(g).connect(param); this.pitched.push([o.frequency, f]); return this.start(o); }
  handle() { return { pitch: p => { const t = this.c.currentTime; for (const [a, v] of this.pitched) a.setTargetAtTime(v * p, t, .06); }, stop: () => { for (const n of this.on) n.stop(); } }; }
}
const LOOPS = {
  roll: K => { const g = K.gain(.9); K.noise().connect(K.filt('lowpass', 420, .8)).connect(g).connect(K.out); K.sway(g.gain, 9, .35); const h = K.gain(.22); K.osc(62, 'triangle').connect(h).connect(K.out); K.sway(h.gain, 4.5, .12); },
  steam: K => { const g = K.gain(.35); K.noise().connect(K.filt('highpass', 2600, .5)).connect(K.filt('peaking', 4200)).connect(g).connect(K.out); K.sway(g.gain, .7, .1); },
  kettle: K => { const g = K.gain(.16); const o = K.osc(1900); K.sway(o.detune, 23, 40); o.connect(g).connect(K.out); const s = K.gain(.12); K.noise().connect(K.filt('bandpass', 3600, .8)).connect(s).connect(K.out); },
  gravy: K => { const g = K.gain(.8); K.noise().connect(K.filt('lowpass', 170, 1.2)).connect(g).connect(K.out); K.sway(g.gain, .23, .3); K.buf(bubbles(K.c, 3, 70, 190)).connect(K.gain(.7)).connect(K.out); },
  boil: K => { K.buf(bubbles(K.c, 12, 160, 520)).connect(K.gain(.6)).connect(K.out); K.noise().connect(K.filt('bandpass', 700, .6)).connect(K.gain(.07)).connect(K.out); },
  drum: K => { const h = K.gain(.3); K.osc(55, 'triangle').connect(h).connect(K.out); K.osc(110.6).connect(K.gain(.13)).connect(K.out); K.sway(h.gain, 1.1, .08); const s = K.gain(.3); K.noise().connect(K.filt('bandpass', 600, .7)).connect(s).connect(K.out); K.sway(s.gain, .55, .22); },
  whisk: K => { const g = K.gain(.5), f = K.filt('bandpass', 1500, 2); K.noise().connect(f).connect(g).connect(K.out); K.sway(g.gain, 11, .4); K.sway(f.frequency, 11, 500); },
  wind: K => { const g = K.gain(.55), f = K.filt('bandpass', 520, 1.6); K.noise().connect(f).connect(g).connect(K.out); K.sway(f.frequency, .19, 190); K.sway(g.gain, .31, .18); },
  magnet: K => { const g = K.gain(.2); K.osc(98, 'square').connect(K.filt('lowpass', 380)).connect(g).connect(K.out); K.osc(101.5).connect(g); },
  toaster: K => { const g = K.gain(.25); K.osc(100, 'sawtooth').connect(K.filt('lowpass', 500)).connect(g).connect(K.out); K.noise().connect(K.filt('bandpass', 2400, .5)).connect(K.gain(.06)).connect(K.out); },
  glide: K => { const g = K.gain(.4); K.noise().connect(K.filt('bandpass', 850, .8)).connect(g).connect(K.out); K.sway(g.gain, 7, .15); },
};
Object.assign(LOOPS, { rolling: LOOPS.roll, bubble: LOOPS.boil, flap: LOOPS.glide, hum: LOOPS.drum });
export const LOOP_NAMES = Object.keys(LOOPS);
export function makeLoop(graph, name, out) { const f = Object.hasOwn(LOOPS, name) && LOOPS[name]; if (!f) return null; const K = new Kit(graph, out); f(K); return K.handle(); }
