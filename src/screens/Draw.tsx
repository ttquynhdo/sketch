import type { JSX } from 'preact'
import { useMemo, useRef, useState } from 'preact/hooks'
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

/**
 * The resting hand may lie on a button while the pen draws, and lifting it then counts as a tap.
 * Such a tap, with a stroke begun since the button was touched, is ignored.
 */
function usePalmGuard() {
  const drewSince = useRef(false)
  return {
    onBegin: () => void (drewSince.current = true),
    bar: {
      onPointerDownCapture: () => void (drewSince.current = false),
      onClickCapture: (e: MouseEvent) => {
        // A click without a pointer, as from a keyboard, has no detail.
        if (e.detail === 0 || !drewSince.current) return
        e.preventDefault()
        e.stopPropagation()
      },
    },
  }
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
  const home = (
    <a class="tool" href="#/">
      Về trang đầu
    </a>
  )

  return (
    <main class="draw">
      <header class="draw-top" {...palm.bar}>
        <a class="tool quiet back" href="#/" aria-label="Quay lại">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </a>
        {!finished && (
          <>
            <Name name={name} english={english} class="title" />
            {!alone && (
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
        {empty && <p class="draw-empty">Trang vẫn còn trắng. Khi nào thích thì mình vẽ nhé.</p>}
      </div>

      <footer class="draw-bottom" {...palm.bar}>
        {finished ? (
          <>
            <div class="guidance">
              <div class="guidance-names">
                <Name name={name} english={english} class="title" />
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
                {empty ? 'Vẽ từ đầu' : target.kind === 'scene' ? 'Vẽ lại cảnh này' : 'Vẽ lại món này'}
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
                <button type="button" class="tool quiet" onClick={() => act(restartStep)}>
                  Vẽ lại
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
