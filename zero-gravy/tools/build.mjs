// Copies the game into dist/web and adds what a real host needs: offline worker, web manifest, icons and security headers.
// The desktop app bundles this same folder.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'; import { existsSync } from 'node:fs'; import { createHash } from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'dist/web');
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
// Only the game itself: tests, tools and notes never ship.
for (const f of ['style.css', 'src', 'vendor']) await cp(path.join(root, f), path.join(out, f), { recursive: true, filter: s => !path.basename(s).startsWith('.') && !/\.test\.m?js$/.test(s) });
for (const f of ['fonts', 'assets']) if (existsSync(path.join(root, f))) await cp(path.join(root, f), path.join(out, f), { recursive: true });
await cp(path.join(root, 'tools/icons'), path.join(out, 'icons'), { recursive: true });

await writeFile(path.join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Spoonspell: Zero Gravy', short_name: 'Zero Gravy', description: 'A platform adventure where down is a matter of opinion.', start_url: './', scope: './', display: 'fullscreen', orientation: 'landscape', background_color: '#140f2e', theme_color: '#140f2e',
  icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
}, null, 2));
// A new release waits until every tab with the old one is closed. Levels load on demand, so taking over at once would mix old and new files in a game that is running.
// Offline support is only added to the built copy, and only over http (the desktop app already has every file).
await writeFile(path.join(out, 'pwa.js'), `if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});\n`);

let html = await readFile(path.join(root, 'index.html'), 'utf8');
const links = '<link rel="icon" href="./icons/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="./icons/apple-touch-icon.png"><link rel="manifest" href="./manifest.webmanifest">';
html = html.replace(/<link rel="icon"[^>]*>/, '').replace('</head>', `${links}</head>`).replace('</body>', '<script src="./pwa.js"></script></body>');
await writeFile(path.join(out, 'index.html'), html);

const list = async () => (await readdir(out, { recursive: true, withFileTypes: true })).filter(d => d.isFile() && !d.name.startsWith('.') && !d.name.includes('LICENSE')).map(d => path.relative(out, path.join(d.parentPath, d.name)).split(path.sep).join('/')).sort();
const files = await list(), hash = createHash('sha256'); for (const f of files) hash.update(f).update(await readFile(path.join(out, f))); const v = hash.digest('hex').slice(0, 12);
await writeFile(path.join(out, 'sw.js'), `const V = 'zerogravy-${v}', FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('zerogravy-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);

// Inline scripts in index.html (if any) are allowed by their fingerprint, never by 'unsafe-inline'.
const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => ` 'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join('');
await writeFile(path.join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), hid=(self), gamepad=(self)
  Content-Security-Policy: default-src 'self'; script-src 'self'${inline}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
/sw.js
  Cache-Control: no-cache
`);
let bytes = 0; const all = await list(); for (const f of all) bytes += (await readFile(path.join(out, f))).length;
console.log(`dist/web ready: ${all.length} files, ${(bytes / 1024 / 1024).toFixed(2)} MB, version ${v}`);
