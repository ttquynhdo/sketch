import type { Pt, Stroke } from '../content/types'
import { pathLength } from '../geometry/path'
import type { GuideStep } from '../scene/compose'
import { grade, strokeDeviation, type Grade } from '../scoring/score'

/** 1 to 3 guide each stroke; 4 is drawing on one's own. */
export type Level = 1 | 2 | 3 | 4
/** At the guided levels, shorter strokes are taken for accidental touches and ignored. */
export const MIN_STROKE = 0.01

/** A stroke drawn on one's own has `stepIndex` and `strokeIndex` -1 and no grade. */
export type DrawnStroke = {
  pts: Pt[]
  width: number
  stepIndex: number
  strokeIndex: number
  grade: Grade | null
}

/** Plain data, so that it can be saved and restored. */
export type Session = {
  steps: GuideStep[]
  level: Level
  stepIndex: number
  strokeIndex: number
  drawn: DrawnStroke[]
  done: boolean
}

export function createSession(steps: GuideStep[], level: Level): Session {
  return { steps, level, stepIndex: 0, strokeIndex: 0, drawn: [], done: false }
}

/** Changes the level only: what has been drawn and the place reached are kept. */
export function setLevel(s: Session, level: Level): Session {
  return { ...s, level }
}

export function currentTarget(s: Session): Stroke | null {
  if (s.level === 4 || s.done) return null
  return s.steps[s.stepIndex]?.strokes[s.strokeIndex] ?? null
}

/** The start of the next step. After the last step the session is done and stays on that step. */
function nextStep(s: Session): Session {
  const last = s.stepIndex >= s.steps.length - 1
  return { ...s, stepIndex: last ? s.stepIndex : s.stepIndex + 1, strokeIndex: 0, done: last }
}

export function submitStroke(s: Session, pts: Pt[], width = 1): Session {
  if (pts.length === 0) return s

  if (s.level === 4) {
    // No length limit here: a dot may well be an eye.
    const free: DrawnStroke = { pts, width, stepIndex: -1, strokeIndex: -1, grade: null }
    return { ...s, drawn: [...s.drawn, free] }
  }

  const target = currentTarget(s)
  if (!target || pathLength(pts) < MIN_STROKE) return s

  const drawn: DrawnStroke = {
    pts,
    width,
    stepIndex: s.stepIndex,
    strokeIndex: s.strokeIndex,
    grade: grade(strokeDeviation(pts, target)),
  }
  const next = { ...s, drawn: [...s.drawn, drawn] }
  return s.strokeIndex + 1 < s.steps[s.stepIndex].strokes.length
    ? { ...next, strokeIndex: s.strokeIndex + 1 }
    : nextStep(next)
}

/** Whether this stroke was drawn over a construction line. */
export function isConstruction(s: Session, d: DrawnStroke): boolean {
  return s.steps[d.stepIndex]?.strokes[d.strokeIndex]?.construction === true
}

export function skipStep(s: Session): Session {
  return s.done ? s : nextStep(s)
}

export function undo(s: Session): Session {
  const last = s.drawn.at(-1)
  if (!last) return s

  const next = { ...s, drawn: s.drawn.slice(0, -1), done: false }
  return last.stepIndex < 0
    ? next
    : { ...next, stepIndex: last.stepIndex, strokeIndex: last.strokeIndex }
}

/**
 * Clears the current step. When nothing has been drawn in it (finishing a step moves straight to
 * the next), clears the step of the latest guided stroke instead. Strokes drawn on one's own stay.
 */
export function restartStep(s: Session): Session {
  const step = s.drawn.some((d) => d.stepIndex === s.stepIndex)
    ? s.stepIndex
    : s.drawn.findLast((d) => d.stepIndex >= 0)?.stepIndex
  if (step === undefined) return s

  const drawn = s.drawn.filter((d) => d.stepIndex !== step)
  return { ...s, drawn, stepIndex: step, strokeIndex: 0, done: false }
}

export function finish(s: Session): Session {
  return s.done ? s : { ...s, done: true }
}

/** Counts the graded strokes, and those of them that came out close to their target. */
export function summary(s: Session): { total: number; ok: number } {
  const grades = s.drawn.flatMap((d) => (d.grade === null ? [] : [d.grade]))
  return { total: grades.length, ok: grades.filter((g) => g !== 'off').length }
}
