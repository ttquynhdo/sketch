import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import { options } from 'preact'
import type { Pt } from '../../src/content/types'
import { toCanvas, type StageRect } from '../../src/drawing/surface'
import type { Ink } from '../../src/drawing/render'

/** What the latest frame put on the page, and where on it the stage lay. */
let frame: { ink: Ink[]; live: Pt[][]; faded: Ink[]; eraser: Pt[]; at: StageRect[] }
/** How many kept pictures of the ink have been let go. */
let released = 0
const emptyFrame = () => ({ ink: [], live: [], faded: [], eraser: [], at: [] })

vi.mock('../../src/drawing/render', async (original) => ({
  ...(await original<object>()),
  createInk: () => {
    const ink = (_ctx: unknown, r: StageRect, ink: Ink[]) => {
      frame.ink = ink
      frame.at.push(r)
    }
    return Object.assign(ink, { release: () => void released++ })
  },
  drawUserStroke: (_ctx: unknown, r: StageRect, pts: Pt[]) => {
    frame.live.push(pts)
    frame.at.push(r)
  },
  fadeStrokes: (_ctx: unknown, _r: unknown, strokes: Ink[]) => void frame.faded.push(...strokes),
  drawEraser: (_ctx: unknown, r: StageRect, p: Pt) => {
    frame.eraser.push(p)
    frame.at.push(r)
  },
}))

let db: typeof import('../../src/storage/db').db
let unfinished: typeof import('../../src/storage/unfinished')
let Free: typeof import('../../src/screens/Free').Free
let Home: typeof import('../../src/screens/Home').Home
let Gallery: typeof import('../../src/screens/Gallery').Gallery

const SCALE = 600

/** As if the app had just been opened: what it knows is kept in modules. */
async function startApp() {
  cleanup()
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  unfinished = await import('../../src/storage/unfinished')
  ;({ Free } = await import('../../src/screens/Free'))
  ;({ Home } = await import('../../src/screens/Home'))
  ;({ Gallery } = await import('../../src/screens/Gallery'))
}

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  localStorage.clear()
  window.location.hash = '#/free'
  frame = emptyFrame()
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0, top: 0, width: 800, height: SCALE,
  } as DOMRect)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
    clearRect: () => (frame = emptyFrame()),
    save() {},
    restore() {},
  })) as never)
  await startApp()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
/** `act` renders only when it ends, so the frame that shows the outcome comes after it. */
async function pause() {
  await act(() => wait(60))
  await wait(30)
}
const idInAddress = () => /^#\/free\?d=(.+)$/.exec(window.location.hash)?.[1]
async function open(id?: string) {
  const view = render(<Free id={id} />)
  await pause()
  return view
}

const fire = (type: string, p: Pt) =>
  document.querySelector('canvas')!.dispatchEvent(
    new PointerEvent(type, {
      pointerId: 1, pointerType: 'mouse', bubbles: true, clientX: p.x * SCALE, clientY: p.y * SCALE,
    }),
  )
const line = (y: number): Pt[] => [{ x: 0.2, y }, { x: 0.8, y }]
async function draw(pts: Pt[]) {
  await act(async () => {
    fire('pointerdown', pts[0])
    for (const p of pts.slice(1)) fire('pointermove', p)
    fire('pointerup', pts.at(-1)!)
  })
  await pause()
}
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = async (name: string | RegExp) => {
  await act(async () => void fireEvent.click(button(name)))
  await pause()
}
const heights = (strokes: Ink[]) => strokes.map((s) => Number(s.pts[0].y.toFixed(3)))
const across = [{ x: 0.5, y: 0.25 }, { x: 0.5, y: 0.45 }]

test('mỗi nét được cất ngay; mở lại app giữa chừng thì Vẽ tiếp đưa về đúng bức đó', async () => {
  await open()
  await draw(line(0.3))
  const id = idInAddress()!
  await draw(line(0.6))
  expect((await db.listInProgress())!.map((p) => p.id)).toEqual([id])

  // Closed without the page being left: nothing of the old app may run any more.
  const saved = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  const kept = vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
  await startApp()
  saved.mockRestore()
  kept.mockRestore()

  render(<Home />)
  await pause()
  const card = screen.getByRole('link', { name: /Keep drawing/ })
  expect(card.textContent).toContain('free drawing')
  expect(card.getAttribute('href')).toBe(`#/free?d=${id}`)
  cleanup()

  await open(id)
  expect(heights(frame.ink)).toEqual([0.3, 0.6])
  await press('Undo')
  expect(heights(frame.ink)).toEqual([0.3])
  await draw(line(0.8))
  expect(await db.listInProgress()).toHaveLength(1)
})

