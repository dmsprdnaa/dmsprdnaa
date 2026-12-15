import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const FONT_REG_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

const THEMES = {
  light: {
    name: 'light',
    cardBg: '#FBF3EC',
    innerBg: '#F4E6DC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    muted: '#7A5E5A',
    accent: '#E1141A',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    faceShades: ['#F6DDD6', '#F4C2BA', '#EF9E96', '#EB736B', '#E1141A', '#BA0D13', '#84070B']
  },
  dark: {
    name: 'dark',
    cardBg: '#140A0B',
    innerBg: '#1C0E10',
    border: '#2E1A1C',
    text: '#FBF3EC',
    muted: '#A98F8B',
    accent: '#FF5A5E',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    faceShades: ['#2E1214', '#4B1216', '#721319', '#9E141B', '#CC181E', '#EB2A30', '#FF686B']
  }
};

// Crisp 5x7 bitmap font for header name
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

const ICON_SLUG_ALIASES = {
  javascript: 'javascript',
  typescript: 'typescript',
  svelte: 'svelte',
  react: 'react',
  'next.js': 'nextdotjs',
  nextjs: 'nextdotjs',
  'node.js': 'nodedotjs',
  nodejs: 'nodedotjs',
  go: 'go',
  golang: 'go',
  laravel: 'laravel',
  php: 'php',
  'tailwind css': 'tailwindcss',
  tailwindcss: 'tailwindcss',
  postgresql: 'postgresql',
  postgres: 'postgresql',
  mysql: 'mysql',
  redis: 'redis',
  docker: 'docker',
  nginx: 'nginx',
  linux: 'linux',
  git: 'git',
  python: 'python',
  github: 'github',
  instagram: 'instagram',
  linkedin: 'linkedin',
  gsap: 'greensock',
  'three.js': 'threedotjs',
  threejs: 'threedotjs'
};

function findSimpleIcon(name) {
  const key = (name || '').trim().toLowerCase();
  const slug = ICON_SLUG_ALIASES[key] || key.replace(/[^a-z0-9]/g, '');
  const exportKey = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  if (simpleIcons[exportKey]) return simpleIcons[exportKey];
  for (const val of Object.values(simpleIcons)) {
    if (val && typeof val === 'object' && val.slug === slug) return val;
  }
  return null;
}

