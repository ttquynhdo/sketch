import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'

let db: typeof import('../../src/storage/db').db
let Idea: typeof import('../../src/screens/Idea').Idea

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  // As if the app had just been opened: settings and the storage connection are kept in modules.
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  ;({ Idea } = await import('../../src/screens/Idea'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
async function open() {
  const view = render(<Idea />)
  await pause()
  return view
}
const box = () => screen.getByRole<HTMLInputElement>('searchbox')
const type = (value: string) => act(async () => void fireEvent.input(box(), { target: { value } }))
const text = () => document.body.textContent ?? ''
const link = (name: string | RegExp) => screen.queryByRole('link', { name })
const wishButton = () => screen.queryByRole('button', { name: 'Add to my wish list' })

test('gõ "lo hoa" hiện thẻ lọ hoa · vase, chạm là vào vẽ', async () => {
  await open()
  await type('lo hoa')
  expect(link('vase · lọ hoa')?.getAttribute('href')).toBe('#/draw/object/vase')
  expect(text()).not.toContain("We don't have")
})

test('kết quả hiện ngay cả khi bộ gõ còn đang ghép chữ', async () => {
  await open()
  fireEvent.compositionStart(box())
  await act(async () => {
    box().value = 'xe bú'
    box().dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
  })
  expect(link('bus · xe buýt')).toBeTruthy()
  expect(box().value).toBe('xe bú')
})

test('gõ thứ không có hiện lời mời ghi lại và bấm thì lưu vào danh sách mong muốn', async () => {
  await open()
  await type(' khủng long ')
  expect(text()).toContain("We don't have 'khủng long' yet.")
  await act(async () => void fireEvent.click(wishButton()!))
  await pause()
  expect(screen.getByText('Added to your wish list.')).toBeTruthy()
  expect(wishButton()).toBeNull()
  expect(await db.getWishlist()).toEqual(['khủng long'])
  // Something to draw right away.
  expect(document.querySelectorAll('a[href^="#/draw/object/"]').length).toBeGreaterThan(1)
})

test('chưa ghi lại được thì không nói là đã ghi, và nút vẫn bấm được', async () => {
  const add = vi.spyOn(db, 'addWish').mockResolvedValue(false)
  await open()
  await type('khủng long')
  await act(async () => void fireEvent.click(wishButton()!))
  expect(screen.queryByText('Added to your wish list.')).toBeNull()
  add.mockRestore()
  await act(async () => void fireEvent.click(wishButton()!))
  await pause()
  expect(screen.getByText('Added to your wish list.')).toBeTruthy()
})

test('gõ thứ khác thì nút ghi lại trở về như cũ', async () => {
  await open()
  await type('khủng long')
  await act(async () => void fireEvent.click(wishButton()!))
  await pause()
  expect(screen.getByText('Added to your wish list.')).toBeTruthy()
  await type('khủng long con')
  expect(wishButton()).toBeTruthy()
  expect(screen.queryByText('Added to your wish list.')).toBeNull()
})

test('chữ đã gõ được hiện nguyên văn, không thành thẻ HTML', async () => {
  await open()
  await type('<img src=x>')
  expect(text()).toContain("'<img src=x>'")
  expect(document.querySelector('img')).toBeNull()
})

test.each(['', '   ', '\u0301'])('ô tìm kiếm rỗng (%j) hiện lại cả thư viện, không có thông báo chưa có', async (blank) => {
  await open()
  await type('lo hoa')
  await type(blank)
  // The whole library again.
  expect(link('bus · xe buýt')).toBeTruthy()
  expect(text()).not.toContain("We don't have")
  expect(link('Draw a scene')).toBeTruthy()
})

test('nút xóa làm trống ô tìm kiếm', async () => {
  await open()
  expect(screen.queryByRole('button', { name: 'Clear the search' })).toBeNull()
  await type('lo hoa')
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Clear the search' })))
  expect(box().value).toBe('')
  expect(link('Draw a scene')).toBeTruthy()
})

test('các lối đi: cảnh, tự do, và về trang đầu', async () => {
  await open()
  expect(link('Draw a scene')?.getAttribute('href')).toBe('#/scene')
  expect(link('Free drawing')?.getAttribute('href')).toBe('#/free')
  expect(link('Back')?.getAttribute('href')).toBe('#/')
})

test('đã tắt nghĩa tiếng Việt thì chỉ còn tên tiếng Anh, tìm bằng tiếng Việt vẫn ra', async () => {
  await db.setSettings({ vietnamese: false })
  await open()
  await type('lọ hoa')
  expect(link('vase')).toBeTruthy()
  expect(text()).not.toContain('lọ hoa')
})
