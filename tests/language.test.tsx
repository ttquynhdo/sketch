import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import { readFileSync } from 'node:fs'
import type { GuideStep } from '../src/scene/compose'
import { englishTexts, GRADING, VIETNAMESE } from './language'

let db: typeof import('../src/storage/db').db
let compose: typeof import('../src/scene/compose')
let content: typeof import('../src/content')
let guide: typeof import('../src/guide/session')
let App: typeof import('../src/app').App

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('speechSynthesis', { speaking: false, pending: false, cancel() {}, speak() {} })
  vi.stubGlobal('SpeechSynthesisUtterance', class {})
  vi.resetModules()
  ;({ db } = await import('../src/storage/db'))
  compose = await import('../src/scene/compose')
  content = await import('../src/content')
  guide = await import('../src/guide/session')
  ;({ App } = await import('../src/app'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.location.hash = ''
})

const pause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
async function open(hash: string) {
  window.location.hash = hash
  render(<App />)
  await pause()
}
async function press(name: string) {
  await act(async () => void fireEvent.click(screen.getAllByRole('button', { name })[0]))
  await pause()
}
const type = (value: string) =>
  act(async () => void fireEvent.input(screen.getByRole('searchbox'), { target: { value } }))

/** As the version before the English one stored them. */
const inVietnamese = (steps: readonly GuideStep[]): GuideStep[] =>
  steps.map((s) => ({ ...s, hint: 'Vẽ một nét', why: 'Vì thế đẹp', part: s.part && { ...s.part, en: 'nét cũ' } }))

/** Something finished and something unfinished of every kind. */
async function fill() {
  const pts = [{ x: 0.3, y: 0.3 }, { x: 0.6, y: 0.5 }]
  const strokes = [{ pts, width: 3 }]
  const name = { vi: 'lọ hoa', en: 'vase' }
  await db.saveDrawing({ id: 'v', kind: 'object', refId: 'vase', name, strokes, createdAt: 2 })
  await db.saveDrawing({ id: 'f', kind: 'free', strokes, createdAt: 1 })
  const sun = compose.objectGuide(content.getObject('sun')!)
  const scene = compose.sceneGuide(content.getScene('summer-sea')!, {}, content.getObject)
  for (const [id, route, steps] of [
    ['a', '/draw/object/sun', sun],
    ['b', '/draw/scene/summer-sea?l=1', scene],
    ['c', '/free?d=c', []],
    ['d', '/draw/object/gone', sun],
  ] as const) {
    const session = guide.submitStroke(guide.createSession(inVietnamese(steps), steps.length ? 1 : 4), pts, 3)
    await db.setInProgress({ id, route, session })
  }
}

/** Checks what is on screen now. */
function check(at: string) {
  const texts = englishTexts()
  expect(texts.length, at).toBeGreaterThan(0)
  for (const text of texts) {
    expect(text, at).not.toMatch(VIETNAMESE)
    expect(text, at).not.toMatch(GRADING)
  }
}

test.each([
  '#/', '#/idea', '#/scene', '#/scene/summer-sea', '#/scene/nope', '#/free', '#/gallery', '#/gallery/v',
  '#/gallery/f', '#/settings', '#/review', '#/nope', '#/draw/object/nope', '#/draw/object/sun', '#/draw/scene/summer-sea?l=1&d=b',
  '#/draw/scene/summer-sea?l=1',
  '#/draw/object/vase?l=1', '#/draw/object/bus?l=2', '#/draw/object/bridge?l=3', '#/draw/object/palm-tree?l=4',
])('%s: chữ tiếng Việt chỉ nằm trong phần nghĩa, cả khi kho trống lẫn khi có tranh', async (hash) => {
  await open(hash)
  check(`${hash}, empty`)
  cleanup()
  await fill()
  await open(hash)
  check(`${hash}, filled`)
})

test('khi tìm: thấy, không thấy, đã ghi lại', async () => {
  await open('#/idea')
  await type('bus')
  check('found')
  await type('dinosaur')
  check('not found')
  await press('Add to my wish list')
  check('noted')
  await act(async () => void (window.location.hash = '#/settings'))
  await pause()
  expect(await screen.findByText('dinosaur')).toBeTruthy()
  check('settings with a wish')
})

test('màn vẽ: bảng mức, câu vì sao, trang trống, vẽ xong, chưa cất được', async () => {
  await open('#/draw/object/vase?l=1')
  await press('Trace the lines')
  check('levels')
  await press('On your own')
  check('sketching on your own')
  await press('Show shapes')
  check('the shapes shown')
  await press('Start drawing')
  await press('Done')
  // The page rests a moment first.
  await screen.findByRole('button', { name: 'Start again' })
  check('empty page')
  await press('Start again')
  for (const level of ['Follow the dots', 'Watch, then draw']) {
    await press(level === 'Follow the dots' ? 'On your own' : 'Follow the dots')
    await press(level)
    check(`sketching: ${level}`)
  }
  await press('Watch, then draw')
  await press('Trace the lines')
  await press('Why?')
  check('why')
  cleanup()

  const strokes = [{ x: 0.3, y: 0.3 }, { x: 0.6, y: 0.5 }]
  const session = guide.submitStroke(guide.createSession([], 4), strokes, 3)
  await db.setInProgress({ id: 'z', route: '/draw/object/sun?l=4', session })
  await open('#/draw/object/sun?l=4&d=z')
  const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  await press('Done')
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeTruthy()
  check('not stored')
  save.mockRestore()
  await press('Try again')
  expect(await screen.findByText('Saved in My drawings')).toBeTruthy()
  check('stored')
})

test('cảnh đang đổi món; hai câu hỏi xóa; bộ sưu tập không đọc được', async () => {
  await open('#/scene/summer-sea')
  await press('bus · xe buýt')
  await press('vase · lọ hoa')
  expect(screen.getByRole('button', { name: 'Change it back' })).toBeTruthy()
  check('swapping')
  cleanup()

  await fill()
  await open('#/gallery')
  await press('Delete sun')
  check('delete an unfinished one')
  cleanup()
  await open('#/gallery/v')
  await press('Delete')
  check('delete a finished one')
  cleanup()
  vi.spyOn(db, 'listDrawings').mockResolvedValue(null)
  await open('#/gallery')
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  check('unread')
})

test('trang và bản cài đặt khai là tiếng Anh', () => {
  const page = readFileSync('index.html', 'utf8')
  const config = readFileSync('vite.config.ts', 'utf8')
  expect(page).toContain('<html lang="en">')
  expect(config).toContain("lang: 'en'")
  expect(page + config).not.toMatch(VIETNAMESE)
})
