import type { Pt } from '../content/types'
import { REFERENCE_HEIGHT, type Ink } from './render'

/** Stage units: about 12 CSS pixels on an iPad. */
export const ERASER_RADIUS = 0.02

type Box = { left: number; top: number; right: number; bottom: number }

function boxOf(pts: Pt[]): Box {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  for (const { x, y } of pts) {
    box.left = Math.min(box.left, x)
    box.top = Math.min(box.top, y)
    box.right = Math.max(box.right, x)
    box.bottom = Math.max(box.bottom, y)
  }
  return box
}

const near = (a: Box, b: Box, reach: number) =>
  a.left - reach <= b.right &&
  b.left - reach <= a.right &&
  a.top - reach <= b.bottom &&
  b.top - reach <= a.bottom

function pointToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length2 = dx * dx + dy * dy
  const t = length2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2
  const at = Math.min(1, Math.max(0, t))
  return Math.hypot(p.x - a.x - at * dx, p.y - a.y - at * dy)
}

/** Which side of the line from a to b the point is on. */
const side = (a: Pt, b: Pt, p: Pt) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x))

function segmentDistance(a: Pt, b: Pt, c: Pt, d: Pt): number {
  if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return 0
  return Math.min(
    pointToSegment(a, c, d),
    pointToSegment(b, c, d),
    pointToSegment(c, a, b),
    pointToSegment(d, a, b),
  )
}

/** The pieces of a line. A dot is one piece without length. */
const pieces = (pts: Pt[]): [Pt, Pt][] =>
  pts.length === 1 ? [[pts[0], pts[0]]] : pts.slice(1).map((p, i) => [pts[i], p])

// Strokes do not change, and are looked at again with every move of the eraser.
const boxes = new WeakMap<Pt[], Box>()

/** The strokes that an eraser moved along `path` has touched. Quick moves leave no gaps. */
export function touched<T extends Ink>(path: Pt[], strokes: T[]): T[] {
  if (path.length === 0) return []
  const swept = boxOf(path)
  const moves = pieces(path).map(([a, b]) => ({ a, b, box: boxOf([a, b]) }))

  return strokes.filter(({ pts, width }) => {
    let box = boxes.get(pts)
    if (!box) boxes.set(pts, (box = boxOf(pts)))
    const reach = ERASER_RADIUS + width / REFERENCE_HEIGHT / 2
    if (!near(box, swept, reach)) return false
    const close = moves.filter((m) => near(box, m.box, reach))
    return (
      close.length > 0 &&
      pieces(pts).some(([c, d]) => close.some(({ a, b }) => segmentDistance(a, b, c, d) <= reach))
    )
  })
}
