import type { JSX } from 'preact'
import { useMemo, useState } from 'preact/hooks'
import { getObject, getScene } from '../content'
import type { Bi } from '../content/types'
import { finish, isSketching, restartStep, sketchOf, skipSketches, skipStep, submitStroke, undo, type Level, type Session } from '../guide/session'
import { objectGuide, sceneGuide, type GuideStep } from '../scene/compose'
import { useSettings } from '../storage/settings'
import { Guidance } from './draw/Guidance'
import { LevelPicker } from './draw/LevelPicker'
import { Name } from './draw/Name'
import { Paper, Sample } from './draw/Paper'
import type { DrawTarget } from './draw/route'
import { Sketching } from './draw/Sketching'
import { picture, useDrawing } from './draw/useDrawing'
import { usePalmGuard } from './draw/usePalmGuard'
import { hubRoute } from './hub'
import { sceneRoute } from './sceneRoute'

/** By the level suggested. */
const SUGGESTIONS: Partial<Record<Level, string>> = {
  2: 'Next time, follow the dots?',
  3: 'Next time, watch and then draw?',
  4: 'Next time, draw on your own?',
}

function find({ kind, id, overrides = {} }: DrawTarget): { name: Bi; steps: GuideStep[] } | null {
  if (kind === 'object') {
    const object = getObject(id)
    return object ? { name: object.name, steps: objectGuide(object) } : null
  }
  const scene = getScene(id)
  return scene ? { name: scene.name, steps: sceneGuide(scene, overrides, getObject) } : null
}

/**
 * Where the person is: in the sketch or at the lines, each counted apart. A scene has so many steps
 * that a count would only weigh on the person.
 */
function progress({ steps, level }: Session, shownStep: number, sketching: boolean, scene: boolean): string {
  const sketch = steps.filter((step) => step.sketch).length
  if (sketch === 0) return level === 4 || scene ? '' : `Step ${shownStep + 1} of ${steps.length}`
  if (sketching) return 'Sketch'
  if (level === 4) return 'Draw'
  if (scene) return steps[shownStep].sketch ? 'Sketch' : 'Draw'
  return shownStep < sketch
    ? `Sketch ${shownStep + 1} of ${sketch}`
    : `Draw ${shownStep - sketch + 1} of ${steps.length - sketch}`
}

/** Drawing an object or a scene, with as much guidance as the person wants. */
export function Draw(props: DrawTarget): JSX.Element {
  const found = useMemo(() => find(props), [])
  if (found) return <Drawing target={props} {...found} />
  return (
    <main class="screen">
      <p>This one isn't here yet. Would you like to choose another one?</p>
      <a class="button" href="#/">
        Back to Home
      </a>
    </main>
  )
}

