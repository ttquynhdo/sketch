import { ellipse, line, poly } from '../../src/content/shapes'
import type { Pt } from '../../src/content/types'
import { createInk, drawDashed, drawDots, drawGhost, drawThumbnail, drawUserStroke } from '../../src/drawing/render'
import { stageRect } from '../../src/drawing/surface'

type Mark = {
  kind: 'stroke' | 'fill'
  pts: Pt[]
  lineWidth: number
  color: string
  dash: number[]
  cap: string
  join: string
}

/** Records what reaches the page, with the settings in force at that moment. */
function recorder() {
  const marks: Mark[] = []
  let pts: Pt[] = []
  let dash: number[] = []
  const saved: object[] = []
  const add = (x: number, y: number) => void pts.push({ x, y })
  const ctx = {
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    strokeStyle: '#000',
    fillStyle: '#000',
    globalAlpha: 1,
    save() {
      const { lineWidth, lineCap, lineJoin, strokeStyle, fillStyle, globalAlpha } = ctx
      saved.push({ lineWidth, lineCap, lineJoin, strokeStyle, fillStyle, globalAlpha, dash })
    },
    restore() {
      const { dash: d, ...rest } = saved.pop() as { dash: number[] }
      dash = d
      Object.assign(ctx, rest)
    },
    beginPath: () => void (pts = []),
    closePath() {},
    moveTo: add,
    lineTo: add,
    quadraticCurveTo: (_cx: number, _cy: number, x: number, y: number) => add(x, y),
    arc: (x: number, y: number) => add(x, y),
    setLineDash: (d: number[]) => void (dash = d),
    stroke: () => mark('stroke', ctx.strokeStyle),
    fill: () => mark('fill', ctx.fillStyle),
  }
  const mark = (kind: Mark['kind'], color: string) =>
    void marks.push({
      kind, pts, color, dash, lineWidth: ctx.lineWidth, cap: ctx.lineCap, join: ctx.lineJoin,
    })
  return { ctx: ctx as unknown as CanvasRenderingContext2D, marks, state: () => ({ dash, width: ctx.lineWidth }) }
}

const r = stageRect(800, 600)
const end = (m: Mark) => m.pts[m.pts.length - 1]

test('độ dày nét tính theo sân khấu cao 600 và co theo sân khấu', () => {
  const pts = [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }]
  for (const [w, h, expected] of [[800, 600, 4], [1600, 1200, 8], [200, 150, 1]]) {
    const { ctx, marks } = recorder()
    drawUserStroke(ctx, stageRect(w, h), pts, 4)
    expect(marks[0].lineWidth).toBeCloseTo(expected)
    expect(end(marks[0])).toEqual({ x: h / 2, y: h / 2 })
    expect(marks[0]).toMatchObject({ cap: 'round', join: 'round', dash: [] })
  }
})

test('nét một điểm hiện thành chấm; nét rỗng không vẽ gì', () => {
  const { ctx, marks } = recorder()
  drawUserStroke(ctx, r, [{ x: 0.5, y: 0.5 }], 4)
  expect(marks).toHaveLength(1)
  expect(marks[0].kind).toBe('fill')
  drawUserStroke(ctx, r, [], 4)
  expect(marks).toHaveLength(1)
})

test('nét đứt khác nét của người học ở cả kiểu nét lẫn màu; nét dựng nhạt và mảnh hơn', () => {
  const { ctx, marks, state } = recorder()
  const before = state()
  drawUserStroke(ctx, r, [{ x: 0, y: 0 }, { x: 1, y: 1 }], 4)
  drawDashed(ctx, r, line([0, 0], [1, 1]))
  drawDashed(ctx, r, { ...line([0, 0], [1, 1]), construction: true })
  const [ink, main, construction] = marks
  expect(main.dash.length).toBeGreaterThan(0)
  expect(main.color).not.toBe(ink.color)
  expect(construction.lineWidth).toBeLessThan(main.lineWidth)
  expect(construction.color).not.toBe(main.color)
  expect(state()).toEqual(before)
})

test('nét mẫu gấp khúc giữ nguyên góc', () => {
  const { ctx, marks } = recorder()
  drawDashed(ctx, r, poly([[0, 0], [0.5, 0], [0.5, 0.123]]))
  expect(marks[0].pts).toEqual([{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 0.123 * 600 }])
})

test('chấm gợi ý là vòng rỗng, mỗi điểm một vòng', () => {
  const { ctx, marks } = recorder()
  drawDots(ctx, r, [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }])
  expect(marks.map((m) => [m.kind, end(m)])).toEqual([
    ['stroke', { x: 0, y: 0 }],
    ['stroke', { x: 300, y: 300 }],
  ])
})

