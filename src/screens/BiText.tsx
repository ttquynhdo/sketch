import type { Bi } from '../content/types'

/** A name in both languages, or only in Vietnamese when English is turned off. */
export function BiText({ name, english }: { name: Bi; english: boolean }) {
  if (!english) return <>{name.vi}</>
  return (
    <>
      {name.vi} · <span lang="en">{name.en}</span>
    </>
  )
}
