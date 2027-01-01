// Draws lessons as pictures, straight from their files: no app, no server, no need to be listed in
// src/content/index.ts yet.
//
//   node .claude/skills/creating-lessons/sheet.mjs <out folder> <lesson file>...
//
// For an object: each step with the strokes before it, its hint dots (level 2), then the shapes of its
// sketch over the drawing (also on their own, in <id>-shapes.png), and the finished drawing. For a scene: the finished scene, then its slots. Objects given along with a scene are used
// in it. In an object, ends that stop close to another stroke without touching it are ringed, and listed.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const [out, ...files] = process.argv.slice(2)
if (files.length === 0) {
  console.error('Usage: node .claude/skills/creating-lessons/sheet.mjs <out folder> <lesson file>...')
  process.exit(1)
}

// Stage units. A line is 0.005 wide, so closer than TOUCHES looks joined; farther than NEAR looks free.
const TOUCHES = 0.006
const NEAR = 0.04

const BROWSERS = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const browser = BROWSERS.find((b) => b && existsSync(b))
if (!browser) throw new Error('No Edge or Chrome found. Set BROWSER_PATH.')

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' })
const load = (path) => vite.ssrLoadModule(path)
const { STAGE_ASPECT, hintDots, isClosed, samplePath } = await load('/src/geometry/path.ts')
const { objectGuide, sceneGuide } = await load('/src/scene/compose.ts')
const content = await load('/src/content/index.ts')
const { validateObject, validateScene } = await load('/src/content/validate.ts')
const { GRADING, VIETNAMESE } = await load('/tests/language.ts')
const lessons = []
for (const f of files) lessons.push(...Object.values(await load(pathToFileURL(resolve(f)).pathname.replace(/^\/(?=\w:)/, '/@fs/'))))
await vite.close()

const given = lessons.filter((l) => l.steps)
const getObject = (id) => given.find((o) => o.id === id) ?? content.getObject(id)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const points = (s) => samplePath(s, 500)
const path = (s, style) =>
  `<polyline fill="none" stroke-linecap="round" stroke-linejoin="round" ${style} points="${points(s).map((p) => `${p.x},${p.y}`).join(' ')}"/>`
const INK = 'stroke="#3b352c" stroke-width=".005"'
const BEFORE = 'stroke="#c9bfae" stroke-width=".005"'
const NOW = 'stroke="#2f6f95" stroke-width=".008"'
const HELPER = 'stroke-dasharray=".014 .014"'
const svg = (inner, width) =>
  `<svg width="${width}" height="${width / STAGE_ASPECT}" viewBox="0 0 ${STAGE_ASPECT} 1">${inner}</svg>`

function looseEnds(steps) {
  const all = steps.flatMap((step, i) => step.strokes.filter((s) => !s.construction).map((s) => ({ s, step: i + 1, pts: samplePath(s, 600) })))
  return all.flatMap(({ s, step, pts }, i) =>
    isClosed(s)
      ? []
      : [pts[0], pts.at(-1)].flatMap((end) => {
          const gap = Math.min(...all.flatMap((o, j) => (j === i ? [] : o.pts.map((p) => Math.hypot(p.x - end.x, p.y - end.y)))))
          return gap > TOUCHES && gap < NEAR ? [{ end, step, gap }] : []
        }),
  )
}

const finishedInk = (steps, style) =>
  steps.flatMap((step) => step.strokes.filter((s) => !s.construction).map((s) => path(s, style))).join('')

function finished(steps, width, extra = '', ends = []) {
  const rings = ends.map(({ end }) => `<circle cx="${end.x}" cy="${end.y}" r=".022" fill="none" stroke="#d2691e" stroke-width=".004"/>`)
  const ink = finishedInk(steps, INK)
  return { clean: svg(ink, width), ringed: svg(ink + rings.join('') + extra, width), ends }
}

