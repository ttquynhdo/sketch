import { useState } from 'preact/hooks'
import { objectsByCategory } from '../../content'
import { CATEGORY_NAMES, type CategoryId, type ObjectDef } from '../../content/types'
import { db } from '../../storage/db'
import { ObjectCards } from '../ObjectCard'

const SUGGESTIONS = 3

/** One from each group, for variety. */
const suggestions = () =>
  (Object.keys(CATEGORY_NAMES) as CategoryId[])
    .flatMap((c) => objectsByCategory(c).slice(0, 1))
    .slice(0, SUGGESTIONS)

/** What was found for `text`, or a way on when there is nothing. */
export function SearchResults(props: { text: string; found: ObjectDef[]; vietnamese: boolean }) {
  const { text, found, vietnamese } = props
  const [noted, setNoted] = useState<string | null>(null)

  if (found.length > 0) return <ObjectCards objects={found} vietnamese={vietnamese} />

  const note = async () => {
    if (await db.addWish(text)) setNoted(text)
  }
  return (
    <>
      <section class="missing">
        <p>
          We don't have '<span class="typed">{text}</span>' yet.
        </p>
        <div class="missing-note">
          {noted === text ? (
            <span role="status">Added to your wish list.</span>
          ) : (
            <button type="button" class="tool" onClick={note}>
              Add to my wish list
            </button>
          )}
        </div>
      </section>
      <section>
        <h2>Or try one of these</h2>
        <ObjectCards objects={suggestions()} vietnamese={vietnamese} />
      </section>
    </>
  )
}
