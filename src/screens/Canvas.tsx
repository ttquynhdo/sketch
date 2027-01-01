import { useLayoutEffect, useRef } from 'preact/hooks'
import { releaseCanvas } from '../drawing/surface'

/** Draws on a cleared canvas of `w` by `h` device pixels. `density` is device pixels per CSS pixel. */
export type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, density: number) => void

/**
 * A still picture. CSS gives it its size, and it is painted again when that changes. Keep `paint`
 * the same function for as long as the picture is the same.
 */
export function Canvas({ paint }: { paint: Painter }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const draw = () => {
      const density = window.devicePixelRatio || 1
      const w = Math.round(canvas.clientWidth * density)
      const h = Math.round(canvas.clientHeight * density)
      // Also clears it.
      canvas.width = w
      canvas.height = h
      if (w > 0 && h > 0) paint(ctx, w, h, density)
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => {
      observer.disconnect()
      releaseCanvas(canvas)
    }
  }, [paint])

  // The name next to it says what it shows.
  return <canvas ref={ref} class="picture" aria-hidden="true" />
}
