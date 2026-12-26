// Recipes for every sound effect. A recipe gets E, a small box of noise-makers already aimed at the
// right speaker and time. Meta: g loudness, d seconds, max copies at once, gap least seconds between, pri 1 = never dropped.
import { strike, isStruck } from './instruments.js';

export class Bench {
  // chord: pitch classes of the music now playing, so that chimes agree with it.
  constructor(graph, out, t, chord, rnd = Math.random) { this.graph = graph; this.ctx = graph.ctx; this.out = out; this.t = t; this.rnd = rnd; this.ch = chord || { root: 2, pcs: [2, 6, 9] }; this.end = t; }
  r(a, b) { return a + this.rnd() * (b - a); }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  // The k-th chord note at or above midi note `from`.
  note(k, from = 72) { let m = from, n = -1; for (;; m++) if (this.ch.pcs.includes(m % 12) && ++n === k) return m; }
  env(g, at, d, v, a) { const t = this.t + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); const k = Math.max(.008, (d - a) / 4.5); g.gain.setTargetAtTime(0, t + a, k); g.gain.setValueAtTime(v * Math.exp(-Math.max(0, d - a) / k), t + d); g.gain.linearRampToValueAtTime(0, t + d + .04); this.end = Math.max(this.end, t + d + .06); return t; }
  // A pitch that slides from f0 to f1. wob: [Hz, cents] wobble.
  tone(f0, f1, d, v, { type = 'sine', at = 0, a = .004, wob, low, to } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = this.env(g, at, d, v, a); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + d * .85); let mod = null;
    if (wob) { mod = c.createOscillator(); const k = c.createGain(); mod.frequency.value = wob[0]; k.gain.value = wob[1]; mod.connect(k).connect(o.detune); mod.start(t); mod.stop(t + d + .05); }
    let last = o; if (low) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; o.connect(f); last = f; } last.connect(g).connect(to || this.out); o.start(t); o.stop(t + d + .05); o.onended = () => g.disconnect(); return this;
  }
  noise(d, f0, f1, v, { q = 1, type = 'bandpass', at = 0, a = .003 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = this.env(g, at, d, v, a); s.buffer = this.graph.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d * .9);
    s.connect(f).connect(g).connect(this.out); s.start(t, this.rnd() * 1.5); s.stop(t + d + .05); s.onended = () => g.disconnect(); return this;
  }
  // A struck instrument from the band.
  hit(inst, m, v, at = 0, d = .4) { if (isStruck(inst)) this.end = Math.max(this.end, strike(this.ctx, this.out, inst, m, this.t + at, d, v)); return this; }
  fm(f, ratio, index, d, v, { at = 0, a = .003, to = f } = {}) {
    const c = this.ctx, o = c.createOscillator(), m = c.createOscillator(), k = c.createGain(), g = c.createGain(), t = this.env(g, at, d, v, a); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); m.frequency.value = f * ratio; k.gain.setValueAtTime(f * index, t); k.gain.exponentialRampToValueAtTime(1, t + d); m.connect(k).connect(o.frequency); o.connect(g).connect(this.out); for (const x of [o, m]) { x.start(t); x.stop(t + d + .05); } o.onended = () => g.disconnect(); return this;
  }
  // One syllable of goose: a reedy buzz through two throat resonances, with a crack in the middle.
  goose(f, d, v, { at = 0, bend = [.82, 1.12, .8], mouth = 1, rough = .35 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = this.env(g, at, d, v, .012), am = c.createOscillator(), depth = c.createGain(), mix = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * bend[0], t); o.frequency.linearRampToValueAtTime(f * bend[1], t + d * .3); o.frequency.linearRampToValueAtTime(f * bend[2], t + d);
    am.frequency.value = f / 4.1; depth.gain.value = rough; am.connect(depth).connect(mix.gain); mix.gain.value = 1 - rough / 2; o.connect(mix);
    for (const [hz0, q, k] of [[720 * mouth, 5, 1], [1550 * mouth, 6, .7], [2900, 4, .22]]) { const b = c.createBiquadFilter(), z = c.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(hz0 * .75, t); b.frequency.linearRampToValueAtTime(hz0 * 1.15, t + d * .35); b.frequency.linearRampToValueAtTime(hz0 * .85, t + d); z.gain.value = k * 1.6; mix.connect(b).connect(z).connect(g); }
    g.connect(this.out); for (const x of [o, am]) { x.start(t); x.stop(t + d + .06); } o.onended = () => g.disconnect(); return this;
  }
}

