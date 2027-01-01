import 'fake-indexeddb/auto'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { App } from '../src/app'
import { getObject } from '../src/content'
import type { Pt } from '../src/content/types'
import { objectGuide } from '../src/scene/compose'

const SCALE = 600

/** Unlike a browser, happy-dom also tells of addresses put in place by `replaceState`. */
function quietReplaceState(): () => void {
  const replaced = new Set<string>()
  const real = window.history.replaceState
  vi.spyOn(window.history, 'replaceState').mockImplementation(function (this: History, ...args) {
    real.apply(this, args)
    replaced.add(window.location.href)
  })
  const drop = (e: HashChangeEvent) => {
    if (replaced.delete(e.newURL)) e.stopImmediatePropagation()
  }
  window.addEventListener('hashchange', drop)
  return () => window.removeEventListener('hashchange', drop)
}
let restore: () => void

beforeEach(() => {
  window.location.hash = ''
  restore = quietReplaceState()
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0, top: 0, width: 800, height: SCALE,
  } as DOMRect)
})
afterEach(() => {
  restore()
  vi.restoreAllMocks()
})

/** Follows a link as the browser would: of several, the last, as the large picture lies over the gallery. */
async function follow(name: string | RegExp) {
  const href = (await screen.findAllByRole('link', { name })).at(-1)!.getAttribute('href')!
  await act(async () => void (window.location.hash = href))
}

async function draw(pts: Pt[]) {
  await act(async () => {
    const fire = (type: string, p: Pt) =>
      document.querySelector('canvas.paper')!.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1, pointerType: 'pen', bubbles: true, clientX: p.x * SCALE, clientY: p.y * SCALE,
        }),
      )
    fire('pointerdown', pts[0])
    for (const p of pts.slice(1)) fire('pointermove', p)
    fire('pointerup', pts.at(-1)!)
  })
}

test('từ trang đầu: tìm một món, vẽ xong, thấy nó trong bộ sưu tập, rồi về trang đầu', async () => {
  render(<App />)
  await follow(/I have an idea/)
  fireEvent.input(await screen.findByRole('searchbox'), { target: { value: 'mat troi' } })
  await follow('sun · mặt trời')

  await screen.findByText('Sketch 1 of 1')
  for (const step of objectGuide(getObject('sun')!)) for (const s of step.strokes) await draw(s.pts)
  await screen.findByText('Saved in My drawings')

  await follow('Back to Home')
  await follow('My drawings')
  await screen.findByRole('heading', { name: 'My drawings' })
  await follow('sun · mặt trời')
  expect(await screen.findByRole('button', { name: 'Save image' })).toBeTruthy()
  await follow('Back')
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Save image' })).toBeNull())
  // Finished, so not among the unfinished ones.
  expect(screen.queryByRole('heading', { name: 'Keep drawing' })).toBeNull()

  await follow('Back')
  expect(await screen.findByRole('heading', { name: 'Ease into a little peace.' })).toBeTruthy()
  expect(await screen.findByRole('link', { name: 'My drawings' })).toBeTruthy()
})
