import type { Level } from '../../guide/session'

/** What to draw. `overrides` maps a scene's slot ids to object ids. */
export type DrawTarget = {
  kind: 'object' | 'scene'
  id: string
  level?: Level
  overrides?: Record<string, string>
  /** The id of the unfinished drawing to go on with. */
  drawing?: string
}

/** The path that opens this drawing. The same drawing always gives the same path. */
export function drawRoute({ kind, id, level, overrides = {}, drawing }: DrawTarget): string {
  const swaps = Object.entries(overrides)
    .map(([slot, object]) => `${slot}:${object}`)
    .sort()
  const query = [
    ...(swaps.length > 0 ? [`o=${swaps.join(',')}`] : []),
    ...(level === undefined ? [] : [`l=${level}`]),
    ...(drawing ? [`d=${encodeURIComponent(drawing)}`] : []),
  ]
  return `/draw/${kind}/${id}${query.length > 0 ? `?${query.join('&')}` : ''}`
}

/** Null when `path` is not a drawing. Parts of `query` that make no sense are ignored. */
export function parseDrawRoute(path: string, query = ''): DrawTarget | null {
  const [, kind, id] = /^\/draw\/(object|scene)\/([^/]+)$/.exec(path) ?? []
  if (kind !== 'object' && kind !== 'scene') return null

  const params = new URLSearchParams(query)
  const target: DrawTarget = { kind, id }
  const level = params.get('l') ?? ''
  if (/^[1-4]$/.test(level)) target.level = Number(level) as Level

  const swaps = (params.get('o') ?? '')
    .split(',')
    .map((swap) => swap.split(':'))
    .filter((parts) => parts.length === 2 && parts.every(Boolean))
  if (swaps.length > 0) target.overrides = Object.fromEntries(swaps)
  const drawing = params.get('d')
  if (drawing) target.drawing = drawing
  return target
}
