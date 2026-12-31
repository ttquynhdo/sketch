import { del, get, set, update, values } from 'idb-keyval'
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

export type InProgress = {
  route: string
  session: Session
  overrides?: Record<string, string>
  /** Set once it has been finished: finishing it again replaces that drawing. */
  drawingId?: string
}

const MAX_ATTEMPTS = 200

// idb-keyval allows one store per database. Drawings have their own, one entry per drawing, so
// that saving one never rewrites the others. A write that fails is otherwise silent: there is
// nothing the user could do about it.
const drawings = database('sketch-drawings', 'drawings')
const kv = database('sketch', 'kv')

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
  /** True only when the drawing is stored. */
  saveDrawing(d: Drawing): Promise<boolean> {
    const copy = snapshot(d)
    return drawings.write(async (store) => {
      const drawing = copy()
      await set(drawing.id, drawing, store)
    })
  },

  /** Newest first. */
  listDrawings: () =>
    drawings.read(
      async (store) =>
        (await values<Drawing>(store)).sort((a, b) => b.createdAt - a.createdAt),
      [],
    ),

  deleteDrawing: (id: string) => drawings.write((store) => del(id, store)).then(done),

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

  getSettings: (): Promise<Settings> =>
    kv.read(
      async (store) => ({
        ...DEFAULT_SETTINGS,
        ...(await get<Partial<Settings>>('settings', store)),
      }),
      { ...DEFAULT_SETTINGS },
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

  addWish(text: string): Promise<void> {
    const key = wishKey(text)
    if (!key) return Promise.resolve()
    return kv
      .write((store) =>
        update<string[]>(
          'wishlist',
          (old = []) => (old.some((w) => wishKey(w) === key) ? old : [...old, tidyWish(text)]),
          store,
        ),
      )
      .then(done)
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

  getInProgress: () =>
    kv.read<InProgress | null>(
      async (store) => (await get<InProgress>('inProgress', store)) ?? null,
      null,
    ),

  setInProgress(p: InProgress | null): Promise<void> {
    const copy = snapshot(p)
    return kv
      .write(async (store) => {
        const progress = copy()
        await (progress ? set('inProgress', progress, store) : del('inProgress', store))
      })
      .then(done)
  },
}
