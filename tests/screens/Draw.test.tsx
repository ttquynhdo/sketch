import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import type { ObjectDef, Pt, Step, Stroke } from '../../src/content/types'
import { samplePath } from '../../src/geometry/path'
import type { Level, Session } from '../../src/guide/session'
import type { GuideStep } from '../../src/scene/compose'
import { demoMs } from '../../src/screens/draw/demo'
import type { DrawTarget } from '../../src/screens/draw/route'

/** What the latest frame put on the page. */
type Frame = { ink: { pts: Pt[]; alpha?: number }[]; dashed: Stroke[]; dots: Pt[][]; ghosts: Stroke[] }
let frame: Frame
/** How many kept pictures of the ink have been let go. */
let released = 0

vi.mock('../../src/drawing/render', () => ({
  GUIDE: '#000',
  CONSTRUCTION_ALPHA: 0.35,
  createInk: () =>
    Object.assign((_ctx: unknown, _r: unknown, ink: Frame['ink']) => void (frame.ink = ink), {
      release: () => void released++,
    }),
  drawUserStroke: () => {},
  drawDashed: (_ctx: unknown, _r: unknown, s: Stroke) => void frame.dashed.push(s),
  drawDots: (_ctx: unknown, _r: unknown, dots: Pt[]) => void frame.dots.push(dots),
  drawGhost: (_ctx: unknown, _r: unknown, s: Stroke) => void frame.ghosts.push(s),
  drawThumbnail: () => {},
}))

// These tests are about the guided steps, so their lessons have one light step at most and no sketch,
// like a drawing begun before there were sketches. DrawSketch.test.tsx is about the sketch.
vi.mock('../../src/content', async (original) => {
  const real = await original<typeof import('../../src/content')>()
  const light = (step: Step) => step.strokes.every((s) => s.construction)
  const plain = (o: ObjectDef | undefined) => {
    if (!o) return o
    const lines = o.steps.filter((step) => !light(step))
    return { ...o, steps: o.id === 'sun' ? lines : [o.steps[0], ...lines] }
  }
  return { ...real, getObject: (id: string) => plain(real.getObject(id)) }
})
vi.mock('../../src/scene/compose', async (original) => {
  const real = await original<typeof import('../../src/scene/compose')>()
  const plain = (steps: GuideStep[]) => steps.map(({ sketch: _, ...step }) => step)
  return {
    ...real,
    objectGuide: (...a: Parameters<typeof real.objectGuide>) => plain(real.objectGuide(...a)),
    sceneGuide: (...a: Parameters<typeof real.sceneGuide>) => plain(real.sceneGuide(...a)),
  }
})

type Db = typeof import('../../src/storage/db')
type Content = typeof import('../../src/content')
type SessionModule = typeof import('../../src/guide/session')
let db: Db['db']
let content: Content
let Home: typeof import('../../src/screens/Home').Home
let guide: SessionModule
let compose: typeof import('../../src/scene/compose')
let unfinished: typeof import('../../src/storage/unfinished')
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
  unfinished = await import('../../src/storage/unfinished')
  ;({ Draw } = await import('../../src/screens/Draw'))
  ;({ Home } = await import('../../src/screens/Home'))
  // Storage runs on setImmediate, which stays real.
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** Long enough for storage to finish everything it has been asked. */
async function settle() {
  for (let i = 0; i < 100; i++) await new Promise((resolve) => setImmediate(resolve))
}

