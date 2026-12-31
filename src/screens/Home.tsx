import { useEffect, useRef, useState } from 'preact/hooks'
import { allObjects } from '../content'
import { normalize, search } from '../library/search'
import type { Drawing } from '../storage/db'
import { db } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { findUnfinished, ResumeCard, type Unfinished } from './home/ResumeCard'
import { SearchResults } from './home/SearchResults'
import { DrawingPicture } from './DrawingPicture'
import { scenesLink } from './Scenes'

const RECENT = 4

/** What the person left here before. */
type Past = { recent: Drawing[]; unfinished: Unfinished | null }

async function loadPast(): Promise<Past> {
  // In this order: a drawing just finished is first stored, and only then no longer unfinished.
  const drawings = await db.listDrawings()
  const [progress] = await Promise.all([db.getInProgress(), loadSettings()])
  const kept = progress?.session.done && drawings.some((d) => d.id === progress.drawingId)
  return { recent: drawings.slice(0, RECENT), unfinished: kept ? null : findUnfinished(progress) }
}

/** The first page: everything that leads to drawing. */
export function Home() {
  const { english } = useSettings()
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
        {past?.unfinished && <ResumeCard unfinished={past.unfinished} english={english} />}
        {past && !past.unfinished && <h1>Hôm nay vẽ gì?</h1>}
        <a class="tool quiet home-settings" href="#/settings" aria-label="Cài đặt">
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
          aria-label="Tìm món để vẽ"
          placeholder="Tìm món để vẽ: lọ hoa, xe buýt…"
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
          <button type="button" class="tool quiet search-clear" aria-label="Xóa chữ đã gõ" onClick={clear}>
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
            </svg>
          </button>
        )}
      </div>

      {normalize(query) ? (
        <SearchResults text={query.trim()} found={search(query, allObjects)} english={english} />
      ) : (
        <>
          <nav class="entrances">
            <a class="button" href={scenesLink()}>
              Vẽ một cảnh
            </a>
            <a class="button" href="#/free">
              Vẽ tự do
            </a>
          </nav>
          <a class="row" href="#/browse">
            Xem theo nhóm
            <Forward />
          </a>
          {past && past.recent.length > 0 && (
            <a class="recent" href="#/gallery">
              <span class="recent-title">
                Tranh gần đây
                <Forward />
              </span>
              <span class="recent-pictures">
                {past.recent.map((d) => (
                  <DrawingPicture key={d.id} strokes={d.strokes} />
                ))}
              </span>
            </a>
          )}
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
