import { createStore, del, get, set, update, values } from 'idb-keyval'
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

// idb-keyval allows one store per database. Drawings have their own, one entry per drawing, so
// that saving one never rewrites the others. A failed open is not remembered: the next call retries.
const drawings = createStore('sketch-drawings', 'drawings')
const kv = createStore('sketch', 'kv')

/** Storage is a convenience: when it fails, drawing goes on. */
async function read<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load()
  } catch {
    return fallback
  }
}

async function write(save: () => Promise<void>): Promise<void> {
  try {
    await save()
  } catch {
    // Nothing to tell the user, and nothing they could do about it.
  }
}

/** Wishes that differ only in case or outer spaces are the same one. */
const wishKey = (text: string) => text.trim().toLowerCase()

export const db = {
  saveDrawing: (d: Drawing) => write(() => set(d.id, d, drawings)),

  /** Newest first. */
  listDrawings: () =>
    read(async () => (await values<Drawing>(drawings)).sort((a, b) => b.createdAt - a.createdAt), []),

  deleteDrawing: (id: string) => write(() => del(id, drawings)),

  /** Only the newest attempts are kept. */
  addAttempt: (a: Attempt) =>
    write(() =>
      update<Attempt[]>(
        'attempts',
        (old = []) => [...old, a].sort((x, y) => x.at - y.at).slice(-MAX_ATTEMPTS),
        kv,
      ),
    ),

  /** Oldest first. */
  listAttempts: () => read(async () => (await get<Attempt[]>('attempts', kv)) ?? [], []),

  getSettings: (): Promise<Settings> =>
    read(
      async () => ({ ...DEFAULT_SETTINGS, ...(await get<Partial<Settings>>('settings', kv)) }),
      { ...DEFAULT_SETTINGS },
    ),

  // Only what has been set is stored, so that the rest follows the defaults.
  setSettings: (p: Partial<Settings>) =>
    write(() => update<Partial<Settings>>('settings', (old) => ({ ...old, ...p }), kv)),

  /** In the order they were added. */
  getWishlist: () => read(async () => (await get<string[]>('wishlist', kv)) ?? [], []),

  addWish: (text: string) =>
    write(async () => {
      const key = wishKey(text)
      if (!key) return
      await update<string[]>(
        'wishlist',
        (old = []) => (old.some((w) => wishKey(w) === key) ? old : [...old, text.trim()]),
        kv,
      )
    }),

  removeWish: (text: string) =>
    write(() =>
      update<string[]>(
        'wishlist',
        (old = []) => old.filter((w) => wishKey(w) !== wishKey(text)),
        kv,
      ),
    ),

  getInProgress: () =>
    read<InProgress | null>(async () => (await get<InProgress>('inProgress', kv)) ?? null, null),

  setInProgress: (p: InProgress | null) =>
    write(() => (p ? set('inProgress', p, kv) : del('inProgress', kv))),
}
