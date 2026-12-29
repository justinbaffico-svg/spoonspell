// Sound for the whole game, all of it worked out at run time: see audio/ for the parts.
//   songs.js the score   theory.js text to notes   instruments.js the band   effects.js, loops.js noises   graph.js mixing desk   player.js sequencer
// Nothing is created until the first key press or click. Every call here is safe before that, and safe with unknown names.
import { makeGraph, SPACES, LOUD } from './audio/graph.js';
import { Player } from './audio/player.js';
import { song } from './audio/songs.js';
import { wanted } from './audio/instruments.js';
import { Bench, recipe } from './audio/effects.js';
import { makeLoop } from './audio/loops.js';

export const vol = { sfx: 1, music: 1, voice: 1 };
const AHEAD = .3, clamp = v => Math.max(0, Math.min(1, +v || 0));
let G = null, now = null, wish = null, ticket = 0, space = 'open', heat = 0, crowd = 0, hub = 1; const why = { paused: false, hidden: false };
const live = [], loops = new Set(), ear = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, fx: 0, fy: 0, fz: -1, set: false };
const curve = v => clamp(v) ** 1.5; // sliders feel even when loudness rises faster than the number
const quiet = () => why.paused || why.hidden;

// ---- switching on and off -----------------------------------------------------------------------
// Call from a click, tap or key. Later calls only wake a sleeping context.
export function unlockAudio() {
  if (!G) { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; try { G = makeGraph(new AC({ latencyHint: 'interactive' })); } catch { return; } G.space(space, .01); applyVol(); for (const l of loops) l.begin(); if (wish) begin(wish); setInterval(tick, 60); }
  settle();
}
export const sounding = () => G?.ctx.state === 'running';
function settle() { if (!G) return; const c = G.ctx, off = quiet(); if (off && c.state === 'running') c.suspend().catch(() => {}); else if (!off && c.state !== 'running') c.resume().catch(() => {}); }
export function applyVol() { if (!G) return; const t = G.ctx.currentTime; G.sfx.gain.setTargetAtTime(LOUD.sfx * curve(vol.sfx), t, .03); G.voice.gain.setTargetAtTime(1.15 * curve(vol.voice), t, .03); G.music.gain.setTargetAtTime(LOUD.music * curve(vol.music), t, .03); }
// Everything stops dead while the game is paused, and picks up on the same note.
export function suspendAudio(on) { why.paused = !!on; settle(); }
if (globalThis.document) { // the first gesture anywhere wakes the band; a hidden page sends it for tea
  const wake = () => { if (!G || (G.ctx.state !== 'running' && !quiet())) unlockAudio(); }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { why.hidden = document.hidden; settle(); }); why.hidden = document.hidden;
}
function tick() { if (!G || G.ctx.state !== 'running') return; now?.schedule(G.ctx.currentTime + AHEAD); for (const p of extra) { p.schedule(G.ctx.currentTime + AHEAD); if (p.ended) { p.free(); extra.delete(p); } } sweep(); }

