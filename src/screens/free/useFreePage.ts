import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import type { Ink } from '../../drawing/render'
import { newId } from '../../storage/newId'
import { dropUnfinished, keepUnfinished, retryUnsaved, saveFinished } from '../../storage/unfinished'
import { replaceAddress } from '../address'
import { finishedFree, findFree, freeRoute, unfinishedFree } from './entry'
import { blank, takeUp, type Page } from './page'

/**
 * A free page that is never lost. After every change it is stored as unfinished, under an id that
 * is also put in the address, so that it can be opened again. Only `save` finishes it.
 */
export function useFreePage(wanted?: string) {
  const [page, setPage] = useState<Page>(blank)
  // The strokes of the older page this one goes on with.
  const [older, setOlder] = useState<Ink[] | null>(null)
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
  // The page whose picture could not be saved. Leaving tries once more.
  const failed = useRef<Page | null>(null)
  // The page as it was last put among the finished drawings.
  const finished = useRef<Page | null>(null)

  useEffect(() => {
    let open = true
    if (wanted) {
      void findFree(wanted).then((older) => {
        // Not into a page that is finished already, or being finished.
        if (!open || !older || finished.current) return
        if (kept.current) absorbed.current = id.current
        id.current = wanted
        setPage((now) => takeUp(older, now))
        setOlder(older)
      })
    }
    return () => {
      open = false
    }
  }, [])

  // A layout effect, whose end does not wait for the next page to be on screen.
  useLayoutEffect(
    () => () => {
      if (failed.current === live.current) void retryUnsaved()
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
    void releaseAbsorbed(keepUnfinished(unfinishedFree(id.current, page.strokes)))
    replaceAddress(freeRoute(id.current))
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
    older,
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
        failed.current = page
        setUnsaved(page)
        setSaving(false)
      }
      return stored
    },
  }
}
