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
export function SearchResults(props: { text: string; found: ObjectDef[]; english: boolean }) {
  const { text, found, english } = props
  const [noted, setNoted] = useState<string | null>(null)

  if (found.length > 0) return <ObjectCards objects={found} english={english} />

  const note = async () => {
    if (await db.addWish(text)) setNoted(text)
  }
  return (
    <>
      <section class="missing">
        <p>Chưa có '{text}' trong thư viện.</p>
        <div class="missing-note">
          {noted === text ? (
            <span role="status">Đã ghi lại.</span>
          ) : (
            <button type="button" class="tool" onClick={note}>
              Ghi lại để thêm sau
            </button>
          )}
        </div>
      </section>
      <section>
        <h2>Hay là vẽ thử</h2>
        <ObjectCards objects={suggestions()} english={english} />
      </section>
    </>
  )
}
