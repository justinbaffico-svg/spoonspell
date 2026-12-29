// Everything drawn over the game while playing: biscuits, buttons, ladles, utensils, speech, prompts, bosses, ceremonies.
// The game calls start, hearts, buttons, say, tick, ladle, won, boss, store and gift. All timing runs on the game's
// clock (tick), so pausing or freezing the game holds the interface still too.
import { sayVoice, readyVoice, hushVoice } from '../engine/voice.js';
import { input, keysFor } from '../engine/input.js';
import { TOOLS } from '../game/tools.js';
import { HEROES } from '../game/models.js';
import { fill, glyph, esc, thumbMark } from './glyphs.js';
import { lettering } from './letters.js';
import { biscuit, button, ladle as ladleArt, TOOL_ART, face } from './icons.js';

const TOOL_TEXT = {
  spatula: ['Spatula of Flipping', 'Turns things over. Where the shelves are striped, it turns you over too.'],
  fork: ['Grappling Fork', 'Aim at a brass hook and hold on. Also fetches things that would rather stay.'],
  pin: ['Rolling Pin', 'Climb on and go. Flattens most arguments and several walls.'],
  whisk: ['Whisk of Weather', 'Stirs up a small whirlwind that carries whatever it catches, including you.'],
};
const SPEAKERS = { goose: 'The Goose', toasterrible: 'The Toasterrible', kraken: 'The Rinse Kraken', biggravy: 'Big Gravy' };
const ORDER = ['spatula', 'fork', 'pin', 'whisk'], IDLE = 6;
// Which utensil is in hand, wherever the hero keeps it.
export const inHand = G => { const t = G.p?.tools || {}, own = G.save.tools, n = [t.now, t.current, t.sel, t.tool, G.save.tool].find(x => typeof x === 'string' && own.includes(x)); return n || own[0] || null; };

const press = (a, cls = '') => `<button tabindex="-1" class="b ${cls || a}" data-act="${a}" aria-label="${a}">${thumbMark(a)}</button>`;
const HTML = `
<div id="hud"><div id="edge"></div><div id="touch"><div class="ring"><i></i></div>${press('jump')}${press('zap')}${press('dash')}${press('use')}${press('aim')}${press('pause')}</div><div class="safe">
  <div id="status"><div id="health" role="img"></div><div id="ladles" role="img"></div></div>
  <div id="purse">${button}<b>0</b><em></em></div>
  <div id="boss"><span></span><div class="bar"><i class="ghost"></i><i class="fill"></i><u></u><u></u></div></div>
  <div id="card" aria-live="polite"></div>
  <div id="cheer" aria-live="polite"></div>
  <div id="speech" role="status"><div class="portrait"></div><div class="words"><strong></strong><p></p></div></div>
  <div id="prompt"></div>
  <div id="tool"></div>
</div><div id="mark"></div></div>
<div id="menus"></div><div id="photo"></div>
<div id="curtain"><div class="hole"></div><div class="note"><div class="stir">${TOOL_ART.whisk}</div><p></p></div></div>
<div id="toasts" role="status"></div>`;

export class UI {
  constructor(save, keeper = null) { this.save = save; this.keeper = keeper; this.app = null; this.root = document.getElementById('ui'); this.root.innerHTML = HTML; this.last = {}; this.queue = []; this.clear(); }
  $(s) { return this.root.querySelector(s); }
  // Sets text, HTML or a class only when it differs, so the page is not laid out again every frame.
  put(sel, html) { if (this.last[sel] === html) return false; this.last[sel] = html; this.$(sel).innerHTML = html; return true; }
  flip(sel, cls, on) { const k = sel + '.' + cls; if (this.last[k] === !!on) return; this.last[k] = !!on; this.$(sel).classList.toggle(cls, !!on); }
  clear() { hushVoice(); this.queue = []; this.line = null; this.cards = 0; this.cheerT = 0; this.idle = 0; this.hurtT = 0; this.gainT = 0; this.gained = 0; this.toolT = 0; this.run = { got: [], fresh: 0 }; for (const s of ['#speech', '#card', '#cheer', '#prompt', '#boss', '#tool']) this.flip(s, 'on', false); this.flip('#edge', 'ouch', false); }
  visible(on) { this.$('#hud').classList.toggle('on', on); }

