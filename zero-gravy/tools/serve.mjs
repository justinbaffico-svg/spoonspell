// Tiny static server, no dependencies. Only this computer can reach it unless you add --lan.
//   --dist  serve the built copy (dist/web) with the same security headers as the real host
//   --open  open the game in your browser
//   --lan   also let other devices on your Wi-Fi connect
import http from 'node:http'; import { readFileSync } from 'node:fs'; import { readFile, stat } from 'node:fs/promises'; import { spawn } from 'node:child_process'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), lan = args.includes('--lan'), dist = args.includes('--dist');
// The built copy gets its own port: its offline cache must never shadow the files you are editing.
const port = Number(process.env.PORT || (dist ? 5181 : 5180)), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', dist ? 'dist/web' : '.');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

// The "/*" block of the built _headers file, so a preview fails the same way the real site would.
function headers() {
  if (!dist) return {};
  try { const block = readFileSync(path.join(root, '_headers'), 'utf8').split(/\n(?=\/)/).find(b => b.startsWith('/*\n')); return Object.fromEntries(block.split('\n').slice(1).filter(Boolean).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })); }
  catch { console.error('dist/web is missing. Run: npm run build'); process.exit(1); }
}
const extra = headers();

http.createServer(async (q, s) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p), type = TYPES[path.extname(f)];
    if (!f.startsWith(root + path.sep) || p.split('/').some(x => x.startsWith('.')) || !type || !(await stat(f)).isFile()) throw 0;
    s.writeHead(200, { ...extra, 'content-type': type, 'cache-control': 'no-cache' }); s.end(await readFile(f));
  } catch { s.writeHead(404, { 'content-type': 'text/plain' }); s.end('Not found'); }
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  const url = `http://localhost:${port}`; console.log(`Zero Gravy: ${url}`);
  if (lan) for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`Other devices: http://${a.address}:${port}`);
  if (args.includes('--open')) { const [cmd, pre] = process.platform === 'darwin' ? ['open', []] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '']] : ['xdg-open', []]; spawn(cmd, [...pre, url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=5190 npm start` : e.message); process.exit(1); });
