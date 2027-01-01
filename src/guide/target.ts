/**
 * When a target counts as drawn. Only lengths matter, never where the strokes lie. The limits are to
 * be tuned on the iPad; "Tiếp" goes on whatever they say.
 */
import type { Pt, Stroke } from '../content/types'
import { isClosed, pathLength, strokeLength } from '../geometry/path'

/** One stroke of this share of the target is enough, if it has the target's form: open, or closed in itself. */
export const ONE_STROKE_SHARE = 0.6
/** The same for an open target with corners, where one long side alone can be more than that. */
export const ONE_STROKE_CORNERED_SHARE = 0.7
/** Several pieces have to add up to this share of a curve. */
export const OPEN_SHARE = 0.6
export const CLOSED_SHARE = 0.9
/** With corners, all sides are needed: no more may be missing than half the shortest one, or this limit. */
export const CORNERED_SHARE_MAX = 0.97
/** A stroke is closed in itself when its ends are no further apart than this share of its length. */
export const LOOP_GAP_MAX = 0.15

/** The length of the shortest side, or null for a curve or a single line, which have no corners. */
function shortestSide({ pts, smooth }: Stroke): number | null {
  if (smooth || pts.length < 3) return null
  return Math.min(...pts.slice(1).map((p, i) => pathLength([pts[i], p])))
}

/** Whether these pieces, the newest last, are enough for the target. */
export function completes(pieces: Pt[][], target: Stroke): boolean {
  const whole = strokeLength(target)
  const closed = isClosed(target)
  const side = shortestSide(target)

  const needed =
    side === null
      ? closed ? CLOSED_SHARE : OPEN_SHARE
      : Math.min(CORNERED_SHARE_MAX, 1 - side / 2 / whole)
  const drawn = pieces.reduce((sum, p) => sum + pathLength(p), 0)
  if (drawn >= needed * whole) return true

  const piece = pieces[pieces.length - 1]
  const length = pathLength(piece)
  if (!closed) {
    return length >= (side === null ? ONE_STROKE_SHARE : ONE_STROKE_CORNERED_SHARE) * whole
  }
  if (length < ONE_STROKE_SHARE * whole) return false
  // All sides but the shortest, in one stroke, leave twice this gap. That is not yet the whole shape.
  const gapMax = side === null ? LOOP_GAP_MAX : Math.min(LOOP_GAP_MAX, side / (whole - side) / 2)
  return pathLength([piece[0], piece[piece.length - 1]]) <= gapMax * length
}
