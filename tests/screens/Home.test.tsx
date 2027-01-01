import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import type { SceneDef } from '../../src/content/types'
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
const wishButton = () => screen.queryByRole('button', { name: 'Ghi lại để thêm sau' })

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
  expect(link('lọ hoa · vase')?.getAttribute('href')).toBe('#/draw/object/vase')
  expect(text()).not.toContain('Chưa có')
})

test('kết quả hiện ngay cả khi bộ gõ còn đang ghép chữ', async () => {
  await open()
  fireEvent.compositionStart(box())
  await act(async () => {
    box().value = 'xe bú'
    box().dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }))
  })
  expect(link('xe buýt · bus')).toBeTruthy()
  expect(box().value).toBe('xe bú')
})

test('gõ thứ không có hiện lời mời ghi lại và bấm thì lưu vào danh sách mong muốn', async () => {
  await open()
  await type(' khủng long ')
  expect(text()).toContain("Chưa có 'khủng long' trong thư viện.")
  await act(async () => void fireEvent.click(wishButton()!))
  await pause()
  expect(screen.getByText('Đã ghi lại.')).toBeTruthy()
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
  expect(screen.queryByText('Đã ghi lại.')).toBeNull()
  add.mockRestore()
  await act(async () => void fireEvent.click(wishButton()!))
  await pause()
  expect(screen.getByText('Đã ghi lại.')).toBeTruthy()
})

test('gõ thứ khác thì nút ghi lại trở về như cũ', async () => {
  await open()
  await type('khủng long')
  await act(async () => void fireEvent.click(wishButton()!))
  await pause()
  expect(screen.getByText('Đã ghi lại.')).toBeTruthy()
  await type('khủng long con')
  expect(wishButton()).toBeTruthy()
  expect(screen.queryByText('Đã ghi lại.')).toBeNull()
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
  expect(link('lọ hoa · vase')).toBeNull()
  expect(text()).not.toContain('Chưa có')
  expect(link('Vẽ một cảnh')).toBeTruthy()
})

test('nút xóa làm trống ô tìm kiếm', async () => {
  await open()
  expect(screen.queryByRole('button', { name: 'Xóa chữ đã gõ' })).toBeNull()
  await type('lo hoa')
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Xóa chữ đã gõ' })))
  expect(box().value).toBe('')
  expect(link('Vẽ một cảnh')).toBeTruthy()
})

test('có buổi vẽ dở thì hiện thẻ Vẽ tiếp', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  await open()
  const card = link(/Vẽ tiếp/)!
  expect(card.textContent).toContain('lọ hoa · vase')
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
  const links = screen.getAllByRole('link', { name: /Vẽ tiếp/ })
  expect(links.map((l) => l.getAttribute('href'))).toEqual([
    '#/draw/object/bus?d=c', '#/draw/scene/summer-sea?l=4&d=b', '#/draw/scene/summer-sea?l=1&d=a',
  ])
  expect(links.map((l) => l.textContent)).toEqual([expect.stringContaining('xe buýt'), '', ''])
  expect(links.every((l) => l.querySelector('canvas'))).toBe(true)
  expect(links[1].getAttribute('aria-label')).toBe('Vẽ tiếp cảnh Mùa hè bên biển')
})

test('thẻ Vẽ tiếp của một cảnh nói rõ là cảnh và mở đúng cảnh đã đổi món', async () => {
  const target: DrawTarget = { kind: 'scene', id: 'summer-sea', level: 2, overrides: { bus: 'vase' } }
  await leaveUnfinished(target)
  await open()
  const card = link(/Vẽ tiếp/)!
  expect(card.textContent).toContain('cảnh Mùa hè bên biển')
  expect(card.getAttribute('href')).toBe(`#${route.drawRoute({ ...target, drawing: 'd' })}`)
})

test('bức đã xong mà chưa cất được không phải là bức để Vẽ tiếp', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' }, true)
  await open()
  expect(link(/Vẽ tiếp/)).toBeNull()
})

test('trong lúc kho đang tải thì chưa nói gì về tranh cũ', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  render(<Home />)
  expect(link('Vẽ tự do')).toBeTruthy()
  expect(screen.queryByRole('heading', { name: 'Hôm nay vẽ gì?' })).toBeNull()
  await pause()
  expect(link(/Vẽ tiếp/)).toBeTruthy()
})

test('hiện nhiều nhất 4 tranh gần đây, dẫn tới bộ sưu tập', async () => {
  for (let i = 0; i < 6; i++) await db.saveDrawing(drawing(`d${i}`, i))
  await open()
  const recent = link(/Tranh gần đây/)!
  expect(recent.getAttribute('href')).toBe('#/gallery')
  expect(recent.querySelectorAll('canvas').length).toBe(4)
})

test('chỉ có bức dở, chưa có bức xong nào: vẫn có lối vào bộ sưu tập', async () => {
  for (const id of ['a', 'b', 'c', 'd']) await leaveUnfinished({ kind: 'object', id: 'vase' }, false, id)
  await open()
  expect(screen.getAllByRole('link', { name: /Vẽ tiếp/ })).toHaveLength(3)
  expect(link('Tranh của tôi')?.getAttribute('href')).toBe('#/gallery')
  expect(link(/Tranh gần đây/)).toBeNull()
})

test('chưa có tranh nào thì không có mục tranh gần đây', async () => {
  await open()
  expect(link(/Tranh gần đây|Tranh của tôi/)).toBeNull()
  expect(screen.getByRole('heading', { name: 'Hôm nay vẽ gì?' })).toBeTruthy()
})

test('các lối đi: một cảnh duy nhất thì vào thẳng, tự do, theo nhóm, cài đặt', async () => {
  await open()
  expect(link('Vẽ một cảnh')?.getAttribute('href')).toBe('#/scene/summer-sea')
  expect(link('Vẽ tự do')?.getAttribute('href')).toBe('#/free')
  expect(link('Xem theo nhóm')?.getAttribute('href')).toBe('#/browse')
  expect(link('Cài đặt')?.getAttribute('href')).toBe('#/settings')
  expect(text()).not.toContain('điểm')
})

test('có nhiều cảnh thì Vẽ một cảnh dẫn tới danh sách cảnh', async () => {
  const second: SceneDef = { ...content.allScenes[0], id: 'second' }
  content.allScenes.push(second)
  await open()
  expect(link('Vẽ một cảnh')?.getAttribute('href')).toBe('#/scene')
})

test('đã tắt tiếng Anh thì chỉ còn tên tiếng Việt', async () => {
  await db.setSettings({ english: false })
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  await open()
  expect(text()).not.toContain('vase')
  await type('vase')
  expect(link('lọ hoa')).toBeTruthy()
  expect(text()).not.toContain('vase')
})

test.each(['listDrawings', 'listInProgress'] as const)('chưa đọc được kho (%s) thì vẫn có lối vào bộ sưu tập', async (name) => {
  const read = vi.spyOn(db, name).mockResolvedValue(null)
  const view = await open()
  expect(link('Tranh của tôi')?.getAttribute('href')).toBe('#/gallery')
  view.unmount()
  read.mockRestore()
  await open()
  expect(link('Tranh của tôi')).toBeNull()
})
