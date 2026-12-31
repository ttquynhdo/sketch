import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { createSession, submitStroke } from '../../src/guide/session'
import type { Attempt } from '../../src/scoring/score'
import type { Drawing } from '../../src/storage/db'

type Module = typeof import('../../src/storage/db')

/** A fresh copy of the module: idb-keyval keeps its connection, so a reload is needed to reopen. */
async function load(): Promise<Module> {
  vi.resetModules()
  return import('../../src/storage/db')
}

let db: Module['db']
let DEFAULT_SETTINGS: Module['DEFAULT_SETTINGS']

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  ;({ db, DEFAULT_SETTINGS } = await load())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const sample: Drawing = {
  id: 'a',
  kind: 'object',
  refId: 'cup',
  name: { vi: 'cái cốc', en: 'cup' },
  strokes: [{ pts: [{ x: 0.1, y: 0.2 }, { x: 0.3, y: 0.4 }], width: 1 }],
  level: 2,
  createdAt: 100,
}

const attempt = (at: number): Attempt => ({ level: 1, total: 5, ok: 4, at })

describe('drawings', () => {
  test('are listed newest first', async () => {
    await db.saveDrawing({ ...sample, id: 'b', createdAt: 200 })
    await db.saveDrawing(sample)
    await db.saveDrawing({ ...sample, id: 'c', createdAt: 300 })
    expect((await db.listDrawings()).map((d) => d.id)).toEqual(['c', 'b', 'a'])
  })

  test('come back as they were saved, after a reload', async () => {
    await db.saveDrawing(sample)
    ;({ db } = await load())
    expect(await db.listDrawings()).toEqual([sample])
  })

  test('saving the same id again replaces the drawing', async () => {
    await db.saveDrawing(sample)
    await db.saveDrawing({ ...sample, level: 3 })
    expect(await db.listDrawings()).toEqual([{ ...sample, level: 3 }])
  })

  test('saved at the same moment are all kept', async () => {
    await Promise.all([db.saveDrawing(sample), db.saveDrawing({ ...sample, id: 'b' })])
    expect((await db.listDrawings()).map((d) => d.id).sort()).toEqual(['a', 'b'])
  })

  test('can be deleted one at a time', async () => {
    await db.saveDrawing(sample)
    await db.saveDrawing({ ...sample, id: 'b' })
    await db.deleteDrawing('a')
    expect((await db.listDrawings()).map((d) => d.id)).toEqual(['b'])
  })
})

describe('attempts', () => {
  test('there are none at first', async () => {
    expect(await db.listAttempts()).toEqual([])
  })

  test('are listed oldest first', async () => {
    await db.addAttempt(attempt(2))
    await db.addAttempt(attempt(1))
    await db.addAttempt(attempt(3))
    expect((await db.listAttempts()).map((a) => a.at)).toEqual([1, 2, 3])
  })

  test('added at the same moment are all kept', async () => {
    await Promise.all([db.addAttempt(attempt(1)), db.addAttempt(attempt(2))])
    expect(await db.listAttempts()).toEqual([attempt(1), attempt(2)])
  })

  test('only the newest 200 are kept', async () => {
    await Promise.all(Array.from({ length: 203 }, (_, i) => db.addAttempt(attempt(i))))
    const at = (await db.listAttempts()).map((a) => a.at)
    expect(at).toEqual(Array.from({ length: 200 }, (_, i) => i + 3))
  })
})

describe('settings', () => {
  test('are the defaults when nothing is stored', async () => {
    expect(DEFAULT_SETTINGS).toEqual({
      level: 1,
      english: true,
      compareOverlay: false,
      attemptsSinceDismiss: 3,
    })
    expect(await db.getSettings()).toEqual(DEFAULT_SETTINGS)
  })

  test('are changed one part at a time', async () => {
    await db.setSettings({ level: 2 })
    await db.setSettings({ english: false })
    expect(await db.getSettings()).toEqual({ ...DEFAULT_SETTINGS, level: 2, english: false })
  })

  test('changed at the same moment do not overwrite each other', async () => {
    await Promise.all([db.setSettings({ level: 3 }), db.setSettings({ compareOverlay: true })])
    expect(await db.getSettings()).toEqual({ ...DEFAULT_SETTINGS, level: 3, compareOverlay: true })
  })

  test('that were stored without some field get its default', async () => {
    const { createStore, set } = await import('idb-keyval')
    await set('settings', { level: 4 }, createStore('sketch', 'kv'))
    expect(await db.getSettings()).toEqual({ ...DEFAULT_SETTINGS, level: 4 })
  })

  test('returned to a caller can be changed without changing the defaults', async () => {
    const settings = await db.getSettings()
    settings.level = 4
    expect((await db.getSettings()).level).toBe(1)
  })
})

