import { STAGE_ASPECT } from '../geometry/path'
import type { Bi, ObjectDef, SceneDef, Slot } from './types'

// Slack for floating point sums such as 0.1 + 0.2.
const EPS = 1e-9

const hasBoth = (b: Bi) => b.vi.trim() !== '' && b.en.trim() !== ''
// Written so that NaN counts as outside.
const inUnit = (v: number) => v >= 0 && v <= 1

export function validateObject(o: ObjectDef): string[] {
  const errors: string[] = []
  const report = (message: string) => errors.push(`${o.id}: ${message}`)

  if (!/^[a-z0-9-]+$/.test(o.id)) report('id chỉ được gồm a-z, 0-9 và -')
  if (!hasBoth(o.name)) report('thiếu tên tiếng Việt hoặc tiếng Anh')
  if (!(o.aspect > 0.2 && o.aspect < 5)) report('aspect phải trong khoảng (0.2, 5)')
  if (o.steps.length < 3 || o.steps.length > 12) report('số bước phải từ 3 đến 12')

  o.steps.forEach((step, i) => {
    const at = `bước ${i + 1}`
    if (step.part && !hasBoth(step.part)) report(`${at}: part phải có đủ vi và en`)
    if (step.strokes.length === 0) report(`${at}: không có nét`)
    for (const stroke of step.strokes) {
      if (stroke.pts.length < 2) report(`${at}: có nét dưới 2 điểm`)
      if (!stroke.pts.every((p) => inUnit(p.x) && inUnit(p.y))) report(`${at}: tọa độ ngoài khung`)
    }
  })

  if (!o.steps.some((step) => step.strokes.some((s) => !s.construction))) {
    report('không còn nét nào sau khi bỏ nét dựng')
  }
  return errors
}

const onStage = (s: Slot) =>
  s.x >= 0 && s.y >= 0 && s.x + s.w <= STAGE_ASPECT + EPS && s.y + s.h <= 1 + EPS

const overlap = (a: Slot, b: Slot) =>
  a.x + a.w > b.x + EPS && b.x + b.w > a.x + EPS && a.y + a.h > b.y + EPS && b.y + b.h > a.y + EPS

export function validateScene(s: SceneDef, hasObject: (id: string) => boolean): string[] {
  const errors: string[] = []
  const report = (message: string) => errors.push(`${s.id}: ${message}`)

  s.slots.forEach((slot, i) => {
    if (!hasObject(slot.objectId)) report(`ô ${slot.id}: món ${slot.objectId} không tồn tại`)
    // Written so that NaN counts as not positive.
    if (!(slot.w > 0 && slot.h > 0)) report(`ô ${slot.id}: kích thước phải lớn hơn 0`)
    if (!onStage(slot)) report(`ô ${slot.id}: ngoài sân khấu`)
    for (const other of s.slots.slice(i + 1)) {
      if (overlap(slot, other)) report(`ô ${slot.id} và ô ${other.id} chồng nhau`)
    }
  })
  return errors
}
