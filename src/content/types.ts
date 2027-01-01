export type Pt = { x: number; y: number }
export type Bi = { vi: string; en: string }
export type Stroke = { pts: Pt[]; smooth: boolean; construction?: boolean }
export type Step = { hint: string; part?: Bi; why?: string; strokes: Stroke[] }

export type CategoryId = 'home' | 'buildings' | 'vehicles' | 'nature' | 'living'

export const CATEGORY_NAMES: Record<CategoryId, Bi> = {
  home: { vi: 'Đồ trong nhà', en: 'Things at home' },
  buildings: { vi: 'Công trình', en: 'Buildings and bridges' },
  vehicles: { vi: 'Xe cộ', en: 'Vehicles' },
  nature: { vi: 'Thiên nhiên', en: 'Nature' },
  living: { vi: 'Người và con vật', en: 'People and animals' },
}

export type ObjectDef = {
  id: string
  name: Bi
  aliases: string[]
  category: CategoryId
  /** Width / height of the object's frame. */
  aspect: number
  /** Coordinates are in the object's frame: x, y in [0, 1], origin at the top left. */
  steps: Step[]
}

/** Position and size are in stage units. */
export type Slot = { id: string; x: number; y: number; w: number; h: number; objectId: string }

/** `background` coordinates are in stage units. */
export type SceneDef = { id: string; name: Bi; background: Step[]; slots: Slot[] }
