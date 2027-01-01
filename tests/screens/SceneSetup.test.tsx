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
  vi.restoreAllMocks()
})

async function open(id = 'summer-sea') {
  render(<SceneSetup id={id} />)
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
}
const slots = () => within(screen.getByRole('group', { name: 'Things in this scene' }))
const choices = () => within(screen.getByRole('group', { name: 'Choose something' }))
const press = (el: HTMLElement) => act(async () => void fireEvent.click(el))
const href = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
const steps = (overrides = {}) =>
  sceneGuide(content.getScene('summer-sea')!, overrides, content.getObject).length

test('mỗi ô có tên hai tiếng, có số bước và hai lối vẽ', async () => {
  await open()
  for (const name of ['sun · mặt trời', 'bridge · cây cầu', 'palm tree · cây dừa', 'bus · xe buýt']) {
    expect(slots().getByRole('button', { name })).toBeTruthy()
  }
  expect(screen.getByText(`About ${steps()} steps`)).toBeTruthy()
  expect(href(/^Step by step/)).toBe('#/draw/scene/summer-sea?l=1')
  expect(href(/^On your own/)).toBe('#/draw/scene/summer-sea?l=4')
})

test('đổi món trong một ô rồi đưa về mặc định', async () => {
  await open()
  await press(slots().getByRole('button', { name: 'bus · xe buýt' }))
  expect(choices().getAllByRole('button').length).toBe(content.allObjects.length)
  expect(screen.queryByRole('button', { name: /Change it back/ })).toBeNull()

  await press(choices().getByRole('button', { name: 'vase · lọ hoa' }))
  expect(slots().getByRole('button', { name: 'vase · lọ hoa' })).toBeTruthy()
  expect(slots().queryByRole('button', { name: 'bus · xe buýt' })).toBeNull()
  expect(screen.getByText(`About ${steps({ bus: 'vase' })} steps`)).toBeTruthy()
  expect(href(/^Step by step/)).toBe('#/draw/scene/summer-sea?o=bus:vase&l=1')
  expect(href(/^On your own/)).toBe('#/draw/scene/summer-sea?o=bus:vase&l=4')

  await press(screen.getByRole('button', { name: /Change it back/ }))
  expect(slots().getByRole('button', { name: 'bus · xe buýt' })).toBeTruthy()
  expect(href(/^Step by step/)).toBe('#/draw/scene/summer-sea?l=1')
})

test('chọn lại đúng món mặc định trong danh sách cũng là về mặc định', async () => {
  await open()
  await press(slots().getByRole('button', { name: 'sun · mặt trời' }))
  await press(choices().getByRole('button', { name: 'bridge · cây cầu' }))
  await press(choices().getByRole('button', { name: 'sun · mặt trời' }))
  expect(href(/^Step by step/)).toBe('#/draw/scene/summer-sea?l=1')
})

test.each([[2, 2], [4, 3]] as const)('mức đang lưu %i thì Vẽ theo dùng mức %i', async (saved, used) => {
  await db.setSettings({ level: saved })
  await open()
  expect(href(/^Step by step/)).toBe(`#/draw/scene/summer-sea?l=${used}`)
})

describe('cảnh có bức đang dở', () => {
  async function leave(id: string, route: string) {
    const guide = await import('../../src/guide/session')
    const session = guide.submitStroke(guide.createSession([], 4), [{ x: 0.3, y: 0.3 }], 3)
    await db.setInProgress({ id, route, session })
  }
  const resume = () => screen.queryByRole('link', { name: 'Keep drawing this one' })

  test('ở mức nào, đổi món gì cũng được mời vẽ tiếp trước, rồi mới tới bắt đầu bức mới', async () => {
    await leave('a', '/draw/scene/summer-sea?l=1')
    await leave('b', '/draw/scene/summer-sea?o=bus:vase&l=4')
    await leave('c', '/draw/object/vase')
    await open()
    expect(resume()!.getAttribute('href')).toBe('#/draw/scene/summer-sea?o=bus:vase&l=4&d=b')
    expect(resume()!.querySelector('canvas')).toBeTruthy()
    expect(screen.getAllByRole('link').map((l) => l.textContent).slice(1)).toEqual([
      'Keep drawing this one', expect.stringMatching(/^Step by step/), expect.stringMatching(/^On your own/),
    ])
    expect(screen.getByText('Start a new drawing:')).toBeTruthy()
    // Without naming a drawing, so that it is a new one.
    expect(href(/^Step by step/)).toBe('#/draw/scene/summer-sea?l=1')
  })

  test('chưa biết có bức dở hay không thì chưa bày nút, để không nút nào nhảy dưới ngón tay', async () => {
    await leave('a', '/draw/scene/summer-sea?l=1')
    render(<SceneSetup id="summer-sea" />)
    expect(screen.queryByRole('link', { name: /^Step by step/ })).toBeNull()
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
    expect(resume()).toBeTruthy()
    expect(screen.getByRole('link', { name: /^Step by step/ })).toBeTruthy()
  })

  test('kho quá chậm thì cứ bày nút; bức dở đến sau nằm dưới cùng, không đẩy gì đi', async () => {
    await leave('a', '/draw/scene/summer-sea?l=1')
    const real = db.listInProgress
    let arrive: () => void = () => {}
    const gate = new Promise<void>((resolve) => (arrive = resolve))
    vi.spyOn(db, 'listInProgress').mockImplementationOnce(() => gate.then(() => real()))
    await open()
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 1000)))
    expect(screen.getByRole('link', { name: /^Step by step/ })).toBeTruthy()
    expect(resume()).toBeNull()
    arrive()
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
    expect(screen.getAllByRole('link').at(-1)).toBe(resume())
  })
})

test('không có gì dở thì chỉ có hai lối vẽ', async () => {
  await open()
  expect(screen.queryByText('Start a new drawing:')).toBeNull()
  expect(screen.queryByRole('link', { name: /Keep drawing/ })).toBeNull()
})

test('đã tắt nghĩa tiếng Việt thì nhãn chỉ còn tiếng Anh', async () => {
  await db.setSettings({ vietnamese: false })
  await open()
  expect(slots().getByRole('button', { name: 'bus' })).toBeTruthy()
  expect(document.body.textContent).not.toMatch(/xe buýt|Mùa hè/)
})

test('cảnh không có thì nói nhẹ nhàng và có lối về', async () => {
  await open('nope')
  expect(screen.getByText(/This scene isn't here yet/)).toBeTruthy()
  expect(href(/Back to Home/)).toBe('#/')
})
