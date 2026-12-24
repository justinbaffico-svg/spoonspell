// Keyboard, touch stick + buttons, mouse and gamepad all feed one small state object.
export const input = { mx: 0, mz: 0, jump: false, cast: false, act: false, jumpP: false, castP: false, actP: false, touch: false, bot: null };
const keys = new Set(), btn = { jump: false, cast: false, act: false }, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
const latch = {}; // presses wait here until a simulation step sees them, so fast taps are never lost
let startHeld = false, mouseCast = false, prev = {}, onPause = () => {}, onDevice = () => {};
const MAP = { Space: 'jump', KeyJ: 'cast', KeyX: 'cast', KeyK: 'act', KeyE: 'act', KeyC: 'act' };
const GAME_KEYS = new Set([...Object.keys(MAP), 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function setTouch(t) { if (input.touch !== t) { input.touch = t; onDevice(t); } }
export function release() { for (const k in latch) delete latch[k]; keys.clear(); mouseCast = false; btn.jump = btn.cast = btn.act = false; stick.id = null; stick.dx = stick.dy = 0; document.getElementById('stick')?.classList.remove('on'); document.querySelectorAll('.pad').forEach(b => b.classList.remove('down')); }

export function initInput(surface, pads, stickEl, cb) {
  onPause = cb.pause; onDevice = cb.device;
  input.touch = matchMedia('(pointer: coarse)').matches; onDevice(input.touch);
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (cb.playing() && GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) onPause(); return; }
    if (GAME_KEYS.has(e.code) || /^Key[WASD]$/.test(e.code)) setTouch(false);
    keys.add(e.code); if (MAP[e.code] && !e.repeat && cb.playing()) latch[MAP[e.code]] = true;
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', release);
  const knob = stickEl.firstElementChild, R = 52;
  surface.addEventListener('pointerdown', e => {
    if (!cb.playing()) return;
    if (e.pointerType === 'mouse') { if (e.button === 0) { mouseCast = latch.cast = true; setTouch(false); } return; }
    setTouch(true);
    if (stick.id === null && e.clientX < innerWidth * .6) {
      stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.dx = stick.dy = 0;
      stickEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; knob.style.transform = ''; stickEl.classList.add('on');
    }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy);
    if (d > R) { stick.x += dx * (1 - R / d); stick.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; stickEl.style.transform = `translate(${stick.x}px,${stick.y}px)`; }
    stick.dx = dx / R; stick.dy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const up = e => {
    if (e.pointerType === 'mouse') mouseCast = false;
    if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; stickEl.classList.remove('on'); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  for (const el of pads) {
    const k = el.dataset.k, set = v => { btn[k] = v; el.classList.toggle('down', v); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} if (e.pointerType !== 'mouse') setTouch(true); if (cb.playing()) latch[k] = true; set(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => set(false));
  }
  for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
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
    if (mouseCast) on.cast = true;
    if (stick.id !== null) { x += stick.dx * 1.25; z += stick.dy * 1.25; }
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected && g.mapping === 'standard') : null;
    if (gp) {
      const dz = v => Math.abs(v) < .18 ? 0 : v; x += dz(gp.axes[0]); z += dz(gp.axes[1]);
      const b = i => gp.buttons[i]?.pressed; if (b(14)) x--; if (b(15)) x++; if (b(12)) z--; if (b(13)) z++;
      if (b(0)) on.jump = true; if (b(2) || b(7)) on.cast = true; if (b(1) || b(3)) on.act = true;
    }
  }
  const d = Math.hypot(x, z); if (d > 1) { x /= d; z /= d; }
  input.mx = Math.abs(x) < .12 ? 0 : x; input.mz = Math.abs(z) < .12 ? 0 : z;
  for (const k of ['jump', 'cast', 'act']) { input[k + 'P'] = (on[k] && !prev[k]) || !!latch[k]; delete latch[k]; input[k] = on[k]; prev[k] = on[k]; }
}
export function pollMenu() { // runs every frame, even while paused
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected && g.mapping === 'standard') : null, on = !!gp?.buttons[9]?.pressed;
  if (on && !startHeld) onPause(); startHeld = on;
}
