import { useEffect, useRef, useState } from 'preact/hooks'
import { allObjects } from '../content'
import { normalize, search } from '../library/search'
import type { Drawing } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { listPictures } from '../storage/unfinished'
import { Bird } from './home/Bird'
import { SearchResults } from './home/SearchResults'
import { DrawingPicture } from './DrawingPicture'
import { canGoOn, listLeftOff, type Unfinished } from './leftOff'
import { ResumeCards } from './ResumeCard'

const RECENT = 4
const UNFINISHED = 3

/** What the person left here before, and whether there is, or may be, anything at all in the gallery. */
type Past = { recent: Drawing[]; unfinished: Unfinished[]; any: boolean }

async function loadPast(): Promise<Past> {
  let unread = false
  const note = () => void (unread = true)
  const [drawings, leftOff] = await Promise.all([listPictures(note), listLeftOff(note), loadSettings()])
  return {
    recent: drawings.slice(0, RECENT),
    unfinished: leftOff.filter(canGoOn).slice(0, UNFINISHED),
    any: drawings.length + leftOff.length > 0 || unread,
  }
}

/** The first page: everything that leads to drawing. */
export function Home() {
  const { vietnamese } = useSettings()
  const [query, setQuery] = useState('')
  const [past, setPast] = useState<Past | null>(null)
  // The box keeps its own text, so that nothing disturbs a letter still being composed.
  const box = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let here = true
    void loadPast().then((p) => {
      if (here) setPast(p)
    })
    return () => {
      here = false
    }
  }, [])

  function clear() {
    if (box.current) box.current.value = ''
    setQuery('')
    box.current?.focus()
  }

  return (
    <main class="screen home">
      {/* Always the same height, so that nothing below moves when the past has been loaded. */}
      <header class="home-top">
        {past && past.unfinished.length > 0 && (
          <ResumeCards unfinished={past.unfinished} vietnamese={vietnamese} />
        )}
        {past?.unfinished.length === 0 && <h1>What would you like to draw today?</h1>}
        <a class="tool quiet home-settings" href="#/settings" aria-label="Settings">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
            <circle cx="16" cy="7" r="2.6" />
            <circle cx="8" cy="17" r="2.6" />
          </svg>
        </a>
      </header>

      <div class="search-box">
        <input
          ref={box}
          class="search"
          type="search"
          aria-label="Find something to draw"
          placeholder="Find something to draw: vase, xe buýt…"
          maxLength={60}
          autocomplete="off"
          autocorrect="off"
          spellcheck={false}
          enterkeyhint="search"
          onInput={(e) => setQuery(e.currentTarget.value)}
          // Puts the on-screen keyboard away, to show what was found.
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.isComposing) e.currentTarget.blur()
          }}
        />
        {query && (
          <button type="button" class="tool quiet search-clear" aria-label="Clear the search" onClick={clear}>
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
            </svg>
          </button>
        )}
      </div>

      {normalize(query) ? (
        <SearchResults text={query.trim()} found={search(query, allObjects)} vietnamese={vietnamese} />
      ) : (
        <>
          <nav class="entrances">
            <a class="button" href="#/scene">
              Draw a scene
            </a>
            <a class="button" href="#/free">
              Free drawing
            </a>
          </nav>
          <a class="row" href="#/browse">
            Things to draw, by group
            <Forward />
          </a>
          {past?.any && past.recent.length === 0 && (
            <a class="row" href="#/gallery">
              My drawings
              <Forward />
            </a>
          )}
          {past && past.recent.length > 0 && (
            <a class="recent" href="#/gallery">
              <span class="recent-title">
                Recent drawings
                <Forward />
              </span>
              <span class="recent-pictures">
                {past.recent.map((d) => (
                  <DrawingPicture key={d.id} strokes={d.strokes} />
                ))}
              </span>
            </a>
          )}
          {/* Waits for the past, so that the bird does not jump when the recent drawings appear. */}
          {past && <Bird />}
        </>
      )}
    </main>
  )
}

const Forward = () => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
)
