import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'

let db: typeof import('../../src/storage/db').db
let content: typeof import('../../src/content')
let sceneGuide: typeof import('../../src/scene/compose').sceneGuide
let SceneSetup: typeof import('../../src/screens/SceneSetup').SceneSetup

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  content = await import('../../src/content')
  ;({ sceneGuide } = await import('../../src/scene/compose'))
  ;({ SceneSetup } = await import('../../src/screens/SceneSetup'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function open(id = 'summer-sea') {
  render(<SceneSetup id={id} />)
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
}
const slots = () => within(screen.getByRole('group', { name: 'Các món trong cảnh' }))
const choices = () => within(screen.getByRole('group', { name: 'Chọn món' }))
const press = (el: HTMLElement) => act(async () => void fireEvent.click(el))
const href = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
const steps = (overrides = {}) =>
  sceneGuide(content.getScene('summer-sea')!, overrides, content.getObject).length

test('mỗi ô có tên hai tiếng, có số bước và hai lối vẽ', async () => {
  await open()
  for (const name of ['mặt trời · sun', 'cây cầu · bridge', 'cây dừa · palm tree', 'xe buýt · bus']) {
    expect(slots().getByRole('button', { name })).toBeTruthy()
  }
  expect(screen.getByText(`Khoảng ${steps()} bước`)).toBeTruthy()
  expect(href(/^Vẽ theo/)).toBe('#/draw/scene/summer-sea?l=1')
  expect(href(/^Tự vẽ/)).toBe('#/draw/scene/summer-sea?l=4')
  expect(document.body.textContent).not.toContain('điểm')
})

test('đổi món trong một ô rồi đưa về mặc định', async () => {
  await open()
  await press(slots().getByRole('button', { name: 'xe buýt · bus' }))
  expect(choices().getAllByRole('button').length).toBe(content.allObjects.length)
  expect(screen.queryByRole('button', { name: /Về món ban đầu/ })).toBeNull()

  await press(choices().getByRole('button', { name: 'lọ hoa · vase' }))
  expect(slots().getByRole('button', { name: 'lọ hoa · vase' })).toBeTruthy()
  expect(slots().queryByRole('button', { name: 'xe buýt · bus' })).toBeNull()
  expect(screen.getByText(`Khoảng ${steps({ bus: 'vase' })} bước`)).toBeTruthy()
  expect(href(/^Vẽ theo/)).toBe('#/draw/scene/summer-sea?o=bus:vase&l=1')
  expect(href(/^Tự vẽ/)).toBe('#/draw/scene/summer-sea?o=bus:vase&l=4')

  await press(screen.getByRole('button', { name: /Về món ban đầu/ }))
  expect(slots().getByRole('button', { name: 'xe buýt · bus' })).toBeTruthy()
  expect(href(/^Vẽ theo/)).toBe('#/draw/scene/summer-sea?l=1')
})

test('chọn lại đúng món mặc định trong danh sách cũng là về mặc định', async () => {
  await open()
  await press(slots().getByRole('button', { name: 'mặt trời · sun' }))
  await press(choices().getByRole('button', { name: 'cây cầu · bridge' }))
  await press(choices().getByRole('button', { name: 'mặt trời · sun' }))
  expect(href(/^Vẽ theo/)).toBe('#/draw/scene/summer-sea?l=1')
})

test.each([[2, 2], [4, 3]] as const)('mức đang lưu %i thì Vẽ theo dùng mức %i', async (saved, used) => {
  await db.setSettings({ level: saved })
  await open()
  expect(href(/^Vẽ theo/)).toBe(`#/draw/scene/summer-sea?l=${used}`)
})

test('đã tắt tiếng Anh thì nhãn chỉ còn tiếng Việt', async () => {
  await db.setSettings({ english: false })
  await open()
  expect(slots().getByRole('button', { name: 'xe buýt' })).toBeTruthy()
  expect(document.body.textContent).not.toMatch(/bus|summer/)
})

test('cảnh không có thì nói nhẹ nhàng và có lối về', async () => {
  await open('nope')
  expect(screen.getByText(/Cảnh này chưa có ở đây/)).toBeTruthy()
  expect(href(/Về trang đầu/)).toBe('#/')
})
