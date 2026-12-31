import { render, screen } from '@testing-library/preact'
import { App } from '../../src/app'
import { allObjects, allScenes, getObject } from '../../src/content'
import type { Step } from '../../src/content/types'
import { sceneGuide } from '../../src/scene/compose'

afterEach(() => vi.restoreAllMocks())

/** Counts what reaches each canvas: lines, and the outlines of slots. */
function countMarks() {
  const marks = new Map<HTMLCanvasElement, { lines: number; outlines: number }>()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const count = { lines: 0, outlines: 0 }
    marks.set(this, count)
    const nothing = () => {}
    return {
      save: nothing, restore: nothing, beginPath: nothing, moveTo: nothing, lineTo: nothing, setLineDash: nothing,
      stroke: () => count.lines++,
      strokeRect: () => count.outlines++,
    } as unknown as CanvasRenderingContext2D
  } as unknown as HTMLCanvasElement['getContext'])
  return (root: Element) => [...root.querySelectorAll('canvas')].map((c) => marks.get(c))
}

const lines = (steps: Step[], construction: boolean) =>
  steps.flatMap((s) => s.strokes).filter((s) => construction || !s.construction).length

test.each(['#/review', '#/review?x=1'])('%s hiện mọi món theo từng bước và mọi cảnh', (hash) => {
  window.location.hash = hash
  render(<App />)

  for (const { name } of [...allObjects, ...allScenes]) {
    expect(screen.getByRole('heading', { name: `${name.vi} · ${name.en}` })).toBeTruthy()
  }
  for (const step of allObjects.flatMap((o) => o.steps)) {
    expect(screen.getAllByText(step.hint, { exact: false }).length).toBeGreaterThan(0)
  }
  // One picture per step, plus the finished one; one per scene.
  const pictures = allObjects.reduce((n, o) => n + o.steps.length + 1, allScenes.length)
  expect(document.querySelectorAll('canvas').length).toBe(pictures)
})

test('hình thứ n vẽ các bước 1..n có nét dựng; hình cuối không có nét dựng; cảnh có viền ô', () => {
  const marksIn = countMarks()
  window.location.hash = '#/review'
  const { container } = render(<App />)

  for (const o of allObjects) {
    const expected = [
      ...o.steps.map((_, i) => lines(o.steps.slice(0, i + 1), true)),
      lines(o.steps, false),
    ].map((n) => ({ lines: n, outlines: 0 }))
    expect(marksIn(container.querySelector(`#${o.id}`)!), o.id).toEqual(expected)
  }
  for (const s of allScenes) {
    expect(marksIn(container.querySelector(`#${s.id}`)!)).toEqual([
      { lines: lines(sceneGuide(s, {}, getObject), false), outlines: s.slots.length },
    ])
  }
})
