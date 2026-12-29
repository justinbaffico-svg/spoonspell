// Two thumbs on glass. The left one makes a stick wherever it lands; the right one turns the view by dragging, or presses
// the buttons. A thumb that presses a button and then slides keeps the button down and turns the view as well, so nobody
// has to let go of a charged zap to look round. Anything on the page with data-act="jump" and so on is a button.
import { prefs, thumb, touched } from './input.js';
const REACH = 54, SLIDE = 14, LOOK = .0062; // stick radius in points; how far a press may wander before it turns the view; radians per point
const down = new Map(); let cb = {}, tapAt = -1e9, canvas = null;

// cb: { playing() -> bool, pause(), zoom(amount) }
export function initTouch(surface, callbacks) {
  cb = callbacks; canvas = surface; const layer = document.getElementById('touch'), ring = layer.querySelector('.ring'), nub = ring.firstElementChild;
  const left = x => (x < innerWidth * (innerWidth > innerHeight ? .42 : .5)) !== !!prefs.lefty, mine = t => t === canvas || t?.closest?.('#touch,[data-act]');
  const rest = () => { ring.classList.remove('on'); ring.style.transform = ''; nub.style.transform = ''; thumb.x = thumb.y = 0; };
  const show = (e, on) => { const b = e.el; b?.classList.toggle('down', on); };
  const drop = (id, lost) => {
    const t = down.get(id); if (!t) return; down.delete(id); if (t.kind === 'stick') return rest(); show(t, false); if (t.turn !== thumb.turn) return;
    if (t.kind === 'act') { if (t.a !== 'aim') thumb.lift(t.a); return; } const now = performance.now(); if (lost || t.far > 10 || now - t.t > 230) return; if (now - tapAt < 330) { thumb.tap('recenter'); tapAt = -1e9; } else tapAt = now; // two quick taps: look where the hero looks
  };
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return; touched(); if (!cb.playing() || !mine(e.target)) return; const el = e.target.closest('[data-act]'), a = el?.dataset.act; try { layer.setPointerCapture(e.pointerId); } catch {} // the pressed button may be redrawn while it is held, so the layer keeps the finger
    const t = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, t: performance.now(), turn: thumb.turn, el, a };
    if (a === 'pause') return cb.pause(); if (a) { t.kind = 'act'; show(t, true); if (a === 'aim') { if (thumb.held.has('aim')) thumb.lift('aim'); else thumb.press('aim'); el.classList.toggle('held', thumb.held.has('aim')); } else thumb.press(a); }
    else if (left(e.clientX) && ![...down.values()].some(o => o.kind === 'stick')) { t.kind = 'stick'; ring.classList.add('on'); ring.style.transform = `translate(${t.x0}px,${t.y0}px)`; } else t.kind = 'look';
    down.set(e.pointerId, t);
  });
  addEventListener('pointermove', e => {
    const t = down.get(e.pointerId); if (!t) return; if (!cb.playing()) return; if (t.turn !== thumb.turn) { if (t.kind === 'act') { down.delete(e.pointerId); show(t, false); return; } t.turn = thumb.turn; } /* everything was let go of (a pause, a new level) but this thumb never left: a stick or a view carries on, a button waits to be pressed again */ const mx = e.clientX - t.x, my = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
    if (t.kind === 'stick') { let x = t.x - t.x0, y = t.y - t.y0; const d = Math.hypot(x, y); if (d > REACH) { const k = 1 - REACH / d; t.x0 += x * k; t.y0 += y * k; x *= REACH / d; y *= REACH / d; ring.style.transform = `translate(${t.x0}px,${t.y0}px)`; } // the stick follows a thumb that wanders
      nub.style.transform = `translate(${x}px,${y}px)`; const m = Math.min(1, d / REACH), k = m < .12 ? 0 : (m - .12) / .8, n = Math.max(1, Math.hypot(x, y)); thumb.x = x / n * Math.min(1, k); thumb.y = -y / n * Math.min(1, k); return; }
    t.far += Math.hypot(mx, my); if (t.kind === 'act' && t.far < SLIDE) return; const pair = [...down.values()].filter(o => o.kind === 'look'); if (pair.length === 2) { const [p, q] = pair, gap = Math.hypot(p.x - q.x, p.y - q.y); if (p.gap) cb.zoom?.((p.gap - gap) * .012); p.gap = gap; return; } if (pair[0]) pair[0].gap = 0; // two fingers pinch the camera nearer or further
    const quick = 1 + Math.min(.6, Math.hypot(mx, my) / 60), k = LOOK * prefs.touch * quick; thumb.look(mx * k, my * k * .8);
  });
  addEventListener('pointerup', e => drop(e.pointerId)); addEventListener('pointercancel', e => drop(e.pointerId, true));
  // Stops the magnifying glass, double-tap zoom and the pretend mouse clicks that follow a touch. Menus keep their ordinary taps and scrolling.
  document.addEventListener('touchstart', e => { if (e.cancelable && cb.playing() && mine(e.target)) e.preventDefault(); }, { passive: false }); document.addEventListener('touchmove', e => { if (e.cancelable && (cb.playing() || e.touches.length > 1)) e.preventDefault(); }, { passive: false });
}
// Called when play stops or starts, so a toggled Aim never stays lit.
export function resetTouch() { document.querySelectorAll('#ui .held,#ui .down').forEach(b => b.classList.remove('held', 'down')); }
