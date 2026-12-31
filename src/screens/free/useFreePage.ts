import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { newId } from '../../storage/newId'
import { dropUnfinished, keepUnfinished, saveFinished } from '../../storage/unfinished'
import { finishedFree, findFree, freeRoute, putAwayFree, unfinishedFree } from './entry'
import { blank, takeUp, type Page } from './page'

/**
 * A free page that is never lost. After every change it is stored as unfinished, under an id that
 * is also put in the address, so that a page cut short can be opened again. Leaving finishes it.
 */
export function useFreePage(wanted?: string) {
  const [page, setPage] = useState<Page>(blank)
  const [saving, setSaving] = useState(false)
  // The page that could not be saved. The note about it goes once something has changed.
  const [unsaved, setUnsaved] = useState<Page | null>(null)

  const live = useRef(page)
  live.current = page
  const id = useRef('')
  id.current ||= newId()
  // Whether an entry for this page is stored among the unfinished ones.
  const kept = useRef(false)
  // The entry of strokes that have moved into an older page. It goes once that one is stored.
  const absorbed = useRef<string | null>(null)
  // The page as it was last put among the finished drawings.
  const finished = useRef<Page | null>(null)

  useEffect(() => {
    let open = true
    void (async () => {
      // Its entry may still be there for a moment after its strokes have moved.
      const early = id.current
      const older = wanted ? await findFree(wanted) : null
      if (!open) return
      // Not into a page that is finished already, or being finished.
      if (wanted && older && !finished.current) {
        if (kept.current) absorbed.current = id.current
        id.current = wanted
        // At once, so that leaving before the next render cannot store the early strokes alone.
        live.current = takeUp(older, live.current)
        setPage((now) => takeUp(older, now))
      }
      await putAwayFree([id.current, early])
    })()
    return () => {
      open = false
    }
  }, [])

  // A layout effect, whose end does not wait for the next page to be on screen.
  useLayoutEffect(
    () => () => {
      if (live.current.strokes.length > 0 && finished.current !== live.current) void finish()
    },
    [],
  )

  // Before the next frame, so that closing the app right after a stroke does not lose it.
  useLayoutEffect(() => {
    if (page.strokes.length === 0) {
      if (kept.current) dropUnfinished(id.current)
      kept.current = false
      // Its strokes have been undone too.
      void releaseAbsorbed(Promise.resolve(true))
      return
    }
    kept.current = true
    const stored = keepUnfinished(unfinishedFree(id.current, page.strokes))
    void releaseAbsorbed(stored)
    const address = `#${freeRoute(id.current)}`
    if (window.location.hash !== address) window.history.replaceState(null, '', address)
  }, [page])

  /** Lets go of the moved strokes' own entry, once what they are now part of is stored. */
  async function releaseAbsorbed(stored: Promise<boolean>) {
    const old = absorbed.current
    if (!old || !(await stored)) return
    dropUnfinished(old)
    if (absorbed.current === old) absorbed.current = null
  }

  function finish(): Promise<boolean> {
    finished.current = live.current
    const stored = saveFinished(finishedFree(id.current, live.current.strokes, Date.now()))
    void releaseAbsorbed(stored)
    return stored
  }

  return {
    page,
    change: setPage,
    saving,
    unsaved: unsaved === page,
    /** Puts the page among the finished drawings. True only when it is stored there. */
    async save(): Promise<boolean> {
      setSaving(true)
      const stored = await finish()
      if (!stored) {
        // It stays on the page, and leaving tries again.
        finished.current = null
        setUnsaved(page)
        setSaving(false)
      }
      return stored
    },
  }
}
