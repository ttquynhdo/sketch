import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { createSession, finish, submitStroke } from '../../src/guide/session'
import type { Attempt } from '../../src/scoring/score'
import type { Drawing, InProgress } from '../../src/storage/db'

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
    expect((await db.listDrawings())!.map((d) => d.id)).toEqual(['c', 'b', 'a'])
  })

  test('come back as they were saved, after a reload', async () => {
    await db.saveDrawing(sample)
    ;({ db } = await load())
    expect(await db.listDrawings()).toEqual([sample])
  })

  test('saving says that the drawing is stored', async () => {
    await expect(db.saveDrawing(sample)).resolves.toBe(true)
  })

  test('saving the same id again replaces the drawing', async () => {
    await db.saveDrawing(sample)
    await db.saveDrawing({ ...sample, level: 3 })
    expect(await db.listDrawings()).toEqual([{ ...sample, level: 3 }])
  })

  test('saved at the same moment are all kept', async () => {
    await Promise.all([db.saveDrawing(sample), db.saveDrawing({ ...sample, id: 'b' })])
    expect((await db.listDrawings())!.map((d) => d.id).sort()).toEqual(['a', 'b'])
  })

  test('have a version, 0 when there is none', async () => {
    expect(await db.drawingVersion('a')).toBe(0)
    await db.saveDrawing({ ...sample, updatedAt: 7 })
    expect(await db.drawingVersion('a')).toBe(7)
  })

  test('can be deleted one at a time', async () => {
    await db.saveDrawing(sample)
    await db.saveDrawing({ ...sample, id: 'b' })
    await db.deleteDrawing('a')
    expect((await db.listDrawings())!.map((d) => d.id)).toEqual(['b'])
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
      vietnamese: true,
      compareOverlay: false,
      attemptsSinceDismiss: 3,
    })
    expect(await db.readSettings()).toEqual(DEFAULT_SETTINGS)
  })

  test('are changed one part at a time', async () => {
    await db.setSettings({ level: 2 })
    await db.setSettings({ vietnamese: false })
    expect(await db.readSettings()).toEqual({ ...DEFAULT_SETTINGS, level: 2, vietnamese: false })
  })

  test('changed at the same moment do not overwrite each other', async () => {
    await Promise.all([db.setSettings({ level: 3 }), db.setSettings({ compareOverlay: true })])
    expect(await db.readSettings()).toEqual({ ...DEFAULT_SETTINGS, level: 3, compareOverlay: true })
  })

  test('that were stored without some field get its default', async () => {
    const { createStore, set } = await import('idb-keyval')
    await set('settings', { level: 4 }, createStore('sketch', 'kv'))
    expect(await db.readSettings()).toEqual({ ...DEFAULT_SETTINGS, level: 4 })
  })

  test('from when English could be hidden keep everything but that', async () => {
    const { createStore, set } = await import('idb-keyval')
    const old = { level: 3, english: false, compareOverlay: true, attemptsSinceDismiss: 1 }
    await set('settings', old, createStore('sketch', 'kv'))
    expect(await db.readSettings()).toMatchObject({
      level: 3,
      vietnamese: true,
      compareOverlay: true,
      attemptsSinceDismiss: 1,
    })
    await db.setSettings({ vietnamese: false })
    expect(await db.readSettings()).toMatchObject({ level: 3, vietnamese: false, compareOverlay: true })
  })

  test('returned to a caller can be changed without changing the defaults', async () => {
    const settings = (await db.readSettings())!
    settings.level = 4
    expect((await db.readSettings())?.level).toBe(1)
  })
})

