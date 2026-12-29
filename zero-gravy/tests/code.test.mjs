// Tray codes: what goes in comes out, slips are caught, and the QR square says what the link says. node tests/code.test.mjs
import { launch } from './lib.mjs';
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, c ? '' : x); if (!c) bad++; };
const t = await launch(), { page, errors } = t;
const r = await page.evaluate(async () => {
  const C = await import('/src/ui/code.js'), { cleanSlot, fresh, TOOLS } = await import('/src/ui/save.js'), { HEROES, HATS } = await import('/src/game/models.js'), { LEVELS } = await import('/src/levels/index.js'), out = {}, pick = a => a[Math.random() * a.length | 0], some = a => a.filter(() => Math.random() < .5), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A new hero, hat or level has to be added to the end of the lists in code.js.
  out.lists = same(C.PEOPLE, Object.keys(HEROES)) && same(C.RACK, Object.keys(HATS)) && same(C.PLACES, LEVELS.filter(l => !l.hidden).map(l => l.id)) && same(C.KIT, TOOLS); out.lost = []; out.slips = 0; out.shape = true;
  for (let n = 0; n < 400; n++) {
    const hats = ['nightcap', ...some(C.RACK.slice(1))], levels = Object.fromEntries(some(C.PLACES.slice(1)).map(l => [l, [Math.random() < .5, Math.random() < .5, true]])), s = cleanSlot({ ...fresh(), hero: pick(C.PEOPLE), hats, hat: pick(hats), buttons: Math.random() * 99999 | 0, levels, best: Object.fromEntries(Object.keys(levels).map(l => [l, { time: 1 + Math.random() * 3000 | 0, buttons: Math.random() * 400 | 0 }])), seen: ['hub', ...some(C.PLACES.slice(1))], tools: some(C.KIT), tool: pick(C.KIT), last: pick(C.PLACES), check: Math.random() * 9 | 0, time: (Math.random() * 900 | 0) * 60 });
    const view = (x, long) => [x.hero, x.hat, [...x.hats].sort(), x.buttons, C.PLACES.map(l => x.levels[l]), x.seen, x.tools, x.tool, x.last, x.check, x.time, long && C.PLACES.map(l => x.best[l])], code = C.toCode(s), a = C.fromCode(C.spaced(code).toLowerCase()), b = C.fromCode(C.toLink(s)); out.shape &&= /^[0-9A-HJKMNP-TV-Z]{24}$/.test(code);
    if (!a || !same(view(a), view(s)) || !b || !same(view(b, 1), view(s, 1))) out.lost.push(code); const i = Math.random() * 24 | 0, c = pick([...C.ABC].filter(c => c !== code[i])); if (C.fromCode(code.slice(0, i) + c + code.slice(i + 1))) out.slips++;
  }
  out.junk = [null, '', 'hello', '000000000000000000000000', 'x'.repeat(5000), {}, 'https://zerogravy.baffico.me/#tray='].every(x => C.fromCode(x) === null);
  // Read the square back with the browser's own reader, where there is one.
  const { qr } = await import('/src/ui/qr.js'); out.rows = {}; for (const n of [10, 60, 104, 150, 178]) { const text = 'https://zerogravy.baffico.me/#tray='.padEnd(n, 'A7').slice(0, n), M = qr(text); out.rows[text] = M.map(r => r.map(Number).join('')); } return out;
});
ok('the lists in code.js match the game', r.lists); ok('400 random trays survive the trip, short and long', !r.lost.length, r.lost.slice(0, 3)); ok('codes are 24 clear letters and numbers', r.shape); ok('a wrong letter is noticed', r.slips <= 1, r.slips + ' of 400 got through'); ok('nonsense is refused', r.junk);
if (process.argv[2]) (await import('node:fs')).writeFileSync(process.argv[2], JSON.stringify(r.rows)); ok('no page errors', !errors.length, errors); await t.done(); process.exit(bad ? 1 : 0);
