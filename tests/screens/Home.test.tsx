import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import type { DrawTarget } from '../../src/screens/draw/route'

let db: typeof import('../../src/storage/db').db
let content: typeof import('../../src/content')
let guide: typeof import('../../src/guide/session')
let compose: typeof import('../../src/scene/compose')
let route: typeof import('../../src/screens/draw/route')
let Home: typeof import('../../src/screens/Home').Home

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  // As if the app had just been opened: settings and the storage connection are kept in modules.
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  content = await import('../../src/content')
  guide = await import('../../src/guide/session')
  compose = await import('../../src/scene/compose')
  route = await import('../../src/screens/draw/route')
  ;({ Home } = await import('../../src/screens/Home'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const pause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
async function open() {
  const view = render(<Home />)
  await pause()
  return view
}
const box = () => screen.getByRole<HTMLInputElement>('searchbox')
const type = (value: string) => act(async () => void fireEvent.input(box(), { target: { value } }))
const text = () => document.body.textContent ?? ''
const link = (name: string | RegExp) => screen.queryByRole('link', { name })
const wishButton = () => screen.queryByRole('button', { name: 'Add to my wish list' })

const pts = [{ x: 0.3, y: 0.3 }, { x: 0.6, y: 0.5 }]
async function leaveUnfinished(target: DrawTarget, done = false, id = 'd') {
  const steps =
    target.kind === 'object'
      ? compose.objectGuide(content.getObject(target.id)!)
      : compose.sceneGuide(content.getScene(target.id)!, target.overrides ?? {}, content.getObject)
  let session = guide.submitStroke(guide.createSession(steps, 1), pts, 3)
  if (done) session = guide.finish(session)
  await db.setInProgress({
    id, route: route.drawRoute(target), session, picture: done ? drawing(id) : undefined,
  })
}
const drawing = (id: string, createdAt = 1) => ({
  id, kind: 'free' as const, strokes: [{ pts, width: 3 }], createdAt,
})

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

test.each(['', '   ', '\u0301'])('ô tìm kiếm rỗng (%j) không hiện kết quả lẫn thông báo chưa có', async (blank) => {
  await open()
  await type('lo hoa')
  await type(blank)
  expect(link('vase · lọ hoa')).toBeNull()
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

test('có buổi vẽ dở thì hiện thẻ Vẽ tiếp', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  await open()
  const card = link(/Keep drawing/)!
  expect(card.textContent).toContain('vase · lọ hoa')
  expect(card.getAttribute('href')).toBe('#/draw/object/vase?d=d')
})

test('nhiều bức dở: ba bức mới nhất, bức mới nhất là thẻ chính, mỗi hình dẫn tới đúng bức của nó', async () => {
  const scene: DrawTarget = { kind: 'scene', id: 'summer-sea', level: 1 }
  await leaveUnfinished({ kind: 'object', id: 'sun' }, false, 'oldest')
  await leaveUnfinished(scene, false, 'a')
  await leaveUnfinished({ ...scene, level: 4 }, false, 'b')
  await leaveUnfinished({ kind: 'object', id: 'bus' }, false, 'c')
  // No longer in the library: not offered, and not in the way of the others.
  await leaveUnfinished({ kind: 'object', id: 'vase' }, false, 'gone')
  const vase = content.allObjects.findIndex((o) => o.id === 'vase')
  content.allObjects.splice(vase, 1)
  await open()
  const links = screen.getAllByRole('link', { name: /Keep drawing/ })
  expect(links.map((l) => l.getAttribute('href'))).toEqual([
    '#/draw/object/bus?d=c', '#/draw/scene/summer-sea?l=4&d=b', '#/draw/scene/summer-sea?l=1&d=a',
  ])
  expect(links.map((l) => l.textContent)).toEqual([expect.stringContaining('bus'), '', ''])
  expect(links.every((l) => l.querySelector('canvas'))).toBe(true)
  expect(links[1].getAttribute('aria-label')).toBe('Keep drawing: scene Summer by the sea')
})

test('thẻ Vẽ tiếp của một cảnh nói rõ là cảnh và mở đúng cảnh đã đổi món', async () => {
  const target: DrawTarget = { kind: 'scene', id: 'summer-sea', level: 2, overrides: { bus: 'vase' } }
  await leaveUnfinished(target)
  await open()
  const card = link(/Keep drawing/)!
  expect(card.textContent).toContain('scene: Summer by the sea')
  expect(card.getAttribute('href')).toBe(`#${route.drawRoute({ ...target, drawing: 'd' })}`)
})

test('bức đã xong mà chưa cất được không phải là bức để Vẽ tiếp', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' }, true)
  await open()
  expect(link(/Keep drawing/)).toBeNull()
})

test('trong lúc kho đang tải thì chưa nói gì về tranh cũ', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  render(<Home />)
  expect(link('Free drawing')).toBeTruthy()
  expect(link(/Keep drawing/)).toBeNull()
  expect(link('My drawings')).toBeNull()
  await pause()
  expect(link(/Keep drawing/)).toBeTruthy()
})

test('hiện nhiều nhất 4 tranh gần đây, dẫn tới bộ sưu tập', async () => {
  for (let i = 0; i < 6; i++) await db.saveDrawing(drawing(`d${i}`, i))
  await open()
  const recent = link(/Recent drawings/)!
  expect(recent.getAttribute('href')).toBe('#/gallery')
  expect(recent.querySelectorAll('canvas').length).toBe(4)
})

test('chỉ có bức dở, chưa có bức xong nào: vẫn có lối vào bộ sưu tập', async () => {
  for (const id of ['a', 'b', 'c', 'd']) await leaveUnfinished({ kind: 'object', id: 'vase' }, false, id)
  await open()
  expect(screen.getAllByRole('link', { name: /Keep drawing/ })).toHaveLength(3)
  expect(link('My drawings')?.getAttribute('href')).toBe('#/gallery')
  expect(link(/Recent drawings/)).toBeNull()
})

test('chưa có tranh nào thì không có mục tranh gần đây', async () => {
  await open()
  expect(link(/Recent drawings|My drawings/)).toBeNull()
})

test('chú chim và câu hỏi luôn ở đầu trang, dù có bức dở hay không', async () => {
  const top = () => document.querySelector('header')!
  const { unmount } = await open()
  expect(top().querySelector('.bird')).toBeTruthy()
  expect(top().querySelector('h1')?.textContent).toBe('What would you like to draw today?')
  unmount()
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  await open()
  expect(link(/Keep drawing/)).toBeTruthy()
  expect(top().querySelector('.bird')).toBeTruthy()
  expect(top().querySelector('h1')?.textContent).toBe('What would you like to draw today?')
})

test('các lối đi: cảnh, tự do, theo nhóm, cài đặt', async () => {
  await open()
  expect(link('Draw a scene')?.getAttribute('href')).toBe('#/scene')
  expect(link('Free drawing')?.getAttribute('href')).toBe('#/free')
  expect(link('Things to draw, by group')?.getAttribute('href')).toBe('#/browse')
  expect(link('Settings')?.getAttribute('href')).toBe('#/settings')
})

test('chú chim tự vẽ ra khi mở app, quay lại trang chủ thì đứng yên, và máy đọc màn hình bỏ qua', async () => {
  const bird = () => document.querySelector('.bird')
  const { unmount } = await open()
  expect(bird()?.classList.contains('drawing')).toBe(true)
  expect(bird()?.closest('[aria-hidden="true"]')).toBeTruthy()
  unmount()
  await open()
  expect(bird()).toBeTruthy()
  expect(bird()?.classList.contains('drawing')).toBe(false)
})

test('đã tắt nghĩa tiếng Việt thì chỉ còn tên tiếng Anh, tìm bằng tiếng Việt vẫn ra', async () => {
  await db.setSettings({ vietnamese: false })
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  await open()
  expect(text()).toContain('vase')
  expect(text()).not.toContain('lọ hoa')
  await type('lọ hoa')
  expect(link('vase')).toBeTruthy()
  expect(text()).not.toContain('lọ hoa')
})

test.each(['listDrawings', 'listInProgress'] as const)('chưa đọc được kho (%s) thì vẫn có lối vào bộ sưu tập', async (name) => {
  const read = vi.spyOn(db, name).mockResolvedValue(null)
  const view = await open()
  expect(link('My drawings')?.getAttribute('href')).toBe('#/gallery')
  view.unmount()
  read.mockRestore()
  await open()
  expect(link('My drawings')).toBeNull()
})
