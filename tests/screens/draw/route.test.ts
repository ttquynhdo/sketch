import { drawRoute, parseDrawRoute } from '../../../src/screens/draw/route'

test('đọc được món, cảnh, mức và các món đổi', () => {
  expect(parseDrawRoute('/draw/object/vase')).toEqual({ kind: 'object', id: 'vase' })
  expect(parseDrawRoute('/draw/scene/summer-sea', 'l=4&o=sun:vase,bus:bridge')).toEqual({
    kind: 'scene',
    id: 'summer-sea',
    level: 4,
    overrides: { sun: 'vase', bus: 'bridge' },
  })
})

test.each(['l=0', 'l=5', 'l=2.5', 'l=', 'l=abc', 'l=%', 'o=', 'o=sun', 'o=:,', 'o=a:b:c', '&&=&'])(
  'bỏ qua tham số hỏng: %s',
  (query) => {
    expect(parseDrawRoute('/draw/object/vase', query)).toEqual({ kind: 'object', id: 'vase' })
  },
)

test('giữ phần đúng của ?o= khi có phần hỏng', () => {
  expect(parseDrawRoute('/draw/scene/s', 'o=sun:vase,,bus,x:')?.overrides).toEqual({ sun: 'vase' })
})

test.each(['/', '/draw', '/draw/object', '/draw/object/', '/draw/free/x', '/draw/object/a/b'])(
  '%s không phải đường dẫn vẽ',
  (path) => expect(parseDrawRoute(path)).toBeNull(),
)

test('đường dẫn viết ra thì đọc lại được, và không phụ thuộc thứ tự đổi món', () => {
  const target = { kind: 'scene', id: 's', level: 2, overrides: { sun: 'vase', bus: 'sun' } } as const
  const route = drawRoute(target)
  expect(route).toBe('/draw/scene/s?o=bus:sun,sun:vase&l=2')
  const [path, query] = route.split('?')
  expect(parseDrawRoute(path, query)).toEqual(target)
  expect(drawRoute({ kind: 'object', id: 'vase' })).toBe('/draw/object/vase')
  const left = { kind: 'object', id: 'vase', level: 2, drawing: 'a&b' } as const
  expect(parseDrawRoute('/draw/object/vase', drawRoute(left).split('?')[1])).toEqual(left)
})
