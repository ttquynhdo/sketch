import { line } from '../../src/content/shapes'
import type { Pt, Stroke } from '../../src/content/types'
import {
  MIN_STROKE,
  createSession,
  currentTarget,
  finish,
  isConstruction,
  restartStep,
  setLevel,
  skipStep,
  submitStroke,
  summary,
  undo,
  type Session,
} from '../../src/guide/session'
import type { GuideStep } from '../../src/scene/compose'

// Three steps: two strokes (the second a construction line), then one, then one.
const top = line([0.2, 0.2], [0.8, 0.2])
const bottom = line([0.2, 0.8], [0.8, 0.8], { construction: true })
const middle = line([0.5, 0.2], [0.5, 0.8])
const slant = line([0.9, 0.2], [1.2, 0.8])
const steps: GuideStep[] = [
  { hint: 'một', strokes: [top, bottom] },
  { hint: 'hai', strokes: [middle] },
  { hint: 'ba', strokes: [slant] },
]

const trace = (s: Stroke): Pt[] => s.pts.map((p) => ({ ...p }))
const shifted = (s: Stroke, dy: number): Pt[] => s.pts.map((p) => ({ x: p.x, y: p.y + dy }))
const scribble: Pt[] = [
  { x: 1, y: 0.9 },
  { x: 1.3, y: 0.95 },
]
const draw = (s: Session, ...strokes: Stroke[]) =>
  strokes.reduce((acc, k) => submitStroke(acc, trace(k)), s)
const complete = () => draw(createSession(steps, 1), top, bottom, middle, slant)
const places = (s: Session) => s.drawn.map((d) => [d.stepIndex, d.strokeIndex])
const cursor = (s: Session) => [s.stepIndex, s.strokeIndex, s.done]

test('buổi mới bắt đầu ở nét đầu, chưa có gì', () => {
  const s = createSession(steps, 2)

  expect(s).toEqual({ steps, level: 2, stepIndex: 0, strokeIndex: 0, drawn: [], done: false })
  expect(currentTarget(s)).toBe(top)
})

test('mức 4 không có nét đích', () => {
  expect(currentTarget(createSession(steps, 4))).toBeNull()
})

test('đã xong thì không còn nét đích', () => {
  expect(currentTarget(complete())).toBeNull()
})

test('một chấm lỡ tay không tiêu mất bước', () => {
  const s = submitStroke(createSession(steps, 1), [
    { x: 0.5, y: 0.5 },
    { x: 0.501, y: 0.5 },
  ])
  expect(s.drawn).toHaveLength(0)
  expect(s.strokeIndex).toBe(0)
})

test('nét dài đúng bằng MIN_STROKE thì được nhận', () => {
  const s = submitStroke(createSession(steps, 1), [
    { x: 0, y: 0 },
    { x: MIN_STROKE, y: 0 },
  ])

  expect(s.drawn).toHaveLength(1)
})

test('mỗi nét được chấm so với nét đích và ghi đúng chỗ, bề rộng mặc định 1', () => {
  let s = submitStroke(createSession(steps, 1), trace(top))
  s = submitStroke(s, shifted(bottom, 0.035), 3)

  expect(s.drawn).toEqual([
    { pts: trace(top), width: 1, stepIndex: 0, strokeIndex: 0, grade: 'match' },
    { pts: shifted(bottom, 0.035), width: 3, stepIndex: 0, strokeIndex: 1, grade: 'near' },
  ])
})

test('hết nét của bước thì sang bước kế, hết bước thì xong', () => {
  let s = draw(createSession(steps, 1), top)
  expect(cursor(s)).toEqual([0, 1, false])
  s = draw(s, bottom)
  expect(cursor(s)).toEqual([1, 0, false])
  s = draw(s, middle, slant)
  expect(s.done).toBe(true)
  expect(s.stepIndex).toBe(2)
})

test('nét lệch hẳn vẫn đi tiếp', () => {
  const s = submitStroke(createSession(steps, 1), scribble)

  expect(s.drawn[0].grade).toBe('off')
  expect(cursor(s)).toEqual([0, 1, false])
  expect(currentTarget(s)).toBe(bottom)
})

test('đã xong thì nét vẽ thêm ở mức 1-3 và nút Tiếp không đổi gì', () => {
  const s = complete()

  expect(submitStroke(s, trace(top))).toBe(s)
  expect(skipStep(s)).toBe(s)
})

test('mức 4 ghi nét không chấm, không dời con trỏ, không tự kết thúc', () => {
  let s = createSession(steps, 4)
  for (let i = 0; i < 6; i++) s = submitStroke(s, trace(top), 2)

  expect(s.drawn).toHaveLength(6)
  expect(s.drawn[0]).toEqual({ pts: trace(top), width: 2, stepIndex: -1, strokeIndex: -1, grade: null })
  expect(cursor(s)).toEqual([0, 0, false])
})

test('mức 4 giữ cả chấm nhỏ (mắt, nút áo)', () => {
  const s = submitStroke(createSession(steps, 4), [{ x: 0.5, y: 0.5 }])

  expect(s.drawn).toHaveLength(1)
})

test('nét rỗng bị bỏ qua ở mọi mức', () => {
  for (const level of [1, 4] as const) {
    const s = createSession(steps, level)
    expect(submitStroke(s, [])).toBe(s)
  }
})

test('nét dựng được nhận ra, nét thường và nét tự vẽ thì không', () => {
  const s = submitStroke(setLevel(draw(createSession(steps, 1), top, bottom), 4), trace(bottom))

  expect(s.drawn.map((d) => isConstruction(s, d))).toEqual([false, true, false])
})

