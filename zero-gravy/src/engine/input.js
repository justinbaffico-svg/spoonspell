// One small state object fed by keyboard, mouse, trackpad, thumbs on glass and gamepads (PlayStation, Xbox and friends).
// `input.on.jump` is held, `input.hit.jump` is true for exactly one simulation step after a press.
export const ACTIONS = ['jump', 'zap', 'tool', 'dash', 'use', 'aim', 'next', 'prev', 'one', 'two', 'three', 'four', 'recenter', 'photo'];
export const input = {
  mx: 0, my: 0,            // move stick, -1..1, y up = forward
  lx: 0, ly: 0,            // camera turn this step, in radians
  on: {}, hit: {}, up: {}, // held, just pressed, just released
  device: 'keys',          // 'keys' | 'touch' | 'ps' | 'xbox': what to show in prompts
  pointer: 'mouse',        // 'mouse' | 'trackpad'
  locked: false, looked: 0, // seconds since the player last turned the camera by hand
  refused: false,          // the browser would not lend us the mouse, so dragging turns the camera instead
  analog: { aim: 0, tool: 0 }, // how far L2 and R2 are squeezed, 0..1 (1 for keys)
  recent: {},              // 'key' or 'mouse' for actions that have both, so prompts show what this player uses
  bot: null,
};
// rumble is a strength 0..1 (true counts as 1). dead is the part of the stick that is ignored. guest: a second pad drives the goose.
// A phone or tablet: the finger is its main pointer. It may still have a controller or a keyboard.
export const HAND = !!globalThis.matchMedia?.('(pointer: coarse)').matches; if (HAND) input.device = 'touch';
// What the thumbs are doing (touch.js writes this, poll reads it). turn counts every release(), so a thumb still down from before is ignored.
export const thumb = { x: 0, y: 0, held: new Set(), turn: 0, press(a) { this.held.add(a); latch[a] = true; }, lift(a) { this.held.delete(a); }, tap(a) { latch[a] = true; }, look(x, y) { dx += x; dy += y; } };
export const onPad = () => input.device === 'ps' || input.device === 'xbox';
export const prefs = { mouse: 1, touch: 1, trackpad: 1, trackFlip: false, stick: 1, dead: .14, invertY: false, invertX: false, pointer: 'auto', rumble: 1, guest: false, keys: {} };

export const KEYS = {
  jump: ['Space'], zap: ['KeyF', 'KeyJ'], tool: ['KeyG', 'KeyK'], dash: ['ShiftLeft', 'ShiftRight', 'KeyC'], use: ['KeyE'], aim: ['KeyZ'], next: ['KeyQ'], prev: ['KeyX'], one: ['Digit1'], two: ['Digit2'], three: ['Digit3'], four: ['Digit4'], recenter: ['KeyR'], photo: ['KeyV', 'KeyO'],
  up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], lookUp: ['ArrowUp'], lookDown: ['ArrowDown'], lookLeft: ['ArrowLeft'], lookRight: ['ArrowRight'],
};
const PAD = { jump: [0], dash: [1], zap: [2], use: [3], prev: [4], next: [5], aim: [6], tool: [7], photo: [8, 17], recenter: [11], one: [12], two: [15], three: [13], four: [14] };
const held = new Set(), mouse = [false, false, false], latch = {}, prev = {}, quiet = {}, drag = { on: false, far: 0, t: 0, b: 0 }, MOUSE = ['zap', 'recenter', 'tool'], MAC = /Mac/.test(navigator.platform); let dx = 0, dy = 0, cb = {}, surface = null, startHeld = false, votes = 0, wheelT = 0, lastPad = -1;
let denied = null, capture = null, lostAt = -1e9, refusals = 0, spotted = new Map(); // spotted: what each key prints on this keyboard
let glass = HAND; // has this screen ever been touched?
const idle = () => (glass ? 'touch' : 'keys'); // what is left when a controller goes away
export const touched = () => { glass = true; setDevice('touch'); };
const setDevice = d => { if (input.device !== d) { input.device = d; cb.device?.(d); } };
const setPointer = p => { if (input.pointer !== p) { input.pointer = p; cb.device?.(input.device); } };
export const keysFor = a => prefs.keys[a] || KEYS[a];
const actionOf = code => { for (const a of ACTIONS) if (keysFor(a).includes(code)) return a; return null; };

