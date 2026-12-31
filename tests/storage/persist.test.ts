import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { createSession, finish, submitStroke } from '../../src/guide/session'
import type { InProgress } from '../../src/storage/db'

let db: typeof import('../../src/storage/db').db
let unfinished: typeof import('../../src/storage/unfinished')

const persist = vi.fn<() => Promise<boolean>>()
const storage = (value: unknown) =>
  Object.defineProperty(navigator, 'storage', { value, configurable: true })
const original = Object.getOwnPropertyDescriptor(navigator, 'storage')

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  persist.mockReset().mockResolvedValue(true)
  storage({ persist })
  // As if the app had just been opened.
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  unfinished = await import('../../src/storage/unfinished')
})

afterEach(() => {
  if (original) Object.defineProperty(navigator, 'storage', original)
  else delete (navigator as { storage?: unknown }).storage
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pts = [{ x: 0.5, y: 0.5 }]
const session = submitStroke(createSession([], 4), pts)
const begun: InProgress = { id: 'x', route: '/draw/object/sun', session }
const finished: InProgress = {
  ...begun,
  session: finish(session),
  picture: { id: 'x', kind: 'object', strokes: [{ pts, width: 3 }], createdAt: 1 },
}

test('mở ứng dụng thì chưa xin giữ dữ liệu', async () => {
  await unfinished.retryUnsaved()
  await unfinished.listPictures()
  await unfinished.listResumable()
  expect(persist).not.toHaveBeenCalled()
})

test('nét đầu tiên cất được thì xin giữ, và chỉ xin một lần', async () => {
  await unfinished.keepUnfinished(begun)
  await unfinished.keepUnfinished(begun)
  await unfinished.saveFinished(finished)
  expect(persist).toHaveBeenCalledTimes(1)
})

test('bức tranh cất được cũng đủ để xin giữ', async () => {
  await unfinished.saveFinished(finished)
  expect(persist).toHaveBeenCalledTimes(1)
})

test('không cất được gì thì chưa xin', async () => {
  vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
  vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
  await unfinished.keepUnfinished(begun)
  await unfinished.saveFinished(finished)
  expect(persist).not.toHaveBeenCalled()
})

test.each([
  ['chưa trả lời', () => new Promise<boolean>(() => {})],
  ['từ chối', () => Promise.reject(new Error('no'))],
  [
    'ném lỗi ngay',
    () => {
      throw new Error('no')
    },
  ],
])('trình duyệt %s thì việc cất vẫn xong', async (_, answer) => {
  persist.mockImplementation(answer)
  expect(await unfinished.keepUnfinished(begun)).toBe(true)
  expect(await unfinished.saveFinished(finished)).toBe(true)
  expect(persist).toHaveBeenCalledTimes(1)
})

test.each([
  ['không có navigator.storage', undefined],
  ['không có persist', {}],
])('%s thì việc cất vẫn xong', async (_, value) => {
  storage(value)
  expect(await unfinished.keepUnfinished(begun)).toBe(true)
  expect(await unfinished.saveFinished(finished)).toBe(true)
})
