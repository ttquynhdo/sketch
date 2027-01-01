import { useLayoutEffect, useRef } from 'preact/hooks'
import { allObjects, allScenes, getObject } from '../content'
import type { Bi, ObjectDef, SceneDef, Slot, Step } from '../content/types'
import { drawThumbnail } from '../drawing/render'
import { stageRect } from '../drawing/surface'
import { STAGE_ASPECT } from '../geometry/path'
import { objectGuide, sceneGuide } from '../scene/compose'
import { BiText } from './BiText'

const STEP_WIDTH = 240
const FINISHED_WIDTH = 640
const NO_SLOTS: Slot[] = []

const both = (b: Bi) => <BiText name={b} vietnamese />

function Picture(props: { steps: Step[]; width: number; showConstruction?: boolean; slots?: Slot[] }) {
  const { steps, width, showConstruction = false, slots = NO_SLOTS } = props
  const ref = useRef<HTMLCanvasElement>(null)
  const height = width / STAGE_ASPECT

  useLayoutEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const density = window.devicePixelRatio || 1
    canvas.width = width * density
    canvas.height = height * density

    const r = stageRect(canvas.width, canvas.height)
    ctx.strokeStyle = getComputedStyle(canvas).getPropertyValue('--line').trim()
    ctx.lineWidth = density
    for (const s of slots) {
      ctx.strokeRect(r.x + s.x * r.scale, r.y + s.y * r.scale, s.w * r.scale, s.h * r.scale)
    }
    drawThumbnail(ctx, steps, { x: 0, y: 0, w: canvas.width, h: canvas.height }, { showConstruction })
  }, [steps, width, height, showConstruction, slots])

  return <canvas ref={ref} style={{ width: `${width}px` }} />
}

function ObjectRow({ object }: { object: ObjectDef }) {
  const guide = objectGuide(object)
  return (
    <section id={object.id}>
      <h2>{both(object.name)}</h2>
      <div class="review-row">
        {guide.map((step, i) => (
          <figure key={i} style={{ width: `${STEP_WIDTH}px` }}>
            <Picture steps={guide.slice(0, i + 1)} width={STEP_WIDTH} showConstruction />
            <figcaption>
              <p>
                {i + 1}. {step.hint}
              </p>
              {step.part && <p>{both(step.part)}</p>}
              {step.why && <p class="review-why">{step.why}</p>}
            </figcaption>
          </figure>
        ))}
        <figure>
          <Picture steps={guide} width={FINISHED_WIDTH} />
        </figure>
      </div>
    </section>
  )
}

function SceneRow({ scene }: { scene: SceneDef }) {
  return (
    <section id={scene.id}>
      <h2>{both(scene.name)}</h2>
      <Picture steps={sceneGuide(scene, {}, getObject)} width={FINISHED_WIDTH} slots={scene.slots} />
    </section>
  )
}

/** For the author: every object step by step, and every scene. Not linked from the app. */
export function Review() {
  return (
    <main class="review">
      <h1>Review drawings</h1>
      {allObjects.map((o) => (
        <ObjectRow key={o.id} object={o} />
      ))}
      {allScenes.map((s) => (
        <SceneRow key={s.id} scene={s} />
      ))}
    </main>
  )
}