// cb: { playing() -> bool, pause('key' | 'pad' | 'lost'), device(name), pad(gamepad, connected, wasInUse), refused(bool), zoom(amount) }
export function initInput(canvas, callbacks) {
  surface = canvas; cb = callbacks;
  addEventListener('keydown', e => {
    if (capture) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { const f = capture; capture = null; f(e.code === 'Escape' ? null : e.code); } return; }
    if (e.key?.length === 1 && /^Key/.test(e.code)) spotted.set(e.code, e.key.toUpperCase());
    if (e.metaKey || e.ctrlKey || e.altKey) return; const typing = /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || ''); if (typing) return;
    setDevice('keys');
    // Some browsers report Esc as well as taking the mouse back; that must not pause and unpause at once.
    if (e.code === 'Escape' || (e.code === 'KeyP' && !actionOf('KeyP'))) { if (e.repeat || performance.now() - lostAt < 250) return e.stopImmediatePropagation(); if (cb.playing()) e.stopImmediatePropagation(); cb.pause?.('key'); return; }
    if (!cb.playing()) return; e.preventDefault(); if (e.repeat) return; // a key still down from a menu does nothing until pressed again
    held.add(e.code); const a = actionOf(e.code); if (a) { latch[a] = true; if (MOUSE.includes(a) && input.recent[a] !== 'key') { input.recent[a] = 'key'; cb.device?.(input.device); } }
  });
  // While Cmd is down, macOS never says when other keys are let go, so forget them all.
  addEventListener('keyup', e => { held.delete(e.code); if (e.key === 'Meta') held.clear(); }); addEventListener('blur', release);
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; if (!cb.playing() || (prefs.guest && input.device !== 'keys')) return; /* the mouse is the goose's */ setDevice('keys'); if (!input.locked) lock();
    const a = MOUSE[e.button]; if (a && input.recent[a] !== 'mouse') { input.recent[a] = 'mouse'; cb.device?.('keys'); }
    if (input.refused && !input.locked) { Object.assign(drag, { on: true, far: 0, t: performance.now(), b: e.button }); return; } // could be a click or a drag: decided below
    mouse[e.button] = true; if (a) latch[a] = true;
  });
  addEventListener('pointerup', e => { if (drag.on && e.button === drag.b) { drag.on = false; if (drag.far < 7 && !mouse[drag.b] && cb.playing()) latch[MOUSE[drag.b]] = true; } mouse[e.button] = false; });
  addEventListener('mousemove', e => { if (!cb.playing() || input.device === 'touch') return; if (input.locked || (input.refused && e.buttons)) { const m = Math.hypot(e.movementX, e.movementY); if (m > 400) return; drag.far += m; if (m) setDevice('keys'); dx += e.movementX * .0023 * prefs.mouse; dy += e.movementY * .0023 * prefs.mouse; } });
  // Two fingers on a trackpad turn the camera. A notched mouse wheel swaps utensils.
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); if (!cb.playing() || (prefs.guest && input.device !== 'keys')) return; const pad = looksLikeTrackpad(e); votes = Math.max(-6, Math.min(6, votes + (pad ? 1 : -3)));
    if (prefs.pointer === 'auto') { if (votes >= 2) setPointer('trackpad'); else if (votes <= -3) setPointer('mouse'); }
    if (input.pointer === 'trackpad' || (pad && prefs.pointer === 'auto')) { setDevice('keys'); const k = prefs.trackpad * (prefs.trackFlip ? -1 : 1); if (!e.ctrlKey) { dx += e.deltaX * .0042 * k; dy += e.deltaY * .0032 * k; } else cb.zoom?.(e.deltaY * .02); } else if (performance.now() - wheelT > 140) { wheelT = performance.now(); latch[e.deltaY > 0 ? 'next' : 'prev'] = true; }
  }, { passive: false });
  document.addEventListener('pointerlockchange', () => { const was = input.locked; input.locked = document.pointerLockElement === canvas; if (input.locked) { refusals = 0; if (input.refused) { input.refused = false; cb.refused?.(false); } } else lostAt = performance.now(); if (was && !input.locked && cb.playing()) cb.pause?.('lost'); });
  document.addEventListener('pointerlockerror', () => denied?.());
  for (const t of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
  addEventListener('gamepadconnected', e => { if (!prefs.guest || lastPad < 0) lastPad = e.gamepad.index; cb.pad?.(e.gamepad, true); }); addEventListener('gamepaddisconnected', e => { const mine = onPad() && (e.gamepad.index === lastPad || lastPad < 0); trig.delete(e.gamepad.index); if (mine) lastPad = -1; if (mine) setDevice(idle()); cb.pad?.(e.gamepad, false, mine); });
  // Ask what the letter keys print here, so a French keyboard sees Z Q S D. Chrome and Edge only; others learn as keys are pressed.
  navigator.keyboard?.getLayoutMap?.().then(m => { for (const [code, k] of m) if (/^Key/.test(code)) spotted.set(code, k.toUpperCase()); cb.device?.(input.device); }).catch(() => {});
}
// Fingers give sideways or fine-grained scrolling; a notched wheel comes in steps of 120. macOS trackpads report exactly 3 to 1.
function looksLikeTrackpad(e) { if (e.deltaMode !== 0) return false; if (e.deltaX !== 0 && !e.shiftKey) return true; if (/Firefox/.test(navigator.userAgent)) return true; const w = e.wheelDeltaY; if (w === undefined) return Math.abs(e.deltaY) < 30; return MAC ? w === -3 * e.deltaY && Math.abs(e.deltaY) < 100 : w % 120 !== 0; }
// Hands the very next key press to fn(code), or null for Esc. Used by the screen where keys are changed.
export function captureKey(fn) { capture = fn; }
// Asks for the mouse. Browsers say no for about a second after Esc, so one refusal means "try again", two mean "use dragging".
export function lock() {
  if (input.locked || input.device !== 'keys') return; if (!surface?.requestPointerLock) return refuse(true);
  const early = performance.now() - lostAt < 1600; let answered = false; const no = denied = () => { if (answered || input.locked) return; answered = true; if (early) setTimeout(() => { if (cb.playing()) lock(); }, 700); else refuse(); };
  try { surface.requestPointerLock()?.catch?.(no); } catch { no(); }
}
function refuse(forGood) { refusals += forGood ? 2 : 1; if (refusals > 1 || !document.hasFocus()) { if (!input.refused) { input.refused = true; cb.refused?.(true); } } else if (cb.playing()) lock(); }
export function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
// Lets go of everything. Buttons that are physically down stay ignored until they are pressed afresh.
export function release() { held.clear(); thumb.held.clear(); thumb.x = thumb.y = 0; thumb.turn++; mouse.fill(false); drag.on = false; for (const p of pads()) for (const a of ACTIONS) if ((PAD[a] || []).some(i => (p.v[i] || 0) > .25)) quiet[a] = true; for (const k in latch) delete latch[k]; dx = dy = 0; }

