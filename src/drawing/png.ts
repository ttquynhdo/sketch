import { drawingAspect, fitDrawing } from './fit'
import { drawUserStroke, type Ink } from './render'
import { releaseCanvas } from './surface'

// Pixels.
const LONG_SIDE = 2000

/** The whole drawing on white, or null when the browser could not make it. */
export function drawingPng(strokes: Ink[]): Promise<Blob | null> {
  const aspect = drawingAspect(strokes)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(LONG_SIDE * Math.min(1, aspect))
  canvas.height = Math.round(LONG_SIDE / Math.max(1, aspect))
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.resolve(null)

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const r = fitDrawing(strokes, canvas.width, canvas.height)
  for (const { pts, width } of strokes) drawUserStroke(ctx, r, pts, width)
  return new Promise((resolve) =>
    canvas.toBlob((blob) => {
      releaseCanvas(canvas)
      resolve(blob)
    }, 'image/png'),
  )
}
