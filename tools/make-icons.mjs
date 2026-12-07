/**
 * Icon generator.
 *
 * The master art lives in assets/icon-source.jpeg: a tomato pan drawn flat-on, on a cream plate.
 * For an app icon that reads as "an object", not "a circle", we cut the pan out of the
 * plate, tilt it 30° clockwise, give it a soft contact shadow, and downsample. A 45°
 * tilt was tried and made the elliptical pan body look elongated at 16px; 30° keeps the
 * handles diagonal (the dynamic part) while the body still reads as round.
 *
 * Requires ImageMagick (`magick` on PATH). Run `node tools/make-icons.mjs` after changing
 * the source art; icons/*.png are committed so a plain checkout never needs magick.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const SRC = process.argv[2] ?? path.join(root, 'assets', 'icon-source.jpeg');
const OUT = process.argv[3] ?? path.join(root, 'icons');
const ANGLE = Number(process.env.GZ_ICON_ANGLE ?? -30); // ImageMagick: negative = counter-clockwise
const SIZES = [16, 32, 48, 128];
const PLATE = [1024, 1810]; // a point on the cream plate, below the pan, used to seed the key

function magick(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('magick', args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`magick exited ${code}`))));
  });
}

const tmp = await mkdtemp(path.join(tmpdir(), 'gz-icons-'));
try {
  const pot = path.join(tmp, 'pot.png');
  const rot = path.join(tmp, 'rot.png');

  // Key out the cream plate (and its drop shadow) from both corners, leaving just the pan.
  await magick([
    SRC,
    '-alpha', 'set',
    '-fuzz', '26%',
    '-fill', 'none',
    '-draw', 'alpha 0,0 floodfill',
    '-draw', `alpha ${PLATE[0]},${PLATE[1]} floodfill`,
    '-trim', '+repage',
    pot,
  ]);

  await magick([
    pot,
    '-background', 'none',
    '-filter', 'Lanczos',
    '-rotate', String(ANGLE),
    '+repage',
    '-trim', '+repage',
    rot,
  ]);

  await mkdir(OUT, { recursive: true });

  for (const size of SIZES) {
    // Work at 8x and downsample once: rotating a 16px bitmap directly is mush.
    const master = size * 8;
    const fit = Math.round(master * 0.96);
    const blur = Math.max(1, Math.round(master * 0.01));
    const dy = Math.max(1, Math.round(master * 0.007));
    const file = path.join(OUT, `icon-${size}.png`);

    await magick([
      rot,
      '-resize', `${fit}x${fit}`,
      // Shadow from the same silhouette, offset down, merged under the art.
      '(', '+clone',
      '-background', '#4a1f0d',
      '-shadow', `20x${blur}+0+${dy}`,
      ')',
      '+swap',
      '-background', 'none',
      '-layers', 'merge',
      '+repage',
      '-background', 'none',
      '-gravity', 'center',
      '-extent', `${fit}x${fit}`,
      '-resize', `${size}x${size}`,
      '-strip',
      file,
    ]);
    const info = await stat(file);
    console.log(`${path.relative(root, file)}  ${size}x${size}  ${(info.size / 1024).toFixed(1)} KiB`);
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
