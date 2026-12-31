import { db, type Drawing, type InProgress } from './db'

// What this run of the app last did with each drawing: its newest state, or null once it has been
// let go. It goes before what is read from storage, which may be older, or never have been written.
const newest = new Map<string, InProgress | null>()
let retrying = false

/** The newest state of a stored entry, or null when it has been let go. */
export const latest = (stored: InProgress): InProgress | null =>
  newest.has(stored.id) ? newest.get(stored.id)! : stored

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

/** The finished pictures that are not known to be saved, by id. */
async function listWaiting(): Promise<Map<string, InProgress>> {
  const waiting = new Map((await db.listUnsaved()).map((p) => [p.id, p]))
  for (const [id, p] of newest) {
    if (p?.picture) waiting.set(id, p)
    else waiting.delete(id)
  }
  return waiting
}

/** Every finished picture, newest first, also those still waiting to be saved. */
export async function listPictures(): Promise<Drawing[]> {
  const [stored, waiting] = await Promise.all([db.listDrawings(), listWaiting()])
  const all = new Map(stored.map((d) => [d.id, d]))
  for (const [id, p] of waiting) all.set(id, p.picture!)
  return [...all.values()].sort((a, b) => b.createdAt - a.createdAt)
}

/** Deletes a finished picture for good, wherever it is kept. True only when that worked. */
export async function deletePicture(id: string): Promise<boolean> {
  // First, so that no retry under way saves it again.
  newest.set(id, null)
  const gone = await Promise.all([db.dropInProgress(id), db.deleteDrawing(id)])
  return gone.every(Boolean)
}

/** Tries again to save the finished pictures that could not be saved before. */
export async function retryUnsaved(): Promise<void> {
  if (retrying) return
  retrying = true
  for (const stored of (await listWaiting()).values()) {
    // Asked anew each time: the earlier ones took a while.
    const p = latest(stored)
    if (p) await deliver(p)
  }
  retrying = false
}
