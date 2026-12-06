/**
 * Build a store-ready zip from dist/. Uses `zip` when available, otherwise the built-in
 * deflate via Node's zlib is avoided on purpose: Chrome's Web Store accepts plain zips,
 * and `zip -r` preserves the directory layout without surprises.
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

if (!existsSync(dist)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const outFile = path.join(root, `gazpacho-${pkg.version}.zip`);
await rm(outFile, { force: true });

await new Promise((resolve, reject) => {
  const child = spawn('zip', ['-r', '-q', outFile, '.'], { cwd: dist, stdio: 'inherit' });
  child.on('error', reject);
  child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`zip exited ${code}`))));
});

console.log(`wrote ${path.relative(root, outFile)}`);
