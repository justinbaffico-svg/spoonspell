// Starts everything and decides what is on the screen: title, playing, paused, photo mode, results.
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';
import { Menus, padName } from './ui/menus.js';
import { Stage } from './ui/stage.js';
import { Photo, download } from './ui/photo.js';
import { Save, fresh, ladles, TOOLS } from './ui/save.js';
import { padGlyph } from './ui/glyphs.js';
import * as sense from './ui/dualsense.js';
import { initInput, pollMenu, input, prefs, lock, unlock, release, rumble, activePad, isSony, onPad, HAND } from './engine/input.js';
import { initTouch, resetTouch } from './engine/touch.js';
import { toCode, toLink, fromCode, headOf } from './ui/code.js';
import { loadVoices } from './engine/voice.js';
import { vol, applyVol, unlockAudio, suspendAudio, sounding, sfx, music } from './engine/audio.js';
import { LEVELS } from './levels/index.js';

const $ = s => document.querySelector(s), Q = new URLSearchParams(location.search), TEST = Q.has('test'), JUMP = Q.get('level'), body = document.body, wait = ms => new Promise(ok => setTimeout(ok, ms));
// Safari on an iPhone or iPad (new iPads say they are Macs). Once on the Home Screen it runs without the browser around it.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (HAND && /Mac/.test(navigator.platform)), ALONE = !!navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const NOTES = ['Stirring anticlockwise, to be safe', 'Asking which way is down', 'Unfolding the next bit of school', 'Skimming the lumps off the stars', 'Reheating the scenery', 'Finding a clean spoon', 'Telling the goose. The goose already knew'];

// iPhones start a Home Screen app at the address in the manifest, which would leave the tray behind. Without one they use the page's own address.
if (IOS) document.querySelector('link[rel=manifest]')?.remove();

class App {
  constructor(canvas) {
    this.canvas = canvas; this.keeper = new Save(); this.save = this.keeper.live; this.plain = TEST && !!JUMP && !Q.has('card'); // plain: straight into a level, with no curtain or title card in the way of tests
    if (JUMP) this.visit(JUMP); this.ui = new UI(this.save, this.keeper); this.ui.app = this; this.G = new Game(canvas, this.ui, this.save); this.wrapStart();
    initInput(canvas, { playing: () => this.G.mode === 'play' || this.photos?.on, pause: why => this.onPause(why), device: () => this.onDevice(), pad: (g, on, mine) => this.onPad(g, on, mine), refused: no => { if (no && !input.bot) this.ui.toast('This browser kept hold of the mouse. Hold a button and drag to look around, or use the arrow keys.', '', 7); }, zoom: d => (this.photos?.on ? this.photos.zoom(d) : this.G.cam.zoomBy(d)) });
    initTouch(canvas, { playing: () => this.G.mode === 'play' || this.photos?.on, pause: () => this.onPause('touch'), zoom: d => (this.photos?.on ? this.photos.zoom(d * 14) : this.G.cam.zoomBy(d)) });
    this.tip = IOS && !ALONE ? 'For the whole screen: Share, then Add to Home Screen. Your tray goes too.' : ''; this.canShare = HAND && !!navigator.share;
    this.menus = new Menus(this); this.photos = new Photo(this); this.applyOpts(); this.listen(); this.onDevice(); this.keeper.onFail = () => this.ui.toast('This browser will not keep saved games. Save your tray to a file before you leave.', '', 8);
  }
  // Opening with ?level=<id> is for looking around: it lends the utensils won by then and leaves saved games alone.
  visit(id) { this.keeper.memory = true; this.keeper.slot = -1; this.keeper.fill({ ...fresh(), tools: TOOLS.slice(0, { hub: 0, breakfast: 0, quad: 0, stairs: 1, spin: 2, soup: 3, playground: 4 }[id] ?? 4) }); }
  get stage() { return this.stage_ ||= new Stage(this.G.view); }