// ---- music --------------------------------------------------------------------------------------
const ALIAS = { space: 'breakfast', playground: 'breakfast', kraken: 'boss', toasterrible: 'boss', biggravy: 'final' };
// Crossfades to a song; music(null) fades to silence. Asking for the current song changes nothing.
export function music(name, { fade = 1.4 } = {}) { name = ALIAS[name] || name || null; if (name && !song(name)) name = null; if (name === wish) return; wish = name; if (G) begin(name, fade); }
// Instruments a song needs are built a few at a time so that no frame is held up; then it starts.
function begin(name, fade = .4) {
  const id = ++ticket, old = now; if (!name) { now = null; old?.stop(fade); return; } const s = song(name), jobs = wanted(G.ctx, s);
  const go = () => { if (id !== ticket) return; const t = performance.now(); while (jobs.length && performance.now() - t < 2.5) jobs.pop()(); if (jobs.length) return void setTimeout(go, 6); old?.stop(fade); now = new Player(G, s, { at: G.ctx.currentTime + (old ? .15 : .06), fade: old ? fade * .6 : .05 }); now.mix(mood(), hub, 0); }; go();
}
const TENSE = { boss: .55, final: .45 }; // these are never calm
const mood = () => Math.max(heat, crowd, TENSE[now?.song.name] || 0), remix = () => now?.mix(mood(), hub, 1.2);
// How tense a fight is, 0..1: drums, brass and timpani join in. Scripts and bosses set this.
export function intensity(k) { heat = clamp(k); remix(); }
// The game reports how many foes are close by; it never lowers what intensity() asked for.
export function danger(n) { const k = Math.min(.75, n * .22); if (Math.abs(k - crowd) > .01) { crowd = k; remix(); } }
// How much of the school is back, 0..1. The hub's band grows with it.
export function setHubProgress(k) { hub = clamp(k); remix(); }
// Turns the music down to k for a while.
export function duck(k = .3, secs = 1) { if (!G) return; const g = G.duck.gain, t = G.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(clamp(k), t, .05); g.setTargetAtTime(1, t + secs, .35); }
// Recorded speech (see voice.js). `still` says whether the line is still wanted once it has been decoded.
let mouth = null;
export function playSpeech(data, secs, still = () => true) { if (!G || !vol.voice) return; G.ctx.decodeAudioData(data).then(buf => { if (!still() || quiet()) return; stopSpeech(); const s = G.ctx.createBufferSource(), g = G.ctx.createGain(); s.buffer = buf; s.connect(g).connect(G.voice); s.start(); mouth = { s, g }; s.onended = () => { if (mouth?.s === s) mouth = null; g.disconnect(); }; duck(.42, buf.duration); }).catch(() => {}); }
export function stopSpeech() { if (!mouth) return; const { s, g } = mouth, t = G.ctx.currentTime; mouth = null; g.gain.setTargetAtTime(0, t, .03); s.stop(t + .15); }
// A composed flourish: ladle win tool boss bossdown unlock faint. It is an effect, so it plays even with music off.
const extra = new Set();
export function stinger(name, delay = 0) { const s = song('jingle:' + name); if (!s || !G || G.ctx.state !== 'running') return; for (const p of extra) p.stop(.2); extra.clear(); duck(.12, delay + s.len * .92); const p = new Player(G, s, { at: G.ctx.currentTime + .03 + delay, loop: false, out: G.sfx }); p.mix(1, 1, 0); p.schedule(G.ctx.currentTime + AHEAD); extra.add(p); }
export function setSpace(name) { if (!Object.hasOwn(SPACES, name)) return; space = name; G?.space(name); }
const ROOMS = { hub: 'hall', stairs: 'hall', spin: 'drum', soup: 'pot', pantry: 'hall' };
// Called once when a level begins: resets the mood and picks the room. A level may set `space` itself.
export function enterLevel(level, save) { heat = crowd = 0; stopLoops(); setSpace(level.space || ROOMS[level.id] || 'open'); setHubProgress(level.hub ? Object.values(save.levels || {}).flat().filter(Boolean).length / 24 : 1); }

// ---- where sounds come from ---------------------------------------------------------------------
// Where the ears are: position, heading and up, all world vectors. Called every step; copies, never keeps.
export function listener(p, f, u) { const e = ear; e.x = p.x; e.y = p.y; e.z = p.z; e.fx = f.x; e.fy = f.y; e.fz = f.z; e.rx = f.y * u.z - f.z * u.y; e.ry = f.z * u.x - f.x * u.z; e.rz = f.x * u.y - f.y * u.x; e.set = true; for (const l of loops) if (l.pos) l.place(); }
const spot = { gain: 1, pan: 0, far: 0 }; // reused answer
function locate(pos) {
  spot.gain = 1; spot.pan = 0; spot.far = 0; if (!pos || pos.x === undefined || !ear.set) return spot; const x = pos.x - ear.x, y = pos.y - ear.y, z = pos.z - ear.z, d = Math.hypot(x, y, z) || .001; if (!(d < 1e6)) return spot;
  // The camera hangs about nine metres behind the hero, so anything within ten counts as here.
  const past = Math.max(0, d - 10), side = (x * ear.rx + y * ear.ry + z * ear.rz) / d, ahead = (x * ear.fx + y * ear.fy + z * ear.fz) / d; spot.gain = 1 / (1 + (past / 11) ** 1.6) * (ahead < -.2 ? .8 : 1); spot.pan = side * Math.min(1, d / 7) * .8; spot.far = past; return spot;
}

