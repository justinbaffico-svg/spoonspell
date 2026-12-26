// Draws the app icon from the game's own models: the hero on a tiny toast planet with a golden ladle.
// Run: npm run icon. Writes web icons to tools/icons/ and desktop icons to desktop/icons/.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'; import { execFileSync, spawn } from 'node:child_process'; import { existsSync } from 'node:fs'; import { createRequire } from 'node:module'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), webIcons = path.join(root, 'tools/icons'), deskIcons = path.join(root, 'desktop/icons');

// Runs in the page. Returns PNG data URLs keyed by "shape-size".
async function paint() {
  const THREE = await import('/vendor/three.module.min.js'), { makeHero, piece, paint: toy } = await import('/src/game/models.js');
  const S = 1024, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(S, S, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
  const sun = new THREE.DirectionalLight('#fff1d8', 2.8); sun.position.set(3, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  const rim = new THREE.DirectionalLight('#b06bff', 2.6); rim.position.set(-5, 2, -4); scene.add(new THREE.HemisphereLight('#c9c2ff', '#6a3a55', 1.5), sun, rim);

  // The planet's top sits at y = 0.
  const planet = new THREE.Group(); planet.position.y = -1.6; scene.add(planet);
  const add = (geo, color, at, up, o = {}) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: .5, ...o })); m.position.copy(at); if (up) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); m.castShadow = m.receiveShadow = true; planet.add(m); return m; };
  add(new THREE.SphereGeometry(1.6, 64, 48), '#e9a95a', new THREE.Vector3());
  const rnd = (i, k) => { const v = Math.sin(i * 91.7 + k * 17.3) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i < 26; i++) { const up = new THREE.Vector3(rnd(i, 1) - .5, rnd(i, 2) - .35, rnd(i, 3) - .3).normalize(); if (up.y > .93) continue; add(new THREE.SphereGeometry(.09 + rnd(i, 4) * .15, 24, 16), i % 3 ? '#c9813c' : '#ffd77a', up.clone().multiplyScalar(1.56), up).scale.y = .45; }

  const hero = makeHero('wren'); hero.root.rotation.y = .22; scene.add(hero.root);
  hero.pose({ run: 0, vel: new THREE.Vector3(), grounded: true, stretch: 0, spin: 0, gliding: false, swing: 0 }, 1 / 60);

  const gold = { metalness: .55, roughness: .22, color: '#ffc531', emissive: '#6b4200' }, ladle = new THREE.Group(), metal = new THREE.MeshStandardMaterial(gold);
  const part = (geo, x, y, z) => { const m = new THREE.Mesh(geo, metal); m.position.set(x, y, z); m.castShadow = true; ladle.add(m); return m; };
  part(new THREE.CapsuleGeometry(.075, 1.7, 8, 20), 0, 1.15, 0);
  part(new THREE.SphereGeometry(.42, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, .36, .34).material = new THREE.MeshStandardMaterial({ ...gold, side: THREE.DoubleSide });
  part(new THREE.TorusGeometry(.42, .045, 12, 48), 0, .36, .34).rotation.x = Math.PI / 2;
  part(new THREE.TorusGeometry(.17, .065, 12, 32, Math.PI * 1.4), .17, 2.02, 0).rotation.z = -.2;
  ladle.position.set(-.96, -.26, .1); ladle.rotation.set(0, .45, .16); scene.add(ladle);

  cam.position.set(0, 1.55, 9.1); cam.lookAt(-.08, .55, 0); r.render(scene, cam);

  // Velvet night sky behind, then the 3D picture on top.
  const art = (size, inset, radius) => {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), m = size * inset, w = size - 2 * m;
    g.beginPath(); g.roundRect(m, m, w, w, w * radius); g.clip();
    const sky = g.createLinearGradient(0, m, 0, m + w); sky.addColorStop(0, '#171040'); sky.addColorStop(.55, '#4a2a78'); sky.addColorStop(1, '#d9736a'); g.fillStyle = sky; g.fillRect(0, 0, size, size);
    for (const [x, y, rad, col] of [[.2, .7, .42, 'rgba(255,190,90,.35)'], [.8, .25, .45, 'rgba(90,200,210,.28)']]) { const n = g.createRadialGradient(m + x * w, m + y * w, 0, m + x * w, m + y * w, rad * w); n.addColorStop(0, col); n.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = n; g.fillRect(0, 0, size, size); }
    g.fillStyle = '#fff6dd'; for (let i = 0; i < 44; i++) { g.globalAlpha = .35 + rnd(i, 7) * .6; g.beginPath(); g.arc(m + rnd(i, 5) * w, m + rnd(i, 6) * w * .7, Math.max(.5, w * (.002 + rnd(i, 8) * .005)), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.imageSmoothingQuality = 'high'; g.drawImage(r.domElement, m, m, w, w); return c.toDataURL('image/png');
  };
  const out = {};
  for (const s of [16, 32, 48, 64, 128, 256, 512, 1024]) out['mac-' + s] = art(s, s <= 32 ? .03 : .098, .225); // Mac icons have a margin
  for (const s of [16, 24, 32, 48, 64, 128, 256]) out['win-' + s] = art(s, 0, .18);
  out['web-180'] = art(180, 0, 0); out['web-192'] = art(192, 0, .18); out['web-512'] = art(512, 0, .18); out['mask-512'] = art(512, 0, 0); out['web-32'] = art(32, 0, .18);
  r.dispose(); return out;
}

// Playwright is found the same way tests/lib.mjs finds it. The page is deliberately not the game itself,
// so the icon can be redrawn even while a level is half built.
const req = createRequire(import.meta.url), pw = req([process.env.PLAYWRIGHT_CORE, path.join(root, 'node_modules/playwright-core')].find(p => p && existsSync(p)) || 'playwright-core');
const port = 20000 + Math.floor(Math.random() * 20000), srv = spawn(process.execPath, [path.join(root, 'tools/serve.mjs')], { env: { ...process.env, PORT: String(port) } });
await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('exit', no); });
const browser = await pw.chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
let shots; try { const page = await browser.newPage(); await page.goto(`http://localhost:${port}/style.css`); shots = await page.evaluate(paint); } finally { await browser.close(); srv.kill(); }
const png = k => Buffer.from(shots[k].split(',')[1], 'base64');
await mkdir(webIcons, { recursive: true }); await mkdir(deskIcons, { recursive: true });
for (const [name, key] of [['favicon-32', 'web-32'], ['apple-touch-icon', 'web-180'], ['icon-192', 'web-192'], ['icon-512', 'web-512'], ['maskable-512', 'mask-512']]) await writeFile(path.join(webIcons, name + '.png'), png(key));
await writeFile(path.join(deskIcons, 'icon.png'), png('mac-1024'));

