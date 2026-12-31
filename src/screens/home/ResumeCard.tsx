import { getObject, getScene } from '../../content'
import type { Bi } from '../../content/types'
import type { Ink } from '../../drawing/render'
import { isConstruction } from '../../guide/session'
import type { InProgress } from '../../storage/db'
import { BiText } from '../BiText'
import { parseDrawRoute } from '../draw/route'
import { DrawingPicture } from '../DrawingPicture'
import { parseFreeRoute } from '../free/entry'

// As light as on the drawing screen.
const CONSTRUCTION_ALPHA = 0.35

export type Unfinished = {
  route: string
  kind: 'object' | 'scene' | 'free'
  /** A free drawing has none. */
  name?: Bi
  strokes: Ink[]
}

/** Null when there is nothing to go on with, or it is of something no longer in the library. */
export function findUnfinished(progress: InProgress | undefined): Unfinished | null {
  if (!progress || progress.session.drawn.length === 0) return null
  const { route, session } = progress
  const [path, query] = route.split('?')
  if (parseFreeRoute(path, query)) return { route, kind: 'free', strokes: session.drawn }
  const target = parseDrawRoute(path, query)
  if (!target) return null
  const { kind, id } = target
  const name = (kind === 'scene' ? getScene(id) : getObject(id))?.name
  if (!name) return null
  const strokes = session.drawn.map((d) => ({
    pts: d.pts,
    width: d.width,
    alpha: isConstruction(session, d) ? CONSTRUCTION_ALPHA : 1,
  }))
  return { route, kind, name, strokes }
}

/** The drawing left unfinished, as it stands. Tapping it goes on from there. */
export function ResumeCard({ unfinished, english }: { unfinished: Unfinished; english: boolean }) {
  const { route, kind, name, strokes } = unfinished
  return (
    <a class="resume" href={`#${route}`}>
      <DrawingPicture strokes={strokes} />
      <span class="resume-words">
        <strong>Vẽ tiếp</strong>
        <span>
          {kind === 'scene' && 'cảnh '}
          {name ? <BiText name={name} english={english} /> : 'tranh tự do'}
        </span>
      </span>
    </a>
  )
}
