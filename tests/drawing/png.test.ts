import { drawingPng } from '../../src/drawing/png'

type Canvas = { width: number; height: number }
let filled: { style: string; box: number[]; canvas: Canvas; before: number }[]
let points: { x: number; y: number }[]
let made: { canvas: Canvas; type?: string }[]
let sources: HTMLCanvasElement[]

beforeEach(() => {
  filled = []
  points = []
  made = []
  sources = []
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    const at = (x: number, y: number) => void points.push({ x, y })
    return {
      canvas: this,
      fillStyle: '',
      fillRect(...box: number[]) {
        const { width, height } = this.canvas
        filled.push({ style: this.fillStyle, box, canvas: { width, height }, before: points.length })
      },
      moveTo: at,
      lineTo: at,
      quadraticCurveTo: (_x: number, _y: number, x: number, y: number) => at(x, y),
      save() {}, restore() {}, beginPath() {}, stroke() {}, setLineDash() {},
    }
  } as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, done, type) {
    sources.push(this)
    made.push({ canvas: { width: this.width, height: this.height }, type })
    done(new Blob(['x'], { type }))
  })
})
afterEach(() => void vi.restoreAllMocks())

const stroke = (...pts: [number, number][]) => ({ pts: pts.map(([x, y]) => ({ x, y })), width: 3 })

test('cạnh dài 2000 điểm ảnh, nền trắng phủ kín trước khi vẽ', async () => {
  const blob = await drawingPng([stroke([0.2, 0.2], [0.8, 0.8])])
  expect(blob?.type).toBe('image/png')
  expect(made).toEqual([{ canvas: { width: 2000, height: 1500 }, type: 'image/png' }])
  expect(filled).toEqual([
    { style: '#fff', box: [0, 0, 2000, 1500], canvas: { width: 2000, height: 1500 }, before: 0 },
  ])
  expect(points.length).toBeGreaterThan(0)
})

test('nét ngoài khung vẽ nằm trọn trong ảnh, cạnh dài vẫn là 2000', async () => {
  await drawingPng([stroke([0.2, -0.5], [1.4, 0.5], [0.8, 1.6])])
  const { width, height } = made[0].canvas
  expect(height).toBe(2000)
  expect(width).toBeLessThan(2000)
  expect(points).toHaveLength(3)
  for (const { x, y } of points) {
    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(width)
    expect(y).toBeGreaterThan(0)
    expect(y).toBeLessThan(height)
  }
})

test.each(['được', 'không được'])('tạo ảnh %s thì cũng trả lại bộ nhớ của canvas', async (how) => {
  if (how === 'không được') {
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation(function (this: HTMLCanvasElement, done) {
      sources.push(this)
      done(null)
    })
  }
  await drawingPng([stroke([0.2, 0.2], [0.8, 0.8])])
  expect(sources.map(({ width, height }) => [width, height])).toEqual([[0, 0]])
})
