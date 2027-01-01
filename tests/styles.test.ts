import { readFileSync } from 'node:fs'
import { STAGE_ASPECT } from '../src/geometry/path'

const css = readFileSync('src/styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
/** The touch-action of every rule that sets one, by selector. */
const touch = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selector, body]) => {
  const value = /touch-action:\s*([^;]+);/.exec(body)?.[1]
  return value ? [[selector.trim(), value] as const] : []
})

// A browser allows only what the touched element and everything around it allow.
test('không màn nào phóng to được bằng hai ngón hay chạm đúp, danh sách vẫn cuộn được', () => {
  expect(Object.fromEntries(touch).html).toBe('pan-x pan-y')
  for (const [, value] of touch) expect(['pan-x pan-y', 'pan-x', 'pan-y', 'none']).toContain(value)
})

test('màn vẽ không cuộn, không phóng', () => {
  expect(Object.fromEntries(touch)['.draw']).toBe('none')
})

test('khung tranh trong CSS cùng tỉ lệ với sân khấu', () => {
  const [, w, h] = /--stage-aspect:\s*(\d+)\s*\/\s*(\d+);/.exec(css) ?? []
  expect(Number(w) / Number(h)).toBe(STAGE_ASPECT)
})
