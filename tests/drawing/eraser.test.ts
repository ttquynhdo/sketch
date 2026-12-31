import type { Pt } from '../../src/content/types'
import { ERASER_RADIUS, touched } from '../../src/drawing/eraser'

const line = (...pts: [number, number][]): Pt[] => pts.map(([x, y]) => ({ x, y }))
const across = { pts: line([0.2, 0.5], [0.8, 0.5]), width: 3 }
const dot = { pts: line([0.5, 0.2]), width: 3 }

test('chỉ những nét bị chạm, theo thứ tự cũ', () => {
  expect(touched(line([0.5, 0.1], [0.5, 0.9]), [across, dot])).toEqual([across, dot])
  expect(touched(line([0.5, 0.4], [0.5, 0.9]), [dot, across])).toEqual([across])
})

test('kéo nhanh, hai mẫu cách xa nhau, vẫn không bỏ sót nét ở giữa', () => {
  expect(touched(line([0.3, 0], [0.6, 1]), [across])).toEqual([across])
})

test('chạm một cái ở gần nét là đủ, xa hơn thì không', () => {
  expect(touched(line([0.5, 0.5 + ERASER_RADIUS]), [across])).toEqual([across])
  expect(touched(line([0.5, 0.5 + ERASER_RADIUS * 1.5]), [across])).toEqual([])
  expect(touched(line([0.8 + ERASER_RADIUS * 1.5, 0.5]), [across])).toEqual([])
})

test('nét đậm được chạm từ mép của nó', () => {
  const p = line([0.5, 0.5 + ERASER_RADIUS * 1.5])
  expect(touched(p, [{ ...across, width: 24 }])).toHaveLength(1)
})

test('nằm trong khung của nét cong nhưng không gần nét thì không tính', () => {
  const corner = { pts: line([0.1, 0.1], [0.1, 0.9], [0.9, 0.9]), width: 3 }
  expect(touched(line([0.6, 0.3], [0.7, 0.4]), [corner])).toEqual([])
})

test('không có đường tẩy thì không có gì bị chạm', () => {
  expect(touched([], [across])).toEqual([])
})
