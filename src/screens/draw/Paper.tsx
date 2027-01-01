import { useLayoutEffect, useRef } from 'preact/hooks'
import type { Pt, Step, Stroke } from '../../content/types'
import {
  CONSTRUCTION_ALPHA,
  createInk,
  drawCorners,
  drawDashed,
  drawDots,
  drawGhost,
  drawPale,
  drawThumbnail,
  drawUserStroke,
} from '../../drawing/render'
import { createSurface, type StageRect, type Surface } from '../../drawing/surface'
import { hintDots } from '../../geometry/path'
import { currentTarget, isConstruction, isSketching, sketchOf, type Session } from '../../guide/session'
import { demoMs } from './demo'
import { picture, REST_MS } from './useDrawing'

const GHOST_FADE_MS = 350
// Stage units. Dots closer than this run into each other.
const MIN_DOT_GAP = 0.03
const LATER_STROKES_ALPHA = 0.4
const COMPARE_ALPHA = 0.3

type Props = {
  session: Session
  /** The page rests on what has just been drawn: what to draw next is not shown yet. */
  resting: boolean
  /** Only the picture itself is left. */
  finished: boolean
  /** Shows the shapes of the lesson on the person's own sketch. */
  shapes: boolean
  /** Shows the model of the stroke just completed. */
  compare: boolean
  /** Level 3: the model stroke runs again whenever this changes. */
  replay: number
  onBegin(): void
  onStroke(pts: Pt[], width: number): void
}

const crowded = (dots: Pt[]) =>
  dots.some((a, i) => dots.slice(i + 1).some((b) => Math.hypot(a.x - b.x, a.y - b.y) < MIN_DOT_GAP))

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)

function faded(ctx: CanvasRenderingContext2D, alpha: number, draw: () => void) {
  ctx.save()
  ctx.globalAlpha = alpha
  draw()
  ctx.restore()
}

/** The sheet the person draws on, with the guide for the stroke to draw next. */
export function Paper(props: Props) {
  const { session, resting, finished, shapes, compare, replay } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const surface = useRef<Surface | null>(null)
  // Renders happen before the next frame, so what is painted is never behind.
  const latest = useRef(props)
  latest.current = props

  const target = resting ? null : currentTarget(session)
  // When the model stroke started running, counted from the first frame that shows it.
  // It may start with a pause, so that one stroke is not on the heels of the other.
  const ghost = useRef<{ target: Stroke; pause: number; since: number | null } | null>(null)
  const before = useRef({ resting, replay })

  useLayoutEffect(() => {
    const ink = createInk()

    const paintGhost = (ctx: CanvasRenderingContext2D, r: StageRect) => {
      if (!ghost.current) return
      const now = performance.now()
      const { target, pause, since } = ghost.current
      ghost.current.since = since ?? now
      const run = now - ghost.current.since - pause
      if (run < 0) {
        surface.current?.redraw()
        return
      }
      const length = demoMs(target)
      if (run >= length + GHOST_FADE_MS) {
        ghost.current = null
        return
      }
      const fade = Math.max(0, run - length) / GHOST_FADE_MS
      faded(ctx, 1 - fade, () => drawGhost(ctx, r, target, easeInOut(Math.min(1, run / length))))
      surface.current?.redraw()
    }

    const paintSketch = (ctx: CanvasRenderingContext2D, r: StageRect, s: Session) => {
      const sketch = sketchOf(s)
      // At level 4 the page is the person's alone; the shapes are on the small picture.
      if (!sketch || s.level === 4) return
      const lines = sketch.lines.flatMap((step) => step.strokes)
      if (s.level === 2) lines.forEach((stroke) => drawPale(ctx, r, stroke))
      // The shapes say where the picture goes just as well.
      else if (!latest.current.shapes) drawCorners(ctx, r, lines)
      if (!latest.current.shapes) return
      for (const { strokes } of sketch.shapes) strokes.forEach((stroke) => drawDashed(ctx, r, stroke, true))
    }

    const paintGuide = (ctx: CanvasRenderingContext2D, r: StageRect, s: Session) => {
      paintSketch(ctx, r, s)
      const target = currentTarget(s)
      if (!target) return
      if (s.level === 1) {
        const later = s.steps[s.stepIndex].strokes.slice(s.strokeIndex + 1)
        faded(ctx, LATER_STROKES_ALPHA, () => later.forEach((stroke) => drawDashed(ctx, r, stroke)))
        drawDashed(ctx, r, target)
      } else if (s.level === 2) {
        const dots = hintDots(target)
        if (crowded(dots)) drawDashed(ctx, r, target)
        else drawDots(ctx, r, dots)
      } else {
        paintGhost(ctx, r)
      }
    }

    surface.current = createSurface(canvas.current!, {
      onBegin: () => latest.current.onBegin(),
      onStroke: (pts, width) => latest.current.onStroke(pts, width),
      paint(ctx, r, live, liveWidth) {
        const { session: s, resting, finished, compare } = latest.current
        // The pieces of a target not yet done are passed over: its model would give it away.
        const last = s.drawn.findLast((d) => d.grade !== null || d.stepIndex < 0)
        const model = last && s.steps[last.stepIndex]?.strokes[last.strokeIndex]
        if (compare && !finished && s.level < 4 && model) {
          faded(ctx, COMPARE_ALPHA, () => drawDashed(ctx, r, model))
        }
        if (!resting) paintGuide(ctx, r, s)
        ink(
          ctx,
          r,
          finished
            ? picture(s)
            : s.drawn.map((d) => ({
                pts: d.pts,
                width: d.width,
                alpha: isConstruction(s, d) ? CONSTRUCTION_ALPHA : 1,
              })),
        )
        if (!live) return
        const light = isSketching(s) || currentTarget(s)?.construction
        faded(ctx, light ? CONSTRUCTION_ALPHA : 1, () => drawUserStroke(ctx, r, live, liveWidth))
      },
    })
    return () => {
      surface.current?.destroy()
      ink.release()
    }
  }, [])

  useLayoutEffect(() => {
    // Right away when asked for, or when the page has only just rested.
    const pause = before.current.resting || before.current.replay !== replay ? 0 : REST_MS
    before.current = { resting, replay }
    ghost.current = target && session.level === 3 ? { target, pause, since: null } : null
    surface.current?.redraw()
  }, [target, session.level, replay, resting])

  useLayoutEffect(() => surface.current?.redraw(), [session, resting, finished, shapes, compare])

  return <canvas ref={canvas} class="paper" data-still={session.done || undefined} />
}

/**
 * The finished picture, small, and the shapes of its sketch if asked for. It lies under the sheet, so
 * the pen draws right over it. `left` moves it out of the way of something at the top right.
 */
export function Sample({ steps, shapes = false, left = false }: { steps: Step[]; shapes?: boolean; left?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const density = window.devicePixelRatio || 1
    canvas.width = Math.round(canvas.clientWidth * density)
    canvas.height = Math.round(canvas.clientHeight * density)
    drawThumbnail(ctx, steps, { x: 0, y: 0, w: canvas.width, h: canvas.height }, { showConstruction: shapes })
  }, [steps, shapes])

  return <canvas ref={ref} class={left ? 'sample left' : 'sample'} />
}
