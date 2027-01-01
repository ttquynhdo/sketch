import { getObject, getScene } from '../content'
import type { Bi } from '../content/types'
import type { Ink } from '../drawing/render'
import { isConstruction } from '../guide/session'
import type { InProgress } from '../storage/db'
import { listResumable } from '../storage/unfinished'
import { drawRoute, parseDrawRoute, type DrawTarget } from './draw/route'
import { parseFreeRoute } from './free/entry'

// As light as on the drawing screen.
const CONSTRUCTION_ALPHA = 0.35

/** A drawing left unfinished, as it is shown to go on with. */
export type Unfinished = {
  id: string
  /** Opens this very drawing, also when others were begun at the same address. */
  route: string
  kind: 'object' | 'scene' | 'free'
  /** The object or the scene. A free drawing has neither this nor a name. */
  refId?: string
  name?: Bi
  strokes: Ink[]
}

const targetOf = ({ route }: InProgress) => {
  const [path, query] = route.split('?')
  return parseDrawRoute(path, query)
}

/** Null when nothing is drawn on it, or it is of something no longer in the library. */
function describe(p: InProgress): Unfinished | null {
  const { id, route, session } = p
  if (session.drawn.length === 0) return null
  const [path, query] = route.split('?')
  if (parseFreeRoute(path, query)) return { id, route, kind: 'free', strokes: session.drawn }
  const target = targetOf(p)
  if (!target) return null
  const { kind, id: refId } = target
  const name = (kind === 'scene' ? getScene(refId) : getObject(refId))?.name
  if (!name) return null
  const strokes = session.drawn.map((d) => ({
    pts: d.pts,
    width: d.width,
    alpha: isConstruction(session, d) ? CONSTRUCTION_ALPHA : 1,
  }))
  return { id, route: drawRoute({ ...target, drawing: id }), kind, refId, name, strokes }
}

/** Everything that can be gone on with, touched last first. */
export const listUnfinished = async (): Promise<Unfinished[]> =>
  (await listResumable()).flatMap((p) => describe(p) ?? [])

/**
 * What opening `target` goes on with: the drawing it names. An object opened without naming one goes
 * on with its latest, at whatever level that was; a scene is then always begun anew, as its setup has
 * already offered the unfinished one. `own` is the id of the page that asks.
 */
export async function findLeftOff(target: DrawTarget, own: string): Promise<InProgress | undefined> {
  const { kind, id, drawing } = target
  if (kind === 'scene' && !drawing) return undefined
  return (await listResumable()).find((p) => {
    if (p.id === own || (drawing && p.id !== drawing)) return false
    const of = targetOf(p)
    return of?.kind === kind && of.id === id
  })
}