test('Tiếp sang bước kế mà không ghi nét', () => {
  const s = skipStep(draw(createSession(steps, 1), top))

  expect(cursor(s)).toEqual([1, 0, false])
  expect(places(s)).toEqual([[0, 0]])
})

test('Tiếp ở bước cuối thì xong', () => {
  const s = skipStep(skipStep(skipStep(createSession(steps, 1))))

  expect(s.done).toBe(true)
  expect(s.stepIndex).toBe(2)
  expect(s.drawn).toEqual([])
})

test('Hoàn tác bỏ nét cuối và đưa con trỏ về chỗ của nét đó', () => {
  const s = undo(draw(createSession(steps, 1), top, bottom))

  expect(places(s)).toEqual([[0, 0]])
  expect(cursor(s)).toEqual([0, 1, false])
})

test('Hoàn tác sau khi Tiếp đưa về chỗ của nét được vẽ cuối', () => {
  const s = undo(skipStep(draw(createSession(steps, 1), top, bottom)))

  expect(cursor(s)).toEqual([0, 1, false])
})

test('hoàn tác sau khi đã xong đưa về bước cuối', () => {
  const s = undo(complete())

  expect(cursor(s)).toEqual([2, 0, false])
  expect(currentTarget(s)).toBe(slant)
  expect(s.drawn).toHaveLength(3)
})

test('không có gì để hoàn tác thì giữ nguyên trạng thái', () => {
  const s = skipStep(createSession(steps, 1))

  expect(undo(s)).toBe(s)
})

test('hoàn tác nét tự vẽ chỉ bỏ nét, không dời con trỏ', () => {
  const guided = draw(createSession(steps, 1), top, bottom)
  const s = undo(submitStroke(setLevel(guided, 4), scribble))

  expect(s.drawn).toEqual(guided.drawn)
  expect(cursor(s)).toEqual([1, 0, false])
})

test('hoàn tác sau Xong ở mức 4 thì vẽ tiếp được', () => {
  const s = undo(finish(submitStroke(createSession(steps, 4), scribble)))

  expect(s.done).toBe(false)
  expect(s.drawn).toEqual([])
})

test('Vẽ lại bỏ mọi nét của bước hiện tại, giữ nét của bước khác và nét tự vẽ', () => {
  const two: GuideStep[] = [steps[1], steps[0]]
  let s = draw(createSession(two, 1), middle)
  s = submitStroke(setLevel(s, 4), scribble)
  s = draw(setLevel(s, 1), top)
  s = restartStep(s)

  expect(places(s)).toEqual([
    [0, 0],
    [-1, -1],
  ])
  expect(cursor(s)).toEqual([1, 0, false])
})

test('Vẽ lại khi bước hiện tại chưa có nét thì vẽ lại bước có nét gần nhất', () => {
  let s = draw(createSession(steps, 1), top, bottom, middle)
  s = submitStroke(setLevel(s, 4), scribble)
  s = restartStep(setLevel(s, 1))

  expect(places(s)).toEqual([
    [0, 0],
    [0, 1],
    [-1, -1],
  ])
  expect(cursor(s)).toEqual([1, 0, false])
})

test('Vẽ lại sau khi đã xong vẽ lại bước cuối', () => {
  const s = restartStep(complete())

  expect(cursor(s)).toEqual([2, 0, false])
  expect(s.drawn).toHaveLength(3)
})

test('Vẽ lại khi chưa có nét có hướng dẫn nào thì giữ nguyên trạng thái', () => {
  const fresh = createSession(steps, 1)
  const freeOnly = setLevel(submitStroke(createSession(steps, 4), scribble), 1)

  expect(restartStep(fresh)).toBe(fresh)
  expect(restartStep(freeOnly)).toBe(freeOnly)
})

test('Xong kết thúc buổi vẽ và giữ nguyên nét', () => {
  const before = submitStroke(createSession(steps, 4), scribble)
  const s = finish(before)

  expect(s).toEqual({ ...before, done: true })
  expect(finish(s)).toBe(s)
})

test('summary chỉ đếm nét được chấm; ok là match hoặc near', () => {
  let s = submitStroke(createSession(steps, 1), trace(top))
  s = submitStroke(s, shifted(bottom, 0.035))
  s = submitStroke(s, scribble)
  s = submitStroke(setLevel(s, 4), scribble)

  expect(summary(s)).toEqual({ total: 3, ok: 2 })
})

test('đổi mức chỉ đổi mức, giữ nét và con trỏ', () => {
  const before = draw(createSession(steps, 1), top)
  const s = setLevel(before, 3)

  expect(s).toEqual({ ...before, level: 3 })
})

test('Session chuyển qua JSON rồi quay lại vẫn dùng tiếp được', () => {
  let s = draw(createSession(steps, 1), top, bottom)
  s = submitStroke(setLevel(s, 4), scribble)
  const back: Session = JSON.parse(JSON.stringify(setLevel(s, 1)))

  expect(back).toEqual(setLevel(s, 1))
  const done = draw(back, middle, slant)
  expect(done.done).toBe(true)
  expect(summary(done)).toEqual({ total: 4, ok: 4 })
})

test('không hàm nào sửa trạng thái được truyền vào', () => {
  const s = submitStroke(setLevel(draw(createSession(steps, 1), top), 4), scribble)
  const before = JSON.stringify(s)

  submitStroke(s, trace(top))
  submitStroke(setLevel(s, 1), trace(bottom))
  skipStep(s)
  undo(s)
  restartStep(s)
  finish(s)

  expect(JSON.stringify(s)).toBe(before)
})
