import { curve, ellipse, line, poly } from '../../src/content/shapes'
import type { Pt, Stroke } from '../../src/content/types'
import { samplePath } from '../../src/geometry/path'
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
import { OPEN_SHARE } from '../../src/guide/target'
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
  { x: 0.85, y: 0.9 },
  { x: 1.3, y: 0.95 },
]
const draw = (s: Session, ...strokes: Stroke[]) =>
  strokes.reduce((acc, k) => submitStroke(acc, trace(k)), s)
const complete = () => draw(createSession(steps, 1), top, bottom, middle, slant)
/** The part of a stroke between two shares of its length. */
const part = (s: Stroke, from: number, to: number): Pt[] => {
  const all = samplePath(s, 201)
  return all.slice(Math.round(from * 200), Math.round(to * 200) + 1)
}
const mark: Pt[] = [
  { x: 1, y: 0.9 },
  { x: 1.02, y: 0.9 },
]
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

test('Vẽ lại ở đầu một bước chưa có gì thì không làm gì, kể cả khi vừa vẽ xong hay bỏ qua bước trước', () => {
  const drawn = draw(createSession(steps, 1), top, bottom)
  const skipped = skipStep(createSession(steps, 1))
  const free = setLevel(submitStroke(setLevel(drawn, 4), scribble), 1)

  for (const s of [drawn, skipped, free]) expect(restartStep(s)).toBe(s)
})

