import type { Pt, Stroke } from '../content/types'
import { isClosed, pathLength, samplePath } from '../geometry/path'

export type Grade = 'match' | 'near' | 'off'
export const MATCH_MAX = 0.02 // Stage units; to be tuned on the iPad.
export const NEAR_MAX = 0.05

// Points compared on each stroke.
const SAMPLES = 32
// Starting positions tried between two neighbouring samples of a closed stroke. With only one, a
// perfect circle started between two samples would be measured half a sample spacing off.
const PHASES = 8
// A user loop may miss its start by this share of its length and still count as closed.
const CLOSE_GAP = 0.15
// Where the drawer may have run past the start: this last share of the stroke.
const OVERLAP_TAIL = 0.25

const distance = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)
const straight = (pts: Pt[]) => ({ pts, smooth: false })

/** The mean distance between `target[i]` and the point `at(i)`. */
const meanGap = (target: Pt[], at: (i: number) => Pt) =>
  target.reduce((sum, p, i) => sum + distance(p, at(i)), 0) / target.length

/**
 * The user's stroke as a loop: cut where it comes back closest to its start, then joined to it.
 * Null when it never comes back close enough.
 */
function asLoop(user: Pt[]): Pt[] | null {
  const dense = samplePath(straight(user), SAMPLES * PHASES)
  let end = dense.length - 1
  for (let i = Math.ceil(end * (1 - OVERLAP_TAIL)); i < dense.length; i++) {
    if (distance(dense[i], dense[0]) < distance(dense[end], dense[0])) end = i
  }
  if (distance(dense[end], dense[0]) > CLOSE_GAP * pathLength(user)) return null
  return [...dense.slice(0, end + 1), dense[0]]
}

/** Compares two loops from every starting position, in both directions. */
function loopDeviation(loop: Pt[], target: Stroke): number {
  // The last sample of a loop repeats the first, so it is left out.
  const t = samplePath(target, SAMPLES + 1).slice(0, -1)
  const n = SAMPLES * PHASES
  const u = samplePath(straight(loop), n + 1).slice(0, -1)

  let best = Infinity
  for (let start = 0; start < n; start++) {
    best = Math.min(
      best,
      meanGap(t, (i) => u[(start + i * PHASES) % n]),
      meanGap(t, (i) => u[(start - i * PHASES + n) % n]),
    )
  }
  return best
}

/** The mean distance, in stage units, between the user's stroke and the target. */
export function strokeDeviation(user: Pt[], target: Stroke): number {
  if (user.length === 0) return Infinity

  const t = samplePath(target, SAMPLES)
  const u = samplePath(straight(user), SAMPLES)
  const asDrawn = Math.min(
    meanGap(t, (i) => u[i]),
    meanGap(t, (i) => u[SAMPLES - 1 - i]),
  )
  if (!isClosed(target)) return asDrawn

  // A loop may be started anywhere. By hand it rarely closes exactly, so a nearly closed stroke
  // is also measured with the gap joined or the overrun cut off.
  const loop = asLoop(user)
  return Math.min(asDrawn, loopDeviation(user, target), loop ? loopDeviation(loop, target) : Infinity)
}

/**
 * As `strokeDeviation`, for a target drawn in several pieces, in any order and direction. The pieces
 * should lie on the target, and the target should be covered by them: the worse of the two counts.
 */
export function piecesDeviation(pieces: Pt[][], target: Stroke): number {
  if (pieces.length === 1) return strokeDeviation(pieces[0], target)

  const n = SAMPLES * PHASES
  const t = samplePath(target, n)
  const total = pieces.reduce((sum, p) => sum + pathLength(p), 0)
  // By length, so that a stray mark weighs little.
  const u = pieces.flatMap((p) =>
    samplePath(straight(p), Math.max(2, Math.round((n * pathLength(p)) / (total || 1)))),
  )
  if (u.length === 0) return Infinity
  const nearest = (from: Pt[], to: Pt[]) =>
    from.reduce((sum, p) => sum + Math.min(...to.map((q) => distance(p, q))), 0) / from.length
  return Math.max(nearest(u, t), nearest(t, u))
}

export function grade(deviation: number): Grade {
  if (deviation <= MATCH_MAX) return 'match'
  return deviation <= NEAR_MAX ? 'near' : 'off'
}

export type Attempt = { level: 1 | 2 | 3 | 4; total: number; ok: number; at: number }

const GOOD_SHARE = 0.8
const GOOD_RUN = 3
const WAIT_AFTER_DISMISS = 3

/** `attempts` is ordered oldest first. */
export function shouldSuggestLevelUp(
  attempts: Attempt[],
  level: 1 | 2 | 3 | 4,
  attemptsSinceDismiss: number,
): boolean {
  if (level >= 4 || attemptsSinceDismiss < WAIT_AFTER_DISMISS) return false
  const recent = attempts.filter((a) => a.level === level).slice(-GOOD_RUN)
  return recent.length === GOOD_RUN && recent.every((a) => a.total > 0 && a.ok / a.total >= GOOD_SHARE)
}
