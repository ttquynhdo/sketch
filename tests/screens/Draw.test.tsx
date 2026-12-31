import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import type { Pt, Stroke } from '../../src/content/types'
import type { Session } from '../../src/guide/session'
import type { DrawTarget } from '../../src/screens/draw/route'

/** What the latest frame put on the page. */
type Frame = { ink: { pts: Pt[]; alpha?: number }[]; dashed: Stroke[]; dots: Pt[][]; ghosts: Stroke[] }
let frame: Frame

vi.mock('../../src/drawing/render', () => ({
  createInk: () => (_ctx: unknown, _r: unknown, ink: Frame['ink']) => void (frame.ink = ink),
  drawUserStroke: () => {},
  drawDashed: (_ctx: unknown, _r: unknown, s: Stroke) => void frame.dashed.push(s),
  drawDots: (_ctx: unknown, _r: unknown, dots: Pt[]) => void frame.dots.push(dots),
  drawGhost: (_ctx: unknown, _r: unknown, s: Stroke) => void frame.ghosts.push(s),
  drawThumbnail: () => {},
}))

type Db = typeof import('../../src/storage/db')
type Content = typeof import('../../src/content')
type SessionModule = typeof import('../../src/guide/session')
let db: Db['db']
let content: Content
let guide: SessionModule
let compose: typeof import('../../src/scene/compose')
let Draw: typeof import('../../src/screens/Draw').Draw

const SCALE = 600

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  localStorage.clear()
  window.location.hash = ''
  frame = { ink: [], dashed: [], dots: [], ghosts: [] }
  vi.stubGlobal('speechSynthesis', { speak: vi.fn(), cancel: vi.fn() })
  vi.stubGlobal('SpeechSynthesisUtterance', class {})
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0, top: 0, width: 800, height: SCALE,
  } as DOMRect)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
    clearRect: () => (frame = { ink: [], dashed: [], dots: [], ghosts: [] }),
    save() {},
    restore() {},
  })) as never)
  // As if the app had just been opened: settings and the storage connection are kept in modules.
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  content = await import('../../src/content')
  guide = await import('../../src/guide/session')
  compose = await import('../../src/scene/compose')
  ;({ Draw } = await import('../../src/screens/Draw'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** `act` renders only when it ends, so the frame that shows the outcome comes after it. */
async function pause(ms: number) {
  await act(() => wait(ms))
  await wait(20)
}

/** Opens the screen and waits for what is stored to have been applied. */
async function open(target: Partial<DrawTarget> = {}) {
  const view = render(<Draw kind="object" id="vase" {...target} />)
  await pause(60)
  return view
}

const paper = () => document.querySelector<HTMLCanvasElement>('canvas.paper')!

/** Draws a stroke through these stage points, then lets a frame pass. */
async function draw(pts: Pt[]) {
  await act(async () => {
    const fire = (type: string, p: Pt) =>
      paper().dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1, pointerType: 'pen', bubbles: true, clientX: p.x * SCALE, clientY: p.y * SCALE,
        }),
      )
    fire('pointerdown', pts[0])
    for (const p of pts.slice(1)) fire('pointermove', p)
    fire('pointerup', pts.at(-1)!)
  })
  await pause(40)
}

const steps = (id = 'vase') => compose.objectGuide(content.getObject(id)!)
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = async (name: string | RegExp) => {
  await act(async () => void fireEvent.click(button(name)))
  await pause(30)
}
const line: Pt[] = [{ x: 0.3, y: 0.3 }, { x: 0.6, y: 0.5 }]

/** Traces everything from the given step on, waiting for each step's guide. */
async function traceAll(id = 'sun') {
  for (const step of steps(id)) for (const s of step.strokes) await draw(s.pts)
  await pause(450)
}

test('hiện tên hai tiếng, bước, và gợi ý của bước đầu', async () => {
  const { container } = await open()
  expect(container.textContent).toContain('lọ hoa · vase')
  expect(screen.getByText('Bước 1/9')).toBeTruthy()
  expect(screen.getByText('Vẽ thật nhẹ một hình trứng')).toBeTruthy()
  expect(button('Tô theo')).toBeTruthy()
})

test('dùng được ngay, không chờ kho lưu trữ', () => {
  render(<Draw kind="object" id="vase" />)
  expect(screen.getByText('Bước 1/9')).toBeTruthy()
})

test('câu "vì sao" ẩn cho đến khi bấm', async () => {
  await open()
  const why = /để biết lọ to chừng nào/
  expect(screen.queryByText(why)).toBeNull()
  await press('Vì sao?')
  expect(screen.getByText(why)).toBeTruthy()
  await press('Vì sao?')
  expect(screen.queryByText(why)).toBeNull()
})

