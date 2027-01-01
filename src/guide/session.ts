import type { Pt, Stroke } from '../content/types'
import { pathLength } from '../geometry/path'
import type { GuideStep } from '../scene/compose'
import { grade, piecesDeviation, type Grade } from '../scoring/score'
import { completes } from './target'

/** 1 to 3 guide each stroke; 4 is drawing on one's own. */
export type Level = 1 | 2 | 3 | 4
/**
 * At the guided levels, shorter strokes are taken for accidental touches and ignored. When the
 * target itself is short, the limit is half its length instead.
 */
export const MIN_STROKE = 0.01

/**
 * One stroke of the pen. `stepIndex` and `strokeIndex` name the target it was drawn for, which several
 * strokes may share; both are -1 for a stroke drawn on one's own.
 */
export type DrawnStroke = {
  pts: Pt[]
  width: number
  stepIndex: number
  strokeIndex: number
  /**
   * How well all the pieces of the target match it together. Only on the piece that completed the
   * target: the others, and the pieces of a target left partial, have none.
   */
  grade: Grade | null
  /** The level it was drawn at. */
  level: Level
  /** Drawn for a target out of turn: it keeps its look, but is neither graded nor one of its pieces. */
  aside?: true
}

/** Where the session stands. */
type Place = { stepIndex: number; strokeIndex: number; done: boolean }

/** One thing the user did, with the place they were in before it, so that it can be undone. */
export type Action = Place &
  (
    | { kind: 'stroke' | 'skip' | 'finish' }
    // The strokes a restart cleared, with their positions in `drawn`, in rising order.
    | { kind: 'restart'; removed: { index: number; stroke: DrawnStroke }[] }
  )

/** Plain data, so that it can be saved and restored. */
export type Session = {
  steps: GuideStep[]
  level: Level
  stepIndex: number
  strokeIndex: number
  drawn: DrawnStroke[]
  done: boolean
  /** Oldest first. */
  history: Action[]
}

export function createSession(steps: GuideStep[], level: Level): Session {
  return { steps, level, stepIndex: 0, strokeIndex: 0, drawn: [], done: false, history: [] }
}

/** Changes the level only: what has been drawn and the place reached are kept. */
export function setLevel(s: Session, level: Level): Session {
  return { ...s, level }
}

export function currentTarget(s: Session): Stroke | null {
  if (s.level === 4 || s.done) return null
  return s.steps[s.stepIndex]?.strokes[s.strokeIndex] ?? null
}

const place = ({ stepIndex, strokeIndex, done }: Session): Place => ({ stepIndex, strokeIndex, done })

/** Adds to the history an action about to be applied to `s`. */
const record = (s: Session, kind: 'stroke' | 'skip' | 'finish'): Action[] => [
  ...s.history,
  { kind, ...place(s) },
]

/** The start of the next step. After the last step the session is done and stays on that step. */
function nextStep(s: Session): Session {
  const last = s.stepIndex >= s.steps.length - 1
  return { ...s, stepIndex: last ? s.stepIndex : s.stepIndex + 1, strokeIndex: 0, done: last }
}

/** The strokes that count for one target. */
const piecesOf = (s: Session, { stepIndex, strokeIndex }: { stepIndex: number; strokeIndex: number }) =>
  s.drawn.filter(
    (d) => d.stepIndex === stepIndex && d.strokeIndex === strokeIndex && !d.aside,
  )

export function submitStroke(s: Session, pts: Pt[], width = 1): Session {
  if (s.done || pts.length === 0) return s

  if (s.level === 4) {
    // No length limit here: a dot may well be an eye.
    const free: DrawnStroke = { pts, width, stepIndex: -1, strokeIndex: -1, grade: null, level: 4 }
    return { ...s, drawn: [...s.drawn, free], history: record(s, 'stroke') }
  }

  const target = currentTarget(s)
  if (!target) return s
  if (pathLength(pts) < Math.min(MIN_STROKE, pathLength(target.pts) / 2)) return s

  const pieces = [...piecesOf(s, s).map((d) => d.pts), pts]
  const complete = completes(pieces, target)

  const drawn: DrawnStroke = {
    pts,
    width,
    stepIndex: s.stepIndex,
    strokeIndex: s.strokeIndex,
    grade: complete ? grade(piecesDeviation(pieces, target)) : null,
    level: s.level,
  }
  const next = { ...s, drawn: [...s.drawn, drawn], history: record(s, 'stroke') }
  if (!complete) return next
  return s.strokeIndex + 1 < s.steps[s.stepIndex].strokes.length
    ? { ...next, strokeIndex: s.strokeIndex + 1 }
    : nextStep(next)
}