// ---- gamepads --------------------------------------------------------------
const trig = new Map(); // raw triggers rest at -1, but read 0 until first touched
export const isSony = id => /054c|dualsense|dualshock|playstation|wireless controller/i.test(id);
// Browsers that do not know the DualSense report its raw button order; put it into the standard one.
const RAW = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13], HAT = [[12], [12, 15], [15], [15, 13], [13], [13, 14], [14], [14, 12]];
// Test browsers running in the background can see (and shake!) the controller in someone's hands. They must not.
const isTestRobot = g => navigator.webdriver && typeof Gamepad !== 'undefined' && g instanceof Gamepad;
// Where a raw pad keeps its other axes. Chromium gives every axis a fixed slot. Firefox lists them in the order the pad
// itself declares: by USB (15 buttons) the D-pad's "hat" comes last, by Bluetooth (14) it comes before the triggers.
// Only a hat ever reads above 1 (that is its resting value), so one that turns up elsewhere corrects the guess.
function rawAxes(g, seen) {
  if (g.axes.length >= 10) return { ry: 5, l2: 3, r2: 4, hat: 9 }; if (g.axes.length === 6) return { ry: 3, l2: 4, r2: 5, hat: -1 };
  for (const i of [4, 5, 6]) if (g.axes[i] > 1.01) seen.hat = i; const hat = seen.hat ?? (g.buttons.length === 14 ? 4 : 6), [l2, r2] = [4, 5, 6].filter(i => i !== hat); return { ry: 3, l2, r2, hat };
}
function rawPad(g) {
  const seen = trig.get(g.index) || trig.set(g.index, {}).get(g.index), A = rawAxes(g, seen), v = RAW.map(i => (i < 0 ? 0 : g.buttons[i]?.value || 0)), h = g.axes[A.hat];
  if (h === undefined) { if (g.buttons.length >= 17) [12, 13, 14, 15].forEach((i, k) => { v[i] = g.buttons[g.buttons.length - 4 + k].value; }); } // no hat: the four directions follow the other buttons
  else if (h !== 0 && h <= 1.01) for (const i of HAT[Math.round((h + 1) * 3.5)] || []) v[i] = 1; // exactly 0 means "not touched yet"; no direction has that value
  [A.l2, A.r2].forEach((ax, k) => { const t = g.axes[ax]; if (t < -.9) seen[k] = true; if (seen[k] && t <= 1.01) v[6 + k] = Math.max(0, (t + 1) / 2); });
  return { i: g.index, id: g.id, g, ax: [g.axes[0], g.axes[1], g.axes[2], g.axes[A.ry]], v, sony: true };
}
export function pads() {
  const out = []; for (const g of navigator.getGamepads ? navigator.getGamepads() : []) { if (!g || !g.connected || isTestRobot(g)) continue; if (g.mapping === 'standard') { out.push({ i: g.index, id: g.id, g, ax: g.axes, v: g.buttons.map(b => b.value), sony: isSony(g.id) }); continue; }
    if (isSony(g.id) && g.axes.length >= 6) out.push(rawPad(g)); }
  return out;
}
const curve = v => { const a = Math.abs(v); const d = prefs.dead; return a < d ? 0 : Math.sign(v) * Math.min(1, (a - d) / (.97 - d)); };
const busy = p => p.v.some(v => v > .5) || Math.hypot(p.ax[0], p.ax[1]) > .5 || Math.hypot(p.ax[2], p.ax[3]) > .5;
// With the goose helper on, the first pad to be used keeps the hero and the next one is the guest's. A lone pad is the goose,
// and the keyboard keeps the hero.
export function guestPad() { if (!prefs.guest) return null; const all = pads(); return all.find(p => all.length === 1 || p.i !== lastPad) || null; }
export function activePad() { const all = pads(); if (prefs.guest && all.length === 1) return null; if (prefs.guest && all.some(p => p.i === lastPad)) { const p = all.find(p => p.i === lastPad); if (busy(p)) setDevice(p.sony ? 'ps' : 'xbox'); return p; } for (const p of all) if (busy(p)) { lastPad = p.i; setDevice(p.sony ? 'ps' : 'xbox'); } return all.find(p => p.i === lastPad) || all[0] || null; }
export function rumble(strong = .5, weak = .5, ms = 120) { if (!prefs.rumble || !onPad()) return; const g = pads().find(p => p.i === lastPad)?.g; try { g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong) * prefs.rumble, weakMagnitude: Math.min(1, weak) * prefs.rumble })?.catch?.(() => {}); } catch {} }

