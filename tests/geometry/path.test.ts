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
  // Symmetry alone does not prove wrapping, which the quadratic open ends would also give on a circle.
  const p = samplePath(ellipse(0.5, 0.5, 0.3, 0.3), 121)
  expect(p[0]).toEqual(p[120])
  expect(p[1].x).toBeCloseTo(p[119].x, 9)
  expect(p[1].y - 0.5).toBeCloseTo(0.5 - p[119].y, 9)
  expect(onEllipse(p[1], 0.5, 0.5, 0.3, 0.3)).toBeLessThan(0.002)
})

test('hình của nét cong khép kín không phụ thuộc điểm bắt đầu vòng', () => {
  const [a, b, c, d]: [number, number][] = [[0, 0], [1, 0.1], [0.8, 0.7], [0.2, 0.5]]
  const fromA = samplePath(curve([a, b, c, d, a]), 801)
  const fromB = samplePath(curve([b, c, d, a, b]), 801)
  // Distance to the nearest segment, as the two loops are sampled from different places.
  const offOutline = (p: Pt) =>
    Math.min(
      ...fromA.slice(1).map((end, i) => {
        const start = fromA[i]
        const dx = end.x - start.x
        const dy = end.y - start.y
        const along = ((p.x - start.x) * dx + (p.y - start.y) * dy) / (dx * dx + dy * dy)
        const t = Math.max(0, Math.min(1, along))
        return distance(p, { x: start.x + t * dx, y: start.y + t * dy })
      }),
    )
  expect(Math.max(...fromB.map(offOutline))).toBeLessThan(0.001)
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

test.each([
  [0, 180],
  [180, 360],
  [0, 90],
  [0, 270],
  [0, -180],
])('cung mở từ %s đến %s độ lệch cung thật dưới 2% bán kính, cả ở hai đầu', (from, to) => {
  const r = 0.4
  for (const p of samplePath(arc(0.5, 0.5, r, r, from, to), 201)) {
    expect(Math.abs(distance(p, { x: 0.5, y: 0.5 }) - r)).toBeLessThan(0.02 * r)
  }
})

test.each<[string, [number, number][]]>([
  ['mũi nhọn tròn', [[0, 1], [0.45, 0.05], [0.55, 0.05], [1, 1]]],
  ['dài, ngắn, rồi dài quay lại', [[0, 0], [0.8, 0], [0.85, 0.05], [0.2, 0.1]]],
  ['hai điểm sát nhau giữa đoạn thẳng dài', [[0, 0], [0.45, 0], [0.5, 0], [1, 0.3]]],
  ['đoạn đầu rất ngắn', [[0, 0], [0.05, 0.02], [0.6, 0.2], [1, 0.2]]],
])('nét cong cách điểm không đều (%s) không vọt ra ngoài các điểm đã cho', (_, pts) => {
  const xs = pts.map(([x]) => x)
  const ys = pts.map(([, y]) => y)
  for (const p of samplePath(curve(pts), 401)) {
    expect(p.x).toBeGreaterThan(Math.min(...xs) - 0.025)
    expect(p.x).toBeLessThan(Math.max(...xs) + 0.025)
    expect(p.y).toBeGreaterThan(Math.min(...ys) - 0.025)
    expect(p.y).toBeLessThan(Math.max(...ys) + 0.025)
  }
})

test.each<[string, [number, number][]]>([
  ['lặp ở đầu', [[0, 0], [0, 0], [0.5, 0.5], [1, 0]]],
  ['lặp ở giữa', [[0, 0], [0.5, 0.5], [0.5, 0.5], [1, 0]]],
  ['lặp ở cuối', [[0, 0], [0.5, 0.5], [1, 0], [1, 0]]],
  ['khép kín, có điểm lặp', [[0, 0], [1, 0], [1, 0], [0.5, 1], [0, 0]]],
  // Here the quadratic extrapolation lands exactly on the end point itself.
  ['khoảng cách 1 rồi 2 trên một đường thẳng', [[0, 0], [0.25, 0], [0.75, 0]]],
])('nét cong có điểm trùng (%s) không sinh NaN, giữ đúng hai đầu', (_, pts) => {
  const p = samplePath(curve(pts), 21)
  expect(p.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))).toBe(true)
  expect(p[0]).toEqual({ x: pts[0][0], y: pts[0][1] })
  expect(p[20]).toEqual({ x: pts.at(-1)![0], y: pts.at(-1)![1] })
})

test('điểm lặp liền nhau không làm đổi hình nét cong', () => {
  const clean = samplePath(curve([[0, 0], [0.5, 0.5], [1, 0]]), 11)
  expect(samplePath(curve([[0, 0], [0.5, 0.5], [0.5, 0.5], [1, 0]]), 11)).toEqual(clean)
})

test('nét cong hai điểm vẫn thẳng', () => {
  expect(samplePath(curve([[0, 0], [1, 0.5]]), 3)).toEqual([{ x: 0, y: 0 }, { x: 0.5, y: 0.25 }, { x: 1, y: 0.5 }])
})
