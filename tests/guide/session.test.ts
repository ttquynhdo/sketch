import { line } from '../../src/content/shapes'
import type { Pt, Stroke } from '../../src/content/types'
import {
  MIN_STROKE,
  createSession,
  currentTarget,
  finish,
  isConstruction,
  restartStep,
  sameLevelThroughout,
  setLevel,
  skipStep,
  submitStroke,
  summary,
  takeUp,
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

  expect(s).toEqual({ steps, level: 2, stepIndex: 0, strokeIndex: 0, drawn: [], done: false, history: [] })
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

test('nét đích ngắn: vẽ đúng thì được nhận, chạm lỡ vẫn bị bỏ qua', () => {
  const eye = line([0.5, 0.5], [0.506, 0.5])
  for (const level of [1, 2, 3] as const) {
    const s = createSession([{ hint: 'mắt', strokes: [eye] }], level)

    expect(submitStroke(s, trace(eye)).drawn).toHaveLength(1)
    expect(submitStroke(s, [{ x: 0.5, y: 0.5 }])).toBe(s)
    expect(submitStroke(s, [{ x: 0.5, y: 0.5 }, { x: 0.502, y: 0.5 }])).toBe(s)
  }
})

test('mỗi nét được chấm so với nét đích và ghi đúng chỗ, bề rộng mặc định 1', () => {
  let s = submitStroke(createSession(steps, 1), trace(top))
  s = submitStroke(s, shifted(bottom, 0.035), 3)

  expect(s.drawn).toEqual([
    { pts: trace(top), width: 1, stepIndex: 0, strokeIndex: 0, grade: 'match', level: 1 },
    { pts: shifted(bottom, 0.035), width: 3, stepIndex: 0, strokeIndex: 1, grade: 'near', level: 1 },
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

test('đã xong thì vẽ thêm ở mức nào, Tiếp hay Xong cũng không đổi gì', () => {
  for (const level of [1, 2, 3, 4] as const) {
    const s = setLevel(complete(), level)

    expect(submitStroke(s, trace(top))).toBe(s)
    expect(skipStep(s)).toBe(s)
    expect(finish(s)).toBe(s)
  }
})

test('mức 4 ghi nét không chấm, không dời con trỏ, không tự kết thúc', () => {
  let s = createSession(steps, 4)
  for (let i = 0; i < 6; i++) s = submitStroke(s, trace(top), 2)

  expect(s.drawn).toHaveLength(6)
  expect(s.drawn[0]).toEqual({ pts: trace(top), width: 2, stepIndex: -1, strokeIndex: -1, grade: null, level: 4 })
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

test('vẽ, Tiếp, Hoàn tác: chỉ lùi cái Tiếp, không mất nét', () => {
  const drawn = draw(createSession(steps, 1), top)
  const s = undo(skipStep(drawn))

  expect(s).toEqual(drawn)
})

test('bỏ qua hết rồi Hoàn tác thì lùi từng bước một', () => {
  const skipped = skipStep(skipStep(skipStep(createSession(steps, 1))))

  const one = undo(skipped)
  expect(cursor(one)).toEqual([2, 0, false])
  expect(undo(undo(one))).toEqual(createSession(steps, 1))
})

test('Hoàn tác cái Xong lúc chưa vẽ gì', () => {
  const fresh = createSession(steps, 4)

  expect(undo(finish(fresh))).toEqual(fresh)
})

test('hoàn tác sau khi đã xong đưa về bước cuối', () => {
  const s = undo(complete())

  expect(cursor(s)).toEqual([2, 0, false])
  expect(currentTarget(s)).toBe(slant)
  expect(s.drawn).toHaveLength(3)
})

test('không có gì để hoàn tác thì giữ nguyên trạng thái', () => {
  const s = createSession(steps, 1)

  expect(undo(s)).toBe(s)
})

test('hoàn tác nét tự vẽ chỉ bỏ nét, không dời con trỏ', () => {
  const guided = draw(createSession(steps, 1), top, bottom)
  const s = undo(submitStroke(setLevel(guided, 4), scribble))

  expect(s.drawn).toEqual(guided.drawn)
  expect(cursor(s)).toEqual([1, 0, false])
})

test('hoàn tác sau Xong ở mức 4 giữ nguyên nét và vẽ tiếp được', () => {
  const drawn = submitStroke(createSession(steps, 4), scribble)
  const s = undo(finish(drawn))

  expect(s).toEqual(drawn)
  expect(submitStroke(s, scribble).drawn).toHaveLength(2)
})

test('đổi mức không phải là việc để hoàn tác và không đụng lịch sử', () => {
  const drawn = draw(createSession(steps, 1), top)
  const switched = setLevel(drawn, 4)

  expect(switched.history).toBe(drawn.history)
  expect(undo(switched)).toEqual(createSession(steps, 4))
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

test('Vẽ lại khi không có chỗ nào để quay về thì giữ nguyên trạng thái', () => {
  const fresh = createSession(steps, 1)
  const freeOnly = setLevel(submitStroke(createSession(steps, 4), scribble), 1)
  const finished = finish(fresh)

  expect(restartStep(fresh)).toBe(fresh)
  expect(restartStep(freeOnly)).toBe(freeOnly)
  expect(restartStep(finished)).toBe(finished)
})

test('Vẽ lại ở mức 4 không làm gì', () => {
  const s = setLevel(draw(createSession(steps, 1), top), 4)

  expect(restartStep(s)).toBe(s)
})

test('Vẽ lại sau khi bỏ qua thì quay về bước vừa bỏ qua, không xóa bước xa hơn', () => {
  const skipped = skipStep(draw(createSession(steps, 1), top, bottom))
  const s = restartStep(skipped)

  expect(cursor(s)).toEqual([1, 0, false])
  expect(s.drawn).toEqual(skipped.drawn)
  expect(undo(s)).toEqual(skipped)
})

test('Vẽ lại sau khi bỏ qua bước cuối thì quay lại chính bước cuối', () => {
  const skipped = skipStep(draw(createSession(steps, 1), top, bottom, middle))
  const s = restartStep(skipped)

  expect(cursor(s)).toEqual([2, 0, false])
  expect(s.drawn).toEqual(skipped.drawn)
  expect(undo(s)).toEqual(skipped)
})

test('vẽ, Vẽ lại, Hoàn tác: nét bị xóa trở về đúng chỗ, xen giữa nét tự vẽ', () => {
  let drawn = draw(createSession(steps, 1), top)
  drawn = setLevel(submitStroke(setLevel(drawn, 4), scribble), 1)
  drawn = draw(drawn, bottom)
  const restarted = restartStep(setLevel(submitStroke(setLevel(drawn, 4), scribble), 1))

  // Step 0 was just completed, so it is the one drawn again.
  expect(places(restarted)).toEqual([
    [-1, -1],
    [-1, -1],
  ])
  const before = setLevel(submitStroke(setLevel(drawn, 4), scribble), 1)
  expect(undo(restarted)).toEqual(before)
})

test('nét tự vẽ, đổi về mức 1, Vẽ lại, Hoàn tác', () => {
  let before = draw(createSession(steps, 1), top)
  before = setLevel(submitStroke(setLevel(before, 4), scribble), 1)
  const restarted = restartStep(before)

  expect(places(restarted)).toEqual([[-1, -1]])
  expect(cursor(restarted)).toEqual([0, 0, false])
  expect(undo(restarted)).toEqual(before)
  // Undoing on from there takes the free stroke first, then the guided one.
  expect(places(undo(undo(restarted)))).toEqual([[0, 0]])
  expect(undo(undo(undo(restarted)))).toEqual(createSession(steps, 1))
})

test('Vẽ lại từ lúc đã xong rồi Hoàn tác thì lại là đã xong', () => {
  const done = complete()

  expect(undo(restartStep(done))).toEqual(done)
})

test('Xong kết thúc buổi vẽ và giữ nguyên nét', () => {
  const before = submitStroke(createSession(steps, 4), scribble)
  const s = finish(before)

  expect(s.done).toBe(true)
  expect(s.drawn).toBe(before.drawn)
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

/** A small seeded generator (mulberry32), so that a failure can be run again. */
function random(seed: number) {
  return (n: number) => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
}

// The level is left out: changing it is not something to undo.
const state = ({ level: _, ...rest }: Session) => JSON.stringify(rest)

function checkInvariants(s: Session) {
  expect(s.stepIndex).toBeGreaterThanOrEqual(0)
  expect(s.stepIndex).toBeLessThan(steps.length)
  expect(s.strokeIndex).toBeGreaterThanOrEqual(0)
  expect(s.strokeIndex).toBeLessThan(steps[s.stepIndex].strokes.length)

  const guided = s.drawn.filter((d) => d.stepIndex >= 0)
  expect(new Set(guided.map((d) => `${d.stepIndex}.${d.strokeIndex}`)).size).toBe(guided.length)
  expect(guided.every((d) => d.stepIndex <= s.stepIndex)).toBe(true)
  // Unless the last step has been passed, the current step holds exactly the strokes before the cursor.
  if (!s.done || s.history.at(-1)?.kind === 'finish') {
    const here = guided.filter((d) => d.stepIndex === s.stepIndex).map((d) => d.strokeIndex)
    expect(here).toEqual([...Array(s.strokeIndex).keys()])
  }
}

test('chuỗi thao tác ngẫu nhiên: con trỏ trong tầm, mỗi Hoàn tác trả lại đúng trạng thái trước', () => {
  const actions: ((s: Session, pick: (n: number) => number) => Session)[] = [
    (s) => submitStroke(s, trace(currentTarget(s) ?? top)),
    (s) => submitStroke(s, trace(currentTarget(s) ?? top)),
    (s) => submitStroke(s, scribble),
    (s) => submitStroke(s, [{ x: 0.5, y: 0.5 }]),
    skipStep,
    finish,
    restartStep,
    undo,
    undo,
    (s, pick) => setLevel(s, ([1, 2, 3, 4] as const)[pick(4)]),
  ]

  for (let seed = 1; seed <= 200; seed++) {
    const pick = random(seed)
    let s = createSession(steps, 1)
    const earlier: string[] = []

    for (let i = 0; i < 60; i++) {
      const action = actions[pick(actions.length)]
      const next: Session = action(s, pick)

      if (action === undo) {
        expect(state(next)).toBe(earlier.pop() ?? state(s))
      } else if (state(next) !== state(s)) {
        earlier.push(state(s))
      }
      // Saved and restored now and then, as the app does.
      s = pick(5) === 0 ? JSON.parse(JSON.stringify(next)) : next
      expect(s.history).toHaveLength(earlier.length)
      checkInvariants(s)
    }

    while (s.history.length > 0) {
      s = undo(s)
      expect(state(s)).toBe(earlier.pop())
    }
    expect(state(s)).toBe(state(createSession(steps, 1)))
  }
})

test('takeUp giữ chỗ cũ, đặt nét sớm lên trên, và hoàn tác chúng trước', () => {
  const saved = submitStroke(createSession(steps, 1), trace(top))
  const early = skipStep(submitStroke(createSession(steps, 2), trace(top)))
  const whole = takeUp(saved, early)
  expect(whole.drawn).toEqual([...saved.drawn, ...early.drawn])
  expect(cursor(whole)).toEqual(cursor(saved))
  expect(undo(whole)).toEqual(saved)
})

test('sameLevelThroughout chỉ xét nét được đo', () => {
  const one = submitStroke(createSession(steps, 1), trace(top))
  expect(sameLevelThroughout(one)).toBe(true)
  expect(sameLevelThroughout(setLevel(one, 2))).toBe(false)
  const free = submitStroke(setLevel(one, 4), trace(top))
  expect(sameLevelThroughout(setLevel(free, 1))).toBe(true)
})