test('bước không có câu "vì sao" thì không có nút', async () => {
  await open()
  await press('Tiếp')
  expect(button('Vì sao?')).toBeTruthy()
  await press('Tiếp')
  expect(screen.queryByRole('button', { name: 'Vì sao?' })).toBeNull()
})

test('tắt tiếng Anh thì không còn chữ tiếng Anh và nút loa', async () => {
  await db.setSettings({ english: false })
  const { container } = await open()
  await press('Tiếp')
  expect(container.textContent).toContain('thân lọ')
  expect(container.textContent).not.toMatch(/vase|body|·/)
  expect(screen.queryByLabelText('Nghe đọc tiếng Anh')).toBeNull()
})

test('máy không đọc được thì vẫn có chữ tiếng Anh, không có nút loa', async () => {
  vi.stubGlobal('speechSynthesis', undefined)
  const { container } = await open()
  expect(container.textContent).toContain('vase')
  expect(screen.queryByLabelText('Nghe đọc tiếng Anh')).toBeNull()
})

test('không hiện bậc hay điểm ở bất cứ đâu', async () => {
  const { container } = await open({ id: 'sun' })
  const quiet = () => expect(container.textContent).not.toMatch(/%|match|near|off|điểm/i)
  quiet()
  await draw(line)
  quiet()
  await traceAll()
  quiet()
})

test('id không có thì hiện một câu nhẹ và đường về', async () => {
  await open({ id: 'nope' })
  expect(screen.getByText('Về trang đầu').getAttribute('href')).toBe('#/')
  expect(document.querySelector('canvas')).toBeNull()
})

describe('buổi vẽ dở', () => {
  /** A session on the vase with its first step drawn. */
  const begun = (): Session => {
    const [first] = steps()
    return guide.submitStroke(guide.createSession(steps(), 2), first.strokes[0].pts)
  }

  test('mở lại giữa chừng thì tiếp tục đúng bước', async () => {
    await db.setInProgress({ route: '/draw/object/vase', session: begun() })
    await open()
    expect(screen.getByText('Bước 2/9')).toBeTruthy()
    expect(button('Chấm gợi ý')).toBeTruthy()
    expect(frame.ink).toHaveLength(1)
  })

  test('của đường dẫn khác thì để yên cho đến nét đầu tiên', async () => {
    await db.setInProgress({ route: '/draw/object/vase?l=2', session: begun() })
    await open()
    expect(screen.getByText('Bước 1/9')).toBeTruthy()
    await press('Tiếp')
    expect((await db.getInProgress())?.route).toBe('/draw/object/vase?l=2')
    await draw(line)
    expect((await db.getInProgress())?.route).toBe('/draw/object/vase')
  })

  test('hoàn tác hết thì không còn buổi vẽ dở', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    expect(await db.getInProgress()).not.toBeNull()
    await press('Hoàn tác')
    expect(await db.getInProgress()).toBeNull()
  })
})

describe('đi từng bước', () => {
  test('hết nét thì sang bước mới, hướng dẫn hiện ra sau một nhịp', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    expect(frame.ink).toHaveLength(1)
    expect(screen.getByText('Bước 1/9')).toBeTruthy()
    expect(frame.dashed).toHaveLength(0)
    await pause(420)
    expect(screen.getByText('Bước 2/9')).toBeTruthy()
    expect(frame.dashed).toHaveLength(3)
  })

  test('nét vẽ trong lúc chờ được tính cho bước mới', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    await draw(steps()[1].strokes[0].pts)
    const saved = (await db.getInProgress())!.session
    expect(saved.drawn.map((d) => [d.stepIndex, d.strokeIndex])).toEqual([[0, 0], [1, 0]])
  })

  test('Tiếp trong lúc chờ chỉ làm hướng dẫn hiện ngay', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    await press('Tiếp')
    expect(screen.getByText('Bước 2/9')).toBeTruthy()
  })

  test('Hoàn tác đưa lại cả Tiếp và Vẽ lại', async () => {
    await open()
    expect(button('Hoàn tác').disabled).toBe(true)
    await press('Tiếp')
    await press('Hoàn tác')
    expect(screen.getByText('Bước 1/9')).toBeTruthy()

    await press('Tiếp')
    await draw(line)
    await press('Vẽ lại')
    expect(frame.ink).toHaveLength(0)
    await press('Hoàn tác')
    expect(frame.ink).toHaveLength(1)
  })

  test('nét dựng của người vẽ nhạt hơn nét chính', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    await draw(steps()[1].strokes[0].pts)
    const [construction, main] = frame.ink
    expect(construction.alpha ?? 1).toBeLessThan(main.alpha ?? 1)
  })

  test('cảnh: hiện tên món đang vẽ', async () => {
    const { container } = await open({ kind: 'scene', id: 'summer-sea', overrides: { sun: 'vase' } })
    for (let i = 0; i < 3; i++) await press('Tiếp')
    expect(container.querySelector('.guidance')!.textContent).toContain('lọ hoa · vase')
  })
})

