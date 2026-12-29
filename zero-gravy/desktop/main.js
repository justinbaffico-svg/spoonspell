// Desktop shell: shows the built game in its own window, with nothing else the web could reach into.
const { app, BrowserWindow, Menu, protocol, screen, session } = require('electron');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

const SONY = 0x054c, HOME = 'app://game/';
const web = app.isPackaged ? path.join(__dirname, 'web') : path.join(__dirname, '..', 'dist', 'web');
const smoke = process.argv.find(a => a === '--smoke' || a.startsWith('--smoke='));
const TYPES = { '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

app.setName('Spoonspell Zero Gravy');
// A real origin of our own, so modules, saved games and pointer lock behave as they do on a website.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // sound starts at once, even with only a gamepad
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
// Windows can wrongly decide a visible window is covered and stop drawing it. A hidden window still pauses as usual.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
// The test run keeps its own throwaway profile, so it never touches saved games or a copy that is already open.
if (smoke) app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'zerogravy-smoke-')));

let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
  app.whenReady().then(() => { serve(); lockDown(session.defaultSession); menu(); open(); });
  app.on('window-all-closed', () => app.quit());
}

// ---- files ------------------------------------------------------------------
// The same security headers the website uses, read from the build.
function securityHeaders() {
  try { const block = fs.readFileSync(path.join(web, '_headers'), 'utf8').split(/\n(?=\/)/).find(b => b.startsWith('/*\n')); return Object.fromEntries(block.split('\n').slice(1).filter(Boolean).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })); }
  catch { return {}; }
}
function serve() {
  const extra = securityHeaders();
  protocol.handle('app', async request => {
    try {
      const url = new URL(request.url); let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html'; // a malformed address throws, and gets the same answer
      const file = path.join(web, p), type = TYPES[path.extname(file)]; if (url.host !== 'game' || !type || !file.startsWith(web + path.sep)) throw 0;
      return new Response(await fs.promises.readFile(file), { headers: { ...extra, 'content-type': type } });
    } catch { return new Response('Not found', { status: 404 }); }
  });
}

// ---- safety -----------------------------------------------------------------
// The game may lock the mouse, go full screen, copy and paste tray codes, and talk to a Sony gamepad (extra controller features). Nothing else.
function lockDown(ses) {
  const allowed = new Set(['fullscreen', 'pointerLock', 'keyboardLock', 'hid', 'clipboard-read', 'clipboard-sanitized-write']), ours = url => /^app:\/\/game(\/|$)/.test(String(url || ''));
  ses.setPermissionRequestHandler((wc, permission, done, details) => done(allowed.has(permission) && ours(details.requestingUrl || wc.getURL())));
  ses.setPermissionCheckHandler((wc, permission, origin) => allowed.has(permission) && ours(origin));
  ses.setDevicePermissionHandler(d => d.deviceType === 'hid' && d.device.vendorId === SONY && ours(d.origin));
  // There is no device picker: a Sony gamepad is chosen automatically, anything else is refused.
  ses.on('select-hid-device', (event, details, done) => {
    event.preventDefault();
    const pad = details.deviceList.find(d => d.vendorId === SONY && (d.collections || []).some(c => c.usagePage === 1 && (c.usage === 4 || c.usage === 5)));
    done(pad ? pad.deviceId : '');
  });
}
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  for (const name of ['will-navigate', 'will-redirect']) contents.on(name, (event, url) => { if (!url.startsWith(HOME)) event.preventDefault(); });
  contents.on('will-attach-webview', event => event.preventDefault());
});

