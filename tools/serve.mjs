// Tiny static server, no dependencies. Local only by default; --lan also lets phones on your Wi-Fi connect.
import http from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), lan = args.includes('--lan'), port = Number(process.env.PORT || 5178), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', args.includes('--dist') ? 'dist' : '.');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer(async (q, s) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p), type = TYPES[path.extname(f)];
    if (!f.startsWith(root + path.sep) || p.split('/').some(x => x.startsWith('.')) || !type || !(await stat(f)).isFile()) throw 0;
    s.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' }); s.end(await readFile(f));
  } catch { s.writeHead(404, { 'content-type': 'text/plain' }); s.end('Not found'); }
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`Spoonspell: http://localhost:${port}`); if (lan) for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`On your phone: http://${a.address}:${port}`);
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=5179 npm start` : e.message); process.exit(1); });
