import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { createSession, finish, submitStroke } from '../../src/guide/session'
import type { Drawing, InProgress } from '../../src/storage/db'

let db: typeof import('../../src/storage/db').db
let unfinished: typeof import('../../src/storage/unfinished')

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  // As if the app had just been opened.
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  unfinished = await import('../../src/storage/unfinished')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pts = [{ x: 0.5, y: 0.5 }]
const route = '/draw/object/cup'
const picture = (strokes: number, updatedAt?: number): Drawing => ({
  id: 'x', kind: 'object', strokes: Array.from({ length: strokes }, () => ({ pts, width: 3 })), createdAt: 1, updatedAt,
})
const session = submitStroke(createSession([], 4), pts)
const begun = (touchedAt: number): InProgress => ({ id: 'x', route, session, touchedAt })
const waiting = (strokes: number, touchedAt: number): InProgress => ({
  id: 'x', route, session: finish(session), picture: picture(strokes), touchedAt,
})
const gallery = async () => (await db.listDrawings()).map((d) => d.strokes.length)

test('bản cũ chờ cất từ lần mở trước không ghi đè bản mới hơn, và được bỏ đi', async () => {
  await db.saveDrawing(picture(3, 20))
  await db.setInProgress(waiting(1, 10))
  expect((await unfinished.listPictures()).map((d) => d.strokes.length)).toEqual([3])
  await unfinished.retryUnsaved()
  expect(await gallery()).toEqual([3])
  expect(await db.listUnsaved()).toEqual([])
})

test('bản mới hơn chờ cất thì thay bản cũ', async () => {
  await db.saveDrawing(picture(1, 10))
  await db.setInProgress(waiting(3, 20))
  expect((await unfinished.listPictures()).map((d) => d.strokes.length)).toEqual([3])
  await unfinished.retryUnsaved()
  expect(await gallery()).toEqual([3])
})

test('buổi dở cũ hơn bức đã xong cùng id thì không để vẽ tiếp', async () => {
  await db.saveDrawing(picture(3, 20))
  await db.setInProgress(begun(10))
  expect(await unfinished.listResumable()).toEqual([])
  expect(await db.listInProgress()).toEqual([])
})

test('bức đã xong rồi được vẽ tiếp thì vẫn để vẽ tiếp', async () => {
  await db.saveDrawing(picture(1, 10))
  await db.setInProgress(begun(20))
  expect((await unfinished.listResumable()).map((p) => p.id)).toEqual(['x'])
})

test('buổi đã bỏ mà kho chưa xóa được thì không để vẽ tiếp', async () => {
  await unfinished.keepUnfinished(begun(0))
  vi.spyOn(db, 'dropInProgress').mockResolvedValue(false)
  unfinished.dropUnfinished('x')
  expect(await db.listInProgress()).toHaveLength(1)
  expect(await unfinished.listResumable()).toEqual([])
})