  // ---- called by the game ----
  start(G) {
    this.G = G; const L = G.level, s = this.save; this.clear(); this.last = {}; this.root.querySelectorAll('.on').forEach(e => { if (e.id !== 'hud') e.classList.remove('on'); }); this.visible(true); s.seen ||= []; if (!L.hidden && !s.seen.includes(L.id)) s.seen.push(L.id); if (!L.hidden) { s.last = L.id; s.check = 0; }
    this.hp = null; this.hearts(G.p); this.pips(); this.last.count = G.buttons; this.$('#purse b').textContent = G.buttons; this.showTool(G, true); this.titleCard(L); this.store(); this.app?.entered(L);
  }
  hearts(p) {
    const hp = Math.max(0, p.hp), was = this.hp, el = this.$('#health'); this.hp = hp; if (el.children.length !== p.maxHp || was === null) el.innerHTML = Array.from({ length: p.maxHp }, (_, i) => `<span>${biscuit(i < hp)}</span>`).join(''); else [...el.children].forEach((c, i) => { const on = i < hp; if (on === i < was) return; c.innerHTML = biscuit(on); c.className = on ? 'back' : 'lost'; });
    el.setAttribute('aria-label', `${hp} of ${p.maxHp} biscuits`); this.flip('#status', 'low', hp === 1); this.flip('#edge', 'low', hp === 1); if (was !== null && hp < was) { this.hurtT = .5; this.flip('#edge', 'ouch', true); this.flip('#status', 'ouch', true); } this.wake();
  }
  buttons(G) { const up = G.buttons - (this.last.count ?? 0); this.last.count = G.buttons; this.$('#purse b').textContent = G.buttons; if (up > 0) { this.gained = this.gainT > 0 ? this.gained + up : up; this.gainT = 1.4; this.$('#purse em').textContent = '+' + this.gained; this.flip('#purse', 'gain', true); } this.wake(); }
  // Lines wait their turn; the same line is never said twice in a row, and a long queue drops its oldest chatter.
  say(text, who = 'goose') { if (this.line?.text === text || this.queue.some(q => q.text === text)) return; this.queue.push({ text, who }); readyVoice(text); if (this.queue.length > 3) this.queue.shift(); if (!this.line) this.nextLine(); }
  tick(G, dt) {
    const s = this.save; s.time = (s.time || 0) + dt; this.idle += dt; if (input.looked > .1 && G.p.vel.lengthSq() < .2) this.still = (this.still || 0) + dt; else this.still = 0;
    this.speak(dt); this.asks(G); this.timers(dt); this.showTool(G); this.aimMark(G); if (input.hit.photo) this.app?.photo();
    this.flip('#hud', 'quiet', s.opts.hudFade !== false && this.idle > IDLE && this.hp > 1); if (G.p.mode === 'fly' !== this.flying) { this.flying = G.p.mode === 'fly'; this.flip('#hud', 'flying', this.flying); }
  }
  ladle(G, i, fresh) {
    this.run.got.push(i); if (fresh) this.run.fresh++; this.pips(i); this.wake(); const L = G.level, name = L.ladles[i] || 'Golden Ladle', all = this.save.levels[L.id]?.filter(Boolean).length || 1;
    this.cheer(`<div class="rays"></div><div class="prize big">${ladleArt(true)}</div>${lettering(fresh ? 'Golden Ladle!' : 'Old Friend', { pipe: true })}<h3>${esc(name)}</h3><p class="pips">${L.ladles.map((_, k) => ladleArt(!!this.save.levels[L.id]?.[k])).join('')}<span>${fresh ? `${all} of ${L.ladles.length} in this level` : 'You had this one already. It is pleased to see you.'}</span></p>`, 'ladle-won', i === 0 ? 2.6 : 4.2);
  }
  won(G) { this.save.check = 0; this.flip('#cheer', 'on', false); this.app?.won(G, this.run); }
  boss(name, k = 1) { if (name === null || k === null || name === undefined) { this.flip('#boss', 'on', false); return; } if (this.last.bossName !== name) { this.last.bossName = name; this.$('#boss span').textContent = name; } if (!this.last['#boss.on']) { this.cards = 0; this.flip('#card', 'on', false); } this.flip('#boss', 'on', true); this.$('#boss').style.setProperty('--k', Math.max(0, Math.min(1, k))); this.$('#boss .bar').setAttribute('aria-label', Math.round(k * 100) + '%'); }
  store() { this.keeper?.store(); }
  gift(tool) {
    const [name, text] = TOOL_TEXT[tool] || [TOOLS[tool]?.name || tool, '']; this.wake(); this.showTool(this.G, true);
    this.cheer(`<div class="rays"></div><div class="prize china">${TOOL_ART[tool] || TOOL_ART.spoon}</div><div class="gift-text"><small>New utensil</small>${lettering(name, { pipe: true, align: 'start' })}<p>${esc(text)}</p><p class="how" data-fill="{tool} Use it${this.save.tools.length > 1 ? '   {next} Swap utensils' : ''}"></p></div>`, 'gift-won', 7);
  }

