// All sound is synthesised here. No samples, no borrowed tunes.
let ac, master, musicBus, sfxBus, noiseBuf, timer, song = null, step = 0, nextT = 0;
export const vol = { sfx: true, music: true };

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = .5; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = .2; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(schedule, 60); applyVol();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const silent = () => !ac || ac.state !== 'running';
export function applyVol() { if (!ac) return; sfxBus.gain.value = vol.sfx ? .5 : 0; musicBus.gain.value = vol.music ? .2 : 0; }
export function suspend(on) { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }

function tone(f0, f1, dur, type = 'sine', g = .4, when = 0, bus = sfxBus, attack = .004) {
  const t = ac.currentTime + when, o = ac.createOscillator(), a = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + attack); a.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(a).connect(bus); o.start(t); o.stop(t + dur + .02);
}
function hiss(dur, freq, g = .4, q = 1, when = 0, bus = sfxBus) {
  const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(a).connect(bus); s.start(t, Math.random() * .4, dur + .05);
}
const r = (a, b) => a + Math.random() * (b - a);
const S = {
  cast: () => { tone(r(620, 700), 1500, .12, 'triangle', .22); tone(300, 180, .08, 'square', .06); },
  smash: () => { hiss(.16, r(700, 1100), .5); for (let i = 0; i < 4; i++) tone(r(300, 900), r(200, 400), .06, 'triangle', .22, i * .035); },
  bonk: () => { tone(r(210, 250), 90, .14, 'triangle', .5); hiss(.05, 2200, .2); },
  poof: () => { hiss(.28, 500, .5, .6); tone(500, 120, .2, 'sine', .2); },
  jump: () => tone(260, 560, .15, 'sine', .25),
  bounce: () => { tone(160, 900, .3, 'sine', .4); tone(320, 1300, .25, 'triangle', .15, .04); },
  land: () => hiss(.06, 300, .2),
  button: n => tone(880 * 2 ** (Math.min(n || 0, 14) / 12), 880 * 2 ** (Math.min(n || 0, 14) / 12), .09, 'triangle', .14),
  click: () => { tone(r(900, 1300), 500, .035, 'square', .1); hiss(.02, 3000, .15); },
  built: () => [0, 4, 7, 12, 16].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), .3, 'triangle', .22, i * .07)),
  spoon: () => [0, 7, 11, 14, 19].forEach((n, i) => tone(523 * 2 ** (n / 12), 523 * 2 ** (n / 12), .45, 'sine', .22, i * .09)),
  hurt: () => { tone(420, 140, .25, 'sawtooth', .18); hiss(.1, 900, .25); },
  crumble: () => { for (let i = 0; i < 9; i++) tone(r(250, 800), 160, .07, 'triangle', .25, i * .05); tone(300, 60, .6, 'sine', .3); },
  gate: () => { for (let i = 0; i < 6; i++) hiss(.07, 260 + i * 40, .5, 3, i * .09); },
  lift: () => tone(240, 620, .35, 'sine', .22),
  drop: () => { tone(200, 80, .12, 'sine', .4); },
  plate: () => { tone(330, 330, .12, 'square', .1); tone(495, 495, .2, 'square', .1, .1); },
  honk: () => { for (const d of [0, .17]) { tone(r(310, 340), 230, .13, 'sawtooth', .16, d); tone(480, 330, .12, 'square', .07, d); } },
  steam: () => hiss(.35, 2600, .2, .8),
  slam: () => { tone(110, 32, .5, 'sine', .9); hiss(.35, 180, .8, .7); },
  boom: () => { tone(160, 30, .7, 'sine', .9); hiss(.6, 400, .7, .5); },
  chomp: () => { tone(180, 70, .09, 'square', .2); hiss(.05, 1500, .3); },
  win: () => [0, 4, 7, 9, 12, 16, 19, 24].forEach((n, i) => tone(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), .5, 'triangle', .22, i * .11)),
  ui: () => tone(520, 700, .07, 'triangle', .18),
};
const last = {};
export function sfx(name, arg) {
  if (!ac || !vol.sfx || ac.state !== 'running') return;
  if (ac.currentTime - (last[name] || -1) < .03) return; last[name] = ac.currentTime;
  S[name]?.(arg);
}

// A shuffling pizzicato groove: chords + bass are fixed per place, the tune is improvised from the scale.
const SONGS = {
  title:  { bpm: 92,  root: 146.8, prog: [0, 5, 3, 4], dens: .42 },
  yard:   { bpm: 108, root: 146.8, prog: [0, 3, 0, 4, 5, 3, 1, 4], dens: .5 },
  green:  { bpm: 98,  root: 164.8, prog: [0, 1, 3, 1, 5, 4, 3, 1], dens: .45 },
  attic:  { bpm: 120, root: 130.8, prog: [0, 0, 3, 3, 5, 4, 1, 4], dens: .55 },
  boss:   { bpm: 150, root: 110,   prog: [0, 1, 0, 6, 0, 1, 3, 4], dens: .7 },
};
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const deg = (root, d) => root * 2 ** ((DORIAN[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);
let tune = 7, motif = [];
export function music(name) { if (song === SONGS[name]) return; song = SONGS[name] || null; step = 0; motif = []; if (ac) nextT = ac.currentTime + .1; }
function schedule() {
  if (!song || !ac || ac.state !== 'running' || !vol.music) { if (ac) nextT = ac.currentTime + .1; return; }
  if (nextT < ac.currentTime - .3) nextT = ac.currentTime + .05;
  while (nextT < ac.currentTime + .18) {
    const w = nextT - ac.currentTime, s8 = 30 / song.bpm, i = step % 8, bar = Math.floor(step / 8), ch = song.prog[bar % song.prog.length];
    const pluck = (f, g, d, type = 'triangle') => tone(f, f * .995, d, type, g, Math.max(0, w), musicBus);
    if (i === 0 || i === 3 || i === 6) pluck(deg(song.root / 2, ch + (i === 6 ? 4 : 0)), .75, .32, 'sine');
    if (i % 4 === 2) { pluck(deg(song.root, ch + 2), .2, .16); pluck(deg(song.root, ch + 4), .2, .16); }
    if (i % 2 === 1) hiss(.03, 5200, .1, 1, Math.max(0, w), musicBus);
    // Phrases repeat every other bar so the improvisation sounds composed.
    const slot = step % 32;
    if (bar % 4 < 2) { motif[slot] = Math.random() < song.dens ? (tune = Math.max(5, Math.min(15, tune + Math.round(r(-2.4, 2.4))))) : null; }
    const n = bar % 4 < 2 ? motif[slot] : motif[slot - 16];
    if (n != null) pluck(deg(song.root, i % 4 === 0 ? ch + 7 + [0, 2, 4][n % 3] : n), .34, .3);
    nextT += i % 2 === 0 ? s8 * 1.14 : s8 * .86; step++;
  }
}
