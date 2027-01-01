import { useEffect } from 'preact/hooks'
import { objectsByCategory } from '../content'
import { CATEGORY_NAMES, type CategoryId } from '../content/types'
import { loadSettings, useSettings } from '../storage/settings'
import { BiText } from './BiText'
import { ObjectCards } from './ObjectCard'
import { TopBar } from './TopBar'

const CATEGORIES = Object.keys(CATEGORY_NAMES) as CategoryId[]

/** Everything in the library, by group. */
export function Browse() {
  const { vietnamese } = useSettings()
  useEffect(() => void loadSettings(), [])

  return (
    <main class="screen">
      <TopBar back="#/">
        <h1>Things to draw, by group</h1>
      </TopBar>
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
    </main>
  )
}
