import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Bi } from '../../content/types'
import {
  createSession,
  isConstruction,
  sameLevelThroughout,
  setLevel,
  summary,
  takeUp,
  withWords,
  type DrawnStroke,
  type Level,
  type Session,
} from '../../guide/session'
import type { GuideStep } from '../../scene/compose'
import { shouldSuggestLevelUp } from '../../scoring/score'
import { db, type InProgress } from '../../storage/db'
import { newId } from '../../storage/newId'
import { changeSettings, currentSettings, loadSettings } from '../../storage/settings'
import { dropUnfinished, keepUnfinished, saveFinished } from '../../storage/unfinished'
import { replaceAddress } from '../address'
import { findLeftOff } from '../leftOff'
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

/**
 * What stays when a drawing is finished: the lines. Someone who drew it all during the sketch has no
 * others, and keeps those.
 */
export function picture(s: Session): DrawnStroke[] {
  const lines = s.drawn.filter((d) => !isConstruction(s, d))
  return lines.length > 0 ? lines : s.drawn.filter((d) => d.sketch)
}

/** One drawing from the first stroke to the finished picture, with everything that is remembered of it. */
export function useDrawing(target: DrawTarget, name: Bi, steps: GuideStep[]) {
  const [state, setState] = useState(() =>
    start(createSession(steps, target.level ?? currentSettings().level)),
  )
  // The finished session that could not be stored, and whether another try is under way.
  const [unsaved, setUnsaved] = useState<{ session: Session; retrying: boolean } | null>(null)
  // The finished session known to be stored.
  const [stored, setStored] = useState<Session | null>(null)
  // The level to suggest, or that the person has agreed to one.
  const [suggestion, setSuggestion] = useState<Level | 'agreed' | null>(null)

  // Whether this page goes on with an older drawing, or has left that one for a fresh page.
  const [older, setOlder] = useState<'here' | 'left' | null>(null)

  const { session, resting } = state
  const live = useRef(session)
  live.current = session
  // What is drawn. Which drawing of it this is, the entry's id tells.
  const route = drawRoute({ ...target, drawing: undefined })
  const id = useRef('')
  id.current ||= newId()
  // Whether an entry for this drawing is stored among the unfinished ones.
  const kept = useRef(false)
  const finishedBefore = useRef(false)
  // The level picked by hand, which nothing loaded later may change.
  const picked = useRef<Level | null>(null)
  // Nothing loaded later may replace what is on the page now.
  const settled = useRef(false)
  // The entry of strokes that have moved into an older drawing. It goes once that one is stored.
  const absorbed = useRef<string | null>(null)
  const nextLevel = useRef<Level | null>(null)

  useEffect(() => {
    let open = true
    void loadSettings().then(({ level }) => {
      if (!open || target.level !== undefined || picked.current || settled.current) return
      setState((s) => ({ ...s, session: setLevel(s.session, level) }))
    })
    void findLeftOff(target, id.current).then((saved) => {
      const early = live.current
      if (!open || !saved || settled.current || early.done) return
      settled.current = true
      if (kept.current) absorbed.current = id.current
      id.current = saved.id
      kept.current = true
      finishedBefore.current = saved.finishedBefore === true
      setOlder('here')
      // At the level it was left at. The level chosen for new drawings stays what it is.
      const whole = takeUp(withWords(saved.session, steps), early)
      setState(start(picked.current ? setLevel(whole, picked.current) : whole))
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
    if (session.done) {
      // Without a picture there is nothing to save, and the stored entry stays as it was.
      if (picture(session).length === 0) return
      const firstTime = !finishedBefore.current
      finishedBefore.current = true
      kept.current = true
      void save()
      if (firstTime) void recordAttempt(session)
    } else if (session.history.length === 0) {
      if (kept.current) dropUnfinished(id.current)
      kept.current = false
      // Its strokes have been undone too.
      void releaseAbsorbed(Promise.resolve(true))
    } else if (session.drawn.length > 0 || kept.current) {
      kept.current = true
      void releaseAbsorbed(keepUnfinished(entry()))
      // So that a reload goes on with this one.
      nameInAddress()
    }
  }, [session])

  /** Lets go of the moved strokes' own entry, once what they are now part of is stored. */
  async function releaseAbsorbed(stored: Promise<boolean>) {
    const old = absorbed.current
    if (!old || !(await stored)) return
    dropUnfinished(old)
    if (absorbed.current === old) absorbed.current = null
  }

  const nameInAddress = () => replaceAddress(drawRoute({ ...target, drawing: id.current }))

  /** A blank page. With `keep`, what was on it stays as it was stored last; otherwise it is begun anew. */
  function begin(level: Level, keep: boolean) {
    settled.current = true
    if (keep) {
      id.current = newId()
      absorbed.current = null
      kept.current = false
      finishedBefore.current = false
    }
    setSuggestion(null)
    setUnsaved(null)
    setState(start(createSession(steps, level)))
  }

  const entry = (): InProgress => ({
    id: id.current,
    route,
    session,
    overrides: target.overrides,
    finishedBefore: finishedBefore.current,
  })

  async function save() {
    const saving = saveFinished({
      ...entry(),
      picture: {
        id: id.current,
        kind: target.kind,
        refId: target.id,
        name,
        strokes: picture(session).map(({ pts, width }) => ({ pts, width })),
        level: session.level,
        createdAt: Date.now(),
      },
    })
    void releaseAbsorbed(saving)
    const stored = await saving
    if (live.current !== session) return
    setUnsaved(stored ? null : { session, retrying: false })
    if (stored) setStored(session)
  }

  async function recordAttempt(finished: Session) {
    const { total, ok } = summary(finished)
    // With levels mixed, it says nothing about any of them.
    if (total === 0 || !sameLevelThroughout(finished)) return
    const { level } = finished
    const drawn = id.current
    await db.addAttempt({ level, total, ok, at: Date.now() })
    const attemptsSinceDismiss = (await loadSettings()).attemptsSinceDismiss + 1
    changeSettings({ attemptsSinceDismiss })
    const attempts = await db.listAttempts()
    if (id.current !== drawn || !shouldSuggestLevelUp(attempts, level, attemptsSinceDismiss)) return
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
    stored: stored === session,
    suggestion,
    act,
    reveal,
    pickLevel(level: Level) {
      picked.current = level
      changeSettings({ level })
      act((s) => setLevel(s, level))
    },
    retrySave() {
      setUnsaved({ session, retrying: true })
      void save()
    },
    /** `raise` takes the suggestion; either way it is not shown again for a while. */
    answerSuggestion(raise: boolean) {
      if (suggestion === null || suggestion === 'agreed') return
      if (raise) {
        nextLevel.current = suggestion
        // The stored level may already be higher, when the path asked for this one.
        changeSettings({ level: Math.max(currentSettings().level, suggestion) as Level })
      } else {
        changeSettings({ attemptsSinceDismiss: 0 })
      }
      setSuggestion(raise ? 'agreed' : null)
    },
    /** A new drawing of the same thing. The one just finished stays as it is, saved or not. */
    startAgain() {
      // Without a picture there is nothing to keep.
      begin(nextLevel.current ?? session.level, finishedBefore.current)
      nextLevel.current = null
      setOlder(null)
    },
    older,
    /** A fresh page in place of the older drawing, which stays among the unfinished ones. */
    leaveOlder() {
      begin(currentSettings().level, true)
      // At once: the address may still name the older one.
      nameInAddress()
      setOlder('left')
    },
  }
}
