import { Game } from './game.js';
import { LEVELS } from './levels.js';
import { HEROES, HATS } from './models.js';
import { initInput, input, release, rumble } from './input.js';
import { screen, focusFirst, glyph, fill, lock } from './menu.js';
import { unlock, silent, vol, applyVol, sfx, suspend, music } from './audio.js';
const $ = s => document.querySelector(s), KEY = 'spoonspell.v1';
const save = { levels: {}, bank: 0, hats: ['nightcap'], hat: 'nightcap', hero: 'wren', sfx: true, music: true, cozy: false, rumble: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
const int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
function load() { // take whatever is stored and make it safe to use
  let s; try { s = obj(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return; }
  save.levels = {}; for (const l of LEVELS) { const v = obj(s.levels)[l.id]; if (v && typeof v === 'object') save.levels[l.id] = { done: !!v.done, buttons: int(v.buttons), spoons: [0, 1, 2].map(i => !!(Array.isArray(v.spoons) && v.spoons[i])) }; }
  save.bank = int(s.bank); save.hats = ['nightcap', ...(Array.isArray(s.hats) ? s.hats : []).filter(h => h !== 'nightcap' && Object.hasOwn(HATS, h))]; if (save.hats.includes(s.hat)) save.hat = s.hat; if (typeof s.hero === 'string' && Object.hasOwn(HEROES, s.hero)) save.hero = s.hero;
  for (const k of ['sfx', 'music', 'cozy', 'calm', 'rumble']) if (typeof s[k] === 'boolean') save[k] = s[k]; vol.sfx = save.sfx; vol.music = save.music; input.rumble = save.rumble;
}
load(); const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
addEventListener('storage', e => { if (e.key === KEY) load(); }); addEventListener('pageshow', e => { if (e.persisted) load(); });
let G, sayT, said = '', tipT, last = {}, installEvt = null;
const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
let opener = null; // going back from a sub-screen returns to the button that opened it
const SUB = ['levels', 'closet', 'options', 'howto'], show = id => { const was = screen()?.id; if (SUB.includes(id) && !SUB.includes(was)) opener = document.activeElement; document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', e.id === id)); $('#hud').classList.toggle('on', !id); document.body.classList.toggle('playing', !id); hint(); if (!id) document.activeElement?.blur?.(); else if (!input.touch) { if (SUB.includes(was) && !SUB.includes(id) && opener && $('#' + id).contains(opener)) opener.focus({ preventScroll: true }); else focusFirst(); } };
const tip = t => { $('#tip').textContent = t; $('#tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('#tip').classList.remove('on'), 3500); };
const g = k => glyph(input.device, k);
function hint() { // what the buttons do right now, for the device last used
  if (input.touch) return; $('#keys').innerHTML = `Move ${g('move')} · Jump ${g('jump')} · Zap ${g('cast')} (hold to charge) · Tidy, dash or slam ${g('act')} · Pause ${g('pause')}`;
  const id = screen()?.id; $('#hint').innerHTML = id ? `<span>${g('pick')} Move</span><span>${g('ok')} Choose</span>${id === 'menu' ? '' : `<span>${g('back')} ${id === 'end' ? 'Title screen' : 'Back'}</span>`}` : '';
}
function device(d) { document.body.classList.toggle('touch', d === 'touch'); last.act = null; hint(); if (said) $('#say p').innerHTML = fill(said, d); }

const ui = {
  store, hud(g) { show(''); last = {}; this.hearts(g); this.spoons(g); this.boss(null); this.tidy(0); $('#say').classList.remove('on'); $('#spoons').style.display = g.rush ? 'none' : ''; $('#clock').style.display = g.rush ? '' : 'none'; said = ''; },
  hearts(g) { $('#hearts').innerHTML = Array.from({ length: g.maxHp }, (_, i) => `<i class="${i < g.p.hp ? '' : 'gone'}"></i>`).join(''); $('#hearts').setAttribute('aria-label', `${g.p.hp} of ${g.maxHp} biscuits`); },
  spoons(g) { $('#spoons').innerHTML = g.found.map(f => `<i class="${f ? 'got' : ''}"></i>`).join(''); },
  tick(g) { set('#score', String(g.score)); const m = g.mult(); set('#mult', m > 1 ? `×${m}` : ''); $('#mult').style.setProperty('--k', Math.max(0, g.comboT / 2.6)); if (g.rush) set('#clock', String(Math.ceil(g.rush.t))); if (g.boss) this.boss(g.boss.layers); },
  boss(n) { if (last.boss === n) return; last.boss = n; $('#boss').classList.toggle('on', n !== null); if (n !== null) $('#boss b').innerHTML = [0, 1, 2].map(i => `<i class="${i < n ? '' : 'gone'}"></i>`).join(''); },
  act(l, hot) { const k = l + hot; if (last.act === k) return; last.act = k; const b = $('#act'); b.classList.toggle('hot', hot); b.querySelector('span').textContent = l; const p = $('#prompt'); p.innerHTML = hot && !input.touch ? `${l === 'Tidy' ? 'Hold' : 'Press'} ${g('act')} to ${l.toLowerCase()}` : ''; p.classList.toggle('on', !!p.textContent); },
  tidy(k) { const v = Math.round(k * 100); if (last.tidy !== v) { last.tidy = v; $('#act').style.setProperty('--p', v); $('#prompt').style.setProperty('--p', v + '%'); } },
  say(t) { const e = $('#say'); said = t; e.querySelector('p').innerHTML = fill(t, input.device); e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 2600 + t.length * 48); },
  complete(g) {
    const L = g.level, n = g.found.filter(Boolean).length, next = LEVELS[LEVELS.indexOf(L) + 1]; $('#endT').textContent = L.rush ? 'Time!' : L.id === 'attic' ? 'The Academy is tidy!' : 'Tidied!'; $('#endS').textContent = L.rush ? `${g.score} buttons.${g.rec ? ' A new record.' : ` Your best is ${save.levels.rush.buttons}.`}` : L.id === 'attic' ? 'It lasted eleven minutes, which is a school record.' : 'The goose is impressed. The goose would never say so.';
    const m = L.rush ? [['Buttons', g.score, true], ['Best combo', '×' + g.best, g.best > 3]] : [['Finished', time(g.lt), true], ['Buttons', `${g.score} / ${L.target}`, g.score >= L.target], ['Golden spoons', `${n} / 3`, n === 3]]; $('#medals').innerHTML = m.map(([a, b, ok]) => `<li class="${ok ? 'ok' : ''}"><i></i><span>${a}</span><b>${b}</b></li>`).join('');
    $('#next').hidden = !next || L.rush || next.rush; $('#next').onclick = () => play(next.id); $('#again').onclick = () => play(L.id); lock(700); show('end'); },
};
const time = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
const play = id => { unlock(); sfx('ui'); release(); G.start(id); };
const home = () => { release(); G.title(); suspend(false); show('menu'); };
function pause() { if (G.mode === 'play' && !G.done) { G.mode = 'pause'; G.p.hold = 0; G.p.rdy = false; G.dirty = true; release(); suspend(true); show('pause'); } else if (G.mode === 'pause') resume(); }
function resume() { release(); G.mode = 'play'; suspend(false); show(''); }
const unlocked = i => i === 0 || !!save.levels[LEVELS[i === 3 ? 0 : i - 1].id]?.done;
function levels() {
  $('#cards').innerHTML = LEVELS.map((l, i) => { const s = save.levels[l.id], ok = unlocked(i); return `<button class="card ${l.id}" data-id="${l.id}" ${ok && !s?.done ? 'data-fresh="1"' : ''} ${ok ? '' : 'disabled'}><em>${l.rush ? '★' : i + 1}</em><strong>${l.name}</strong><small>${ok ? l.sub : 'Finish the ' + LEVELS[i === 3 ? 0 : i - 1].name + ' first'}</small><span>${s?.done ? `${s.buttons} buttons${l.rush ? '' : ` · ${s.spoons.filter(Boolean).length}/3 spoons`}` : ok ? 'New' : 'Locked'}</span></button>`; }).join('');
  $('#cards').querySelectorAll('button').forEach(b => b.onclick = () => play(b.dataset.id)); show('levels');
}
function closet() {
  $('#bank').textContent = save.bank; $('#heroes').innerHTML = Object.entries(HEROES).map(([k, h]) => `<button data-k="${k}" aria-pressed="${save.hero === k}"><i style="--a:${h.coat};--b:${h.skin}"></i><strong>${h.name}</strong><small>${h.perk}</small></button>`).join('');
  $('#hats').innerHTML = Object.entries(HATS).map(([k, h]) => { const own = save.hats.includes(k); return `<button data-k="${k}" aria-pressed="${save.hat === k}" ${own || save.bank >= h.cost ? '' : 'disabled'}><strong>${h.name}</strong><small>${save.hat === k ? 'Wearing' : own ? 'Wear' : h.cost + ' buttons'}</small></button>`; }).join('');
  $('#heroes').querySelectorAll('button').forEach(b => b.onclick = () => { save.hero = b.dataset.k; done(); }); $('#hats').querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (!save.hats.includes(k)) { save.bank -= HATS[k].cost; save.hats.push(k); sfx('spoon'); } save.hat = k; done(); });
  const done = () => { sfx('ui'); store(); const f = document.activeElement, q = f?.dataset.k && `#${f.parentElement.id} [data-k=${f.dataset.k}]`; const P = $('#closet .panel'), y = P.scrollTop; G.refreshHero(); closet(); P.scrollTop = y; if (q && !input.touch) $(q)?.focus({ preventScroll: true }); }; show('closet');
}
function options(back) { $('#optBack').onclick = () => show(back); document.querySelectorAll('[data-opt]').forEach(b => { b.setAttribute('aria-checked', save[b.dataset.opt]); b.onclick = () => { const k = b.dataset.opt; save[k] = !save[k]; b.setAttribute('aria-checked', save[k]); input.rumble = save.rumble; if (k === 'rumble') rumble(.6); vol.sfx = save.sfx; vol.music = save.music; applyVol(); store(); sfx('ui'); }; }); show('options'); }

// ---- back, full screen, sound ----
function back() { const s = screen(), id = s?.id; if (id === 'pause') resume(); else if (id === 'end') { sfx('ui'); home(); } else if (id === 'options') $('#optBack').click(); else if (id && id !== 'menu') s.querySelector('.back').click(); }
const doc = document, root = doc.documentElement, fsOn = () => doc.fullscreenElement || doc.webkitFullscreenElement, canFs = !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) && !matchMedia('(display-mode: fullscreen)').matches; let fsAsked = 0, fsLeft = -1e9;
async function fullscreen() {
  if (!canFs) return; fsAsked = performance.now();
  try { if (fsOn()) await (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); else { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' }); navigator.keyboard?.lock?.(['Escape'])?.catch(() => {}); } } // with the lock, Esc still pauses and holding it leaves full screen
  catch { tip('Press F on the keyboard for full screen'); } // browsers do not accept a gamepad button for this
}
function fsChange() {
  const on = !!fsOn(); $('#fsMenu').textContent = on ? 'Exit full screen' : 'Full screen'; $('#fsBtn').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  if (!on) { navigator.keyboard?.unlock?.(); if (performance.now() - fsAsked > 1000) { fsLeft = performance.now(); if (G.mode === 'play' && !G.done) pause(); } } // Esc left full screen without reaching the game
}
for (const t of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(t, fsChange);
doc.body.classList.toggle('nofs', !canFs);
const wake = () => { if (G.mode !== 'pause') unlock(); };
const padPress = () => setTimeout(() => { if (G.mode !== 'pause' && (vol.sfx || vol.music) && silent()) tip('Click or press any key once to turn the sound on'); }, 700); // same rule applies to sound

// ---- home screen install ----
const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!standalone && ios) $('#install').hidden = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone) $('#install').hidden = false; }); addEventListener('appinstalled', () => { $('#install').hidden = true; });
$('#install').onclick = async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#install').hidden = true; } else show('howto'); };
if ('serviceWorker' in navigator && window.SPOON_SW) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

