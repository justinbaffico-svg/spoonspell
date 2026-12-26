// The desktop app commands: run it from source, or package it for Mac or Windows.
import { spawnSync } from 'node:child_process'; import { existsSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), desk = path.join(root, 'desktop'), what = process.argv[2] || 'run', npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const sh = (cmd, args, cwd = root) => { const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: cmd.endsWith('.cmd') }); if (r.status !== 0) process.exit(r.status || 1); };
// Electron is large, so it is downloaded the first time the desktop app is asked for.
if (!existsSync(path.join(desk, 'node_modules/@electron/packager'))) sh(npm, ['install'], desk);
sh(process.execPath, [path.join(root, 'tools/build.mjs')]);
if (what === 'run') sh(npm, ['start', '--', ...process.argv.slice(3)], desk); else sh(process.execPath, ['pack.mjs', what], desk);