function renderIconPath(name, size, color) {
  const key = (name || '').trim().toLowerCase();
  if (key === 'email' || key === 'mail') {
    const scale = size / 24;
    return `<g transform="scale(${scale.toFixed(4)})"><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm0 2v.4l8 5.2 8-5.2V7H4zm16 10V9.7l-7.45 4.84a1 1 0 0 1-1.1 0L4 9.7V17h16z" fill="${color}"/></g>`;
  }
  if (key === 'linkedin') {
    const scale = size / 24;
    return `<g transform="scale(${scale.toFixed(4)})"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" fill="${color}"/></g>`;
  }
  const icon = findSimpleIcon(name);
  if (icon?.path) {
    const scale = size / 24;
    return `<g transform="scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }
  const scale = size / 24;
  return `<g transform="scale(${scale.toFixed(4)})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9l6 6M15 9l-6 6"/></g>`;
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (lines.length === maxLines - 1) {
        const overflow = `${current} ${words.slice(i).join(' ')}`.trim();
        lines.push(overflow.slice(0, Math.max(1, maxChars - 3)).trimEnd() + '...');
        current = '';
        break;
      }
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function seededRand(seed) {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function buildSampleData(config) {
  const days = [];
  const baseDate = new Date('2026-12-15T00:00:00Z');
  const rng = seededRand(42019);
  for (let i = 363; i >= 0; i -= 1) {
    const d = new Date(baseDate.getTime() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    // Construct realistic bursts including a 19-day streak
    let count = 0;
    if (i >= 42 && i <= 60) {
      count = Math.floor(rng() * 6) + 2;
    } else if (i <= 7) {
      count = Math.floor(rng() * 5) + 1;
    } else if (rng() > 0.45) {
      count = Math.floor(rng() * 7) + 1;
    }
    days.push({ date: iso, count });
  }
  return {
    username: config.username,
    stats: {
      commits: 428,
      prs: 34,
      issues: 19,
      stars: 28,
      repos: 16,
      followers: 24
    },
    languages: [
      { name: 'TypeScript', percent: 34, color: '#3178C6' },
      { name: 'Svelte', percent: 28, color: '#FF3E00' },
      { name: 'Go', percent: 20, color: '#00ADD8' },
      { name: 'PHP', percent: 11, color: '#777BB4' },
      { name: 'Other', percent: 7, color: '#A98F8B' }
    ],
    streak: {
      totalContributions: days.reduce((s, d) => s + d.count, 0),
      current: 8,
      currentStart: days[days.length - 8].date,
      currentEnd: days[days.length - 1].date,
      longest: 19,
      longestStart: days[days.length - 61].date,
      longestEnd: days[days.length - 43].date,
      days
    }
  };
}

async function createFontDefs(fontRegBuf, fontBoldBuf, cardText) {
  const uniqueChars = [...new Set((' ' + cardText + '0123456789.:,-/()[]<>|').split(''))].join('');
  const [subReg, subBold] = await Promise.all([
    subsetFont(fontRegBuf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fontBoldBuf, uniqueChars, { targetFormat: 'woff2' })
  ]);
  const regB64 = Buffer.from(subReg).toString('base64');
  const boldB64 = Buffer.from(subBold).toString('base64');
  return `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url('data:font/woff2;base64,${regB64}') format('woff2');}@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url('data:font/woff2;base64,${boldB64}') format('woff2');}`;
}

function cardFrame(w, h, t, fontCss, extraCss, body) {
  const baseCss = `
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .sq { transform-box: fill-box; transform-origin: center; animation: sqCycle 12s cubic-bezier(0.22,1,0.36,1) infinite; }
    .tile { transform-box: fill-box; transform-origin: center; animation: tileFlip 12s cubic-bezier(0.22,1,0.36,1) infinite; }
    .row { animation: rowFade 12s ease-in-out infinite; }
    @keyframes sqCycle {
      0%, 62% { opacity: 1; transform: scale(1); }
      67%, 72% { opacity: 0; transform: scale(0.25); }
      78%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes tileFlip {
      0%, 62% { opacity: 1; transform: scaleX(1); }
      67%, 72% { opacity: 0; transform: scaleX(0.1); }
      79%, 100% { opacity: 1; transform: scaleX(1); }
    }
    @keyframes rowFade {
      0%, 62% { opacity: 1; transform: translateY(0); }
      67%, 72% { opacity: 0; transform: translateY(4px); }
      79%, 100% { opacity: 1; transform: translateY(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
  `;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <defs>
    <style>${fontCss}${baseCss}${extraCss}</style>
  </defs>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${t.cardBg}" stroke="${t.border}" stroke-width="2"/>
  ${body}
</svg>
`;
}

function cardTitleRow(t, label, rightText, sampleFlag = false, w = 1280) {
  const samplePill = sampleFlag
    ? `<g transform="translate(${w - 134}, 24)"><rect x="0" y="0" width="102" height="22" rx="6" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1"/><text x="51" y="15" text-anchor="middle" font-size="11" font-weight="700" fill="${t.muted}">Sample data</text></g>`
    : '';
  const rightX = sampleFlag ? w - 146 : w - 32;
  const rightEl = rightText
    ? `<text x="${rightX}" y="39" text-anchor="end" font-size="13" fill="${t.muted}">${esc(rightText)}</text>`
    : '';
  return `
    <rect x="32" y="28" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="54" y="39" font-size="15" font-weight="700" fill="${t.text}">${esc(label)}</text>
    ${rightEl}
    ${samplePill}
  `;
}

async function processAvatarGrid(avatarPath) {
  const raw = await sharp(avatarPath)
    .resize(40, 40, { fit: 'cover', position: 'centre' })
    .grayscale()
    .raw()
    .toBuffer();
  const grid = [];
  for (let y = 0; y < 40; y += 1) {
    const row = [];
    for (let x = 0; x < 40; x += 1) {
      const lum = raw[y * 40 + x]; // 0 = pure black, 255 = pure white
      if (lum >= 235) {
        row.push(-1); // empty plain background
      } else {
        // Dark pixels (0) -> highest accent shade (6); lighter gray -> lower shade (0..5)
        const strength = (235 - lum) / 235;
        const idx = Math.min(6, Math.max(0, Math.floor(strength * 7)));
        row.push(idx);
      }
    }
    grid.push(row);
  }
  return grid;
}

function buildHeaderCard(config, avatarGrid, t, fontCss) {
  const w = 1280;
  const h = 420;
  // Left portrait: 40x40 grid at x=36, y=36, cell=8.5, step=8.7 -> 348x348
  const pX = 36;
  const pY = 36;
  const pStep = 8.7;
  const pSize = 7.4;
  let portraitRects = '';
  for (let gy = 0; gy < 40; gy += 1) {
    for (let gx = 0; gx < 40; gx += 1) {
      const shadeIdx = avatarGrid[gy][gx];
      const rx = (pX + gx * pStep).toFixed(1);
      const ry = (pY + gy * pStep).toFixed(1);
      if (shadeIdx === -1) {
        portraitRects += `<rect x="${rx}" y="${ry}" width="${pSize}" height="${pSize}" rx="1.6" fill="${t.squares[0]}" opacity="0.45"/>`;
      } else {
        const delay = (((gx + gy) / 80) * 1.45).toFixed(2);
        portraitRects += `<rect class="sq" style="animation-delay:${delay}s" x="${rx}" y="${ry}" width="${pSize}" height="${pSize}" rx="1.6" fill="${t.faceShades[shadeIdx]}"/>`;
      }
    }
  }

  // Right side: contribution-style pixel grid spelling shortName (up to 8 chars)
  const word = (config.shortName || config.username || 'DIMAS').toUpperCase().slice(0, 8);
  const cols = word.length * 6 - 1;
  const rows = 7;
  const rightStartX = 430;
  const maxGridWidth = 800;
  const nStep = Math.min(24, Math.floor(maxGridWidth / Math.max(cols + 4, 34)));
  const nSize = Math.max(12, Math.floor(nStep * 0.82));
  const totalGridCols = Math.max(cols + 2, 34);
  const gridOffsetX = rightStartX;
  const gridOffsetY = 66;
  const wordStartCol = Math.floor((totalGridCols - cols) / 2);

  // Build lit bitmap map
  const lit = new Set();
  for (let c = 0; c < word.length; c += 1) {
    const ch = word[c];
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let ry = 0; ry < 7; ry += 1) {
      for (let rx = 0; rx < 5; rx += 1) {
        if (glyph[ry][rx] === '1') {
          lit.add(`${wordStartCol + c * 6 + rx},${ry}`);
        }
      }
    }
  }

  const rng = seededRand(9137);
  let nameGrid = '';
  for (let ry = 0; ry < rows; ry += 1) {
    for (let cx = 0; cx < totalGridCols; cx += 1) {
      const sx = gridOffsetX + cx * nStep;
      const sy = gridOffsetY + ry * nStep;
      const bgLvl = rng() > 0.65 ? 1 : 0;
      nameGrid += `<rect x="${sx}" y="${sy}" width="${nSize}" height="${nSize}" rx="3.5" fill="${t.squares[bgLvl]}"/>`;
      if (lit.has(`${cx},${ry}`)) {
        const delay = ((cx / totalGridCols) * 1.15 + ry * 0.03).toFixed(2);
        nameGrid += `<rect class="sq" style="animation-delay:${delay}s" x="${sx}" y="${sy}" width="${nSize}" height="${nSize}" rx="3.5" fill="${t.squares[4]}"/>`;
      }
    }
  }

  // Subtle light sweep bar over pixel name
  const sweepW = totalGridCols * nStep;
  const sweepH = rows * nStep;
  const extraCss = `
    .sweep { animation: sweepMove 12s ease-in-out infinite; }
    @keyframes sweepMove {
      0%, 82% { opacity: 0; transform: translateX(-60px); }
      88% { opacity: 0.25; }
      96%, 100% { opacity: 0; transform: translateX(${sweepW + 40}px); }
    }
  `;

  const body = `
    <rect x="24" y="24" width="372" height="372" rx="14" fill="${t.innerBg}" stroke="${t.border}" stroke-width="1"/>
    ${portraitRects}
    <g>
      <rect x="${rightStartX - 14}" y="24" width="${w - rightStartX - 10}" height="236" rx="14" fill="${t.innerBg}" stroke="${t.border}" stroke-width="1"/>
      <text x="${rightStartX}" y="50" font-size="12" font-weight="700" fill="${t.muted}">@${esc(config.username)} • README.md</text>
      ${nameGrid}
      <clipPath id="nameClip"><rect x="${gridOffsetX}" y="${gridOffsetY}" width="${sweepW}" height="${sweepH}" rx="4"/></clipPath>
      <g clip-path="url(#nameClip)">
        <rect class="sweep" x="${gridOffsetX}" y="${gridOffsetY}" width="44" height="${sweepH}" fill="${t.text}" opacity="0"/>
      </g>
    </g>
    <text x="${rightStartX}" y="308" font-size="22" font-weight="700" fill="${t.text}">${esc(config.role)}</text>
    <rect x="${rightStartX}" y="338" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="${rightStartX + 22}" y="349" font-size="16" font-weight="700" fill="${t.muted}">${esc(config.location)}</text>
    <text x="${w - 34}" y="388" text-anchor="end" font-size="12" fill="${t.muted}">contribution-squares • light &amp; dark</text>
  `;
  return cardFrame(w, h, t, fontCss, extraCss, body);
}

function buildAboutCard(config, t, fontCss) {
  const items = config.about.slice(0, 5);
  const w = 1280;
  const rowH = 54;
  const startY = 86;
  const h = startY + items.length * rowH + 28;
  const lineEndY = startY + (items.length - 1) * rowH + 14;

  const extraCss = `
    .branch { transform-box: fill-box; transform-origin: top center; animation: branchDraw 12s ease-in-out infinite; }
    @keyframes branchDraw {
      0%, 62% { opacity: 1; transform: scaleY(1); }
      67%, 72% { opacity: 0; transform: scaleY(0); }
      79%, 100% { opacity: 1; transform: scaleY(1); }
    }
  `;

  let rowsMarkup = '';
  items.forEach((item, idx) => {
    const y = startY + idx * rowH;
    const hash = shortHash(`${item.message}:${item.date}:${idx}`);
    const delay = (idx * 0.2).toFixed(2);
    const isHead = idx === 0;
    const nodeFill = isHead ? t.squares[4] : t.squares[2];
    const headTag = isHead
      ? `<text x="150" y="${y + 18}" font-size="14" font-weight="700" fill="${t.accent}">(HEAD -&gt; main)</text>`
      : '';
    const msgX = isHead ? 292 : 150;
    const maxChars = isHead ? 72 : 88;
    const msg = item.message.length > maxChars ? item.message.slice(0, maxChars - 3) + '...' : item.message;

    rowsMarkup += `
      <g class="row" style="animation-delay:${delay}s">
        <rect x="40" y="${y + 7}" width="14" height="14" rx="4" fill="${nodeFill}" stroke="${t.cardBg}" stroke-width="2"/>
        <text x="72" y="${y + 18}" font-size="14" font-weight="700" fill="${t.squares[3]}">${hash}</text>
        ${headTag}
        <text x="${msgX}" y="${y + 18}" font-size="14" fill="${t.text}">${esc(msg)}</text>
        <text x="${w - 36}" y="${y + 18}" text-anchor="end" font-size="13" fill="${t.muted}">${esc(item.date)}</text>
      </g>
    `;
  });

  const body = `
    ${cardTitleRow(t, 'about', 'git log --graph', false, w)}
    <rect class="branch" x="45.5" y="${startY + 12}" width="3" height="${Math.max(10, lineEndY - (startY + 12))}" rx="1.5" fill="${t.squares[2]}"/>
    ${rowsMarkup}
  `;
  return cardFrame(w, h, t, fontCss, extraCss, body);
}

function buildStackCard(config, t, fontCss) {
  const items = config.stack.slice(0, 16);
  const w = 1280;
  const cols = 8;
  const rows = Math.ceil(items.length / cols);
  const tileW = 140;
  const tileH = 104;
  const gapX = 13;
  const gapY = 14;
  const padX = 36;
  const startY = 74;
  const h = startY + rows * tileH + (rows - 1) * gapY + 28;

  let tiles = '';
  items.forEach((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const delay = (idx * 0.08).toFixed(2);
    const iconSvg = renderIconPath(tool, 30, t.accent);
    const label = tool.length > 13 ? tool.slice(0, 12) + '.' : tool;

    tiles += `
      <g class="tile" style="animation-delay:${delay}s" transform="translate(${x}, ${y})">
        <rect x="0" y="0" width="${tileW}" height="${tileH}" rx="12" fill="${t.innerBg}" stroke="${t.border}" stroke-width="1.5"/>
        <g transform="translate(${(tileW - 30) / 2}, 22)">${iconSvg}</g>
        <text x="${tileW / 2}" y="82" text-anchor="middle" font-size="12.5" font-weight="700" fill="${t.text}">${esc(label)}</text>
      </g>
    `;
  });

  const body = `
    ${cardTitleRow(t, 'stack', `ls ~/stack | wc -l ${items.length}`, false, w)}
    ${tiles}
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildStatsCard(stats, usingSampleData, t, fontCss) {
  const w = 630;
  const h = 340;
  const metrics = [
    { label: 'Commits', value: stats.commits },
    { label: 'PRs', value: stats.prs },
    { label: 'Issues', value: stats.issues },
    { label: 'Stars', value: stats.stars },
    { label: 'Repos', value: stats.repos }
  ];

  // Log-scale tower height (1..10 stacked blocks) so small metrics still appear clearly
  const maxLog = Math.max(...metrics.map((m) => Math.log10((m.value || 0) + 1)), 1);
  const maxBlocks = 9;
  const blockW = 68;
  const blockH = 16;
  const gapY = 4;
  const baseBottomY = 282;
  const colPositions = [78, 186, 294, 402, 510];

  let towers = '';
  metrics.forEach((m, cIdx) => {
    const cx = colPositions[cIdx];
    const ratio = m.value > 0 ? Math.max(0.18, Math.log10(m.value + 1) / maxLog) : 0.08;
    const activeBlocks = m.value > 0 ? Math.max(1, Math.round(ratio * maxBlocks)) : 0;

    for (let b = 0; b < maxBlocks; b += 1) {
      const y = baseBottomY - (b + 1) * (blockH + gapY);
      const bx = cx - blockW / 2;
      if (b < activeBlocks) {
        const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / maxBlocks) * 4)));
        const delay = (cIdx * 0.12 + b * 0.06).toFixed(2);
        towers += `<rect class="sq" style="animation-delay:${delay}s" x="${bx}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${t.squares[shadeIdx]}"/>`;
      } else {
        towers += `<rect x="${bx}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${t.squares[0]}" opacity="0.14"/>`;
      }
    }

    const valY = baseBottomY - activeBlocks * (blockH + gapY) - 10;
    const delayVal = (cIdx * 0.12 + 0.35).toFixed(2);
    towers += `
      <text class="row" style="animation-delay:${delayVal}s" x="${cx}" y="${valY}" text-anchor="middle" font-size="16" font-weight="700" fill="${t.text}">${esc(formatNumber(m.value))}</text>
      <text x="${cx}" y="308" text-anchor="middle" font-size="13" font-weight="700" fill="${t.muted}">${esc(m.label)}</text>
    `;
  });

  const body = `
    ${cardTitleRow(t, 'stats', usingSampleData ? '' : `${formatNumber(stats.followers)} followers`, usingSampleData, w)}
    ${towers}
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildLanguagesCard(languages, usingSampleData, t, fontCss) {
  const w = 630;
  const h = 340;
  // Build 100 cells assigned sequentially across top languages
  const list = languages.length ? languages : [{ name: 'Code', percent: 100, color: t.accent }];
  const cells = [];
  list.forEach((lang, langIdx) => {
    const shade = t.squares[4 - (langIdx % 4)]; // crisp palette shades 4,3,2,1
    for (let i = 0; i < lang.percent && cells.length < 100; i += 1) {
      cells.push(shade);
    }
  });
  while (cells.length < 100) cells.push(t.squares[0]);

  // 10x10 grid on left
  const startX = 36;
  const startY = 76;
  const step = 23;
  const size = 18;
  let gridRects = '';
  for (let i = 0; i < 100; i += 1) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const x = startX + col * step;
    const y = startY + row * step;
    const delay = (i * 0.015).toFixed(2);
    gridRects += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="4" fill="${t.squares[0]}"/>`;
    gridRects += `<rect class="sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="4" fill="${cells[i]}"/>`;
  }

  // Legend on right
  let legend = '';
  const legX = 296;
  list.slice(0, 7).forEach((lang, idx) => {
    const y = 92 + idx * 34;
    const swatch = t.squares[4 - (idx % 4)];
    const delay = (idx * 0.14).toFixed(2);
    legend += `
      <g class="row" style="animation-delay:${delay}s">
        <rect x="${legX}" y="${y - 12}" width="14" height="14" rx="4" fill="${swatch}"/>
        <text x="${legX + 24}" y="${y}" font-size="14" font-weight="700" fill="${t.text}">${esc(lang.name)}</text>
        <text x="${w - 36}" y="${y}" text-anchor="end" font-size="14" font-weight="700" fill="${t.muted}">${lang.percent}%</text>
      </g>
    `;
  });

  const body = `
    ${cardTitleRow(t, 'languages', usingSampleData ? '' : '100 squares = 100%', usingSampleData, w)}
    ${gridRects}
    ${legend}
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildStreakCard(streak, usingSampleData, t, fontCss) {
  const w = 1280;
  const h = 290;
  const days = streak.days || [];
  const totalWeeks = Math.ceil(days.length / 7);
  const startX = 36;
  const startY = 82;
  const step = 17.5;
  const size = 13.5;

  let grid = '';
  let streakStep = 0;
  days.forEach((day, idx) => {
    const week = Math.floor(idx / 7);
    const dow = idx % 7;
    if (week >= 53) return;
    const x = (startX + week * step).toFixed(1);
    const y = (startY + dow * step).toFixed(1);
    const lvl = day.count === 0 ? 0 : day.count <= 2 ? 1 : day.count <= 4 ? 2 : 3;
    const inLongest =
      streak.longestStart &&
      streak.longestEnd &&
      day.date >= streak.longestStart &&
      day.date <= streak.longestEnd &&
      day.count > 0;

    grid += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="3" fill="${t.squares[lvl]}"/>`;
    if (inLongest) {
      const delay = (streakStep * 0.06).toFixed(2);
      streakStep += 1;
      grid += `<rect class="sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${size}" height="${size}" rx="3" fill="${t.squares[4]}"/>`;
    }
  });

  const panelX = 980;
  const statBoxes = [
    {
      title: 'Total Contributions',
      value: `${formatNumber(streak.totalContributions)}`,
      sub: 'Past 365 days',
      y: 66
    },
    {
      title: 'Current Streak',
      value: `${streak.current} days`,
      sub: streak.currentStart ? `${streak.currentStart} -> ${streak.currentEnd}` : 'Start pushing today',
      y: 135
    },
    {
      title: 'Longest Streak',
      value: `${streak.longest} days`,
      sub: streak.longestStart ? `${streak.longestStart} -> ${streak.longestEnd}` : 'No streak recorded',
      y: 204
    }
  ];

  let rightPanel = '';
  statBoxes.forEach((box, idx) => {
    const delay = (idx * 0.16).toFixed(2);
    rightPanel += `
      <g class="row" style="animation-delay:${delay}s">
        <rect x="${panelX}" y="${box.y}" width="268" height="58" rx="10" fill="${t.innerBg}" stroke="${t.border}" stroke-width="1"/>
        <text x="${panelX + 14}" y="${box.y + 22}" font-size="11.5" font-weight="700" fill="${t.muted}">${esc(box.title)}</text>
        <text x="${panelX + 14}" y="${box.y + 44}" font-size="16" font-weight="700" fill="${t.text}">${esc(box.value)}</text>
        <text x="${panelX + 254}" y="${box.y + 43}" text-anchor="end" font-size="10.5" fill="${t.muted}">${esc(box.sub)}</text>
      </g>
    `;
  });

  let scaleLegend = '';
  for (let s = 0; s < 5; s += 1) {
    scaleLegend += `<rect x="${830 + s * 18}" y="241" width="13" height="13" rx="3" fill="${t.squares[s]}"/>`;
  }

  const body = `
    ${cardTitleRow(t, 'streak', usingSampleData ? '' : `${totalWeeks} weeks`, usingSampleData, w)}
    <rect x="28" y="66" width="936" height="154" rx="12" fill="${t.innerBg}" stroke="${t.border}" stroke-width="1"/>
    ${grid}
    <text x="36" y="252" font-size="12" fill="${t.muted}">Highlighted squares show the longest consecutive contribution streak.</text>
    <text x="820" y="252" text-anchor="end" font-size="11" fill="${t.muted}">Less</text>
    ${scaleLegend}
    <text x="926" y="252" font-size="11" fill="${t.muted}">More</text>
    ${rightPanel}
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildProjectsHeadingCard(count, t, fontCss) {
  const w = 1280;
  const h = 68;
  const body = cardTitleRow(t, 'projects', `${count} featured repositories`, false, w);
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildProjectCard(proj, idx, t, fontCss) {
  const w = 630;
  const h = 196;
  const lines = wrapText(proj.description, 62, 2);
  const tags = (proj.tags || []).slice(0, 3);
  const delay = (idx * 0.15).toFixed(2);

  let tagSvg = '';
  let tx = 28;
  tags.forEach((tag) => {
    const tw = Math.max(58, tag.length * 8 + 20);
    tagSvg += `
      <rect x="${tx}" y="146" width="${tw}" height="24" rx="6" fill="${t.innerBg}" stroke="${t.border}" stroke-width="1"/>
      <text x="${tx + tw / 2}" y="162" text-anchor="middle" font-size="11.5" font-weight="700" fill="${t.muted}">${esc(tag)}</text>
    `;
    tx += tw + 8;
  });

  // 4 tiny animated corner accent squares
  let cornerSquares = '';
  for (let i = 0; i < 4; i += 1) {
    const sx = w - 28 - (3 - i) * 14;
    const sqDelay = (idx * 0.12 + i * 0.1).toFixed(2);
    cornerSquares += `<rect class="sq" style="animation-delay:${sqDelay}s" x="${sx}" y="24" width="10" height="10" rx="2.5" fill="${t.squares[i + 1]}"/>`;
  }

  const body = `
    <g class="row" style="animation-delay:${delay}s">
      <rect x="28" y="24" width="11" height="11" rx="3" fill="${t.accent}"/>
      <text x="48" y="34" font-size="17" font-weight="700" fill="${t.text}">${esc(proj.name)}</text>
      ${cornerSquares}
      <text x="28" y="72" font-size="13.5" fill="${t.muted}">${esc(lines[0] || '')}</text>
      ${lines[1] ? `<text x="28" y="94" font-size="13.5" fill="${t.muted}">${esc(lines[1])}</text>` : ''}
      ${tagSvg}
      <circle cx="${w - 110}" cy="158" r="5" fill="${esc(proj.languageColor || t.accent)}"/>
      <text x="${w - 98}" y="162" font-size="12.5" font-weight="700" fill="${t.text}">${esc(proj.language)}</text>
    </g>
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildLinkCard(link, idx, t, fontCss) {
  const w = 292;
  const h = 84;
  const delay = (idx * 0.1).toFixed(2);
  const iconSvg = renderIconPath(link.icon || link.label, 24, t.accent);

  const body = `
    <g class="tile" style="animation-delay:${delay}s">
      <g transform="translate(24, 30)">${iconSvg}</g>
      <text x="64" y="47" font-size="16" font-weight="700" fill="${t.text}">${esc(link.label)}</text>
      <rect class="sq" style="animation-delay:${delay}s" x="${w - 34}" y="35" width="12" height="12" rx="3" fill="${t.squares[3]}"/>
    </g>
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function buildFooterCard(t, fontCss) {
  const w = 1280;
  const h = 112;
  const totalSquares = 24;
  const startX = 290;
  const step = 26;
  let bar = '';
  for (let i = 0; i < totalSquares; i += 1) {
    const x = startX + i * step;
    const lvl = i < 6 ? 1 : i < 14 ? 2 : i < 20 ? 3 : 4;
    const delay = (i * 0.045).toFixed(2);
    bar += `<rect x="${x}" y="47" width="18" height="18" rx="4" fill="${t.squares[0]}"/>`;
    bar += `<rect class="sq" style="animation-delay:${delay}s" x="${x}" y="47" width="18" height="18" rx="4" fill="${t.squares[lvl]}"/>`;
  }

  const body = `
    <rect x="32" y="50" width="12" height="12" rx="3" fill="${t.accent}"/>
    <text x="54" y="61" font-size="15" font-weight="700" fill="${t.text}">$ git push origin main</text>
    ${bar}
    <text class="row" style="animation-delay:0.85s" x="${w - 34}" y="61" text-anchor="end" font-size="14" font-weight="700" fill="${t.muted}">Everything up-to-date</text>
  `;
  return cardFrame(w, h, t, fontCss, '', body);
}

function validateSvg(filename, svg) {
  if (!svg || svg.length < 100) {
    throw new Error(`${filename} is empty or too short.`);
  }
  if (/<script/i.test(svg)) {
    throw new Error(`${filename} contains forbidden <script> tag.`);
  }
  const openCount = (svg.match(/<svg\b/g) || []).length;
  const closeCount = (svg.match(/<\/svg>/g) || []).length;
  if (openCount !== 1 || closeCount !== 1) {
    throw new Error(`${filename} has unbalanced <svg> tags (${openCount}/${closeCount}).`);
  }
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">\n  <img alt="${esc(alt)}" src="profile/cards/${name}-light.svg" width="${widthAttr}">\n</picture>`;
}

function buildReadme(config) {
  const proj = config.projects.slice(0, 4);
  const links = config.links.slice(0, 4);

  const projectBlocks = [];
  for (let i = 0; i < proj.length; i += 2) {
    const left = `<a href="${esc(proj[i].url)}">${pictureTag(`project-${i}`, `${proj[i].name}: ${proj[i].description}`, '49%')}</a>`;
    const right = proj[i + 1]
      ? `\n<a href="${esc(proj[i + 1].url)}">${pictureTag(`project-${i + 1}`, `${proj[i + 1].name}: ${proj[i + 1].description}`, '49%')}</a>`
      : '';
    projectBlocks.push(`<p align="center">\n${left}${right}\n</p>`);
  }

  const linkItems = links
    .map((link, idx) => `<a href="${esc(link.url)}">${pictureTag(`link-${idx}`, link.label, '23%')}</a>`)
    .join('\n');

  return `<p align="center">
${pictureTag('header', `${config.shortName} - ${config.role}`, '100%')}
</p>

<p align="center">
${pictureTag('about', `About ${config.username}`, '100%')}
</p>

<p align="center">
${pictureTag('stack', `Tech stack used by ${config.username}`, '100%')}
</p>

<p align="center">
${pictureTag('stats', `GitHub stats for ${config.username}`, '49%')}
${pictureTag('languages', `Most used languages by ${config.username}`, '49%')}
</p>

<p align="center">
${pictureTag('streak', `Contribution streak for ${config.username}`, '100%')}
</p>

<p align="center">
${pictureTag('projects-heading', 'Featured projects', '100%')}
</p>

${projectBlocks.join('\n\n')}

<p align="center">
${linkItems}
</p>

<p align="center">
${pictureTag('footer', 'git push origin main - Everything up-to-date', '100%')}
</p>
`;
}

function buildPreviewHtml(config) {
  const projCount = config.projects.slice(0, 4).length;
  const linkCount = config.links.slice(0, 4).length;

  const renderColumn = (mode) => {
    const projectsHtml = [];
    for (let i = 0; i < projCount; i += 2) {
      const p1 = `<img src="cards/project-${i}-${mode}.svg" style="width:49%" alt="project-${i}"/>`;
      const p2 = i + 1 < projCount ? `<img src="cards/project-${i + 1}-${mode}.svg" style="width:49%" alt="project-${i + 1}"/>` : '';
      projectsHtml.push(`<div class="pair">${p1}${p2}</div>`);
    }
    const linksHtml = Array.from({ length: linkCount }, (_, i) => `<img src="cards/link-${i}-${mode}.svg" style="width:23.5%" alt="link-${i}"/>`).join('');

    return `
      <section class="gh-col ${mode}">
        <div class="gh-badge">${mode === 'dark' ? 'GitHub Dark Mode Preview (896px)' : 'GitHub Light Mode Preview (896px)'}</div>
        <div class="readme">
          <img src="cards/header-${mode}.svg" style="width:100%" alt="header"/>
          <img src="cards/about-${mode}.svg" style="width:100%" alt="about"/>
          <img src="cards/stack-${mode}.svg" style="width:100%" alt="stack"/>
          <div class="pair">
            <img src="cards/stats-${mode}.svg" style="width:49%" alt="stats"/>
            <img src="cards/languages-${mode}.svg" style="width:49%" alt="languages"/>
          </div>
          <img src="cards/streak-${mode}.svg" style="width:100%" alt="streak"/>
          <img src="cards/projects-heading-${mode}.svg" style="width:100%" alt="projects-heading"/>
          ${projectsHtml.join('')}
          <div class="pair">${linksHtml}</div>
          <img src="cards/footer-${mode}.svg" style="width:100%" alt="footer"/>
        </div>
      </section>
    `;
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(config.username)} — GitHub Profile README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0d1117; color: #e6edf3; }
    .toolbar { position: sticky; top: 0; z-index: 10; display: flex; gap: 12px; align-items: center; justify-content: center; padding: 12px 20px; background: #161b22; border-bottom: 1px solid #30363d; }
    button { border: 1px solid #30363d; background: #21262d; color: #f0f6fc; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
    button.active { background: #e1141a; border-color: #e1141a; }
    .stage { display: flex; flex-direction: column; align-items: center; gap: 36px; padding: 28px 16px 60px; }
    .gh-col { width: 100%; max-width: 896px; padding: 24px; border-radius: 16px; border: 1px solid #30363d; }
    .gh-col.dark { background: #0d1117; }
    .gh-col.light { background: #ffffff; color: #1f2328; border-color: #d0d7de; }
    .gh-badge { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.75; margin-bottom: 14px; }
    .readme { display: flex; flex-direction: column; gap: 12px; }
    .pair { display: flex; justify-content: space-between; align-items: flex-start; gap: 2%; }
    img { display: block; height: auto; }
    body[data-view="dark"] .gh-col.light { display: none; }
    body[data-view="light"] .gh-col.dark { display: none; }
  </style>
</head>
<body data-view="both">
  <div class="toolbar">
    <button class="active" onclick="setView('both', this)">Both Modes</button>
    <button onclick="setView('dark', this)">Dark Mode</button>
    <button onclick="setView('light', this)">Light Mode</button>
  </div>
  <main class="stage">
    ${renderColumn('dark')}
    ${renderColumn('light')}
  </main>
  <script>
    function setView(mode, btn) {
      document.body.setAttribute('data-view', mode);
      document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
  </script>
</body>
</html>
`;
}

async function main() {
  const [configRaw, fontRegBuf, fontBoldBuf] = await Promise.all([
    fs.readFile(CONFIG_PATH, 'utf8'),
    fs.readFile(FONT_REG_PATH),
    fs.readFile(FONT_BOLD_PATH)
  ]);
  const config = JSON.parse(configRaw);

  let ghData = null;
  let usingSampleData = false;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    ghData = JSON.parse(raw);
  } catch {
    usingSampleData = true;
    ghData = buildSampleData(config);
  }

  const avatarPath = path.resolve(ROOT_DIR, config.avatar || 'profile/avatar.jpg');
  const avatarGrid = await processAvatarGrid(avatarPath);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const specs = [
    {
      name: 'header',
      text: `${config.username}${config.shortName}${config.role}${config.location}README.md contribution-squares light dark`,
      render: (t, fontCss) => buildHeaderCard(config, avatarGrid, t, fontCss)
    },
    {
      name: 'about',
      text: `about git log --graph HEAD main ${config.about.map((a, i) => shortHash(`${a.message}:${a.date}:${i}`) + a.message + a.date).join('')}`,
      render: (t, fontCss) => buildAboutCard(config, t, fontCss)
    },
    {
      name: 'stack',
      text: `stack ls ~/stack | wc -l ${config.stack.slice(0, 16).join('')}`,
      render: (t, fontCss) => buildStackCard(config, t, fontCss)
    },
    {
      name: 'stats',
      text: `stats Commits PRs Issues Stars Repos followers Sample data ${formatNumber(ghData.stats.commits)}${formatNumber(ghData.stats.prs)}${formatNumber(ghData.stats.issues)}${formatNumber(ghData.stats.stars)}${formatNumber(ghData.stats.repos)}${formatNumber(ghData.stats.followers)}`,
      render: (t, fontCss) => buildStatsCard(ghData.stats, usingSampleData, t, fontCss)
    },
    {
      name: 'languages',
      text: `languages 100 squares = 100% Sample data ${ghData.languages.map((l) => `${l.name}${l.percent}%`).join('')}`,
      render: (t, fontCss) => buildLanguagesCard(ghData.languages, usingSampleData, t, fontCss)
    },
    {
      name: 'streak',
      text: `streak Total Contributions Current Streak Longest Streak days Past 365 Start pushing today No recorded Highlighted weeks Sample data ${ghData.streak.totalContributions}${ghData.streak.current}${ghData.streak.longest}${ghData.streak.currentStart}${ghData.streak.currentEnd}${ghData.streak.longestStart}${ghData.streak.longestEnd}`,
      render: (t, fontCss) => buildStreakCard(ghData.streak, usingSampleData, t, fontCss)
    },
    {
      name: 'projects-heading',
      text: `projects featured repositories ${config.projects.slice(0, 4).length}`,
      render: (t, fontCss) => buildProjectsHeadingCard(config.projects.slice(0, 4).length, t, fontCss)
    },
    ...config.projects.slice(0, 4).map((proj, idx) => ({
      name: `project-${idx}`,
      text: `${proj.name}${proj.description}${proj.language}${(proj.tags || []).join('')}`,
      render: (t, fontCss) => buildProjectCard(proj, idx, t, fontCss)
    })),
    ...config.links.slice(0, 4).map((link, idx) => ({
      name: `link-${idx}`,
      text: `${link.label}`,
      render: (t, fontCss) => buildLinkCard(link, idx, t, fontCss)
    })),
    {
      name: 'footer',
      text: `$ git push origin main Everything up-to-date`,
      render: (t, fontCss) => buildFooterCard(t, fontCss)
    }
  ];

  let writtenCount = 0;
  for (const spec of specs) {
    const fontCss = await createFontDefs(fontRegBuf, fontBoldBuf, spec.text);
    for (const mode of ['light', 'dark']) {
      const svg = spec.render(THEMES[mode], fontCss);
      const outName = `${spec.name}-${mode}.svg`;
      validateSvg(outName, svg);
      await fs.writeFile(path.join(CARDS_DIR, outName), svg, 'utf8');
      writtenCount += 1;
    }
  }

  await Promise.all([
    fs.writeFile(README_PATH, buildReadme(config), 'utf8'),
    fs.writeFile(path.join(__dirname, 'preview.html'), buildPreviewHtml(config), 'utf8')
  ]);

  console.log(
    `Rendered ${writtenCount} validated SVG cards (${usingSampleData ? 'Sample data' : 'Live GitHub data'}) -> profile/cards/, README.md, profile/preview.html`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
