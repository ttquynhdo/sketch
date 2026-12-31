import { useEffect, useRef, useState } from 'preact/hooks'
import type { Ink } from '../../drawing/render'
import { DrawingPicture } from '../DrawingPicture'

/**
 * A picture that is drawn only while it is near the screen. Hundreds at once would take long to
 * draw, and an iPad allows a page only so much memory for canvases.
 */
export function LazyPicture({ strokes }: { strokes: Ink[] }) {
  const place = useRef<HTMLSpanElement>(null)
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => setNear(entries.at(-1)!.isIntersecting),
      { rootMargin: '600px 0px' },
    )
    observer.observe(place.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <span ref={place} class="picture">
      {near && <DrawingPicture strokes={strokes} />}
    </span>
  )
}
