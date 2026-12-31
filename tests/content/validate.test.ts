import { line } from '../../src/content/shapes'
import { CATEGORY_NAMES, type ObjectDef, type SceneDef, type Slot, type Step } from '../../src/content/types'
import { validateObject, validateScene } from '../../src/content/validate'

const step = (): Step => ({ hint: 'Kéo một nét.', strokes: [line([0, 0], [1, 1])] })

const sample: ObjectDef = {
  id: 'sample-1',
  name: { vi: 'lọ hoa', en: 'vase' },
  aliases: [],
  category: 'home',
  aspect: 1,
  steps: [step(), step(), step()],
}

const withSteps = (steps: Step[]): ObjectDef => ({ ...sample, steps })
const steps = (n: number) => Array.from({ length: n }, step)
const errorWith = (text: string) => expect.stringContaining(text)

test('món hợp lệ không có lỗi', () => expect(validateObject(sample)).toEqual([]))

test('mỗi nhóm món có tên tiếng Việt và tiếng Anh', () => {
  expect(Object.keys(CATEGORY_NAMES)).toEqual(['home', 'buildings', 'vehicles', 'nature', 'living'])
  for (const name of Object.values(CATEGORY_NAMES)) {
    expect(name.vi).not.toBe('')
    expect(name.en).not.toBe('')
  }
})

test.each([
  { x: 1.2, y: 0 },
  { x: -0.1, y: 0 },
  { x: 0, y: 1.2 },
  { x: 0, y: -0.1 },
  { x: Number.NaN, y: 0 },
])('báo lỗi khi tọa độ ra ngoài khung ($x, $y)', (p) => {
  const bad: Step = { hint: 'h', strokes: [{ pts: [{ x: 0, y: 0 }, p], smooth: false }] }
  expect(validateObject(withSteps([step(), step(), bad]))).toContainEqual(errorWith('ngoài khung'))
})

test('báo lỗi khi món có dưới 3 hoặc trên 12 bước', () => {
  expect(validateObject(withSteps(steps(2)))).toContainEqual(errorWith('số bước'))
  expect(validateObject(withSteps(steps(13)))).toContainEqual(errorWith('số bước'))
  expect(validateObject(withSteps(steps(12)))).toEqual([])
})

test('báo lỗi khi một bước không có nét, hoặc một nét có dưới 2 điểm', () => {
  const empty: Step = { hint: 'h', strokes: [] }
  expect(validateObject(withSteps([step(), step(), empty]))).toContainEqual(errorWith('không có nét'))
  const dot: Step = { hint: 'h', strokes: [{ pts: [{ x: 0.5, y: 0.5 }], smooth: false }] }
  expect(validateObject(withSteps([step(), step(), dot]))).toContainEqual(errorWith('dưới 2 điểm'))
})

test('báo lỗi khi thiếu tên tiếng Việt hoặc tiếng Anh', () => {
  expect(validateObject({ ...sample, name: { vi: '', en: 'vase' } })).toContainEqual(errorWith('tên'))
  expect(validateObject({ ...sample, name: { vi: 'lọ hoa', en: '  ' } })).toContainEqual(errorWith('tên'))
})

test('báo lỗi khi món không còn nét nào sau khi bỏ nét dựng', () => {
  const faint: Step = { hint: 'h', strokes: [line([0, 0], [1, 1], { construction: true })] }
  expect(validateObject(withSteps([faint, faint, faint]))).toContainEqual(errorWith('nét dựng'))
})

test.each(['', 'Vase', 'lọ', 'a_b', 'a b'])('báo lỗi khi id là "%s"', (id) => {
  expect(validateObject({ ...sample, id })).toContainEqual(errorWith('id'))
})

test.each([0.2, 5, 0, Number.NaN])('báo lỗi khi aspect là %s', (aspect) => {
  expect(validateObject({ ...sample, aspect })).toContainEqual(errorWith('aspect'))
})

test('part có thì phải đủ cả tiếng Việt và tiếng Anh', () => {
  const withPart = (vi: string, en: string) => withSteps([step(), step(), { ...step(), part: { vi, en } }])
  expect(validateObject(withPart('thân', 'body'))).toEqual([])
  expect(validateObject(withPart('thân', ''))).toContainEqual(errorWith('part'))
  expect(validateObject(withPart('', 'body'))).toContainEqual(errorWith('part'))
})

const slot = (id: string, x: number, y: number, w = 0.2, h = 0.2): Slot => ({
  id,
  x,
  y,
  w,
  h,
  objectId: 'sample-1',
})
const scene = (...slots: Slot[]): SceneDef => ({
  id: 'sea',
  name: { vi: 'biển', en: 'sea' },
  background: [step()],
  slots,
})
const has = (id: string) => id === 'sample-1'

test('cảnh hợp lệ không có lỗi, kể cả ô sát nhau và sát mép sân khấu', () => {
  // 0.1 + 0.2 is slightly above 0.3 in floating point: touching slots must still pass.
  const s = scene(slot('a', 0.1, 0), slot('b', 0.3, 0), slot('c', 4 / 3 - 0.2, 0.8))
  expect(validateScene(s, has)).toEqual([])
})

test('validateScene báo lỗi khi ô trỏ tới món không tồn tại, và khi hai ô chồng nhau', () => {
  const missing = scene({ ...slot('a', 0, 0), objectId: 'none' })
  expect(validateScene(missing, has)).toContainEqual(errorWith('không tồn tại'))
  const overlap = scene(slot('a', 0, 0), slot('b', 0.1, 0.1))
  expect(validateScene(overlap, has)).toContainEqual(errorWith('chồng nhau'))
})

test.each([
  slot('a', -0.1, 0),
  slot('a', 0, -0.1),
  slot('a', 1.2, 0),
  slot('a', 0, 0.9),
])('báo lỗi khi ô ra ngoài sân khấu ($x, $y)', (bad) => {
  expect(validateScene(scene(bad), has)).toContainEqual(errorWith('ngoài sân khấu'))
})

test.each([
  [0, 0.2],
  [0.2, 0],
  [-0.1, 0.2],
  [0.2, -0.1],
  [Number.NaN, 0.2],
  [0.2, Number.NaN],
])('báo lỗi khi ô không có kích thước dương (w = %s, h = %s)', (w, h) => {
  expect(validateScene(scene(slot('a', 0.5, 0.5, w, h)), has)).toContainEqual(errorWith('kích thước'))
})