// Reads everything once per simulation step.
export function poll(dt) {
  let x = 0, y = 0, lx = dx, ly = dy; dx = dy = 0; const on = {}; const any = a => keysFor(a).some(k => held.has(k));
  if (input.bot) { const b = input.bot; x = b.mx || 0; y = b.my || 0; lx = b.lx || 0; ly = b.ly || 0; for (const a of ACTIONS) on[a] = !!b[a]; }
  else {
    if (any('left')) x--; if (any('right')) x++; if (any('up')) y++; if (any('down')) y--; x += thumb.x; y += thumb.y; for (const a of ACTIONS) on[a] = any(a) || thumb.held.has(a); if (mouse[0]) on.zap = true; if (mouse[2]) on.tool = true; input.analog.aim = on.aim ? 1 : 0; input.analog.tool = on.tool ? 1 : 0;
    if (drag.on && !mouse[drag.b] && drag.far < 7 && performance.now() - drag.t > 180) { mouse[drag.b] = true; latch[MOUSE[drag.b]] = true; } // held still: a real press, so it can charge
    const kx = (any('lookRight') ? 1 : 0) - (any('lookLeft') ? 1 : 0), ky = (any('lookDown') ? 1 : 0) - (any('lookUp') ? 1 : 0); lx += kx * 2.6 * dt; ly += ky * 1.7 * dt;
    const p = activePad(); if (p) { x += curve(p.ax[0]); y -= curve(p.ax[1]); const rx = curve(p.ax[2]), ry = curve(p.ax[3]); lx += rx * Math.abs(rx) * 3.6 * prefs.stick * dt; ly += ry * Math.abs(ry) * 2.4 * prefs.stick * dt; for (const a of ACTIONS) for (const i of PAD[a] || []) if ((p.v[i] || 0) > (prev[a] ? .25 : .4)) on[a] = true; input.analog.aim = Math.max(input.analog.aim, p.v[6] || 0); input.analog.tool = Math.max(input.analog.tool, p.v[7] || 0); }
    for (const a in quiet) if (on[a]) { on[a] = false; prev[a] = false; } else delete quiet[a];
  }
  const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } input.mx = x; input.my = y; input.lx = prefs.invertX ? -lx : lx; input.ly = prefs.invertY ? -ly : ly; input.looked = Math.abs(lx) + Math.abs(ly) > 1e-5 ? 0 : input.looked + dt;
  for (const a of ACTIONS) { input.hit[a] = (on[a] && !prev[a]) || !!latch[a]; input.up[a] = !on[a] && !!prev[a]; input.on[a] = on[a]; prev[a] = on[a]; delete latch[a]; }
}
// Start/Options works even while the game is paused, so this runs every frame.
export function pollMenu() { if (input.bot) return; const on = pads().some(p => p.v[9] > .5); if (on && !startHeld) { activePad(); cb.pause?.('pad'); } startHeld = on; }

