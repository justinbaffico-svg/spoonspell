// Moving around menus with arrows, sticks and D-pads. Works out the nearest thing in a direction from where things
// really are on the screen, so any layout can be walked without describing it twice.
const alive = b => !b.disabled && b.getClientRects().length > 0;
export const stops = root => [...root.querySelectorAll('[data-nav]')].filter(alive);
export const current = root => { const a = document.activeElement?.closest?.('[data-nav]'); return a && root.contains(a) && alive(a) ? a : null; };
export function focus(b) { if (!b) return; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); }
export const first = root => stops(root).find(b => b.dataset.nav === 'first') || stops(root)[0] || null;

// Returns true if something new was focused. Moving off the end wraps round, but only up and down.
export function move(root, dir) {
  const cur = current(root); if (!cur) { focus(first(root)); return true; } const a = cur.getBoundingClientRect(), all = stops(root).filter(b => b !== cur), vert = dir === 'up' || dir === 'down', back = dir === 'up' || dir === 'left', [lo, hi, l2, h2] = vert ? ['top', 'bottom', 'left', 'right'] : ['left', 'right', 'top', 'bottom'], slack = Math.min(a.width, a.height) * .3;
  let best = null, score = Infinity;
  for (const b of all) { const r = b.getBoundingClientRect(), gap = back ? a[lo] - r[hi] : r[lo] - a[hi]; if (gap < -slack) continue; const aside = Math.max(0, r[l2] - a[h2], a[l2] - r[h2]), off = Math.abs(r[l2] + r[h2] - a[l2] - a[h2]) / 2; if (!vert && aside > a.height * .4) continue; const v = Math.max(0, gap) + aside * 2 + off * .2; if (v < score) { score = v; best = b; } }
  if (!best && vert) { const edge = all.map(b => [b, b.getBoundingClientRect()]).sort((x, y) => (back ? y[1].bottom - x[1].bottom : x[1].top - y[1].top) || Math.abs(x[1].left - a.left) - Math.abs(y[1].left - a.left)); best = edge[0]?.[0]; }
  if (!best) return false; focus(best); return true;
}
