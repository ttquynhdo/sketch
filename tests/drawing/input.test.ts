import { PointerFilter } from '../../src/drawing/input'

const pen = (pointerId: number) => ({ pointerId, pointerType: 'pen' })
const touch = (pointerId: number) => ({ pointerId, pointerType: 'touch' })
const mouse = (pointerId: number) => ({ pointerId, pointerType: 'mouse' })

test('chưa thấy bút thì ngón tay vẽ được', () => expect(new PointerFilter().down(touch(1))).toBe(true))

test('đã thấy bút thì chạm tay bị bỏ qua, kể cả sau khi nhấc bút', () => {
  const f = new PointerFilter()
  f.down(pen(1))
  f.up(1)
  expect(f.down(touch(2))).toBe(false)
  expect(f.owns(2)).toBe(false)
})

test('đang vẽ thì con trỏ thứ hai bị bỏ qua', () => {
  const f = new PointerFilter()
  expect(f.down(touch(1))).toBe(true)
  expect(f.down(touch(2))).toBe(false)
  expect(f.owns(1)).toBe(true)
  // Lifting the ignored one leaves the stroke alone.
  f.up(2)
  expect(f.owns(1)).toBe(true)
  f.up(1)
  expect(f.owns(1)).toBe(false)
  expect(f.down(touch(3))).toBe(true)
})

test('bút giành quyền vẽ khi tay đang vẽ', () => {
  const f = new PointerFilter()
  f.down(touch(1))
  expect(f.down(pen(2))).toBe(true)
  expect(f.owns(1)).toBe(false)
  expect(f.owns(2)).toBe(true)
  f.up(1)
  expect(f.owns(2)).toBe(true)
})

test('bút chạm lại với số mới luôn được vẽ, dù lần nhấc trước không được báo', () => {
  const f = new PointerFilter()
  f.down(pen(1))
  expect(f.down(pen(2))).toBe(true)
  expect(f.owns(1)).toBe(false)
  // The late lift of the earlier one leaves the stroke alone.
  f.up(1)
  expect(f.owns(2)).toBe(true)
})

test('bút không giành quyền của chuột', () => {
  const g = new PointerFilter()
  g.down(mouse(1))
  expect(g.down(pen(2))).toBe(false)
  expect(g.owns(1)).toBe(true)
})

test('chuột luôn được nhận, kể cả khi đã thấy bút', () => {
  expect(new PointerFilter(true).down(mouse(1))).toBe(true)
})

test('việc đã thấy bút được truyền vào và đọc ra', () => {
  const f = new PointerFilter()
  expect(f.penSeen).toBe(false)
  f.down(pen(1))
  expect(f.penSeen).toBe(true)
  expect(new PointerFilter(true).down(touch(1))).toBe(false)
})
