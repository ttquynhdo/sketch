import { allObjects, allScenes, getObject, getScene, objectsByCategory } from '../../src/content'
import { validateObject, validateScene } from '../../src/content/validate'
import { STAGE_ASPECT, samplePath } from '../../src/geometry/path'
import { normalize, search } from '../../src/library/search'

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

test.each(steps)('$at: có gợi ý, nét dựng có câu vì sao, không nhắc "điểm" hay tên nút', ({ step }) => {
  expect(step.hint.trim()).not.toBe('')
  expect(`${step.hint} ${step.why ?? ''}`).not.toMatch(/điểm/i)
  // "Vẽ lại" is the name of a button.
  expect(step.hint).not.toMatch(/vẽ lại/i)
  if (step.strokes.some((s) => s.construction)) expect(step.why).toBeTruthy()
})
