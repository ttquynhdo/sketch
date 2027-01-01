import { db, touch, type Drawing, type InProgress } from './db'
import { askToPersist } from './persist'

// What this run of the app last did with each drawing: its newest state, or null once it has been
// let go. It goes before what is read from storage, which may be older, or never have been written.
const newest = new Map<string, InProgress | null>()
// The drawings, by id, whose newest state may not be stored: a write of it or of an earlier one failed.
const unwritten = new Set<string>()
let retrying = false

/** Called when something could not be read, so that the list given may lack some. */
type Unread = () => void

function orNone<T>(list: T[] | null, unread?: Unread): T[] {
  if (!list) unread?.()
  return list ?? []
}

/** The newest state of a stored entry, or null when it has been let go. */
const latest = (stored: InProgress): InProgress | null =>
  newest.has(stored.id) ? newest.get(stored.id)! : stored

/** Stores a drawing as it now stands. True only when that worked. */
export const keepUnfinished = (p: InProgress): Promise<boolean> => keep({ ...p, touchedAt: touch() })

function keep(p: InProgress): Promise<boolean> {
  newest.set(p.id, p)
  const stored = db.setInProgress(p)
  // On the side, so that nothing waits for it.
  void stored.then((ok) => {
    if (ok) {
      askToPersist()
      rewrite()
    } else unwritten.add(p.id)
  })
  return stored
}

/**
 * Stores again what could not be stored before. It is always the newest state, and what has been let
 * go meanwhile is passed over. Writes run in the order they are asked for, so later ones win.
 */
function rewrite(): void {
  const ids = [...unwritten]
  unwritten.clear()
  for (const id of ids) {
    const p = newest.get(id)
    if (p) void keep(p)
  }
}

/** After a deletion that failed. A retry may have passed it over meanwhile, so it is due another. */
function putBack(p: InProgress): void {
  newest.set(p.id, p)
  unwritten.add(p.id)
}

/** True only when the entry is gone. */
async function drop(id: string): Promise<boolean> {
  const gone = await db.dropInProgress(id)
  if (gone) rewrite()
  return gone
}

export function dropUnfinished(id: string): void {
  newest.set(id, null)
  void drop(id)
}

/** Puts the picture among the finished drawings, and only then lets go of the stored session. */
async function deliver(p: InProgress): Promise<boolean> {
  if (!p.picture) return false
  if (!(await db.saveDrawing({ ...p.picture, updatedAt: p.touchedAt }))) return false
  // It may have been taken up again while it was being saved.
  if (newest.get(p.id) === p || !newest.has(p.id)) dropUnfinished(p.id)
  return true
}

/**
 * Saves a finished drawing, which `finished.picture` holds. True only when it is stored. Until it is, it
 * stays among the unsaved ones, whatever the person does next. `touchedAt` is for one that was last
 * touched earlier: it never replaces a version newer than that.
 */
export async function saveFinished(finished: InProgress, touchedAt = touch()): Promise<boolean> {
  const p = { ...finished, touchedAt }
  void keep(p)
  const stored = await deliver(p)
  if (stored) {
    askToPersist()
    void retryUnsaved()
  }
  return stored
}

/** Whether a stored entry is older than the finished drawing of the same id. Null when not known. */
async function outdated(p: InProgress): Promise<boolean | null> {
  const finished = await db.drawingVersion(p.id)
  return finished === null ? null : finished > 0 && finished >= (p.touchedAt ?? 0)
}

/**
 * The drawings to go on with, of this route when given. The ones with strokes come first, then the
 * ones touched last. Whoever opens or offers a drawing asks here, so that all pick the same one.
 * A stored one that cannot be compared with its finished picture is left out, and left as it is;
 * that too counts as not read.
 */
