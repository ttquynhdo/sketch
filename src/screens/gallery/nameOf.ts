import { getObject, getScene } from '../../content'
import type { Bi } from '../../content/types'
import type { Drawing } from '../../storage/db'

/** What a finished picture is of, as it is called now. Without it in the library, the name stored. */
export function nameOf({ kind, refId = '', name }: Drawing): Bi | undefined {
  const now = kind === 'scene' ? getScene(refId) : kind === 'object' ? getObject(refId) : undefined
  return now?.name ?? name
}
