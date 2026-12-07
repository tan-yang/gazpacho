import { build, context } from 'esbuild';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = process.env.GZ_OUTDIR ? path.resolve(process.env.GZ_OUTDIR) : path.join(root, 'dist');
const dev = process.env.GZ_DEV_SECONDS === '1';
const watch = process.argv.includes('--watch');

const entries = {
  background: 'src/background/sw.ts',
  popup: 'src/popup/popup.ts',
  options: 'src/options/options.ts',
  offscreen: 'src/offscreen/audio.ts',
};

const options = {
  bundle: true,
  format: 'esm',
  target: 'chrome116',
  platform: 'browser',
  sourcemap: false,
  minify: !dev,
  logLevel: 'info',
  define: {
    __GZ_DEV_SCALE__: dev ? String(1 / 60) : '1',
    __GZ_DEV__: dev ? 'true' : 'false',
  },
  entryPoints: Object.fromEntries(
    Object.entries(entries).map(([name, file]) => [name, path.join(root, file)]),
  ),
  outdir: dist,
  entryNames: '[name]',
};

const staticFiles = [
  ['manifest.json', 'manifest.json'],
  ['src/popup/popup.html', 'popup.html'],
  ['src/options/options.html', 'options.html'],
  ['src/offscreen/offscreen.html', 'offscreen.html'],
  ['src/popup/popup.css', 'popup.css'],
  ['src/options/options.css', 'options.css'],
];

async function copyStatic() {
  await mkdir(dist, { recursive: true });
  for (const [from, to] of staticFiles) {
    await cp(path.join(root, from), path.join(dist, to));
  }
  const icons = path.join(root, 'icons');
  if (existsSync(icons)) {
    await cp(icons, path.join(dist, 'icons'), { recursive: true });
  }
  // Chrome reads the item name and description from _locales. The in-app language picker
  // is a separate system (src/core/locales), so the two never share strings.
  const locales = path.join(root, '_locales');
  if (!existsSync(locales)) {
    throw new Error('_locales/ is missing: manifest uses __MSG_appName__ and would not load');
  }
  await cp(locales, path.join(dist, '_locales'), { recursive: true });
  // Dev builds leave a marker so the package guard can refuse to ship them.
  if (dev) {
    await writeFile(
      path.join(dist, 'DEV-BUILD-DO-NOT-SHIP.txt'),
      'Built with GZ_DEV_SECONDS=1: one displayed minute equals one second.\n',
    );
  }
  // Stamp the built manifest version from package.json so they never drift.
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const manifestPath = path.join(dist, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.version = pkg.version;
  if (dev) manifest.version_name = `${pkg.version} (dev)`;
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

async function run() {
  await rm(dist, { recursive: true, force: true });
  await copyStatic();
  if (watch) {
    const ctx = await context(options);
    await ctx.watch();
    console.log('watching…');
    return;
  }
  await build(options);
  console.log(`built ${dev ? '(dev: 1 unit = 1 second) ' : ''}-> ${path.relative(root, dist) || '.'}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
