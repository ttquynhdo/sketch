import 'fake-indexeddb/auto'
import { act, fireEvent, render, screen } from '@testing-library/preact'
import { App } from '../../src/app'
import { allObjects, allScenes, getScene } from '../../src/content'
import { CATEGORY_NAMES } from '../../src/content/types'

const everything = [...allObjects]

afterEach(() => {
  allObjects.splice(0, allObjects.length, ...everything)
  window.location.hash = ''
})

const at = (hash: string) => {
  window.location.hash = hash
  render(<App />)
}

test('hiện mọi món dưới nhóm của nó, chạm là vào vẽ', () => {
  at('#/browse')
  for (const o of allObjects) {
    const card = screen.getByRole('link', { name: `${o.name.en} · ${o.name.vi}` })
    expect(card.getAttribute('href')).toBe(`#/draw/object/${o.id}`)
    const group = CATEGORY_NAMES[o.category]
    expect(card.closest('section')!.querySelector('h2')!.textContent).toBe(`${group.en} · ${group.vi}`)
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
  const card = screen.getByRole('link', { name: `${scene.name.en} · ${scene.name.vi}` })
  expect(card.getAttribute('href')).toBe(`#/scene/${scene.id}`)
})

test('đường dẫn của một cảnh mở màn chọn cảnh', async () => {
  at('#/scene/summer-sea')
  expect(await screen.findByRole('link', { name: /^Step by step/ })).toBeTruthy()
})

test('món đã đổi còn nguyên khi bắt đầu vẽ rồi quay lại, và không thêm bước lùi nào', async () => {
  const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
  at('#/scene/summer-sea')
  const before = history.length
  const slots = () => screen.getByRole('group', { name: 'Things in this scene' }).textContent
  fireEvent.click(screen.getByRole('button', { name: 'bus · xe buýt' }))
  await settle()
  fireEvent.click(screen.getByRole('button', { name: 'vase · lọ hoa' }))
  await settle()
  const swapped = '#/scene/summer-sea?o=bus:vase'
  expect(window.location.hash).toBe(swapped)
  expect(history.length).toBe(before)

  window.location.hash = '#/draw/scene/summer-sea?o=bus:vase&l=1'
  await settle()
  expect(document.querySelector('.setup-scene')).toBeNull()
  window.location.hash = swapped
  await settle()
  expect(slots()).toContain('lọ hoa')
  expect(slots()).not.toContain('xe buýt')

  fireEvent.click(screen.getByRole('button', { name: 'vase · lọ hoa' }))
  await settle()
  fireEvent.click(screen.getByRole('button', { name: 'Change it back' }))
  await settle()
  expect(window.location.hash).toBe('#/scene/summer-sea')
})

test('món hoặc ô không có trong đường dẫn thì bỏ qua', async () => {
  at('#/scene/summer-sea?o=bus:nope,nope:vase,sun:sun,bridge:vase')
  for (const { objectId, id } of getScene('summer-sea')!.slots) {
    const name = everything.find((o) => o.id === (id === 'bridge' ? 'vase' : objectId))!.name
    expect(screen.getByRole('button', { name: `${name.en} · ${name.vi}` })).toBeTruthy()
  }
  const start = await screen.findByRole('link', { name: /^Step by step/ })
  expect(start.getAttribute('href')).toBe('#/draw/scene/summer-sea?o=bridge:vase&l=1')
})
