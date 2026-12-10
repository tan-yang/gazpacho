/**
 * Composes store screenshots at 1280x800 from the real captures.
 *
 * The captures come from the extension itself (tools/make-store-assets.mjs), so these are
 * not mockups. This step only lays them out on a branded background and adds captions.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const RAW = process.argv[2] ?? '/tmp/opencode';
const OUT = process.argv[3] ?? path.join(root, 'store', 'screenshots');
const W = 1280;
const H = 800;

const BG = '#fdf6ee';
const INK = '#2a1a12';
const MUTED = '#7a6353';
const ACCENT = '#b91c1c';

await mkdir(OUT, { recursive: true });

function magick(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('magick', args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (c) => (c === 0 ? resolve() : reject(new Error(`magick exited ${c}`))));
  });
}

/**
 * Rounded-corner card with a soft shadow.
 *
 * The page capture is opaque, so the mask only shapes the shadow; the card itself is drawn
 * on top. That keeps the shadow aligned even though the card has no transparent corners.
 */
async function framed(src, dest, width, pad = 48) {
  const inner = width - pad * 2;
  const radius = Math.round(inner * 0.055);

  const card = `${dest}.card.png`;
  const mask = `${dest}.mask.png`;

  await magick([src, '-resize', `${inner}x`, '-strip', card]);
  const height = await new Promise((resolve, reject) => {
    const child = spawn('magick', ['identify', '-format', '%h', card], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.on('error', reject);
    child.on('exit', () => resolve(Number.parseInt(out, 10)));
  });

  await magick([
    '-size',
    `${inner}x${height}`,
    'xc:none',
    '-fill',
    'white',
    '-draw',
    `roundrectangle 0,0,${inner - 1},${height - 1},${radius},${radius}`,
    mask,
  ]);

  // Shadow from the rounded silhouette, drawn first so the card sits on top of it.
  await magick([
    '-size',
    `${inner + 140}x${height + 140}`,
    'xc:none',
    '(', mask, '-background', 'black', '-shadow', '45x18+0+16', ')',
    '-geometry',
    '+70+62',
    '-composite',
    card,
    '-geometry',
    '+70+70',
    '-composite',
    '-strip',
    dest,
  ]);

  for (const f of [card, mask]) await writeFile(f, '');
}

/** Room behind the card, drawn as a very light tinted panel. */
function backdrop(dest) {
  return magick([
    '-size',
    `${W}x${H}`,
    `xc:${BG}`,
    '-fill',
    '#f6ece2',
    '-draw',
    `circle ${W * 0.92},${H * 0.08} ${W * 0.92},${H * 0.08 + 460}`,
    '-fill',
    '#fbe9e5',
    '-draw',
    `circle ${W * 0.04},${H * 1.02} ${W * 0.04},${H * 1.02 - 380}`,
    dest,
  ]);
}

async function caption(dest, lines) {
  const args = ['-size', `${W}x${H}`, 'xc:none', '-gravity', 'northwest'];
  let y = 250;
  for (const line of lines) {
    args.push('-font', line.font, '-pointsize', String(line.size), '-fill', line.fill, '-annotate', `+${line.x}+${y}`, line.text);
    y += line.advance;
  }
  args.push(dest);
  await magick(args);
}

const FONT_BOLD = '/usr/share/fonts/rsms-inter-fonts/InterDisplay-Bold.ttf';
const FONT_SEMI = '/usr/share/fonts/rsms-inter-fonts/InterDisplay-SemiBold.ttf';
const FONT_REG = '/usr/share/fonts/rsms-inter-fonts/InterDisplay-Regular.ttf';

const FRAME_PAD = 48;
const SHADOW_MARGIN = 70;

const shots = [
  {
    out: '1-popup.png',
    frame: path.join(RAW, 'store-popup-running-raw.png'),
    frameWidth: 460,
    x: 760,
    y: 100,
    kicker: 'TOOLBAR COUNTDOWN',
    title: ['A Pomodoro timer', 'that actually keeps time.'],
    body: ['Timestamps, not tick loops.', 'Pause it, sleep the laptop, close the tab.', 'The countdown is still right.'],
  },
  {
    out: '2-settings.png',
    frame: path.join(RAW, 'store-settings-raw.png'),
    frameWidth: 760,
    x: 510,
    y: 170,
    kicker: 'CUSTOMIZE',
    title: ['Your intervals.', 'Your language.'],
    body: ['1-1440 minutes per phase, 1-24 sessions per cycle.', 'Twelve UI languages, picked by you.'],
  },
  {
    out: '3-history.png',
    frame: path.join(RAW, 'store-history-raw.png'),
    frameWidth: 760,
    x: 510,
    y: 170,
    kicker: 'HISTORY',
    title: ['Your history.', 'Free and exportable.'],
    body: ['No account, no server, no paywall.', 'CSV and JSON backups anytime.'],
  },
  {
    out: '4-dark.png',
    frame: path.join(RAW, 'store-popup-dark-raw.png'),
    frameWidth: 460,
    x: 760,
    y: 100,
    kicker: 'DARK MODE',
    title: ['Follows your system', 'theme, both ways.'],
    body: ['Light and dark palettes.', 'Every colour meets WCAG AA.'],
  },
];

for (const shot of shots) {
  const bgPath = path.join(RAW, `bg-${shot.out}`);
  const cardPath = path.join(RAW, `card-${shot.out}`);
  const capPath = path.join(RAW, `cap-${shot.out}`);

  await backdrop(bgPath);

  // Crop tall page captures so the card fits the 800px canvas without shrinking to mud.
  const framedSrc = path.join(RAW, `src-${shot.out}`);
  if (shot.cropHeightCss) {
    // Captures are 2x. Crop the full page width so the layout keeps its own proportions,
    // and only trim vertically: a tall options page cannot fit an 800px canvas otherwise.
    await magick([
      shot.frame,
      '-gravity',
      'north',
      '-crop',
      `x${Math.round(shot.cropHeightCss * 2)}+0+${Math.round((shot.cropTopCss ?? 0) * 2)}`,
      '+repage',
      framedSrc,
    ]);
  } else {
    await magick([shot.frame, '-strip', framedSrc]);
  }
  await framed(framedSrc, cardPath, shot.frameWidth);

  const textX = 70;
  await caption(capPath, [
    { text: shot.kicker, font: FONT_SEMI, size: 16, fill: ACCENT, x: textX, advance: 44 },
    { text: shot.title[0], font: FONT_BOLD, size: 46, fill: INK, x: textX, advance: 54 },
    { text: shot.title[1], font: FONT_BOLD, size: 46, fill: INK, x: textX, advance: 70 },
    { text: shot.body[0], font: FONT_REG, size: 21, fill: MUTED, x: textX, advance: 32 },
    { text: shot.body[1] ?? '', font: FONT_REG, size: 21, fill: MUTED, x: textX, advance: 32 },
    { text: shot.body[2] ?? '', font: FONT_REG, size: 21, fill: MUTED, x: textX, advance: 32 },
  ]);

  // The framed card includes a shadow margin; offset the placement to account for it.
  await magick([
    bgPath,
    cardPath,
    '-geometry',
    `+${shot.x - SHADOW_MARGIN}+${shot.y - SHADOW_MARGIN}`,
    '-composite',
    capPath,
    '-composite',
    // Opaque 8-bit sRGB: the Web Store rejects 16-bit PNGs, and the composite already
    // fills the whole canvas so the alpha channel is dead weight.
    '-background', BG,
    '-alpha', 'remove',
    '-alpha', 'off',
    '-depth', '8',
    '-strip',
    path.join(OUT, shot.out),
  ]);
  console.log('wrote', path.relative(root, path.join(OUT, shot.out)));
}

// Delete the intermediate files.
for (const shot of shots) {
  for (const prefix of ['bg', 'card', 'cap']) {
    await writeFile(path.join(RAW, `${prefix}-${shot.out}`), '');
  }
}