test('rời trang thì trả lại bộ nhớ của trang và của lớp giữ nét; mở lại vẽ được', async () => {
  const view = await open()
  await draw(line(0.3))
  const canvas = document.querySelector('canvas')!
  expect(canvas.width).toBeGreaterThan(0)
  released = 0
  view.unmount()
  expect([canvas.width, canvas.height]).toEqual([0, 0])
  expect(released).toBe(1)
  await open()
  await draw(line(0.6))
  expect(heights(frame.ink)).toEqual([0.6])
})

test('mũi tên quay lại giữ trang ở chỗ vẽ dở, không tính là xong; Vẽ tự do vẫn mở trang mới', async () => {
  const view = await open()
  await draw(line(0.3))
  const id = idInAddress()!
  view.unmount()
  await pause()
  expect(await db.listDrawings()).toEqual([])
  expect(await db.listUnsaved()).toEqual([])
  expect((await db.listInProgress())!.map((p) => p.id)).toEqual([id])

  window.location.hash = '#/free'
  const fresh = await open()
  expect(frame.ink).toEqual([])
  expect(button('Undo').disabled).toBe(true)
  await draw(line(0.7))
  expect(idInAddress()).not.toBe(id)
  fresh.unmount()
  await open(id)
  expect(heights(frame.ink)).toEqual([0.3])
  expect(await db.listInProgress()).toHaveLength(2)
  expect(await db.listDrawings()).toEqual([])
})

test('rời trang trong lúc nét cuối còn đang ghi, rồi lần ghi đó hỏng: mở lại app vẫn đủ các nét', async () => {
  const view = await open()
  await draw(line(0.3))
  let answer: (stored: boolean) => void = () => {}
  vi.spyOn(db, 'setInProgress').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
  await draw(line(0.6))
  view.unmount()
  answer(false)
  await pause()
  expect((await db.listInProgress())!.map((p) => heights(p.session.drawn))).toEqual([[0.3]])
  // The app goes to the background before it is closed.
  const stop = unfinished.retryWhenShownOrHidden()
  document.dispatchEvent(new Event('visibilitychange'))
  await pause()
  stop()
  await startApp()
  expect((await db.listInProgress())!.map((p) => heights(p.session.drawn))).toEqual([[0.3, 0.6]])
})

test('Xong cất đúng một bức rồi sang bộ sưu tập', async () => {
  const view = await open()
  await draw(line(0.3))
  const save = vi.spyOn(db, 'saveDrawing')
  await press('Done')
  expect(window.location.hash).toBe('#/gallery')
  view.unmount()
  await pause()
  expect(save).toHaveBeenCalledTimes(1)
  expect(await db.listDrawings()).toHaveLength(1)
})

test('quay lại địa chỉ của bức đã xong thì là trang mới, không ghi đè bức cũ', async () => {
  const view = await open()
  await draw(line(0.3))
  const id = idInAddress()!
  await press('Done')
  view.unmount()
  window.location.hash = `#/free?d=${id}`
  const again = await open(id)
  expect(frame.ink).toEqual([])
  await draw(line(0.7))
  expect(idInAddress()).not.toBe(id)
  await press('Done')
  again.unmount()
  expect((await db.listDrawings())!.map((d) => heights(d.strokes))).toEqual([[0.7], [0.3]])
})

test('chưa cất được thì tranh ở lại trên trang, nói nhẹ, và thử lại được', async () => {
  await open()
  await draw(line(0.3))
  const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  await press('Done')
  expect(window.location.hash).not.toBe('#/gallery')
  expect(screen.getByRole('status').textContent).toContain("Your drawing isn't saved yet, but it's still here.")
  expect(heights(frame.ink)).toEqual([0.3])
  expect(await db.listUnsaved()).toHaveLength(1)

  save.mockRestore()
  await press('Try saving again')
  expect(window.location.hash).toBe('#/gallery')
  expect(await db.listDrawings()).toHaveLength(1)
})

test('chưa cất được mà vẫn rời trang thì tranh được giữ để cất sau', async () => {
  const view = await open()
  await draw(line(0.3))
  const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  await press('Done')
  view.unmount()
  await pause()
  expect(await unfinished.listPictures()).toHaveLength(1)
  save.mockRestore()
  await unfinished.retryUnsaved()
  expect(await db.listDrawings()).toHaveLength(1)
  expect(await db.listUnsaved()).toEqual([])
})

