import { useLayoutEffect, useRef } from 'preact/hooks'
import type { Pt } from '../../content/types'
import { ERASER_RADIUS, touched } from '../../drawing/eraser'
import { fitPage } from '../../drawing/fit'
import {
  createInk,
  drawEraser,
  drawUserStroke,
  fadeStrokes,
  type Ink,
} from '../../drawing/render'
import { createSurface, type Surface } from '../../drawing/surface'

type Props = {
  strokes: Ink[]
  /** The strokes of an older page, once it has been taken up. */
  older: Ink[] | null
  tool: { width: number; eraser: boolean }
  /** Takes no strokes for now. */
  still: boolean
  onBegin(): void
  onStroke(stroke: Ink): void
  onErase(path: Pt[]): void
}

/** A white sheet with nothing on it but what the person draws. */
export function FreePaper(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const surface = useRef<Surface | null>(null)
  // Renders happen before the next frame, so what is painted is never behind.
  const latest = useRef(props)
  latest.current = props

  useLayoutEffect(() => {
    const ink = createInk()
    // What the pointer is doing, from when it came down, whatever is chosen meanwhile.
    let erasing: { seen: number; hit: Set<Ink> } | null = null

    surface.current = createSurface(canvas.current!, {
      tool: () => latest.current.tool,
      onBegin() {
        erasing = latest.current.tool.eraser ? { seen: 0, hit: new Set() } : null
        latest.current.onBegin()
      },
      onStroke(pts, width) {
        if (erasing) latest.current.onErase(pts)
        else latest.current.onStroke({ pts, width })
      },
      rect(w, h, live) {
        const { strokes } = latest.current
        return fitPage(live && !erasing ? [...strokes, { pts: live, width: 0 }] : strokes, w, h)
      },
      paint(ctx, r, live, liveWidth) {
        const { strokes } = latest.current
        ink(ctx, r, strokes)
        if (!live) return
        if (!erasing) return drawUserStroke(ctx, r, live, liveWidth)
        // Only the newest part of the way, joined to what was looked at before.
        const path = live.slice(Math.max(0, erasing.seen - 1))
        for (const s of touched(path, strokes)) erasing.hit.add(s)
        erasing.seen = live.length
        // They go when the eraser is lifted: taking them out now would mean drawing all others again.
        fadeStrokes(ctx, r, strokes.filter((s) => erasing!.hit.has(s)))
        const tip = live.at(-1)
        if (tip) drawEraser(ctx, r, tip, ERASER_RADIUS)
      },
    })
    return () => {
      surface.current?.destroy()
      ink.release()
    }
  }, [])

  useLayoutEffect(() => surface.current?.redraw(), [props.strokes])

  // It may have been drawn with the iPad held the other way.
  useLayoutEffect(() => {
    if (props.older) surface.current?.refit()
  }, [props.older])

  return <canvas ref={canvas} class="paper" data-still={props.still || undefined} />
}