describe('wishlist', () => {
  test('keeps one trimmed entry for a text added twice', async () => {
    await expect(db.addWish('  khủng long ')).resolves.toBe(true)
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

describe('unfinished drawings', () => {
  const stroke = [{ x: 0.5, y: 0.5 }]
  const session = submitStroke(createSession([], 4), stroke)
  const entry = (id: string, more: Partial<InProgress> = {}): InProgress => ({
    id, route: '/draw/object/cup', session, ...more,
  })
  const ids = (list: InProgress[]) => list.map((p) => p.id)

  test('there is none at first', async () => {
    expect(await db.listInProgress()).toEqual([])
    expect(await db.listInProgress('/draw/object/cup')).toEqual([])
    expect(await db.listUnsaved()).toEqual([])
  })

  test('one comes back as it was stored, after a reload', async () => {
    const one = entry('a', { overrides: { window: 'window-round' }, finishedBefore: true })
    await expect(db.setInProgress(one)).resolves.toBe(true)
    ;({ db } = await load())
    expect(await db.listInProgress()).toMatchObject([one])
  })

  test('each has its own entry; the one touched last comes first', async () => {
    await Promise.all([db.setInProgress(entry('a')), db.setInProgress(entry('b'))])
    expect(ids((await db.listInProgress('/draw/object/cup'))!)).toEqual(['b', 'a'])
    await db.setInProgress(entry('a'))
    expect((await db.listInProgress())![0]?.id).toBe('a')
    await db.dropInProgress('a')
    expect(ids((await db.listInProgress('/draw/object/cup'))!)).toEqual(['b'])
  })

  test('are listed by route', async () => {
    await db.setInProgress(entry('a'))
    await db.setInProgress(entry('b', { route: '/draw/object/cup?l=2' }))
    expect(ids((await db.listInProgress('/draw/object/cup'))!)).toEqual(['a'])
  })

  test('one that is finished is not listed as unfinished', async () => {
    await db.setInProgress(entry('a'))
    await db.setInProgress(entry('b', { session: finish(session), picture: sample }))
    expect(ids((await db.listInProgress())!)).toEqual(['a'])
    expect(ids((await db.listUnsaved())!)).toEqual(['b'])
  })

  test('the single value of an earlier version does no harm', async () => {
    const { createStore, set } = await import('idb-keyval')
    await set('inProgress', { route: '/draw/object/cup', session }, createStore('sketch', 'kv'))
    expect(await db.listInProgress()).toEqual([])
  })
})

/** Every read gives its default, and every write settles without an error. */
async function expectHarmless() {
  // Not empty lists, which say that there is none.
  expect(await db.listDrawings()).toBeNull()
  expect(await db.listUnsaved()).toBeNull()
  expect(await db.listAttempts()).toEqual([])
  expect(await db.getWishlist()).toEqual([])
  expect(await db.readSettings()).toBeNull()
  expect(await db.listInProgress()).toBeNull()
  await expect(db.saveDrawing(sample)).resolves.toBe(false)
  await expect(db.deleteDrawing('a')).resolves.toBe(false)
  // Not 0, which says that there is none.
  expect(await db.drawingVersion('a')).toBeNull()
  expect(await db.readUnfinished('a')).toBeUndefined()
  await expect(db.addAttempt(attempt(1))).resolves.toBeUndefined()
  await expect(db.setSettings({ level: 2 })).resolves.toBeUndefined()
  await expect(db.addWish('mèo')).resolves.toBe(false)
  await expect(db.removeWish('mèo')).resolves.toBeUndefined()
  await expect(db.setInProgress({ id: 'a', route: '/', session: createSession([], 4) })).resolves.toBe(false)
  await expect(db.dropInProgress('a')).resolves.toBe(false)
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
  await expect(db.saveDrawing(bad)).resolves.toBe(false)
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
    expect((await db.readSettings())?.level).toBe(3)
  })

  test('a write reopens and is stored', async () => {
    const { lose } = connections()
    await db.saveDrawing(sample)
    await db.addAttempt(attempt(1))
    lose()
    await db.saveDrawing({ ...sample, id: 'b' })
    await db.addAttempt(attempt(2))
    expect((await db.listDrawings())!.map((d) => d.id).sort()).toEqual(['a', 'b'])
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
    expect((await db.readSettings())?.level).toBe(4)
  })

  test('is seen by a read made after it without waiting', async () => {
    abortNextWrite()
    const saved = db.addWish('mèo')
    expect(await db.getWishlist()).toEqual(['mèo'])
    await saved
  })
})

describe('what is stored is what was passed at the time of the call', () => {
  test('for a drawing', async () => {
    const drawing = structuredClone(sample)
    const saved = db.saveDrawing(drawing)
    drawing.strokes[0].pts.length = 0
    drawing.id = 'changed'
    await saved
    expect(await db.listDrawings()).toEqual([sample])
  })

  test('for an attempt, settings and work in progress', async () => {
    const a = attempt(1)
    const settings = { level: 2 as const, vietnamese: false }
    const progress = { id: 'a', route: '#/draw/cup', session: submitStroke(createSession([], 4), [{ x: 0, y: 0 }]) }
    const saved = Promise.all([db.addAttempt(a), db.setSettings(settings), db.setInProgress(progress)])
    a.ok = 0
    settings.vietnamese = true
    progress.route = '#/changed'
    await saved
    expect(await db.listAttempts()).toEqual([attempt(1)])
    expect((await db.readSettings())?.vietnamese).toBe(false)
    expect((await db.listInProgress())![0]?.route).toBe('#/draw/cup')
  })

  test('and data that cannot be copied does not throw', async () => {
    const bad = (() => {}) as never
    await expect(db.addAttempt({ ...attempt(1), at: bad })).resolves.toBeUndefined()
    await expect(db.setSettings({ level: bad })).resolves.toBeUndefined()
    await expect(db.setInProgress({ id: 'a', route: bad, session: createSession([], 4) })).resolves.toBe(false)
    expect(await db.listAttempts()).toEqual([])
    expect(await db.readSettings()).toEqual(DEFAULT_SETTINGS)
    expect(await db.listInProgress()).toEqual([])
  })
})

describe('wishes typed with separate accent marks', () => {
  const composed = 'khủng long'.normalize('NFC')
  const decomposed = 'Khủng long'.normalize('NFD')

  test('are stored composed', async () => {
    await db.addWish(decomposed)
    expect(await db.getWishlist()).toEqual(['Khủng long'.normalize('NFC')])
  })

  test('are the same wish as composed ones', async () => {
    await db.addWish(composed)
    await db.addWish(decomposed)
    expect(await db.getWishlist()).toEqual([composed])
    await db.removeWish(decomposed)
    expect(await db.getWishlist()).toEqual([])
  })
})

/** A request or transaction that is never heard from. */
function silentTransaction(db: IDBDatabase) {
  const transaction = {
    db,
    abort: () => {},
    objectStore: () => ({ transaction, get: () => ({}), getAll: () => ({}), put: () => ({}), delete: () => ({}) }),
  }
  return transaction as unknown as IDBTransaction
}

/** Makes every transaction on the chosen connections stay silent. */
function hang(chosen: (connection: IDBDatabase) => boolean) {
  const real = IDBDatabase.prototype.transaction
  vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
    this: IDBDatabase,
    ...args: Parameters<IDBDatabase['transaction']>
  ) {
    return chosen(this) ? silentTransaction(this) : real.apply(this, args)
  })
}