// ---- window -----------------------------------------------------------------
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() {
  let s = null; try { s = JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch {} // a damaged file must not keep the window from opening
  if (!s || typeof s !== 'object') s = {}; for (const k of ['x', 'y', 'width', 'height']) if (!Number.isFinite(s[k])) delete s[k];
  const size = { width: s.width || 1280, height: s.height || 760 };
  // Forget the position if that screen has been unplugged.
  const visible = s.x !== undefined && s.y !== undefined && screen.getAllDisplays().some(({ workArea: a }) => s.x < a.x + a.width - 80 && s.x + size.width > a.x + 80 && s.y >= a.y - 10 && s.y < a.y + a.height - 80);
  return { ...size, ...(visible ? { x: s.x, y: s.y } : {}), maximized: !!s.maximized, fullscreen: !!s.fullscreen };
}
function saveState() {
  try { fs.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), maximized: win.isMaximized(), fullscreen: win.isFullScreen() })); } catch {}
}
const toggleFullScreen = () => { if (win) win.setFullScreen(!win.isFullScreen()); };

function open() {
  const s = loadState();
  win = new BrowserWindow({
    x: s.x, y: s.y, width: s.width, height: s.height, minWidth: 800, minHeight: 500, useContentSize: false, fullscreenable: true,
    title: 'Spoonspell: Zero Gravy', backgroundColor: '#140f2e', show: false, icon: process.platform === 'linux' ? path.join(__dirname, 'icons/icon.png') : undefined,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: !smoke, devTools: !app.isPackaged },
  });
  if (process.platform !== 'darwin') win.setMenuBarVisibility(false); // the shortcuts still work
  win.once('ready-to-show', () => { if (s.maximized) win.maximize(); if (s.fullscreen) win.setFullScreen(true); win.show(); });
  win.on('close', saveState);
  win.on('closed', () => { win = null; });
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { event.preventDefault(); toggleFullScreen(); }
  });
  if (smoke) runSmoke(win);
  win.loadURL(HOME + 'index.html' + (smoke ? '?test' : ''));
}

function menu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : [{ label: 'Game', submenu: [{ role: 'quit', label: 'Quit' }] }]),
    { label: 'Edit', submenu: [{ role: 'copy' }, { role: 'paste' }] }, // for tray codes
    { label: 'View', submenu: [{ label: 'Toggle Full Screen', accelerator: mac ? 'Ctrl+Cmd+F' : 'F11', click: toggleFullScreen }, ...(app.isPackaged ? [] : [{ role: 'reload' }, { role: 'toggleDevTools' }])] },
    ...(mac ? [{ role: 'windowMenu' }] : []),
  ]));
}

// ---- self test: --smoke=shot.png loads the game, takes a picture and quits ----
function runSmoke(w) {
  const shot = path.resolve(smoke.split('=')[1] || 'smoke.png'), errors = [];
  const finish = (code, report) => { console.log('SMOKE ' + JSON.stringify(report)); app.exit(code); };
  w.webContents.on('console-message', e => { if (e.level === 'error') errors.push(e.message); });
  setTimeout(() => finish(1, { ok: false, why: 'timed out', errors }), 45000);
  w.webContents.once('did-finish-load', async () => {
    try {
      const page = await w.webContents.executeJavaScript(`new Promise(done => { const t0 = Date.now(), wait = () => {
        if (!document.body.classList.contains('ready') && Date.now() - t0 < 30000) return setTimeout(wait, 100);
        setTimeout(() => { const gl = document.createElement('canvas').getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info');
          localStorage.setItem('smoke', '1');
          done({ ready: document.body.classList.contains('ready'), url: location.href, gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null, storage: localStorage.getItem('smoke') === '1', pointerLock: !!document.body.requestPointerLock, gamepads: !!navigator.getGamepads, hid: !!navigator.hid, audio: new AudioContext().state, node: typeof require });
        }, 2500); }; wait(); })`);
      fs.mkdirSync(path.dirname(shot), { recursive: true }); fs.writeFileSync(shot, (await w.webContents.capturePage()).toPNG());
      finish(page.ready && !errors.length ? 0 : 1, { ok: page.ready && !errors.length, ...page, errors, shot });
    } catch (e) { finish(1, { ok: false, why: e.message, errors }); }
  });
}