// Windows .ico: a small table of contents followed by the PNG files themselves.
const sizes = [16, 24, 32, 48, 64, 128, 256], head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = head.length; sizes.forEach((s, i) => { const at = 6 + 16 * i, data = png('win-' + s); head.writeUInt8(s % 256, at); head.writeUInt8(s % 256, at + 1); head.writeUInt16LE(1, at + 4); head.writeUInt16LE(32, at + 6); head.writeUInt32LE(data.length, at + 8); head.writeUInt32LE(offset, at + 12); offset += data.length; });
await writeFile(path.join(deskIcons, 'icon.ico'), Buffer.concat([head, ...sizes.map(s => png('win-' + s))]));

// Mac .icns, made by the tool that ships with macOS.
if (process.platform === 'darwin') {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'icon-')), set = path.join(tmp, 'icon.iconset'); await mkdir(set);
  for (const s of [16, 32, 128, 256, 512]) { await writeFile(path.join(set, `icon_${s}x${s}.png`), png('mac-' + s)); await writeFile(path.join(set, `icon_${s}x${s}@2x.png`), png('mac-' + s * 2)); }
  execFileSync('iconutil', ['-c', 'icns', set, '-o', path.join(deskIcons, 'icon.icns')]); await rm(tmp, { recursive: true });
} else console.warn('icon.icns needs a Mac; the old one was kept.');
console.log('Icons written to tools/icons and desktop/icons');