test('nét chạy mẫu dài theo tiến độ, tính theo độ dài đường', () => {
  const path = poly([[0, 0], [0.4, 0], [0.4, 0.4]])
  const tip = (progress: number) => {
    const { ctx, marks } = recorder()
    drawGhost(ctx, r, path, progress)
    return end(marks[marks.length - 1])
  }
  const near = (p: Pt, x: number, y: number) => {
    expect(p.x).toBeCloseTo(x)
    expect(p.y).toBeCloseTo(y)
  }
  near(tip(0), 0, 0)
  near(tip(0.25), 120, 0)
  near(tip(0.75), 240, 120)
  near(tip(1), 240, 240)
  near(tip(2), 240, 240)
  near(tip(-1), 0, 0)
})

test('hình nhỏ đặt sân khấu vừa khít, căn giữa trong ô và bỏ nét dựng', () => {
  const steps = [
    { hint: '', strokes: [{ ...ellipse(0.6, 0.5, 0.2, 0.2), construction: true }] },
    { hint: '', strokes: [line([0, 0], [4 / 3, 1])] },
  ]
  const box = { x: 100, y: 50, w: 80, h: 100 }
  const { ctx, marks } = recorder()
  drawThumbnail(ctx, steps, box)
  expect(marks).toHaveLength(1)
  expect(marks[0].pts[0].x).toBeCloseTo(100)
  expect(marks[0].pts[0].y).toBeCloseTo(70)
  expect(end(marks[0]).x).toBeCloseTo(180)
  expect(end(marks[0]).y).toBeCloseTo(130)
  drawThumbnail(ctx, steps, box, { showConstruction: true })
  expect(marks).toHaveLength(3)
  drawThumbnail(ctx, steps, { x: 0, y: 0, w: 0, h: 0 })
  expect(marks).toHaveLength(3)
})

describe('createInk', () => {
  const a = { pts: [{ x: 0, y: 0 }, { x: 0.1, y: 0.1 }], width: 3 }
  const b = { pts: [{ x: 0.2, y: 0 }, { x: 0.3, y: 0.1 }], width: 3 }
  const c = { pts: [{ x: 0.4, y: 0 }, { x: 0.5, y: 0.1 }], width: 3, alpha: 0.4 }

  /** Counts the strokes drawn on the kept layer, and the copies of it that reach the page. */
  function setup() {
    const layer = recorder()
    const alphas: number[] = []
    const layerCtx = Object.assign(layer.ctx, {
      clearRect() {},
      stroke: () => void alphas.push(layer.ctx.globalAlpha),
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(layerCtx as never)
    const drawImage = vi.fn()
    const page = { canvas: { width: 800, height: 600 }, drawImage } as unknown as CanvasRenderingContext2D
    return { page, drawImage, alphas, drawn: () => alphas.splice(0).length }
  }
  afterEach(() => vi.restoreAllMocks())

  test('nét đã xong chỉ vẽ một lần; nét mới chỉ vẽ thêm chính nó', () => {
    const { page, drawImage, drawn } = setup()
    const ink = createInk()
    ink(page, r, [a, b])
    expect(drawn()).toBe(2)
    ink(page, r, [a, b])
    expect(drawn()).toBe(0)
    // The same strokes in new objects, as after a state change.
    ink(page, r, [{ ...a }, { ...b }, c])
    expect(drawn()).toBe(1)
    expect(drawImage).toHaveBeenCalledTimes(3)
  })

  test('hoàn tác, tẩy, đổi độ mờ, đổi cỡ thì vẽ lại hết', () => {
    const { page, drawn } = setup()
    const ink = createInk()
    ink(page, r, [a, b, c])
    drawn()
    ink(page, r, [a, b])
    expect(drawn()).toBe(2)
    ink(page, r, [b])
    expect(drawn()).toBe(1)
    ink(page, r, [{ ...b, alpha: 0.5 }])
    expect(drawn()).toBe(1)
    Object.assign(page.canvas, { width: 400, height: 300 })
    ink(page, stageRect(400, 300), [{ ...b, alpha: 0.5 }])
    expect(drawn()).toBe(1)
  })

  test('release trả lại bộ nhớ của lớp giữ nét; dùng lại thì vẽ lại hết', () => {
    const { page, drawn } = setup()
    const create = vi.spyOn(document, 'createElement')
    const ink = createInk()
    const layer = create.mock.results[0].value as HTMLCanvasElement
    ink(page, r, [a, b])
    expect([layer.width, layer.height]).toEqual([800, 600])
    drawn()
    ink.release()
    expect([layer.width, layer.height]).toEqual([0, 0])
    ink(page, r, [a, b])
    expect(drawn()).toBe(2)
  })

  test('nét dựng nhạt hơn nhờ alpha, nét khác vẫn đậm', () => {
    const { page, alphas } = setup()
    createInk()(page, r, [a, c, b])
    expect(alphas).toEqual([1, 0.4, 1])
  })
})
