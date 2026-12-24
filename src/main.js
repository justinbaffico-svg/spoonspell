import { Game } from './game.js';
import { LEVELS } from './levels.js';
import { HEROES, HATS } from './models.js';
import { initInput, input, release } from './input.js';
import { unlock, vol, applyVol, sfx, suspend, music } from './audio.js';
const $ = s => document.querySelector(s), KEY = 'spoonspell.v1';
const save = { levels: {}, bank: 0, hats: ['nightcap'], hat: 'nightcap', hero: 'wren', sfx: true, music: true, cozy: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
const int = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
function load() { // take whatever is stored and make it safe to use
  let s; try { s = obj(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return; }
  save.levels = {}; for (const l of LEVELS) { const v = obj(s.levels)[l.id]; if (v && typeof v === 'object') save.levels[l.id] = { done: !!v.done, buttons: int(v.buttons), spoons: [0, 1, 2].map(i => !!(Array.isArray(v.spoons) && v.spoons[i])) }; }
  save.bank = int(s.bank); save.hats = ['nightcap', ...(Array.isArray(s.hats) ? s.hats : []).filter(h => h !== 'nightcap' && Object.hasOwn(HATS, h))]; if (save.hats.includes(s.hat)) save.hat = s.hat; if (typeof s.hero === 'string' && Object.hasOwn(HEROES, s.hero)) save.hero = s.hero;
  for (const k of ['sfx', 'music', 'cozy', 'calm']) if (typeof s[k] === 'boolean') save[k] = s[k]; vol.sfx = save.sfx; vol.music = save.music;
}
load(); const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
addEventListener('storage', e => { if (e.key === KEY) load(); }); addEventListener('pageshow', e => { if (e.persisted) load(); });
let G, sayT, last = {}, installEvt = null;
const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
const show = id => { document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', e.id === id)); $('#hud').classList.toggle('on', !id); document.body.classList.toggle('playing', !id); const f = id && $('#' + id + ' .go'); if (f && !input.touch) f.focus({ preventScroll: true }); };
const KEYS = t => t.replace('{CAST}', input.touch ? 'Zap' : 'J or click').replace('{ACT}', input.touch ? 'the gold button' : 'E').replace('{JUMP}', input.touch ? 'Tap Jump' : 'Space');

const ui = {
  store, hud(g) { show(''); last = {}; this.hearts(g); this.spoons(g); this.boss(null); this.tidy(0); $('#say').classList.remove('on'); $('#spoons').style.display = g.rush ? 'none' : ''; $('#clock').style.display = g.rush ? '' : 'none'; $('#keys').textContent = 'Move WASD · Jump Space · Zap J or click (hold to charge) · Tidy, dash or slam E'; },
  hearts(g) { $('#hearts').innerHTML = Array.from({ length: g.maxHp }, (_, i) => `<i class="${i < g.p.hp ? '' : 'gone'}"></i>`).join(''); $('#hearts').setAttribute('aria-label', `${g.p.hp} of ${g.maxHp} biscuits`); },
  spoons(g) { $('#spoons').innerHTML = g.found.map(f => `<i class="${f ? 'got' : ''}"></i>`).join(''); },
  tick(g) { set('#score', String(g.score)); const m = g.mult(); set('#mult', m > 1 ? `×${m}` : ''); $('#mult').style.setProperty('--k', Math.max(0, g.comboT / 2.6)); if (g.rush) set('#clock', String(Math.ceil(g.rush.t))); if (g.boss) this.boss(g.boss.layers); },
  boss(n) { if (last.boss === n) return; last.boss = n; $('#boss').classList.toggle('on', n !== null); if (n !== null) $('#boss b').innerHTML = [0, 1, 2].map(i => `<i class="${i < n ? '' : 'gone'}"></i>`).join(''); },
  act(l, hot) { const k = l + hot; if (last.act === k) return; last.act = k; const b = $('#act'); b.classList.toggle('hot', hot); b.querySelector('span').textContent = l; const p = $('#prompt'); p.textContent = hot && !input.touch ? `${l === 'Tidy' ? 'Hold' : 'Press'} E to ${l.toLowerCase()}` : ''; p.classList.toggle('on', !!p.textContent); },
  tidy(k) { const v = Math.round(k * 100); if (last.tidy !== v) { last.tidy = v; $('#act').style.setProperty('--p', v); $('#prompt').style.setProperty('--p', v + '%'); } },
  say(t) { const e = $('#say'); e.querySelector('p').textContent = KEYS(t); e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 2600 + t.length * 48); },
  complete(g) {
    const L = g.level, n = g.found.filter(Boolean).length, next = LEVELS[LEVELS.indexOf(L) + 1]; $('#endT').textContent = L.rush ? 'Time!' : L.id === 'attic' ? 'The Academy is tidy!' : 'Tidied!'; $('#endS').textContent = L.rush ? `${g.score} buttons.${g.rec ? ' A new record.' : ` Your best is ${save.levels.rush.buttons}.`}` : L.id === 'attic' ? 'It lasted eleven minutes, which is a school record.' : 'The goose is impressed. The goose would never say so.';
    const m = L.rush ? [['Buttons', g.score, true], ['Best combo', '×' + g.best, g.best > 3]] : [['Finished', time(g.lt), true], ['Buttons', `${g.score} / ${L.target}`, g.score >= L.target], ['Golden spoons', `${n} / 3`, n === 3]]; $('#medals').innerHTML = m.map(([a, b, ok]) => `<li class="${ok ? 'ok' : ''}"><i></i><span>${a}</span><b>${b}</b></li>`).join('');
    $('#next').hidden = !next || L.rush || next.rush; $('#next').onclick = () => play(next.id); $('#again').onclick = () => play(L.id); show('end'); },
};
const time = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
const play = id => { unlock(); sfx('ui'); release(); G.start(id); };
const home = () => { release(); G.title(); suspend(false); show('menu'); };
function pause() { if (G.mode === 'play' && !G.done) { G.mode = 'pause'; G.p.hold = 0; G.p.rdy = false; G.dirty = true; release(); suspend(true); show('pause'); } else if (G.mode === 'pause') resume(); }
function resume() { G.mode = 'play'; suspend(false); show(''); }
const unlocked = i => i === 0 || !!save.levels[LEVELS[i === 3 ? 0 : i - 1].id]?.done;
function levels() {
  $('#cards').innerHTML = LEVELS.map((l, i) => { const s = save.levels[l.id], ok = unlocked(i); return `<button class="card ${l.id}" data-id="${l.id}" ${ok ? '' : 'disabled'}><em>${l.rush ? '★' : i + 1}</em><strong>${l.name}</strong><small>${ok ? l.sub : 'Finish the ' + LEVELS[i === 3 ? 0 : i - 1].name + ' first'}</small><span>${s?.done ? `${s.buttons} buttons${l.rush ? '' : ` · ${s.spoons.filter(Boolean).length}/3 spoons`}` : ok ? 'New' : 'Locked'}</span></button>`; }).join('');
  $('#cards').querySelectorAll('button').forEach(b => b.onclick = () => play(b.dataset.id)); show('levels');
}
function closet() {
  $('#bank').textContent = save.bank; $('#heroes').innerHTML = Object.entries(HEROES).map(([k, h]) => `<button data-k="${k}" aria-pressed="${save.hero === k}"><i style="--a:${h.coat};--b:${h.skin}"></i><strong>${h.name}</strong><small>${h.perk}</small></button>`).join('');
  $('#hats').innerHTML = Object.entries(HATS).map(([k, h]) => { const own = save.hats.includes(k); return `<button data-k="${k}" aria-pressed="${save.hat === k}" ${own || save.bank >= h.cost ? '' : 'disabled'}><strong>${h.name}</strong><small>${save.hat === k ? 'Wearing' : own ? 'Wear' : h.cost + ' buttons'}</small></button>`; }).join('');
  $('#heroes').querySelectorAll('button').forEach(b => b.onclick = () => { save.hero = b.dataset.k; done(); }); $('#hats').querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (!save.hats.includes(k)) { save.bank -= HATS[k].cost; save.hats.push(k); sfx('spoon'); } save.hat = k; done(); });
  const done = () => { sfx('ui'); store(); G.refreshHero(); closet(); }; show('closet');
}
function options(back) { $('#optBack').onclick = () => show(back); document.querySelectorAll('[data-opt]').forEach(b => { b.setAttribute('aria-checked', save[b.dataset.opt]); b.onclick = () => { const k = b.dataset.opt; save[k] = !save[k]; b.setAttribute('aria-checked', save[k]); vol.sfx = save.sfx; vol.music = save.music; applyVol(); store(); sfx('ui'); }; }); show('options'); }

