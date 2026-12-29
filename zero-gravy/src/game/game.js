// Ties everything together: level lifecycle, the actor list, strikes, pickups and the main step.
import * as THREE from '../../vendor/three.module.min.js';
import { View } from '../engine/render.js';
import { Space } from '../engine/space.js';
import { Rig } from '../engine/camera.js';
import { Fx } from '../engine/fx.js';
import { poll, rumble } from '../engine/input.js';
import { sfx, music, listener, danger, enterLevel, vol } from '../engine/audio.js';
import { voiced } from '../engine/voice.js';
import { Player } from './player.js';
import { Builder } from './builder.js';
import { Buttons, Checkpoint } from './things.js';
import { ENEMIES } from './enemies/index.js';
import { Goose } from './goose.js';
import { loadLevel } from '../levels/index.js';
const V = () => new THREE.Vector3(), a = V(), b = V();

export class Game {
  constructor(canvas, ui, save) { this.ui = ui; this.save = save; this.view = new View(canvas); this.scene = this.view.scene; this.cam = new Rig(this.view.cam); this.fx = new Fx(this.scene); this.listeners = {}; this.mode = 'idle'; this.time = 0; this.frozen = 0; this.buttons = 0; this.actors = []; this.slow = 1; this.fixed = new Set(this.scene.children); /* what belongs to every level */ }
  // ---- events: emit('jump'), on('jump', fn). Every event also plays the sound of the same name.
  on(name, fn) { (this.listeners[name] ||= []).push(fn); }
  emit(name, pos, data) { sfx(name, pos, data); for (const f of this.listeners[name] || []) f(pos, data); }
  say(text, who = 'goose') { this.ui.say(text, who); if (!voiced(text) || !vol.voice) this.emit('honk', null, { text, who }); }
  prompt(text, from) { this.wanted = text; }
  freeze(t) { this.frozen = Math.max(this.frozen, t); }
  // ---- level lifecycle ---------------------------------------------------
  // Frees graphics memory held by everything in the level. Safe even for shared shapes: they upload again if reused.
  freeGraphics() { const drop = m => { for (const k of ['map', 'normalMap', 'emissiveMap', 'alphaMap']) m[k]?.dispose(); }; this.scene.traverse(o => { o.geometry?.dispose(); if (Array.isArray(o.material)) o.material.forEach(drop); else if (o.material) drop(o.material); }); }
  clear() { this.freeGraphics(); this.p?.tools.clear(); this.p?.model.root.removeFromParent(); this.p?.model.dispose?.(); this.goose?.remove(); this.goose = null; for (const o of this.actors) if (!o.dead) o.remove(); this.actors = []; this.space?.portals?.dispose(); this.space?.dispose(); this.fx.clear(); for (const o of [...this.scene.children]) if (!this.fixed.has(o) && !o.userData.keep) o.removeFromParent(); /* whatever a level put straight into the scene would otherwise hang in the sky of the next one */ if (this.coins) { this.coins.m.removeFromParent(); this.coins.m.dispose(); } this.space = null; this.p = null; }
  // Loads and enters a level. from: id of the level we came from (the hub uses it to place the hero).
  // check: the flag to carry on from, counting from 1 (see resume).
  async start(id, from = null, check = 0) { const ticket = this.ticket = (this.ticket || 0) + 1, L = await loadLevel(id); if (ticket === this.ticket) return this.enter(L, from, check); }
  enter(L, from, check) {
    this.clear(); this.level = L; this.from = from; this.space = new Space(this.scene); this.zones = []; this.views = []; this.ticks = []; this.timers = []; this.listeners = {}; this.coins = new Buttons(this); this.view.setLook(L.look); this.buttons = 0; this.levelTime = 0; this.over = false; this.slow = 1; this.startAt = { pos: [0, 0, 0], fwd: [0, 0, 1] };
    const B = this.build = new Builder(this); L.build(B); this.space.finish(); const s = B.spot(this.startAt.pos, .1), f = new THREE.Vector3(...this.startAt.fwd); this.p = new Player(this, { pos: s.pos }); this.p.face(f, 1); this.p.setCheck(s.pos, this.p.fwd); this.p.look.identity(); for (const make of B.later) make(); this.goose = new Goose(this); this.cam.reset(); this.frozen = 0; this.cam.calm = this.save.opts.calm; this.cam.snap(this.p); this.mode = 'play'; enterLevel(L, this.save); music(L.song || 'space'); this.ui.start(this); L.begin?.(this); this.step(1 / 60); if (check && L.resume) this.resume(check); return L;
  }
  // ---- picking up where somebody left off ----
  get flags() { return this.actors.filter(o => o.constructor === Checkpoint); }
  // A flag was touched: remember which, so the next visit can begin there.
  reached(flag) { if (!this.level.resume) return; this.save.check = this.flags.indexOf(flag) + 1; this.ui.store(); }
  // Stands the hero at that flag. Only for levels marked `resume` in levels/index.js: in the others the world itself changes on the
  // way (streets fold, pots nest), so they begin at the beginning. tests/resume.mjs checks every flag of every level that has it.
  // resume: { 7: 6 } would send somebody who left at flag 7 back to flag 6.
  resume(n) { const c = this.flags[(this.level.resume?.[n] ?? n) - 1]; if (!c) return; this.cam.cut(null); c.touch(this.p); this.save.check = n; this.p.respawn(true); }
  had(i) { return !!this.save.levels[this.level.id]?.[i]; }
  add(actor) { this.actors.push(actor); return actor; }
  spawn(type, pos, o = {}) { let E = ENEMIES[type]; if (!E) { console.warn('unknown enemy ' + type); E = ENEMIES.bunny; } return this.add(new E(this, { ...o, pos: pos.isVector3 ? pos : new THREE.Vector3(...pos) })); }
  after(t, fn) { this.timers.push({ t, fn }); }
  gain(n, pos, chain) { this.buttons += n; this.save.buttons += n; this.emit('button', pos, chain); this.ui.buttons(this); }
  spill(pos, up, n) { this.coins.spill(pos, up, n); }
  // Level flags that last between visits, e.g. G.flag('gateOpen', true).
  flag(k, v) { const f = this.save.flags ||= {}, id = this.level.id + '.' + k; if (v !== undefined) { f[id] = v; this.ui.store(); } return f[id]; }
  ladle(l) { const got = (this.save.levels[this.level.id] ||= [false, false, false]); const fresh = !got[l.index]; got[l.index] = true; this.ui.store(); this.emit('ladle'); rumble(.6, .9, 500); this.fx.burst(l.heart(a), { n: 90, speed: 11, size: .7 }); this.ui.ladle(this, l.index, fresh); if (l.index === 0) this.win(); }
  win() { if (this.over) return; this.over = true; this.p.mode = 'hold'; this.emit('win'); const end = () => { this.mode = 'end'; this.ui.won(this); }; if (this.level.ending) this.level.ending(this, end); else this.after(2.6, end); } // a level may export ending(G, done) to put a show on first
  // Hits everything within r of a point. One target only if `first`. Returns how many felt it.
  strike(info, first = false) { let n = 0; for (const o of [...this.actors]) { if (o.dead || o === info.from) continue; if (o.heart(b).distanceTo(info.at) > info.r + o.r) continue; if (o.hit(info)) { n++; if (first) break; } } return n; }
  // Tells the band how many foes are close, four times a second.
  hearFoes(dt) { if ((this.foeT = (this.foeT ?? 0) - dt) > 0) return; this.foeT = .25; let n = 0; for (const o of this.actors) if (o.foe && !o.dead && o.pos.distanceTo(this.p.pos) < 13) n++; danger(n); }
  // ---- simulation. dt varies with the display, so all motion must scale with it.
  step(dt) {
    if (this.mode !== 'play') return; if (this.frozen > 0) { this.frozen -= dt; return; } poll(dt); const wdt = dt * this.slow, p = this.p; this.time += wdt; this.levelTime += wdt; this.wanted = null;
    this.space.step(wdt); for (const f of this.ticks) f(wdt, this.time); for (let i = this.timers.length - 1; i >= 0; i--) if ((this.timers[i].t -= wdt) <= 0) this.timers.splice(i, 1)[0].fn(); p.update(wdt); const heart = p.heart(V());
    for (const o of this.actors) { if (o.dead) continue; o.update(wdt); if (!o.dead && !p.dead && p.mode !== 'fly' && o.heart(a).distanceTo(heart) < o.r + .7) o.touch(p); } if (this.actors.some(o => o.dead)) this.actors = this.actors.filter(o => !o.dead); this.goose.update(wdt, this);
    for (const z of this.zones) { if (z.done) continue; if (z.l) z.p.copy(z.l).applyMatrix4(z.body.group.matrixWorld); const inside = p.pos.distanceTo(z.p) < z.r && !p.dead; if (inside && !z.in) { z.fn(this); if (!z.again) z.done = true; } z.in = inside; }
    let view = null; for (const v of this.views) { a.copy(p.pos).applyMatrix4(v.m); if (v.shape.d(a.x, a.y, a.z) < 0) view = v.o; } this.cam.zone = view;
    this.coins.update(wdt); this.fx.update(wdt); this.cam.update(dt, p, this); listener(this.cam.cam.position, this.cam.f, this.cam.up); this.hearFoes(dt); this.view.follow(p, this.cam, dt); this.ui.tick(this, dt);
  }
  frame(ms) { const dt = Math.min(.1, (ms - (this.last ?? ms)) / 1000); this.last = ms; if (!this.manual && dt > 0) { const n = Math.ceil(dt / (1 / 50)); for (let i = 0; i < n; i++) this.step(dt / n); } if (this.space) { this.fx.mat.uniforms.h.value = this.view.pxH; this.view.render(); } }
}