test('chưa cất được, rồi rời trang khi kho đã dùng lại được, thì tranh được cất', async () => {
  const view = await open()
  await draw(line(0.3))
  const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  await press('Done')
  save.mockRestore()
  view.unmount()
  await pause()
  expect(await db.listDrawings()).toHaveLength(1)
})

test('chưa cất được rồi vẽ thêm thì bức cất lại có cả nét mới', async () => {
  await open()
  await draw(line(0.3))
  const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  await press('Done')
  await draw(line(0.6))
  save.mockRestore()
  await press('Done')
  expect((await db.listDrawings())!.map((d) => heights(d.strokes))).toEqual([[0.3, 0.6]])
})

test('tẩy bỏ nguyên nét bị chạm, không để lại mực; hoàn tác trả nét về chỗ cũ', async () => {
  await open()
  for (const y of [0.3, 0.6, 0.4]) await draw(line(y))
  await press('Eraser')
  await act(async () => {
    fire('pointerdown', across[0])
    fire('pointermove', across[1])
  })
  await pause()
  // Shown while the eraser is still down, though nothing has gone yet.
  expect(heights(frame.faded)).toEqual([0.3, 0.4])
  expect(frame.eraser).toHaveLength(1)
  expect(frame.live).toEqual([])
  await act(async () => void fire('pointerup', across[1]))
  await pause()
  expect(heights(frame.ink)).toEqual([0.6])
  await press('Undo')
  expect(heights(frame.ink)).toEqual([0.3, 0.6, 0.4])
})

test('tẩy vào chỗ trống không tính là một bước để hoàn tác', async () => {
  await open()
  await draw(line(0.3))
  await press('Eraser')
  await draw(line(0.8))
  await press('Undo')
  expect(frame.ink).toEqual([])
})

test('tẩy hay hoàn tác hết thì không giữ lại bức trống nào', async () => {
  const view = await open()
  await draw(line(0.3))
  await press('Undo')
  expect(button('Done').disabled).toBe(true)
  view.unmount()
  await pause()
  expect(await db.listDrawings()).toEqual([])
  expect(await db.listInProgress()).toEqual([])
})

test('ba cỡ nét, và chọn một cỡ thì thôi tẩy', async () => {
  await open()
  await press('Eraser')
  const widths: number[] = []
  for (const size of ['Thin line', 'Medium line', 'Thick line']) {
    await press(size)
    expect(button(size).getAttribute('aria-pressed')).toBe('true')
    await draw(line(0.3))
    widths.push(frame.ink.at(-1)!.width)
  }
  expect(frame.ink).toHaveLength(3)
  expect(widths).toEqual([...widths].sort((a, b) => a - b))
  expect(new Set(widths).size).toBe(3)
})

test('vẽ trước khi bức dở kịp mở ra thì nét mới nằm trên bức đó, không mất gì', async () => {
  await open()
  await draw(line(0.3))
  const id = idInAddress()!
  const [stored] = (await db.listInProgress())!
  vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  cleanup()
  await pause()
  vi.restoreAllMocks()
  await startAppWithCanvas()
  await db.setInProgress(stored)

  // Storage takes its time.
  let answer: (p: [typeof stored]) => void = () => {}
  vi.spyOn(db, 'listInProgress').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
  await open(id)
  await draw(line(0.7))
  expect(await db.listInProgress()).toHaveLength(2)
  answer([stored])
  await pause()
  expect(heights(frame.ink)).toEqual([0.3, 0.7])
  const left = (await db.listInProgress())!
  expect(left.map((p) => p.id)).toEqual([id])
  expect(heights(left[0].session.drawn)).toEqual([0.3, 0.7])
  // Nor do the early strokes turn up as a picture of their own.
  expect(await db.listDrawings()).toEqual([])
  await press('Undo')
  expect(heights(frame.ink)).toEqual([0.3])
})

test('chưa lưu được bức gộp thì nét sớm vẫn còn bản riêng, cho đến khi bức gộp được lưu', async () => {
  const { unfinishedFree } = await import('../../src/screens/free/entry')
  const old = unfinishedFree('old', [{ pts: line(0.3), width: 3 }])
  await db.setInProgress(old)
  let answer: (p: [typeof old]) => void = () => {}
  vi.spyOn(db, 'listInProgress').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
  await open('old')
  await draw(line(0.7))
  const keep = vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
  answer([old])
  await pause()
  expect(await db.listInProgress()).toHaveLength(2)
  keep.mockRestore()
  await draw(line(0.8))
  const left = (await db.listInProgress())!
  expect(left.map((p) => p.id)).toEqual(['old'])
  expect(heights(left[0].session.drawn)).toEqual([0.3, 0.7, 0.8])
})

