// Plays every level badly for a long time: random but plausible input at changing frame rates, with pauses, faints, falls,
// restarts, level changes and swaps of hero, hat and utensil at the worst moments. After every step it checks things that must always be true.
//   node tests/soak.mjs [level ...] [--mins 2] [--seed 1] [--jobs 3] [--stay]     mins: game minutes in each level. --stay: no visits to other levels
// Runs with the same seed make the same choices, so a failure can be seen again. A failure prints what led up to it.
import { launch } from './lib.mjs'; import { readdirSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : Number(args.splice(i, 2)[1]); };
const mins = opt('mins', 2), seed = opt('seed', 1), jobs = opt('jobs', 3), stay = args.includes('--stay'), want = args.filter(a => !a.startsWith('--'));
const ids = want.length ? want : readdirSync(path.join(here, 'routes')).map(f => f.replace('.js', '')), CHUNK = 20; let bad = 0;

// Everything below runs inside the page.
function monkey({ seed, stay }) {
  const { G, input, app, save } = window.__zg, b = input.bot = {}, V3 = G.view.cam.position.constructor, home = G.level.id; G.manual = true; app.plain = true;
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = a => a[rnd() * a.length | 0], chance = p => rnd() < p;
  Math.random = rnd; const log = [], note = t => { log.push(`${G.time.toFixed(1)} ${t}`); if (log.length > 24) log.shift(); }, bad = new Map(); const count = { steps: 0, faints: 0, falls: 0, starts: 0, modes: {}, worst: 0 };
  const show = v => v.toArray().map(n => Number(n).toFixed(1)).join(), fail = (what, more = '') => { if (!bad.has(what)) bad.set(what, `${what}${more ? ': ' + more : ''} | ${G.level?.id} ${G.p ? `at ${show(G.p.pos)} up ${show(G.p.up)} mode ${G.p.mode}` : ''} | ${log.slice(-7).join('; ')}`); };
  const finite = v => Number.isFinite(v.x + v.y + v.z), W = { hold: 0, fly: 0, zip: 0, ride: 0 }; let sinceGround = 0, fallsInARow = 0, wasDead = false, level = null, still = 0; const spot = new V3(), LIMIT = { hold: 20, fly: 12, zip: 3, ride: 60 };
  G.save.opts.goose = false;

  // ---- what must be true after every step
  function check(dt) {
    const p = G.p; if (!p || G.mode !== 'play') return; if (level !== G.level) { level = G.level; for (const k in W) W[k] = 0; fallsInARow = 0; still = 0; hook(p); }
    for (const k of ['pos', 'vel', 'up', 'fwd', 'down']) if (!finite(p[k])) return fail('hero ' + k + ' is not a number', show(p[k]));
    if (Math.abs(p.up.length() - 1) > .01) fail('hero up is not a unit vector', p.up.length()); if (Math.abs(p.fwd.length() - 1) > .01 || Math.abs(p.fwd.dot(p.up)) > .02) fail('hero heading is not square to up', `${p.fwd.length()} ${p.fwd.dot(p.up)}`);
    if (p.pos.length() > 3000) fail('hero is far outside the world'); if (p.vel.length() > 200) fail('hero is absurdly fast', p.vel.length()); if (p.hp > p.maxHp || p.hp < 0) fail('hearts out of range', p.hp);
    const c = G.cam.cam; if (!finite(c.position) || !Number.isFinite(c.quaternion.x + c.quaternion.w) || !Number.isFinite(c.fov)) fail('camera is not a number'); if (c.position.distanceTo(p.pos) > 400 && !G.cam.shot) fail('camera has lost the hero', c.position.distanceTo(p.pos).toFixed(0));
    if (!p.dead && G.cam.trauma > 1) fail('camera shake over 1'); if (G.frozen > .5) fail('hit-stop is stuck', G.frozen); if (!(G.slow > 0)) fail('time has stopped', G.slow);
    count.modes[p.mode] = (count.modes[p.mode] || 0) + 1; for (const k in W) { W[k] = p.mode === k && !p.dead && !G.over && !(k === 'hold' && G.cam.shot) ? W[k] + dt : 0; if (W[k] > LIMIT[k]) { fail(`stuck in mode ${k}`, W[k].toFixed(0) + ' s'); W[k] = -60; } }
    if (!(p.mode in W) && p.mode !== 'walk') fail('unknown mode', p.mode); if (p.lost > 2.2 && p.mode === 'walk' && !p.dead) fail('falling for ever');
    if (p.grounded) { sinceGround = 0; if (p.safe) fallsInARow = 0; } else sinceGround += dt; if (!wasDead && p.dead) count.faints++; wasDead = !!p.dead;
    let foes = 0; for (const o of G.actors) { if (!finite(o.pos)) { fail(`${o.constructor.name} position is not a number`); o.remove(); } if (o.root && !finite(o.root.position)) fail(`${o.constructor.name} model position is not a number`); if (Math.abs(o.up.length() - 1) > .02) fail(`${o.constructor.name} up is not a unit vector`, o.up.length()); if (o.body?.vel && !finite(o.body.vel)) fail(`${o.constructor.name} speed is not a number`); if (o.foe) foes++; }
    if (G.actors.length > 900) fail('too many actors', G.actors.length); if (G.timers.length > 60) fail('too many timers', G.timers.length); if (G.coins.list.length > 1200) fail('too many buttons', G.coins.list.length); if (G.space.bodies.some(o => o === undefined)) fail('hole in the body list'); count.worst = Math.max(count.worst, G.actors.length);
    for (const o of G.coins.list) if (!finite(o.p)) { fail('a button is not a number'); break; } if (new Set(G.actors).size !== G.actors.length) fail('an actor is in the list twice');
  }
  // Notices falls that follow each other with no safe footing in between: a restart point with nothing under it.
  function hook(p) { if (p.watched) return; p.watched = true; const raw = p.fallOff; p.fallOff = function () { count.falls++; note(`fell from ${show(p.pos)}`); if (++fallsInARow > 8) { fail('falls again after every restart', `check ${show(p.check.pos)}`); fallsInARow = -30; } return raw.apply(p, arguments); }; }

  // ---- what the monkey does
  const act = { until: 0, dir: new V3(), goal: null }; let hz = 60, regime = 0;
  function choose() {
    const p = G.p, live = G.actors.filter(o => !o.dead && o !== p.helper); act.until = G.time + .3 + rnd() * 2.5; act.goal = null; b.push = chance(.8) ? 1 : rnd(); const near = live.filter(o => o.pos.distanceTo(p.pos) < 30);
    if (chance(.55) && near.length) act.goal = pick(near).pos; else if (chance(.35) && G.coins.list.length) act.goal = pick(G.coins.list).p; else act.dir.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
    for (const k of ['jump', 'zap', 'tool', 'dash', 'use', 'aim']) b[k] = chance({ jump: .3, zap: .3, tool: .35, dash: .12, use: .35, aim: .08 }[k]);
    // Whisks itself off to some other part of the level now and then, or nothing beyond the first gap would be tried.
    if (chance(.06) && !live.some(o => o.wake && o.awake) /* a boss may eat the floor under a restart point it did not choose */ && live.length && p.mode === 'walk' && !p.dead) { const o = pick(live), s = G.build.spot(o.pos.clone().addScaledVector(o.up, .4), .3), under = G.space.sweep(s.pos.clone().addScaledVector(s.up, .5), s.up.clone().negate(), 1.2, .1); if (finite(s.pos) && under && !under.c.surface?.hurt && G.space.gravity(s.pos, new V3())?.g) { p.setCheck(s.pos, p.fwd, s.body, s.up); p.respawn(true); note(`moved to ${o.constructor.name} ${show(s.pos)}`); } }
  }
  const twitch = dt => { for (const k of ['jump', 'zap', 'tool', 'dash', 'use']) if (chance(dt * 2.5)) b[k] = !b[k]; for (const k of ['next', 'prev', 'recenter']) b[k] = chance(dt * .2); b.lx = chance(.1) ? (rnd() - .5) * .3 : 0; b.ly = chance(.1) ? (rnd() - .5) * .2 : 0; };
  const go = async (id, why) => { note(why); count.starts++; const L = await app.go(id); return L; };
  // Things that happen to players at the worst possible time.
  async function trouble() {
    const p = G.p, r = rnd(); if (r < .3) { note('pause in ' + p.mode); app.pause(); for (let i = 0; i < 3; i++) G.step(1 / 60); if (G.mode !== 'pause') fail('pause did not hold'); app.resume(); if (G.mode !== 'play') fail('did not carry on after a pause', G.mode); }
    else if (r < .42) { note('hurt badly in ' + p.mode); p.inv = 0; p.shield = 0; p.hurt(null, p.hp); } else if (r < .52) { note('hurt'); p.inv = 0; p.hurt(chance(.5) ? null : p.pos.clone().add(act.dir), 1); }
    else if (r < .62) { save.hero = pick(['wren', 'moss', 'clank', 'pip', save.hero]); if (!window.__heroes.includes(save.hero)) save.hero = window.__heroes[0]; save.hat = pick(save.hats); note(`dressed as ${save.hero} in ${p.mode}`); app.dressed(); }
    else if (r < .72) { save.tools = chance(.8) ? ['spatula', 'fork', 'pin', 'whisk'] : pick([[], ['spatula'], ['spatula', 'fork']]); if (save.tools.length) p.tools.select(pick(save.tools)); note('utensil ' + save.tool); }
    else if (r < .78) { save.opts.cozy = chance(.5); save.opts.goose = chance(.2); } else if (r < .84) { note('thrown off'); if (p.mode === 'walk' && !p.dead) { p.leave(); p.vel.addScaledVector(p.up, 20); p.vel.addScaledVector(p.fwd, 45); } }
    else if (r < .87) await go(G.level.id, 'restart in ' + p.mode); else if (r < .885 && !stay) { await go(pick(window.__levels), 'visit in ' + p.mode); for (let i = 0; i < 40; i++) frame(1 / 60); await go(home, 'home again'); }
    else if (r < .895) { note('asked twice'); const one = app.go(G.level.id), two = app.go(home); await Promise.all([one, two]); if (G.level.id !== home) fail('the later of two starts lost', G.level.id); } else if (r < .9) { note('title and back'); app.title(); await go(home, 'from the title'); }
  }
  // One picture's worth of game, cut into steps just as Game.frame does it.
  function frame(dt) { const n = Math.ceil(dt * 50); for (let i = 0; i < n; i++) { if (G.mode !== 'play') return; if (act.goal && G.p) act.dir.copy(act.goal).sub(G.p.pos); b.dir = act.dir; const wdt = dt / n; G.step(wdt); count.steps++; check(wdt); } }
  window.__soak = async secs => {
    let t = 0, frames = 0; while (t < secs) {
      if (G.mode === 'end' || G.mode === 'title') { await go(home, 'finished, again'); continue; } if (G.mode === 'load') { note('waiting for a door'); for (let i = 0; i < 400 && G.mode === 'load'; i++) await new Promise(ok => setTimeout(ok, 10)); if (G.mode === 'play' && G.level.id !== home) await go(home, 'back through the door'); if (G.mode === 'load') fail('a level never finished loading'); continue; } if (G.mode === 'pause' && app.menus.top?.name === 'wardrobe') { note('at the hat stall'); app.resume(); continue; } if (G.mode !== 'play') { fail('left in mode ' + G.mode); await go(home, 'unstick'); continue; }
      if ((regime -= 1 / hz) < 0) { hz = pick([24, 30, 50, 60, 60, 75, 120, 144, 240]); regime = 2 + rnd() * 5; } const dt = chance(.002) ? .1 : (1 / hz) * (.85 + rnd() * .3); if (G.time > act.until || act.until > G.time + 5) choose(); twitch(dt); frame(dt); t += dt; if (++frames % 40 === 0) { G.view.render(); await new Promise(ok => setTimeout(ok, 0)); }
      if (chance(dt * .22) && G.p && G.mode === 'play') await trouble();
    }
    return { bad: [...bad.values()], count };
  };
  // Lets the level start afresh and settle, then says what is being held on to.
  window.__held = async id => { await app.go(id); for (let i = 0; i < 90; i++) G.step(1 / 60); G.view.render(); const I = G.view.r.info; return { geometries: I.memory.geometries, textures: I.memory.textures, programs: I.programs.length, scene: G.scene.children.length, listeners: window.__listening(), before: G.view.before.length, dom: document.querySelectorAll('*').length }; };
}
// Counts event listeners that are never taken away. Runs before the page's own code.
const count = () => { let n = 0; const add = EventTarget.prototype.addEventListener, off = EventTarget.prototype.removeEventListener; const ours = t => t === window || t === document || t === document.body; EventTarget.prototype.addEventListener = function (...a) { if (ours(this ?? window) && !a[2]?.once) n++; return add.apply(this ?? window, a); }; EventTarget.prototype.removeEventListener = function (...a) { if (ours(this ?? window)) n--; return off.apply(this ?? window, a); }; window.__listening = () => n; };

