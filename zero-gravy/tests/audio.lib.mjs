// A bare page on the game's own server, for tests that must not depend on the game starting up.
import { spawn } from 'node:child_process'; import { existsSync } from 'node:fs'; import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export { launch } from './lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), pw = createRequire(import.meta.url)([process.env.PLAYWRIGHT_CORE, path.join(root, 'node_modules/playwright-core')].find(p => p && existsSync(p)) || 'playwright-core');
export async function blank() {
  const port = 20000 + Math.floor(Math.random() * 20000), srv = spawn(process.execPath, [path.join(root, 'tools/serve.mjs')], { env: { ...process.env, PORT: port } }); await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('exit', no); });
  const browser = await pw.chromium.launch({ channel: 'chrome' }), page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>sound</title><body>sound' })); await page.goto(`http://localhost:${port}/blank`); return { page, errors, done: async () => { await browser.close(); srv.kill(); } };
}