/** `act` renders only when it ends, so the frame that shows the outcome comes after it. */
async function pause(ms: number) {
  await act(async () => {
    await settle()
    await vi.advanceTimersByTimeAsync(ms)
    await settle()
  })
  await vi.advanceTimersByTimeAsync(20)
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

/** What storage holds of the drawing touched last, or null. */
const stored = async () =>
  (await db.listInProgress())!.find((p) => p.session.drawn.length > 0) ?? null

const steps = (id = 'vase') => compose.objectGuide(content.getObject(id)!)
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = async (name: string | RegExp) => {
  await act(async () => void fireEvent.click(button(name)))
  await pause(30)
}
const line: Pt[] = [{ x: 0.3, y: 0.3 }, { x: 0.6, y: 0.5 }]
/** The part of a target between two shares of its length. */
const part = (s: Stroke, from: number, to: number) => {
  const all = samplePath(s, 101)
  return all.slice(Math.round(from * 100), Math.round(to * 100) + 1)
}

/** Traces everything from the given step on, waiting for each step's guide. */
async function traceAll(id = 'sun') {
  for (const step of steps(id)) for (const s of step.strokes) await draw(s.pts)
  await pause(450)
}

test('hiện tên hai tiếng, bước, và gợi ý của bước đầu', async () => {
  const { container } = await open()
  expect(container.textContent).toContain('vase · lọ hoa')
  expect(screen.getByText('Step 1 of 9')).toBeTruthy()
  expect(screen.getByText('Lightly draw an oval for the body, like an egg')).toBeTruthy()
  expect(button('Trace the lines')).toBeTruthy()
})

test('dùng được ngay, không chờ kho lưu trữ', () => {
  render(<Draw kind="object" id="vase" />)
  expect(screen.getByText('Step 1 of 9')).toBeTruthy()
})

test('rời trang thì trả lại bộ nhớ của trang và của lớp giữ nét', async () => {
  const view = await open()
  const canvas = paper()
  expect(canvas.width).toBeGreaterThan(0)
  released = 0
  view.unmount()
  expect([canvas.width, canvas.height]).toEqual([0, 0])
  expect(released).toBe(1)
})

test('câu "vì sao" ẩn cho đến khi bấm', async () => {
  await open()
  const why = /looks like an egg/
  expect(screen.queryByText(why)).toBeNull()
  await press('Why?')
  expect(screen.getByText(why)).toBeTruthy()
  await press('Why?')
  expect(screen.queryByText(why)).toBeNull()
})

test('bước không có câu "vì sao" thì không có nút', async () => {
  await open()
  await press('Next')
  expect(button('Why?')).toBeTruthy()
  await press('Next')
  expect(screen.queryByRole('button', { name: 'Why?' })).toBeNull()
})

test('tắt nghĩa tiếng Việt thì chỉ còn tên tiếng Anh, vẫn có nút loa', async () => {
  await db.setSettings({ vietnamese: false })
  const { container } = await open()
  await press('Next')
  expect(container.textContent).toContain('body')
  expect(container.textContent).not.toMatch(/lọ hoa|thân lọ|·/)
  expect(screen.queryAllByLabelText('Listen in English').length).toBeGreaterThan(0)
})

test('máy không đọc được thì vẫn có chữ tiếng Anh, không có nút loa', async () => {
  vi.stubGlobal('speechSynthesis', undefined)
  const { container } = await open()
  expect(container.textContent).toContain('vase')
  expect(screen.queryByLabelText('Listen in English')).toBeNull()
})

test('không hiện bậc hay điểm ở bất cứ đâu', async () => {
  const { container } = await open({ id: 'sun' })
  const quiet = () => expect(container.textContent).not.toMatch(/%|match|near|off|score|correct|wrong|perfect|points|grade|streak/i)
  quiet()
  await draw(line)
  quiet()
  await traceAll()
  quiet()
})

test('Vẽ lại bước này chỉ bấm được khi có gì để vẽ lại', async () => {
  await open()
  expect(button('Start this step again').disabled).toBe(true)
  await draw(line)
  expect(button('Start this step again').disabled).toBe(false)
  await press('Start this step again')
  expect(button('Start this step again').disabled).toBe(true)
})

test('Vẽ lại bước này: ở đầu bước mới thì không bấm được; trong lúc nghỉ thì vẽ lại bước còn hiện', async () => {
  await open()
  await draw(steps()[0].strokes[0].pts)
  await press('Start this step again')
  expect(frame.ink).toEqual([])
  expect(screen.getByText('Step 1 of 9')).toBeTruthy()

  await draw(steps()[0].strokes[0].pts)
  await pause(450)
  expect(screen.getByText('Step 2 of 9')).toBeTruthy()
  expect(button('Start this step again').disabled).toBe(true)
  await press('Next')
  expect(button('Start this step again').disabled).toBe(true)
})

test('id không có thì hiện một câu nhẹ và đường về', async () => {
  await open({ id: 'nope' })
  expect(screen.getByText('Back to Home').getAttribute('href')).toBe('#/')
  expect(document.querySelector('canvas')).toBeNull()
})

describe('buổi vẽ dở', () => {
  /** A session on the vase with its first step drawn. */
  const begun = (): Session => {
    const [first] = steps()
    return guide.submitStroke(guide.createSession(steps(), 2), first.strokes[0].pts)
  }

  test('mở lại giữa chừng thì tiếp tục đúng bước', async () => {
    await db.setInProgress({ id: 'old', route: '/draw/object/vase', session: begun() })
    await open()
    expect(screen.getByText('Step 2 of 9')).toBeTruthy()
    expect(button('Follow the dots')).toBeTruthy()
    expect(frame.ink).toHaveLength(1)
  })

  test.each(['/draw/object/vase?l=4', '/draw/object/vase'])(
    'món để dở ở mức nào (%s) cũng được vẽ tiếp, đúng mức đang dở, không đổi mức đã chọn',
    async (route) => {
      await db.setSettings({ level: 3 })
      await db.setInProgress({ id: 'old', route, session: begun() })
      await open()
      expect(screen.getByText('Step 2 of 9')).toBeTruthy()
      expect(button('Follow the dots')).toBeTruthy()
      expect((await db.readSettings())?.level).toBe(3)
      await draw(line)
      expect(await db.listInProgress()).toMatchObject([{ id: 'old' }])
    },
  )

  describe('bức dở còn mang lời tiếng Việt của bản cũ', () => {
    const meaning = { vi: 'phần cũ', en: 'old part' }
    /** The same session, as the version before the English one stored it. */
    const inVietnamese = (s: Session): Session => ({
      ...s,
      steps: s.steps.map((step) => ({ ...step, hint: 'Lời gợi ý cũ', why: 'Lý do cũ', part: meaning })),
    })
    const quiet = () => expect(document.body.textContent).not.toMatch(/cũ|old part/)

    test('một món: lời là tiếng Anh, đúng chỗ, đủ nét và lịch sử', async () => {
      const old = guide.skipStep(begun())
      await db.setInProgress({ id: 'old', route: '/draw/object/vase', session: inVietnamese(old) })
      await open()
      const [, , now] = content.getObject('vase')!.steps
      expect(screen.getByText('Step 3 of 9')).toBeTruthy()
      expect(screen.getByText(now.hint)).toBeTruthy()
      expect(document.body.textContent).toContain(`${now.part!.en} · ${now.part!.vi}`)
      quiet()
      expect(frame.ink.map((i) => i.pts)).toEqual(old.drawn.map((d) => d.pts))
      await press('Undo')
      expect(screen.getByText('Step 2 of 9')).toBeTruthy()
      await press('Why?')
      expect(screen.getByText(content.getObject('vase')!.steps[1].why!)).toBeTruthy()
      quiet()
      await draw(line)
      const { session } = (await stored())!
      expect(session.drawn[0]).toEqual(old.drawn[0])
      expect(session.steps).toEqual(steps())
    })

    test('một cảnh đã đổi món: lời là tiếng Anh, đúng chỗ, đủ nét', async () => {
      const overrides = { sun: 'vase' }
      const all = compose.sceneGuide(content.getScene('summer-sea')!, overrides, content.getObject)
      let old = guide.submitStroke(guide.createSession(all, 1), all[0].strokes[0].pts)
      for (let i = 0; i < 3; i++) old = guide.skipStep(old)
      expect(old.stepIndex).toBe(4)
      const route = '/draw/scene/summer-sea?o=sun:vase&l=1'
      await db.setInProgress({ id: 'old', route, session: inVietnamese(old), overrides })
      await open({ kind: 'scene', id: 'summer-sea', overrides, level: 1, drawing: 'old' })
      expect(screen.getByText(all[4].hint)).toBeTruthy()
      expect(document.querySelector('.guidance')!.textContent).toContain('vase · lọ hoa')
      quiet()
      expect(frame.ink.map((i) => i.pts)).toEqual(old.drawn.map((d) => d.pts))
      expect(frame.dashed).toContainEqual(all[4].strokes[0])
    })

    test('bài nay có số bước khác: giữ nguyên nét và chỗ, lời chung thay cho lời cũ', async () => {
      const whole = begun()
      const old = { ...whole, steps: whole.steps.slice(0, 5) }
      await db.setInProgress({ id: 'old', route: '/draw/object/vase', session: inVietnamese(old) })
      await open()
      expect(screen.getByText('Step 2 of 5')).toBeTruthy()
      expect(screen.getByText('Draw the next part')).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Why?' })).toBeNull()
      quiet()
      expect(frame.ink.map((i) => i.pts)).toEqual(old.drawn.map((d) => d.pts))
      await draw(line)
      expect((await stored())!.session.steps.map((s) => s.strokes)).toEqual(old.steps.map((s) => s.strokes))
    })
  })

  test('mục dở không còn nét nào thì không được mở lại khi vào món đó', async () => {
    await db.setInProgress({ id: 'blank', route: '/draw/object/vase', session: guide.restartStep(begun(), 0) })
    await open()
    expect(button('Undo').disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'New page' })).toBeNull()
  })

  test('Trang mới theo mức người vẽ đang chọn, không theo mức trong địa chỉ của bức dở', async () => {
    await db.setSettings({ level: 3 })
    await db.setInProgress({ id: 'old', route: '/draw/object/vase?l=1', session: begun() })
    await open({ level: 1, drawing: 'old' })
    await press('New page')
    expect(button('Watch, then draw')).toBeTruthy()
  })

  test('bức dở của món khác, hay của cảnh, thì để yên', async () => {
    await db.setInProgress({ id: 'scene', route: '/draw/scene/vase?l=1', session: begun() })
    await db.setInProgress({ id: 'sun', route: '/draw/object/sun', session: begun() })
    await open()
    expect(frame.ink).toEqual([])
    await draw(line)
    expect(await db.listInProgress()).toHaveLength(3)
  })

  test('không có gì dở thì không có nút Trang mới', async () => {
    await open()
    await draw(line)
    expect(screen.queryByRole('button', { name: 'New page' })).toBeNull()
  })

  test('Trang mới mở trang trắng ở mức đang chọn; bức cũ còn nguyên và vẫn mở lại được', async () => {
    await db.setSettings({ level: 3 })
    await db.setInProgress({ id: 'old', route: '/draw/object/vase', session: begun() })
    window.location.hash = '#/draw/object/vase'
    await open()
    await press('New page')
    expect(frame.ink).toEqual([])
    // No longer that of the old one, even before the first stroke.
    expect(window.location.hash).toMatch(/^#\/draw\/object\/vase\?d=(?!old$).+/)
    expect(screen.getByText('Step 1 of 9')).toBeTruthy()
    expect(button('Watch, then draw')).toBeTruthy()
    expect(screen.getByText('Other drawing saved')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'New page' })).toBeNull()
    await draw(line)
    const all = (await db.listInProgress())!
    expect(all.map((p) => p.session.drawn.length)).toEqual([1, 1])
    const [fresh, old] = all
    expect(old).toMatchObject({ id: 'old', session: begun() })
    // A reload stays with the fresh one.
    expect(window.location.hash).toBe(`#/draw/object/vase?d=${fresh.id}`)
    await press('Undo')
    cleanup()
    await open({ drawing: 'old' })
    expect(frame.ink.map((i) => i.pts)).toEqual([begun().drawn[0].pts])
  })

  test('cảnh: bắt đầu từ chỗ chọn món luôn là bức mới, dù cùng địa chỉ với bức dở', async () => {
    const scene = { kind: 'scene', id: 'summer-sea', level: 1 } as const
    const route = '/draw/scene/summer-sea?l=1'
    window.location.hash = `#${route}`
    await open(scene)
    await draw(line)
    const [first] = (await db.listInProgress())!
    expect(window.location.hash).toBe(`#${route}&d=${first.id}`)
    cleanup()

    window.location.hash = `#${route}`
    await open(scene)
    expect(frame.ink).toEqual([])
    await draw(line)
    await draw(line)
    expect((await db.listInProgress(route))!.map((p) => p.session.drawn.length)).toEqual([2, 1])
    cleanup()
    // Each by its own address, not just the latest.
    await open({ ...scene, drawing: first.id })
    expect(frame.ink).toHaveLength(1)
  })

  test('địa chỉ của bức đã xong mở trang mới, không đụng tới bức đó', async () => {
    await open({ level: 4 })
    await draw(line)
    const { id } = (await stored())!
    await press('Done')
    await pause(450)
    cleanup()
    await open({ level: 4, drawing: id })
    expect(frame.ink).toEqual([])
    await draw(line)
    expect((await stored())!.id).not.toBe(id)
    expect((await db.listDrawings())!.map((d) => d.id)).toEqual([id])
  })

  test('đang rời trang thì bức dở đến muộn không kéo địa chỉ về', async () => {
    await db.setInProgress({ id: 'old', route: '/draw/object/vase', session: begun() })
    window.location.hash = '#/'
    await open()
    expect(frame.ink).toHaveLength(1)
    expect(window.location.hash).toBe('#/')
  })

  describe('đọc ra chậm', () => {
    /** Opens the vase while the stored drawing is still being read; `arrive` lets it come. */
    async function openSlowly() {
      await db.setInProgress({ id: 'old', route: '/draw/object/vase', session: begun() })
      const real = db.listInProgress
      let arrive!: () => void
      const gate = new Promise<void>((resolve) => (arrive = resolve))
      vi.spyOn(db, 'listInProgress').mockImplementationOnce((route) => gate.then(() => real(route)))
      await open()
      return async () => {
        arrive()
        await pause(0)
      }
    }

    test('nét vẽ trong lúc đó nằm chung với bức cũ, vẽ tiếp từ chỗ cũ', async () => {
      const arrive = await openSlowly()
      await draw(line)
      await pause(400)
      // Stored on its own meanwhile; the older one is untouched.
      const [early, old, ...rest] = (await db.listInProgress('/draw/object/vase'))!
      expect(early.session.drawn).toHaveLength(1)
      expect(old).toMatchObject({ id: 'old', session: begun() })
      expect(rest).toEqual([])

      await arrive()
      expect(frame.ink.map((i) => i.pts)).toEqual([begun().drawn[0].pts, expect.anything()])
      expect(screen.getByText('Step 2 of 9')).toBeTruthy()
      // One drawing now, and the older one.
      const stored = (await db.listInProgress('/draw/object/vase'))!
      expect(stored.map((p) => [p.id, p.session.drawn.length])).toEqual([['old', 2]])

      await press('Undo')
      expect(frame.ink.map((i) => i.pts)).toEqual([begun().drawn[0].pts])
      expect(screen.getByText('Step 2 of 9')).toBeTruthy()
    })

    test('Tiếp bấm trong lúc đó không làm mất bức cũ', async () => {
      const arrive = await openSlowly()
      await press('Next')
      await press('Next')
      await arrive()
      expect(screen.getByText('Step 2 of 9')).toBeTruthy()
      expect(frame.ink).toHaveLength(1)
    })

    test('chưa lưu được bức gộp thì hai bức đã lưu vẫn còn', async () => {
      const arrive = await openSlowly()
      await draw(line)
      vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
      await arrive()
      const stored = (await db.listInProgress('/draw/object/vase'))!
      expect(stored.map((p) => p.session.drawn.length)).toEqual([1, 1])

      // The entry of the early stroke goes once the joined drawing has been stored after all.
      vi.mocked(db.setInProgress).mockRestore()
      await draw(steps()[1].strokes[0].pts)
      const after = (await db.listInProgress('/draw/object/vase'))!
      expect(after.map((p) => [p.id, p.session.drawn.length])).toEqual([['old', 3]])
    })
  })

  test('đường dẫn có hai bức thì trang đầu và trang vẽ chọn cùng một bức, bức có nét', async () => {
    const route = '/draw/object/vase'
    const blank = guide.restartStep(begun(), 0)
    expect(blank.drawn).toEqual([])
    await db.setInProgress({ id: 'older', route, session: guide.submitStroke(begun(), steps()[1].strokes[0].pts) })
    await db.setInProgress({ id: 'newer', route, session: begun() })
    await db.setInProgress({ id: 'blank', route, session: blank })
    const [first] = await unfinished.listResumable()
    expect(first.id).toBe('newer')
    render(<Home />)
    await pause(0)
    expect(screen.getAllByRole('link', { name: /still here/ })[0].getAttribute('href')).toBe(`#${route}?d=newer`)
    cleanup()
    await open()
    expect(frame.ink.map((i) => i.pts)).toEqual([begun().drawn[0].pts])
  })

  test('rời trang trong lúc nét cuối còn đang ghi, rồi lần ghi đó hỏng: mở lại app vẫn đủ các nét', async () => {
    await open({ level: 4 })
    await draw(line)
    let answer: (stored: boolean) => void = () => {}
    vi.spyOn(db, 'setInProgress').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    await draw(line)
    cleanup()
    answer(false)
    await settle()
    expect((await stored())!.session.drawn).toHaveLength(1)
    const stop = unfinished.retryWhenShownOrHidden()
    document.dispatchEvent(new Event('visibilitychange'))
    await settle()
    stop()
    vi.resetModules()
    const reopened = await import('../../src/storage/unfinished')
    expect((await reopened.listResumable())[0].session.drawn).toHaveLength(2)
  })

  test('hoàn tác hết thì không còn buổi vẽ dở', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    expect(await stored()).not.toBeNull()
    await press('Undo')
    expect(await stored()).toBeNull()
  })
})

