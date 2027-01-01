import { useEffect, useRef, useState } from 'preact/hooks'
import { allObjects, objectsByCategory } from '../content'
import { CATEGORY_NAMES, type CategoryId } from '../content/types'
import { normalize, search } from '../library/search'
import { loadSettings, useSettings } from '../storage/settings'
import { BiText } from './BiText'
import { typedIdea, wasAtIdea } from './hub'
import { SearchResults } from './idea/SearchResults'
import { ObjectCards } from './ObjectCard'
import { TopBar } from './TopBar'

const CATEGORIES = Object.keys(CATEGORY_NAMES) as CategoryId[]

/** For the person who has something in mind: a search, over everything there is to look through. */
export function Idea() {
  const { vietnamese } = useSettings()
  const [query, setQuery] = useState(typedIdea)
  // The box keeps its own text, so that nothing disturbs a letter still being composed.
  const box = useRef<HTMLInputElement>(null)

  useEffect(() => void loadSettings(), [])
  useEffect(() => wasAtIdea(query), [query])

  function clear() {
    if (box.current) box.current.value = ''
    setQuery('')
    box.current?.focus()
  }

  return (
    <main class="screen">
      <TopBar back="#/">
        <h1>I have an idea</h1>
      </TopBar>

      <div class="search-box">
        <input
          ref={box}
          defaultValue={query}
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
          <nav class="other-ways">
            <a class="tool" href="#/scene">
              Draw a scene
            </a>
            <a class="tool" href="#/free">
              Free drawing
            </a>
          </nav>
          {CATEGORIES.map((c) => ({ c, objects: objectsByCategory(c) }))
            .filter(({ objects }) => objects.length > 0)
            .map(({ c, objects }) => (
              <section key={c}>
                <h2>
                  <BiText name={CATEGORY_NAMES[c]} vietnamese={vietnamese} />
                </h2>
                <ObjectCards objects={objects} vietnamese={vietnamese} />
              </section>
            ))}
        </>
      )}
    </main>
  )
}
