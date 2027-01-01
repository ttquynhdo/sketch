import 'fake-indexeddb/auto'
import { act, cleanup, render, screen } from '@testing-library/preact'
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
const text = () => document.body.textContent ?? ''
const link = (name: string | RegExp) => screen.queryByRole('link', { name })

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

const GREETING = 'Ease into a little peace.'
const still = () => screen.queryAllByRole('link', { name: /still here/ })
const picked = () => link(/Pick for me/)!.getAttribute('href')

test('chỉ có hai lối lớn: chọn giúp, và tôi có ý rồi', async () => {
  await open()
  expect(screen.getByRole('heading', { name: GREETING })).toBeTruthy()
  expect([...document.querySelectorAll('nav a')].map((a) => a.getAttribute('href'))).toEqual([picked(), '#/idea'])
  expect(link('Settings')?.getAttribute('href')).toBe('#/settings')
  expect(still()).toEqual([])
  expect(link('My drawings')).toBeNull()
})

test('chọn giúp thì vào thẳng một món có trong thư viện', async () => {
  await open()
  const id = /^#\/draw\/object\/([^/?]+)$/.exec(picked()!)![1]
  expect(content.getObject(id)).toBeTruthy()
})

test('chọn giúp tránh món vừa vẽ và món đang vẽ dở', async () => {
  const [free, done, begun, ...others] = content.allObjects
  content.allObjects.splice(0, Infinity, free, done, begun)
  expect(others.length).toBeGreaterThan(0)
  await db.saveDrawing({ ...drawing('x'), kind: 'object', refId: done.id })
  await leaveUnfinished({ kind: 'object', id: begun.id })
  for (const chance of [0, 0.5, 0.99]) {
    vi.spyOn(Math, 'random').mockReturnValue(chance)
    const { unmount } = await open()
    expect(picked()).toBe(`#/draw/object/${free.id}`)
    unmount()
  }
})

test('có bức dở thì chào lại và chỉ mời bức mới nhất, bỏ qua món không còn trong thư viện', async () => {
  await leaveUnfinished({ kind: 'object', id: 'sun' }, false, 'older')
  await leaveUnfinished({ kind: 'object', id: 'bus' }, false, 'latest')
  await leaveUnfinished({ kind: 'object', id: 'vase' }, false, 'gone')
  content.allObjects.splice(content.allObjects.findIndex((o) => o.id === 'vase'), 1)
  await open()
  expect(screen.getByRole('heading', { name: 'Welcome back.' })).toBeTruthy()
  expect(still().map((a) => a.getAttribute('href'))).toEqual(['#/draw/object/bus?d=latest'])
  expect(still()[0].textContent).toContain('bus · xe buýt')
  expect(still()[0].querySelector('canvas')).toBeTruthy()
  // The others are there.
  expect(link('My drawings')?.getAttribute('href')).toBe('#/gallery')
})

test('bức dở của một cảnh nói rõ là cảnh và mở đúng cảnh đã đổi món', async () => {
  const target: DrawTarget = { kind: 'scene', id: 'summer-sea', level: 2, overrides: { bus: 'vase' } }
  await leaveUnfinished(target)
  await open()
  expect(still()[0].textContent).toContain('scene: Summer by the sea')
  expect(still()[0].getAttribute('href')).toBe(`#${route.drawRoute({ ...target, drawing: 'd' })}`)
})

test('bức đã xong mà chưa cất được không phải là bức dở', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' }, true)
  await open()
  expect(still()).toEqual([])
  expect(link('My drawings')).toBeTruthy()
})

test('trong lúc kho đang tải vẫn vào vẽ được, và chưa nói gì về tranh cũ', async () => {
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  render(<Home />)
  expect(picked()).toBeTruthy()
  expect(link(/I have an idea/)).toBeTruthy()
  expect(still()).toEqual([])
  await pause()
  expect(still()).toHaveLength(1)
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

test('đã tắt nghĩa tiếng Việt thì chỉ còn tên tiếng Anh', async () => {
  await db.setSettings({ vietnamese: false })
  await leaveUnfinished({ kind: 'object', id: 'vase' })
  await open()
  expect(text()).toContain('vase')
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
