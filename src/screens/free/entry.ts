import type { Ink } from '../../drawing/render'
import { createSession } from '../../guide/session'
import type { Drawing, InProgress } from '../../storage/db'
import { listResumable, saveFinished } from '../../storage/unfinished'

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

export function finishedFree(
  id: string,
  strokes: Ink[],
  createdAt: number,
): InProgress & { picture: Drawing } {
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
  const [found] = await listResumable(freeRoute(id))
  return found ? found.session.drawn.map(({ pts, width }) => ({ pts, width })) : null
}

/**
 * Moves free drawings that were cut short, as when the app was closed, to the finished ones, as if
 * their page had been left. `except` are the ones that belong to the page now open. Gives their
 * pictures without waiting for them to be saved.
 */
export async function putAwayFree(except: string[] = []): Promise<Drawing[]> {
  const cutShort = (await listResumable()).filter(
    (p) =>
      !except.includes(p.id) &&
      p.session.drawn.length > 0 &&
      parseFreeRoute(...splitRoute(p.route)) !== null,
  )
  // All at once, while the list is still how things are, and each with its own stamp.
  return cutShort.map((p) => {
    const finished = finishedFree(p.id, p.session.drawn, p.touchedAt ?? Date.now())
    void saveFinished(finished, p.touchedAt)
    return finished.picture
  })
}

const splitRoute = (route: string) => route.split('?') as [string, string?]