  // ---- moving between places -----------------------------------------------------
  // Doors, menus and results all call G.start. This puts the curtain round it and catches levels that will not load.
  wrapStart() {
    const G = this.G, raw = G.start.bind(G); let last = 0;
    G.start = async (id, from = null, check = 0) => {
      const mine = ++last; G.mode = 'load'; release(); this.menus?.clear(); this.photos && (this.photos.on = false); if (!this.plain) await this.curtain(true);
      try { const L = await raw(id, from, check); if (mine === last) { this.stage_?.hide(L?.look); suspendAudio(false); body.classList.add('playing'); if (document.hidden && !TEST) this.pause(); this.awake(true); } return L; }
      catch (e) { console.error(e); if (mine === last) this.failed(id, from); }
      finally { if (mine === last && !this.plain) this.curtain(false); }
    };
  }
  async curtain(shut) { const c = $('#curtain'); if (shut) c.querySelector('p').textContent = NOTES[Math.random() * NOTES.length | 0]; c.classList.toggle('shut', shut); if (shut) await wait(TEST ? 20 : 520); }
  go(id, from = null, check = 0) { this.steer(); return this.G.start(id, from, check); }
  play() { this.go(this.save.last || 'hub', null, this.save.check); }
  playSlot(i) { this.keeper.use(i); this.play(); }
  newGame(i) { if (i < 0) return this.menus.open('slots'); this.keeper.use(i); this.menus.open('wardrobe', { fresh: true }); }
  setOff() { this.go('hub'); }
  // Borrow the mouse. Only works straight after a click or key press, which is when this is called.
  steer() { unlockAudio(); if (input.device === 'keys' && !input.bot) lock(); }
  title() { this.keeper.store(); this.carry(); this.awake(false); this.quietClear(); unlock(); suspendAudio(false); music('title'); this.menus.reset('title'); }
  quietClear() { this.G.ticket = (this.G.ticket || 0) + 1; /* a level still loading must not start behind the title */ try { this.G.clear(); } catch (e) { console.warn(e); } this.G.mode = 'title'; this.ui.clear(); this.ui.visible(false); body.classList.remove('playing'); }
  failed(id, from) {
    const name = LEVELS.find(l => l.id === id)?.name || id; this.quietClear(); unlock(); const acts = [['retry', 'Try again', () => this.go(id, from)], ['title', 'Back to the title', () => this.title()]]; if (id !== 'hub') acts.unshift(['hub', 'Back to the Refectory', () => this.go('hub')]);
    this.menus.reset('oops', { title: 'That dish is off', text: `${name} did not load. Your ladles and buttons are safe. If it keeps happening, check the connection and load the page again.`, acts });
  }
  won(G, run) {
    const L = G.level, s = this.save, best = s.best ||= {}, b = best[L.id] || { time: 0, buttons: 0 }, time = Math.floor(G.levelTime), bestTime = b.time > 0 && time < b.time, bestButtons = b.buttons > 0 && G.buttons > b.buttons; best[L.id] = { time: b.time ? Math.min(b.time, time) : time, buttons: Math.max(b.buttons, G.buttons) };
    this.keeper.store(); this.carry(); unlock(); release(); body.classList.remove('playing'); this.menus.reset('results', { level: L, time, buttons: G.buttons, bestTime, bestButtons, fresh: run.fresh });
  }
  entered(L) { document.title = L.hub ? 'Spoonspell: Zero Gravy' : `${L.name} · Zero Gravy`; sense.levelColour(L.look?.rim || L.look?.sky?.[2] || '#8f7bff'); this.still = 0; }

  // ---- pausing -------------------------------------------------------------------
  onPause(why) { if (this.photos?.on) return this.photos.close(); if (this.G.mode === 'play') this.pause(); else if (this.G.mode === 'pause' && why === 'pad' && !this.menus.waiting) this.resume(); }
  pause(notice) { if (this.G.mode !== 'play') return; this.G.mode = 'pause'; release(); unlock(); suspendAudio(true); this.keeper.store(); this.carry(); this.awake(false); resetTouch(); body.classList.remove('playing'); this.menus.reset('pause', { notice }); sfx('open'); }
  stall() { if (this.G.mode !== 'play') return; this.pause(); this.menus.reset('wardrobe', { tab: 'hats', stall: true }); }
  resume() { if (this.G.mode !== 'pause') return; sfx('uiBack'); this.menus.clear(); this.stage_?.hide(this.G.level.look); release(); suspendAudio(false); this.G.mode = 'play'; body.classList.add('playing'); this.steer(); this.awake(true); this.still = 0; }
  photo() { const m = this.G.mode; if (m !== 'play' && m !== 'pause') return; this.menus.clear(); this.stage_?.hide(this.G.level.look); body.classList.remove('playing'); this.ui.visible(false); this.photos.open(); }
  afterPhoto(was) { if (was === 'play') { this.ui.visible(true); body.classList.add('playing'); this.steer(); } else { unlock(); this.menus.reset('pause'); } }
  // The menus report every change so the right scene is behind them.
  menuChanged(name, view) {
    const G = this.G; if (name === null) { if (G.mode !== 'title') this.ui.visible(true); return; } this.ui.visible(false); const inLevel = G.space && G.p && G.mode !== 'title'; body.classList.toggle('staged', !!view.stage || !inLevel);
    if (view.stage) { this.stage.dress(this.save.hero, this.save.hat); this.stage.show('wardrobe'); } else if (!inLevel) { this.stage.dress(this.save.hero, this.save.hat); this.stage.show('title'); this.stage.signOn = name === 'title'; } else this.stage_?.hide(G.level.look);
  }

