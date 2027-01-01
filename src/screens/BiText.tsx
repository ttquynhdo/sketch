import type { Bi } from '../content/types'

/** A name in English, with its Vietnamese meaning after it unless that is turned off. */
export function BiText({ name, vietnamese }: { name: Bi; vietnamese: boolean }) {
  if (!vietnamese) return <>{name.en}</>
  return (
    <>
      {name.en} · <span lang="vi">{name.vi}</span>
    </>
  )
}
