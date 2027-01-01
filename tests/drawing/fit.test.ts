import { drawingAspect, fitDrawing, fitPage } from '../../src/drawing/fit'
import { stageRect, toCanvas } from '../../src/drawing/surface'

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

test('tỉ lệ ảnh là của khung vẽ, và cao hơn khi nét vượt lên trên', () => {
  const at = (y: number) => [{ pts: [{ x: 0.5, y }], width: 3 }]
  expect(drawingAspect(at(0.5))).toBeCloseTo(4 / 3)
  expect(drawingAspect(at(-0.97))).toBeCloseTo(2 / 3)
})

test('trang: nét còn nằm trong canvas, kể cả sát mép, thì khung vẽ như trang trắng; nét ra ngoài thì thu vừa', () => {
  const edge = stageRect(768, 1024)
  const atEdge = [{ pts: [{ x: 0, y: -edge.y / edge.scale }, { x: 4 / 3, y: 1.3 }], width: 3 }]
  expect(fitPage(atEdge, 768, 1024)).toEqual(edge)
  expect(fitPage([], 1024, 768)).toEqual(stageRect(1024, 768))
  expect(fitPage(atEdge, 1024, 768)).toEqual(fitDrawing(atEdge, 1024, 768))
})
