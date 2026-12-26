// Menu movement for arrow keys and gamepads, plus the button glyphs shown in prompts.
const $ = s => document.querySelector(s);
export const screen = () => $('.screen.on');
const buttons = s => [...s.querySelectorAll('button')].filter(b => !b.disabled && b.getClientRects().length);
const current = s => { const a = document.activeElement; return a && s.contains(a) && a.tagName === 'BUTTON' ? a : null; };
let lockedTill = 0;
export const lock = ms => { lockedTill = performance.now() + ms; }; // stops a mashed button from skipping a screen that has just appeared
export const locked = () => performance.now() < lockedTill;

const focus = b => { if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
export function first(s = screen()) { // the button most people want on this screen
  if (!s) return null; const all = buttons(s), pick = q => all.find(b => b.matches(q));
  return (s.id === 'levels' ? all.filter(b => b.matches('.card')).find(b => b.dataset.fresh) || pick('.card') : s.id === 'closet' ? pick('#heroes [aria-pressed=true]') : s.id === 'options' ? pick('.opt') : pick('.go')) || all[0] || null;
}
export const focusFirst = () => focus(first());

export function move(dir) {
  const s = screen(); if (!s || locked()) return; const cur = current(s); if (!cur) return focusFirst();
  const a = cur.getBoundingClientRect(), all = buttons(s).filter(b => b !== cur), vert = dir === 'up' || dir === 'down', back = dir === 'up' || dir === 'left';
  const [lo, hi, l2, h2] = vert ? ['top', 'bottom', 'left', 'right'] : ['left', 'right', 'top', 'bottom'];
  let best = null, score = Infinity;
  for (const b of all) {
    const r = b.getBoundingClientRect(), gap = back ? a[lo] - r[hi] : r[lo] - a[hi]; if (gap < -6) continue;
    const aside = Math.max(0, r[l2] - a[h2], a[l2] - r[h2]), off = Math.abs(r[l2] + r[h2] - a[l2] - a[h2]) / 2;
    if (!vert && aside > 0) continue; // left and right stay on the same row
    const v = gap + aside * 2 + off * .15; if (v < score) { score = v; best = b; }
  }
  if (!best && vert) best = back ? all.at(-1) : all[0]; // wrap round
  focus(best);
}
export function confirm() { const s = screen(); if (!s || locked()) return; const b = current(s); if (b) b.click(); else focusFirst(); }

// ---- glyphs ----
const shape = { cross: '<path d="M5 5l14 14M19 5L5 19"/>', circle: '<circle cx="12" cy="12" r="8.5"/>', square: '<rect x="4.5" y="4.5" width="15" height="15"/>', triangle: '<path d="M12 4l9 15.5H3z"/>' };
const ps = (n, c) => `<span class="g gp" role="img" aria-label="${n}" style="--gc:${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${shape[n]}</svg></span>`;
const xb = (n, c) => `<span class="g gp" style="--gc:${c}">${n}</span>`, key = n => `<span class="g">${n}</span>`;
const GLYPHS = {
  touch: { cast: 'Zap', act: 'the gold button', jump: 'Tap Jump' },
  keys: { cast: `${key('J')} or click`, act: key('E'), jump: key('Space'), ok: key('Enter'), back: key('Esc'), move: key('W A S D'), pick: key('↑ ↓ ← →'), pause: key('Esc') },
  xbox: { cast: xb('X', '#6db3ff'), act: xb('B', '#ff7d72'), jump: xb('A', '#7fe07a'), ok: xb('A', '#7fe07a'), back: xb('B', '#ff7d72'), move: 'left stick', pick: 'D-pad', pause: key('Menu') },
  ps: { cast: ps('square', '#f5a3d0'), act: ps('circle', '#ff8a80'), jump: ps('cross', '#8dbdff'), ok: ps('cross', '#8dbdff'), back: ps('circle', '#ff8a80'), move: 'left stick', pick: 'D-pad', pause: key('Options') },
};
export const glyph = (device, k) => GLYPHS[device][k];
export const fill = (t, device) => t.replace(/\{(CAST|ACT|JUMP)\}/g, (_, k) => glyph(device, k.toLowerCase()));