function Drawing({ target, name, steps }: { target: DrawTarget; name: Bi; steps: GuideStep[] }) {
  const { vietnamese, compareOverlay } = useSettings()
  const drawing = useDrawing(target, name, steps)
  const { session, resting, finished, shownStep, act, reveal } = drawing
  const [replay, setReplay] = useState(0)
  const palm = usePalmGuard()

  const alone = session.level === 4
  const sketching = isSketching(session) && !resting
  // The sketch on which the shapes of the lesson were asked for: each one starts without them.
  const [shownOn, setShownOn] = useState<string | null>(null)
  const sketchKey = `${session.level} ${session.stepIndex}`
  const shapes = sketching && shownOn === sketchKey
  const scene = target.kind === 'scene'
  const count = progress(session, shownStep, sketching, scene)
  const inCorner =
    session.level === 3 &&
    !!sketchOf(session)?.lines.every((step) => step.strokes.every((s) => s.pts.every((p) => p.x > 0.5 && p.y < 0.5)))
  const empty = finished && picture(session).length === 0
  const undoButton = (
    <button type="button" class="tool" disabled={session.history.length === 0} onClick={() => act(undo)}>
      Undo
    </button>
  )
  // A scene is entered through its setup, where its swaps are chosen.
  const back = target.kind === 'scene' ? `#${sceneRoute({ id: target.id, overrides: target.overrides })}` : hubRoute()
  const home = (
    <a class="tool" href="#/">
      Back to Home
    </a>
  )

  return (
    <main class="draw">
      <header class="draw-top" {...palm.bar}>
        <a class="tool quiet back" href={back} aria-label="Back">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </a>
        {!finished && (
          <>
            <Name name={name} vietnamese={vietnamese} class="title" />
            {/* A scene is begun anew from its setup. */}
            {target.kind === 'object' && drawing.older === 'here' && (
              <button
                type="button"
                class="tool quiet"
                disabled={session.drawn.length === 0}
                onClick={drawing.leaveOlder}
              >
                New page
              </button>
            )}
            {drawing.older === 'left' && (
              <span class="draw-step" role="status">
                Other drawing saved
              </span>
            )}
            {count && <span class="draw-step">{count}</span>}
            <LevelPicker level={session.level} onPick={drawing.pickLevel} />
          </>
        )}
      </header>

      <div class="draw-paper">
        {!finished && (alone || (sketching && session.level === 3)) && (
          <Sample steps={session.steps} shapes={shapes} left={inCorner} />
        )}
        <Paper
          session={session}
          resting={resting}
          finished={finished}
          shapes={shapes}
          compare={compareOverlay}
          replay={replay}
          onBegin={palm.onBegin}
          onStroke={(pts, width) => act((s) => submitStroke(s, pts, width), true)}
        />
        {empty && <p class="draw-empty">This page is empty. Draw whenever you like.</p>}
      </div>

      <footer class="draw-bottom" {...palm.bar}>
        {finished ? (
          <>
            <div class="guidance">
              <div class="guidance-names">
                <Name name={name} vietnamese={vietnamese} class="title" />
                {drawing.stored && (
                  <span class="draw-stored" role="status">
                    Saved in My drawings
                  </span>
                )}
              </div>
              {drawing.unsaved ? (
                <div class="draw-note" role="status">
                  <span>Not saved yet. Your drawing is still here.</span>
                  <button
                    type="button"
                    class="tool"
                    disabled={drawing.unsaved.retrying}
                    onClick={drawing.retrySave}
                  >
                    {drawing.unsaved.retrying ? 'Saving…' : 'Try again'}
                  </button>
                </div>
              ) : drawing.suggestion === 'agreed' ? (
                <div class="draw-note" role="status">
                  OK, let's try that next time.
                </div>
              ) : (
                drawing.suggestion && (
                  <div class="draw-note">
                    <span>{SUGGESTIONS[drawing.suggestion]}</span>
                    <button type="button" class="tool" onClick={() => drawing.answerSuggestion(true)}>
                      Yes, let's try
                    </button>
                    <button
                      type="button"
                      class="tool quiet"
                      onClick={() => drawing.answerSuggestion(false)}
                    >
                      Maybe later
                    </button>
                  </div>
                )
              )}
            </div>
            <div class="draw-actions">
              {undoButton}
              <button type="button" class="tool" onClick={drawing.startAgain}>
                {empty ? 'Start again' : 'Draw another one'}
              </button>
              {home}
            </div>
          </>
        ) : (
          <>
            {sketching ? (
              <Sketching
                level={session.level}
                shapes={shapes}
                owner={alone ? undefined : session.steps[session.stepIndex].owner}
                vietnamese={vietnamese}
              />
            ) : alone ? (
              <div class="guidance alone">
                <p>Look at the small picture in the corner, and draw it your way.</p>
              </div>
            ) : (
              <Guidance
                key={shownStep}
                step={session.steps[shownStep]}
                vietnamese={vietnamese}
                onReplay={
                  session.level === 3
                    ? () => {
                        reveal()
                        setReplay((n) => n + 1)
                      }
                    : undefined
                }
              />
            )}
            <div class="draw-actions">
              {sketching && !alone && scene ? (
                <button type="button" class="tool quiet" onClick={() => act(skipSketches)}>
                  Skip all sketching
                </button>
              ) : !alone && (
                <button
                  type="button"
                  class="tool quiet"
                  disabled={restartStep(session, shownStep) === session}
                  onClick={() => act((s) => restartStep(s, shownStep))}
                >
                  Start this step again
                </button>
              )}
              {sketching && (
                <button type="button" class="tool" onClick={() => setShownOn(shapes ? null : sketchKey)}>
                  {shapes ? 'Hide shapes' : 'Show shapes'}
                </button>
              )}
              {undoButton}
              <button
                type="button"
                class="tool main"
                onClick={() => (resting ? reveal() : act(alone && !sketching ? finish : skipStep))}
              >
                {sketching ? 'Start drawing' : alone ? 'Done' : 'Next'}
              </button>
            </div>
          </>
        )}
      </footer>
    </main>
  )
}