/** An IndexedDB whose first `count` open requests are answered only when `release` is called. */
function slowOpen(count: number) {
  const real = indexedDB
  const held: (() => void)[] = []
  let opened = 0
  vi.stubGlobal('indexedDB', {
    open(name: string) {
      if (opened++ >= count) return real.open(name)
      const proxy = {} as {
        result?: IDBDatabase
        onsuccess?: () => void
        onupgradeneeded?: () => void
      }
      held.push(() => {
        const request = real.open(name)
        request.onupgradeneeded = () => {
          proxy.result = request.result
          proxy.onupgradeneeded?.()
        }
        request.onsuccess = () => {
          proxy.result = request.result
          proxy.onsuccess?.()
        }
      })
      return proxy
    },
  })
  return { release: () => held.splice(0).forEach((answer) => answer()) }
}

/** Gives IndexedDB, which is not faked, time to finish. */
const settle = async () => {
  for (let i = 0; i < 50; i++) await new Promise((done) => setImmediate(done))
}

describe('a database that does not answer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  /** The value of `promise` after `ms` of waiting, or 'pending'. */
  async function after<T>(ms: number, promise: Promise<T>): Promise<T | 'pending'> {
    let value: T | 'pending' = 'pending'
    void promise.then((v) => (value = v))
    await vi.advanceTimersByTimeAsync(ms)
    await settle()
    return value
  }

  test('a save gives up after two tries and says so', async () => {
    vi.stubGlobal('indexedDB', { open: () => ({}) })
    ;({ db } = await load())
    const saved = db.saveDrawing(sample)
    expect(await after(7999, saved)).toBe('pending')
    expect(await after(1, saved)).toBe(false)
  })

  test('reads give the defaults', async () => {
    vi.stubGlobal('indexedDB', { open: () => ({}) })
    ;({ db, DEFAULT_SETTINGS } = await load())
    const reads = Promise.all([
      db.listDrawings(),
      db.listAttempts(),
      db.readSettings(),
      db.getWishlist(),
      db.listInProgress(),
    ])
    expect(await after(8000, reads)).toEqual([null, [], null, [], null])
  })

  test('a read is not held up by a long line of stuck writes', async () => {
    vi.stubGlobal('indexedDB', { open: () => ({}) })
    ;({ db } = await load())
    for (let i = 0; i < 5; i++) void db.addWish(`wish ${i}`)
    expect(await after(12000, db.getWishlist())).toEqual([])
  })

  test('a connection that goes silent is replaced, for a read and for a write', async () => {
    let lost = new Set<IDBDatabase>()
    const used = new Set<IDBDatabase>()
    hang((c) => (used.add(c), lost.has(c)))
    await db.saveDrawing(sample)
    lost = new Set(used)
    expect(await after(4000, db.listDrawings())).toEqual([sample])
    lost = new Set(used)
    expect(await after(4000, db.saveDrawing({ ...sample, id: 'b' }))).toBe(true)
    expect((await db.listDrawings())!.length).toBe(2)
  })

  test('a stuck write does not hold up drawings', async () => {
    hang((c) => c.name === 'sketch')
    void db.setInProgress({ id: 'a', route: '#/draw/cup', session: submitStroke(createSession([], 4), [{ x: 0, y: 0 }]) })
    expect(await after(0, db.saveDrawing(sample))).toBe(true)
  })

  test('a later write goes ahead once a stuck one has given up', async () => {
    let stuck = true
    hang(() => stuck)
    const first = db.addWish('mèo')
    await after(8000, first)
    stuck = false
    await db.addWish('chó')
    expect(await db.getWishlist()).toEqual(['chó'])
  })

  test('a stalled transaction is aborted, so that the retry can run', async () => {
    const real = IDBObjectStore.prototype.put
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['put']>
    ) {
      const request = real.apply(this, args)
      const keepAlive = () => {
        this.get('none').onsuccess = keepAlive
      }
      keepAlive()
      return request
    })
    const saved = db.saveDrawing(sample)
    await settle()
    expect(await after(4000, saved)).toBe(true)
    expect(await db.listDrawings()).toEqual([sample])
  })

  test('an open answered after the write was given up does not replace a newer value', async () => {
    const { release } = slowOpen(2)
    ;({ db } = await load())
    await after(8000, db.setSettings({ level: 2 }))
    await db.setSettings({ level: 3 })
    release()
    await settle()
    expect((await db.readSettings())?.level).toBe(3)
  })

  test('a write that committed without saying so is not applied twice', async () => {
    await db.addAttempt(attempt(1))
    const real = IDBDatabase.prototype.transaction
    vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementationOnce(function (
      this: IDBDatabase,
      ...args: Parameters<IDBDatabase['transaction']>
    ) {
      const transaction = real.apply(this, args)
      Object.defineProperties(transaction, { oncomplete: { set: () => {} } })
      return transaction
    })
    const added = db.addAttempt(attempt(2))
    await settle()
    await after(4000, added)
    expect(await db.listAttempts()).toEqual([attempt(1), attempt(2)])
  })
})
