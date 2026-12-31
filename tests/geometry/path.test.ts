import { arc, curve, ellipse, line, poly } from '../../src/content/shapes'
import type { Pt, Step, Stroke } from '../../src/content/types'
import {
  STAGE_ASPECT,
  fitFrame,
  hintDots,
  isClosed,
  pathLength,
  placeSteps,
  samplePath,
} from '../../src/geometry/path'

const distance = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)
const gaps = (pts: Pt[]) => pts.slice(1).map((p, i) => distance(pts[i], p))
const onEllipse = (p: Pt, cx: number, cy: number, rx: number, ry: number) => {
  const angle = Math.atan2((p.y - cy) / ry, (p.x - cx) / rx)
  return distance(p, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) })
}

test('sân khấu rộng 4/3', () => expect(STAGE_ASPECT).toBe(4 / 3))

test('pathLength cộng độ dài các đoạn', () => {
  expect(pathLength([{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 3, y: 5 }])).toBe(6)
  expect(pathLength([{ x: 1, y: 1 }])).toBe(0)
  expect(pathLength([])).toBe(0)
})

test('samplePath trên đoạn thẳng cho điểm cách đều', () => {
  const p = samplePath(line([0, 0], [1, 0]), 5)
  expect(p.map((q) => q.x)).toEqual([0, 0.25, 0.5, 0.75, 1])
})

test('samplePath chia đều theo độ dài, không theo số đoạn', () => {
  const p = samplePath(poly([[0, 0], [0.1, 0], [1, 0]]), 3)
  expect(p.map((q) => q.x)).toEqual([0, 0.5, 1])
})

test('samplePath trên ellipse nằm trên ellipse với sai số < 0.01', () => {
  const p = samplePath(ellipse(0.5, 0.5, 0.5, 0.3), 97)
  expect(p).toHaveLength(97)
  for (const q of p) expect(onEllipse(q, 0.5, 0.5, 0.5, 0.3)).toBeLessThan(0.01)
})

test('samplePath nội suy nét cong đi qua các điểm đã cho, không đi thẳng giữa chúng', () => {
  const p = samplePath(curve([[0, 0], [0.5, 0.5], [1, 0]]), 101)
  expect(p[0]).toEqual({ x: 0, y: 0 })
  expect(p[50].x).toBeCloseTo(0.5)
  expect(p[50].y).toBeCloseTo(0.5)
  expect(p[100]).toEqual({ x: 1, y: 0 })
  // A polyline would have y == x on the first half; the curve leaves that chord.
  expect(Math.max(...p.slice(0, 50).map((q) => q.y - q.x))).toBeGreaterThan(0.02)
})

test('chỗ nối của nét cong khép kín cũng trơn như các chỗ khác', () => {
  // A circle is symmetric around the join only if the interpolation wraps around.
  const p = samplePath(ellipse(0.5, 0.5, 0.3, 0.3), 121)
  expect(p[0]).toEqual(p[120])
  expect(p[1].x).toBeCloseTo(p[119].x, 9)
  expect(p[1].y - 0.5).toBeCloseTo(0.5 - p[119].y, 9)
  expect(onEllipse(p[1], 0.5, 0.5, 0.3, 0.3)).toBeLessThan(0.002)
})

test('samplePath cho các điểm cách đều trên nét cong', () => {
  const d = gaps(samplePath(arc(0.5, 0.5, 0.4, 0.4, 0, 180), 21))
  expect(Math.max(...d) - Math.min(...d)).toBeLessThan(0.001)
})

test.each<[string, Stroke]>([
  ['một điểm', { pts: [{ x: 0.2, y: 0.3 }], smooth: false }],
  ['một điểm, nét cong', { pts: [{ x: 0.2, y: 0.3 }], smooth: true }],
  ['các điểm trùng nhau', poly([[0.2, 0.3], [0.2, 0.3], [0.2, 0.3]])],
  ['các điểm trùng nhau, nét cong', curve([[0.2, 0.3], [0.2, 0.3], [0.2, 0.3]])],
])('nét suy biến (%s) cho n bản của điểm đó, không có NaN', (_, s) => {
  expect(samplePath(s, 4)).toEqual(Array(4).fill({ x: 0.2, y: 0.3 }))
})

