import { useEffect, useMemo, useState } from 'preact/hooks'
import { allObjects, allScenes, getObject, getScene } from '../content'
import type { SceneDef, Slot } from '../content/types'
import { STAGE_ASPECT } from '../geometry/path'
import type { Level } from '../guide/session'
import { sceneGuide } from '../scene/compose'
import { loadSettings, useSettings } from '../storage/settings'
import { BiText } from './BiText'
import { Name } from './draw/Name'
import { drawRoute } from './draw/route'
import { listUnfinished, type Unfinished } from './leftOff'
import { ModelPicture } from './ModelPicture'
import { ObjectFace } from './ObjectCard'
import { ResumeCard } from './ResumeCard'
import { sceneRoute } from './sceneRoute'
import { TopBar } from './TopBar'

type Swaps = Record<string, string>

// How long the buttons wait to know whether there is an unfinished drawing, which goes above them.
const PATIENCE_MS = 800

/**
 * Choosing what goes into a scene, and how to draw it. It is ready to be drawn as it is.
 * `overrides` are the swaps to begin with, from slot ids to object ids.
 */
export function SceneSetup({ id, overrides }: { id: string; overrides?: Swaps }) {
  const scene = getScene(id)
  if (scene) return <Setup scene={scene} initial={overrides} />
  return (
    <main class="screen">
      <p>This scene isn't here yet. Would you like to choose another one?</p>
      <a class="button" href="#/">
        Back to Home
      </a>
    </main>
  )
}

/** The drawing of this scene left last, whatever its level and swaps. Undefined until that is known. */
function useLeftOff(sceneId: string) {
  const [found, setFound] = useState<Unfinished | null | undefined>(undefined)
  // Storage was slow: the buttons are there already, and must not move any more.
  const [late, setLate] = useState(false)
  useEffect(() => {
    let here = true
    const timer = setTimeout(() => setLate(true), PATIENCE_MS)
    void listUnfinished().then((all) => {
      clearTimeout(timer)
      if (here) setFound(all.find((u) => u.kind === 'scene' && u.refId === sceneId) ?? null)
    })
    return () => {
      here = false
      clearTimeout(timer)
    }
  }, [])
  return { found, late }
}

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`

/** Leaves out what does not exist in this scene or in the library, and what is no swap at all. */
const realSwaps = (scene: SceneDef, swaps: Swaps): Swaps =>
  Object.fromEntries(
    scene.slots
      .map((slot) => [slot.id, swaps[slot.id] ?? slot.objectId, slot.objectId])
      .filter(([, objectId, own]) => objectId !== own && getObject(objectId)),
  )

function Setup({ scene, initial = {} }: { scene: SceneDef; initial?: Swaps }) {
  const { vietnamese, level } = useSettings()
  /** Slot ids to object ids, only for slots that differ from the scene's own. */
  const [overrides, setOverrides] = useState(() => realSwaps(scene, initial))
  const [openId, setOpenId] = useState<string | null>(null)
  const steps = useMemo(() => sceneGuide(scene, overrides, getObject), [scene, overrides])
  const { found, late } = useLeftOff(scene.id)
  const open = scene.slots.find((s) => s.id === openId)

  useEffect(() => void loadSettings(), [])

  function put(slot: Slot, objectId: string) {
    const next = realSwaps(scene, { ...overrides, [slot.id]: objectId })
    setOverrides(next)
    // Kept in the address, so that they are still there when the person comes back to this screen.
    history.replaceState(history.state, '', `#${sceneRoute({ id: scene.id, overrides: next })}`)
  }

  const objectIn = (slot: Slot) => getObject(overrides[slot.id] ?? slot.objectId)
  const start = (at: Level) => `#${drawRoute({ kind: 'scene', id: scene.id, level: at, overrides })}`

  const resume = found && (
    <ResumeCard unfinished={found} class="main">
      <strong>Keep drawing this one</strong>
    </ResumeCard>
  )

  return (
    <main class="screen setup">
      <TopBar back={allScenes.length > 1 ? '#/scene' : '#/'}>
        <Name name={scene.name} vietnamese={vietnamese} class="title" />
      </TopBar>

      <div class="setup-scene" role="group" aria-label="Things in this scene">
        <ModelPicture steps={steps} />
        {scene.slots.map((slot) => {
          const object = objectIn(slot)
          return (
            <button
              key={slot.id}
              type="button"
              class="slot"
              aria-pressed={slot.id === openId}
              style={{
                left: percent(slot.x + slot.w / 2, STAGE_ASPECT),
                top: percent(slot.y + slot.h / 2, 1),
                width: percent(slot.w, STAGE_ASPECT),
                height: percent(slot.h, 1),
              }}
              onClick={() => setOpenId(slot.id === openId ? null : slot.id)}
            >
              <span class="slot-name">
                {object ? <BiText name={object.name} vietnamese={vietnamese} /> : 'Choose something'}
              </span>
            </button>
          )
        })}
      </div>

      {(late || found !== undefined) && (
        <div class="setup-side">
          {!late && resume}
          {!late && resume && <h2>Start a new drawing:</h2>}
          <p class="setup-length">
            <span>About {steps.length} steps</span>. You can take a break any time.
          </p>
          <div class="setup-start">
            <a class={`button ${found ? '' : 'main'}`} href={start(Math.min(level, 3) as Level)}>
              Step by step
              <small>with a guide</small>
            </a>
            <a class="button" href={start(4)}>
              On your own
              <small>with a small picture</small>
            </a>
          </div>

          {open ? (
            <section class="setup-swap">
              <div class="setup-swap-top">
                <h2>What would you like here?</h2>
                {overrides[open.id] && (
                  <button type="button" class="tool" onClick={() => put(open, open.objectId)}>
                    Change it back
                  </button>
                )}
              </div>
              <div class="cards small" role="group" aria-label="Choose something">
                {allObjects.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    class="card"
                    aria-pressed={o === objectIn(open)}
                    onClick={() => put(open, o.id)}
                  >
                    <ObjectFace object={o} vietnamese={vietnamese} />
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <p class="setup-hint">To change something, tap it in the picture.</p>
          )}
          {late && resume}
        </div>
      )}
    </main>
  )
}
