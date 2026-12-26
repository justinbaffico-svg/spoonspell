// Uses an already-installed Playwright; set PLAYWRIGHT_CORE to its folder if it is not found.
import { spawn } from 'node:child_process'; import { existsSync } from 'node:fs'; import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), req = createRequire(import.meta.url);
const pw = req([process.env.PLAYWRIGHT_CORE, path.join(root, 'node_modules/playwright-core')].find(p => p && existsSync(p)) || 'playwright-core');
export async function launch({ width = 1280, height = 720, dist = false, touch = false, engine = 'chromium', scale = 1, query = '' } = {}) {
  const port = 20000 + Math.floor(Math.random() * 20000), srv = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), ...(dist ? ['--dist'] : [])], { env: { ...process.env, PORT: port } }); await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('exit', no); });
  const browser = await pw[engine].launch(engine === 'chromium' ? { channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] } : {}), ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: scale }), page = await ctx.newPage(), errors = [];
  await page.addInitScript(() => { const real = navigator.getGamepads?.bind(navigator); if (real) navigator.getGamepads = () => []; for (const t of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(t, e => { if (e.isTrusted) e.stopImmediatePropagation(); }, true); }); // leave the real controller alone
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL|shader/i.test(m.text()))) errors.push(m.text()); });
  const url = `http://localhost:${port}/`; await page.goto(url + '?test' + query); await page.waitForFunction(() => window.__zg && document.body.classList.contains('ready'));
  return { page, ctx, browser, url, errors, srv, done: async () => { await browser.close(); srv.kill(); } };
}
