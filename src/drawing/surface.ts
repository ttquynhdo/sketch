import type { Pt } from '../content/types'
import { STAGE_ASPECT } from '../geometry/path'
import { PointerFilter } from './input'

/** Where the stage lies on a canvas. `scale` is the length of one stage unit, so also the stage's height. */
export type StageRect = { x: number; y: number; scale: number }

/** The largest stage that fits, centred. */
export function stageRect(canvasW: number, canvasH: number): StageRect {
  const scale = Math.min(canvasH, canvasW / STAGE_ASPECT)
  return { x: (canvasW - scale * STAGE_ASPECT) / 2, y: (canvasH - scale) / 2, scale }
}

export function toStage(px: number, py: number, r: StageRect): Pt {
  return { x: (px - r.x) / r.scale, y: (py - r.y) / r.scale }
}

export function toCanvas(p: Pt, r: StageRect): { x: number; y: number } {
  return { x: r.x + p.x * r.scale, y: r.y + p.y * r.scale }
}

/**
 * Gives back the memory of a canvas that is done with. iPad Safari allows a page only so much for all of
 * its canvases, and may otherwise hold on to it for long after the canvas is gone.
 */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0
  canvas.height = 0
}

export type Surface = {
  redraw(): void
  /** Asks `rect` again where the stage lies. A stroke under way is finished first. */
  refit(): void
  destroy(): void
}

const DEFAULT_WIDTH = 3
// CSS pixels. Closer points add no shape, only hand tremor and work for every repaint.
const MIN_STEP = 1.5
const PEN_SEEN_KEY = 'sketch.penSeen'

// Shared by all surfaces, so that a palm is ignored from the first touch on the next screen.
let penSeen = false

function recallPen(): boolean {
  try {
    penSeen ||= localStorage.getItem(PEN_SEEN_KEY) === '1'
  } catch {
    // Storage may be blocked; the flag then lasts until the app is closed.
  }
  return penSeen
}

function rememberPen(): void {
  if (penSeen) return
  penSeen = true
  try {
    localStorage.setItem(PEN_SEEN_KEY, '1')
  } catch {
    // As above.
  }
}

/** Whether fingers draw. They stop once a pen has been used, on this device, until allowed again. */
export const fingersDraw = (): boolean => !recallPen()

/** For drawing areas made from now on. Using a pen turns it off again. */
export function setFingersDraw(on: boolean): void {
  if (!on) return rememberPen()
  penSeen = false
  try {
    localStorage.removeItem(PEN_SEEN_KEY)
  } catch {
    // As above.
  }
}

/**
 * Turns a canvas into a drawing area. CSS must give the canvas its size, without border or padding.
 *
 * `paint` draws the whole page on a cleared canvas, at most once per frame, also while the pen moves:
 * keep it cheap (see createInk in render.ts). `r` and the canvas are in
 * device pixels. `live` is the stroke being drawn, or null; do not keep it, it goes on growing.
 * `liveWidth` is the width that stroke would get if it ended now, so nothing jumps when it does.
 *
 * `onBegin` tells that a stroke has begun, and is not called for touches that do not draw.
 * `onStroke` receives points in stage units and one width for the whole stroke (see render.ts).
 * Its stroke must be part of what `paint` draws by the next frame.
 *
 * `rect` tells where the stage lies on a canvas of this size, both for the pointer and for `paint`. It is
 * asked only when the size changes and after `refit`, so that the page never moves under the pen. A
 * stroke that is then being drawn is passed along.
 */
