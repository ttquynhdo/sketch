import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'

let db: typeof import('../../src/storage/db').db
let surface: typeof import('../../src/drawing/surface')
let Settings: typeof import('../../src/screens/Settings').Settings
let Gallery: typeof import('../../src/screens/Gallery').Gallery

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  localStorage.clear()
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  surface = await import('../../src/drawing/surface')
  ;({ Settings } = await import('../../src/screens/Settings'))
  ;({ Gallery } = await import('../../src/screens/Gallery'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const pause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
async function open() {
  render(<Settings />)
  await pause()
}
const toggle = (name: string) => screen.getByRole('switch', { name })
const on = (name: string) => toggle(name).getAttribute('aria-checked') === 'true'
const press = async (el: HTMLElement) => {
  await act(async () => void fireEvent.click(el))
  await pause()
}

test('mức hỗ trợ có bốn tên như ở màn hình vẽ, chọn thì được nhớ', async () => {
  await open()
  const levels = screen.getAllByRole('radio')
  expect(levels.map((l) => l.textContent)).toEqual(['Trace the lines', 'Follow the dots', 'Watch, then draw', 'On your own'])
  expect(levels.map((l) => l.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false', 'false'])
  await press(levels[2])
  expect(levels[2].getAttribute('aria-checked')).toBe('true')
  expect((await db.readSettings())?.level).toBe(3)
})

test('tắt nghĩa tiếng Việt thì được nhớ, và bộ sưu tập chỉ còn tên tiếng Anh', async () => {
  await db.saveDrawing({
    id: 'v', kind: 'object', name: { vi: 'lọ hoa', en: 'vase' }, strokes: [], createdAt: 1,
  })
  await open()
  expect(on('Show Vietnamese meanings')).toBe(true)
  await press(toggle('Show Vietnamese meanings'))
  expect(on('Show Vietnamese meanings')).toBe(false)
  expect((await db.readSettings())?.vietnamese).toBe(false)
  cleanup()
  render(<Gallery />)
  await pause()
  expect(document.body.textContent).toContain('vase')
  expect(document.body.textContent).not.toContain('lọ hoa')
})

test('so nét mặc định tắt, bật được', async () => {
  await open()
  expect(on('Show the guide next to my lines')).toBe(false)
  await press(toggle('Show the guide next to my lines'))
  expect((await db.readSettings())?.compareOverlay).toBe(true)
})

test('hiện đúng cài đặt đã lưu', async () => {
  await db.setSettings({ level: 4, vietnamese: false, compareOverlay: true })
  await open()
  expect(screen.getByRole('radio', { checked: true }).textContent).toBe('On your own')
  expect(on('Show Vietnamese meanings')).toBe(false)
  expect(on('Show the guide next to my lines')).toBe(true)
})

test('đã dùng bút thì ngón tay thôi vẽ, và bật lại được', async () => {
  surface.setFingersDraw(false)
  await open()
  expect(on('Draw with a finger')).toBe(false)
  await press(toggle('Draw with a finger'))
  expect(on('Draw with a finger')).toBe(true)
  expect(surface.fingersDraw()).toBe(true)
  vi.resetModules()
  expect((await import('../../src/drawing/surface')).fingersDraw()).toBe(true)
})

test('danh sách mong muốn: xem và xóa từng mục', async () => {
  await db.addWish('khủng long')
  await db.addWish('con mèo')
  await open()
  const items = () => screen.getAllByRole('listitem').map((li) => li.querySelector('span')!.textContent)
  expect(items()).toEqual(['khủng long', 'con mèo'])
  await press(screen.getByRole('button', { name: 'Delete khủng long' }))
  expect(items()).toEqual(['con mèo'])
  expect(await db.getWishlist()).toEqual(['con mèo'])
})
