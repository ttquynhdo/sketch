import { armchair } from './objects/armchair'
import { bridge } from './objects/bridge'
import { bus } from './objects/bus'
import { cat } from './objects/cat'
import { floorLamp } from './objects/floor-lamp'
import { palmTree } from './objects/palm-tree'
import { personStanding } from './objects/person-standing'
import { sun } from './objects/sun'
import { vase } from './objects/vase'
import { nightWindow } from './objects/window'
import { readingCorner } from './scenes/reading-corner'
import { summerSea } from './scenes/summer-sea'
import type { CategoryId, ObjectDef, SceneDef } from './types'

export const allObjects: ObjectDef[] = [vase, personStanding, bus, bridge, palmTree, sun, cat, armchair, floorLamp, nightWindow]
export const allScenes: SceneDef[] = [summerSea, readingCorner]

export function getObject(id: string): ObjectDef | undefined {
  return allObjects.find((o) => o.id === id)
}

export function getScene(id: string): SceneDef | undefined {
  return allScenes.find((s) => s.id === id)
}

export function objectsByCategory(c: CategoryId): ObjectDef[] {
  return allObjects.filter((o) => o.category === c)
}
