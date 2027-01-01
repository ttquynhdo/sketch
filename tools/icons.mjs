// Draws the app's icons from the bird on the home page, with its own shapes and styles:
//
//   npm run icons
//
// Run it again after changing the bird in src/screens/home/Bird.tsx, then look at the pictures.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ICONS = { 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 }
const PAGE = 512

const browser = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((b) => b && existsSync(b))
if (!browser) throw new Error('No Edge or Chrome found. Set BROWSER_PATH.')

const [, guide] = /GUIDE = '(#\w+)'/.exec(readFileSync('src/drawing/render.ts', 'utf8'))
const [, shapes] = /<svg[^>]*>([\s\S]*?)<\/svg>/.exec(readFileSync('src/screens/home/Bird.tsx', 'utf8'))
const svg = shapes
  .replaceAll('{GUIDE}', `"${guide}"`)
  .replace(/ pathLength=\{1\}/g, '')
if (svg.includes('{')) throw new Error('Bird.tsx has something in its picture that this script cannot read.')

// Bolder than on the page, because an icon is small. The bird keeps inside the circle that some
// systems cut out of an icon.
const html = `<!doctype html><meta charset="utf-8">
<style>${readFileSync('src/styles.css', 'utf8')}</style>
<style>
  body { margin: 0; background: var(--paper); }
  .bird { inset: 0; width: ${PAGE}px; height: ${PAGE}px; max-height: none; stroke-width: 25; }
  .bird-eye { stroke-width: 14; }
  .bird-beak { stroke-width: 19; }
</style>
<svg class="bird" viewBox="-29 -7 580 580">${svg}</svg>`

const work = mkdtempSync(join(tmpdir(), 'icons-'))
try {
  const page = join(work, 'icon.html')
  writeFileSync(page, html)
  for (const [name, size] of Object.entries(ICONS)) {
    const png = resolve('public', name)
    rmSync(png, { force: true })
    spawnSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(work, 'profile')}`, `--window-size=${PAGE},${PAGE}`, `--force-device-scale-factor=${size / PAGE}`, `--screenshot=${png}`, pathToFileURL(page).href], { timeout: 30000 })
    if (!existsSync(png)) throw new Error(`The browser did not draw ${name}.`)
    const bytes = readFileSync(png)
    console.log(name, `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`)
  }
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
