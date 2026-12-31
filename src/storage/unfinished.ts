import { db, type InProgress } from './db'

// What this run of the app last did with each drawing: its newest state, or null once it has been
// let go. It goes before what is read from storage, which may be older, or never have been written.
const newest = new Map<string, InProgress | null>()
let retrying = false

/** Stores a drawing as it now stands. True only when that worked. */
export function keepUnfinished(p: InProgress): Promise<boolean> {
  newest.set(p.id, p)
  return db.setInProgress(p)
}

export function dropUnfinished(id: string): void {
  newest.set(id, null)
  void db.dropInProgress(id)
}

/** Puts the picture among the finished drawings, and only then lets go of the stored session. */
async function deliver(p: InProgress): Promise<boolean> {
  if (!p.picture || !(await db.saveDrawing(p.picture))) return false
  // It may have been taken up again while it was being saved.
  if (newest.get(p.id) === p || !newest.has(p.id)) dropUnfinished(p.id)
  return true
}

/**
 * Saves a finished drawing, which `p.picture` holds. True only when it is stored. Until it is, it
 * stays among the unsaved ones, whatever the person does next.
 */
export async function saveFinished(p: InProgress): Promise<boolean> {
  void keepUnfinished(p)
  const stored = await deliver(p)
  if (stored) void retryUnsaved()
  return stored
}

/** Tries again to save the finished pictures that could not be saved before. */
export async function retryUnsaved(): Promise<void> {
  if (retrying) return
  retrying = true
  const waiting = new Map((await db.listUnsaved()).map((p) => [p.id, p]))
  for (const [id, p] of newest) if (p?.picture) waiting.set(id, p)
  for (const [id, stored] of waiting) {
    // Asked anew each time: the earlier ones took a while.
    const p = newest.has(id) ? newest.get(id) : stored
    if (p) await deliver(p)
  }
  retrying = false
}
