// The game's own hand lettering: every letter is a few pen strokes, as if piped in icing.
// The same strokes draw flat titles (SVG, piped on stroke by stroke) and the solid logo (tubes in the title scene).
// Each entry is [width, path]. The path uses only M, L and C with absolute numbers; letters are 10 tall, y down.
const O = 'M4.4 0 C10.2 0 10.2 10 4.4 10 C-1.4 10 -1.4 0 4.4 0';
const PEN = {
  A: [8, 'M0 10 L4 0 L8 10 M1.7 6.8 C3.4 6.2 4.8 6.2 6.4 6.8'], B: [6.8, 'M0 .2 L0 10 M0 .2 C8 -1 8 5 1.4 4.7 C9 4.6 8.6 10.8 0 9.9'], C: [7.2, 'M7.2 1.9 C5.4 -1 0 -.6 0 5 C0 10.6 5.4 11 7.2 8.1'], D: [7.6, 'M0 0 L0 10 C10 10.6 10 -.6 0 0'],
  E: [6, 'M6 .2 C4 -.2 2 0 0 .2 L0 9.8 C2 10.1 4 10.1 6 9.7 M0 4.9 L4.8 4.7'], F: [6, 'M6 .2 C4 -.2 2 0 0 .2 L0 10 M0 5 L4.6 4.8'], G: [7.6, 'M7.2 1.8 C5.4 -1 0 -.6 0 5 C0 11 7.6 11.2 7.6 5.8 L4.6 5.8'], H: [7.2, 'M0 0 L0 10 M7.2 0 L7.2 10 M0 5.2 C2.4 4.6 4.8 4.6 7.2 5'],
  I: [0, 'M0 0 L0 10'], J: [5, 'M5 0 L5 6.8 C5 11 .4 11 0 7.6'], K: [6.8, 'M0 0 L0 10 M6.4 0 C4.6 3 2.6 4.8 0 6 M2 4.8 C3.6 6 5.4 8 6.8 10'], L: [5.6, 'M0 0 L0 9.8 C2 10.1 3.8 10 5.6 9.6'],
  M: [9.6, 'M0 10 L1 0 L4.8 6.8 L8.6 0 L9.6 10'], N: [7, 'M0 10 L0 0 L7 10 L7 0'], O: [8.8, O], P: [6.6, 'M0 10 L0 .2 C8.6 -1.2 8.6 6.8 0 5.8'], Q: [8.8, O + ' M5.6 7.2 L8.8 10.6'], R: [6.8, 'M0 10 L0 .2 C8.4 -1.2 8.4 6.2 0 5.5 M2.8 5.6 C4.4 6.6 5.6 8.2 6.8 10'],
  S: [6.6, 'M6.3 1.7 C4.8 -.8 .2 -.6 .3 2.6 C.5 5.6 6.6 4.2 6.6 7.4 C6.6 10.8 1.2 10.8 0 8.2'], T: [7.6, 'M0 .3 C2.6 -.1 5 -.1 7.6 .2 M3.8 .1 L3.8 10'], U: [7, 'M0 0 L0 6 C0 11.4 7 11.4 7 6 L7 0'], V: [7.6, 'M0 0 L3.8 10 L7.6 0'],
  W: [11, 'M0 0 L2.6 10 L5.5 2.6 L8.4 10 L11 0'], X: [7, 'M0 0 L7 10 M7 0 L0 10'], Y: [7.4, 'M0 0 L3.7 5.2 M7.4 0 L3.7 5.2 L3.7 10'], Z: [6.8, 'M0 .2 L6.6 .2 L0 9.8 L6.8 9.8'],
  0: [7, 'M3.5 0 C8.2 0 8.2 10 3.5 10 C-1.2 10 -1.2 0 3.5 0'], 1: [2.4, 'M0 2 L2.4 0 L2.4 10'], 2: [6.4, 'M.2 2.4 C.8 -1 6.4 -.8 6.2 2.8 C6 5.4 2 7.4 0 9.8 L6.4 9.8'], 3: [6.2, 'M.2 1.4 C2 -.8 6 -.4 5.8 2.4 C5.7 4.4 4 4.8 2.4 4.8 C4.6 4.7 6.2 5.6 6.2 7.4 C6.2 10.8 1.4 10.8 0 8.6'],
  4: [6.8, 'M5 10 L5 0 L0 7 L6.8 7'], 5: [6.2, 'M5.8 0 L1 0 L.6 4.4 C3 3.2 6.2 4 6.2 6.8 C6.2 10.6 1.6 10.8 0 8.6'], 6: [6.6, 'M5.6 .4 C2.4 1 0 4 0 7 C0 11 6.6 11 6.6 7 C6.6 3.6 1.4 3.4 .3 6'], 7: [6.4, 'M0 .2 L6.4 .2 C4 3 2.6 6 2.2 10'], 8: [6.4, 'M3.2 4.7 C-.6 4.5 -.2 0 3.2 0 C6.6 0 7 4.5 3.2 4.7 C-1.2 5 -1 10 3.2 10 C7.4 10 7.6 5 3.2 4.7'], 9: [6.6, 'M6.3 4 C5.2 6.6 0 6.4 0 3 C0 -1 6.6 -1 6.6 3 C6.6 6 4.2 9 1 9.6'],
  "'": [.4, 'M.4 0 L0 2.4'], '’': [.4, 'M.4 0 L0 2.4'], ',': [.6, 'M.6 9.4 L0 12'], '.': [0, 'M0 9.8 L0 9.9'], ':': [0, 'M0 3.4 L0 3.5 M0 8.8 L0 8.9'], '!': [0, 'M0 0 L0 6.4 M0 9.7 L0 9.8'], '?': [5.8, 'M0 2 C.6 -1 6 -.8 5.8 2.6 C5.6 4.8 3 4.8 3 7 M3 9.7 L3 9.8'], '-': [3.4, 'M0 5.2 L3.4 5'], '&': [8, 'M8 10 L2 3.4 C.4 1.4 1.8 0 3.2 0 C5.6 0 5.6 3 3 4.4 C-1.6 6.6 -.4 10 2.8 10 C5.6 10 7 8 7.6 5.6'], '+': [6, 'M3 2 L3 8 M0 5 L6 5'], '×': [5, 'M0 2.8 L5 7.8 M5 2.8 L0 7.8'], '/': [4, 'M4 0 L0 10'],
};
const GAP = 3.1, SPACE = 5;
// The same letter always leans the same way in the same place, so titles never flicker between redraws.
const wobble = i => Math.sin(i * 12.9898 + 4.1) * .5 + Math.sin(i * 5.233) * .5;

