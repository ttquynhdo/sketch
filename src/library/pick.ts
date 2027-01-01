import type { ObjectDef } from '../content/types'

/** One object by chance, and when there is a choice, none of those in `avoid`. */
export function pickObject(objects: ObjectDef[], avoid: ReadonlySet<string>): ObjectDef {
  const fresh = objects.filter((o) => !avoid.has(o.id))
  const from = fresh.length > 0 ? fresh : objects
  return from[Math.floor(Math.random() * from.length)]
}