describe('wishlist', () => {
  test('keeps one trimmed entry for a text added twice', async () => {
    await db.addWish('  khủng long ')
    await db.addWish('  khủng long ')
    expect(await db.getWishlist()).toEqual(['khủng long'])
  })

  test('treats a difference in case as the same wish, keeping the first spelling', async () => {
    await db.addWish('Khủng long')
    await db.addWish(' KHỦNG LONG')
    expect(await db.getWishlist()).toEqual(['Khủng long'])
  })

  test('ignores blank text', async () => {
    await db.addWish('')
    await db.addWish('   ')
    expect(await db.getWishlist()).toEqual([])
  })

  test('keeps every wish added at the same moment, in order', async () => {
    await Promise.all([db.addWish('mèo'), db.addWish('chó'), db.addWish('Mèo')])
    expect(await db.getWishlist()).toEqual(['mèo', 'chó'])
  })

  test('removes a wish whatever its case or outer spaces', async () => {
    await db.addWish('Mèo')
    await db.addWish('chó')
    await db.removeWish(' mèo ')
    expect(await db.getWishlist()).toEqual(['chó'])
  })
})

describe('work in progress', () => {
  const session = submitStroke(createSession([], 4), [{ x: 0.5, y: 0.5 }])
  const inProgress = { route: '#/draw/cup', session, overrides: { window: 'window-round' } }

  test('is null when nothing is stored', async () => {
    expect(await db.getInProgress()).toBeNull()
  })

  test('comes back as it was saved', async () => {
    await db.setInProgress(inProgress)
    expect(await db.getInProgress()).toEqual(inProgress)
  })

  test('is cleared with null', async () => {
    await db.setInProgress(inProgress)
    await db.setInProgress(null)
    expect(await db.getInProgress()).toBeNull()
  })

  test('the last of several calls made together wins', async () => {
    await Promise.all([db.setInProgress(inProgress), db.setInProgress(null)])
    expect(await db.getInProgress()).toBeNull()
  })
})

/** Every read gives its default, and every write settles without an error. */
async function expectHarmless() {
  expect(await db.listDrawings()).toEqual([])
  expect(await db.listAttempts()).toEqual([])
  expect(await db.getSettings()).toEqual(DEFAULT_SETTINGS)
  expect(await db.getWishlist()).toEqual([])
  expect(await db.getInProgress()).toBeNull()
  await expect(db.saveDrawing(sample)).resolves.toBeUndefined()
  await expect(db.deleteDrawing('a')).resolves.toBeUndefined()
  await expect(db.addAttempt(attempt(1))).resolves.toBeUndefined()
  await expect(db.setSettings({ level: 2 })).resolves.toBeUndefined()
  await expect(db.addWish('mèo')).resolves.toBeUndefined()
  await expect(db.removeWish('mèo')).resolves.toBeUndefined()
  await expect(db.setInProgress(null)).resolves.toBeUndefined()
}

/** An IndexedDB whose open request fails later, as Safari's sometimes does. */
const failingOpen = {
  open() {
    const request = { error: new Error('open failed'), onerror: null as null | (() => void) }
    setTimeout(() => request.onerror?.())
    return request
  },
}

describe.each([
  ['missing', undefined],
  ['failing to open', failingOpen],
])('when IndexedDB is %s', (_, broken) => {
  test('reads give the defaults and writes do not throw', async () => {
    vi.stubGlobal('indexedDB', broken)
    ;({ db, DEFAULT_SETTINGS } = await load())
    await expectHarmless()
  })

  test('a later call works once it is available again', async () => {
    const working = indexedDB
    vi.stubGlobal('indexedDB', broken)
    ;({ db } = await load())
    await db.saveDrawing(sample)
    await db.addWish('mèo')

    vi.stubGlobal('indexedDB', working)
    await db.saveDrawing(sample)
    await db.addWish('chó')
    expect(await db.listDrawings()).toEqual([sample])
    expect(await db.getWishlist()).toEqual(['chó'])
  })
})

