import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Bi } from '../../content/types'
import {
  createSession,
  isConstruction,
  setLevel,
  summary,
  type DrawnStroke,
  type Level,
  type Session,
} from '../../guide/session'
import type { GuideStep } from '../../scene/compose'
import { shouldSuggestLevelUp } from '../../scoring/score'
import { db } from '../../storage/db'
import { changeSettings, currentSettings, loadSettings } from '../../storage/settings'
import { dropProgress, keepProgress } from './progress'
import { drawRoute, type DrawTarget } from './route'

/** How long the page rests after a step before showing what comes next. */
export const REST_MS = 400

type State = {
  session: Session
  /** The session has moved on, but the page still rests on the step just drawn. */
  resting: boolean
  /** The step whose words are on screen. */
  shownStep: number
}

const start = (session: Session): State => ({ session, resting: false, shownStep: session.stepIndex })
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)

/** What stays when a drawing is finished. */
export const picture = (s: Session): DrawnStroke[] => s.drawn.filter((d) => !isConstruction(s, d))

/** One drawing from the first stroke to the finished picture, with everything that is remembered of it. */
export function useDrawing(target: DrawTarget, name: Bi, steps: GuideStep[]) {
  const [state, setState] = useState(() =>
    start(createSession(steps, target.level ?? currentSettings().level)),
  )
  // The finished session that could not be stored, and whether another try is under way.
  const [unsaved, setUnsaved] = useState<{ session: Session; retrying: boolean } | null>(null)
  const [suggestion, setSuggestion] = useState<Level | null>(null)

  const { session, resting } = state
  const live = useRef(session)
  live.current = session
  // The level picked by hand, which nothing loaded later may change.
  const picked = useRef<Level | null>(null)
  const resumed = useRef(false)
  // Set once this drawing has been finished; it stays the same drawing if it is taken up again.
  const drawingId = useRef<string | undefined>(undefined)
  // The session last stored as unfinished, if it is one of this screen's.
  const kept = useRef<Session | null>(null)
  const nextLevel = useRef<Level | null>(null)

  useEffect(() => {
    let open = true
    void loadSettings().then(({ level }) => {
      if (!open || target.level !== undefined || picked.current || resumed.current) return
      setState((s) => ({ ...s, session: setLevel(s.session, level) }))
    })
    void db.getInProgress().then((saved) => {
      // Whoever has already begun anew stays with that.
      if (!open || saved?.route !== drawRoute(target) || live.current.history.length > 0) return
      resumed.current = true
      drawingId.current = saved.drawingId
      kept.current = saved.session
      setState(start(picked.current ? setLevel(saved.session, picked.current) : saved.session))
    })
    return () => {
      open = false
    }
  }, [])

  useEffect(() => {
    if (!resting) return
    const timer = setTimeout(reveal, REST_MS)
    return () => clearTimeout(timer)
  }, [resting, session.stepIndex, session.done])

  // Before the next frame, so that leaving right after a stroke does not lose it.
  useLayoutEffect(() => {
    const finished = session.done && picture(session).length > 0
    const firstFinish = finished && drawingId.current === undefined
    if (firstFinish) drawingId.current = newId()

    const nothingLeft = session.done ? !finished : session.history.length === 0
    if (nothingLeft) {
      if (kept.current) dropProgress(kept.current)
      kept.current = null
    } else if (session.drawn.length > 0 || kept.current) {
      kept.current = session
      keepProgress({
        route: drawRoute(target),
        session,
        overrides: target.overrides,
        drawingId: drawingId.current,
      })
    }

    if (finished) void save(session)
    if (firstFinish) void recordAttempt(session)
  }, [session])

  async function save(finished: Session, retrying = false) {
    const id = drawingId.current
    if (!id) return
    if (retrying) setUnsaved({ session: finished, retrying })
    const stored = await db.saveDrawing({
      id,
      kind: target.kind,
      refId: target.id,
      name,
      strokes: picture(finished).map(({ pts, width }) => ({ pts, width })),
      level: finished.level,
      createdAt: Date.now(),
    })
    if (stored) dropProgress(finished)
    if (live.current === finished) setUnsaved(stored ? null : { session: finished, retrying: false })
  }

  async function recordAttempt(finished: Session) {
    const { total, ok } = summary(finished)
    if (total === 0) return
    const { level } = finished
    const id = drawingId.current
    await db.addAttempt({ level, total, ok, at: Date.now() })
    const attemptsSinceDismiss = (await loadSettings()).attemptsSinceDismiss + 1
    changeSettings({ attemptsSinceDismiss })
    const attempts = await db.listAttempts()
    if (drawingId.current !== id || !shouldSuggestLevelUp(attempts, level, attemptsSinceDismiss)) return
    setSuggestion((level + 1) as Level)
  }

  function reveal() {
    setState((s) => (s.resting ? { ...s, resting: false, shownStep: s.session.stepIndex } : s))
  }

  /** Applies an action. With `rest`, the page rests when that ends a step or, always, the drawing. */
  function act(action: (s: Session) => Session, rest = false) {
    setState((s) => {
      const next = action(s.session)
      if (next === s.session) return rest ? s : { ...s, resting: false, shownStep: next.stepIndex }
      const moved = next.stepIndex !== s.session.stepIndex || next.done !== s.session.done
      const resting = (rest && (moved || s.resting)) || (next.done && !s.session.done)
      return { session: next, resting, shownStep: resting ? s.shownStep : next.stepIndex }
    })
  }

  return {
    ...state,
    finished: session.done && !resting,
    unsaved: unsaved?.session === session ? unsaved : null,
    suggestion,
    act,
    reveal,
    pickLevel(level: Level) {
      picked.current = level
      changeSettings({ level })
      act((s) => setLevel(s, level))
    },
    retrySave: () => void save(session, true),
    /** `raise` takes the suggestion; either way it is not shown again for a while. */
    answerSuggestion(raise: boolean) {
      if (raise && suggestion) {
        nextLevel.current = suggestion
        changeSettings({ level: suggestion })
      } else {
        changeSettings({ attemptsSinceDismiss: 0 })
      }
      setSuggestion(null)
    },
    /** A new drawing of the same thing. The one just finished stays as it is. */
    startAgain() {
      // The last chance for a picture that could not be stored.
      if (unsaved) void save(session)
      drawingId.current = undefined
      kept.current = null
      setSuggestion(null)
      setUnsaved(null)
      setState(start(createSession(steps, nextLevel.current ?? session.level)))
      nextLevel.current = null
    },
  }
}