// ---- home screen install ----
const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!standalone && ios) $('#install').hidden = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone) $('#install').hidden = false; }); addEventListener('appinstalled', () => { $('#install').hidden = true; });
$('#install').onclick = async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#install').hidden = true; } else show('howto'); };
if ('serviceWorker' in navigator && window.SPOON_SW) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

try { G = new Game($('#c'), ui, save); } catch (e) { console.error(e); document.body.classList.add('nogl'); throw e; }
initInput($('#c'), [...document.querySelectorAll('.pad')], $('#stick'), { playing: () => G.mode === 'play', pause, device: t => { document.body.classList.toggle('touch', t); last.act = null; } });
$('#play').onclick = () => { unlock(); sfx('ui'); levels(); }; $('#toCloset').onclick = () => { unlock(); closet(); }; $('#toOpt').onclick = () => { unlock(); options('menu'); }; $('#pauseBtn').onclick = pause; $('#resume').onclick = resume; $('#restart').onclick = () => { suspend(false); play(G.level.id); }; $('#pOpt').onclick = () => options('pause'); document.querySelectorAll('.home').forEach(b => b.onclick = home); document.querySelectorAll('.back').forEach(b => b.onclick = () => show('menu'));
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'play' && !G.done) pause(); suspend(true); } else { G.dirty = true; if (G.mode !== 'pause') suspend(false); } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => G.resize(), 60); }); $('#c').addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
G.title(); show('menu'); document.body.classList.add('ready'); const loop = t => { requestAnimationFrame(loop); G.frame(t); }; requestAnimationFrame(loop);
if (new URLSearchParams(location.search).has('test')) window.__spoon = { G, input, save, play, home, LEVELS };