export async function listResumable(route?: string, unread?: Unread): Promise<InProgress[]> {
  const stored = await Promise.all(
    orNone(await db.listInProgress(route), unread).map(async (p) => ({ p, old: await outdated(p) })),
  )
  // From here on without waiting, so that the list is how things are now.
  const list: InProgress[] = []
  for (const { p, old } of stored) {
    if (newest.has(p.id)) continue
    if (old === false) list.push(p)
    // Left behind when it could not be dropped. Going on from it would replace the newer picture.
    else if (old) dropUnfinished(p.id)
    else unread?.()
  }
  for (const p of newest.values()) {
    if (p && !p.session.done && (route === undefined || p.route === route)) list.push(p)
  }
  const blank = (p: InProgress) => Number(p.session.drawn.length === 0)
  return list.sort((a, b) => blank(a) - blank(b) || (b.touchedAt ?? 0) - (a.touchedAt ?? 0))
}

/** The finished pictures that are not known to be saved, by id. */
async function listWaiting(unread?: Unread): Promise<Map<string, InProgress>> {
  const waiting = new Map(orNone(await db.listUnsaved(), unread).map((p) => [p.id, p]))
  for (const [id, p] of newest) {
    if (p?.picture) waiting.set(id, p)
    else waiting.delete(id)
  }
  return waiting
}

/** Every finished picture, newest first, also those still waiting to be saved. */
export async function listPictures(unread?: Unread): Promise<Drawing[]> {
  const [stored, waiting] = await Promise.all([db.listDrawings(), listWaiting(unread)])
  const all = new Map(orNone(stored, unread).map((d) => [d.id, d]))
  for (const [id, p] of waiting) {
    if ((all.get(id)?.updatedAt ?? 0) <= (p.touchedAt ?? 0)) all.set(id, p.picture!)
  }
  return [...all.values()].sort((a, b) => b.createdAt - a.createdAt)
}

/**
 * Deletes a finished picture for good, wherever it is kept. True only when that worked; otherwise
 * everything stays as it was. A session in which the person has gone on from it is kept.
 */
export async function deletePicture(id: string): Promise<boolean> {
  const stored = newest.has(id) ? null : await db.readUnfinished(id)
  if (stored === undefined) return false
  const old = stored !== null && !stored.picture && (await outdated(stored))
  if (old === null) return false
  // Asked again: it may have been saved or let go meanwhile.
  const before = newest.has(id) ? newest.get(id)! : old ? null : stored

  if (before && !before.picture) {
    // What is stored may still be the finished state, which would bring the picture back.
    const kept = { ...before, touchedAt: before.touchedAt || touch() }
    // It may be finished while this waits. Its picture, under the same id, is then a newer one.
    return (await db.setInProgress(kept)) && db.deleteDrawing(id, kept.touchedAt)
  }

  // Before anything is written, so that no retry under way saves it again.
  newest.set(id, null)
  const restore = () => {
    if (before && newest.get(id) === null) putBack(before)
  }
  // The entry goes first: one left alone would be taken for a picture still to be saved.
  if (!(await drop(id))) {
    restore()
    return false
  }
  if (await db.deleteDrawing(id)) return true
  restore()
  if (before) void db.setInProgress(before)
  return false
}

/**
 * Lets go for good of a drawing left unfinished. True only when that worked; otherwise it can still be
 * gone on with. A finished picture with the same id stays, and so does one still waiting to be saved.
 */
export async function deleteUnfinished(id: string): Promise<boolean> {
  const stored = newest.has(id) ? null : await db.readUnfinished(id)
  if (stored === undefined) return false
  // Asked again: it may have been touched meanwhile.
  const known = newest.has(id)
  const before = known ? newest.get(id)! : stored
  if (before?.picture) return false

  newest.set(id, null)
  if (await drop(id)) return true
  if (newest.get(id) === null) {
    if (!known) newest.delete(id)
    else if (before) putBack(before)
  }
  return false
}

/** Tries again to store the drawings and the finished pictures that could not be stored before. */
export async function retryUnsaved(): Promise<void> {
  rewrite()
  if (retrying) return
  retrying = true
  for (const stored of (await listWaiting()).values()) {
    // Asked anew each time: the earlier ones took a while.
    const p = latest(stored)
    if (p) await deliver(p)
  }
  retrying = false
}

/** Also tries again when the app comes back, and when it goes away, which may be the last chance. */
export function retryWhenShownOrHidden(): () => void {
  const retry = () => void retryUnsaved()
  document.addEventListener('visibilitychange', retry)
  return () => document.removeEventListener('visibilitychange', retry)
}