test('nét sớm chưa ghi được, rời trang ngay lúc bức dở vừa tới: bức dở không bị nét sớm thay mất', async () => {
  const { unfinishedFree } = await import('../../src/screens/free/entry')
  const old = unfinishedFree('old', [{ pts: line(0.3), width: 3 }])
  await db.setInProgress(old)
  let answer: (p: [typeof old]) => void = () => {}
  vi.spyOn(db, 'listInProgress').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
  const view = await open('old')
  const keep = vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
  await draw(line(0.7))
  keep.mockRestore()
  // Nothing is rendered between the arrival and the leaving.
  const render = options.debounceRendering
  options.debounceRendering = () => {}
  answer([old])
  await wait(30)
  options.debounceRendering = render
  view.unmount()
  await pause()
  const left = (await db.listInProgress())!
  expect(left.find((p) => p.id === 'old')!.session.drawn.map((d) => d.pts[0].y)).toEqual([0.3])
})

async function startAppWithCanvas() {
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0, top: 0, width: 800, height: SCALE,
  } as DOMRect)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
    clearRect: () => (frame = emptyFrame()),
    save() {},
    restore() {},
  })) as never)
  await startApp()
}

describe('kho các bức dở không ghi được nữa, kể cả lúc bỏ bản cũ, còn bộ sưu tập thì vẫn ghi được', () => {
  let id: string
  beforeEach(async () => {
    const view = await open()
    await draw(line(0.3))
    id = idInAddress()!
    vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
    vi.spyOn(db, 'dropInProgress').mockResolvedValue(false)
    await draw(line(0.6))
    await press('Done')
    view.unmount()
    window.location.hash = '#/free'
    expect((await db.listInProgress())!.map((p) => heights(p.session.drawn))).toEqual([[0.3]])
  })
  const saved = async () => (await db.listDrawings())!.map((d) => heights(d.strokes))

  test('trong cùng lần mở: trang đầu không mời vẽ tiếp, mở địa chỉ cũ cũng không thay bức đã xong', async () => {
    render(<Home />)
    await pause()
    expect(screen.queryByRole('link', { name: /Keep drawing/ })).toBeNull()
    cleanup()
    const view = await open(id)
    expect(frame.ink).toEqual([])
    view.unmount()
    await pause()
    expect(await saved()).toEqual([[0.3, 0.6]])
  })

  test.each(['bộ sưu tập', 'trang mới', 'địa chỉ cũ'])('sau khi mở lại app, vào %s: bức đã xong còn nguyên', async (where) => {
    await startApp()
    const view = render(
      where === 'bộ sưu tập' ? <Gallery /> : <Free id={where === 'địa chỉ cũ' ? id : undefined} />,
    )
    await pause()
    view.unmount()
    await pause()
    expect(await saved()).toEqual([[0.3, 0.6]])
  })

  test.each(['bộ sưu tập', 'trang mới', 'địa chỉ cũ'])('chưa đọc được bộ sưu tập, vào %s: không ghi, không bỏ gì', async (where) => {
    await startApp()
    const version = vi.spyOn(db, 'drawingVersion').mockResolvedValue(null)
    const save = vi.spyOn(db, 'saveDrawing')
    const drop = vi.spyOn(db, 'dropInProgress')
    const view = render(
      where === 'bộ sưu tập' ? <Gallery /> : <Free id={where === 'địa chỉ cũ' ? id : undefined} />,
    )
    await pause()
    view.unmount()
    await pause()
    expect(save).not.toHaveBeenCalled()
    expect(drop).not.toHaveBeenCalled()
    version.mockRestore()
    expect(await saved()).toEqual([[0.3, 0.6]])
    expect((await db.listInProgress())!.map((p) => p.id)).toEqual([id])
  })
})

test('cất xong khi người vẽ đã rời trang thì không kéo họ sang bộ sưu tập', async () => {
  const view = await open()
  await draw(line(0.3))
  let answer: (stored: boolean) => void = () => {}
  vi.spyOn(db, 'saveDrawing').mockReturnValue(new Promise((resolve) => (answer = resolve)))
  await press('Done')
  window.location.hash = '#/'
  view.unmount()
  answer(true)
  await pause()
  expect(window.location.hash).toBe('#/')
})

