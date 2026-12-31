import { bridge } from './objects/bridge'
import { bus } from './objects/bus'
import { palmTree } from './objects/palm-tree'
import { personStanding } from './objects/person-standing'
import { sun } from './objects/sun'
import { vase } from './objects/vase'
import { summerSea } from './scenes/summer-sea'
import type { CategoryId, ObjectDef, SceneDef } from './types'

export const allObjects: ObjectDef[] = [vase, personStanding, bus, bridge, palmTree, sun]
export const allScenes: SceneDef[] = [summerSea]

export function getObject(id: string): ObjectDef | undefined {
  return allObjects.find((o) => o.id === id)
}

export function getScene(id: string): SceneDef | undefined {
  return allScenes.find((s) => s.id === id)
}

export function objectsByCategory(c: CategoryId): ObjectDef[] {
  return allObjects.filter((o) => o.category === c)
}
