import { ellipse, line, poly } from '../../src/content/shapes'
import type { Pt } from '../../src/content/types'
import { samplePath } from '../../src/geometry/path'
import { grade, piecesDeviation, shouldSuggestLevelUp, strokeDeviation, type Attempt } from '../../src/scoring/score'

const straight = line([0.2, 0.3], [0.9, 0.6])
const circle = ellipse(0.65, 0.5, 0.25, 0.25)

/** A hand-drawn circle: it starts at `from` degrees and turns through `sweep` degrees. */
const drawn = (from: number, sweep: number, r = 0.25, n = 90): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((from + (sweep * i) / (n - 1)) * Math.PI) / 180
    return { x: 0.65 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) }
  })

test('vẽ đúng trên nét mẫu thì độ lệch gần 0', () => {
  expect(strokeDeviation(samplePath(straight, 20), straight)).toBeLessThan(0.001)
})

test('vẽ ngược chiều vẫn khớp', () => {
  expect(strokeDeviation(samplePath(straight, 20).reverse(), straight)).toBeLessThan(0.001)
})

test('nét của người dùng được chia lại theo đoạn thẳng, không qua đường cong', () => {
  const corner = poly([[0.2, 0.2], [0.6, 0.2], [0.6, 0.6]])
  expect(strokeDeviation(corner.pts, corner)).toBeLessThan(1e-9)
})

test('vòng tròn bắt đầu từ điểm khác vẫn khớp', () => {
  const open = samplePath(circle, 65).slice(0, -1)
  const turned = [...open.slice(32), ...open.slice(0, 32)]
  expect(strokeDeviation([...turned, turned[0]], circle)).toBeLessThan(0.01)
})

test('vòng tròn vẽ tay bắt đầu ở góc bất kỳ, cả hai chiều, là match', () => {
  for (const from of [3, 47, 101, 200, 355]) {
    expect(grade(strokeDeviation(drawn(from, 360), circle))).toBe('match')
    expect(grade(strokeDeviation(drawn(from, -360), circle))).toBe('match')
  }
})

test('vòng tròn hở một khe nhỏ hoặc chồng lên đầu nét vẫn là match hoặc near', () => {
  for (const sweep of [324, 342, 378, 396]) {
    for (const from of [0, 77, 190]) {
      expect(['match', 'near']).toContain(grade(strokeDeviation(drawn(from, sweep), circle)))
    }
  }
})

test('vòng tròn lớn hở khe 10% vẫn là match hoặc near', () => {
  const big = ellipse(0.65, 0.5, 0.45, 0.45)
  expect(['match', 'near']).toContain(grade(strokeDeviation(drawn(130, 324, 0.45), big)))
  expect(['match', 'near']).toContain(grade(strokeDeviation(drawn(130, 396, 0.45), big)))
})

test('nửa vòng và ba phần tư vòng tròn không được coi là khép kín', () => {
  expect(grade(strokeDeviation(drawn(0, 180), circle))).toBe('off')
  expect(grade(strokeDeviation(drawn(0, 270), circle))).toBe('off')
})

test('đích khép kín thì luôn thử mọi điểm bắt đầu, kể cả khi khe hở lớn', () => {
  for (const from of [0, 90, 200]) {
    expect(strokeDeviation(drawn(from, 300), circle)).toBeLessThan(0.08)
  }
})

test('nét song song cách 0.03 cho độ lệch khoảng 0.03 và bậc near', () => {
  const d = strokeDeviation([{ x: 0.2, y: 0.33 }, { x: 0.9, y: 0.33 }], line([0.2, 0.3], [0.9, 0.3]))
  expect(d).toBeCloseTo(0.03, 6)
  expect(grade(d)).toBe('near')
})

test('nét chỉ có một điểm hoặc không có điểm nào không cho NaN', () => {
  for (const target of [straight, circle]) {
    const one = strokeDeviation([{ x: 0.5, y: 0.5 }], target)
    expect(Number.isFinite(one)).toBe(true)
    expect(grade(one)).toBe('off')
    expect(strokeDeviation([], target)).toBe(Infinity)
  }
})

test('nhiều mẩu: một mẩu thì đo như một nét', () => {
  const half = drawn(0, 180)
  expect(piecesDeviation([half], circle)).toBe(strokeDeviation(half, circle))
})

test('nhiều mẩu: đủ mẩu tốt là match, lệch chỗ hay thiếu nhiều thì không', () => {
  const a = drawn(0, 120)
  const b = drawn(120, 120)
  const c = drawn(240, 120)
  expect(grade(piecesDeviation([c, [...a].reverse(), b], circle))).toBe('match')
  expect(grade(piecesDeviation([a, b, c.map((p) => ({ x: p.x + 0.4, y: p.y }))], circle))).toBe('off')
  // The same third over and over: close to the line, but most of the circle is missing.
  expect(grade(piecesDeviation([a, a, a], circle))).toBe('off')
})

test('grade theo ngưỡng', () => {
  expect(grade(0.02)).toBe('match')
  expect(grade(0.021)).toBe('near')
  expect(grade(0.05)).toBe('near')
  expect(grade(0.051)).toBe('off')
})

const attempt = (level: Attempt['level'], ok: number, total = 10): Attempt => ({ level, ok, total, at: 0 })

test('gợi ý lên mức sau ba lượt khá ở cùng mức', () => {
  expect(shouldSuggestLevelUp([attempt(2, 8), attempt(2, 9), attempt(2, 10)], 2, 3)).toBe(true)
  // Older weak attempts and attempts at other levels do not count.
  const mixed = [attempt(2, 1), attempt(2, 8), attempt(3, 0), attempt(2, 8), attempt(1, 0), attempt(2, 8)]
  expect(shouldSuggestLevelUp(mixed, 2, 5)).toBe(true)
})

test('không gợi ý khi một trong ba lượt dưới 80%, khi đang ở mức 4, khi mới bỏ qua gợi ý, khi chưa đủ ba lượt', () => {
  const good = [attempt(2, 8), attempt(2, 8), attempt(2, 8)]
  expect(shouldSuggestLevelUp([attempt(2, 10), attempt(2, 7), attempt(2, 10)], 2, 3)).toBe(false)
  expect(shouldSuggestLevelUp([attempt(4, 10), attempt(4, 10), attempt(4, 10)], 4, 3)).toBe(false)
  expect(shouldSuggestLevelUp(good, 2, 2)).toBe(false)
  expect(shouldSuggestLevelUp(good.slice(1), 2, 3)).toBe(false)
  expect(shouldSuggestLevelUp([attempt(2, 8), attempt(2, 0, 0), attempt(2, 8)], 2, 3)).toBe(false)
})
