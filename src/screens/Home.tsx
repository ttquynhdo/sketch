import { useEffect, useMemo, useState } from 'preact/hooks'
import { allObjects } from '../content'
import { pickObject } from '../library/pick'
import { objectGuide } from '../scene/compose'
import type { Drawing } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { listPictures } from '../storage/unfinished'
import { BiText } from './BiText'
import { drawRoute } from './draw/route'
import { Bird } from './home/Bird'
import { wasHome } from './hub'
import { canGoOn, listLeftOff, type Unfinished } from './leftOff'
import { ModelPicture } from './ModelPicture'
import { ResumeCard } from './ResumeCard'

/** How many of the latest pictures are not picked again. */
const RECENT = 4

/** What the person left here before, and whether there is, or may be, anything at all in the gallery. */
type Past = { recent: Drawing[]; unfinished: Unfinished[]; any: boolean }

async function loadPast(): Promise<Past> {
  let unread = false
  const note = () => void (unread = true)
  const [drawings, leftOff] = await Promise.all([listPictures(note), listLeftOff(note), loadSettings()])
  return {
    recent: drawings.slice(0, RECENT),
    unfinished: leftOff.filter(canGoOn),
    any: drawings.length + leftOff.length > 0 || unread,
  }
}

/** Something else than what was just drawn. An unfinished one would not begin, but go on. */
function pick(past: Past | null) {
  const object = pickObject(
    allObjects,
    new Set([...(past?.recent ?? []), ...(past?.unfinished ?? [])].flatMap((d) => d.refId ?? [])),
  )
  return { route: drawRoute({ kind: 'object', id: object.id }), steps: objectGuide(object) }
}

/** The first page. Only two ways on, so that there is little to decide before drawing. */
export function Home() {
  const { vietnamese } = useSettings()
  const [past, setPast] = useState<Past | null>(null)
  const picked = useMemo(() => pick(past), [past])
  const latest = past?.unfinished[0]

  useEffect(wasHome, [])
  useEffect(() => {
    let here = true
    void loadPast().then((p) => {
      if (here) setPast(p)
    })
    return () => {
      here = false
    }
  }, [])

  return (
    <main class={past ? 'screen home' : 'screen home loading'}>
      <header class="home-top">
        <Bird />
        <h1>
          {latest ? (
            'Welcome back.'
          ) : (
            <>
              Ease into a little peace <span aria-hidden="true">🍃</span>
            </>
          )}
        </h1>
        <a class="tool quiet home-settings" href="#/settings" aria-label="Settings">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
            <circle cx="16" cy="7" r="2.6" />
            <circle cx="8" cy="17" r="2.6" />
          </svg>
        </a>
      </header>

      <nav class="doors">
        <a class="door" href={`#${picked.route}`}>
          <ModelPicture steps={picked.steps} />
          Pick for me
          <small>Starts right away</small>
        </a>
        <a class="door" href="#/idea">
          <svg class="picture" viewBox="0 0 120 90" aria-hidden="true">
            <circle cx="56" cy="40" r="20" />
            <path d="M71 55l17 17" />
          </svg>
          I have an idea
          <small>Search, scenes, free drawing</small>
        </a>
      </nav>

      {latest && (
        <ResumeCard unfinished={latest} class="slim">
          <span>Your drawing is still here</span>
          <small>
            {latest.kind === 'scene' && 'scene: '}
            {latest.name ? <BiText name={latest.name} vietnamese={vietnamese} /> : 'free drawing'}
          </small>
        </ResumeCard>
      )}

      {past?.any && (
        <a class="tool quiet home-drawings" href="#/gallery">
          My drawings
        </a>
      )}
    </main>
  )
}