describe('đi từng bước', () => {
  test('hết nét thì sang bước mới, hướng dẫn hiện ra sau một nhịp', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    expect(frame.ink).toHaveLength(1)
    expect(screen.getByText('Step 1 of 9')).toBeTruthy()
    expect(frame.dashed).toHaveLength(0)
    await pause(420)
    expect(screen.getByText('Step 2 of 9')).toBeTruthy()
    expect(frame.dashed).toHaveLength(3)
  })

  test('nét vẽ trong lúc chờ được tính cho bước mới', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    await draw(steps()[1].strokes[0].pts)
    const saved = (await stored())!.session
    expect(saved.drawn.map((d) => [d.stepIndex, d.strokeIndex])).toEqual([[0, 0], [1, 0]])
  })

  test('Tiếp trong lúc chờ chỉ làm hướng dẫn hiện ngay', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    await press('Next')
    expect(screen.getByText('Step 2 of 9')).toBeTruthy()
  })

  test('Hoàn tác đưa lại cả Tiếp và Vẽ lại', async () => {
    await open()
    expect(button('Undo').disabled).toBe(true)
    await press('Next')
    await press('Undo')
    expect(screen.getByText('Step 1 of 9')).toBeTruthy()

    await press('Next')
    await draw(line)
    await press('Start this step again')
    expect(frame.ink).toHaveLength(0)
    await press('Undo')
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
    for (let i = 0; i < 3; i++) await press('Next')
    expect(container.querySelector('.guidance')!.textContent).toContain('vase · lọ hoa')
    expect(container.textContent).not.toMatch(/Step \d/)
  })
})

