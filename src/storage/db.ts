import { del, get, promisifyRequest, update, values } from 'idb-keyval'
import type { Bi, Pt } from '../content/types'
import type { Level, Session } from '../guide/session'
import type { Attempt } from '../scoring/score'
import { database } from './database'

export type Drawing = {
  id: string
  kind: 'object' | 'scene' | 'free'
  refId?: string
  name?: Bi
  strokes: { pts: Pt[]; width: number }[]
  level?: Level
  createdAt: number
  /** When it was last touched before being saved: tells a newer version from an older one. */
  updatedAt?: number
}

export type Settings = {
  level: Level
  /** Whether the Vietnamese meaning is shown after an English name. */
  vietnamese: boolean
  compareOverlay: boolean
  attemptsSinceDismiss: number
}

export const DEFAULT_SETTINGS: Settings = {
  level: 1,
  vietnamese: true,
  compareOverlay: false,
  attemptsSinceDismiss: 3,
}

/** A drawing that is not yet among the finished ones. */
export type InProgress = {
  /** Its picture will be saved under the same id. */
  id: string
  route: string
  session: Session
  overrides?: Record<string, string>
  /** It has been finished before, and then taken up again. */
  finishedBefore?: boolean
  /** Only when finished: what remains to be saved. */
  picture?: Drawing
  /** Later for whatever was touched later. Set when storing, if it is not set yet. */
  touchedAt?: number
}

const MAX_ATTEMPTS = 200

// idb-keyval allows one store per database. Drawings, finished or not, have their own, one entry per
// drawing, so that saving one never touches the others. A write that fails is otherwise silent: there is
// nothing the user could do about it.
const drawings = database('sketch-drawings', 'drawings')
const unfinished = database('sketch-unfinished', 'drawings')
const kv = database('sketch', 'kv')

let lastTouch = 0
/**
 * A stamp for what has just been touched: the time, but always later than every stamp given or read
 * before. The clock may have been set back since those were stored.
 */
export const touch = () => (lastTouch = Math.max(Date.now(), lastTouch + 1))

/** Takes note of a stamp read from storage, and gives it back. 0 for what was never stamped. */
function known(stamp = 0): number {
  lastTouch = Math.max(lastTouch, stamp)
  return stamp
}

/** Newest first. Null when they could not be read. */
const listUnfinished = () =>
  unfinished.read<InProgress[] | null>(async (store) => {
    const all = await values<InProgress>(store)
    for (const p of all) known(p.touchedAt)
    return all.sort((a, b) => (b.touchedAt ?? 0) - (a.touchedAt ?? 0))
  }, null)

/**
 * The value as it is now, so that what the caller changes later is not stored. A value that cannot
 * be copied throws only when asked for, inside the write.
 */
function snapshot<T>(value: T): () => T {
  try {
    const copy = structuredClone(value)
    return () => copy
  } catch (error) {
    return () => {
      throw error
    }
  }
}

const done = () => {}

const sameAttempt = (a: Attempt, b: Attempt) =>
  a.at === b.at && a.level === b.level && a.total === b.total && a.ok === b.ok

/** A wish as stored. Accented letters can be typed as one character or several: NFC makes one. */
const tidyWish = (text: string) => text.normalize('NFC').trim()

/** Wishes that differ only in case or outer spaces are the same one. */
const wishKey = (text: string) => tidyWish(text).toLowerCase()

