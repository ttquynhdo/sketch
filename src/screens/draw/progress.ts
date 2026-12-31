import type { Session } from '../../guide/session'
import { db, type InProgress } from '../../storage/db'

// Only one unfinished drawing is stored. This is the latest one given to it, so that a slow save of
// an earlier picture cannot clear away what has been drawn since, here or on another screen.
let latest: Session | null = null

export function keepProgress(p: InProgress): void {
  latest = p.session
  void db.setInProgress(p)
}

/** Forgets the stored copy, if it is still this session. */
export function dropProgress(session: Session | null): void {
  if (latest !== session) return
  latest = null
  void db.setInProgress(null)
}