describe('một nét đích vẽ bằng nhiều nét', () => {
  const egg = () => steps()[0].strokes[0]

  test('chưa đủ thì hướng dẫn và lời giữ nguyên; đủ thì sang bước', async () => {
    await open()
    await draw(part(egg(), 0, 0.4))
    await pause(450)
    expect(screen.getByText('Step 1 of 9')).toBeTruthy()
    expect(frame.dashed).toEqual([egg()])
    expect(frame.ink).toHaveLength(1)
    expect(frame.ink[0].alpha).toBeLessThan(1)

    await draw(part(egg(), 0.4, 1))
    await pause(450)
    expect(screen.getByText('Step 2 of 9')).toBeTruthy()
    expect(frame.ink.every((i) => i.alpha! < 1)).toBe(true)
  })

  test('mở lại giữa chừng thì vẽ tiếp được nét đích đang dở', async () => {
    await open()
    await draw(part(egg(), 0, 0.4))
    cleanup()
    await open()
    expect(frame.ink).toHaveLength(1)
    await draw(part(egg(), 0.4, 1))
    await pause(450)
    expect(screen.getByText('Step 2 of 9')).toBeTruthy()
  })

  test('Tiếp với nét đích dở: sang bước, nét dựng dở không vào tranh', async () => {
    await open()
    await draw(part(egg(), 0, 0.4))
    await press('Next')
    expect(screen.getByText('Step 2 of 9')).toBeTruthy()
    for (let i = 0; i < 8; i++) await press('Next')
    await pause(450)
    expect(frame.ink).toEqual([])
    expect(await db.listAttempts()).toEqual([])
  })

  test('mức 3: nét mẫu không chạy lại sau mỗi mẩu, chỉ khi bấm Xem lại', async () => {
    await open({ level: 3 })
    await pause(2500)
    await draw(part(egg(), 0, 0.4))
    await pause(450)
    expect(frame.ghosts).toHaveLength(0)
    await press('Watch again')
    expect(frame.ghosts).toHaveLength(1)
  })

  test('so nét: giữ nét mẫu của nét vừa xong, không lộ nét còn dở', async () => {
    await db.setSettings({ compareOverlay: true })
    const [first, second] = steps()[1].strokes
    await open({ level: 2 })
    await press('Next')
    await draw(first.pts)
    expect(frame.dashed).toEqual([first])
    await draw(part(second, 0, 0.3))
    expect(frame.dashed).toEqual([first])
  })
})

