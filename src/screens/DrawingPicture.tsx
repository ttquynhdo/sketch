import { useCallback } from 'preact/hooks'
import { drawUserStroke, type Ink } from '../drawing/render'
import type { StageRect } from '../drawing/surface'
import { STAGE_ASPECT } from '../geometry/path'
import { Canvas, type Painter } from './Canvas'

// Stage units kept free around ink that left the stage, for the width of the line.
const MARGIN = 0.03
// CSS pixels. Pictures on a stage at least this tall show lines as wide as they were drawn.
const FULL_HEIGHT = 600

/** Where the stage lies when the whole of it and all of the ink fit in `w` by `h`, centred. */
export function fitDrawing(strokes: Ink[], w: number, h: number): StageRect {
  let [left, top, right, bottom] = [0, 0, STAGE_ASPECT, 1]
  for (const { pts } of strokes) {
    for (const { x, y } of pts) {
      left = Math.min(left, x - MARGIN)
      top = Math.min(top, y - MARGIN)
      right = Math.max(right, x + MARGIN)
      bottom = Math.max(bottom, y + MARGIN)
    }
  }
  const scale = Math.min(w / (right - left), h / (bottom - top))
  return {
    x: (w - (left + right) * scale) / 2,
    y: (h - (top + bottom) * scale) / 2,
    scale,
  }
}

/** What the person drew, whole, at any size. Keep `strokes` the same array while it is the same drawing. */
export function DrawingPicture({ strokes }: { strokes: Ink[] }) {
  const paint = useCallback<Painter>(
    (ctx, w, h, density) => {
      const r = fitDrawing(strokes, w, h)
      // Relatively bolder when small, or the lines would be too faint to see.
      const bolder = Math.max(1, Math.sqrt((FULL_HEIGHT * density) / r.scale))
      for (const { pts, width, alpha = 1 } of strokes) {
        ctx.globalAlpha = alpha
        drawUserStroke(ctx, r, pts, width * bolder)
      }
    },
    [strokes],
  )
  return <Canvas paint={paint} />
}
