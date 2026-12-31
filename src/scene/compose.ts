import type { Bi, ObjectDef, SceneDef, Step } from '../content/types'
import { STAGE_ASPECT, fitFrame, placeSteps, type Frame } from '../geometry/path'

/** `owner` is the object a step belongs to within a scene. */
export type GuideStep = Step & { owner?: Bi }

// An object on its own leaves a tenth of the stage free on every side.
const OBJECT_AREA: Frame = { x: 0.1 * STAGE_ASPECT, y: 0.1, w: 0.8 * STAGE_ASPECT, h: 0.8 }

export function objectGuide(obj: ObjectDef): GuideStep[] {
  return placeSteps(obj.steps, fitFrame(obj.aspect, OBJECT_AREA, 'center'))
}

/**
 * The background first, then each slot's object in slot order. `overrides` maps slot ids to
 * object ids. An unknown override gives way to the slot's own object; if that is unknown too,
 * the slot is left empty.
 */
export function sceneGuide(
  scene: SceneDef,
  overrides: Record<string, string>,
  getObject: (id: string) => ObjectDef | undefined,
): GuideStep[] {
  const furniture = scene.slots.flatMap((slot): GuideStep[] => {
    const override = overrides[slot.id]
    const obj = (override === undefined ? undefined : getObject(override)) ?? getObject(slot.objectId)
    if (!obj) return []
    const placed = placeSteps(obj.steps, fitFrame(obj.aspect, slot, 'bottom'))
    return placed.map((step) => ({ ...step, owner: obj.name }))
  })
  return [...scene.background, ...furniture]
}