  // ---- devices -------------------------------------------------------------------
  onDevice() { this.ui?.device(); this.menus?.hints(); body.classList.toggle('touch', input.device === 'touch'); if (onPad()) body.classList.add('nav'); else if (input.device === 'touch') body.classList.remove('nav'); }
  onPad(g, on, mine) { const dev = isSony(g.id) ? 'ps' : 'xbox', name = padName(g.id); if (on) this.menus?.newPad(); if (on) this.ui.toast(`${name} connected`, padGlyph(dev, 'dpad')); else if (mine && this.G.mode === 'play') this.pause(`${name} unplugged. Plug it back in, or carry on with ${input.device === 'touch' ? 'your thumbs' : 'the keyboard'}.`); else this.ui.toast(`${name} unplugged`); setTimeout(() => { if (this.menus?.top?.name === 'controls' && !this.menus.waiting) this.menus.show(); }, 80); }
  padUsed() { const was = input.device; activePad(); if (!onPad()) return; if (HAND && !sounding() && !this.asked) { this.asked = true; setTimeout(() => { if (!sounding()) this.ui.toast('Tap the screen once to turn the sound on.', '', 6); }, 1500); } if (was !== input.device && this.menus.top?.name === 'controls') this.menus.show(); }
  keysChanged() { this.keeper.store(); this.ui.device(); }
  dressed() { this.keeper.store(); const p = this.G.p; if (!p) return; p.dress(); const max = this.save.hero === 'clank' ? 5 : 4; if (p.maxHp !== max) { p.hp = Math.min(max, p.hp + Math.max(0, max - p.maxHp)); p.maxHp = max; this.ui.hearts(p); } } // Clank carries one more biscuit

  // ---- options -------------------------------------------------------------------
  // Puts every setting into effect. `changed` names the one just touched, for those that answer back.
  applyOpts(changed) {
    const o = this.save.opts, G = this.G, v = G.view; vol.music = o.music; vol.sfx = o.sfx; vol.voice = o.voice; applyVol(); body.classList.toggle('lefty', o.lefty); body.dataset.thumbs = o.thumbs; for (const k of ['mouse', 'touch', 'lefty', 'trackpad', 'trackFlip', 'stick', 'dead', 'invertX', 'invertY', 'rumble', 'pointer']) prefs[k] = o[k]; prefs.guest = o.goose; if (o.pointer !== 'auto') input.pointer = o.pointer;
    G.cam.calm = o.calm; G.cam.followK = o.follow; G.cam.fovK = o.fov / 55; body.dataset.subs = o.subs; body.classList.toggle('calm', o.calm);
    if (!changed || changed === 'quality') { const q = { low: 0, medium: 1, high: 2 }[o.quality] ?? 2; v.auto = o.quality === 'auto' && (!TEST || Q.has('auto')); if (v.quality !== q || changed) { if (v.setQuality) v.setQuality(q); else { v.quality = q; v.resize(); } } }
    if (changed === 'rumble') rumble(.7, .7, 220); if (changed === 'pointer') this.onDevice(); if (changed === 'goose' && o.goose) this.ui.toast(navigator.getGamepads && [...navigator.getGamepads()].filter(Boolean).length > 1 ? 'The other controller is the goose now.' : 'The controller is the goose now. You have the keyboard.'); if (changed === 'extras') this.extras(o.extras, true); if (!changed && o.extras) this.extras(true, false);
  }
  async extras(on, ask) { if (!on) return sense.disconnect(); const r = await sense.connect(ask); if (!ask) return; if (r === 'on') this.ui.toast('DualSense extras are on. The light bar follows the level.'); else this.ui.toast(r === 'usb' ? 'Found the controller on Bluetooth. The extras need its USB cable.' : 'No DualSense found on a cable. Everything else carries on as normal.'); }
  isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  async fullscreen() {
    const d = document, r = d.documentElement; try { if (this.isFull()) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { await (r.requestFullscreen || r.webkitRequestFullscreen).call(r, { navigationUI: 'hide' }); navigator.keyboard?.lock?.(['Escape'])?.catch(() => {}); } } // with this lock Esc pauses, and holding it leaves full screen
    catch { this.ui.toast('Full screen needs a mouse click or a key press on this browser.'); }
  }