try { G = new Game($('#c'), ui, save); } catch (e) { console.error(e); document.body.classList.add('nogl'); throw e; }
initInput($('#c'), [...document.querySelectorAll('.pad')], $('#stick'), { playing: () => G.mode === 'play', paused: () => G.mode === 'pause', pause: () => { if (performance.now() - fsLeft > 400) pause(); }, back: () => { if (performance.now() - fsLeft > 400) back(); }, device, fullscreen, padPress });
$('#play').onclick = () => { unlock(); sfx('ui'); levels(); }; $('#toCloset').onclick = () => { unlock(); closet(); }; $('#toOpt').onclick = () => { unlock(); options('menu'); }; $('#pauseBtn').onclick = pause; for (const b of ['#fsBtn', '#fsMenu']) $(b).onclick = () => { if (G.mode === 'play') $(b).blur(); fullscreen(); }; $('#resume').onclick = resume; $('#restart').onclick = () => { suspend(false); play(G.level.id); }; $('#pOpt').onclick = () => options('pause'); document.querySelectorAll('.home').forEach(b => b.onclick = home); document.querySelectorAll('.back').forEach(b => b.onclick = () => show('menu'));
addEventListener('pointerdown', wake); addEventListener('keydown', wake); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'play' && !G.done) pause(); suspend(true); } else { G.dirty = true; if (G.mode !== 'pause') suspend(false); } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => G.resize(), 60); }); $('#c').addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
G.title(); show('menu'); document.body.classList.add('ready'); const loop = t => { requestAnimationFrame(loop); G.frame(t); }; requestAnimationFrame(loop);
if (new URLSearchParams(location.search).has('test')) window.__spoon = { G, input, save, play, home, LEVELS };