test('Vẽ lại bước vừa xong khi nó còn trên màn hình: xóa cả nét lỡ vẽ cho bước sau', () => {
  const s = draw(createSession([steps[0], steps[0]], 1), top, bottom, top)
  const restarted = restartStep(s, 0)

  expect(restarted.drawn).toEqual([])
  expect(cursor(restarted)).toEqual([0, 0, false])
  expect(undo(restarted)).toEqual(s)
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
  const restarted = restartStep(setLevel(submitStroke(setLevel(drawn, 4), scribble), 1), 0)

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

  expect(s.drawn.filter((d) => d.aside).every((d) => d.grade === null)).toBe(true)
  const guided = s.drawn.filter((d) => d.stepIndex >= 0 && !d.aside)
  expect(guided.every((d) => d.stepIndex <= s.stepIndex)).toBe(true)
  // A target is graded once, by its last piece.
  guided.forEach((d, i) => {
    const later = guided.slice(i + 1)
    const more = later.some((o) => o.stepIndex === d.stepIndex && o.strokeIndex === d.strokeIndex)
    if (more) expect(d.grade).toBeNull()
  })
  // Unless the last step has been passed, what is done in the current step lies before the cursor.
  if (!s.done || s.history.at(-1)?.kind === 'finish') {
    const here = guided.filter((d) => d.stepIndex === s.stepIndex)
    const done = here.filter((d) => d.grade !== null).map((d) => d.strokeIndex)
    expect(done).toEqual([...Array(s.strokeIndex).keys()])
    expect(here.filter((d) => d.grade === null).every((d) => d.strokeIndex <= s.strokeIndex)).toBe(true)
  }
}

test('chuỗi thao tác ngẫu nhiên: con trỏ trong tầm, mỗi Hoàn tác trả lại đúng trạng thái trước', () => {
  const actions: ((s: Session, pick: (n: number) => number) => Session)[] = [
    (s) => submitStroke(s, trace(currentTarget(s) ?? top)),
    (s) => submitStroke(s, trace(currentTarget(s) ?? top)),
    (s) => submitStroke(s, scribble),
    (s) => submitStroke(s, mark),
    (s) => submitStroke(s, part(currentTarget(s) ?? top, 0, 0.4)),
    (s) => submitStroke(s, [{ x: 0.5, y: 0.5 }]),
    skipStep,
    finish,
    (s) => restartStep(s),
    (s) => restartStep(s, Math.max(0, s.stepIndex - 1)),
    undo,
    undo,
    (s, pick) => setLevel(s, ([1, 2, 3, 4] as const)[pick(4)]),
  ]

  for (let seed = 1; seed <= 100; seed++) {
    const pick = random(seed)
    let s = createSession(steps, 1)
    const earlier: string[] = []

    for (let i = 0; i < 60; i++) {
      // As when a stored drawing comes late: what was drawn meanwhile goes on top, each stroke undone by itself.
      if (!s.done && pick(20) === 0) {
        let early = createSession(steps, ([1, 2, 3, 4] as const)[pick(4)])
        for (let k = pick(6); k > 0; k--) early = actions[pick(7)](early, pick)
        for (let k = 0; k < early.drawn.length; k++) {
          earlier.push(state(takeUp(s, { ...early, drawn: early.drawn.slice(0, k) })))
        }
        s = takeUp(s, early)
        expect(s.history).toHaveLength(earlier.length)
        checkInvariants(s)
      }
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
  // Takes about two seconds, and more on a busy computer.
}, 30_000)

test('takeUp giữ chỗ cũ, đặt nét sớm lên trên, và hoàn tác chúng trước', () => {
  const saved = submitStroke(createSession(steps, 1), trace(top))
  const early = skipStep(submitStroke(createSession(steps, 2), trace(top)))
  const whole = takeUp(saved, early)
  expect(whole.drawn).toEqual([...saved.drawn, { ...early.drawn[0], grade: null, aside: true }])
  expect(cursor(whole)).toEqual(cursor(saved))
  expect(undo(whole)).toEqual(saved)
})

test('takeUp: nét sớm của nét đích khác không được đo, không tính là mẩu, vẫn giữ màu nét dựng', () => {
  // For a target already done: still counted once.
  const past = takeUp(draw(createSession(steps, 1), top), draw(createSession(steps, 1), top))
  expect(summary(past)).toEqual({ total: 1, ok: 1 })

  // For a target still to come: a small mark must not finish it when its turn comes.
  const ahead = takeUp(createSession(steps, 1), draw(skipStep(createSession(steps, 1)), middle))
  const there = draw(ahead, top, bottom)
  expect(cursor(there)).toEqual([1, 0, false])
  expect(cursor(submitStroke(there, mark))).toEqual([1, 0, false])

  const light = takeUp(createSession(steps, 1), draw(createSession([{ ...steps[0], strokes: [top, bottom] }], 1), top, bottom))
  expect(cursor(light)).toEqual([1, 0, false])
  const faint = takeUp(draw(createSession(steps, 1), top, bottom), draw(createSession(steps, 1), top, bottom))
  expect(faint.drawn.map((d) => isConstruction(faint, d))).toEqual([false, true, false, true])
})

test('sameLevelThroughout chỉ xét nét được đo', () => {
  const one = submitStroke(createSession(steps, 1), trace(top))
  expect(sameLevelThroughout(one)).toBe(true)
  expect(sameLevelThroughout(setLevel(one, 2))).toBe(false)
  const free = submitStroke(setLevel(one, 4), trace(top))
  expect(sameLevelThroughout(setLevel(free, 1))).toBe(true)
})

describe('một nét đích vẽ bằng nhiều nét', () => {
  // As the bus box: twice as wide as high.
  const box = poly([[0.1, 0.2], [1.1, 0.2], [1.1, 0.6], [0.1, 0.6], [0.1, 0.2]], { construction: true })
  const circle = ellipse(0.6, 0.5, 0.2, 0.2)
  const two: GuideStep[] = [
    { hint: 'một', strokes: [box] },
    { hint: 'hai', strokes: [circle, slant] },
  ]
  const side = (i: number): Pt[] => [box.pts[i], box.pts[i + 1]]
  const start = (level: 1 | 2 | 3 = 1) => createSession(two, level)
  const atCircle = () => skipStep(start())
  const submit = (s: Session, ...pieces: Pt[][]) => pieces.reduce((acc, p) => submitStroke(acc, p), s)
  const grades = (s: Session) => s.drawn.map((d) => d.grade)

  test('hộp kẻ từng cạnh, bắt đầu từ cạnh nào: cả bốn cạnh đều thuộc cái hộp', () => {
    for (const level of [1, 2, 3] as const) {
      for (const order of [[0, 1, 2, 3], [0, 2, 1, 3], [3, 2, 1, 0], [1, 3, 0, 2]]) {
        const three = submit(start(level), ...order.slice(0, 3).map(side))
        expect(cursor(three)).toEqual([0, 0, false])
        expect(currentTarget(three)).toBe(box)
        const s = submit(three, side(order[3]))
        expect(cursor(s)).toEqual([1, 0, false])
        expect(places(s)).toEqual([[0, 0], [0, 0], [0, 0], [0, 0]])
        expect(s.drawn.every((d) => isConstruction(s, d))).toBe(true)
      }
    }
  })

  test('ba cạnh rồi Tiếp thì sang bước', () => {
    const s = skipStep(submit(start(), side(0), side(1), side(2)))
    expect(cursor(s)).toEqual([1, 0, false])
    expect(summary(s).total).toBe(0)
  })

  test('ba cạnh trong một nét chưa phải là vòng khép', () => {
    expect(cursor(submit(start(), box.pts.slice(0, 4)))).toEqual([0, 0, false])
  })

  test('vòng tròn 65% rồi 35%: cả hai thuộc vòng tròn', () => {
    const most = submit(atCircle(), part(circle, 0, 0.65))
    expect(cursor(most)).toEqual([1, 0, false])
    const s = submit(most, part(circle, 0.65, 1))
    expect(cursor(s)).toEqual([1, 1, false])
    expect(places(s)).toEqual([[1, 0], [1, 0]])
  })

  test('hộp khép kín vẽ một nét, nhỏ hơn mẫu, thì xong', () => {
    const small = box.pts.map((p) => ({ x: 0.6 + (p.x - 0.6) * 0.75, y: 0.4 + (p.y - 0.4) * 0.75 }))
    expect(cursor(submit(start(), small))).toEqual([1, 0, false])
    // Also when a stray mark came first.
    expect(cursor(submit(start(), mark, small))).toEqual([1, 0, false])
  })

  test('một vòng hở chút ít thì xong', () => {
    expect(cursor(submit(atCircle(), part(circle, 0, 0.88)))).toEqual([1, 1, false])
  })

  test('một vệt khép kín ngắn không làm xong nét đích', () => {
    const squiggle = ellipse(0.6, 0.5, 0.03, 0.03).pts
    const s = submit(atCircle(), squiggle)
    expect(s.drawn).toHaveLength(1)
    expect(cursor(s)).toEqual([1, 0, false])
  })

  test('vòng tròn hai cung là một nét', () => {
    const half = submit(atCircle(), part(circle, 0, 0.5))
    expect(cursor(half)).toEqual([1, 0, false])
    const s = submit(half, part(circle, 0.5, 1))
    expect(cursor(s)).toEqual([1, 1, false])
    expect(places(s)).toEqual([[1, 0], [1, 0]])
  })

  test('nét hở: đủ OPEN_SHARE chiều dài, đo theo đường cong, thì xong, thiếu một chút thì chưa', () => {
    const bow = curve([[0.2, 0.5], [0.5, 0.1], [0.8, 0.5]])
    for (const target of [top, bow]) {
      const s = createSession([{ hint: 'x', strokes: [target, slant] }], 1)
      expect(submit(s, part(target, 0, OPEN_SHARE - 0.01)).strokeIndex).toBe(0)
      expect(submit(s, part(target, 0, OPEN_SHARE + 0.01)).strokeIndex).toBe(1)
    }
  })

  test('một nét liền vẫn xong ngay', () => {
    expect(cursor(submit(start(), trace(box)))).toEqual([1, 0, false])
  })

  test('một vệt lỡ tay rồi nét thật: vệt không tiêu mất nét đích', () => {
    const strayed = submit(atCircle(), mark)
    expect(cursor(strayed)).toEqual([1, 0, false])
    const s = submit(strayed, trace(circle))
    expect(cursor(s)).toEqual([1, 1, false])
    expect(summary(s)).toEqual({ total: 1, ok: 1 })
  })

  test('mẩu ngắn có chủ ý của nét đích dài được giữ', () => {
    expect(submit(start(), [{ x: 0.1, y: 0.2 }, { x: 0.1 + MIN_STROKE * 1.01, y: 0.2 }]).drawn).toHaveLength(1)
  })

  test('mỗi mẩu là một lần Hoàn tác, qua cả đổi mức, Tiếp và Vẽ lại', () => {
    const one = submit(start(), side(0))
    const free = submitStroke(setLevel(one, 4), scribble)
    const back = submit(setLevel(free, 2), side(1))
    const skipped = skipStep(back)
    const restarted = restartStep(skipped, 0)
    expect(places(restarted)).toEqual([[-1, -1]])
    expect(cursor(restarted)).toEqual([0, 0, false])

    expect(undo(restarted)).toEqual(skipped)
    expect(undo(skipped)).toEqual(back)
    expect(undo(back)).toEqual(setLevel(free, 2))
    expect(undo(undo(back))).toEqual(setLevel(one, 2))
    expect(undo(one)).toEqual(start())
  })

  test('Hoàn tác mẩu vừa làm xong nét đích thì trở lại nét đích đó, còn các mẩu trước', () => {
    const most = submit(start(), side(0), side(1), side(2))
    expect(undo(submit(most, side(3)))).toEqual(most)
  })

  test('nét tự vẽ không cộng vào nét đích', () => {
    const s = submitStroke(setLevel(submit(start(), side(0)), 4), trace(box))
    expect(cursor(submit(setLevel(s, 1), side(1)))).toEqual([0, 0, false])
  })

  test('Tiếp khi nét đích dở: đi tiếp, giữ mẩu đã vẽ, đo như nét bỏ qua', () => {
    const s = skipStep(submit(start(), side(0)))
    expect(cursor(s)).toEqual([1, 0, false])
    expect(places(s)).toEqual([[0, 0]])
    expect(summary(s)).toEqual({ total: 0, ok: 0 })
  })

  test('mở lại giữa chừng một nét đích thì các mẩu cộng tiếp', () => {
    const back: Session = JSON.parse(JSON.stringify(submit(start(), side(0), side(1))))
    expect(cursor(submit(back, side(2), side(3)))).toEqual([1, 0, false])
  })

  test('buổi vẽ lưu trước đây, mỗi nét một đích dù ngắn, vẫn đi tiếp và hoàn tác được', () => {
    const old: Session = {
      ...start(),
      stepIndex: 1,
      drawn: [{ pts: side(0), width: 1, stepIndex: 0, strokeIndex: 0, grade: 'off', level: 1 }],
      history: [{ kind: 'stroke', stepIndex: 0, strokeIndex: 0, done: false }],
    }
    const s = submit(old, part(circle, 0, 0.5), part(circle, 0.5, 1))
    expect(cursor(s)).toEqual([1, 1, false])
    expect(summary(s)).toEqual({ total: 2, ok: 1 })
    expect(undo(undo(s))).toEqual(old)
    expect(undo(old)).toEqual(start())
  })

  test('các mẩu được đo chung, không kể thứ tự và chiều', () => {
    const quarter = (i: number) => part(circle, i / 4, (i + 1) / 4)
    const s = submit(atCircle(), quarter(2).reverse(), quarter(0), quarter(3), quarter(1).reverse())
    expect(grades(s)).toEqual([null, null, null, 'match'])
    expect(summary(s)).toEqual({ total: 1, ok: 1 })
    const far = quarter(1).map((p) => ({ x: p.x + 0.5, y: p.y + 0.3 }))
    expect(summary(submit(atCircle(), quarter(0), far, far, far)).ok).toBe(0)
  })

  test('các mẩu của một nét đích vẽ ở hai mức thì không tính là cùng mức', () => {
    const half = submit(start(2), side(0), side(1))
    expect(sameLevelThroughout(submit(setLevel(half, 1), side(2), side(3)))).toBe(false)
    // Left partial, it is as good as skipped.
    expect(sameLevelThroughout(submit(skipStep(setLevel(half, 1)), trace(circle)))).toBe(true)
  })

  test('takeUp: nét sớm cho đúng nét đích đang dở thì cộng vào đó', () => {
    const saved = submit(start(2), side(0))
    const early = submit(start(), side(1), side(2), side(3))
    const whole = takeUp(saved, early)
    expect(cursor(whole)).toEqual([1, 0, false])
    expect(whole.level).toBe(2)
    expect(whole.drawn.map((d) => d.pts)).toEqual([side(0), side(1), side(2), side(3)])
    expect(undo(undo(undo(whole)))).toEqual(saved)
  })
})