// Lays a line out: a list of { ch, x, y, turn, k (size), d } plus the total width. big: first letters of words are larger.
export function lay(text, { big = 1.28, bounce = 1 } = {}) {
  const out = [], small = [...text.matchAll(/(?<=\s)(in|of|and|the|a|is|to|for)(?=\s)/gi)].map(m => [m.index, m.index + m[0].length]); let x = 0, first = true; [...text.toUpperCase()].forEach((ch, i) => {
    if (ch === ' ') { x += SPACE; first = true; return; } const p = PEN[ch]; if (!p) return; const tiny = small.some(([a, b]) => i >= a && i < b), k = tiny ? .78 : first && /[A-Z]/.test(ch) ? big : 1, // little words sit back, as on a shop sign
      w = wobble(i + ch.charCodeAt(0));
    out.push({ ch, x, y: 10 - 10 * k + w * .55 * bounce, turn: w * 3.2 * bounce, k, w: p[0] * k, d: p[1] }); x += p[0] * k + GAP; first = /[-&:]/.test(ch) ? first : false;
  }); return { list: out, width: Math.max(1, x - GAP) };
}
const strokes = d => d.split(/(?=M)/).map(s => s.trim());

// An SVG title. Three passes of the same strokes: a dark edge, the icing, and a lick of light along the top.
// options: { pipe: true } draws it on over time; lines: extra lines come from "\n"; align: 'start' or 'middle'.
export function lettering(text, { pipe = false, align = 'middle', cls = '', bounce = 1 } = {}) {
  const rows = text.split('\n').map(t => lay(t, { bounce })), W = Math.max(...rows.map(r => r.width)), H = rows.length * 16.5 - 3.5; let edge = '', fill = '', shine = '', n = 0; const all = rows.reduce((s, r) => s + r.list.length, 0);
  rows.forEach((r, j) => { const ox = align === 'middle' ? (W - r.width) / 2 : 0; for (const g of r.list) {
    const at = `transform="translate(${(g.x + ox).toFixed(2)} ${(g.y + j * 16.5).toFixed(2)}) rotate(${g.turn.toFixed(2)} ${(g.w / g.k / 2).toFixed(2)} 5) scale(${g.k})"`, t = pipe ? ` style="--i:${(n / all).toFixed(3)}"` : ''; n++;
    const paths = strokes(g.d).map(d => `<path d="${d}" pathLength="1"/>`).join(''); edge += `<g ${at}${t}>${paths}</g>`; fill += `<g ${at}${t}>${paths}</g>`; shine += `<g ${at}${t}>${paths}</g>`; } });
  const pad = 3.4; return `<svg class="letters ${pipe ? 'pipe' : ''} ${cls}" viewBox="${-pad} ${-pad - 1.6} ${(W + pad * 2).toFixed(2)} ${(H + pad * 2 + 1.6).toFixed(2)}" style="--rows:${rows.length};--w:${((W + pad * 2) / (H + pad * 2 + 1.6)).toFixed(3)}" role="img" aria-label="${text.replace(/\n/g, ' ').replace(/[&<>"]/g, '')}"><g class="edge">${edge}</g><g class="icing">${fill}</g><g class="shine">${shine}</g></svg>`;
}
// Strokes as lists of points, for building tubes. Returns [[ [x, y], ... ], ...] with y up and the letter's foot at 0.
export function outline(ch, steps = 14) {
  return strokes(PEN[ch][1]).map(s => { const t = s.match(/[MLC]|-?[\d.]+/g), pts = []; let i = 0, x = 0, y = 0; const num = () => +t[i++], put = (a, b) => { const q = pts.at(-1); if (!q || Math.hypot(q[0] - a, q[1] - (10 - b)) > .02) pts.push([a, 10 - b]); };
    while (i < t.length) { const c = t[i++]; if (c === 'M') { x = num(); y = num(); put(x, y); } else if (c === 'L') { const a = num(), b = num(); for (let k = 1; k <= 4; k++) put(x + (a - x) * k / 4, y + (b - y) * k / 4); x = a; y = b; } else { const p = [x, y]; for (let k = 0; k < 6; k++) p.push(num()); for (let k = 1; k <= steps; k++) { const v = k / steps, u = 1 - v, q = j => u * u * u * p[j] + 3 * u * u * v * p[j + 2] + 3 * u * v * v * p[j + 4] + v * v * v * p[j + 6]; put(q(0), q(1)); } x = p[6]; y = p[7]; } } return corners(pts); }).flat();
}
// Cuts a stroke wherever it turns sharply, so tubes meet at a round joint instead of pinching.
function corners(pts) { const out = [[pts[0]]]; for (let i = 1; i < pts.length; i++) { out.at(-1).push(pts[i]); const a = pts[i - 1], b = pts[i], c = pts[i + 1]; if (!c) continue; const t = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])), turn = Math.min(t, Math.PI * 2 - t); if (turn > .6) out.push([b]); } return out; }
