import { line } from '../../src/content/shapes'
import type { Pt } from '../../src/content/types'
import {
  createSession,
  currentTarget,
  isConstruction,
  isSketching,
  restartStep,
  setLevel,
  sketchOf,
  skipSketches,
  skipStep,
  submitStroke,
  summary,
  undo,
  withWords,
  type Level,
  type Session,
} from '../../src/guide/session'
import type { GuideStep } from '../../src/scene/compose'

const shape = (hint: string, owner?: string): GuideStep => ({
  hint,
  sketch: true,
  strokes: [line([0.1, 0.1], [0.9, 0.1], { construction: true })],
  ...(owner && { owner: { vi: owner, en: owner } }),
})
const drawing = (hint: string, owner?: string): GuideStep => ({
  hint,
  strokes: [line([0.1, 0.5], [0.9, 0.5])],
  ...(owner && { owner: { vi: owner, en: owner } }),
})
const cat = [shape('oval'), shape('circle'), drawing('head'), drawing('tail')]
const room = [drawing('floor'), shape('box', 'chair'), drawing('arm', 'chair'), shape('egg', 'vase'), drawing('side', 'vase')]

const mark: Pt[] = [{ x: 0.3, y: 0.3 }, { x: 0.5, y: 0.6 }]
const onLine: Pt[] = [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }]
const hints = (steps: GuideStep[]) => steps.map((s) => s.hint)
const light = (s: Session) => s.drawn.map((d) => isConstruction(s, d))

test('mức 1 tô theo hình khối của bài, từng bước', () => {
  const s = createSession(cat, 1)
  expect(isSketching(s)).toBe(false)
  expect(currentTarget(s)).toBe(cat[0].strokes[0])
  expect(skipStep(s).stepIndex).toBe(1)
})

test.each([2, 3, 4] as Level[])('mức %s: tự phác bao nhiêu nét cũng được, rồi sang nét chính', (level) => {
  let s = createSession(cat, level)
  expect(isSketching(s)).toBe(true)
  expect(currentTarget(s)).toBeNull()
  expect(hints(sketchOf(s)!.shapes)).toEqual(['oval', 'circle'])
  expect(hints(sketchOf(s)!.lines)).toEqual(['head', 'tail'])

  for (let i = 0; i < 4; i++) s = submitStroke(s, mark)
  expect(isSketching(s)).toBe(true)
  s = skipStep(s)
  expect([isSketching(s), sketchOf(s), s.stepIndex]).toEqual([false, null, 2])
  s = submitStroke(s, onLine)
  expect(light(s)).toEqual([true, true, true, true, false])
})

test('nét phác không bị đo', () => {
  const s = submitStroke(skipStep(submitStroke(createSession(cat, 2), mark)), onLine)
  expect(summary(s)).toEqual({ total: 1, ok: 1 })
})

test.each([2, 3, 4] as Level[])('mức %s: hoàn tác đưa về lại phần phác, với đủ nét', (level) => {
  const before = submitStroke(createSession(cat, level), mark)
  const back = undo(skipStep(before))
  expect(back).toEqual(before)
  expect(isSketching(back)).toBe(true)
  expect(undo(back)).toEqual(createSession(cat, level))
})

test('vẽ lại bước xóa nét phác, và hoàn tác lấy lại được', () => {
  const s = submitStroke(submitStroke(createSession(cat, 2), mark), mark)
  const cleared = restartStep(s)
  expect(cleared.drawn).toEqual([])
  expect(isSketching(cleared)).toBe(true)
  expect(undo(cleared).drawn).toEqual(s.drawn)
})

test('đổi mức giữa chừng: đang phác thì vẫn phác, đã sang nét chính thì không quay lại', () => {
  const sketching = submitStroke(createSession(cat, 2), mark)
  expect(isSketching(setLevel(sketching, 4))).toBe(true)
  expect(currentTarget(setLevel(sketching, 1))).toBe(cat[0].strokes[0])
  const onward = skipStep(sketching)
  for (const level of [1, 2, 3, 4] as Level[]) expect(isSketching(setLevel(onward, level))).toBe(false)

  // Traced one shape at level 1: the rest of the sketch is still to come, and all shapes can be shown.
  const half = setLevel(skipStep(createSession(cat, 1)), 2)
  expect(hints(sketchOf(half)!.shapes)).toEqual(['oval', 'circle'])
})

test('trong cảnh, mức 2 và 3 phác từng món; mức 4 phác cả cảnh một lần', () => {
  let s = createSession(room, 2)
  expect(isSketching(s)).toBe(false)
  s = submitStroke(s, onLine)
  expect([hints(sketchOf(s)!.shapes), hints(sketchOf(s)!.lines)]).toEqual([['box'], ['arm']])
  s = submitStroke(skipStep(s), onLine)
  expect([hints(sketchOf(s)!.shapes), hints(sketchOf(s)!.lines)]).toEqual([['egg'], ['side']])
  // Lines are there already, so at level 4 there is no going back to sketch the whole.
  expect(isSketching(setLevel(s, 4))).toBe(false)

  const whole = createSession(room, 4)
  expect(hints(sketchOf(whole)!.shapes)).toEqual(['box', 'egg'])
  expect(hints(sketchOf(whole)!.lines)).toEqual(['floor', 'arm', 'side'])
  const lines = skipStep(whole)
  expect(isSketching(lines)).toBe(false)
  expect(light(submitStroke(lines, mark))).toEqual([false])
})

test.each([2, 3, 4] as Level[])('bức dở từ bản chưa có phần phác, mức %s: vẽ tiếp như cũ', (level) => {
  // As an earlier version stored it: nothing says that a step is a sketch.
  const plain = cat.map(({ sketch: _, ...step }) => step)
  const old: Session = JSON.parse(JSON.stringify(submitStroke(createSession(plain, level), mark)))
  for (const fresh of [cat, room]) {
    const s = withWords(old, fresh)
    expect(isSketching(s)).toBe(false)
    expect(s.drawn).toEqual(old.drawn)
    expect(s.steps.map((step) => step.strokes)).toEqual(old.steps.map((step) => step.strokes))
  }
  expect(light(withWords(setLevel(old, 4), cat))).toEqual([level < 4])
})

test('bức dở đang phác được đọc lại thì vẫn đang phác', () => {
  const s: Session = JSON.parse(JSON.stringify(submitStroke(createSession(cat, 3), mark)))
  expect(isSketching(withWords(s, cat))).toBe(true)
  expect(withWords(s, cat).drawn).toEqual(s.drawn)
})

test('bỏ phần phác của cả cảnh: các món sau vào thẳng nét chính; hoàn tác thì trở lại', () => {
  const at = submitStroke(createSession(room, 2), onLine)
  const off = skipSketches(at)
  expect(off.stepIndex).toBe(2)
  expect(submitStroke(off, onLine).stepIndex).toBe(4)
  expect(undo(off)).toEqual(at)
})