test('nhấc bàn tay đang tì lên nút trong lúc vẽ không tính là bấm', async () => {
  await open()
  const lift = () =>
    act(async () => void button('Next').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
    ))
  const touch = () =>
    button('Next').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 }))

  touch()
  await draw([{ x: 0.5, y: 0.5 }])
  await lift()
  expect(screen.getByText('Step 1 of 9')).toBeTruthy()
  touch()
  await lift()
  expect(screen.getByText('Step 2 of 9')).toBeTruthy()
})

test('chạm bị bỏ qua của bàn tay không làm mất lượt bấm nút', async () => {
  await open()
  await draw(line) // A pen: from now on touches do not draw.
  await pause(400)
  const next = button('Next')
  next.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 }))
  paper().dispatchEvent(
    new PointerEvent('pointerdown', { bubbles: true, pointerId: 8, pointerType: 'touch', clientX: 50, clientY: 50 }),
  )
  await act(async () => void next.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  ))
  expect(screen.getByText('Step 2 of 9')).toBeTruthy()
})

test('đọc cài đặt hỏng thì giữ những gì đã biết', async () => {
  await db.setSettings({ level: 2, vietnamese: false })
  await open()
  cleanup()
  vi.spyOn(db, 'readSettings').mockResolvedValue(null)
  const { container } = await open({ id: 'sun' })
  expect(button('Follow the dots')).toBeTruthy()
  expect(container.textContent).toContain('sun')
  expect(container.textContent).not.toContain('mặt trời')
})

