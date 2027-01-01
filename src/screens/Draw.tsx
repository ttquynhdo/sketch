import type { JSX } from 'preact'
import { useMemo, useState } from 'preact/hooks'
import { getObject, getScene } from '../content'
import type { Bi } from '../content/types'
import { finish, restartStep, skipStep, submitStroke, undo, type Level } from '../guide/session'
import { objectGuide, sceneGuide, type GuideStep } from '../scene/compose'
import { useSettings } from '../storage/settings'
import { Guidance } from './draw/Guidance'
import { LevelPicker } from './draw/LevelPicker'
import { Name } from './draw/Name'
import { Paper, Sample } from './draw/Paper'
import type { DrawTarget } from './draw/route'
import { picture, useDrawing } from './draw/useDrawing'
import { usePalmGuard } from './draw/usePalmGuard'
import { sceneRoute } from './sceneRoute'

/** By the level suggested. */
const SUGGESTIONS: Partial<Record<Level, string>> = {
  2: 'Lần tới thử bớt nét đứt nhé?',
  3: 'Lần tới thử xem rồi vẽ nhé?',
  4: 'Lần tới thử tự vẽ nhé?',
}

function find({ kind, id, overrides = {} }: DrawTarget): { name: Bi; steps: GuideStep[] } | null {
  if (kind === 'object') {
    const object = getObject(id)
    return object ? { name: object.name, steps: objectGuide(object) } : null
  }
  const scene = getScene(id)
  return scene ? { name: scene.name, steps: sceneGuide(scene, overrides, getObject) } : null
}

/** Drawing an object or a scene, with as much guidance as the person wants. */
export function Draw(props: DrawTarget): JSX.Element {
  const found = useMemo(() => find(props), [])
  if (found) return <Drawing target={props} {...found} />
  return (
    <main class="screen">
      <p>Hình này chưa có ở đây. Mình chọn hình khác nhé?</p>
      <a class="button" href="#/">
        Về trang đầu
      </a>
    </main>
  )
}

function Drawing({ target, name, steps }: { target: DrawTarget; name: Bi; steps: GuideStep[] }) {
  const { english, compareOverlay } = useSettings()
  const drawing = useDrawing(target, name, steps)
  const { session, resting, finished, shownStep, act, reveal } = drawing
  const [replay, setReplay] = useState(0)
  const palm = usePalmGuard()

  const alone = session.level === 4
  const empty = finished && picture(session).length === 0
  const undoButton = (
    <button type="button" class="tool" disabled={session.history.length === 0} onClick={() => act(undo)}>
      Hoàn tác
    </button>
  )
  // A scene is entered through its setup, where its swaps are chosen.
  const back = target.kind === 'scene' ? `#${sceneRoute({ id: target.id, overrides: target.overrides })}` : '#/'
  const home = (
    <a class="tool" href="#/">
      Về trang đầu
    </a>
  )

  return (
    <main class="draw">
      <header class="draw-top" {...palm.bar}>
        <a class="tool quiet back" href={back} aria-label="Quay lại">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </a>
        {!finished && (
          <>
            <Name name={name} english={english} class="title" />
            {/* A scene is begun anew from its setup. */}
            {target.kind === 'object' && drawing.older === 'here' && (
              <button
                type="button"
                class="tool quiet"
                disabled={session.drawn.length === 0}
                onClick={drawing.leaveOlder}
              >
                Trang mới
              </button>
            )}
            {drawing.older === 'left' && (
              <span class="draw-step" role="status">
                Đã giữ bức kia
              </span>
            )}
            {/* A scene has so many steps that a count would only weigh on the person. */}
            {!alone && target.kind === 'object' && (
              <span class="draw-step">
                Bước {shownStep + 1}/{session.steps.length}
              </span>
            )}
            <LevelPicker level={session.level} onPick={drawing.pickLevel} />
          </>
        )}
      </header>

      <div class="draw-paper">
        {alone && !finished && <Sample steps={session.steps} />}
        <Paper
          session={session}
          guided={!resting && !session.done}
          finished={finished}
          compare={compareOverlay}
          replay={replay}
          onBegin={palm.onBegin}
          onStroke={(pts, width) => act((s) => submitStroke(s, pts, width), true)}
        />
        {empty && <p class="draw-empty">Trang đang trắng. Khi nào thích thì mình vẽ nhé.</p>}
      </div>

      <footer class="draw-bottom" {...palm.bar}>
        {finished ? (
          <>
            <div class="guidance">
              <div class="guidance-names">
                <Name name={name} english={english} class="title" />
                {drawing.stored && (
                  <span class="draw-stored" role="status">
                    Đã cất vào Tranh của tôi
                  </span>
                )}
              </div>
              {drawing.unsaved ? (
                <div class="draw-note" role="status">
                  <span>Chưa cất được tranh, tranh vẫn ở đây.</span>
                  <button
                    type="button"
                    class="tool"
                    disabled={drawing.unsaved.retrying}
                    onClick={drawing.retrySave}
                  >
                    {drawing.unsaved.retrying ? 'Đang cất…' : 'Thử cất lại'}
                  </button>
                </div>
              ) : drawing.suggestion === 'agreed' ? (
                <div class="draw-note" role="status">
                  Vậy lần tới mình thử nhé.
                </div>
              ) : (
                drawing.suggestion && (
                  <div class="draw-note">
                    <span>{SUGGESTIONS[drawing.suggestion]}</span>
                    <button type="button" class="tool" onClick={() => drawing.answerSuggestion(true)}>
                      Ừ, thử xem
                    </button>
                    <button
                      type="button"
                      class="tool quiet"
                      onClick={() => drawing.answerSuggestion(false)}
                    >
                      Để sau
                    </button>
                  </div>
                )
              )}
            </div>
            <div class="draw-actions">
              {undoButton}
              <button type="button" class="tool" onClick={drawing.startAgain}>
                {empty ? 'Vẽ từ đầu' : 'Vẽ thêm một bức'}
              </button>
              {home}
            </div>
          </>
        ) : (
          <>
            {alone ? (
              <div class="guidance alone">
                <p>Nhìn hình nhỏ ở góc rồi vẽ theo ý mình.</p>
              </div>
            ) : (
              <Guidance
                key={shownStep}
                step={session.steps[shownStep]}
                english={english}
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
              {!alone && (
                <button
                  type="button"
                  class="tool quiet"
                  disabled={restartStep(session, shownStep) === session}
                  onClick={() => act((s) => restartStep(s, shownStep))}
                >
                  Vẽ lại bước này
                </button>
              )}
              {undoButton}
              <button
                type="button"
                class="tool main"
                onClick={() => (resting ? reveal() : act(alone ? finish : skipStep))}
              >
                {alone ? 'Xong' : 'Tiếp'}
              </button>
            </div>
          </>
        )}
      </footer>
    </main>
  )
}
