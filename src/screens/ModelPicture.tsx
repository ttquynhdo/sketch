import { useCallback } from 'preact/hooks'
import type { Step } from '../content/types'
import { drawThumbnail } from '../drawing/render'
import { Canvas, type Painter } from './Canvas'

/** The library's finished picture of an object or a scene. Keep `steps` the same array while it is the same. */
export function ModelPicture({ steps }: { steps: Step[] }) {
  const paint = useCallback<Painter>(
    (ctx, w, h) => drawThumbnail(ctx, steps, { x: 0, y: 0, w, h }),
    [steps],
  )
  return <Canvas paint={paint} />
}
