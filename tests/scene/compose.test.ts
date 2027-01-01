import { line, poly } from '../../src/content/shapes'
import type { ObjectDef, Pt, SceneDef, Slot, Step } from '../../src/content/types'
import { STAGE_ASPECT } from '../../src/geometry/path'
import { objectGuide, sceneGuide } from '../../src/scene/compose'

// Fixtures touch every edge of the object's frame, so placed points show where the frame went.
const object = (id: string, aspect: number): ObjectDef => ({
  id,
  name: { vi: id, en: `${id}-en` },
  aliases: [],
  category: 'home',
  aspect,
  steps: [
    {
      hint: `${id} 1`,
      part: { vi: 'khung', en: 'frame' },
      why: 'vì',
      strokes: [poly([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]])],
    },
    { hint: `${id} 2`, strokes: [line([0, 0], [1, 1], { construction: true })] },
  ],
})

const objects = new Map(
  [object('cup', 0.5), object('table', 3), object('lamp', 1)].map((o) => [o.id, o]),
)
const getObject = (id: string) => objects.get(id)

const slot = (id: string, objectId: string, x: number): Slot => ({
  id,
  x,
  y: 0.3,
  w: 0.3,
  h: 0.4,
  objectId,
})

const floor: Step = { hint: 'sàn', strokes: [line([0, 0.7], [STAGE_ASPECT, 0.7])] }
const wall: Step = { hint: 'tường', strokes: [line([0.1, 0], [0.1, 0.7])] }

const scene: SceneDef = {
  id: 'room',
  name: { vi: 'phòng', en: 'room' },
  background: [floor, wall],
  slots: [slot('left', 'table', 0.1), slot('middle', 'cup', 0.5), slot('right', 'lamp', 0.9)],
}

const points = (steps: Step[]): Pt[] => steps.flatMap((s) => s.strokes.flatMap((k) => k.pts))
const bounds = (pts: Pt[]) => ({
  left: Math.min(...pts.map((p) => p.x)),
  right: Math.max(...pts.map((p) => p.x)),
  top: Math.min(...pts.map((p) => p.y)),
  bottom: Math.max(...pts.map((p) => p.y)),
})
const owners = (steps: ReturnType<typeof sceneGuide>) => steps.map((s) => s.owner?.vi)

test.each([0.5, 4 / 3, 3])(
  'objectGuide giữ số bước, đặt món (tỉ lệ %s) giữa sân khấu với lề 10%%',
  (aspect) => {
    const obj = object('thing', aspect)
    const guide = objectGuide(obj)

    expect(guide.map((s) => s.hint)).toEqual(['thing 1', 'thing 2'])
    const b = bounds(points(guide))
    expect(b.left).toBeGreaterThanOrEqual(0.1 * STAGE_ASPECT - 1e-9)
    expect(b.right).toBeLessThanOrEqual(0.9 * STAGE_ASPECT + 1e-9)
    expect(b.top).toBeGreaterThanOrEqual(0.1 - 1e-9)
    expect(b.bottom).toBeLessThanOrEqual(0.9 + 1e-9)
    expect((b.left + b.right) / 2).toBeCloseTo(STAGE_ASPECT / 2)
    expect((b.top + b.bottom) / 2).toBeCloseTo(0.5)
    expect((b.right - b.left) / (b.bottom - b.top)).toBeCloseTo(aspect)
    // As large as the margins allow: one of the two directions is full.
    expect(Math.max((b.right - b.left) / (0.8 * STAGE_ASPECT), (b.bottom - b.top) / 0.8)).toBeCloseTo(1)
  },
)

