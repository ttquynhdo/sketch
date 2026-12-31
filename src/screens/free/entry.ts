import type { Ink } from '../../drawing/render'
import { createSession } from '../../guide/session'
import { db, type InProgress } from '../../storage/db'
import { latest, saveFinished } from '../../storage/unfinished'

const PATH = '/free'

/** Without an id, a fresh page. With one, the free drawing left unfinished under that id. */
export const freeRoute = (id?: string) => (id ? `${PATH}?d=${encodeURIComponent(id)}` : PATH)

/** Null when `path` is not the free page. */
export function parseFreeRoute(path: string, query = ''): { id?: string } | null {
  if (path !== PATH) return null
  const id = new URLSearchParams(query).get('d')
  return id ? { id } : {}
}

/** To storage, a free drawing is one drawn on one's own without any steps. */
export function unfinishedFree(id: string, strokes: Ink[]): InProgress {
  const drawn = strokes.map(({ pts, width }) => ({
    pts,
    width,
    stepIndex: -1,
    strokeIndex: -1,
    grade: null,
    level: 4 as const,
  }))
  return { id, route: freeRoute(id), session: { ...createSession([], 4), drawn } }
}

export function finishedFree(id: string, strokes: Ink[], createdAt: number): InProgress {
  const entry = unfinishedFree(id, strokes)
  return {
    ...entry,
    session: { ...entry.session, done: true },
    picture: {
      id,
      kind: 'free',
      strokes: strokes.map(({ pts, width }) => ({ pts, width })),
      createdAt,
    },
  }
}

/** The strokes left unfinished under this id, or null. */
export async function findFree(id: string): Promise<Ink[] | null> {
  const [found] = await db.listInProgress(freeRoute(id))
  return found ? found.session.drawn.map(({ pts, width }) => ({ pts, width })) : null
}

/**
 * Moves free drawings that were cut short, as when the app was closed, to the finished ones, as if
 * their page had been left. `except` are the ones that belong to the page now open.
 */
export async function putAwayFree(except: string[] = []): Promise<void> {
  for (const stored of await db.listInProgress()) {
    if (except.includes(stored.id) || !parseFreeRoute(...splitRoute(stored.route))) continue
    const p = latest(stored)
    if (!p || p.session.done || p.session.drawn.length === 0) continue
    await saveFinished(finishedFree(p.id, p.session.drawn, stored.touchedAt ?? Date.now()))
  }
}

const splitRoute = (route: string) => route.split('?') as [string, string?]
