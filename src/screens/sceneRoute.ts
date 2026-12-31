import { drawRoute, parseDrawRoute, type DrawTarget } from './draw/route'

type SceneTarget = Pick<DrawTarget, 'id' | 'overrides'>

// The path that draws the scene, without its first part, so that swaps are written the same way.
const DRAW = '/draw'

/** The path of the screen that sets up this scene, with the objects swapped so far. */
export function sceneRoute(target: SceneTarget): string {
  return drawRoute({ kind: 'scene', ...target }).slice(DRAW.length)
}

/** Null when `path` is not that of a scene. */
export function parseSceneRoute(path: string, query?: string): SceneTarget | null {
  const target = parseDrawRoute(DRAW + path, query)
  return target?.kind === 'scene' ? { id: target.id, overrides: target.overrides } : null
}