test('samplePath với nét rỗng, n = 1 và n = 0', () => {
  expect(samplePath({ pts: [], smooth: true }, 4)).toEqual([])
  expect(samplePath(line([0.1, 0], [1, 0]), 1)).toEqual([{ x: 0.1, y: 0 }])
  expect(samplePath(line([0, 0], [1, 0]), 0)).toEqual([])
})

test('isClosed khi đầu và cuối cách nhau dưới 1e-6', () => {
  expect(isClosed(ellipse(0.5, 0.5, 0.2, 0.1))).toBe(true)
  expect(isClosed(poly([[0, 0], [1, 0], [0, 5e-7]]))).toBe(true)
  expect(isClosed(poly([[0, 0], [1, 0], [0, 2e-6]]))).toBe(false)
  expect(isClosed(line([0, 0], [1, 1]))).toBe(false)
  expect(isClosed({ pts: [{ x: 0, y: 0 }], smooth: false })).toBe(false)
  expect(isClosed({ pts: [], smooth: false })).toBe(false)
})

test('hintDots của đoạn thẳng là hai đầu', () => {
  expect(hintDots(line([0, 0], [1, 1]))).toEqual([{ x: 0, y: 0 }, { x: 1, y: 1 }])
})

test('hintDots của nét ngắn là chính các điểm của nét', () => {
  const s = curve([[0, 0], [0.2, 0.5], [0.4, 0.1], [0.6, 0.5], [1, 0]])
  expect(hintDots(s)).toBe(s.pts)
})

test('hintDots của nét dài là 5 điểm cách đều, gồm cả hai đầu', () => {
  const s = poly([[0, 0], [0.1, 0], [0.2, 0], [0.3, 0], [0.4, 0], [1, 0]])
  expect(hintDots(s).map((p) => p.x)).toEqual([0, 0.25, 0.5, 0.75, 1])
})

test('hintDots của ellipse là 4 điểm, không lặp điểm đầu', () => {
  const dots = hintDots(ellipse(0.5, 0.5, 0.2, 0.2))
  expect(dots).toHaveLength(4)
  const expected = [[0.7, 0.5], [0.5, 0.7], [0.3, 0.5], [0.5, 0.3]]
  dots.forEach((p, i) => {
    expect(p.x).toBeCloseTo(expected[i][0], 2)
    expect(p.y).toBeCloseTo(expected[i][1], 2)
  })
})

test('hintDots của đa giác khép kín ngắn cũng không lặp điểm đầu', () => {
  const s = poly([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]])
  expect(hintDots(s)).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }])
  expect(s.pts).toHaveLength(5)
})

test('fitFrame giữ tỉ lệ và căn đáy', () => {
  expect(fitFrame(0.5, { x: 0, y: 0, w: 1, h: 1 }, 'bottom')).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 })
})

test('fitFrame với khung rộng hơn box thì vừa theo bề ngang', () => {
  const box = { x: 1, y: 2, w: 1, h: 1 }
  expect(fitFrame(2, box, 'bottom')).toEqual({ x: 1, y: 2.5, w: 1, h: 0.5 })
  expect(fitFrame(2, box, 'center')).toEqual({ x: 1, y: 2.25, w: 1, h: 0.5 })
})

test('placeSteps đổi (0,0) và (1,1) thành hai góc của frame, giữ nguyên hint, part, why', () => {
  const step: Step = {
    hint: 'Kéo một nét.',
    part: { vi: 'thân', en: 'body' },
    why: 'Vì thế.',
    strokes: [line([0, 0], [1, 1], { construction: true }), curve([[0, 0], [1, 1]])],
  }
  const before = structuredClone(step)
  const [placed] = placeSteps([step], { x: 0.25, y: 0.5, w: 0.5, h: 0.25 })
  const corners = [{ x: 0.25, y: 0.5 }, { x: 0.75, y: 0.75 }]
  expect(placed).toEqual({
    ...before,
    strokes: [
      { pts: corners, smooth: false, construction: true },
      { pts: corners, smooth: true },
    ],
  })
  expect(step).toEqual(before)
})
