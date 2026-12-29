// Drawn key caps and controller buttons, and the text filler that swaps {jump} for the right one.
import { input, keysFor, keyName, usesMouse } from '../engine/input.js';
export const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const wrap = (cls, name, w, body) => `<span class="g ${cls}" role="img" aria-label="${esc(name)}"><svg viewBox="0 0 ${w} 40" style="width:${w / 40}em" aria-hidden="true">${body}</svg></span>`;
const round = (name, ink, mark) => wrap('pad', name, 40, `<circle cx="20" cy="20" r="18.500" class="gb"/><g stroke="${ink}" fill="none" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round">${mark}</g>`);
const word = (t, x, y, size, fill = '#fff3dc') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${fill}" class="gt">${t}</text>`;
const bumper = t => wrap('pad', t, 52, `<path d="M4 31V19Q4 8 16 8h20q12 0 12 11v12q0 2-2 2H6q-2 0-2-2Z" class="gb"/>${word(t, 26, 27, 17)}`);
const trigger = t => wrap('pad', t, 46, `<path d="M8 35Q4 35 4 30V17Q4 3 23 3t19 14v13q0 5-4 5Z" class="gb"/>${word(t, 23, 27, 17)}`);
const pill = (name, mark, w = 34) => wrap('pad', name, w, `<rect x="${w / 2 - 8}" y="4" width="16" height="32" rx="8" class="gb"/>${mark}`);
const stick = (t, how) => wrap('pad', t === 'L' ? 'Left stick' : 'Right stick', 40, `<circle cx="20" cy="20" r="18.500" class="gb"/><circle cx="20" cy="20" r="11" fill="#5b4a86"/>${word(t, 20, 25.500, 15)}${how === 'press' ? '<path d="M20 1v7M17 5l3 3.500L23 5" stroke="#ffcf5a" stroke-width="2.600" fill="none" stroke-linecap="round"/>' : '<g fill="#ffcf5a"><path d="M20 2.200 23 6h-6ZM20 37.800 17 34h6ZM2.200 20 6 17v6ZM37.800 20 34 23v-6Z"/></g>'}`);
const dpad = on => wrap('pad', 'D-pad ' + (on || ''), 40, `<path d="M14 3h12v11h11v12H26v11H14V26H3V14h11Z" class="gb" stroke-linejoin="round"/>${{ up: '<path d="M20 5.500 24 12h-8Z" fill="#ffcf5a"/>', down: '<path d="M20 34.500 16 28h8Z" fill="#ffcf5a"/>', left: '<path d="M5.500 20 12 16v8Z" fill="#ffcf5a"/>', right: '<path d="M34.500 20 28 24v-8Z" fill="#ffcf5a"/>' }[on] || '<circle cx="20" cy="20" r="3.500" fill="#ffcf5a"/>'}`);
const face = (t, c) => wrap('pad', t, 40, `<circle cx="20" cy="20" r="18.500" class="gb"/>${word(t, 20, 27.500, 21, c)}`);
export const PADS = {
  ps: {
    0: round('Cross', '#8dbdff', '<path d="m13 13 14 14M27 13 13 27"/>'), 1: round('Circle', '#ff8a80', '<circle cx="20" cy="20" r="8.500"/>'), 2: round('Square', '#f5a3d0', '<rect x="12.500" y="12.500" width="15" height="15"/>'), 3: round('Triangle', '#7fe0c0', '<path d="m20 10.500 9.200 16H10.800Z"/>'),
    4: bumper('L1'), 5: bumper('R1'), 6: trigger('L2'), 7: trigger('R2'), 8: pill('Create', '<path d="M13 1 11-3M17 0v-4M21 1l2-4" stroke="#fff3dc" stroke-width="2.400" stroke-linecap="round" transform="translate(0 14)"/>'), 9: pill('Options', '<path d="M13.500 15h7M13.500 20h7M13.500 25h7" stroke="#fff3dc" stroke-width="2.400" stroke-linecap="round"/>'),
    17: wrap('pad', 'Touchpad', 56, '<path d="M4 9q0-3 3-3h42q3 0 3 3l-2 20q-.6 5-6 5H12q-5.400 0-6-5Z" class="gb"/><circle cx="28" cy="19" r="4.500" fill="#ffcf5a"/>'),
  },
  xbox: { 0: face('A', '#8be27f'), 1: face('B', '#ff8a80'), 2: face('X', '#7fb8ff'), 3: face('Y', '#ffd45e'), 4: bumper('LB'), 5: bumper('RB'), 6: trigger('LT'), 7: trigger('RT'), 8: round('View', '#fff3dc', '<g stroke-width="2.400"><rect x="10.500" y="11" width="13" height="11"/><path d="M27 17h3v12H17v-3"/></g>'), 9: round('Menu', '#fff3dc', '<path stroke-width="3" d="M12.500 14h15M12.500 20h15M12.500 26h15"/>') },
};
const shared = { 10: stick('L', 'press'), 11: stick('R', 'press'), 12: dpad('up'), 13: dpad('down'), 14: dpad('left'), 15: dpad('right'), dpad: dpad(''), ls: stick('L'), rs: stick('R') };
export const padGlyph = (dev, i) => PADS[dev]?.[i] || shared[i] || '';
// The marks on the on-screen buttons. The same marks appear in the text, so "press this" always looks like the thing to press.
export const MARK = {
  jump: '<path d="M20 28V10M12.500 17.500 20 10l7.500 7.500M12 32h16"/>', dash: '<path d="m10 12 8 8-8 8M21 12l8 8-8 8"/>', zap: '<path d="M22.500 8 12.500 22h7l-2 10 10-14h-7Z"/>', use: '<path d="M10 12.500q0-3 3-3h14q3 0 3 3v9q0 3-3 3h-7l-6 5.500v-5.500h-1q-3 0-3-3Z"/><path d="M15.500 17h9"/>', tool: '<path d="M14 9v7q0 4 3.500 4T21 16V9M17.500 9v23M28 9c-4 3-4 11 0 12v11"/>',
  next: '<path d="M11 17a9.500 9.500 0 0 1 17-3M29 23a9.500 9.500 0 0 1-17 3M29 8.500V14.500h-6M11 31.500v-6h6"/>', aim: '<circle cx="20" cy="20" r="8"/><path d="M20 8v6M20 26v6M8 20h6M26 20h6"/>', pause: '<path stroke-width="4.500" d="M15.500 13v14M24.500 13v14"/>', recenter: '<circle cx="20" cy="20" r="3.500"/><circle cx="20" cy="20" r="9"/>', photo: '<path d="M9 15h5l2-3h8l2 3h5v14H9Z"/><circle cx="20" cy="21.500" r="4"/>',
  move: '<circle cx="20" cy="20" r="6" fill="#ffcf5a" stroke="none"/><path d="m20 7 3 3.500M20 7l-3 3.500M20 33l3-3.500M20 33l-3-3.500M7 20l3.500 3M7 20l3.500-3M33 20l-3.500 3M33 20l-3.500-3"/>', look: '<path d="M8 20h24M12.500 15 8 20l4.500 5M27.500 15l4.500 5-4.500 5"/>',
}; MARK.prev = MARK.next;
const INK = { jump: '#8dbdff', dash: '#ff8a80', zap: '#f5a3d0', use: '#7fe0c0', tool: '#ffcf5a', next: '#ffcf5a', prev: '#ffcf5a' }, NAMED = { jump: 'Jump button', dash: 'Dash button', zap: 'Zap button', use: 'Use button', tool: 'Utensil button', next: 'Swap button', prev: 'Swap button', aim: 'Aim button', pause: 'Pause button', recenter: 'Double tap', photo: 'Photo mode', move: 'Left thumb', look: 'Drag with the right thumb' };
export const thumbGlyph = a => (MARK[a] ? round(NAMED[a], INK[a] || '#fff3dc', MARK[a]) : '');
export const thumbMark = a => `<svg viewBox="4 4 32 32" aria-hidden="true"><g stroke="${INK[a] || '#fff3dc'}" fill="none" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round">${MARK[a]}</g></svg>`;
const PAD_OF = { jump: 0, dash: 1, zap: 2, use: 3, prev: 4, next: 5, aim: 6, tool: 7, photo: 8, recenter: 11, one: 12, two: 15, three: 13, four: 14, pause: 9, move: 'ls', look: 'rs', ok: 0, back: 1, alt: 2, tabs: null, pick: 'dpad' };

