import { allObjects, allScenes, getObject } from '../../src/content'
import { curve, ellipse, line } from '../../src/content/shapes'
import type { Pt, Stroke } from '../../src/content/types'
import { isClosed, pathLength, samplePath } from '../../src/geometry/path'
import { createSession, submitStroke } from '../../src/guide/session'
import { CORNERED_SHARE_MAX, completes } from '../../src/guide/target'
import { objectGuide, sceneGuide } from '../../src/scene/compose'

const after = line([0.1, 0.1], [0.9, 0.1])

/** Whether these strokes, one after the other, finish the target. */
function done(target: Stroke, ...strokes: Pt[][]): boolean {
  const start = createSession([{ hint: 'x', strokes: [target, after] }], 1)
  return strokes.reduce((s, pts) => submitStroke(s, pts), start).strokeIndex > 0
}

const sidesOf = ({ pts }: Stroke): Pt[][] => pts.slice(1).map((p, i) => [pts[i], p])
const without = <T>(list: T[], i: number): T[] => [...list.slice(0, i), ...list.slice(i + 1)]
const scaled = (pts: Pt[], by: number): Pt[] => {
  const [c] = pts
  return pts.map((p) => ({ x: c.x + (p.x - c.x) * by, y: c.y + (p.y - c.y) * by }))
}

const shapes = [
  ...allObjects.map((o) => ({ name: o.id, steps: objectGuide(o) })),
  ...allScenes.map((s) => ({ name: s.id, steps: sceneGuide(s, {}, getObject) })),
].flatMap(({ name, steps }) =>
  steps.flatMap((step, i) =>
    step.strokes.flatMap((target, k) =>
      !target.smooth && target.pts.length > 2 ? [{ name: `${name} ${i + 1}.${k + 1}`, target }] : [],
    ),
  ),
)
const closed = shapes.filter(({ target }) => isClosed(target))

const open = shapes.filter(({ target }) => !isClosed(target))

describe('mọi hình có góc trong kho hình', () => {
  test('có hình để thử, cả trong cảnh', () => {
    expect(closed.length).toBeGreaterThan(5)
    expect(shapes.some(({ name }) => name.startsWith('summer-sea'))).toBe(true)
  })

  test('kẻ từng cạnh: thiếu cạnh nào cũng chưa xong, đủ thì xong', () => {
    const leaks = shapes.filter(({ target }) => {
      const sides = sidesOf(target)
      return sides.some((_, i) => done(target, ...without(sides, i)))
    })
    expect(leaks.map(({ name }) => name)).toEqual([])
    for (const { name, target } of shapes) expect(done(target, ...sidesOf(target)), name).toBe(true)
  })

  test('hình hở: một nét đi hết các cạnh trừ cạnh cuối thì chưa xong, trọn cả hình thì xong', () => {
    expect(open.length).toBeGreaterThan(0)
    const leaks = open.flatMap(({ name, target }) => {
      const first = target.pts.slice(0, -1)
      expect(done(target, target.pts), name).toBe(true)
      return done(target, first) ? [`${name}: ${(pathLength(first) / pathLength(target.pts)).toFixed(3)}`] : []
    })
    expect(leaks).toEqual([])
  })

  test.each(closed)('$name: một nét thiếu một cạnh thì chưa, cả vòng hở chút ít thì xong', ({ target }) => {
    const sides = sidesOf(target)
    const corners = target.pts.slice(0, -1)
    const shortest = Math.min(...sides.map(pathLength))
    corners.forEach((_, i) => {
      // All round from corner i, back to it.
      const round = [...corners.slice(i), ...corners.slice(0, i), corners[i]]
      expect(done(target, round.slice(0, -1)), `bỏ cạnh ${i}`).toBe(false)

      const [a, b] = round.slice(-2)
      const t = (0.25 * shortest) / pathLength([a, b])
      const open = [...round.slice(0, -1), { x: b.x + (a.x - b.x) * t, y: b.y + (a.y - b.y) * t }]
      expect(done(target, open)).toBe(true)
      // Also when it came out smaller.
      expect(done(target, scaled(open, 0.75))).toBe(true)
    })
  })
})

test('cạnh rất ngắn không đòi vẽ gần như trọn vẹn', () => {
  const pts = [[0.1, 0.1], [1.1, 0.1], [1.1, 0.11]].map(([x, y]) => ({ x, y }))
  const target: Stroke = { pts, smooth: false }
  const length = pathLength(pts)
  // In two halves, so that neither is enough as a single stroke.
  const halves = (share: number) => [0, 1].map((): Pt[] => [{ x: 0, y: 0 }, { x: (share * length) / 2, y: 0 }])
  expect(completes(halves(CORNERED_SHARE_MAX + 0.001), target)).toBe(true)
  expect(completes(halves(CORNERED_SHARE_MAX - 0.001), target)).toBe(false)
})

test('hình hở có góc: một nét liền từ 0,7 thì xong, nhiều mẩu thì phải gần đủ', () => {
  const door: Stroke = {
    pts: [[0.3, 0.8], [0.3, 0.3], [0.5, 0.3], [0.5, 0.8]].map(([x, y]) => ({ x, y })),
    smooth: false,
  }
  const all = samplePath(door, 101)
  expect(done(door, all.slice(0, 72))).toBe(true)
  expect(done(door, all.slice(0, 69))).toBe(false)
  expect(done(door, all.slice(0, 41), all.slice(40, 81))).toBe(false)
})

test('nét cong giữ các mức cũ', () => {
  const part = (s: Stroke, from: number, to: number) => samplePath(s, 101).slice(from, to + 1)
  const bow = curve([[0.2, 0.5], [0.5, 0.1], [0.8, 0.5]])
  expect(done(bow, part(bow, 0, 30), part(bow, 30, 61))).toBe(true)
  expect(done(bow, part(bow, 0, 30), part(bow, 30, 59))).toBe(false)
  expect(done(bow, part(bow, 0, 61))).toBe(true)
  const circle = ellipse(0.6, 0.5, 0.2, 0.2)
  expect(done(circle, part(circle, 0, 50), part(circle, 50, 91))).toBe(true)
  expect(done(circle, part(circle, 0, 50), part(circle, 50, 89))).toBe(false)
  // One stroke, with a gap of about 0.14 and 0.17 of its length.
  expect(done(circle, part(circle, 0, 88))).toBe(true)
  expect(done(circle, part(circle, 0, 84))).toBe(false)
})