test('nút quay lại: cảnh về chỗ chọn món với các món đã đổi, món về trang đầu', async () => {
  const back = () => screen.getByRole('link', { name: 'Back' }).getAttribute('href')
  await open({ kind: 'scene', id: 'summer-sea', level: 2, overrides: { bus: 'vase' } })
  expect(back()).toBe('#/scene/summer-sea?o=bus:vase')
  cleanup()
  await open()
  expect(back()).toBe('#/')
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
    for (let i = 0; i < 6; i++) await press('Next')
    expect(frame.dots).toHaveLength(0)
    expect(frame.dashed).toEqual([scene[6].strokes[0]])
  })

  test('mức 3 chạy nét mẫu một lần rồi ẩn; Xem lại chạy lần nữa', async () => {
    await open({ level: 3 })
    expect(frame.ghosts).toHaveLength(0)
    await pause(400)
    expect(frame.ghosts).toHaveLength(1)
    await pause(2000)
    expect(frame.ghosts).toHaveLength(0)
    await press('Watch again')
    expect(frame.ghosts).toHaveLength(1)
  })

  test('mức 3: nghỉ một nhịp trước mỗi nét mẫu trong bước; sang bước mới không nghỉ hai lần', async () => {
    await open({ level: 3 })
    await pause(2500)
    await draw(steps()[0].strokes[0].pts)
    await pause(400)
    expect(frame.ghosts).toEqual([steps()[1].strokes[0]])
    await draw(steps()[1].strokes[0].pts)
    await pause(200)
    expect(frame.ghosts).toHaveLength(0)
    await pause(200)
    expect(frame.ghosts).toEqual([steps()[1].strokes[1]])
  })

  test('mức 3: cũng nghỉ một nhịp khi vẽ thêm một bức, hay hoàn tác từ bức đã xong', async () => {
    await open({ id: 'sun', level: 3 })
    await traceAll()
    const pausesFirst = async () => {
      expect(frame.ghosts).toHaveLength(0)
      await pause(200)
      expect(frame.ghosts).toHaveLength(0)
      await pause(200)
      expect(frame.ghosts).toHaveLength(1)
    }
    await press('Undo')
    await pausesFirst()
    await draw(steps('sun').at(-1)!.strokes.at(-1)!.pts)
    await pause(450)
    await press('Draw another one')
    await pausesFirst()
  })

  test('mức 3: nét dài chạy lâu hơn nét ngắn, trong khoảng 0,9 đến 2 giây', () => {
    const across = (length: number) => demoMs({ pts: [{ x: 0, y: 0 }, { x: length, y: 0 }], smooth: false })
    expect(across(0.01)).toBeGreaterThanOrEqual(900)
    expect(across(0.01)).toBeLessThan(950)
    expect(across(1)).toBeGreaterThan(across(0.4))
    expect(across(5)).toBe(2000)
  })

  test('mức 4 chỉ có hình nhỏ và Xong; không chia bước, không Vẽ lại', async () => {
    const { container } = await open({ level: 4 })
    expect(container.querySelector('canvas.sample')).toBeTruthy()
    expect(button('Done')).toBeTruthy()
    expect(container.textContent).not.toMatch(/Step|Next|Start this step again/)
    expect([...frame.dashed, ...frame.dots, ...frame.ghosts]).toHaveLength(0)
  })

  test('đổi mức giữ nét đã vẽ và được nhớ; ?l= thì không đổi cài đặt', async () => {
    await open({ level: 3 })
    expect((await db.readSettings())?.level).toBe(1)
    await draw(line)
    await press('Watch, then draw')
    await press('Follow the dots')
    expect(frame.ink).toHaveLength(1)
    expect((await db.readSettings())?.level).toBe(2)
  })

  test('mức chọn trong lúc cài đặt chưa đọc xong được giữ, kể cả khi không lưu được', async () => {
    let answer!: (s: Awaited<ReturnType<typeof db.readSettings>>) => void
    const read = vi.spyOn(db, 'readSettings').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    vi.spyOn(db, 'setSettings').mockResolvedValue()
    await open()
    await press('Trace the lines')
    await press('Follow the dots')
    await act(async () =>
      answer({ level: 3, vietnamese: true, compareOverlay: false, attemptsSinceDismiss: 3 }),
    )
    expect(button('Follow the dots')).toBeTruthy()

    cleanup()
    read.mockResolvedValue(null)
    await open({ id: 'sun' })
    expect(button('Follow the dots')).toBeTruthy()
  })

  test('chỉ khi bật so nét mới vẽ mờ nét mẫu của nét vừa xong', async () => {
    const [first, second] = steps()[1].strokes
    await open()
    await press('Next')
    await draw(first.pts)
    expect(frame.dashed).not.toContainEqual(first)
    cleanup()

    await db.setSettings({ compareOverlay: true })
    unfinished.dropUnfinished((await stored())!.id)
    await open()
    await press('Next')
    await draw(first.pts)
    expect(frame.dashed).toContainEqual(first)
    expect(frame.dashed).toContainEqual(second)
  })
})

