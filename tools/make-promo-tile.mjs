/**
 * Small promo tile (440x280), the image the Chrome Web Store shows next to a listing in
 * some placements. Optional, but cheap: the mark plus the wordmark on the brand cream.
 *
 * Requires ImageMagick. Output is opaque 8-bit sRGB because the store rejects 16-bit PNGs.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const OUT = process.argv[2] ?? path.join(root, 'store', 'promo-tile-440x280.png');
const ICON = path.join(root, 'icons', 'icon-128.png');
const W = 440;
const H = 280;

const BG = '#fdf6ee';
const INK = '#2a1a12';
const ACCENT = '#b91c1c';
const MUTED = '#7a6353';
const FONT_BOLD = '/usr/share/fonts/rsms-inter-fonts/InterDisplay-Bold.ttf';
const FONT_REG = '/usr/share/fonts/rsms-inter-fonts/InterDisplay-Regular.ttf';

function magick(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('magick', args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`magick exited ${code}`))));
  });
}

await magick([
  '-size', `${W}x${H}`, `xc:${BG}`,
  // A soft corner tint, same family as the screenshot backdrops.
  '-fill', '#f6ece2', '-draw', `circle ${W - 30},10 ${W - 30},-150`,
  '-fill', '#fbe9e5', '-draw', `circle 10,${H} 10,${H - 150}`,
  // Parentheses keep -resize from touching the background: without them it shrinks the
  // whole canvas to 96px and the output is just the icon.
  '(', ICON, '-resize', '96x96', ')',
  '-geometry', '+40+92', '-composite',
  '-font', FONT_BOLD, '-pointsize', '40', '-fill', ACCENT,
  '-annotate', '+156+140', 'Gazpacho',
  '-font', FONT_REG, '-pointsize', '17', '-fill', INK,
  '-annotate', '+157+172', 'Pomodoro timer for Chrome',
  '-font', FONT_REG, '-pointsize', '14', '-fill', MUTED,
  '-annotate', '+157+196', 'No account. No ads. Free history.',
  '-background', BG, '-alpha', 'remove', '-alpha', 'off',
  '-depth', '8', '-strip',
  OUT,
]);
console.log('wrote', path.relative(root, OUT));
