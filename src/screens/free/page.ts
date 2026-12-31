import type { Ink } from '../../drawing/render'
import { touched } from '../../drawing/eraser'
import type { Pt } from '../../content/types'

/** A free page. `past` holds what was on it before each stroke or erasing, oldest first. */
export type Page = { strokes: Ink[]; past: Ink[][] }

export const blank: Page = { strokes: [], past: [] }

const change = (page: Page, strokes: Ink[]): Page => ({
  strokes,
  past: [...page.past, page.strokes],
})

export const addStroke = (page: Page, stroke: Ink): Page => change(page, [...page.strokes, stroke])

/** Takes away every stroke touched, as one thing to undo. */
export function erase(page: Page, path: Pt[]): Page {
  const gone = new Set(touched(path, page.strokes))
  return gone.size === 0 ? page : change(page, page.strokes.filter((s) => !gone.has(s)))
}

export const canUndo = (page: Page) => page.past.length > 0 || page.strokes.length > 0

/** On a page taken up again the past is not known, and the strokes go one by one, latest first. */
export function undo(page: Page): Page {
  const before = page.past.at(-1)
  return before
    ? { strokes: before, past: page.past.slice(0, -1) }
    : { ...page, strokes: page.strokes.slice(0, -1) }
}

/** Lays what is on the page already on top of the strokes of an older one. */
export const takeUp = (older: Ink[], page: Page): Page => ({
  strokes: [...older, ...page.strokes],
  past: page.past.map((strokes) => [...older, ...strokes]),
})
