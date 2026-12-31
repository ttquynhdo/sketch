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

/** As if the app had been closed and opened again. */
async function reopen() {
  vi.restoreAllMocks()
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  unfinished = await import('../../src/storage/unfinished')
  await unfinished.retryUnsaved()
}
const shown = async () => (await unfinished.listPictures()).map((d) => d.strokes.length)

describe('xóa tranh', () => {
  test('buổi đang vẽ tiếp từ bức đó được giữ, bức đã xóa không quay lại', async () => {
    await unfinished.saveFinished(waiting(1, 0))
    await unfinished.keepUnfinished(begun(0))
    expect(await unfinished.deletePicture('x')).toBe(true)
    expect(await unfinished.listResumable()).toHaveLength(1)
    await reopen()
    expect(await unfinished.listResumable()).toHaveLength(1)
    expect(await gallery()).toEqual([])
  })

  test('cũng vậy khi buổi vẽ tiếp là từ lần mở app trước', async () => {
    await db.saveDrawing(picture(1, 10))
    await db.setInProgress(begun(20))
    expect(await unfinished.deletePicture('x')).toBe(true)
    expect(await gallery()).toEqual([])
    expect(await unfinished.listResumable()).toHaveLength(1)
  })

  test('buổi vẽ tiếp chưa ghi được, trong kho còn bản chờ cất: bức đã xóa vẫn không quay lại', async () => {
    vi.spyOn(db, 'dropInProgress').mockResolvedValue(false)
    await unfinished.saveFinished(waiting(1, 0))
    const keep = vi.spyOn(db, 'setInProgress').mockResolvedValue(false)
    await unfinished.keepUnfinished(begun(0))
    keep.mockRestore()
    expect(await unfinished.deletePicture('x')).toBe(true)
    await reopen()
    expect(await gallery()).toEqual([])
    expect(await unfinished.listResumable()).toHaveLength(1)
  })

  test('bản dở cũ hơn bức đó thì đi cùng, không thành bức để vẽ tiếp', async () => {
    await db.saveDrawing(picture(3, 20))
    await db.setInProgress(begun(10))
    expect(await unfinished.deletePicture('x')).toBe(true)
    await reopen()
    expect(await unfinished.listResumable()).toEqual([])
  })

  test('chưa xóa được thì bức chờ cất vẫn hiện, và vẫn được cất sau', async () => {
    const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await unfinished.saveFinished(waiting(2, 0))
    for (const step of ['dropInProgress', 'deleteDrawing'] as const) {
      const fails = vi.spyOn(db, step).mockResolvedValue(false)
      expect(await unfinished.deletePicture('x')).toBe(false)
      expect(await shown()).toEqual([2])
      fails.mockRestore()
    }
    save.mockRestore()
    await reopen()
    expect(await gallery()).toEqual([2])
  })

  test('xóa bức chưa cất được thì không còn hiện, và lần cất lại sau cũng không đưa nó về', async () => {
    const save = vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await unfinished.saveFinished(waiting(2, 0))
    expect(await unfinished.deletePicture('x')).toBe(true)
    expect(await shown()).toEqual([])
    save.mockRestore()
    await unfinished.retryUnsaved()
    expect(await gallery()).toEqual([])
  })

  test('chưa bỏ được bản chờ cất thì chưa xóa bức trong bộ sưu tập', async () => {
    await db.saveDrawing(picture(1, 10))
    await db.setInProgress(waiting(1, 10))
    vi.spyOn(db, 'dropInProgress').mockResolvedValue(false)
    expect(await unfinished.deletePicture('x')).toBe(false)
    expect(await gallery()).toEqual([1])
  })

  test('trong lúc chính bức đó đang được cất thì vẫn mất hẳn', async () => {
    const saving = unfinished.saveFinished(waiting(2, 0))
    expect(await unfinished.deletePicture('x')).toBe(true)
    await saving
    expect(await shown()).toEqual([])
    await reopen()
    expect(await shown()).toEqual([])
  })

  test('trong lúc bức chờ từ lần mở trước đang được cất lại thì cũng mất hẳn', async () => {
    await db.setInProgress(waiting(2, 10))
    const retry = unfinished.retryUnsaved()
    expect(await unfinished.deletePicture('x')).toBe(true)
    await retry
    await reopen()
    expect(await shown()).toEqual([])
  })
})
