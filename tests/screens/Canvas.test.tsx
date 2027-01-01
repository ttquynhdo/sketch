import { render } from '@testing-library/preact'
import { Canvas } from '../../src/screens/Canvas'

let resized: Set<() => void>

beforeEach(() => {
  resized = new Set()
  vi.stubGlobal('devicePixelRatio', 2)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private callback: () => void) {}
      observe = () => void resized.add(this.callback)
      disconnect = () => void resized.delete(this.callback)
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(200)
  vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(150)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const sizeOf = (canvas: HTMLCanvasElement) => [canvas.width, canvas.height]

test('bỏ hình đi thì trả lại bộ nhớ và không vẽ nữa; đổi hình hay đặt lại thì vẽ được', () => {
  const first = vi.fn()
  const second = vi.fn()
  const view = render(<Canvas paint={first} />)
  const canvas = view.container.querySelector('canvas')!
  expect(sizeOf(canvas)).toEqual([400, 300])
  view.rerender(<Canvas paint={second} />)
  expect(sizeOf(canvas)).toEqual([400, 300])
  expect(second).toHaveBeenCalledTimes(1)

  view.unmount()
  expect(sizeOf(canvas)).toEqual([0, 0])
  expect(resized.size).toBe(0)
  expect(first).toHaveBeenCalledTimes(1)
  expect(second).toHaveBeenCalledTimes(1)

  const again = render(<Canvas paint={first} />).container.querySelector('canvas')!
  expect(sizeOf(again)).toEqual([400, 300])
  expect(first).toHaveBeenCalledTimes(2)
})
