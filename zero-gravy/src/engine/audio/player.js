// Plays a compiled song into the desk. schedule(until) may be called every few milliseconds (live) or
// once for the whole length (tests); the notes come out the same.
import { isStruck, strike, blow, body } from './instruments.js';
const near = (x, [a, b]) => Math.max(0, Math.min(1, (x - a) / (b - a)));
export class Player {
  constructor(graph, song, { at = graph.ctx.currentTime + .05, loop = true, fade = 0, out = null } = {}) {
    const ctx = graph.ctx; this.graph = graph; this.ctx = ctx; this.song = song; this.t0 = at; this.loop = loop; this.i = 0; this.round = 0; this.done = false; this.until = 0;
    this.out = ctx.createGain(); this.wet = ctx.createGain(); this.out.connect(out || graph.duck); this.wet.connect(out ? out : graph.wet); for (const g of [this.out, this.wet]) { g.gain.setValueAtTime(fade ? 0 : song.gain, at); if (fade) g.gain.linearRampToValueAtTime(song.gain, at + fade); }
    if (out) this.wet.gain.value = 0; // jingles over the top stay dry; the room is added by the effect bus
    this.strips = song.parts.map(p => { const g = ctx.createGain(), pan = ctx.createStereoPanner(), send = ctx.createGain(); pan.pan.value = p.pan; send.gain.value = p.rev; g.connect(pan).connect(this.out); pan.connect(send).connect(this.wet); return { g, p, struck: isStruck(p.i.replace('back:', '')), body: body(ctx, p.i, g), level: -1 }; }); this.mix(0, 1, 0);
  }
  // heat 0..1 is how dangerous things are, hub 0..1 how much of the school is back. A part with heat: [a, b] fades in between a and b; `less` fades out.
  mix(heat, hub, glide = .5) { const t = this.ctx.currentTime; for (const s of this.strips) { const p = s.p, k = p.g * (p.heat ? near(heat, p.heat) : 1) * (p.less ? 1 - near(heat, p.less) * .75 : 1) * (p.hub ? near(hub, p.hub) : 1); if (Math.abs(k - s.level) < 1e-4) continue; s.level = k; if (glide) s.g.gain.setTargetAtTime(k, t, glide / 2); else s.g.gain.setValueAtTime(k, t); } }
  // Queues every note that starts before `until` (context time).
  schedule(until) {
    const ev = this.song.events, now = this.ctx.currentTime; while (!this.done) {
      if (this.i >= ev.length) { if (!this.loop) { this.done = true; break; } this.i = 0; this.round++; } const e = ev[this.i]; let t = this.t0 + this.round * this.song.len + e.t; if (t > until) break; if (t < now - .02) { this.t0 += now + .03 - t; t = now + .03; } // the page stalled: wait for it instead of rushing
      this.i++; const s = this.strips[e.p]; if (s.level < .002) continue; t = Math.max(t, now); this.until = Math.max(this.until, s.struck ? strike(this.ctx, s.body.in, s.p.i, e.m, t, e.d, e.v) : blow(this.ctx, s.body, s.p.i, e.m, t, e.d, e.v));
    }
  }
  get ended() { return this.done && this.ctx.currentTime > this.until + .1; }
  // The chord sounding now, so chimes and buttons can agree with the band.
  chord() { const t = (this.ctx.currentTime - this.t0) % this.song.len, c = this.song.chords; let i = 0; while (i < c.length - 1 && c[i + 1].t <= t) i++; return c[i]; }
  // Fades out and lets go. Notes already queued die with the fader.
  stop(secs = 1) { this.done = true; const t = this.ctx.currentTime; for (const g of [this.out, this.wet]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, secs / 4); } setTimeout(() => this.free(), secs * 1500 + 300); }
  free() { for (const s of this.strips) { s.body.stop(); s.g.disconnect(); } this.out.disconnect(); this.wet.disconnect(); }
}