describe('vẽ xong', () => {
  const STORED = 'Saved in My drawings'

  test('chỉ báo đã cất khi việc cất đã xong', async () => {
    let answer!: (stored: boolean) => void
    vi.spyOn(db, 'saveDrawing').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await open({ level: 4 })
    await draw(line)
    await press('Done')
    await pause(450)
    expect(screen.queryByText(STORED)).toBeNull()
    await act(async () => answer(true))
    await pause(0)
    expect(screen.getByText(STORED)).toBeTruthy()
    await press('Undo')
    expect(screen.queryByText(STORED)).toBeNull()
  })

  test('chỉ còn tranh; lưu tranh không có nét dựng, ghi lượt vẽ, xóa buổi dở', async () => {
    const { container } = await open()
    await traceAll('vase')
    expect(frame.dashed).toHaveLength(0)
    expect(frame.ink.every((i) => (i.alpha ?? 1) === 1)).toBe(true)
    expect(container.textContent).toContain('vase · lọ hoa')
    expect(button('Draw another one')).toBeTruthy()
    expect(screen.getByText('Back to Home').getAttribute('href')).toBe('#/')

    const main = steps().flatMap((s) => s.strokes).filter((s) => !s.construction).length
    const [saved] = (await db.listDrawings())!
    expect(saved).toMatchObject({ kind: 'object', refId: 'vase', name: { vi: 'lọ hoa', en: 'vase' }, level: 1 })
    expect(saved.strokes).toHaveLength(main)
    expect(await db.listAttempts()).toMatchObject([{ level: 1, total: main + 1 }])
    expect((await db.readSettings())?.attemptsSinceDismiss).toBe(4)
    expect(await stored()).toBeNull()
    expect(await db.listUnsaved()).toEqual([])
  })

  test('hoàn tác rồi vẽ xong lần nữa, kể cả sau khi tải lại, vẫn chỉ là một bức', async () => {
    await open({ level: 4 })
    await draw(line)
    await press('Done')
    await pause(450)
    await press('Undo')
    expect(button('Done')).toBeTruthy()
    await draw(line)
    cleanup()

    await open({ level: 4 })
    await press('Done')
    await pause(450)
    const saved = (await db.listDrawings())!
    expect(saved).toHaveLength(1)
    expect(saved[0].strokes).toHaveLength(2)
  })

  test('không vẽ nét nào thì không lưu gì, và có đường quay lại', async () => {
    await open({ level: 4 })
    await press('Done')
    await pause(450)
    expect(screen.getByText(/^This page is empty/)).toBeTruthy()
    expect(screen.queryByText(STORED)).toBeNull()
    expect(await db.listDrawings()).toEqual([])
    expect(await db.listAttempts()).toEqual([])
    await press('Start again')
    expect(button('Done')).toBeTruthy()
  })

  test('chưa lưu được thì giữ tranh và buổi dở, nói nhẹ, cho thử lại', async () => {
    await open({ level: 4 })
    await draw(line)
    const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await press('Done')
    await pause(450)
    expect(screen.getByText(/Not saved yet/)).toBeTruthy()
    expect(screen.queryByText(STORED)).toBeNull()
    expect(frame.ink).toHaveLength(1)
    expect(await db.listUnsaved()).toHaveLength(1)

    save.mockRestore()
    await press('Try again')
    expect(screen.queryByText(/Not saved yet/)).toBeNull()
    expect(screen.getByText(STORED)).toBeTruthy()
    expect(await db.listDrawings()).toHaveLength(1)
    expect(await db.listUnsaved()).toEqual([])
  })

  test('cất tranh chậm không xóa mất những gì vẽ thêm trong lúc chờ', async () => {
    let answer!: (stored: boolean) => void
    vi.spyOn(db, 'saveDrawing').mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await open({ level: 4 })
    await draw(line)
    await press('Done')
    await pause(450)
    await press('Undo')
    await draw(line)
    await act(async () => answer(true))
    expect((await stored())?.session.drawn).toHaveLength(2)
  })

  describe('tranh chưa cất được không bao giờ mất', () => {
    /** Finishes a one-stroke drawing whose picture `answer` decides about; storage works after that. */
    async function finishFirst(answer: Promise<boolean>) {
      await open({ level: 4 })
      await draw(line)
      vi.spyOn(db, 'saveDrawing').mockReturnValueOnce(answer)
      await press('Done')
      await pause(450)
    }
    const other: Pt[] = [{ x: 0.2, y: 0.2 }, { x: 0.4, y: 0.7 }, { x: 0.6, y: 0.1 }]
    const lengths = async () => (await db.listDrawings())!.map((d) => d.strokes[0].pts.length).sort()
    const never = new Promise<boolean>(() => {})

    describe.each([
      ['hỏng', () => Promise.resolve(false)],
      ['còn chờ', () => never],
    ])('lần cất đầu %s', (_, answer) => {
      test('rồi Vẽ thêm một bức: bức đầu vẫn vào bộ sưu tập', async () => {
        await finishFirst(answer())
        await press('Draw another one')
        await draw(other)
        expect(await db.listUnsaved()).toHaveLength(1)
        // The unsaved one is not offered to go on with.
        expect((await stored())!.session.drawn[0].pts).toHaveLength(3)
        await press('Done')
        await pause(450)
        expect(await lengths()).toEqual([2, 3])
        expect(await db.listUnsaved()).toEqual([])
      })

      test('rồi đi vẽ món khác: bức đầu vẫn vào bộ sưu tập', async () => {
        await finishFirst(answer())
        cleanup()
        await open({ id: 'sun', level: 4 })
        await draw(other)
        expect(await db.listUnsaved()).toHaveLength(1)
        await press('Done')
        await pause(450)
        expect(await lengths()).toEqual([2, 3])
      })

      test('rồi đóng ứng dụng: mở lại thì bức đầu được cất', async () => {
        await finishFirst(answer())
        cleanup()
        vi.resetModules()
        const reopened = await import('../../src/storage/unfinished')
        await reopened.retryUnsaved()
        expect(await lengths()).toEqual([2])
        expect(await db.listUnsaved()).toEqual([])
      })
    })

    test('bản cũ còn trong kho không được mời vẽ tiếp, và không thay bức đã xong', async () => {
      await open({ level: 4 })
      await draw(line)
      const broken = [
        vi.spyOn(db, 'setInProgress').mockResolvedValue(false),
        vi.spyOn(db, 'saveDrawing').mockResolvedValue(false),
      ]
      await draw(line)
      await draw(line)
      await press('Done')
      await pause(450)
      cleanup()
      broken.forEach((b) => b.mockRestore())
      expect((await stored())!.session.drawn).toHaveLength(1)

      render(<Home />)
      await pause(0)
      expect(screen.queryByRole('link', { name: /still here/ })).toBeNull()
      cleanup()

      await open({ level: 4 })
      expect(frame.ink).toEqual([])
      await draw(other)
      await act(() => unfinished.retryUnsaved())
      expect((await db.listDrawings())!.map((d) => d.strokes.length)).toEqual([3])
    })

    test('trong kho chưa có gì mới, vẫn vẽ tiếp từ những nét mới nhất', async () => {
      await open({ level: 4 })
      await draw(line)
      vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
      await draw(line)
      cleanup()
      await open({ level: 4 })
      expect(frame.ink).toHaveLength(2)
    })

    test('bức đã được vẽ tiếp thì bản cũ không ghi đè lên bản mới', async () => {
      await finishFirst(Promise.resolve(false))
      const list = vi.spyOn(db, 'listUnsaved')
      const old = await db.listUnsaved()
      await press('Undo')
      await draw(line)
      list.mockResolvedValue(old) // Read just before it was taken up again.
      await unfinished.retryUnsaved()
      expect(await db.listDrawings()).toEqual([])

      await press('Done')
      await pause(450)
      await unfinished.retryUnsaved()
      expect((await db.listDrawings())!.map((d) => d.strokes.length)).toEqual([2])
    })
  })

  test('Vẽ từ đầu, khi chỉ có nét dựng, không để lại bức dở nào', async () => {
    await open()
    await draw(steps()[0].strokes[0].pts)
    await pause(450)
    expect(await stored()).not.toBeNull()
    for (let i = 1; i < steps().length; i++) await press('Next')
    await pause(450)
    await press('Start again')
    expect(await db.listInProgress()).toEqual([])
  })

  test('Vẽ thêm một bức bắt đầu bức mới', async () => {
    await open({ level: 4 })
    for (let i = 0; i < 2; i++) {
      await draw(line)
      await press('Done')
      await pause(450)
      if (i === 0) await press('Draw another one')
    }
    expect(await db.listDrawings()).toHaveLength(2)
  })

  describe('gợi ý bớt nét đứt', () => {
    const suggestion = /Next time, follow the dots/
    const good = async () => {
      for (const at of [1, 2]) await db.addAttempt({ level: 1, total: 5, ok: 5, at })
    }

    test('Ừ, thử xem tăng mức đã lưu', async () => {
      await good()
      await open({ id: 'sun' })
      await traceAll()
      expect(screen.getByText(suggestion)).toBeTruthy()
      await press("Yes, let's try")
      expect(screen.queryByText(suggestion)).toBeNull()
      expect(screen.getByText("OK, let's try that next time.")).toBeTruthy()
      expect(screen.queryByRole('button', { name: "Yes, let's try" })).toBeNull()
      expect((await db.readSettings())?.level).toBe(2)
      await press('Draw another one')
      expect(button('Follow the dots')).toBeTruthy()
    })

    test('Để sau thì thôi nhắc một thời gian', async () => {
      await good()
      await open({ id: 'sun' })
      await traceAll()
      await press('Maybe later')
      expect(screen.queryByText(suggestion)).toBeNull()
      expect(await db.readSettings()).toMatchObject({ level: 1, attemptsSinceDismiss: 0 })
    })

    test.each([
      [2, 'Next time, watch and then draw?'],
      [3, 'Next time, draw on your own?'],
    ] as [Level, string][])('ở mức %i nói đúng mức kế', async (level, words) => {
      for (const at of [1, 2]) await db.addAttempt({ level, total: 5, ok: 5, at })
      await open({ id: 'sun', level })
      await traceAll()
      expect(screen.getByText(words)).toBeTruthy()
    })

    test('Ừ, thử xem không hạ mức đã lưu', async () => {
      await good()
      await db.setSettings({ level: 4 })
      await open({ id: 'sun', level: 1 })
      await traceAll()
      await press("Yes, let's try")
      expect((await db.readSettings())?.level).toBe(4)
    })

    test('bức vẽ ở nhiều mức thì không tính', async () => {
      await good()
      await open({ id: 'sun', level: 2 })
      await draw(steps('sun')[0].strokes[0].pts)
      await press('Follow the dots')
      await press('Trace the lines')
      for (const step of steps('sun').slice(1)) for (const s of step.strokes) await draw(s.pts)
      await pause(450)
      expect(await db.listDrawings()).toHaveLength(1)
      expect(await db.listAttempts()).toHaveLength(2)
      expect(screen.queryByText(suggestion)).toBeNull()
    })

    test('chưa đủ vài bức thì không gợi ý', async () => {
      await open({ id: 'sun' })
      await traceAll()
      expect(screen.queryByText(suggestion)).toBeNull()
    })
  })
})
