import type { Ink } from '../../drawing/render'
import { createSession } from '../../guide/session'
import type { Drawing, InProgress } from '../../storage/db'
import { listResumable } from '../../storage/unfinished'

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