// ---- prompt labels ---------------------------------------------------------
const NAMES = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' };
const GLYPH = { ps: { jump: '✕', dash: '○', zap: '□', use: '△', prev: 'L1', next: 'R1', aim: 'L2', tool: 'R2', photo: 'Create', recenter: 'R3', move: 'Left stick', look: 'Right stick', pause: 'Options' }, xbox: { jump: 'A', dash: 'B', zap: 'X', use: 'Y', prev: 'LB', next: 'RB', aim: 'LT', tool: 'RT', photo: 'View', recenter: 'RS', move: 'Left stick', look: 'Right stick', pause: 'Menu' } };
const THUMB = { jump: 'Jump button', dash: 'Dash button', zap: 'Zap button', use: 'Use button', prev: 'Swap button', next: 'Swap button', aim: 'Aim button', tool: 'Utensil button', photo: 'Photo mode', recenter: 'Double tap', move: 'Left thumb', look: 'Right thumb', pause: 'Pause button' };
export function label(a) { if (input.device === 'touch') return THUMB[a] || a; if (input.device !== 'keys') return GLYPH[input.device][a] || a; if (a === 'move') return 'W A S D'; if (a === 'look') return input.pointer === 'trackpad' ? 'Two fingers' : 'Mouse'; if (a === 'pause') return 'Esc'; if (usesMouse(a)) return a === 'zap' ? 'Left click' : 'Right click'; const k = keysFor(a)[0] || '?'; return keyName(k); }
export const usesMouse = a => (a === 'zap' || a === 'tool') && input.pointer === 'mouse' && input.recent[a] !== 'key';
export const keyName = k => NAMES[k] || spotted.get(k) || k.replace(/^(Key|Digit)/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
// Replaces {jump}, {zap}... in a line of text with the right button for the current device.
export const withKeys = t => t.replace(/\{(\w+)\}/g, (_, a) => label(a));