async function soak(id) {
  const { page, errors, done, url } = await launch({ width: 640, height: 360 }); const out = { id, bad: [] };
  try {
    await page.addInitScript(count); await page.goto(`${url}?test&level=${id}`); await page.waitForFunction(() => window.__zg && document.body.classList.contains('ready')); errors.length = 0;
    await page.evaluate(async () => { window.__heroes = Object.keys((await import('/src/game/models.js')).HEROES); window.__levels = __zg.LEVELS.map(l => l.id); __zg.save.hats = Object.keys((await import('/src/game/models.js')).HATS); }); await page.evaluate(monkey, { seed: seed * 1000 + [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7), stay });
    await page.evaluate(async () => { __zg.app.title(); await new Promise(ok => setTimeout(ok, 400)); }); /* the title's stage is built once and kept */ const first = await page.evaluate(id => __held(id), id); let r = null; for (let t = 0; t < mins * 60; t += CHUNK) r = await page.evaluate(n => __soak(n), CHUNK);
    await page.evaluate(id => __held(id), id); const again = await page.evaluate(id => __held(id), id); await page.evaluate(id => __held(id), id); const last = await page.evaluate(id => __held(id), id); Object.assign(out, r, { first, last }); out.bad = [...r.bad];
    // Shapes and pictures may be made the first time they are needed and kept for later, so a little growth is fine.
    for (const [k, more] of Object.entries({ geometries: 250, textures: 6, programs: 130, scene: 45, listeners: 0, before: 1, dom: 400 })) if (last[k] > first[k] + more) out.bad.push(`${k} grew from ${first[k]} to ${last[k]}`); for (const [k, more] of Object.entries({ geometries: 16, textures: 2, programs: 2, scene: 2, listeners: 0 })) if (last[k] > again[k] + more) out.bad.push(`${k} went from ${again[k]} to ${last[k]} in two plain restarts`);
  } catch (e) { out.bad.push('stopped: ' + String(e.message || e).split('\n').slice(0, 6).join(' | ')); }
  for (const e of new Set(errors)) out.bad.push('page error: ' + e); await done(); return out;
}
const queue = [...ids]; await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => { while (queue.length) { const r = await soak(queue.shift()); if (r.bad.length) bad++; console.log(r.bad.length ? 'FAIL' : 'PASS', r.id, JSON.stringify(r.count || {}), r.last ? `held ${JSON.stringify(r.first)} -> ${JSON.stringify(r.last)}` : ''); for (const b of r.bad) console.log('   -', b); } }));
process.exitCode = bad ? 1 : 0;