export const mouse = part => wrap('mouse', { left: 'Left click', right: 'Right click', wheel: 'Mouse wheel', middle: 'Middle click', move: 'Move the mouse' }[part], 34, `<rect x="4" y="2" width="26" height="36" rx="13" class="gb"/>${{ left: '<path d="M16 3.800C9 4 5.800 9 5.800 16H16Z" fill="#ffcf5a"/>', right: '<path d="M18 3.800C25 4 28.200 9 28.200 16H18Z" fill="#ffcf5a"/>' }[part] || ''}<path d="M17 4v12M5 16.500h24" stroke="#fff3dc" stroke-opacity=".5" stroke-width="1.600"/><rect x="14.700" y="8" width="4.600" height="8.500" rx="2.300" fill="${part === 'wheel' || part === 'middle' ? '#ffcf5a' : '#fff3dc'}"/>${part === 'move' ? '<path d="m17 21 0 12M11 27h12M17 20l-2.500 3h5ZM17 34l-2.500-3h5ZM10 27l3-2.500v5ZM24 27l-3-2.500v5Z" stroke="#ffcf5a" stroke-width="1.500" fill="#ffcf5a"/>' : ''}`);
export const trackpad = wrap('mouse', 'Two fingers on the trackpad', 54, '<rect x="3" y="5" width="48" height="30" rx="6" class="gb"/><circle cx="21" cy="20" r="5" fill="#ffcf5a"/><circle cx="33" cy="20" r="5" fill="#ffcf5a"/><path d="M10 16v8M44 16v8" stroke="#fff3dc" stroke-width="2.400" stroke-linecap="round"/>');
export const cap = name => `<kbd class="g key${name.length > 1 ? ' wide' : ''}">${esc(name)}</kbd>`;
export const keyCap = code => cap(keyName(code));
const caps = list => list.map(a => keyCap(keysFor(a)[0])).join('');

// The drawn symbol for an action on the device in use.
export function glyph(a, dev = input.device) {
  if (dev === 'touch') return thumbGlyph(a) || '';
  if (dev !== 'keys') return a === 'tabs' ? padGlyph(dev, 4) + padGlyph(dev, 5) : padGlyph(dev, PAD_OF[a] ?? a) || `<b>${esc(a)}</b>`;
  switch (a) {
    case 'move': return caps(['up', 'left', 'down', 'right']); case 'look': return input.pointer === 'trackpad' ? trackpad : mouse('move'); case 'pause': case 'back': return cap('Esc'); case 'ok': return cap('Enter'); case 'pick': return cap('↑') + cap('↓'); case 'tabs': return keyCap('KeyQ') + keyCap('KeyE'); case 'alt': return keyCap('KeyX');
  }
  if (usesMouse(a)) return mouse(a === 'zap' ? 'left' : 'right'); const k = keysFor(a)?.[0]; return k ? keyCap(k) : `<b>${esc(a)}</b>`;
}
// Safe HTML for a line of game text, with {actions} drawn.
export const fill = (t, dev) => esc(t).replace(/\{(\w+)\}/g, (_, a) => glyph(a, dev));