/** Whether this stroke was drawn over a construction line. */
export function isConstruction(s: Session, d: DrawnStroke): boolean {
  return s.steps[d.stepIndex]?.strokes[d.strokeIndex]?.construction === true
}

export function skipStep(s: Session): Session {
  return s.done ? s : nextStep({ ...s, history: record(s, 'skip') })
}

/** Reverts the latest action, whatever it was. */
export function undo(s: Session): Session {
  const last = s.history.at(-1)
  if (!last) return s

  let drawn = s.drawn
  if (last.kind === 'stroke') drawn = drawn.slice(0, -1)
  if (last.kind === 'restart') {
    drawn = [...drawn]
    for (const { index, stroke } of last.removed) drawn.splice(index, 0, stroke)
  }
  const { stepIndex, strokeIndex, done } = last
  return { ...s, stepIndex, strokeIndex, done, drawn, history: s.history.slice(0, -1) }
}

/**
 * Clears a step and goes to its first stroke: the current step, or the one just passed while it is
 * still on screen. Anything drawn since for the steps after it goes too. Strokes drawn on one's own
 * stay. Nothing to do at level 4, or at the start of a step with nothing drawn in it.
 */
export function restartStep(s: Session, step = s.stepIndex): Session {
  if (s.level === 4) return s

  const cleared = (d: DrawnStroke) => d.stepIndex >= step && d.stepIndex <= s.stepIndex
  const passed = step < s.stepIndex || (s.done && s.history.at(-1)?.kind !== 'finish')
  if (!passed && !s.drawn.some(cleared)) return s

  const removed = s.drawn.flatMap((stroke, index) => (cleared(stroke) ? [{ index, stroke }] : []))
  return {
    ...s,
    drawn: s.drawn.filter((d) => !cleared(d)),
    stepIndex: step,
    strokeIndex: 0,
    done: false,
    history: [...s.history, { kind: 'restart', ...place(s), removed }],
  }
}

export function finish(s: Session): Session {
  return s.done ? s : { ...s, done: true, history: record(s, 'finish') }
}

/** For a step of an earlier version of the lesson, whose own words are no longer known. */
const PLAIN_HINT = 'Draw the next part'

/**
 * A stored session with the words of the lesson as it is now. The strokes to draw, the place, the
 * drawing and its history stay as stored. When the lesson has another number of steps now, its words
 * may not fit the stored ones, which then all get the same plain hint.
 */
export function withWords(saved: Session, fresh: GuideStep[]): Session {
  const same = saved.steps.length === fresh.length
  return {
    ...saved,
    steps: saved.steps.map(({ strokes, owner }, i) =>
      same ? { ...fresh[i], strokes } : { hint: PLAIN_HINT, strokes, ...(owner && { owner }) },
    ),
  }
}

/**
 * Takes up `saved` where it was left, with the strokes of `early` on top: they were drawn before
 * `saved` was at hand, and are the first to be undone. Only those drawn for the very target `saved` is
 * at count as progress in it, as more pieces of that target. The others are only there to be seen.
 */
export function takeUp(saved: Session, early: Session): Session {
  const whole = early.drawn.reduce((s, d) => {
    const here = !s.done && d.stepIndex === s.stepIndex && d.strokeIndex === s.strokeIndex
    if (here) return submitStroke(setLevel(s, d.level), d.pts, d.width)
    const seen: DrawnStroke = d.stepIndex < 0 ? d : { ...d, grade: null, aside: true }
    return { ...s, drawn: [...s.drawn, seen], history: record(s, 'stroke') }
  }, saved)
  return setLevel(whole, saved.level)
}

/** Whether everything that is graded was drawn at the level the session is at now, piece by piece. */
export function sameLevelThroughout(s: Session): boolean {
  return s.drawn.every(
    (d) => d.grade === null || piecesOf(s, d).every((piece) => piece.level === s.level),
  )
}

/** Counts the targets that were completed, and those of them that came out close. */
export function summary(s: Session): { total: number; ok: number } {
  const grades = s.drawn.flatMap((d) => (d.grade === null ? [] : [d.grade]))
  return { total: grades.length, ok: grades.filter((g) => g !== 'off').length }
}
