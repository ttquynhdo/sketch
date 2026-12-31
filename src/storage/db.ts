import { createStore, del, get, set, update, values, type UseStore } from 'idb-keyval'
import type { Bi, Pt } from '../content/types'
import type { Level, Session } from '../guide/session'
import type { Attempt } from '../scoring/score'

export type Drawing = {
  id: string
  kind: 'object' | 'scene' | 'free'
  refId?: string
  name?: Bi
  strokes: { pts: Pt[]; width: number }[]
  level?: Level
  createdAt: number
}

export type Settings = {
  level: Level
  english: boolean
  compareOverlay: boolean
  attemptsSinceDismiss: number
}

export const DEFAULT_SETTINGS: Settings = {
  level: 1,
  english: true,
  compareOverlay: false,
  attemptsSinceDismiss: 3,
}

export type InProgress = { route: string; session: Session; overrides?: Record<string, string> }

const MAX_ATTEMPTS = 200

/**
 * A store that reopens. idb-keyval keeps its connection even after it has stopped working, which
 * iPad Safari causes by dropping it while the app is in the background. An operation that fails is
 * run once more on a new connection, so it must give the same result if the first try was stored.
 */
function reopening(dbName: string, storeName: string) {
  const open = () => {
    const store = createStore(dbName, storeName)
    const handle = {
      connection: undefined as IDBDatabase | undefined,
      use: ((mode, callback) =>
        store(mode, (objectStore) => {
          handle.connection = objectStore.transaction.db
          return callback(objectStore)
        })) as UseStore,
    }
    return handle
  }
  let current = open()

  return async <T>(operation: (store: UseStore, retrying: boolean) => Promise<T>): Promise<T> => {
    const used = current
    try {
      return await operation(used.use, false)
    } catch {
      // Another operation may have reopened already.
      if (used === current) {
        used.connection?.close()
        current = open()
      }
      return operation(current.use, true)
    }
  }
}

// idb-keyval allows one store per database. Drawings have their own, one entry per drawing, so
// that saving one never rewrites the others.
const drawings = reopening('sketch-drawings', 'drawings')
const kv = reopening('sketch', 'kv')

/**
 * Writes run one at a time and reads wait for them, so that a retried write cannot land after one
 * made later. It never rejects.
 */
let writes: Promise<void> = Promise.resolve()

/** Storage is a convenience: when it fails, drawing goes on. */
async function read<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  await writes
  try {
    return await load()
  } catch {
    return fallback
  }
}

function write(save: () => Promise<void>): Promise<void> {
  writes = writes.then(async () => {
    try {
      await save()
    } catch {
      // Nothing to tell the user, and nothing they could do about it.
    }
  })
  return writes
}

const sameAttempt = (a: Attempt, b: Attempt) =>
  a.at === b.at && a.level === b.level && a.total === b.total && a.ok === b.ok

/** Wishes that differ only in case or outer spaces are the same one. */
const wishKey = (text: string) => text.trim().toLowerCase()

export const db = {
  saveDrawing: (d: Drawing) => write(() => drawings((store) => set(d.id, d, store))),

  /** Newest first. */
  listDrawings: () =>
    read(
      async () =>
        (await drawings((store) => values<Drawing>(store))).sort(
          (a, b) => b.createdAt - a.createdAt,
        ),
      [],
    ),

  deleteDrawing: (id: string) => write(() => drawings((store) => del(id, store))),

  /** Only the newest attempts are kept. */
  addAttempt: (a: Attempt) =>
    write(() =>
      kv((store, retrying) =>
        update<Attempt[]>(
          'attempts',
          (old = []) => {
            // The only write that adds: the first try may have been stored after all.
            if (retrying && old.some((o) => sameAttempt(o, a))) return old
            return [...old, a].sort((x, y) => x.at - y.at).slice(-MAX_ATTEMPTS)
          },
          store,
        ),
      ),
    ),

  /** Oldest first. */
  listAttempts: () =>
    read(async () => (await kv((store) => get<Attempt[]>('attempts', store))) ?? [], []),

  getSettings: (): Promise<Settings> =>
    read(
      async () => ({
        ...DEFAULT_SETTINGS,
        ...(await kv((store) => get<Partial<Settings>>('settings', store))),
      }),
      { ...DEFAULT_SETTINGS },
    ),

  // Only what has been set is stored, so that the rest follows the defaults.
  setSettings: (p: Partial<Settings>) =>
    write(() =>
      kv((store) => update<Partial<Settings>>('settings', (old) => ({ ...old, ...p }), store)),
    ),

  /** In the order they were added. */
  getWishlist: () =>
    read(async () => (await kv((store) => get<string[]>('wishlist', store))) ?? [], []),

  addWish: (text: string) =>
    write(async () => {
      const key = wishKey(text)
      if (!key) return
      await kv((store) =>
        update<string[]>(
          'wishlist',
          (old = []) => (old.some((w) => wishKey(w) === key) ? old : [...old, text.trim()]),
          store,
        ),
      )
    }),

  removeWish: (text: string) =>
    write(() =>
      kv((store) =>
        update<string[]>(
          'wishlist',
          (old = []) => old.filter((w) => wishKey(w) !== wishKey(text)),
          store,
        ),
      ),
    ),

  getInProgress: () =>
    read<InProgress | null>(
      async () => (await kv((store) => get<InProgress>('inProgress', store))) ?? null,
      null,
    ),

  setInProgress: (p: InProgress | null) =>
    write(() =>
      kv((store) => (p ? set('inProgress', p, store) : del('inProgress', store))),
    ),
}