// ---- effects ------------------------------------------------------------------------------------
const CROWD = 26, last = {}, streak = { n: 0, t: -9 };
function sweep() { const t = G.ctx.currentTime; for (let i = live.length - 1; i >= 0; i--) if (live[i].end < t) { live[i].out.disconnect(); live[i].tail?.disconnect(); live.splice(i, 1); } }
function hush(v) { const t = G.ctx.currentTime; v.out.gain.cancelScheduledValues(t); v.out.gain.setTargetAtTime(0, t, .02); v.end = Math.min(v.end, t + .1); }
// Plays an effect. pos: world Vector3 or nothing for "at the hero". arg: extra detail (honk takes { text, who }).
export function sfx(name, pos, arg) {
  const R = recipe(name); if (!R) return; if (!G || vol.sfx <= 0) return; if (G.ctx.state !== 'running' || quiet()) { if (R.ui) uiSound(R, arg); return; }
  const t = G.ctx.currentTime, key = R.fn; if (t - (last[name] ?? -9) < (R.gap ?? .03)) return; const at = locate(pos); if (at.gain < .03 && !R.pri) return; sweep();
  let same = 0, oldest = null; for (const v of live) if (v.key === key) { same++; oldest ||= v; } if (R.cut && oldest) { hush(oldest); same = 0; } else if (same >= (R.max ?? 4)) { if (!R.pri) return; hush(oldest); }
  if (live.length >= CROWD) { if (!R.pri) return; const v = live.find(v => !v.pri); if (v) hush(v); } last[name] = t;
  if (R === recipe('button')) { streak.n = t - streak.t < .9 ? streak.n + 1 : 0; streak.t = t; arg = streak.n; }
  try { live.push(sound(G, R, { gain: at.gain / Math.sqrt(1 + same * .5 + live.length * .04), pan: at.pan, far: at.far, arg, chord: now?.chord() })); } catch (e) { console.warn('sound ' + name, e); }
  if (R.jingle) stinger(R.jingle, R.at || 0); else if (name === 'honk' && arg) duck(.55, 1);
}
// Builds one effect on a desk. The tests call this too, on an offline desk.
export function sound(graph, R, { gain = 1, pan = 0, far = 0, arg, chord, at = graph.ctx.currentTime + .004, rnd } = {}) {
  const c = graph.ctx, out = c.createGain(); out.gain.value = R.g * gain * 1.25; let tail = out; if (far > 14) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 9000 - far * 130); tail.connect(f); tail = f; } if (Math.abs(pan) > .02) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); tail.connect(p); tail = p; } tail.connect(graph.sfx);
  const E = new Bench(graph, out, at, chord, rnd); R.fn(E, arg); return { out, tail: tail === out ? null : tail, end: E.end, key: R.fn, pri: R.pri };
}
// Menu clicks must work while the world is asleep, so they get a tiny context of their own.
let U = null, nap = 0;
function uiSound(R, arg) { if (why.hidden) return; try { if (!U) U = makeGraph(new (globalThis.AudioContext || globalThis.webkitAudioContext)()); U.sfx.gain.value = LOUD.sfx * curve(vol.sfx); clearTimeout(nap); nap = setTimeout(() => U.ctx.suspend().catch(() => {}), 1500); U.ctx.resume().then(() => sound(U, R, { arg })).catch(() => {}); } catch { /* no second context here: stay silent */ } }

// ---- loops --------------------------------------------------------------------------------------
// loop('roll') -> { set(volume 0..1, pitch 1 = normal, pos), stop() }. Starts silent; call set() as often as you like.
class Loop {
  constructor(name, pos) { this.name = name; this.v = 0; this.p = 1; this.pos = pos || null; this.node = null; loops.add(this); if (G) this.begin(); }
  begin() { if (this.node || !loops.has(this)) return; const c = G.ctx; this.g = c.createGain(); this.g.gain.value = 0; this.pan = c.createStereoPanner(); this.node = makeLoop(G, this.name, this.g); if (!this.node) { loops.delete(this); return; } this.g.connect(this.pan).connect(G.sfx); this.node.pitch(this.p); this.place(); }
  place() { if (!this.node) return; const s = locate(this.pos), v = this.v * s.gain * .5, t = G.ctx.currentTime; if (Math.abs(v - (this.was ?? -1)) > .004) { this.was = v; this.g.gain.setTargetAtTime(v, t, .05); } if (Math.abs(s.pan - (this.side ?? 9)) > .02) { this.side = s.pan; this.pan.pan.setTargetAtTime(s.pan, t, .05); } }
  set(v, p = 1, pos) { this.v = Number.isFinite(v) ? Math.max(0, Math.min(1.5, v)) : 0; if (pos) this.pos = pos; if (Number.isFinite(p) && Math.abs(p - this.p) > .01) { this.p = Math.max(.1, Math.min(5, p)); this.node?.pitch(this.p); } this.place(); return this; }
  stop() { if (!loops.delete(this) || !this.node) return; const { node, g, pan } = this; this.node = null; g.gain.setTargetAtTime(0, G.ctx.currentTime, .06); setTimeout(() => { node.stop(); g.disconnect(); pan.disconnect(); }, 400); }
}
export function loop(name, pos) { return new Loop(name, pos); }
export function stopLoops() { for (const l of [...loops]) l.stop(); }
// For tests and curious people: what the sound engine is doing.
export function audioInfo() { return { state: G?.ctx.state ?? 'locked', song: wish, playing: now?.song.name ?? null, voices: live.length, loops: loops.size, space, heat: mood(), hub }; }