export function createSurface(
  canvas: HTMLCanvasElement,
  o: {
    onBegin?(): void
    onStroke(pts: Pt[], width: number): void
    paint(ctx: CanvasRenderingContext2D, r: StageRect, live: Pt[] | null, liveWidth: number): void
    tool?: () => { width: number; eraser: boolean }
    rect?(w: number, h: number, live: Pt[] | null): StageRect
  },
): Surface {
  const ctx = canvas.getContext('2d')
  const filter = new PointerFilter(recallPen())
  const listeners = new AbortController()

  // The canvas in CSS pixels, relative to the window. Null until it has a size.
  let place: { left: number; top: number; width: number; height: number; r: StageRect } | null = null
  let hidden = true
  // Whether the canvas shows the latest state, apart from a redraw already asked for.
  let painted = false
  let live: { pts: Pt[]; toolWidth: number; pressure: number; samples: number } | null = null
  let frame = 0
  let refitDue = false

  const strokeWidth = () => (live ? live.toolWidth * (live.pressure / live.samples) : 0)

  const paintNow = () => {
    cancelAnimationFrame(frame)
    frame = 0
    painted = !hidden
    if (!ctx || hidden || !place) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const { r, width } = place
    const density = canvas.width / width
    const onCanvas = { x: r.x * density, y: r.y * density, scale: r.scale * density }
    o.paint(ctx, onCanvas, live && live.pts, strokeWidth())
  }

  const redraw = () => {
    if (frame || listeners.signal.aborted) return
    frame = requestAnimationFrame(paintNow)
  }

  const fit = (width: number, height: number) =>
    (o.rect ?? stageRect)(width, height, live && live.pts)

  const refit = () => {
    refitDue = live !== null
    if (refitDue || !place) return
    place.r = fit(place.width, place.height)
    redraw()
  }

  /** Reads where the canvas is now. A zero size, as during layout, keeps the last known place. */
  const locate = () => {
    const box = canvas.getBoundingClientRect()
    hidden = !(box.width > 0 && box.height > 0)
    if (hidden) return box
    const { left, top, width, height } = box
    const sameSize = place?.width === width && place.height === height
    place = { left, top, width, height, r: sameSize ? place!.r : fit(width, height) }
    return box
  }

  const resize = () => {
    if (listeners.signal.aborted) return
    const before = place?.r
    const box = locate()
    if (hidden) return
    const w = Math.max(1, Math.round(box.width * devicePixelRatio))
    const h = Math.max(1, Math.round(box.height * devicePixelRatio))
    if (canvas.width === w && canvas.height === h && painted && place?.r === before) return
    canvas.width = w
    canvas.height = h
    // Setting the size clears the canvas, so waiting for the next frame would show it blank.
    paintNow()
  }

  /** Adds a sample. The lift carries a position but no pressure. */
  const add = (e: PointerEvent, lift = false) => {
    if (!live || !place) return
    if (!lift) {
      live.pressure += e.pointerType === 'pen' ? 0.5 + e.pressure : 1
      live.samples++
    }
    const p = toStage(e.clientX - place.left, e.clientY - place.top, place.r)
    const last = live.pts.at(-1)
    if (last && Math.hypot(p.x - last.x, p.y - last.y) * place.r.scale < MIN_STEP) return
    live.pts.push(p)
  }

  const finish = () => {
    if (!live) return
    const { pts } = live
    const width = strokeWidth()
    // With this stroke, which the caller does not have yet.
    if (refitDue && place) place.r = fit(place.width, place.height)
    refitDue = false
    live = null
    redraw()
    o.onStroke(pts, width)
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    // The page may have moved the canvas, or resized it just now.
    resize()
    if (hidden) return
    const sameAgain = filter.owns(e.pointerId)
    if (!filter.down(e)) return
    if (filter.penSeen) rememberPen()
    // Whatever another pointer was drawing was the palm, or was never ended: drop it.
    if (sameAgain) finish()
    live = { pts: [], toolWidth: o.tool?.().width ?? DEFAULT_WIDTH, pressure: 0, samples: 0 }
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      // The pointer is already gone. The window still hears the rest of the stroke.
    }
    add(e)
    redraw()
    o.onBegin?.()
  }

  const onMove = (e: PointerEvent) => {
    if (!filter.owns(e.pointerId)) return
    // Missing in some browsers, and empty for some events.
    const all = e.getCoalescedEvents?.() ?? []
    for (const sample of all.length > 0 ? all : [e]) add(sample)
    redraw()
  }

  const onUp = (e: PointerEvent) => {
    if (!filter.owns(e.pointerId)) return
    filter.up(e.pointerId)
    add(e, true)
    finish()
  }

  /** The system took the pointer over: what was drawn is not a stroke. */
  const onCancel = (e: PointerEvent) => {
    if (!filter.owns(e.pointerId)) return
    filter.up(e.pointerId)
    live = null
    if (refitDue) refit()
    redraw()
  }

  /** Also follows every lift and cancel, when the pointer no longer draws. On its own, it ends the stroke. */
  const onLostCapture = (e: PointerEvent) => {
    if (!filter.owns(e.pointerId)) return
    filter.up(e.pointerId)
    finish()
  }

  const { signal } = listeners
  canvas.addEventListener('pointerdown', onDown, { signal })
  // On the window, so that a stroke leaving the canvas still ends if capturing the pointer failed.
  const everywhere = { signal, capture: true }
  window.addEventListener('pointermove', onMove, everywhere)
  window.addEventListener('pointerup', onUp, everywhere)
  window.addEventListener('pointercancel', onCancel, everywhere)
  window.addEventListener('lostpointercapture', onLostCapture, everywhere)

  // iPad Safari: touch listeners must say they are not passive to be able to stop the magnifier and
  // text selection. touchmove keeps Scribble from holding back quick Pencil strokes.
  const block = (e: Event) => e.preventDefault()
  for (const type of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'selectstart']) {
    canvas.addEventListener(type, block, { signal, passive: false })
  }
  canvas.style.touchAction = 'none'
  canvas.style.userSelect = 'none'
  canvas.style.setProperty('-webkit-user-select', 'none')
  canvas.style.setProperty('-webkit-touch-callout', 'none')

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    redraw,
    refit,
    destroy() {
      listeners.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      live = null
      releaseCanvas(canvas)
    },
  }
}