test('a write of data that cannot be stored does not throw', async () => {
  const bad = { ...sample, name: (() => {}) as unknown as Drawing['name'] }
  await expect(db.saveDrawing(bad)).resolves.toBeUndefined()
  expect(await db.listDrawings()).toEqual([])
})

/**
 * Lets the test cut every connection used so far, as iPad Safari does to a backgrounded app:
 * the connection object is still there, but no transaction can be started on it.
 */
function connections() {
  const used = new Set<IDBDatabase>()
  const lost = new Set<IDBDatabase>()
  const real = IDBDatabase.prototype.transaction
  const spy = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
    this: IDBDatabase,
    ...args: Parameters<IDBDatabase['transaction']>
  ) {
    used.add(this)
    if (lost.has(this)) throw new DOMException('Connection lost', 'UnknownError')
    return real.apply(this, args)
  })
  return { spy, lose: () => used.forEach((c) => lost.add(c)) }
}

/** Makes the next write transaction do its work and then abort, so that nothing is stored. */
function abortNextWrite() {
  const real = IDBObjectStore.prototype.put
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (
    this: IDBObjectStore,
    ...args: Parameters<IDBObjectStore['put']>
  ) {
    const request = real.apply(this, args)
    this.transaction.abort()
    return request
  })
}

/** Makes the next transaction commit, but tell its caller that it was aborted. */
function misreportNextCommit() {
  const real = IDBDatabase.prototype.transaction
  vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementationOnce(function (
    this: IDBDatabase,
    ...args: Parameters<IDBDatabase['transaction']>
  ) {
    const transaction = real.apply(this, args)
    Object.defineProperties(transaction, {
      oncomplete: { set: () => {} },
      onabort: { set: (done: () => void) => transaction.addEventListener('complete', done) },
    })
    return transaction
  })
}

describe('when a connection that has worked is lost', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('a read reopens and gives what is stored', async () => {
    const { lose } = connections()
    await db.saveDrawing(sample)
    await db.setSettings({ level: 3 })
    expect(await db.listDrawings()).toEqual([sample])
    lose()
    expect(await db.listDrawings()).toEqual([sample])
    expect((await db.getSettings()).level).toBe(3)
  })

  test('a write reopens and is stored', async () => {
    const { lose } = connections()
    await db.saveDrawing(sample)
    await db.addAttempt(attempt(1))
    lose()
    await db.saveDrawing({ ...sample, id: 'b' })
    await db.addAttempt(attempt(2))
    expect((await db.listDrawings()).map((d) => d.id).sort()).toEqual(['a', 'b'])
    expect(await db.listAttempts()).toEqual([attempt(1), attempt(2)])
  })

  test('writes made together are all stored', async () => {
    const { lose } = connections()
    await db.addWish('mèo')
    lose()
    await Promise.all([db.addWish('chó'), db.addWish('gà'), db.addAttempt(attempt(1))])
    expect(await db.getWishlist()).toEqual(['mèo', 'chó', 'gà'])
    expect(await db.listAttempts()).toEqual([attempt(1)])
  })

  test('an operation is tried only twice when reopening does not help', async () => {
    const spy = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
      throw new DOMException('Connection lost', 'UnknownError')
    })
    await expectHarmless()
    spy.mockClear()
    await db.listAttempts()
    expect(spy).toHaveBeenCalledTimes(2)
    spy.mockClear()
    await db.addAttempt(attempt(1))
    expect(spy).toHaveBeenCalledTimes(2)
  })
})

describe('a retried write', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('is applied once when the first transaction aborted', async () => {
    await db.addAttempt(attempt(1))
    abortNextWrite()
    await db.addAttempt(attempt(2))
    expect(await db.listAttempts()).toEqual([attempt(1), attempt(2)])
  })

  test('is applied once when the first transaction had in fact committed', async () => {
    await db.addAttempt(attempt(1))
    misreportNextCommit()
    await db.addAttempt(attempt(2))
    expect(await db.listAttempts()).toEqual([attempt(1), attempt(2)])
  })

  test('does not overtake a write made after it', async () => {
    await db.setSettings({ level: 2 })
    abortNextWrite()
    await Promise.all([db.setSettings({ level: 3 }), db.setSettings({ level: 4 })])
    expect((await db.getSettings()).level).toBe(4)
  })

  test('is seen by a read made after it without waiting', async () => {
    abortNextWrite()
    const saved = db.addWish('mèo')
    expect(await db.getWishlist()).toEqual(['mèo'])
    await saved
  })
})
