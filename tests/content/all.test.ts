import { allObjects, allScenes, getObject, getScene, objectsByCategory } from '../../src/content'
import { CATEGORY_NAMES } from '../../src/content/types'
import { validateObject, validateScene } from '../../src/content/validate'
import { STAGE_ASPECT, samplePath } from '../../src/geometry/path'
import { normalize, search } from '../../src/library/search'
import { GRADING, VIETNAMESE } from '../language'

test.each(allObjects)('$id hợp lệ', (o) => expect(validateObject(o)).toEqual([]))
test.each(allScenes)('$id hợp lệ', (s) => expect(validateScene(s, (id) => !!getObject(id))).toEqual([]))

test('id không trùng nhau', () => {
  for (const list of [allObjects, allScenes]) {
    expect(new Set(list.map((x) => x.id)).size).toBe(list.length)
  }
})

test('có đủ 6 món và 1 cảnh của mẻ đầu', () => {
  for (const id of ['vase', 'person-standing', 'bus', 'bridge', 'palm-tree', 'sun']) {
    expect(getObject(id)?.id).toBe(id)
  }
  expect(getScene('summer-sea')?.id).toBe('summer-sea')
  expect(getObject('nope')).toBeUndefined()
  expect(getScene('nope')).toBeUndefined()
})

test('mỗi món tìm được bằng tên tiếng Việt không dấu và tên tiếng Anh', () => {
  for (const o of allObjects) {
    expect(search(normalize(o.name.vi), allObjects)[0].id).toBe(o.id)
    expect(search(o.name.en, allObjects)[0].id).toBe(o.id)
  }
})

test('tìm "người" hay "người đứng" đều ra người', () => {
  for (const q of ['người', 'nguoi', 'người đứng', 'nguoi dung']) {
    expect(search(q, allObjects)[0].id).toBe('person-standing')
  }
  expect(getObject('person-standing')!.name.vi).toBe('người')
})

test('objectsByCategory chỉ trả về món của nhóm đó', () => {
  expect(objectsByCategory('nature').map((o) => o.id).sort()).toEqual(['palm-tree', 'sun'])
})

test('gõ tên gọi khác nào cũng ra đúng món', () => {
  for (const o of allObjects) {
    for (const alias of o.aliases) {
      const q = normalize(alias)
      const exact = allObjects.filter((x) =>
        [x.name.vi, x.name.en, ...x.aliases].some((term) => normalize(term) === q),
      )
      const found = search(alias, allObjects).slice(0, exact.length)
      expect(found.map((x) => x.id), alias).toContain(o.id)
    }
  }
})

test.each(allScenes)('$id: không nét nền nào đi xuyên qua ô đặt món', (scene) => {
  const EPS = 1e-6
  for (const [i, stroke] of scene.background.flatMap((step) => step.strokes).entries()) {
    const pts = samplePath(stroke, 1000)
    expect(pts.every((p) => p.x >= 0 && p.x <= STAGE_ASPECT && p.y >= 0 && p.y <= 1)).toBe(true)
    for (const s of scene.slots) {
      const inside = pts.some(
        (p) => p.x > s.x + EPS && p.x < s.x + s.w - EPS && p.y > s.y + EPS && p.y < s.y + s.h - EPS,
      )
      expect(inside, `nét nền ${i + 1}, ô ${s.id}`).toBe(false)
    }
  }
})

const steps = [
  ...allObjects.flatMap((o) => o.steps.map((step, i) => ({ at: `${o.id} ${i + 1}`, step }))),
  ...allScenes.flatMap((s) => s.background.map((step, i) => ({ at: `${s.id} ${i + 1}`, step }))),
]

test.each(steps)('$at: có gợi ý, nét dựng có câu vì sao, không nhắc tên nút', ({ step }) => {
  expect(step.hint.trim()).not.toBe('')
  // "Start this step again" is the name of a button.
  expect(step.hint).not.toMatch(/again/i)
  if (step.strokes.some((s) => s.construction)) expect(step.why).toBeTruthy()
})

test.each(steps)('$at: lời hướng dẫn là tiếng Anh, không chấm điểm hay ra lệnh', ({ step }) => {
  const words = `${step.hint} ${step.why ?? ''}`
  expect(words).not.toMatch(VIETNAMESE)
  expect(words).not.toMatch(GRADING)
})

test('tên món, bộ phận, cảnh và nhóm có chữ tiếng Anh thật sự là tiếng Anh', () => {
  const names = [
    ...[...allObjects, ...allScenes].map((x) => x.name),
    ...steps.flatMap(({ step }) => step.part ?? []),
    ...Object.values(CATEGORY_NAMES),
  ]
  for (const { en } of names) expect(en).not.toMatch(VIETNAMESE)
})

test.each(allObjects)('$id: bắt đầu bằng phần phác, không vẽ thêm nét dựng về sau', (o) => {
  const light = o.steps.map((step) => step.strokes.every((s) => s.construction))
  const first = light.indexOf(false)
  expect(first).toBeGreaterThan(0)
  expect(o.steps.slice(first).flatMap((step) => step.strokes).some((s) => s.construction)).toBe(false)
  // The shapes are named too.
  for (const step of o.steps.slice(0, first)) expect(step.part).toBeTruthy()
})
