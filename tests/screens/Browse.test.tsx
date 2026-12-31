import 'fake-indexeddb/auto'
import { render, screen } from '@testing-library/preact'
import { App } from '../../src/app'
import { allObjects, allScenes } from '../../src/content'
import { CATEGORY_NAMES } from '../../src/content/types'

afterEach(() => {
  window.location.hash = ''
})

const at = (hash: string) => {
  window.location.hash = hash
  render(<App />)
}

test('hiện mọi món dưới nhóm của nó, chạm là vào vẽ', () => {
  at('#/browse')
  for (const o of allObjects) {
    const card = screen.getByRole('link', { name: `${o.name.vi} · ${o.name.en}` })
    expect(card.getAttribute('href')).toBe(`#/draw/object/${o.id}`)
    const group = CATEGORY_NAMES[o.category]
    expect(card.closest('section')!.querySelector('h2')!.textContent).toBe(`${group.vi} · ${group.en}`)
  }
})

test('nhóm rỗng thì ẩn', () => {
  const others = allObjects.filter((o) => o.category !== 'vehicles')
  allObjects.splice(0, allObjects.length, ...others)
  at('#/browse')
  expect(screen.getAllByRole('link').length).toBeGreaterThan(others.length)
  expect(screen.queryByText(CATEGORY_NAMES.vehicles.vi, { exact: false })).toBeNull()
})

test('danh sách cảnh và màn chọn cảnh có đường dẫn riêng', () => {
  at('#/scene')
  const [scene] = allScenes
  const card = screen.getByRole('link', { name: `${scene.name.vi} · ${scene.name.en}` })
  expect(card.getAttribute('href')).toBe(`#/scene/${scene.id}`)
})

test('đường dẫn của một cảnh mở màn chọn cảnh', () => {
  at('#/scene/summer-sea')
  expect(screen.getByRole('link', { name: /^Vẽ theo/ })).toBeTruthy()
})
