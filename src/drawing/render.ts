/**
 * Everything drawn on the page: the person's own strokes and the guides.
 *
 * Points are in stage units; `r` says where the stage lies on the canvas.
 *
 * Widths are in CSS pixels on a stage 600 CSS pixels tall, and scale with the stage. A stroke saved
 * with width 4 is 4 px wide on such a stage and 1 px wide on a 150 px tall one, so a drawing keeps
 * its look at any size. Device pixels need no extra care: a stage of 1200 device pixels that shows
 * as 600 CSS pixels gives 8 device pixels, which is 4 CSS pixels.
 *
 * No function sets `globalAlpha`, so the caller can fade any of them with it.
 */
import type { Pt, Step, Stroke } from '../content/types'
import { pathLength, samplePath } from '../geometry/path'
import { releaseCanvas, stageRect, toCanvas, type StageRect } from './surface'

export const REFERENCE_HEIGHT = 600
// Points per stage unit when a curve is turned into short straight pieces.
const CURVE_DENSITY = 150

// A dark warm pencil for the person; a quiet blue-grey for the guides, which also differ in form:
// broken lines, hollow dots, a broad soft band.
const INK = '#3b352c'
export const GUIDE = '#5f8ba3'
const GUIDE_CONSTRUCTION = '#8fb0c0'
const GHOST = '#a9c6d4'
const GHOST_CONSTRUCTION = '#c6d9e2'

const px = (width: number, r: StageRect) => (width * r.scale) / REFERENCE_HEIGHT

// Guides do not change, and are drawn again in every frame.
const traced = new WeakMap<Stroke, Pt[]>()

/** The stroke as a polyline. Straight-sided strokes keep their exact corners. */
function trace(s: Stroke): Pt[] {
  if (!s.smooth) return s.pts
  let pts = traced.get(s)
  if (!pts) {
    pts = samplePath(s, Math.ceil(pathLength(s.pts) * CURVE_DENSITY) + 2)
    traced.set(s, pts)
  }
  return pts
}

/** The first part of a polyline, by length. Always has at least the starting point. */
function firstPart(pts: Pt[], fraction: number): Pt[] {
  let left = pathLength(pts) * Math.min(1, Math.max(0, fraction))
  const out = [pts[0]]
  for (let i = 1; i < pts.length && left > 0; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    const t = length <= left ? 1 : left / length
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    left -= length
  }
  return out
}

function line(
  ctx: CanvasRenderingContext2D,
  r: StageRect,
  pts: Pt[],
  style: { color: string; lineWidth: number; dash?: number[] },
) {
  if (pts.length === 0) return
  ctx.save()
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash(style.dash ?? [])
  ctx.beginPath()
  pts.forEach((p, i) => {
    const c = toCanvas(p, r)
    if (i === 0) ctx.moveTo(c.x, c.y)
    else ctx.lineTo(c.x, c.y)
  })
  ctx.stroke()
  ctx.restore()
}

