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
const gallery = async () => (await db.listDrawings())!.map((d) => d.strokes.length)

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

  test('buổi vẽ tiếp được làm xong trong lúc đang xóa bức cũ: bức mới còn nguyên', async () => {
    await unfinished.saveFinished(waiting(1, 0))
    await unfinished.keepUnfinished(begun(0))
    const real = db.setInProgress
    let go: () => void = () => {}
    const held = new Promise<void>((resolve) => (go = resolve))
    vi.spyOn(db, 'setInProgress').mockImplementationOnce(async (p) => {
      await held
      return real(p)
    })
    const deleting = unfinished.deletePicture('x')
    await unfinished.saveFinished(waiting(3, 0))
    expect(await gallery()).toEqual([3])
    go()
    expect(await deleting).toBe(true)
    expect(await gallery()).toEqual([3])
    await reopen()
    expect(await gallery()).toEqual([3])
    expect(await unfinished.listResumable()).toEqual([])
  })

  test('buổi vẽ tiếp được làm xong khi lệnh xóa đã xếp hàng: cũng còn nguyên', async () => {
    await unfinished.saveFinished(waiting(1, 0))
    await unfinished.keepUnfinished(begun(0))
    const real = db.deleteDrawing
    let finishing: Promise<boolean> | undefined
    vi.spyOn(db, 'deleteDrawing').mockImplementationOnce((...args) => {
      // Asked for first, so stored first.
      finishing = db.saveDrawing(picture(3, Date.now() + 1000))
      return real(...args)
    })
    expect(await unfinished.deletePicture('x')).toBe(true)
    await finishing
    expect(await gallery()).toEqual([3])
  })

  test('bức và buổi dở từ trước khi có dấu thời gian: bức vẫn xóa được', async () => {
    await db.saveDrawing(picture(1))
    vi.spyOn(db, 'readUnfinished').mockResolvedValue(begun(0))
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

describe('bức chưa ghi được vào kho thì được ghi lại sau', () => {
  const more = (n: number): InProgress => {
    let s = session
    for (let i = 1; i < n; i++) s = submitStroke(s, pts)
    return { ...begun(0), session: s }
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30))
  const inStore = async () => (await db.listInProgress())!.map((p) => [p.id, p.session.drawn.length])
  let stop: () => void = () => {}
  afterEach(() => stop())

  /** A write that was under way, and then failed. Storage works again after it. */
  async function failing(p: InProgress) {
    vi.spyOn(db, 'setInProgress').mockResolvedValueOnce(false)
    await unfinished.keepUnfinished(p)
  }

  test.each(['visible', 'hidden'] as const)('khi app thành %s', async (state) => {
    await unfinished.keepUnfinished(more(1))
    await failing(more(3))
    expect(await inStore()).toEqual([['x', 1]])
    stop = unfinished.retryWhenShownOrHidden()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
    document.dispatchEvent(new Event('visibilitychange'))
    await settle()
    await reopen()
    expect(await inStore()).toEqual([['x', 3]])
  })

  test('sau lần ghi được kế tiếp, của bức khác', async () => {
    await failing(more(3))
    await unfinished.keepUnfinished({ ...begun(0), id: 'y' })
    await settle()
    expect((await inStore()).sort()).toEqual([['x', 3], ['y', 1]])
  })

  test('sau khi một bức khác được xóa khỏi kho', async () => {
    await unfinished.keepUnfinished({ ...begun(0), id: 'y' })
    await failing(more(3))
    expect(await unfinished.deleteUnfinished('y')).toBe(true)
    await settle()
    expect(await inStore()).toEqual([['x', 3]])
  })

  test('hỏng lần nữa thì vẫn còn được ghi lại', async () => {
    await failing(more(3))
    vi.mocked(db.setInProgress).mockResolvedValueOnce(false)
    await unfinished.retryUnsaved()
    await settle()
    expect(await inStore()).toEqual([])
    await unfinished.retryUnsaved()
    await settle()
    expect(await inStore()).toEqual([['x', 3]])
  })

  test('đã ghi được bản mới hơn, hoặc đã bỏ, thì không ghi lại bản cũ', async () => {
    await failing(more(2))
    await unfinished.keepUnfinished(more(4))
    await failing({ ...more(2), id: 'gone' })
    unfinished.dropUnfinished('gone')
    await settle()
    const writes = vi.spyOn(db, 'setInProgress').mockClear()
    await unfinished.retryUnsaved()
    await settle()
    expect(writes).not.toHaveBeenCalled()
    expect(await inStore()).toEqual([['x', 4]])
  })

  test('kết quả hỏng của bản cũ đến sau khi bức đã bỏ: không đưa bức đó về', async () => {
    let fail: (ok: boolean) => void = () => {}
    vi.spyOn(db, 'setInProgress').mockReturnValueOnce(new Promise((resolve) => (fail = resolve)))
    const keeping = unfinished.keepUnfinished(more(2))
    expect(await unfinished.deleteUnfinished('x')).toBe(true)
    fail(false)
    await keeping
    await unfinished.retryUnsaved()
    await settle()
    expect(await inStore()).toEqual([])
    expect(await unfinished.listResumable()).toEqual([])
  })

  test('xóa không được, mà lần ghi lại rơi đúng lúc đang xóa: bức được trả lại vẫn được ghi sau', async () => {
    await failing(more(3))
    let fail: (ok: boolean) => void = () => {}
    vi.spyOn(db, 'dropInProgress').mockReturnValueOnce(new Promise((resolve) => (fail = resolve)))
    const deleting = unfinished.deleteUnfinished('x')
    await unfinished.retryUnsaved()
    fail(false)
    expect(await deleting).toBe(false)
    await unfinished.retryUnsaved()
    await settle()
    expect(await inStore()).toEqual([['x', 3]])
  })

  test('trong kho đã có bản mới hơn, như từ một cửa sổ khác: giữ bản đó', async () => {
    await failing(more(2))
    const later = Date.now() + 1000
    await db.setInProgress({ ...more(5), touchedAt: later })
    await unfinished.retryUnsaved()
    await settle()
    expect(await inStore()).toEqual([['x', 5]])
  })

  test('bức đã xong mà cả hai kho đều chưa ghi được cũng được ghi lại', async () => {
    vi.spyOn(db, 'saveDrawing').mockResolvedValueOnce(false)
    vi.spyOn(db, 'setInProgress').mockResolvedValueOnce(false)
    await unfinished.saveFinished(waiting(2, 0))
    await unfinished.retryUnsaved()
    await settle()
    await reopen()
    expect(await gallery()).toEqual([2])
    expect(await db.listUnsaved()).toEqual([])
  })
})

describe('bỏ một bức đang dở', () => {
  const resumable = async () => (await unfinished.listResumable()).map((p) => p.id)

  test('mất hẳn, kể cả sau khi mở lại app; bức dở khác và bức đã xong cùng id còn nguyên', async () => {
    await unfinished.saveFinished(waiting(2, 0))
    await unfinished.keepUnfinished(begun(0))
    await unfinished.keepUnfinished({ ...begun(0), id: 'y' })
    expect(await unfinished.deleteUnfinished('x')).toBe(true)
    expect(await resumable()).toEqual(['y'])
    await reopen()
    expect(await resumable()).toEqual(['y'])
    expect(await gallery()).toEqual([2])
  })

  test.each(['lần mở này', 'lần mở trước'])('chưa bỏ được thì vẫn để vẽ tiếp: bức từ %s', async (from) => {
    if (from === 'lần mở này') await unfinished.keepUnfinished(begun(0))
    else await db.setInProgress(begun(10))
    const drop = vi.spyOn(db, 'dropInProgress').mockResolvedValue(false)
    expect(await unfinished.deleteUnfinished('x')).toBe(false)
    expect(await resumable()).toEqual(['x'])
    drop.mockRestore()
    expect(await unfinished.deleteUnfinished('x')).toBe(true)
    expect(await resumable()).toEqual([])
  })

  test('bức vừa được làm xong mà chưa cất được thì không bỏ', async () => {
    vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await unfinished.saveFinished(waiting(2, 0))
    expect(await unfinished.deleteUnfinished('x')).toBe(false)
    expect(await shown()).toEqual([2])
  })
})

describe('đồng hồ của máy bị chỉnh lùi giữa hai lần mở app', () => {
  const add = (p: InProgress): InProgress => ({ ...p, session: submitStroke(p.session, pts) })
  const clock = (at: number) => vi.spyOn(Date, 'now').mockReturnValue(at)

  /** Finished with one stroke, taken up again, and then the clock went back. */
  beforeEach(async () => {
    clock(1000)
    await unfinished.saveFinished(waiting(1, 0))
    for (let i = 0; i < 3; i++) await unfinished.keepUnfinished(add(begun(0)))
    await reopen()
    clock(500)
  })

  test('buổi vẽ tiếp không bị coi là bản cũ', async () => {
    const [p] = await unfinished.listResumable(route)
    await unfinished.keepUnfinished(add(p))
    await reopen()
    const [again] = await unfinished.listResumable(route)
    expect(again?.session.drawn).toHaveLength(3)
    expect(again.touchedAt).toBeGreaterThan(p.touchedAt!)
  })

  test('làm xong thì bộ sưu tập có bản mới', async () => {
    const [p] = await unfinished.listResumable(route)
    await unfinished.saveFinished({ ...p, session: finish(p.session), picture: picture(3) })
    expect(await gallery()).toEqual([3])
    expect(await unfinished.listResumable(route)).toEqual([])
  })
})

test('dấu mới luôn sau dấu của bức đã cất, dù chỉ mới đọc phiên bản của nó', async () => {
  const later = Date.now() + 1e6
  await db.saveDrawing(picture(1, later))
  await db.drawingVersion('x')
  await unfinished.saveFinished(waiting(3, 0))
  expect(await gallery()).toEqual([3])
})

describe('trong lúc đang hỏi bộ sưu tập', () => {
  let answer: (version: number) => void
  let asked: string[]
  beforeEach(async () => {
    asked = []
    for (const id of ['x', 'y']) await db.setInProgress({ ...begun(10), id })
    const answers: ((version: number) => void)[] = []
    answer = (version) => answers.forEach((a) => a(version))
    vi.spyOn(db, 'drawingVersion').mockImplementation((id) => {
      asked.push(id)
      return new Promise((resolve) => answers.push(resolve))
    })
  })
  const start = async () => {
    const list = unfinished.listResumable()
    await vi.waitFor(() => expect(asked.length).toBeGreaterThan(0))
    await new Promise((resolve) => setTimeout(resolve, 20))
    return { list }
  }

  test('hỏi mọi bức cùng lúc', async () => {
    const { list } = await start()
    expect(asked.sort()).toEqual(['x', 'y'])
    answer(0)
    expect(await list).toHaveLength(2)
  })

  test('bức vừa vẽ thêm chỉ có mặt một lần, ở trạng thái mới; bức vừa bỏ thì không có', async () => {
    const { list } = await start()
    const more = submitStroke(session, pts)
    void unfinished.keepUnfinished({ ...begun(0), session: more })
    unfinished.dropUnfinished('y')
    answer(0)
    expect((await list).map((p) => [p.id, p.session.drawn.length])).toEqual([['x', 2]])
  })
})

test('chưa đọc được bộ sưu tập thì chưa xóa bức nào có bản dở đi kèm', async () => {
  await db.saveDrawing(picture(3, 20))
  await db.setInProgress(begun(10))
  vi.spyOn(db, 'drawingVersion').mockResolvedValue(null)
  expect(await unfinished.deletePicture('x')).toBe(false)
  expect(await gallery()).toEqual([3])
  expect(await db.listInProgress()).toHaveLength(1)
})

describe('không đọc được thì nói là không đọc được, và vẫn đưa những gì đang biết', () => {
  const known = (id: string): InProgress => ({ ...begun(0), id })
  beforeEach(async () => {
    await db.saveDrawing({ ...picture(1), id: 'stored' })
    vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await unfinished.saveFinished({ ...waiting(2, 0), id: 'w', picture: { ...picture(2), id: 'w' } })
    await unfinished.keepUnfinished(known('u'))
  })

  test.each(['listDrawings', 'listUnsaved'] as const)('các bức đã xong: %s', async (list) => {
    const unread = vi.fn()
    await unfinished.listPictures(unread)
    expect(unread).not.toHaveBeenCalled()
    vi.spyOn(db, list).mockResolvedValueOnce(null)
    expect((await unfinished.listPictures(unread)).map((d) => d.id)).toContain('w')
    expect(unread).toHaveBeenCalled()
  })

  test('các bức dở', async () => {
    const unread = vi.fn()
    expect(await unfinished.listResumable(undefined, unread)).toHaveLength(1)
    expect(unread).not.toHaveBeenCalled()
    vi.spyOn(db, 'listInProgress').mockResolvedValueOnce(null)
    expect((await unfinished.listResumable(undefined, unread)).map((p) => p.id)).toEqual(['u'])
    expect(unread).toHaveBeenCalled()
  })

  test('bức dở chưa so được với bức đã xong cũng tính là chưa đọc được', async () => {
    await db.setInProgress({ ...begun(10), id: 'before' })
    vi.spyOn(db, 'drawingVersion').mockResolvedValue(null)
    const unread = vi.fn()
    expect((await unfinished.listResumable(undefined, unread)).map((p) => p.id)).toEqual(['u'])
    expect(unread).toHaveBeenCalled()
  })
})
