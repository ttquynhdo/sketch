import type { Pt } from '../../src/content/types'
import { stageRect, toCanvas, toStage } from '../../src/drawing/surface'

type SurfaceModule = typeof import('../../src/drawing/surface')
type Painted = { r: ReturnType<typeof stageRect>; live: Pt[] | null; width: number }

test('stageRect trên canvas ngang 1024×768 và dọc 768×1024 đều giữ tỉ lệ 4/3 và căn giữa', () => {
  expect(stageRect(1024, 768)).toEqual({ x: 0, y: 0, scale: 768 })
  const tall = stageRect(768, 1024)
  expect(tall.scale).toBeCloseTo(576)
  expect(tall.x).toBeCloseTo(0)
  expect(tall.y).toBeCloseTo(224)
  const wide = stageRect(1200, 600)
  expect(wide.scale).toBeCloseTo(600)
  expect(wide.x).toBeCloseTo(200)
  expect(wide.y).toBeCloseTo(0)
})

test('một điểm sân khấu đổi sang canvas rồi đổi lại vẫn như cũ, ở cả hai chiều xoay', () => {
  for (const [w, h] of [[1024, 768], [768, 1024]]) {
    const r = stageRect(w, h)
    const p = { x: 0.9, y: 0.3 }
    const c = toCanvas(p, r)
    expect(toStage(c.x, c.y, r).x).toBeCloseTo(0.9)
    expect(toStage(c.x, c.y, r).y).toBeCloseTo(0.3)
  }
})