test('nhấc bàn tay đang tì lên nút trong lúc vẽ không tính là bấm', async () => {
  await open()
  const lift = () =>
    act(async () => void button('Tiếp').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
    ))
  const touch = () =>
    button('Tiếp').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 }))

  touch()
  await wait(5)
  await draw([{ x: 0.5, y: 0.5 }])
  await lift()
  expect(screen.getByText('Bước 1/9')).toBeTruthy()
  touch()
  await lift()
  expect(screen.getByText('Bước 2/9')).toBeTruthy()
})

describe('bốn mức', () => {
  test('mức 2 hiện chấm của nét đang vẽ', async () => {
    await open({ level: 2 })
    expect(frame.dashed).toHaveLength(0)
    expect(frame.dots).toHaveLength(1)
  })

  test('mức 2: các chấm quá sát nhau thì thay bằng nét đứt', async () => {
    await open({ kind: 'scene', id: 'summer-sea', level: 2 })
    const scene = compose.sceneGuide(content.getScene('summer-sea')!, {}, content.getObject)
    // The sun's eyes, in the seventh step, are tiny in the scene.
    for (let i = 0; i < 6; i++) await press('Tiếp')
    expect(frame.dots).toHaveLength(0)
    expect(frame.dashed).toEqual([scene[6].strokes[0]])
  })

  test('mức 3 chạy nét mẫu một lần rồi ẩn; Xem lại chạy lần nữa', async () => {
    await open({ level: 3 })
    expect(frame.ghosts).toHaveLength(1)
    await pause(1500)
    expect(frame.ghosts).toHaveLength(0)
    await press('Xem lại')
    expect(frame.ghosts).toHaveLength(1)
  })

  test('mức 4 chỉ có hình nhỏ và Xong; không chia bước, không Vẽ lại', async () => {
    const { container } = await open({ level: 4 })
    expect(container.querySelector('canvas.sample')).toBeTruthy()
    expect(button('Xong')).toBeTruthy()
    expect(container.textContent).not.toMatch(/Bước|Tiếp|Vẽ lại/)
    expect([...frame.dashed, ...frame.dots, ...frame.ghosts]).toHaveLength(0)
  })

  test('đổi mức giữ nét đã vẽ và được nhớ; ?l= thì không đổi cài đặt', async () => {
    await open({ level: 3 })
    expect((await db.getSettings()).level).toBe(1)
    await draw(line)
    await press('Xem rồi vẽ')
    await press('Chấm gợi ý')
    expect(frame.ink).toHaveLength(1)
    expect((await db.getSettings()).level).toBe(2)
  })

  test('mức chọn trong lúc cài đặt chưa đọc xong được giữ, kể cả khi không lưu được', async () => {
    let answer!: (s: Awaited<ReturnType<typeof db.getSettings>>) => void
    vi.spyOn(db, 'getSettings').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    vi.spyOn(db, 'setSettings').mockResolvedValue()
    await open()
    await press('Tô theo')
    await press('Chấm gợi ý')
    await act(async () =>
      answer({ level: 3, english: true, compareOverlay: false, attemptsSinceDismiss: 3 }),
    )
    expect(button('Chấm gợi ý')).toBeTruthy()

    cleanup()
    await open({ id: 'sun' })
    expect(button('Chấm gợi ý')).toBeTruthy()
  })

  test('chỉ khi bật so nét mới vẽ mờ nét mẫu của nét vừa xong', async () => {
    const [first, second] = steps()[1].strokes
    await open()
    await press('Tiếp')
    await draw(first.pts)
    expect(frame.dashed).not.toContainEqual(first)
    cleanup()

    await db.setSettings({ compareOverlay: true })
    await db.setInProgress(null)
    await open()
    await press('Tiếp')
    await draw(first.pts)
    expect(frame.dashed).toContainEqual(first)
    expect(frame.dashed).toContainEqual(second)
  })
})