function objectSheet(o) {
  const steps = objectGuide(o)
  const cells = steps.map((step, i) => {
    const before = steps.slice(0, i).flatMap((st) => st.strokes.map((s) => path(s, BEFORE + (s.construction ? HELPER : '')))).join('')
    const now = step.strokes.map((s) => path(s, `${NOW} ${s.construction ? HELPER : ''}`)).join('')
    const order = step.strokes.map((s, k) => `<text x="${s.pts[0].x}" y="${s.pts[0].y - 0.015}" font-size=".05" fill="#2f6f95">${k + 1}</text>`).join('')
    const dots = step.strokes.flatMap(hintDots).map((p) => `<circle cx="${p.x}" cy="${p.y}" r=".012" fill="#fff" stroke="#2f6f95" stroke-width=".005"/>`).join('')
    const part = step.part ? `${step.part.en} · ${step.part.vi}` : ''
    return `<figure>${svg(before + now + order, 300)}${svg(before + dots, 300)}<figcaption><b>${i + 1}. ${esc(step.hint)}</b><br>${esc(part)}<br><i>${esc(step.why ?? '')}</i></figcaption></figure>`
  })
  const f = finished(steps, 620, '', looseEnds(steps))
  const shapes = steps.filter((step) => step.sketch).flatMap((step) => step.strokes)
  const seen = svg(finishedInk(steps, BEFORE) + shapes.map((s) => path(s, NOW)).join(''), 620)
  return { html: `${cells.join('')}<figure>${seen}</figure><figure>${f.clean}</figure>${f.ends.length ? `<figure>${f.ringed}</figure>` : ''}`, picture: f.clean, seen, ends: f.ends, rows: Math.ceil(cells.length / 4), errors: validateObject(o) }
}

function sceneSheet(scene) {
  const steps = sceneGuide(scene, {}, getObject)
  const slots = scene.slots.map((s) => `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="none" stroke="#d2691e" stroke-width=".003" stroke-dasharray=".01"/><text x="${s.x}" y="${s.y - 0.01}" font-size=".035" fill="#d2691e">${s.id}</text>`).join('')
  const f = finished(steps, 620, slots)
  console.log(`${scene.id}: ${steps.length} steps`)
  return { html: `<figure>${f.clean}</figure><figure>${f.ringed}</figure>`, picture: f.clean, ends: f.ends, rows: 0, errors: validateScene(scene, (id) => !!getObject(id)) }
}

const STYLE = '<style>body{margin:12px;background:#f7f1e3;color:#3b352c;font:15px system-ui;width:1290px}figure{display:inline-block;vertical-align:top;margin:4px}svg{display:block;background:#fffaf0;border:1px solid #d9cdb4;margin-bottom:4px}figcaption{width:300px;height:110px;overflow:hidden}</style>'

mkdirSync(resolve(out), { recursive: true })
const work = mkdtempSync(join(tmpdir(), 'lesson-sheet-'))
function shoot(name, body, width, height) {
  const page = join(work, `${name}.html`)
  const png = resolve(out, `${name}.png`)
  writeFileSync(page, `<!doctype html><meta charset="utf-8">${STYLE}${body}`)
  rmSync(png, { force: true })
  spawnSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(work, 'profile')}`, `--window-size=${width},${height}`, `--screenshot=${png}`, pathToFileURL(page).href], { timeout: 30000 })
  if (!existsSync(png)) throw new Error(`The browser made no picture of ${name}`)
  console.log(png)
}

for (const l of lessons) {
  const { html, picture, seen, ends, rows, errors } = l.steps ? objectSheet(l) : sceneSheet(l)
  shoot(`${l.id}-sheet`, `<h2>${esc(l.name.en)} · ${esc(l.name.vi)}</h2>${html}`, 1320, 90 + rows * 590 + (ends.length ? 1000 : 500))
  shoot(l.id, picture, 660, 510)
  if (seen) shoot(`${l.id}-shapes`, seen, 660, 510)
  for (const e of errors) console.log(`  not valid: ${e}`)
  for (const [i, { hint, why = '' }] of (l.steps ?? l.background).entries()) {
    for (const rule of [GRADING, VIETNAMESE]) {
      const word = rule.exec(`${hint} ${why}`)?.[0]
      if (word) console.log(`  step ${i + 1}: "${word}" is not for hints (tests/language.ts)`)
    }
  }
  for (const { end, step, gap } of ends) console.log(`  step ${step}: an end at (${end.x.toFixed(2)}, ${end.y.toFixed(2)}) stops ${gap.toFixed(3)} from the nearest stroke`)
}
try {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
} catch {
  // The browser may still be closing; the folder is in the system's temporary files.
}