describe('createSurface', () => {
  let canvas: HTMLCanvasElement
  let box: { left: number; top: number; width: number; height: number }
  let frames: Map<number, () => void>
  let resized: () => void
  let surface: ReturnType<SurfaceModule['createSurface']> | undefined
  let painted: Painted[]
  let strokes: { pts: Pt[]; width: number }[]

  const runFrames = () => {
    const due = [...frames.values()]
    frames.clear()
    due.forEach((f) => f())
  }
  const fire = (type: string, init: PointerEventInit = {}, coalesced?: PointerEventInit[]) => {
    const make = (i: PointerEventInit) =>
      new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', bubbles: true, cancelable: true, ...i })
    const e = make(init)
    Object.defineProperty(e, 'getCoalescedEvents', {
      value: coalesced && (() => coalesced.map(make)),
    })
    canvas.dispatchEvent(e)
  }
  type Options = Parameters<SurfaceModule['createSurface']>[1]
  const start = async (tool?: Options['tool'], rect?: Options['rect']) => {
    const { createSurface } = await import('../../src/drawing/surface')
    surface = createSurface(canvas, {
      onStroke: (pts, width) => strokes.push({ pts, width }),
      paint: (_ctx, r, live, width) => painted.push({ r, live: live && [...live], width }),
      tool,
      rect,
    })
    return surface
  }

  beforeEach(() => {
    vi.resetModules()
    localStorage.clear()
    box = { left: 10, top: 20, width: 800, height: 600 }
    frames = new Map()
    painted = []
    strokes = []
    let next = 1
    vi.stubGlobal('devicePixelRatio', 2)
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => (frames.set(next, f), next++))
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback
        }
        observe() {}
        disconnect() {
          resized = () => {}
        }
      },
    )
    canvas = document.createElement('canvas')
    document.body.append(canvas)
    canvas.getBoundingClientRect = () => box as DOMRect
    canvas.getContext = (() => ({ clearRect() {} })) as never
    canvas.setPointerCapture = vi.fn()
  })
  afterEach(() => {
    surface?.destroy()
    surface = undefined
    canvas.remove()
    vi.unstubAllGlobals()
  })

  test('vẽ một nét: giữ con trỏ, đổi sang tọa độ sân khấu, báo khi nhấc', async () => {
    await start(() => ({ width: 5, eraser: false }))
    fire('pointerdown', { clientX: 10, clientY: 20 })
    expect(canvas.setPointerCapture).toHaveBeenCalledWith(1)
    fire('pointermove', { clientX: 410, clientY: 320 })
    fire('pointerup', { clientX: 810, clientY: 620 })
    expect(strokes).toHaveLength(1)
    expect(strokes[0].width).toBe(5)
    const [a, b, c] = strokes[0].pts
    expect(a).toEqual({ x: 0, y: 0 })
    expect(b.x).toBeCloseTo(2 / 3)
    expect(b.y).toBeCloseTo(0.5)
    expect(c.x).toBeCloseTo(4 / 3)
    expect(c.y).toBeCloseTo(1)
  })

  test('chạm một cái cho nét một điểm', async () => {
    await start()
    fire('pointerdown', { clientX: 410, clientY: 320 })
    fire('pointerup', { clientX: 410, clientY: 320 })
    expect(strokes[0].pts).toHaveLength(1)
  })

  test('lấy đủ các điểm gộp; danh sách rỗng hay không có thì dùng chính sự kiện', async () => {
    await start()
    fire('pointerdown', { clientX: 10, clientY: 20 })
    fire('pointermove', { clientX: 70, clientY: 20 }, [
      { clientX: 30, clientY: 20 },
      { clientX: 50, clientY: 20 },
      { clientX: 70, clientY: 20 },
    ])
    fire('pointermove', { clientX: 90, clientY: 20 }, [])
    fire('pointermove', { clientX: 110, clientY: 20 })
    fire('pointerup', { clientX: 110, clientY: 20 })
    expect(strokes[0].pts.map((p) => Math.round(p.x * 600))).toEqual([0, 20, 40, 60, 80, 100])
  })

  test('độ dày của bút nhân với trung bình 0.5 + lực nhấn, và nét đang vẽ dày đúng như nét xong', async () => {
    await start(() => ({ width: 4, eraser: false }))
    const pen = { pointerType: 'pen' }
    fire('pointerdown', { ...pen, clientX: 10, clientY: 20, pressure: 0.2 })
    fire('pointermove', { ...pen, clientX: 60, clientY: 20, pressure: 0.6 })
    runFrames()
    // The lift reports no pressure; it must not thin the line.
    fire('pointerup', { ...pen, clientX: 60, clientY: 20, pressure: 0 })
    expect(strokes[0].width).toBeCloseTo(4 * 0.9)
    expect(painted.at(-1)!.width).toBeCloseTo(4 * 0.9)
  })

  test('nhiều chuyển động trong một khung hình chỉ vẽ lại một lần', async () => {
    await start()
    runFrames()
    painted.length = 0
    fire('pointerdown', { clientX: 10, clientY: 20 })
    for (let i = 1; i <= 5; i++) fire('pointermove', { clientX: 10 + i * 20, clientY: 20 })
    surface!.redraw()
    expect(painted).toHaveLength(0)
    runFrames()
    expect(painted).toHaveLength(1)
    expect(painted[0].live).toHaveLength(6)
    fire('pointerup', { clientX: 110, clientY: 20 })
    runFrames()
    expect(painted).toHaveLength(2)
    expect(painted[1].live).toBeNull()
  })

  test('pointercancel bỏ nét, rồi vẽ tiếp được', async () => {
    await start()
    fire('pointerdown', { clientX: 10, clientY: 20 })
    fire('pointermove', { clientX: 60, clientY: 20 })
    fire('pointercancel')
    fire('lostpointercapture')
    runFrames()
    expect(strokes).toHaveLength(0)
    expect(painted.at(-1)!.live).toBeNull()
    fire('pointerdown', { clientX: 10, clientY: 20 })
    fire('pointerup', { clientX: 60, clientY: 20 })
    expect(strokes).toHaveLength(1)
  })

  test('mất quyền giữ con trỏ thì nét kết thúc và được giữ, chỉ một lần', async () => {
    await start()
    fire('pointerdown', { clientX: 10, clientY: 20 })
    fire('pointermove', { clientX: 60, clientY: 20 })
    fire('lostpointercapture')
    fire('pointerup', { clientX: 90, clientY: 20 })
    expect(strokes).toHaveLength(1)
    expect(strokes[0].pts).toHaveLength(2)
  })

  test('không giữ được con trỏ vẫn nhận lần nhấc ở ngoài canvas', async () => {
    canvas.setPointerCapture = () => {
      throw new Error('InvalidPointerId')
    }
    await start()
    fire('pointerdown', { clientX: 10, clientY: 20 })
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 900 }))
    expect(strokes).toHaveLength(1)
  })

  test('bút chạm xuống khi tay đang vẽ: nét tay bị bỏ, nét bút được giữ', async () => {
    await start()
    fire('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 20 })
    fire('pointermove', { pointerId: 1, pointerType: 'touch', clientX: 60, clientY: 20 })
    fire('pointerdown', { pointerId: 2, pointerType: 'pen', clientX: 410, clientY: 320, pressure: 0.5 })
    fire('pointermove', { pointerId: 1, pointerType: 'touch', clientX: 90, clientY: 20 })
    fire('pointerup', { pointerId: 1, pointerType: 'touch', clientX: 90, clientY: 20 })
    expect(strokes).toHaveLength(0)
    fire('pointerup', { pointerId: 2, pointerType: 'pen', clientX: 460, clientY: 320 })
    expect(strokes).toHaveLength(1)
    expect(strokes[0].pts[0].y).toBeCloseTo(0.5)
  })

  test('lần nhấc bút không được báo: nét sau vẫn vẽ được, nét bỏ dở không lẫn vào', async () => {
    await start()
    const pen = { pointerType: 'pen', pressure: 0.5 }
    fire('pointerdown', { ...pen, pointerId: 1, clientX: 10, clientY: 20 })
    fire('pointermove', { ...pen, pointerId: 1, clientX: 60, clientY: 20 })
    fire('pointerdown', { ...pen, pointerId: 2, clientX: 410, clientY: 320 })
    fire('lostpointercapture', { ...pen, pointerId: 1 })
    fire('pointermove', { ...pen, pointerId: 2, clientX: 460, clientY: 320 })
    runFrames()
    expect(painted.at(-1)!.live).toHaveLength(2)
    fire('pointerup', { ...pen, pointerId: 2, clientX: 510, clientY: 320 })
    expect(strokes).toHaveLength(1)
    expect(strokes[0].pts.map((p) => p.y)).toEqual([0.5, 0.5, 0.5])
  })

  test('đã thấy bút thì vùng vẽ sau, kể cả sau khi mở lại app, vẫn bỏ qua tay', async () => {
    await start()
    fire('pointerdown', { pointerType: 'pen', clientX: 10, clientY: 20 })
    fire('pointerup', { pointerType: 'pen', clientX: 10, clientY: 20 })
    strokes.length = 0
    for (const reload of [false, true]) {
      surface!.destroy()
      if (reload) vi.resetModules()
      await start()
      fire('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: 10, clientY: 20 })
      fire('pointerup', { pointerId: 7, pointerType: 'touch', clientX: 60, clientY: 20 })
      expect(strokes).toHaveLength(0)
    }
  })

  test('cho ngón tay vẽ lại thì vẽ được, đến khi dùng bút lần nữa', async () => {
    await start()
    fire('pointerdown', { pointerId: 1, pointerType: 'pen' })
    fire('pointerup', { pointerId: 1, pointerType: 'pen' })
    surface?.destroy()
    const { fingersDraw, setFingersDraw } = await import('../../src/drawing/surface')
    expect(fingersDraw()).toBe(false)
    setFingersDraw(true)
    expect(fingersDraw()).toBe(true)

    strokes = []
    await start()
    fire('pointerdown', { pointerId: 2, pointerType: 'touch' })
    fire('pointerup', { pointerId: 2, pointerType: 'touch' })
    expect(strokes).toHaveLength(1)
    fire('pointerdown', { pointerId: 3, pointerType: 'pen' })
    fire('pointerup', { pointerId: 3, pointerType: 'pen' })
    expect(fingersDraw()).toBe(false)
  })

  test('localStorage bị chặn thì vẫn vẽ được và vẫn nhớ bút', async () => {
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    await start()
    fire('pointerdown', { pointerType: 'pen', clientX: 10, clientY: 20 })
    fire('pointerup', { pointerType: 'pen', clientX: 10, clientY: 20 })
    expect(strokes).toHaveLength(1)
    surface!.destroy()
    await start()
    fire('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: 10, clientY: 20 })
    fire('pointerup', { pointerId: 7, pointerType: 'touch', clientX: 60, clientY: 20 })
    expect(strokes).toHaveLength(1)
  })

  test('tẩy vẫn báo các điểm qua onStroke; nút chuột phải không vẽ', async () => {
    await start(() => ({ width: 20, eraser: true }))
    fire('pointerdown', { clientX: 10, clientY: 20 })
    fire('pointerup', { clientX: 60, clientY: 20 })
    expect(strokes).toHaveLength(1)
    expect(strokes[0].width).toBe(20)
    fire('pointerdown', { clientX: 10, clientY: 20, button: 2 })
    fire('pointerup', { clientX: 60, clientY: 20, button: 2 })
    expect(strokes).toHaveLength(1)
  })

  test('cỡ canvas theo devicePixelRatio; xoay giữa nét không làm hỏng nét', async () => {
    await start()
    expect([canvas.width, canvas.height]).toEqual([1600, 1200])
    expect(painted.at(-1)!.r.scale).toBeCloseTo(1200)
    fire('pointerdown', { clientX: 10, clientY: 20 })
    box = { left: 0, top: 0, width: 600, height: 800 }
    resized()
    expect([canvas.width, canvas.height]).toEqual([1200, 1600])
    expect(painted.at(-1)!.r.scale).toBeCloseTo(900)
    expect(painted.at(-1)!.live).toEqual([{ x: 0, y: 0 }])
    // The middle of the canvas is the middle of the stage in either orientation.
    fire('pointerup', { clientX: 300, clientY: 400 })
    expect(strokes[0].pts[1].x).toBeCloseTo(2 / 3)
    expect(strokes[0].pts[1].y).toBeCloseTo(0.5)
  })

  describe('khung vẽ do nơi dùng chọn', () => {
    const half = (w: number, h: number) => {
      const r = stageRect(w / 2, h / 2)
      return { ...r, x: r.x + w / 4, y: r.y + h / 4 }
    }

    test('con trỏ và hình vẽ theo cùng một khung', async () => {
      await start(undefined, half)
      expect(painted.at(-1)!.r).toEqual({ x: 400, y: 300, scale: 600 })
      fire('pointerdown', { clientX: 210, clientY: 170 })
      fire('pointerup', { clientX: 610, clientY: 470 })
      expect(strokes[0].pts[0]).toEqual({ x: 0, y: 0 })
      expect(strokes[0].pts[1].y).toBeCloseTo(1)
    })

    test('chỉ hỏi lại khi đổi cỡ hay khi được bảo, không phải ở mỗi nét', async () => {
      const rect = vi.fn(stageRect)
      await start(undefined, rect)
      fire('pointerdown', { clientX: 10, clientY: 20 })
      fire('pointermove', { clientX: 60, clientY: 20 })
      runFrames()
      fire('pointerup', { clientX: 60, clientY: 20 })
      runFrames()
      resized()
      expect(rect).toHaveBeenCalledTimes(1)
      rect.mockImplementation(half)
      surface!.refit()
      runFrames()
      expect(rect).toHaveBeenCalledTimes(2)
      expect(painted.at(-1)!.r.scale).toBe(600)
      box = { left: 0, top: 0, width: 600, height: 800 }
      resized()
      expect(rect).toHaveBeenCalledTimes(3)
    })

    test.each(['pointerup', 'pointercancel'])('được bảo giữa nét thì đợi đến %s, và tính cả nét đó', async (end) => {
      const seen: (Pt[] | null)[] = []
      const rect = vi.fn((w: number, h: number, live: Pt[] | null) => {
        seen.push(live && [...live])
        return stageRect(w, h)
      })
      await start(undefined, rect)
      fire('pointerdown', { clientX: 10, clientY: 20 })
      surface!.refit()
      fire('pointermove', { clientX: 310, clientY: 20 })
      expect(seen).toEqual([null])
      fire(end, { clientX: 310, clientY: 20 })
      expect(seen).toHaveLength(2)
      expect(seen[1]).toEqual(end === 'pointerup' ? [{ x: 0, y: 0 }, { x: 0.5, y: 0 }] : null)
      fire('pointerdown', { clientX: 10, clientY: 20 })
      fire('pointerup', { clientX: 10, clientY: 20 })
      expect(seen).toHaveLength(2)
    })
  })

  test('canvas cỡ 0 khi đang dàn trang: không vẽ, không lỗi, có cỡ thì vẽ được', async () => {
    box = { left: 0, top: 0, width: 0, height: 0 }
    await start()
    surface!.redraw()
    runFrames()
    fire('pointerdown', { clientX: 5, clientY: 5 })
    fire('pointerup', { clientX: 9, clientY: 9 })
    expect(painted).toHaveLength(0)
    expect(strokes).toHaveLength(0)
    box = { left: 0, top: 0, width: 800, height: 600 }
    resized()
    expect(painted).toHaveLength(1)
    fire('pointerdown', { clientX: 5, clientY: 5 })
    fire('pointerup', { clientX: 50, clientY: 9 })
    expect(strokes).toHaveLength(1)
  })

  test('canvas co về 0 giữa nét rồi hiện lại: nét không có điểm hỏng', async () => {
    await start()
    fire('pointerdown', { clientX: 10, clientY: 20 })
    box = { left: 0, top: 0, width: 0, height: 0 }
    resized()
    fire('pointermove', { clientX: 60, clientY: 20 })
    fire('pointerup', { clientX: 60, clientY: 20 })
    expect(strokes).toHaveLength(1)
    runFrames()
    painted.length = 0
    box = { left: 10, top: 20, width: 800, height: 600 }
    resized()
    // What changed while it was hidden shows, although the size is the same as before.
    expect(painted).toHaveLength(1)
    expect(painted[0].live).toBeNull()
    expect(strokes[0].pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
  })

  test('chặn cử chỉ của hệ thống trên canvas', async () => {
    await start()
    for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'selectstart']) {
      const e = new Event(type, { cancelable: true })
      canvas.dispatchEvent(e)
      expect(e.defaultPrevented, type).toBe(true)
    }
    expect(canvas.style.touchAction).toBe('none')
  })

  test('touchstart được đăng ký không passive', async () => {
    const add = vi.spyOn(canvas, 'addEventListener')
    await start()
    const options = add.mock.calls.find(([type]) => type === 'touchstart')![2]
    expect(options).toMatchObject({ passive: false })
  })

  test('destroy trả lại bộ nhớ của canvas, không vẽ lên đó nữa, và dùng lại canvas đó được', async () => {
    await start()
    const late = resized
    surface!.redraw()
    painted.length = 0
    surface!.destroy()
    expect([canvas.width, canvas.height]).toEqual([0, 0])
    late()
    surface!.refit()
    runFrames()
    expect(painted).toHaveLength(0)
    expect([canvas.width, canvas.height]).toEqual([0, 0])
    await start()
    expect([canvas.width, canvas.height]).toEqual([1600, 1200])
    expect(painted).toHaveLength(1)
  })

  test('sau destroy thì không vẽ, không báo gì nữa', async () => {
    await start()
    painted.length = 0
    fire('pointerdown', { clientX: 10, clientY: 20 })
    surface!.destroy()
    surface!.redraw()
    fire('pointerup', { clientX: 60, clientY: 20 })
    fire('pointerdown', { clientX: 10, clientY: 20 })
    fire('pointerup', { clientX: 60, clientY: 20 })
    runFrames()
    expect(painted).toHaveLength(0)
    expect(strokes).toHaveLength(0)
  })
})