// Several quick clatters of one instrument, for breakage and spills.
const clatter = (E, inst, n, over, v, lo = 54, hi = 66) => { for (let i = 0; i < n; i++) E.hit(inst, E.r(lo, hi), v * E.r(.5, 1) * (1 - .5 * i / n), over * (i / n) ** 1.3 * E.r(.85, 1.1)); };
const run = (E, inst, notes, step, v) => notes.forEach((m, i) => E.hit(inst, m, v, i * step));
const VOICES = { goose: [300, 1], chef: [120, .8], cook: [150, .8], kraken: [90, .7], toaster: [170, .9] };
// Honk, then a few mumbled syllables, as long as the line of text deserves.
function talk(E, info) {
  const text = typeof info === 'string' ? info : info?.text || '', who = info?.who || 'goose', [f, mouth] = VOICES[who] || [150 + [...who].reduce((s, c) => s + c.charCodeAt(0) * 7, 0) % 190, 1], ask = text.endsWith('?'), loud = text.includes('!');
  const base = f * E.r(.94, 1.06); let at = 0; if (who === 'goose') { E.goose(base * (loud ? 1.12 : 1), loud ? .3 : .2, .5, { bend: E.pick([[.8, 1.15, .78], [.9, 1.05, .7], [.75, 1, 1.1]]) }); at = loud ? .32 : .25; if (E.rnd() < .3) { E.goose(base * .9, .13, .35, { at }); at += .18; } }
  const n = Math.max(0, Math.min(10, Math.round(text.length / 9))); for (let i = 0; i < n; i++) { const k = i / Math.max(1, n - 1), lilt = 1.12 - .22 * k + (ask && k > .7 ? .4 : 0) + E.r(-.09, .09), d = E.r(.055, .1); E.goose(base * lilt, d, .17 * E.r(.7, 1), { at, mouth: mouth * E.r(.7, 1.35), rough: .15, bend: [.95, 1.05, .92] }); at += d + E.r(.025, .06) + (E.rnd() < .15 ? .1 : 0); }
}

