import type { Pt, Step, Stroke } from '../content/types'

/** The stage has height 1 and this width. */
export const STAGE_ASPECT = 4 / 3
/** A position and size in stage units. */
export type Frame = { x: number; y: number; w: number; h: number }

// Straight pieces used to approximate the curve between two control points.
const CURVE_STEPS = 32
const HINT_DOTS = 5
// Neighbouring points closer than this are one point.
const SAME_SPOT = 1e-9

const distance = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)

/**
 * One point of a centripetal Catmull-Rom segment from p1 (t = 0) to p2 (t = 1).
 * p1 and p2 must differ; p0 may equal p1, and p3 may equal p2.
 */
function catmullRom(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  // Knots spaced by the square root of each chord keep uneven spacing from overshooting.
  const k01 = Math.sqrt(distance(p0, p1))
  const k12 = Math.sqrt(distance(p1, p2))
  const k23 = Math.sqrt(distance(p2, p3))
  // An extrapolated end point can land on the end itself: that difference then counts as zero.
  const per = (difference: number, knots: number) => (knots === 0 ? 0 : difference / knots)
  const at = (v0: number, v1: number, v2: number, v3: number) => {
    const chord = v2 - v1
    const m1 = chord + k12 * (per(v1 - v0, k01) - (v2 - v0) / (k01 + k12))
    const m2 = chord + k12 * (per(v3 - v2, k23) - (v3 - v1) / (k12 + k23))
    return v1 + t * (m1 + t * (3 * chord - 2 * m1 - m2 + t * (m1 + m2 - 2 * chord)))
  }
  return { x: at(p0.x, p1.x, p2.x, p3.x), y: at(p0.y, p1.y, p2.y, p3.y) }
}

/** The point before `a` on the parabola through a, b, c. It keeps an open curve bending up to its end. */
const beyond = (a: Pt, b: Pt, c: Pt): Pt => ({
  x: 3 * a.x - 3 * b.x + c.x,
  y: 3 * a.y - 3 * b.y + c.y,
})

/** A dense polyline that follows the stroke as it is drawn on screen. */
function outline(s: Stroke): Pt[] {
  if (!s.smooth) return s.pts
  // A repeated point adds nothing to the shape and would leave a segment without a direction.
  const pts = s.pts.filter((p, i) => i === 0 || distance(s.pts[i - 1], p) > SAME_SPOT)
  if (pts.length < 3) return pts

  // A closed stroke repeats its first point; the neighbours wrap around it so the join is smooth.
  const closed = isClosed(s)
  const last = pts.length - 1
  const before = closed ? pts[last - 1] : beyond(pts[0], pts[1], pts[2])
  const after = closed ? pts[1] : beyond(pts[last], pts[last - 1], pts[last - 2])
  const control = [before, ...pts, after]

  const out: Pt[] = [pts[0]]
  for (let i = 1; i <= last; i++) {
    for (let k = 1; k < CURVE_STEPS; k++) {
      out.push(catmullRom(control[i - 1], control[i], control[i + 1], control[i + 2], k / CURVE_STEPS))
    }
    // The control point itself, free of rounding.
    out.push(control[i + 1])
  }
  return out
}

/** `n` points evenly spaced along the stroke, including both ends. */
export function samplePath(s: Stroke, n: number): Pt[] {
  const pts = outline(s)
  if (pts.length === 0) return []
  const total = pathLength(pts)

  let segment = 1
  let walked = 0 // Length of the outline before the current segment.
  return Array.from({ length: n }, (_, i) => {
    if (i === 0 || total === 0) return { ...pts[0] }
    if (i === n - 1) return { ...pts[pts.length - 1] }

    const target = (total * i) / (n - 1)
    let length = distance(pts[segment - 1], pts[segment])
    while (segment < pts.length - 1 && walked + length < target) {
      walked += length
      segment++
      length = distance(pts[segment - 1], pts[segment])
    }
    const a = pts[segment - 1]
    const b = pts[segment]
    const t = length === 0 ? 0 : (target - walked) / length
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  })
}

export function pathLength(pts: Pt[]): number {
  return pts.slice(1).reduce((sum, p, i) => sum + distance(pts[i], p), 0)
}

/** The length of the stroke as it is drawn on screen, curves included. */
export const strokeLength = (s: Stroke): number => pathLength(outline(s))

export function isClosed(s: Stroke): boolean {
  return s.pts.length > 1 && distance(s.pts[0], s.pts[s.pts.length - 1]) < 1e-6
}

/** The dots shown at guidance level 2. A closed stroke does not get a second dot on its start. */
export function hintDots(s: Stroke): Pt[] {
  const dots = s.pts.length <= HINT_DOTS ? s.pts : samplePath(s, HINT_DOTS)
  return isClosed(s) ? dots.slice(0, -1) : dots
}

/** The largest frame with this width / height ratio that fits in `box`, centred horizontally. */
export function fitFrame(aspect: number, box: Frame, align: 'center' | 'bottom'): Frame {
  const w = Math.min(box.w, box.h * aspect)
  const h = w / aspect
  const spare = box.h - h
  return { x: box.x + (box.w - w) / 2, y: box.y + (align === 'bottom' ? spare : spare / 2), w, h }
}

/** Maps steps from an object's [0, 1] frame coordinates onto the stage. */
export function placeSteps(steps: Step[], frame: Frame): Step[] {
  const place = (p: Pt): Pt => ({ x: frame.x + p.x * frame.w, y: frame.y + p.y * frame.h })
  return steps.map((step) => ({
    ...step,
    strokes: step.strokes.map((s) => ({ ...s, pts: s.pts.map(place) })),
  }))
}
