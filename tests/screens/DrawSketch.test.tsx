import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import type { Pt, Stroke } from '../../src/content/types'
import { REST_MS } from '../../src/screens/draw/useDrawing'
import type { Level } from '../../src/guide/session'
import { Draw } from '../../src/screens/Draw'
import { db } from '../../src/storage/db'

/** What the latest frame put on the page. */
type Frame = { ink: { pts: Pt[]; alpha?: number }[]; dashed: Stroke[]; pale: Stroke[]; corners: number; dots: number }
const blank = (): Frame => ({ ink: [], dashed: [], pale: [], corners: 0, dots: 0 })
let frame = blank()
/** Whether the small picture was last drawn with the shapes on it. */
let sample: boolean | undefined

vi.mock('../../src/drawing/render', () => ({
  GUIDE: '#000',
  CONSTRUCTION_ALPHA: 0.35,
  createInk: () =>
    Object.assign((_c: unknown, _r: unknown, ink: Frame['ink']) => void (frame.ink = ink), { release() {} }),
  drawUserStroke: () => {},
  drawDashed: (_c: unknown, _r: unknown, s: Stroke) => void frame.dashed.push(s),
  drawPale: (_c: unknown, _r: unknown, s: Stroke) => void frame.pale.push(s),
  drawCorners: () => void frame.corners++,
  drawDots: () => void frame.dots++,
  drawGhost: () => {},
  drawThumbnail: (_c: unknown, _s: unknown, _b: unknown, o: { showConstruction?: boolean }) =>
    void (sample = o.showConstruction),
}))

// What is left unfinished is taken up again, so each test draws something else.
beforeEach(() => {
  frame = blank()
  sample = undefined
  vi.stubGlobal('speechSynthesis', { speak: vi.fn(), cancel: vi.fn() })
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0, top: 0, width: 800, height: 600,
  } as DOMRect)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
    clearRect: () => (frame = blank()),
    save() {},
    restore() {},
  })) as never)
})
afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const pause = (ms = 60) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
const open = async (level: Level, target: object = { kind: 'object', id: 'vase' }) => {
  render(<Draw {...({ level, ...target } as Parameters<typeof Draw>[0])} />)
  await pause()
}
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }))
  await pause()
}
const draw = async (from: Pt, to: Pt) => {
  const paper = document.querySelector('canvas.paper')!
  await act(async () => {
    for (const [type, p] of [['pointerdown', from], ['pointermove', to], ['pointerup', to]] as const) {
      paper.dispatchEvent(
        new PointerEvent(type, { pointerId: 1, pointerType: 'pen', bubbles: true, clientX: p.x * 600, clientY: p.y * 600 }),
      )
    }
  })
  await pause()
}
const a = { x: 0.4, y: 0.4 }
const b = { x: 0.8, y: 0.8 }

test('mức 1: đếm riêng phần phác và phần vẽ', async () => {
  await open(1)
  expect(screen.getByText('Sketch 1 of 3')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Show shapes' })).toBeNull()
  for (let i = 0; i < 3; i++) await press('Next')
  expect(screen.getByText('Draw 1 of 8')).toBeTruthy()
})

test('mức 2: phác trên hình mờ, xem hình khối khi muốn, rồi theo chấm', async () => {
  await open(2)
  expect(screen.getByText('Sketch')).toBeTruthy()
  expect([frame.pale.length > 0, frame.dashed.length, frame.dots]).toEqual([true, 0, 0])

  await draw(a, b)
  expect(frame.ink.map((s) => s.alpha)).toEqual([0.35])
  await press('Show shapes')
  expect(frame.dashed).toHaveLength(3)
  expect(screen.getByText(/one way to see it/)).toBeTruthy()
  await press('Hide shapes')
  expect(frame.dashed).toEqual([])

  await press('Start drawing')
  expect(screen.getByText('Draw 1 of 8')).toBeTruthy()
  expect(frame.pale).toEqual([])
  expect(frame.dots + frame.dashed.length).toBeGreaterThan(0)
  expect(frame.ink).toHaveLength(1)
})

test('mức 3: trang trống với bốn góc, hình nhỏ bên cạnh chỉ có lúc phác', async () => {
  await open(3, { kind: 'object', id: 'bus' })
  expect([frame.corners, frame.pale.length, sample]).toEqual([1, 0, false])
  await press('Show shapes')
  expect([frame.dashed.length, frame.corners, sample]).toEqual([4, 0, true])
  await press('Start drawing')
  expect(frame.corners).toBe(0)
  expect(document.querySelector('.sample')).toBeNull()
})

test('mức 4: hình khối chỉ hiện trên hình nhỏ; nét phác không vào tranh', async () => {
  const save = vi.spyOn(db, 'saveDrawing')
  await open(4, { kind: 'object', id: 'cat' })
  expect([frame.corners, frame.pale.length, sample]).toEqual([0, 0, false])
  expect(screen.queryByRole('button', { name: 'Done' })).toBeNull()
  await draw(a, b)
  await press('Show shapes')
  expect([frame.dashed.length, sample]).toEqual([0, true])

  await press('Start drawing')
  expect(screen.getByText('Draw')).toBeTruthy()
  expect(sample).toBe(false)
  await draw(b, a)
  await press('Done')
  await pause(REST_MS + 50)
  await waitFor(() => expect(save).toHaveBeenCalled())
  expect(save.mock.calls[0][0].strokes).toHaveLength(1)
})

test('mức 4: vẽ luôn cả bức trong phần phác thì bức đó vẫn là tranh', async () => {
  const save = vi.spyOn(db, 'saveDrawing')
  await open(4, { kind: 'object', id: 'bridge' })
  await draw(a, b)
  await press('Start drawing')
  await press('Done')
  await pause(REST_MS + 50)
  expect(screen.queryByText(/This page is empty/)).toBeNull()
  await waitFor(() => expect(save).toHaveBeenCalled())
  expect(save.mock.calls[0][0].strokes).toHaveLength(1)
  await screen.findByText('Saved in My drawings')
  await waitFor(() => expect(frame.ink[0].alpha).toBeUndefined())
})

test('cảnh: gọi tên món đang phác, và hình khối lại ẩn ở món sau', async () => {
  await open(2, { kind: 'scene', id: 'summer-sea' })
  while (!screen.queryByRole('button', { name: 'Show shapes' })) await press('Next')
  await press('Show shapes')
  await press('Start drawing')
  while (!screen.queryByRole('button', { name: 'Show shapes' })) await press('Next')
  expect(screen.queryByText(/one way to see it/)).toBeNull()
  expect(document.querySelector('.owner')).toBeTruthy()

  await press('Skip all sketching')
  while (!screen.queryByText('Saved in My drawings') && !screen.queryByText(/This page is empty/)) {
    expect(screen.queryByRole('button', { name: 'Show shapes' })).toBeNull()
    expect(screen.getByText('Draw')).toBeTruthy()
    await press('Next')
  }
})
