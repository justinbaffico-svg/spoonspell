// Builds the double-clickable app. `mac` makes .app + zip (Apple silicon and Intel), `win` makes a Windows x64 folder + zip.
import { packager } from '@electron/packager';
import { spawnSync } from 'node:child_process'; import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'out'), stage = path.join(out, 'stage'), target = process.argv[2];
if (target !== 'mac' && target !== 'win') { console.error('Use: node pack.mjs mac | win'); process.exit(1); }
const pkg = JSON.parse(await readFile(path.join(here, 'package.json'), 'utf8')), electronVersion = JSON.parse(await readFile(path.join(here, 'node_modules/electron/package.json'), 'utf8')).version;
const sh = (cmd, args, cwd) => { if (spawnSync(cmd, args, { cwd, stdio: 'inherit' }).status !== 0) throw new Error(`${cmd} failed`); };

// The app holds only the shell and the built game.
await rm(stage, { recursive: true, force: true }); await mkdir(stage, { recursive: true });
await cp(path.join(here, 'main.js'), path.join(stage, 'main.js'));
await cp(path.join(here, '../dist/web'), path.join(stage, 'web'), { recursive: true });
await writeFile(path.join(stage, 'package.json'), JSON.stringify({ name: pkg.name, productName: pkg.productName, version: pkg.version, description: pkg.description, author: pkg.author, main: pkg.main }));

for (const arch of target === 'mac' ? ['arm64', 'x64'] : ['x64']) {
  const platform = target === 'mac' ? 'darwin' : 'win32';
  const [dir] = await packager({
    dir: stage, out, platform, arch, electronVersion, overwrite: true, asar: true, prune: false, quiet: true,
    name: pkg.productName, executableName: pkg.productName, appBundleId: 'com.spoonspell.zerogravy', appCategoryType: 'public.app-category.action-games',
    icon: path.join(here, 'icons/icon'), appCopyright: 'Spoonspell', win32metadata: { CompanyName: 'Spoonspell', ProductName: pkg.productName, FileDescription: pkg.productName },
    darwinDarkModeSupport: true,
  });
  const zip = path.join(out, `SpoonspellZeroGravy-${target === 'mac' ? 'mac' : 'windows'}-${arch}.zip`); await rm(zip, { force: true });
  if (target === 'mac') {
    const bundle = path.join(dir, `${pkg.productName}.app`);
    // Packaging changes the bundle, so it needs a fresh local ("ad-hoc") signature or Macs call it damaged.
    if (process.platform === 'darwin') { sh('codesign', ['--force', '--deep', '--sign', '-', bundle]); sh('codesign', ['--verify', '--deep', '--strict', bundle]); sh('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', bundle, zip]); }
    else console.warn('Signing and zipping a Mac app needs a Mac.');
    console.log(`App: ${bundle}`);
  } else {
    if (process.platform === 'win32') sh('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${dir}' -DestinationPath '${zip}'`]);
    else sh('zip', ['-qry', zip, path.basename(dir)], out);
    console.log(`Folder: ${dir}`);
  }
  try { console.log(`Zip: ${zip} (${((await stat(zip)).size / 1048576).toFixed(0)} MB)`); } catch {}
}
await rm(stage, { recursive: true, force: true });