  // ---- saves on the move -----------------------------------------------------------
  // In Safari the page's own address always holds the current tray, so adding the game to the Home Screen takes the tray along
  // (an app on the Home Screen cannot see what the browser saved). Codes this machine has written or taken in are remembered,
  // so opening the same address again never brings back an older tray.
  known() { try { return JSON.parse(localStorage.getItem('zg.taken')) || []; } catch { return []; } }
  remember(code) { try { localStorage.setItem('zg.taken', JSON.stringify([...this.known().filter(c => c !== code), code].slice(-30))); } catch { /* storage may be blocked */ } }
  carry() { if (!IOS || ALONE || this.keeper.memory || this.keeper.slot < 0) return; const s = this.keeper.slots[this.keeper.slot]; this.remember(toCode(s)); try { history.replaceState(null, '', '#' + toLink(s).split('#')[1]); } catch { /* Safari limits how often */ } }
  // A link with a tray in it was opened.
  arrive(text = location.hash) {
    if (!/^#tray=/.test(text) || this.keeper.memory) return; const code = headOf(text), s = fromCode(text), k = this.keeper, wipe = () => { if (!IOS || ALONE) history.replaceState(null, '', location.pathname + location.search); }; if (!s) { wipe(); return this.ui.toast('That link has a slip in it, so nothing was changed.', '', 6); }
    if (k.slots.some(Boolean) && (this.known().includes(code) || k.slots.some(o => o && toCode(o) === code))) return wipe(); const free = k.slots.findIndex(o => !o); this.remember(code); wipe(); if (free >= 0) return this.takeIn(s, free);
    this.menus.open('oops', { title: 'A tray has arrived', text: `It has ${ladles(s)} ladles. All three trays here are in use. Which one should it replace?`, acts: [...k.slots.map((o, i) => ['t' + i, `Tray ${i + 1} (${ladles(o)} ladles)`, () => { this.menus.back(); this.takeIn(s, i, true); }]), ['no', 'None, thank you', () => { this.menus.stack.pop(); this.menus.show(true); }]] });
  }
  takeIn(s, i, sure) { const k = this.keeper, take = () => { this.remember(toCode(s)); k.place(i, s); k.use(i); this.title(); sfx('built'); this.ui.toast(`Tray ${i + 1} has arrived: ${ladles(s)} ladles, ${s.buttons.toLocaleString('en-GB')} buttons.`, '', 6); }; if (k.slots[i] && !sure) this.menus.ask('Swap this tray?', `The new one has ${ladles(s)} ladles. Tray ${i + 1} has ${ladles(k.slots[i])}, and would be gone.`, 'Swap it', take); else take(); }
  async send(text, what) {
    if (what === 'link' && this.canShare) { try { await navigator.share({ title: 'My Zero Gravy tray', url: text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;opacity:0'; body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) return this.menus.no('This browser would not copy it. The code is on the screen.'); } this.ui.toast(what === 'link' ? 'Link copied. Open it on the other device.' : 'Code copied.');
  }
  async paste(i, text) { try { text ??= await navigator.clipboard.readText(); } catch { return this.menus.no('This browser would not paste. Type the code, or pick out the letters.'); } const s = fromCode(text); if (s) this.takeIn(s, i); else this.menus.no('There is no tray code in what was copied.'); }
  // Stops a phone from dimming while somebody plays with a controller and never touches the glass.
  async awake(on) { if (!HAND || !navigator.wakeLock) return; if (!on) { this.wake?.release().catch(() => {}); this.wake = null; return; } if (this.wake && !this.wake.released) return; try { this.wake = await navigator.wakeLock.request('screen'); } catch { this.wake = null; } }

  // ---- saves as files --------------------------------------------------------------
  exportSlot(i) { this.keeper.store(); const file = new File([this.keeper.exportText(i)], `spoonspell-tray-${i + 1}.json`, { type: 'application/json' }); if (HAND && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => {}); download(new Blob([this.keeper.exportText(i)], { type: 'application/json' }), `spoonspell-tray-${i + 1}.json`); this.ui.toast(`Tray ${i + 1} saved to your downloads.`); }
  importSlot(i) {
    if (onPad()) return this.menus.no(HAND ? 'Choosing a file needs a tap on the screen.' : 'Choosing a file needs the keyboard or mouse.'); const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.id = 'tray-file'; f.hidden = true; body.append(f); f.addEventListener('cancel', () => f.remove());
    f.onchange = async () => { const file = f.files[0]; f.remove(); if (!file) return; const take = async () => { const ok = file.size < 2e6 && this.keeper.importText(i, await file.text().catch(() => '')); if (ok) { this.menus.back(); sfx('built'); this.ui.toast(`Tray ${i + 1} is ready.`); } else this.menus.no('That file is not a Spoonspell: Zero Gravy tray.'); this.menus.show(); }; if (this.keeper.slots[i]) this.menus.ask('Swap this tray?', `The file replaces everything on tray ${i + 1}.`, 'Swap it', async () => { this.menus.back(); await take(); }); else await take(); }; f.click();
  }

  // ---- the browser's own surprises -------------------------------------------------
  listen() {
    addEventListener('hashchange', () => { if (this.G.mode === 'title') this.arrive(); }); document.addEventListener('paste', e => { if (this.menus.top?.name === 'code') this.paste(this.menus.top.args.i, e.clipboardData?.getData('text') || ''); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { this.G.view.resize(); this.stage_?.size(); }, 60); }); const wake = () => { if (this.G.mode !== 'pause') unlockAudio(); }; addEventListener('pointerdown', wake); addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.photos.on) this.photos.close(); this.pause(); this.keeper.store(); suspendAudio(true); } else if (this.G.mode !== 'pause') suspendAudio(false); }); addEventListener('pagehide', () => this.keeper.store());
    for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { if (!this.isFull()) navigator.keyboard?.unlock?.(); if (this.menus.top?.name === 'options') this.menus.show(); });
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.pause(); this.lost = true; body.classList.add('lost'); }); this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; body.classList.remove('lost'); this.G.view.setLook(this.G.space ? this.G.level.look : {}); this.G.view.resize(); }); $('#reload').onclick = () => location.reload();
  }
  frame(ms) {
    if (HAND && ms - this.last < 12) return; /* sixty pictures a second are plenty on a phone, and twice that would only warm the hand */ const dt = Math.min(.1, Math.max(0, (ms - (this.last ?? ms)) / 1000)); this.last = ms; pollMenu(); this.menus.pad(dt); if (this.lost) return; if (this.stage_?.on) { this.stage_.frame(dt); this.G.last = ms; } else { if (this.photos.on) this.photos.frame(dt); this.G.frame(ms); } if (this.G.mode === 'play') this.nudge(dt);
  }
  // Tells a mouse player to click if the browser has not handed over the mouse yet.
  nudge(dt) { const waiting = input.device === 'keys' && input.pointer === 'mouse' && !input.locked && !input.refused && !input.bot && !this.plain; this.still = waiting ? this.still + dt : 0; if (this.still > 2.5) { this.still = -60; this.ui.toast('Click the game to look around with the mouse.'); } }
}

const works = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
async function begin() {
  if (!works()) { body.classList.add('nogl', 'ready'); return; } let app; try { app = new App($('#c')); } catch (e) { console.error(e); body.classList.add('nogl', 'ready'); return; }
  const { G, save, ui } = app; if (TEST) window.__zg = { G, input, save, ui, LEVELS, app, prefs, stage: () => app.stage }; const loop = t => { requestAnimationFrame(loop); app.frame(t); }; requestAnimationFrame(loop);
  if (JUMP) await G.start(LEVELS.some(l => l.id === JUMP) ? JUMP : 'hub'); else { const came = location.hash; /* the title screen may write its own */ app.title(); app.arrive(came); if (app.keeper.repaired) ui.toast('The saved game was damaged, so the game started clean. A copy of the old file was kept.', '', 8); } body.classList.add('ready');
}
begin();
loadVoices();