describe('xoay iPad', () => {
  const PORTRAIT = [768, 1024]
  const LANDSCAPE = [1024, 768]
  let size: number[]
  let resized: Set<() => void>
  beforeEach(async () => {
    size = PORTRAIT
    resized = new Set()
    vi.stubGlobal('devicePixelRatio', 1)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private callback: () => void) {}
        observe = () => void resized.add(this.callback)
        disconnect = () => void resized.delete(this.callback)
      },
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ left: 0, top: 0, width: size[0], height: size[1] }) as DOMRect,
    )
  })
  async function turn(to: number[]) {
    size = to
    await act(async () => resized.forEach((callback) => callback()))
    await pause()
  }
  /** In pixels of the sheet, which here are also those of the window. */
  const at = (x: number, y: number) => ({ x: x / SCALE, y: y / SCALE })
  const view = () => frame.at.at(-1)!
  const onSheet = () => frame.ink.flatMap((s) => s.pts.map((p) => toCanvas(p, view())))
  function expectWhole() {
    for (const { x, y } of onSheet()) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(size[0])
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(size[1])
    }
  }
  const expectAt = (p: { x: number; y: number }, x: number, y: number) => {
    expect(p.x).toBeCloseTo(x)
    expect(p.y).toBeCloseTo(y)
  }
  // The stage is 576 tall on the upright sheet and begins at 224: this is 0.3 above it.
  const HIGH = 224 - 0.3 * 576
  const high = [at(300, HIGH), at(500, HIGH)]

  test('nét ở trên khung vẽ vẫn hiện khi xoay ngang, nét mới nằm đúng dưới bút, xoay lại thì như cũ', async () => {
    await open()
    await draw(high)
    expect(heights(frame.ink)).toEqual([-0.3])
    const upright = view()
    await turn(LANDSCAPE)
    expectWhole()
    expect(view().scale).toBeLessThan(768)

    await draw([at(400, 300), at(600, 500)])
    const [, , a, b] = onSheet()
    expectAt(a, 400, 300)
    expectAt(b, 600, 500)

    await turn(PORTRAIT)
    expect(view()).toEqual(upright)
    expectAt(onSheet()[0], 300, HIGH)
    expectWhole()
  })

  test('nét đang vẽ và tẩy cũng theo khung đã thu', async () => {
    await open()
    await draw(high)
    await turn(LANDSCAPE)
    expectWhole()
    const [start, end] = onSheet()
    await act(async () => {
      fire('pointerdown', at(400, 300))
      fire('pointermove', at(450, 300))
    })
    await pause()
    expect(frame.at).toHaveLength(2)
    expect(frame.at[0]).toEqual(frame.at[1])
    expectAt(toCanvas(frame.live[0][0], view()), 400, 300)
    await act(async () => void fire('pointerup', at(450, 300)))
    await press('Eraser')
    const middle = (start.x + end.x) / 2
    await draw([at(middle, start.y - 10), at(middle, start.y + 10)])
    expect(frame.ink).toHaveLength(1)
    expectAt(onSheet()[0], 400, 300)
  })

  test('vẽ lố ra ngoài mép không làm trang đổi cỡ', async () => {
    await open()
    await draw(high)
    await turn(LANDSCAPE)
    expectWhole()
    const before = view()
    await draw([at(300, 300), at(300, -80)])
    await draw([at(300, 300), at(500, 300)])
    expect(view()).toEqual(before)
  })

  test('xoay giữa nét: phần đã vẽ vẫn nằm trên trang', async () => {
    await open()
    await act(async () => void fire('pointerdown', high[0]))
    await turn(LANDSCAPE)
    await act(async () => void fire('pointerup', at(500, 400)))
    await pause()
    expect(frame.ink).toHaveLength(1)
    expectWhole()
  })

  test('Vẽ tiếp khi iPad nằm ngang một bức vẽ lúc dựng đứng: thấy đủ các nét', async () => {
    const { unfinishedFree } = await import('../../src/screens/free/entry')
    await db.setInProgress(unfinishedFree('old', [{ pts: [{ x: 0.5, y: -0.3 }, { x: 0.6, y: 1.3 }], width: 3 }]))
    size = LANDSCAPE
    await open('old')
    expect(frame.ink).toHaveLength(1)
    expectWhole()
    await draw([at(400, 300), at(600, 500)])
    expectAt(onSheet()[2], 400, 300)
  })
})
