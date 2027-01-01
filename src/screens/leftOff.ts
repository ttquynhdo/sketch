import { getObject, getScene } from '../content'
import type { Bi } from '../content/types'
import { CONSTRUCTION_ALPHA, type Ink } from '../drawing/render'
import { isConstruction } from '../guide/session'
import type { InProgress } from '../storage/db'
import { listResumable } from '../storage/unfinished'
import { drawRoute, parseDrawRoute, type DrawTarget } from './draw/route'
import { parseFreeRoute } from './free/entry'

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

/** One that cannot be gone on with, as what it is of is no longer in the library. */
type Stranded = { id: string; route: null; name?: undefined; strokes: Ink[] }

export type LeftOff = Unfinished | Stranded

/** Null when nothing is drawn on it. */
function describe(p: InProgress): LeftOff | null {
  const { id, route, session } = p
  if (session.drawn.length === 0) return null
  const [path, query] = route.split('?')
  if (parseFreeRoute(path, query)) return { id, route, kind: 'free', strokes: session.drawn }
  const strokes = session.drawn.map((d) => ({
    pts: d.pts,
    width: d.width,
    alpha: isConstruction(session, d) ? CONSTRUCTION_ALPHA : 1,
  }))
  const target = targetOf(p)
  if (!target) return { id, route: null, strokes }
  const { kind, id: refId } = target
  const name = (kind === 'scene' ? getScene(refId) : getObject(refId))?.name
  if (!name) return { id, route: null, strokes }
  return { id, route: drawRoute({ ...target, drawing: id }), kind, refId, name, strokes }
}

/** Everything left unfinished, touched last first. `unread` is called when some may be missing. */
export const listLeftOff = async (unread?: () => void): Promise<LeftOff[]> =>
  (await listResumable(undefined, unread)).flatMap((p) => describe(p) ?? [])

export const canGoOn = (d: LeftOff): d is Unfinished => d.route !== null

/** Everything that can be gone on with, touched last first. */
export const listUnfinished = async (): Promise<Unfinished[]> => (await listLeftOff()).filter(canGoOn)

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
    // One emptied again is no reason not to begin afresh.
    if (!drawing && p.session.drawn.length === 0) return false
    const of = targetOf(p)
    return of?.kind === kind && of.id === id
  })
}