export const db = {
  /** True only when the drawing is stored, or a newer version of it already was. */
  saveDrawing(d: Drawing): Promise<boolean> {
    const copy = snapshot(d)
    return drawings.write(async (store) => {
      const drawing = copy()
      const { updatedAt = 0 } = drawing
      await update<Drawing>(
        drawing.id,
        (old) => (old && (old.updatedAt ?? 0) > updatedAt ? old : drawing),
        store,
      )
    })
  },

  /** The `updatedAt` of a finished drawing. 0 when there is none, null when that is not known. */
  drawingVersion: (id: string) =>
    drawings.read<number | null>(
      async (store) => known((await get<Drawing>(id, store))?.updatedAt),
      null,
    ),

  /** Newest first. Null when they could not be read, which is not the same as none. */
  listDrawings: () =>
    drawings.read<Drawing[] | null>(
      async (store) =>
        (await values<Drawing>(store)).sort((a, b) => b.createdAt - a.createdAt),
      null,
    ),

  /**
   * True only when it is gone. With `before`, a version stamped then or later stays, and that is fine
   * too: looked at and deleted in one transaction, so that none can come in between.
   */
  deleteDrawing: (id: string, before = Infinity) =>
    drawings.write((store) =>
      store('readwrite', (objects) => {
        const reading: IDBRequest<Drawing | undefined> = objects.get(id)
        reading.onsuccess = () => {
          if ((reading.result?.updatedAt ?? 0) < before) objects.delete(id)
        }
        return promisifyRequest(objects.transaction)
      }),
    ),

  /** Only the newest attempts are kept. */
  addAttempt(a: Attempt): Promise<void> {
    const copy = snapshot(a)
    return kv
      .write(async (store, retrying) => {
        const attempt = copy()
        await update<Attempt[]>(
          'attempts',
          (old = []) => {
            // The only write that adds: the first try may have been stored after all.
            if (retrying && old.some((o) => sameAttempt(o, attempt))) return old
            return [...old, attempt].sort((x, y) => x.at - y.at).slice(-MAX_ATTEMPTS)
          },
          store,
        )
      })
      .then(done)
  },

  /** Oldest first. */
  listAttempts: () =>
    kv.read(async (store) => (await get<Attempt[]>('attempts', store)) ?? [], []),

  /** The defaults when nothing is stored, and null when that could not be found out. */
  readSettings: () =>
    kv.read<Settings | null>(
      async (store) => ({
        ...DEFAULT_SETTINGS,
        ...(await get<Partial<Settings>>('settings', store)),
      }),
      null,
    ),

  // Only what has been set is stored, so that the rest follows the defaults.
  setSettings(p: Partial<Settings>): Promise<void> {
    const copy = snapshot(p)
    return kv
      .write(async (store) => {
        const part = copy()
        await update<Partial<Settings>>('settings', (old) => ({ ...old, ...part }), store)
      })
      .then(done)
  },

  /** In the order they were added. */
  getWishlist: () => kv.read(async (store) => (await get<string[]>('wishlist', store)) ?? [], []),

  /** True only when the wish is on the stored list. */
  addWish(text: string): Promise<boolean> {
    const key = wishKey(text)
    if (!key) return Promise.resolve(false)
    return kv.write((store) =>
      update<string[]>(
        'wishlist',
        (old = []) => (old.some((w) => wishKey(w) === key) ? old : [...old, tidyWish(text)]),
        store,
      ),
    )
  },

  removeWish: (text: string) =>
    kv
      .write((store) =>
        update<string[]>(
          'wishlist',
          (old = []) => old.filter((w) => wishKey(w) !== wishKey(text)),
          store,
        ),
      )
      .then(done),

  /** The ones that are not finished, of this route when given, newest first. Null as above. */
  listInProgress: async (route?: string): Promise<InProgress[] | null> =>
    (await listUnfinished())?.filter(
      (p) => !p.session.done && (route === undefined || p.route === route),
    ) ?? null,

  /** Finished, but the picture could not be saved yet, or not that we know of. Null as above. */
  listUnsaved: async (): Promise<InProgress[] | null> =>
    (await listUnfinished())?.filter((p) => p.picture !== undefined) ?? null,

  /** The entry with this id as stored, or null. Undefined when that could not be found out. */
  readUnfinished: (id: string) =>
    unfinished.read<InProgress | null | undefined>(
      async (store) => (await get<InProgress>(id, store)) ?? null,
      undefined,
    ),

  /**
   * Replaces the entry with the same id, and no other. True only when it is stored, or one touched
   * later already was.
   */
  setInProgress(p: InProgress): Promise<boolean> {
    const copy = snapshot(p)
    const touchedAt = p.touchedAt ?? touch()
    return unfinished.write(async (store) => {
      const progress = copy()
      await update<InProgress>(
        progress.id,
        (old) => (old && (old.touchedAt ?? 0) > touchedAt ? old : { ...progress, touchedAt }),
        store,
      )
    })
  },

  /** True only when it is gone. */
  dropInProgress: (id: string) => unfinished.write((store) => del(id, store)),
}