function disc(ctx: CanvasRenderingContext2D, r: StageRect, p: Pt, radius: number, color: string) {
  const c = toCanvas(p, r)
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(c.x, c.y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** The person's own stroke. A single point is a dot. */
export function drawUserStroke(
  ctx: CanvasRenderingContext2D,
  r: StageRect,
  pts: Pt[],
  width: number,
): void {
  if (pts.length === 0) return
  const lineWidth = px(width, r)
  if (pts.length === 1) return disc(ctx, r, pts[0], lineWidth / 2, INK)

  ctx.save()
  ctx.strokeStyle = INK
  ctx.lineWidth = lineWidth
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([])
  ctx.beginPath()
  const c = pts.map((p) => toCanvas(p, r))
  ctx.moveTo(c[0].x, c[0].y)
  // Curving from middle to middle, with the points as handles, rounds off the sampling steps.
  for (let i = 1; i < c.length - 1; i++) {
    ctx.quadraticCurveTo(c[i].x, c[i].y, (c[i].x + c[i + 1].x) / 2, (c[i].y + c[i + 1].y) / 2)
  }
  // Straight to the last point, so the line reaches the pen.
  ctx.lineTo(c[c.length - 1].x, c[c.length - 1].y)
  ctx.stroke()
  ctx.restore()
}

/** Fades strokes that are on the canvas already, whatever lies behind it. */
export function fadeStrokes(ctx: CanvasRenderingContext2D, r: StageRect, strokes: Ink[]): void {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = 0.8
  // A little wider, to reach the soft edge of the line too.
  for (const s of strokes) drawUserStroke(ctx, r, s.pts, s.width + 1)
  ctx.restore()
}

/** Where the eraser is. `radius` is in stage units. */
export function drawEraser(ctx: CanvasRenderingContext2D, r: StageRect, p: Pt, radius: number): void {
  const c = toCanvas(p, r)
  ctx.save()
  ctx.strokeStyle = GUIDE
  ctx.lineWidth = px(1.5, r)
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(c.x, c.y, radius * r.scale, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** How light the person's construction strokes are, on the page and in pictures of unfinished drawings. */
export const CONSTRUCTION_ALPHA = 0.35

/** A finished stroke. `alpha` below 1 makes it lighter, as for construction strokes. */
export type Ink = { pts: Pt[]; width: number; alpha?: number }

export type InkLayer = {
  (ctx: CanvasRenderingContext2D, r: StageRect, strokes: Ink[]): void
  release(): void
}

/**
 * Draws finished strokes from a kept picture of them. Turning a hundred strokes into pixels takes far
 * longer than a frame, so while the pen moves they are only copied; a new stroke is added to the
 * picture, and it is made again only when strokes are removed or changed, or the canvas is resized.
 *
 * Use one per canvas, in `paint`, and draw the live stroke and the guides directly. A picture with
 * many strokes that stays on screen, such as a thumbnail, belongs on a canvas of its own.
 * Strokes are recognised by their `pts` array, which must not be changed in place.
 * Call `release` when the canvas is gone, to give back the memory of the picture.
 */
export function createInk(): InkLayer {
  const layer = document.createElement('canvas')
  const kept = layer.getContext('2d')
  let drawn: Ink[] = []
  let at: StageRect | null = null

  const draw = (ctx: CanvasRenderingContext2D, r: StageRect, s: Ink) => {
    ctx.save()
    ctx.globalAlpha *= s.alpha ?? 1
    drawUserStroke(ctx, r, s.pts, s.width)
    ctx.restore()
  }
  const same = (a: Ink, b: Ink | undefined) =>
    a.pts === b?.pts && a.width === b.width && a.alpha === b.alpha

  const paint = (ctx: CanvasRenderingContext2D, r: StageRect, strokes: Ink[]) => {
    if (!kept) return strokes.forEach((s) => draw(ctx, r, s))

    const { width, height } = ctx.canvas
    const moved = at?.x !== r.x || at.y !== r.y || at.scale !== r.scale
    if (layer.width !== width || layer.height !== height) {
      layer.width = width
      layer.height = height
      drawn = []
    } else if (moved || !drawn.every((s, i) => same(s, strokes[i]))) {
      kept.clearRect(0, 0, width, height)
      drawn = []
    }
    at = r
    for (const s of strokes.slice(drawn.length)) draw(kept, r, s)
    drawn = [...strokes]
    ctx.drawImage(layer, 0, 0)
  }
  const release = () => {
    releaseCanvas(layer)
    drawn = []
  }
  return Object.assign(paint, { release })
}

/** Level 1: a dashed line to trace. `strong` is for construction lines that have to stand out. */
export function drawDashed(ctx: CanvasRenderingContext2D, r: StageRect, s: Stroke, strong = false): void {
  const light = s.construction && !strong
  // Round caps make each dash longer, and each gap shorter, by the line width.
  line(ctx, r, trace(s), {
    color: light ? GUIDE_CONSTRUCTION : GUIDE,
    lineWidth: px(light ? 2 : 3, r),
    dash: [px(8, r), px(10, r)],
  })
}

/** The picture to find shapes in: whole, and pale enough to draw over. */
export function drawPale(ctx: CanvasRenderingContext2D, r: StageRect, s: Stroke): void {
  line(ctx, r, trace(s), { color: GHOST, lineWidth: px(3, r) })
}

/** Four corners around where the picture goes on an empty page. */
export function drawCorners(ctx: CanvasRenderingContext2D, r: StageRect, strokes: Stroke[]): void {
  const pts = strokes.flatMap(trace)
  const [xs, ys] = [pts.map((p) => p.x), pts.map((p) => p.y)]
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const arm = Math.min(0.05, (right - left) / 4, (bottom - top) / 4)
  for (const [x, dx] of [[left, arm], [right, -arm]]) {
    for (const [y, dy] of [[top, arm], [bottom, -arm]]) {
      line(ctx, r, [{ x: x + dx, y }, { x, y }, { x, y: y + dy }], { color: GUIDE, lineWidth: px(2.5, r) })
    }
  }
}

/** Level 2: hollow dots, so they never look like a dot the person drew. */
export function drawDots(ctx: CanvasRenderingContext2D, r: StageRect, dots: Pt[]): void {
  ctx.save()
  ctx.strokeStyle = GUIDE
  ctx.lineWidth = px(2.5, r)
  ctx.setLineDash([])
  for (const dot of dots) {
    const c = toCanvas(dot, r)
    ctx.beginPath()
    ctx.arc(c.x, c.y, px(7, r), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

/** Level 3: the stroke drawing itself, as a broad soft band led by a dot. `progress` goes from 0 to 1. */
export function drawGhost(
  ctx: CanvasRenderingContext2D,
  r: StageRect,
  s: Stroke,
  progress: number,
): void {
  if (s.pts.length === 0) return
  const pts = firstPart(trace(s), progress)
  line(ctx, r, pts, {
    color: s.construction ? GHOST_CONSTRUCTION : GHOST,
    lineWidth: px(s.construction ? 6 : 9, r),
  })
  disc(ctx, r, pts[pts.length - 1], px(6, r), s.construction ? GUIDE_CONSTRUCTION : GUIDE)
}

/**
 * The finished picture, small. The whole stage is fitted and centred in `box` (pixels of ctx), so
 * `stageRect(box.w, box.h)` also tells where any part of the picture lies in it. Construction
 * strokes are left out unless asked for; the picture is then pale beneath them.
 */
export function drawThumbnail(
  ctx: CanvasRenderingContext2D,
  steps: Step[],
  box: { x: number; y: number; w: number; h: number },
  o: { showConstruction?: boolean } = {},
): void {
  if (box.w <= 0 || box.h <= 0) return
  const fitted = stageRect(box.w, box.h)
  const r = { ...fitted, x: box.x + fitted.x, y: box.y + fitted.y }
  // Relatively bolder when small, or the lines would be too faint to see.
  const lineWidth = 0.2 * Math.sqrt(r.scale)
  const strokes = steps.flatMap((step) => step.strokes)
  const draw = (s: Stroke, color: string) => line(ctx, r, trace(s), { color, lineWidth })
  for (const s of strokes) if (!s.construction) draw(s, o.showConstruction ? GHOST : INK)
  // On top, as it is the shapes that are asked for.
  if (o.showConstruction) for (const s of strokes) if (s.construction) draw(s, GUIDE)
}