describe('vẽ xong', () => {
  test('chỉ còn tranh; lưu tranh không có nét dựng, ghi lượt vẽ, xóa buổi dở', async () => {
    const { container } = await open()
    await traceAll('vase')
    expect(frame.dashed).toHaveLength(0)
    expect(frame.ink.every((i) => (i.alpha ?? 1) === 1)).toBe(true)
    expect(container.textContent).toContain('lọ hoa · vase')
    expect(button('Vẽ lại món này')).toBeTruthy()
    expect(screen.getByText('Về trang đầu').getAttribute('href')).toBe('#/')

    const main = steps().flatMap((s) => s.strokes).filter((s) => !s.construction).length
    const [saved] = await db.listDrawings()
    expect(saved).toMatchObject({ kind: 'object', refId: 'vase', name: { vi: 'lọ hoa', en: 'vase' }, level: 1 })
    expect(saved.strokes).toHaveLength(main)
    expect(await db.listAttempts()).toMatchObject([{ level: 1, total: main + 1 }])
    expect((await db.getSettings()).attemptsSinceDismiss).toBe(4)
    expect(await db.getInProgress()).toBeNull()
  })

  test('hoàn tác rồi vẽ xong lần nữa, kể cả sau khi tải lại, vẫn chỉ là một bức', async () => {
    await open({ level: 4 })
    await draw(line)
    await press('Xong')
    await pause(450)
    await press('Hoàn tác')
    expect(button('Xong')).toBeTruthy()
    await draw(line)
    cleanup()

    await open({ level: 4 })
    await press('Xong')
    await pause(450)
    const saved = await db.listDrawings()
    expect(saved).toHaveLength(1)
    expect(saved[0].strokes).toHaveLength(2)
  })

  test('không vẽ nét nào thì không lưu gì, và có đường quay lại', async () => {
    await open({ level: 4 })
    await press('Xong')
    await pause(450)
    expect(await db.listDrawings()).toEqual([])
    expect(await db.listAttempts()).toEqual([])
    await press('Vẽ từ đầu')
    expect(button('Xong')).toBeTruthy()
  })

  test('chưa lưu được thì giữ tranh và buổi dở, nói nhẹ, cho thử lại', async () => {
    await open({ level: 4 })
    await draw(line)
    const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await press('Xong')
    await pause(450)
    expect(screen.getByText(/Chưa cất được tranh/)).toBeTruthy()
    expect(frame.ink).toHaveLength(1)
    expect(await db.getInProgress()).not.toBeNull()

    save.mockRestore()
    await press('Thử cất lại')
    expect(screen.queryByText(/Chưa cất được tranh/)).toBeNull()
    expect(await db.listDrawings()).toHaveLength(1)
    expect(await db.getInProgress()).toBeNull()
  })

  test('cất tranh chậm không xóa mất những gì vẽ thêm trong lúc chờ', async () => {
    let answer!: (stored: boolean) => void
    vi.spyOn(db, 'saveDrawing').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await open({ level: 4 })
    await draw(line)
    await press('Xong')
    await pause(450)
    await press('Hoàn tác')
    await draw(line)
    await act(async () => answer(true))
    expect((await db.getInProgress())?.session.drawn).toHaveLength(2)
  })

  test('Vẽ lại món này bắt đầu bức mới', async () => {
    await open({ level: 4 })
    for (let i = 0; i < 2; i++) {
      await draw(line)
      await press('Xong')
      await pause(450)
      if (i === 0) await press('Vẽ lại món này')
    }
    expect(await db.listDrawings()).toHaveLength(2)
  })

  describe('gợi ý bớt nét đứt', () => {
    const suggestion = /Lần tới thử bớt nét đứt nhé/
    const good = async () => {
      for (const at of [1, 2]) await db.addAttempt({ level: 1, total: 5, ok: 5, at })
    }

    test('Ừ, thử xem tăng mức đã lưu', async () => {
      await good()
      await open({ id: 'sun' })
      await traceAll()
      expect(screen.getByText(suggestion)).toBeTruthy()
      await press('Ừ, thử xem')
      expect(screen.queryByText(suggestion)).toBeNull()
      expect((await db.getSettings()).level).toBe(2)
    })

    test('Để sau thì thôi nhắc một thời gian', async () => {
      await good()
      await open({ id: 'sun' })
      await traceAll()
      await press('Để sau')
      expect(screen.queryByText(suggestion)).toBeNull()
      expect(await db.getSettings()).toMatchObject({ level: 1, attemptsSinceDismiss: 0 })
    })

    test('chưa đủ vài bức thì không gợi ý', async () => {
      await open({ id: 'sun' })
      await traceAll()
      expect(screen.queryByText(suggestion)).toBeNull()
    })
  })
})