const PENT = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const FX = {
  // ---- the hero
  jump: { g: .85, d: .2, fn: E => { const f = E.r(230, 265); E.tone(f, f * 2.1, .16, .5).tone(f * 2, f * 4, .1, .1, { type: 'triangle' }).noise(.08, 700, 1800, .1); } },
  hop: { g: 1.23, d: .3, fn: E => { for (let i = 0; i < 4; i++) E.noise(.055, 1500 + i * 350, 2600 + i * 400, .28, { q: 2.5, at: i * .045 }); const f = E.r(380, 430); E.tone(f, f * 1.9, .2, .34, { wob: [26, 70] }); } },
  land: { g: .56, d: .2, fn: E => { E.tone(E.r(150, 180), 65, .09, .6).noise(.07, 900, 300, .22); } },
  step: { g: .23, d: .1, max: 3, gap: .08, fn: E => { E.tone(E.r(170, 230), 90, .045, .5).noise(.03, E.r(1200, 2200), 800, .3); } },
  dash: { g: 1.30, d: .3, fn: E => { E.noise(.26, 700, 3200, .5, { q: 1.3, a: .03 }).tone(E.r(190, 220), 480, .2, .18, { type: 'triangle' }); } },
  slamStart: { g: .99, d: .3, fn: E => { E.tone(E.r(420, 460), 1050, .24, .35, { wob: [11, 60] }).noise(.2, 1200, 3000, .1); } },
  slam: { g: .91, d: 1.6, pri: 1, max: 2, fn: E => { E.tone(150, 38, .42, .8).noise(.2, 1400, 200, .4, { q: .7 }).hit('timpani', 38 + E.r(-1, 1), .4).hit('lid', 60 + E.r(-3, 2), .1, .02); clatter(E, 'spoons', 3, .22, .12); } },
  bounce: { g: .83, d: .4, fn: E => { const f = E.r(140, 165); E.tone(f, f * 4.4, .3, .55, { wob: [17, 120] }).tone(f * 2, f * 7, .22, .16, { type: 'triangle', at: .03 }); } },
  hurt: { g: 1.15, d: .5, pri: 1, max: 1, fn: E => { const f = E.r(430, 480); E.tone(f, f * .42, .26, .34, { type: 'triangle', wob: [13, 90] }).hit('tin', 62 + E.r(-2, 2), .4).noise(.08, 1500, 500, .35); } },
  faint: { g: 2.06, d: 1.0, pri: 1, max: 1, jingle: 'faint', fn: E => { E.tone(620, 130, .9, .16, { wob: [6, 60] }); } },
  fall: { g: .55, d: 1.1, pri: 1, max: 1, fn: E => { E.tone(1150, 170, .85, .4, { wob: [7, 35], a: .04 }).tone(170, 70, .16, .5, { at: .88 }); } },
  respawn: { g: .31, d: 2.3, pri: 1, max: 1, fn: E => { run(E, 'celesta', [0, 2, 1, 3].map(k => E.note(k, 74)), .075, .4); E.noise(.4, 500, 4000, .1, { a: .2 }); } },
  roll: { g: .52, d: .4, max: 2, fn: E => { E.noise(.3, 260, 480, .8, { q: 2, a: .05 }).tone(75, 125, .25, .5); clatter(E, 'board', 4, .22, .3, 50, 58); } },
  glide: { g: .51, d: .4, max: 1, fn: E => { E.noise(.35, 500, 900, .7, { q: 1.5, a: .1 }); } },
  flap: { g: .98, d: .2, fn: E => { E.noise(.1, 420, 900, .8, { q: 1 }); } },
  splash: { g: .88, d: .5, max: 3, fn: E => { E.noise(.35, 1800, 500, .5, { q: .7 }).tone(300, 85, .16, .4); for (let i = 0; i < 5; i++) E.hit('drip', E.r(54, 70), .3, .1 + i * E.r(.05, .08)); } },
  // ---- spells and utensils
  zap: { g: .90, d: .6, gap: .05, fn: E => { const f = E.r(760, 880); E.fm(f, 1.41, 1.6, .15, .42, { to: f * 1.9 }).hit('tin', E.note(E.pick(PENT.slice(0, 3)), 84), .22); } },
  mega: { g: .65, d: 1.9, pri: 1, max: 2, fn: E => { E.fm(210, 1.5, 3, .5, .4, { to: 640 }).tone(100, 48, .4, .6).noise(.35, 500, 3000, .25); run(E, 'glass', [0, 1, 2, 3].map(k => E.note(k, 76)), .04, .2); } },
  zapHit: { g: .74, d: .1, max: 4, gap: .05, fn: E => { E.hit('cork', E.r(60, 68), .55).noise(.07, 3200, 1400, .3).tone(E.r(900, 1100), 420, .07, .22, { type: 'triangle' }); } },
  charged: { g: .48, d: 1.9, max: 1, fn: E => { E.hit('glass', E.note(3, 76), .5).hit('glass', E.note(5, 76), .35, .06).tone(300, 600, .25, .12); } },
  swish: { g: .93, d: .2, max: 2, fn: E => { const f = E.r(900, 1300); E.noise(.15, f, f * 2.4, .7, { q: 1.6, a: .04 }); } },
  whack: { g: .63, d: .2, max: 3, fn: E => { E.hit('spoons', 60 + E.r(-4, 4), .7).tone(E.r(230, 280), 95, .11, .6).noise(.05, 2600, 900, .3); } },
  gift: { g: 1.77, d: .8, pri: 1, max: 1, jingle: 'tool', fn: E => { E.noise(.7, 900, 5000, .07, { a: .4 }); } },
  fork: { g: .93, d: .5, max: 2, fn: E => { E.noise(.18, 900, 3600, .4, { q: 2 }).fm(E.r(1150, 1250), 2.71, .8, .35, .3, { at: .05 }).tone(180, 620, .14, .25); } },
  hook: { g: .73, d: .5, max: 2, fn: E => { E.fm(E.r(1000, 1100), 2.71, 1.2, .4, .4).hit('spoons', 66, .4).tone(240, 520, .2, .2, { at: .05 }); } },
  yank: { g: .98, d: .2, fn: E => { E.tone(520, 200, .16, .4, { wob: [30, 80] }).noise(.14, 2500, 700, .3); } },
  flip: { g: .54, d: .6, max: 2, fn: E => { E.noise(.2, 700, 2200, .4, { a: .05 }).tone(260, 760, .19, .32).tone(760, 260, .19, .32, { at: .2 }).hit('board', 56, .6, .4).noise(.05, 1500, 500, .3, { at: .4 }); } },
  whisk: { g: 1.12, d: .5, max: 2, fn: E => { for (let i = 0; i < 9; i++) E.noise(.05, 1100 + i * 160, 2000 + i * 200, .45, { q: 3, at: i * .05 }); } },
  tool: { g: .78, d: .6, fn: E => { E.hit('tin', E.note(E.pick([0, 1, 2]), 74), .5).noise(.04, 3000, 2000, .2); } },
  grab: { g: .89, d: .2, fn: E => { E.noise(.08, 500, 300, .6).tone(240, 330, .09, .4); } },
  throw: { g: 1.09, d: .3, fn: E => { E.noise(.22, 500, 2000, .5, { a: .05 }).tone(200, 520, .2, .3); } },
  spit: { g: .90, d: .2, fn: E => { E.hit('cork', 55, .7).noise(.12, 1800, 900, .35); } },
  // ---- things
  // Buttons picked up in a hurry climb the chord of the tune that is playing.
  button: { g: .47, d: 2.0, max: 5, gap: .035, fn: (E, n = 0) => { const k = Math.min(n, 9); E.hit('box', E.note(k % 10, 76), .5 - k * .015).hit('clink', 60 + k, .1); } },
  coin: { as: 'button' },
  smash: { g: .66, d: .4, max: 3, fn: E => { E.noise(.14, 1300, 400, .5, { q: .8 }).tone(170, 70, .12, .5).hit('board', E.r(52, 58), .6); clatter(E, 'board', 5, .3, .4, 54, 68); clatter(E, E.pick(['clink', 'spoons']), 3, .35, .14, 56, 66); } },
  crockery: { g: .75, d: 1.4, max: 3, fn: E => { E.noise(.08, 4500, 2500, .4); clatter(E, 'clink', 8, .45, .35, 52, 72); } },
  pop: { g: .82, d: .2, max: 4, gap: .03, fn: E => { E.hit('cork', E.r(55, 67), .8).noise(.1, 900, 2600, .16).tone(E.r(260, 320), 640, .09, .25); } },
  plate: { g: .62, d: .7, fn: E => { E.tone(150, 80, .09, .5).hit('tin', E.note(0, 67), .5).hit('tin', E.note(2, 67), .4, .09); } },
  note: { g: .45, d: 1.4, max: 8, gap: .02, fn: (E, m = 72) => { E.hit('celesta', m, .6).hit('glass', m, .25); } }, // one piano key, as a midi number
  ding: { g: .62, d: 2.0, max: 3, fn: E => { const m = E.note(E.pick([1, 2, 3]), 76); E.hit('glass', m, .6).hit('celesta', m + 12, .18).hit('clink', 60, .1); } },
  built: { g: .47, d: 2.4, pri: 1, max: 1, fn: E => { clatter(E, 'board', 5, .3, .45, 54, 64); run(E, 'marimba', [0, 1, 2, 3, 4].map(k => E.note(k, 65)), .065, .5); E.hit('celesta', E.note(4, 72), .35, .36); } },
  check: { g: .47, d: 2.3, pri: 1, max: 1, fn: E => { run(E, 'celesta', [E.note(0, 72), E.note(2, 72), E.note(3, 72)], .11, .45); E.noise(.2, 500, 1500, .15, { a: .06 }).hit('glass', E.note(4, 76), .2, .33); } },
  heal: { g: .50, d: 1.9, max: 1, fn: E => { run(E, 'glass', [E.note(1, 70), E.note(3, 70)], .1, .4); } },
  ladle: { g: 1.26, d: 1.2, pri: 1, max: 1, jingle: 'ladle', fn: E => { E.fm(1480, 2.71, .7, 1.1, .14); } },
  win: { g: .8, d: 6.5, pri: 1, max: 1, jingle: 'win', at: .4, fn: () => {} },
  gate: { g: .50, d: 2.9, max: 2, fn: E => { for (let i = 0; i < 6; i++) { E.hit('board', 46 + i + E.r(-.5, .5), .5, i * .1); E.noise(.06, 350 + i * 50, 250, .4, { q: 2, at: i * .1 }); } E.tone(90, 45, .3, .6, { at: .62 }).hit('lid', 54, .12, .62); } },
  door: { g: .35, d: .7, max: 2, fn: E => { E.tone(210, 330, .35, .1, { type: 'sawtooth', low: 1300, wob: [23, 90], a: .06 }).hit('board', 48, .7, .4).tone(110, 60, .1, .5, { at: .4 }); } },
  unlock: { g: .67, d: .2, pri: 1, max: 1, jingle: 'unlock', fn: E => { E.hit('spoons', 66, .4).hit('board', 60, .4, .09); } },
  fold: { g: .57, d: 1.6, max: 2, fn: E => { E.noise(1.2, 220, 1300, .45, { q: .9, a: .4 }).tone(62, 124, 1.1, .4, { a: .3 }); for (let i = 0; i < 8; i++) E.hit('board', 50 + i * 1.5, .28, .15 + i * .12); E.tone(130, 42, .3, .7, { at: 1.25 }).noise(.2, 900, 200, .35, { at: 1.25 }); } },
  page: { g: .77, d: .4, fn: E => { E.noise(.28, 1200, 4200, .5, { q: .8, a: .1 }).noise(.06, 700, 400, .5, { at: .3 }); } },
  portal: { g: 1.00, d: 1.9, max: 2, fn: E => { E.tone(220, 880, .4, .2, { wob: [9, 140], a: .06 }).tone(880, 330, .45, .16, { at: .25, wob: [9, 140] }).noise(.6, 400, 3500, .15, { a: .25 }).hit('glass', E.note(2, 74), .25, .35); } },
  launch: { g: .92, d: 1.0, pri: 1, max: 2, fn: E => { for (let i = 0; i < 8; i++) E.noise(.07, 700 + i * 260, 1500 + i * 320, .28, { q: 2, at: .33 * (1 - (1 - i / 8) ** 1.6) }); E.tone(120, 940, .55, .4, { wob: [15, 40] }).noise(.7, 500, 3800, .3, { at: .2, a: .12 }).hit('cork', 52, .6, .02); } },
  arrive: { g: .50, d: .4, fn: E => { E.tone(480, 150, .16, .35).hit('board', 52, .5, .1).noise(.12, 900, 300, .3, { at: .1 }).hit('spoons', 63, .15, .18); } },
  boil: { g: .28, d: .6, max: 2, fn: E => { for (let i = 0; i < 6; i++) E.hit('blub', E.r(56, 74), .5, i * E.r(.07, .11)); E.noise(.4, 3000, 5000, .06, { a: .15 }); } },
  whoosh: { g: .50, d: .6, max: 3, fn: E => { E.noise(.5, 350, 1500, .8, { q: 1.1, a: .18 }).tone(110, 190, .4, .3, { a: .12 }); } },
  twinkle: { g: .18, d: 2.1, max: 3, fn: E => { run(E, 'box', [2, 4, 3].map(k => E.note(k, 79)), .06, .4); } },
  beep: { g: .55, d: .6, max: 3, gap: .06, fn: E => { E.tone(1180, 1180, .09, .5, { type: 'triangle' }).hit('tin', 79, .2); } },
  steam: { g: .38, d: .5, max: 3, fn: E => { E.noise(.45, 3200, 5200, .6, { q: .7, a: .04 }); } },
  whistle: { g: .30, d: .9, max: 2, fn: E => { E.tone(1250, 2050, .8, .5, { wob: [21, 45], a: .2 }).noise(.7, 3000, 4200, .15, { a: .2 }); } },
  drip: { g: .50, d: .1, max: 3, fn: E => { E.hit('drip', E.r(56, 70), .7); } },
  splat: { g: .93, d: .3, max: 3, fn: E => { E.noise(.14, 900, 250, .7, { q: .8 }).tone(210, 75, .13, .5).hit('blub', E.r(60, 66), .4, .06); } },
  squelch: { g: .6, d: .4, max: 3, fn: E => { const f = E.r(170, 220); E.noise(.18, 420, 1100, .5, { q: 3, a: .04 }).tone(f, f * 2.2, .16, .4, { wob: [24, 160], a: .03 }).hit('blub', E.r(62, 68), .4, .1); } },
  jelly: { g: .80, d: .4, max: 3, fn: E => { const f = E.r(180, 230); E.tone(f, f * 1.5, .32, .5, { wob: [13, 220] }); } },
  toast: { g: .68, d: .8, max: 3, fn: E => { E.fm(420, 3.3, 1, .1, .3).hit('spoons', 58, .4).tone(170, 520, .12, .4, { at: .03 }).hit('clink', 62, .16, .05); } },
  crumble: { g: .81, d: .7, max: 2, fn: E => { clatter(E, 'board', 9, .55, .4, 48, 68); E.noise(.5, 800, 300, .3); } },
  crack: { g: .92, d: .2, max: 3, fn: E => { E.noise(.03, 3500, 2000, .7).hit('board', 70, .5, .02).noise(.03, 2500, 1500, .45, { at: .05 }); } },
  clang: { g: .62, d: .7, max: 3, fn: E => { E.fm(E.r(560, 660), 1.414, 2, .6, .4).hit('spoons', 58, .4).noise(.04, 4000, 2500, .3); } },
  bell: { as: 'ding' }, switch: { as: 'plate' }, click: { as: 'tick' },
  tick: { g: .64, d: .1, gap: .05, fn: E => { E.hit('board', 72 + E.r(-1, 1), .5); } },
  magnet: { g: .36, d: .5, max: 2, fn: E => { E.tone(95, 130, .45, .5, { type: 'square', low: 420, wob: [31, 60], a: .08 }); } },
  stomp: { g: .89, d: .3, max: 3, fn: E => { E.tone(120, 42, .22, .8).noise(.1, 500, 200, .4).hit('spoons', 54, .2, .03); } },
  boom: { g: .88, d: .9, max: 3, fn: E => { E.tone(170, 34, .5, .8).noise(.4, 1600, 180, .5, { q: .6 }); clatter(E, 'clink', 4, .4, .16); } },
  explode: { as: 'boom' }, thud: { as: 'stomp' }, break: { as: 'smash' }, shatter: { as: 'crockery' }, puff: { as: 'poof' },
  poof: { g: 1.09, d: .3, max: 4, fn: E => { E.noise(.26, 900, 280, .6, { a: .015 }).tone(420, 150, .16, .2); } },
  grow: { g: .52, d: 1.2, max: 2, fn: E => { E.tone(130, 420, .6, .4, { wob: [8, 90], a: .05 }); run(E, 'marimba', [0, 1, 2, 3].map(k => E.note(k, 55)), .12, .35); } },
  shrink: { g: .42, d: 2.3, max: 2, fn: E => { E.tone(840, 230, .6, .35, { wob: [10, 90], a: .03 }); run(E, 'box', [4, 3, 2, 1].map(k => E.note(k, 76)), .12, .35); } },
  freeze: { g: .63, d: .8, max: 2, fn: E => { run(E, 'clink', [66, 62, 69], .06, .3); E.noise(.4, 6000, 3000, .15, { a: .1 }); } },
  photo: { g: .65, d: .2, fn: E => { E.noise(.03, 3500, 2500, .6).noise(.05, 1800, 1200, .5, { at: .09 }).hit('board', 66, .3, .09); } },
  // ---- creatures and bosses
  squeak: { g: .91, d: .2, max: 4, fn: E => { const f = E.r(850, 1250); E.tone(f, f * 1.5, .1, .4, { type: 'triangle' }); } },
  sneeze: { g: .55, d: .6, max: 2, fn: E => { E.goose(240, .28, .2, { bend: [.8, 1.2, 1.5], rough: .1 }).noise(.22, 3000, 900, .6, { at: .33 }).tone(620, 210, .14, .3, { at: .33 }); } },
  growl: { g: .97, d: .6, max: 2, fn: E => { E.goose(78, .5, .6, { rough: .6, mouth: .7 }); } },
  chomp: { g: .72, d: .3, max: 3, fn: E => { E.tone(210, 80, .07, .5).noise(.05, 1600, 700, .5).hit('board', 50, .5, .07); } },
  bite: { as: 'chomp' }, alert: { g: .68, d: .3, max: 2, fn: E => { E.tone(520, 700, .08, .35, { type: 'triangle' }).tone(780, 1000, .12, .35, { type: 'triangle', at: .09 }); } },
  dizzy: { g: .45, d: .8, max: 2, fn: E => { E.tone(700, 520, .7, .4, { wob: [6, 260], a: .04 }); } },
  spin: { g: .81, d: .5, max: 3, fn: E => { E.noise(.45, 600, 1900, .6, { q: 2, a: .12 }).tone(140, 330, .4, .2, { wob: [19, 100] }); } },
  roar: { g: .99, d: 1.2, pri: 1, max: 1, fn: E => { E.goose(70, 1.1, .8, { rough: .7, mouth: .62, bend: [.7, 1.4, .55] }).goose(105, .9, .35, { at: .06, rough: .5, mouth: .9 }).noise(.9, 500, 180, .35, { a: .15 }); } },
  gulp: { g: .44, d: .5, max: 2, fn: E => { E.tone(130, 320, .12, .5).hit('blub', 52, .7, .11); } },
  warn: { g: .56, d: .8, max: 1, fn: E => { E.hit('tin', 74, .5).hit('tin', 74, .5, .13).hit('tin', 74, .5, .26); } },
  bossHit: { g: .64, d: 2.0, pri: 1, max: 2, fn: E => { E.fm(190, 1.41, 4, .5, .5).hit('lid', 56, .4).tone(130, 50, .28, .7).hit('spoons', 60, .4, .03); } },
  bossWake: { g: .75, d: 3, pri: 1, max: 1, jingle: 'boss', fn: () => {} },
  bossDown: { g: .76, d: 1.3, pri: 1, max: 1, jingle: 'bossdown', at: .7, fn: E => { E.tone(160, 32, .9, .8).noise(.8, 1400, 160, .4); clatter(E, 'spoons', 6, .7, .3); clatter(E, 'clink', 6, .9, .25); } },
  // ---- goose and interface
  honk: { g: 1.49, d: 1.4, pri: 1, max: 1, gap: .12, cut: true, fn: talk },
  goose: { as: 'honk' }, talk: { as: 'honk' },
  ui: { g: .55, d: .9, pri: 1, max: 2, ui: true, fn: E => { E.hit('marimba', E.note(1, 72), .6).noise(.02, 3000, 2000, .1); } },
  uiBack: { g: .52, d: .9, pri: 1, max: 2, ui: true, fn: E => { E.hit('marimba', E.note(0, 65), .6).noise(.02, 2000, 1200, .1); } },
  uiMove: { g: .33, d: .1, pri: 1, max: 2, ui: true, fn: E => { E.hit('board', 70, .6); } },
  open: { g: .39, d: 1.0, pri: 1, max: 1, ui: true, fn: E => { E.noise(.16, 900, 2600, .25, { a: .05 }).hit('clink', 58, .3, .05).hit('marimba', E.note(2, 67), .4, .04); } },
  close: { g: .42, d: .3, pri: 1, max: 1, ui: true, fn: E => { E.noise(.14, 2400, 800, .25, { a: .03 }).hit('board', 56, .5, .1); } },
  buy: { g: .41, d: 2.1, pri: 1, max: 1, ui: true, fn: E => { clatter(E, 'clink', 3, .12, .3); run(E, 'celesta', [E.note(1, 76), E.note(3, 76)], .1, .4); } },
  nope: { g: .27, d: .9, pri: 1, max: 1, ui: true, fn: E => { E.hit('marimba', 50, .8).hit('marimba', 49, .8, .12); } },
};
// Looks up a recipe, following aliases. Unknown names give undefined.
export const recipe = n => { const f = Object.hasOwn(FX, n) ? FX[n] : undefined; return f?.as ? FX[f.as] : f; };
