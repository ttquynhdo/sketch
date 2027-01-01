import { arc, curve, ellipse, line, poly, rounded } from '../../src/content/shapes'
import { samplePath } from '../../src/geometry/path'

test('line là đoạn thẳng hai điểm', () => {
  expect(line([0, 0.2], [1, 0.8])).toEqual({
    pts: [{ x: 0, y: 0.2 }, { x: 1, y: 0.8 }],
    smooth: false,
  })
})

test('poly gấp khúc, curve cong mượt, đi qua đúng các điểm đã cho', () => {
  const pts: [number, number][] = [[0, 0], [0.5, 1], [1, 0]]
  const expected = [{ x: 0, y: 0 }, { x: 0.5, y: 1 }, { x: 1, y: 0 }]
  expect(poly(pts)).toEqual({ pts: expected, smooth: false })
  expect(curve(pts)).toEqual({ pts: expected, smooth: true })
})

test('ellipse khép kín và cong mượt', () => {
  const s = ellipse(0.5, 0.5, 0.2, 0.1)
  expect(s.pts[0]).toEqual(s.pts.at(-1))
  expect(s.smooth).toBe(true)
})

test('ellipse khép kín đúng tuyệt đối cả khi phép tính lượng giác bị làm tròn', () => {
  // With this centre cos/sin of 360 degrees do not land exactly on the point at 0 degrees.
  const s = ellipse(0.5, 0.15, 0.2, 0.1)
  expect(s.pts.at(-1)).toEqual(s.pts[0])
})

test('ellipse đi đủ một vòng, bắt đầu bên phải rồi xuống dưới', () => {
  const s = ellipse(0.5, 0.4, 0.2, 0.1)
  const quarter = (s.pts.length - 1) / 4
  expect(s.pts[quarter].y).toBeCloseTo(0.5)
  expect(s.pts[2 * quarter].x).toBeCloseTo(0.3)
  expect(s.pts[3 * quarter].y).toBeCloseTo(0.3)
})

// Too few points would make the ends of a flat one pointed.
test.each([1, 0.5, 0.2])('nét vẽ ra nằm trên ellipse, cả khi rất dẹt (%s)', (flat) => {
  for (const p of samplePath(ellipse(0, 0, 1, flat), 400)) {
    expect(Math.abs(Math.hypot(p.x, p.y / flat) - 1)).toBeLessThan(0.005)
  }
})

test('arc đi từ góc đầu đến góc cuối, 0 độ bên phải, 90 độ phía dưới', () => {
  const s = arc(0.5, 0.5, 0.2, 0.1, 0, 90)
  expect(s.smooth).toBe(true)
  expect(s.pts[0].x).toBeCloseTo(0.7)
  expect(s.pts[0].y).toBeCloseTo(0.5)
  expect(s.pts.at(-1)!.x).toBeCloseTo(0.5)
  expect(s.pts.at(-1)!.y).toBeCloseTo(0.6)
})

test('arc đi ngược khi góc cuối nhỏ hơn góc đầu', () => {
  const s = arc(0.5, 0.5, 0.2, 0.2, 0, -180)
  expect(s.pts[Math.floor(s.pts.length / 2)].y).toBeCloseTo(0.3)
})

test('arc tới nửa vòng dùng từ 3 đến 5 điểm, cung dài hơn thêm điểm', () => {
  expect(arc(0.5, 0.5, 0.2, 0.2, 0, 30).pts).toHaveLength(3)
  expect(arc(0.5, 0.5, 0.2, 0.2, 180, 360).pts).toHaveLength(5)
  expect(arc(0.5, 0.5, 0.2, 0.2, 0, 270).pts).toHaveLength(7)
})

test('construction chỉ được gắn khi yêu cầu', () => {
  const on = { construction: true }
  const strokes = [
    line([0, 0], [1, 1], on),
    poly([[0, 0], [1, 1]], on),
    curve([[0, 0], [1, 1]], on),
    ellipse(0.5, 0.5, 0.1, 0.1, on),
    arc(0.5, 0.5, 0.1, 0.1, 0, 90, on),
  ]
  for (const s of strokes) expect(s.construction).toBe(true)
  expect(line([0, 0], [1, 1])).not.toHaveProperty('construction')
})

test('rounded khép kín đúng tuyệt đối, chạm đủ bốn cạnh nhưng không tới góc nhọn', () => {
  const { pts, smooth } = rounded([[0, 0], [1, 0], [1, 0.5], [0, 0.5]], 0.1, 0.05)
  // Each point counted as a corner would make the app wait for every tiny side.
  expect(smooth).toBe(true)
  expect(pts[pts.length - 1]).toEqual(pts[0])
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]).toEqual([0, 1, 0, 0.5])
  for (const [x, y] of [[0, 0], [1, 0], [1, 0.5], [0, 0.5]]) {
    expect(pts.some((p) => p.x === x && p.y === y)).toBe(false)
  }
})

test('rounded bắt đầu đúng ở điểm đầu khi điểm đó nằm giữa một cạnh', () => {
  const { pts } = rounded([[0, 0.5], [0, 0], [1, 0], [1, 1], [0, 1]], 0.1, 0.1)
  expect(pts[0]).toEqual({ x: 0, y: 0.5 })
})
