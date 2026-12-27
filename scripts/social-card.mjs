// Draw public/brand/social.png from the Tuesday still of a running local site.
// Usage: node scripts/social-card.mjs <path to Chrome or headless shell> [site URL]
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [chrome, site = 'http://127.0.0.1:4391/'] = process.argv.slice(2);
if (!chrome) throw new Error('Give the path to a Chrome executable.');
const response = await fetch(site);
if (!response.ok) throw new Error(`The site answered with HTTP ${response.status}.`);
const html = (await response.text())
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace('<head>', `<head><base href="${site}">`)
  .replace('</head>', `<style>
    body { width: 1200px; height: 630px; overflow: hidden }
    header, footer, #main > :not(#week), .intro > div, .playing, .calendar, .stills > :not([data-day="tue"]), .stills .telling { display: none !important }
    #week { height: 630px; position: relative; background: linear-gradient(var(--wall), #eef0f1 480px, #cfd3d6 481px, #dde0e2) !important }
    .intro { position: absolute; left: 64px; top: 64px; width: 500px; display: block; padding: 0 }
    h1 { font-size: 72px }
    .intro::after { content: 'kahraman, for Storybook and Vitest'; display: block; margin-top: 28px; font-size: 26px }
    .stills { position: absolute; right: 60px; bottom: 20px; width: 590px; display: block; padding: 0 }
    .stills .scene, .picture { background: none; overflow: visible; padding: 0 }
  </style></head>`);
const page = join(await mkdtemp(join(tmpdir(), 'kahraman-social-')), 'card.html');
await writeFile(page, html);
execFileSync(chrome, ['--headless', '--hide-scrollbars', '--disable-web-security', '--window-size=1200,630',
  '--virtual-time-budget=4000', '--force-prefers-reduced-motion',
  `--screenshot=${new URL('../public/brand/social.png', import.meta.url).pathname}`, `file://${page}`], { stdio: 'inherit' });
