import { STAGE_ASPECT } from '../geometry/path'
import type { Ink } from './render'
import { stageRect, toCanvas, type StageRect } from './surface'

// Stage units kept free around ink that left the stage, for the width of the line.
const MARGIN = 0.03
// Pixels. Ink right at the edge of the canvas is still on it.
const EDGE = 1

/** The stage and all of the ink, in stage units. */
function extent(strokes: Ink[]) {
  let [left, top, right, bottom] = [0, 0, STAGE_ASPECT, 1]
  for (const { pts } of strokes) {
    for (const { x, y } of pts) {
      left = Math.min(left, x - MARGIN)
      top = Math.min(top, y - MARGIN)
      right = Math.max(right, x + MARGIN)
      bottom = Math.max(bottom, y + MARGIN)
    }
  }
  return { left, top, right, bottom }
}

/** Width divided by height of the whole of it. */
export function drawingAspect(strokes: Ink[]): number {
  const { left, top, right, bottom } = extent(strokes)
  return (right - left) / (bottom - top)
}

/** Where the stage lies when the whole of it and all of the ink fit in `w` by `h`, centred. */
export function fitDrawing(strokes: Ink[], w: number, h: number): StageRect {
  const { left, top, right, bottom } = extent(strokes)
  const scale = Math.min(w / (right - left), h / (bottom - top))
  return {
    x: (w - (left + right) * scale) / 2,
    y: (h - (top + bottom) * scale) / 2,
    scale,
  }
}

/**
 * Where the stage lies on a page of `w` by `h` with this ink on it: as on a blank page when that shows all
 * of the ink. Otherwise, as when the page has been turned, everything is made to fit.
 */
export function fitPage(strokes: Ink[], w: number, h: number): StageRect {
  const r = stageRect(w, h)
  const shown = strokes.every(({ pts }) =>
    pts.every((p) => {
      const { x, y } = toCanvas(p, r)
      return x >= -EDGE && x <= w + EDGE && y >= -EDGE && y <= h + EDGE
    }),
  )
  return shown ? r : fitDrawing(strokes, w, h)
}