test('sceneGuide: nền trước, rồi các ô theo thứ tự', () => {
  const guide = sceneGuide(scene, {}, getObject)

  expect(guide.map((s) => s.hint)).toEqual([
    'sàn',
    'tường',
    'table 1',
    'table 2',
    'cup 1',
    'cup 2',
    'lamp 1',
    'lamp 2',
  ])
  expect(owners(guide)).toEqual([
    undefined,
    undefined,
    'table',
    'table',
    'cup',
    'cup',
    'lamp',
    'lamp',
  ])
  // Background is already in stage units and is not moved.
  expect(guide.slice(0, 2)).toEqual([floor, wall])
  expect(guide[2].owner).toEqual({ vi: 'table', en: 'table-en' })
  expect(guide[2].part).toEqual({ vi: 'khung', en: 'frame' })
  expect(guide[2].why).toBe('vì')
  expect(guide[3].strokes[0].construction).toBe(true)
})

test('sceneGuide dùng món thay thế khi có override', () => {
  const guide = sceneGuide(scene, { middle: 'lamp' }, getObject)

  expect(owners(guide.slice(2))).toEqual(['table', 'table', 'lamp', 'lamp', 'lamp', 'lamp'])
})

test('override trỏ tới món không tồn tại thì dùng món mặc định của ô', () => {
  const guide = sceneGuide(scene, { middle: 'gone' }, getObject)

  expect(guide).toEqual(sceneGuide(scene, {}, getObject))
})

test('món trong ô nằm trọn trong ô và chạm đáy ô', () => {
  const guide = sceneGuide(scene, {}, getObject)

  scene.slots.forEach((s, i) => {
    const b = bounds(points(guide.slice(2 + 2 * i, 4 + 2 * i)))
    expect(b.left).toBeGreaterThanOrEqual(s.x - 1e-9)
    expect(b.right).toBeLessThanOrEqual(s.x + s.w + 1e-9)
    expect(b.top).toBeGreaterThanOrEqual(s.y - 1e-9)
    expect(b.bottom).toBeCloseTo(s.y + s.h)
    expect((b.left + b.right) / 2).toBeCloseTo(s.x + s.w / 2)
  })
})

test('ô trỏ tới món không tồn tại bị bỏ qua, không ném lỗi', () => {
  const broken: SceneDef = {
    ...scene,
    slots: [slot('left', 'table', 0.1), slot('middle', 'gone', 0.5), slot('right', 'lamp', 0.9)],
  }
  const expected = ['sàn', 'tường', 'table 1', 'table 2', 'lamp 1', 'lamp 2']

  expect(sceneGuide(broken, {}, getObject).map((s) => s.hint)).toEqual(expected)
  expect(sceneGuide(broken, { middle: 'also-gone' }, getObject).map((s) => s.hint)).toEqual(expected)
})

test('override vẫn lấp được ô có món mặc định không tồn tại', () => {
  const broken: SceneDef = { ...scene, slots: [slot('middle', 'gone', 0.5)] }

  expect(owners(sceneGuide(broken, { middle: 'cup' }, getObject).slice(2))).toEqual(['cup', 'cup'])
})

test('sceneGuide không sửa cảnh và món gốc', () => {
  const before = JSON.stringify([scene, [...objects.values()]])
  sceneGuide(scene, { middle: 'lamp' }, getObject)

  expect(JSON.stringify([scene, [...objects.values()]])).toBe(before)
})

test('chỉ những bước toàn nét dựng ở đầu món là phần phác', () => {
  const light = { hint: 'phác', strokes: [line([0, 0], [1, 1], { construction: true })] }
  const cup = object('cup', 1)
  const marks = (steps: { sketch?: true }[]) => steps.map((step) => step.sketch === true)

  expect(marks(objectGuide({ ...cup, steps: [light, light, ...cup.steps] }))).toEqual([true, true, false, false])
  expect(marks(objectGuide(cup))).toEqual([false, false])
  const sketched = () => ({ ...cup, steps: [light, ...cup.steps] })
  expect(marks(sceneGuide({ ...scene, slots: scene.slots.slice(0, 1) }, {}, sketched))).toEqual([
    false, false, true, false, false,
  ])
})
