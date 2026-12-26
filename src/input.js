// Keyboard, touch stick + buttons, mouse and gamepad all feed one small state object.
import { screen, move, confirm, locked } from './menu.js';
// device is whatever was used last: 'touch', 'keys', 'xbox' or 'ps'. Prompts follow it.
export const input = { device: 'keys', rumble: true, mx: 0, mz: 0, jump: false, cast: false, act: false, jumpP: false, castP: false, actP: false, touch: false, bot: null };
const keys = new Set(), btn = { jump: false, cast: false, act: false }, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
const latch = {}; // presses wait here until a simulation step sees them, so fast taps are never lost
let mouseCast = false, mouseAct = false, prev = {}, cb = null;
const MAP = { Space: 'jump', KeyJ: 'cast', KeyX: 'cast', KeyK: 'act', KeyE: 'act', KeyC: 'act' };
const GAME_KEYS = new Set([...Object.keys(MAP), 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const nav = on => document.body.classList.toggle('nav', on); // keyboard or gamepad in use: show focus, hide the pointer

export function setDevice(d) { if (input.device !== d) { input.device = d; input.touch = d === 'touch'; cb?.device(d); } }
export function release() {
  for (const k in latch) delete latch[k]; keys.clear(); mouseCast = mouseAct = false; btn.jump = btn.cast = btn.act = false; stick.id = null; stick.dx = stick.dy = 0;
  readPad(); muted = new Set(pad ? pad.on.flatMap((v, i) => v ? [i] : []) : []); // the press that closed a menu must not also jump
  document.getElementById('stick')?.classList.remove('on'); document.querySelectorAll('.pad').forEach(b => b.classList.remove('down'));
}

// ---- gamepad ----
let pad = null, muted = new Set(), held = [], lastPad = -1, navDir = null, navT = 0;
const isSony = id => /054c|(^|\D)54c-|dualsense|dualshock|playstation|^wireless controller/i.test(id || '');
// Some browsers hand over a PlayStation pad unmapped. This is its raw button order: square, cross, circle, triangle.
function layout(g) {
  const down = i => { const b = g.buttons[i]; return !!b && (b.pressed || b.value > .5); }, ax = [g.axes[0] || 0, g.axes[1] || 0];
  if (g.mapping === 'standard') return { ax, on: Array.from({ length: 16 }, (_, i) => down(i)) };
  if (!isSony(g.id)) return null;
  const on = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(down); on.push(false, false, false, false);
  const hat = g.axes[9]; if (g.axes.length > 9 && hat >= -1.01 && hat <= 1.01) { const d = Math.round((hat + 1) * 3.5); on[12] = d === 7 || d < 2; on[15] = d > 0 && d < 4; on[13] = d > 2 && d < 6; on[14] = d > 4; }
  return { ax, on };
}
// Test browsers running in the background can see (and shake!) the controller in someone's hands. They must not.
const isTestRobot = g => navigator.webdriver && typeof Gamepad !== 'undefined' && g instanceof Gamepad;
function readPad() { // the pad touched most recently wins, so a second one lying on the sofa cannot interfere
  let list = []; try { list = [...(navigator.getGamepads?.() || [])]; } catch {} // blocked by a page policy
  let found = null;
  for (const g of list) {
    const l = g && g.connected && !isTestRobot(g) && layout(g); if (!l) continue; const p = { ...l, g, i: g.index ?? 0, kind: isSony(g.id) ? 'ps' : 'xbox', busy: l.on.some(Boolean) || Math.hypot(...l.ax) > .4 };
    if (!found || (p.busy && !found.busy) || (p.busy === found.busy && p.i === lastPad)) found = p;
  }
  pad = found; if (pad) lastPad = pad.i; for (const i of muted) if (!pad?.on[i]) muted.delete(i); return pad;
}
export function rumble(k, ms = 90 + k * 260) {
  if (!input.rumble || !pad || (input.device !== 'ps' && input.device !== 'xbox')) return; const v = Math.min(1, k);
  try { const a = pad.g.vibrationActuator; if (a?.playEffect) a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: v, weakMagnitude: Math.min(1, v * .8 + .1) })?.catch?.(() => {}); else pad.g.hapticActuators?.[0]?.pulse?.(v, ms)?.catch?.(() => {}); } catch {}
}
export function pollMenu(now = performance.now()) { // runs every frame, even while paused
  const p = readPad(), was = held; held = p ? p.on : []; if (!p) { navDir = null; return; }
  if (p.busy) { setDevice(p.kind); nav(true); }
  const hit = i => p.on[i] && !was[i];
  if (hit(9)) { if (cb.paused() || cb.playing()) cb.pause(); else confirm(); return; }
  if (!screen()) { navDir = null; return; }
  const [x, y] = p.ax, big = Math.max(Math.abs(x), Math.abs(y)) > .55, side = Math.abs(x) > Math.abs(y);
  const dir = p.on[12] ? 'up' : p.on[13] ? 'down' : p.on[14] ? 'left' : p.on[15] ? 'right' : big ? (side ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down') : null;
  if (dir !== navDir) { navDir = dir; navT = now + 380; if (dir) move(dir); } else if (dir && now > navT) { navT = now + 130; move(dir); }
  if (hit(0)) { confirm(); cb.padPress(); } else if (hit(1) && !locked()) cb.back();
}

export function initInput(surface, pads, stickEl, callbacks) {
  cb = callbacks; input.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; input.touch = input.device === 'touch'; cb.device(input.device);
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (cb.playing() && GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.code === 'KeyF') { if (!e.repeat) cb.fullscreen(); return; }
    if (screen()) { // a menu is open
      const dir = ARROWS[e.code], go = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
      if (dir || go || e.code === 'Tab' || e.code === 'Escape') { setDevice('keys'); nav(true); }
      if (dir) { e.preventDefault(); move(dir); } else if (go) { if (e.repeat || locked() || document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) confirm(); } }
      else if (e.code === 'Escape' && !e.repeat && !locked()) cb.back(); else if (e.code === 'KeyP' && !e.repeat && cb.paused()) cb.back(); return;
    }
    if (e.code === 'Tab') nav(true);
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { setDevice('keys'); nav(true); cb.pause(); } return; }
    if (GAME_KEYS.has(e.code) || /^Key[WASD]$/.test(e.code)) { setDevice('keys'); nav(true); }
    keys.add(e.code); if (MAP[e.code] && !e.repeat && cb.playing()) latch[MAP[e.code]] = true;
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', release);
  addEventListener('gamepaddisconnected', () => { if (cb.playing() && (input.device === 'ps' || input.device === 'xbox')) cb.pause(); });
  const knob = stickEl.firstElementChild, size = () => stickEl.offsetWidth * 52 / 120 || 52; let R = 52;
  // Mouse: left zaps, right is the act button. A second button pressed while the first is down arrives as a move, so read e.buttons.
  const mouse = e => {
    const l = !!(e.buttons & 1) && !e.ctrlKey, r = !!(e.buttons & 2) || (!!(e.buttons & 1) && e.ctrlKey), on = e.target === surface && cb.playing();
    if (l && !mouseCast && on) mouseCast = latch.cast = true; if (r && !mouseAct && on) mouseAct = latch.act = true; if (!l) mouseCast = false; if (!r) mouseAct = false;
  };
  surface.addEventListener('pointerdown', e => {
    if (!cb.playing()) return;
    if (e.pointerType === 'mouse') { setDevice('keys'); try { surface.setPointerCapture(e.pointerId); } catch {} mouse(e); return; }
    setDevice('touch'); R = size();
    if (stick.id === null && e.clientX < innerWidth * .6) {
      stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0;
      stickEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; knob.style.transform = ''; stickEl.classList.add('on');
    }
  });
  addEventListener('pointerdown', () => nav(false), true);
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { if (e.movementX || e.movementY) nav(false); if (e.button >= 0) mouse(e); return; }
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy);
    if (d > R) { stick.x += dx * (1 - R / d); stick.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; stickEl.style.transform = `translate(${stick.x}px,${stick.y}px)`; }
    stick.dx = dx / R; stick.dy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const up = e => {
    if (e.pointerType === 'mouse') { if (e.type === 'pointercancel') mouseCast = mouseAct = false; else mouse(e); return; }
    if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; stickEl.classList.remove('on'); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  for (const el of pads) {
    const k = el.dataset.k, set = v => { btn[k] = v; el.classList.toggle('down', v); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} if (e.pointerType !== 'mouse') setDevice('touch'); if (cb.playing()) latch[k] = true; set(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => set(false));
  }
  for (const t of ['contextmenu', 'gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'selectstart', 'dragstart']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  document.addEventListener('wheel', e => { // no pinch zoom, page scroll or swipe-back; long panels still scroll
    const p = e.target.closest?.('.panel'); if (e.ctrlKey || !p || p.scrollHeight <= p.clientHeight || Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault();
  }, { passive: false });
}

export function poll() {
  let x = 0, z = 0; const on = { ...btn };
  if (input.bot) { x = input.bot.mx || 0; z = input.bot.mz || 0; on.jump = !!input.bot.jump; on.cast = !!input.bot.cast; on.act = !!input.bot.act; }
  else {
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x--;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x++;
    if (keys.has('KeyW') || keys.has('ArrowUp')) z--;
    if (keys.has('KeyS') || keys.has('ArrowDown')) z++;
    for (const k of keys) if (MAP[k]) on[MAP[k]] = true;
    if (mouseCast) on.cast = true; if (mouseAct) on.act = true;
    if (stick.id !== null) { x += stick.dx * 1.25; z += stick.dy * 1.25; }
    readPad();
    if (pad) {
      const dz = v => Math.abs(v) < .18 ? 0 : v; x += dz(pad.ax[0]); z += dz(pad.ax[1]);
      const b = i => pad.on[i] && !muted.has(i); if (b(14)) x--; if (b(15)) x++; if (b(12)) z--; if (b(13)) z++;
      if (b(0)) on.jump = true; if (b(2) || b(7)) on.cast = true; if (b(1) || b(3)) on.act = true;
    }
  }
  const d = Math.hypot(x, z); if (d > 1) { x /= d; z /= d; }
  input.mx = Math.abs(x) < .12 ? 0 : x; input.mz = Math.abs(z) < .12 ? 0 : z;
  for (const k of ['jump', 'cast', 'act']) { input[k + 'P'] = (on[k] && !prev[k]) || !!latch[k]; delete latch[k]; input[k] = on[k]; prev[k] = on[k]; }
}
