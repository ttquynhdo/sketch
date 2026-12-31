import { useCallback } from 'preact/hooks'
import { fitDrawing } from '../drawing/fit'
import { drawUserStroke, type Ink } from '../drawing/render'
import { Canvas, type Painter } from './Canvas'

// CSS pixels. Pictures on a stage at least this tall show lines as wide as they were drawn.
const FULL_HEIGHT = 600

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
