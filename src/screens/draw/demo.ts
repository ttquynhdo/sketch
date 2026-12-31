import type { Stroke } from '../../content/types'
import { strokeLength } from '../../geometry/path'

const SHORTEST_MS = 900
const LONGEST_MS = 2000
// Added per stage unit of length.
const MS_PER_LENGTH = 500

/** Level 3: how long the model stroke takes to draw itself. */
export const demoMs = (s: Stroke): number =>
  Math.min(LONGEST_MS, SHORTEST_MS + MS_PER_LENGTH * strokeLength(s))
