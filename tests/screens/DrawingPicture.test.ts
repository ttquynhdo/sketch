import { fitDrawing } from '../../src/screens/DrawingPicture'
import { toCanvas } from '../../src/drawing/surface'

test('tranh nằm trong khung vẽ thì khung vẽ vừa khít hình', () => {
  const r = fitDrawing([{ pts: [{ x: 0.5, y: 0.5 }], width: 3 }], 400, 300)
  expect(r.scale).toBeCloseTo(300)
  expect(r.x).toBeCloseTo(0)
  expect(r.y).toBeCloseTo(0)
})

test('nét vẽ ra ngoài khung vẫn hiện trọn, và khung vẽ cũng vậy', () => {
  const pts = [{ x: 0.2, y: -0.4 }, { x: 1.5, y: 1.6 }]
  const r = fitDrawing([{ pts, width: 3 }], 400, 300)
  for (const p of [...pts, { x: 0, y: 0 }, { x: 4 / 3, y: 1 }]) {
    const c = toCanvas(p, r)
    expect(c.x).toBeGreaterThanOrEqual(0)
    expect(c.x).toBeLessThanOrEqual(400)
    expect(c.y).toBeGreaterThanOrEqual(0)
    expect(c.y).toBeLessThanOrEqual(300)
  }
})