  // The goose's hat stall in the hub opens this.
  wardrobe() { this.app?.stall(); }
  tool() { if (this.G?.p) this.showTool(this.G); }

  // ---- pieces ----
  wake() { this.idle = 0; this.flip('#hud', 'quiet', false); }
  pips(just = -1) { const L = this.G.level, got = this.save.levels[L.id] || []; this.put('#ladles', L.hub || !L.ladles.length ? '' : L.ladles.map((_, i) => `<span class="${i === just ? 'just' : ''}">${ladleArt(!!got[i])}</span>`).join('')); this.$('#ladles').setAttribute('aria-label', `${got.filter(Boolean).length} of ${L.ladles.length} ladles`); }
  titleCard(L) { if (this.app?.plain) return; const big = !L.hub || !this.seenHub; if (L.hub) this.seenHub = true; this.$('#card').innerHTML = `${lettering(L.name, { pipe: true })}<p>${esc(L.sub || '')}</p>`; this.$('#card').className = big ? '' : 'small'; this.last['#card.on'] = false; this.flip('#card', 'on', true); this.cards = big ? 4.6 : 2.8; }
  cheer(html, cls, secs) { const e = this.$('#cheer'); e.className = cls; e.innerHTML = html; this.refill(e); void e.offsetWidth; this.last['#cheer.on'] = false; this.flip('#cheer', 'on', true); this.cheerT = secs; this.flip('#card', 'on', false); this.cards = 0; }
  timers(dt) { const run = (k, sel, cls = 'on') => { if (this[k] > 0 && (this[k] -= dt) <= 0) this.flip(sel, cls, false); }; run('cards', '#card'); run('cheerT', '#cheer'); run('gainT', '#purse', 'gain'); run('toolT', '#tool', 'fresh'); if (this.hurtT > 0 && (this.hurtT -= dt) <= 0) { this.flip('#edge', 'ouch', false); this.flip('#status', 'ouch', false); } }
  // The question the world is asking, such as "{use} Whisk away".
  asks(G) { const t = G.wanted || ''; if (t) { if (this.put('#prompt', this.html(t))) this.$('#prompt').dataset.act = /\{(use|zap|tool|next|jump|dash)\}/.exec(t)?.[1] || ''; this.wake(); } this.flip('#prompt', 'on', !!t); this.flip('#touch', 'ask', t.includes('{use}')); }
  html(t) { const k = input.device + input.pointer + (input.recent.zap || '') + (input.recent.tool || '') + '|' + t; if (!this.memo || this.memo.size > 80) this.memo = new Map(); if (!this.memo.has(k)) this.memo.set(k, fill(t)); return this.memo.get(k); }
  refill(e) { e.querySelectorAll('[data-fill]').forEach(x => { x.innerHTML = fill(x.dataset.fill); }); }
  // Prompts, speech and cards change their symbols the moment another device is picked up.
  device() { this.memo = null; this.last['#prompt'] = null; this.last['#tool'] = null; if (this.line) this.words(this.line); this.refill(this.$('#cheer')); if (this.G?.p) this.showTool(this.G, true); }
  toast(text, icon = '', secs = 4) { const box = this.$('#toasts'), t = document.createElement('div'); t.innerHTML = `${icon}<span>${fill(text)}</span>`; [...box.children].filter(c => c.textContent === t.textContent).forEach(c => c.remove()); box.append(t); requestAnimationFrame(() => t.classList.add('on')); setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, secs * 1000); while (box.children.length > 3) box.firstChild.remove(); }

  // ---- speech ----
  nextLine() { const l = this.line = this.queue.shift() || null; if (!l) { this.flip('#speech', 'on', false); return; } l.n = 0; l.wait = 0; l.age = 0; l.secs = this.save.opts.voice ? sayVoice(l.text) : 0; this.$('#speech .portrait').innerHTML = face(l.who); this.$('#speech strong').textContent = SPEAKERS[l.who] || HEROES[l.who]?.name || l.who; this.words(l); this.flip('#speech', 'on', true); }
  // Every letter is on the page from the start, only hidden, so the card never changes size while it is being typed.
  words(l) { const p = this.$('#speech p'), parts = l.text.split(/(\{\w+\})/); p.innerHTML = parts.map(t => (/^\{\w+\}$/.test(t) ? `<span class="c">${glyph(t.slice(1, -1))}</span>` : [...t].map(c => `<span class="c">${esc(c)}</span>`).join(''))).join(''); p.setAttribute('aria-label', l.text.replace(/[{}]/g, '')); l.el = p.children; l.len = l.el.length; for (let i = 0; i < Math.floor(l.n); i++) l.el[i]?.classList.add('s'); }
  speak(dt) {
    const l = this.line; if (!l) return; l.age += dt; const pace = l.secs ? Math.max(24, l.len / l.secs * 1.12) : this.queue.length ? 70 : 44; /* recorded lines are typed at the speed they are spoken */ if (l.n < l.len) { const from = Math.floor(l.n); l.n = Math.min(l.len, l.n + dt * pace); for (let i = from; i < Math.floor(l.n); i++) l.el[i].classList.add('s'); this.flip('#speech', 'talking', l.n < l.len); return; }
    l.wait += dt; if (l.secs ? l.age > l.secs + (this.queue.length ? .45 : 1.5) : l.wait > (1.7 + l.len * .038) * (this.queue.length ? .6 : 1)) this.nextLine();
  }

  // ---- utensils ----
  showTool(G, force) {
    const own = ORDER.filter(t => this.save.tools.includes(t)), now = inHand(G); if (!own.length || !now) { this.flip('#tool', 'on', false); return; } const key = now + own.length + input.device + input.pointer + (input.recent.tool || ''); if (!force && this.last.toolKey === key) return; const changed = this.last.toolNow && this.last.toolNow !== now; this.last.toolKey = key; this.last.toolNow = now;
    const i = own.indexOf(now), thumbs = input.device === 'touch', side = d => (own.length > (d < 0 ? 2 : 1) && !(thumbs && d < 0) ? `<button tabindex="-1" data-act="${d < 0 ? 'prev' : 'next'}" class="side ${d < 0 ? 'before' : 'after'}">${TOOL_ART[own[(i + d + own.length) % own.length]]}${thumbs ? '' : glyph(d < 0 ? 'prev' : 'next')}</button>` : '');
    this.$('#tool').innerHTML = `${side(-1)}<div class="main" data-act="tool">${TOOL_ART[now]}${thumbs ? '' : glyph('tool')}</div>${side(1)}<span class="name">${esc(TOOL_TEXT[now]?.[0] || now)}</span>`; this.flip('#tool', 'on', true); if (changed) { this.wake(); this.flip('#tool', 'fresh', false); void this.$('#tool').offsetWidth; this.flip('#tool', 'fresh', true); this.toolT = 1.6; }
  }
  // High-contrast target marks that differ by shape, not colour: a diamond for creatures, a ring for things.
  aimMark(G) {
    const t = this.save.opts.targets ? G.p.tools?.mark : null, ok = t && !t.dead; this.flip('#mark', 'on', ok); if (!ok) return; const v = this.v ||= G.p.pos.clone(); t.heart(v).project(G.view.cam); if (v.z > 1) { this.flip('#mark', 'on', false); return; }
    this.flip('#mark', 'foe', t.foe); this.$('#mark').style.transform = `translate(${((v.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - v.y * .5) * innerHeight).toFixed(1)}px)`;
  }
}
export { TOOL_TEXT, keysFor };
