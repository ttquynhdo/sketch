import { watchForUpdates } from '../src/updates'

let visibility: DocumentVisibilityState
let stop: () => void = () => {}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
async function become(state: DocumentVisibilityState) {
  visibility = state
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
}
const workers = (getRegistration: () => unknown) =>
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration } })

beforeEach(() => {
  visibility = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
})

afterEach(() => {
  stop()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('chỉ khi app hiện trở lại mới hỏi xem có bản mới', async () => {
  const update = vi.fn().mockResolvedValue(undefined)
  workers(async () => ({ update }))
  stop = watchForUpdates()
  await become('hidden')
  expect(update).not.toHaveBeenCalled()
  await become('visible')
  expect(update).toHaveBeenCalledTimes(1)
})

// Vitest fails a run in which an error goes unhandled.
test.each([
  ['không có mạng', () => workers(async () => ({ update: () => Promise.reject(new TypeError('offline')) }))],
  ['chưa đăng ký', () => workers(async () => undefined)],
  ['không đọc được đăng ký', () => workers(() => Promise.reject(new Error('x')))],
  ['bị chặn', () => workers(() => { throw new Error('x') })],
  ['trình duyệt không có', () => vi.stubGlobal('navigator', {})],
])('%s thì im lặng', async (_, given) => {
  given()
  stop = watchForUpdates()
  await become('visible')
})
