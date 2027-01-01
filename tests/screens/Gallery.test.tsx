import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { IDBFactory } from 'fake-indexeddb'
import type { Drawing } from '../../src/storage/db'

// So that one test can make it fail; ES modules cannot be spied on otherwise.
vi.mock('../../src/drawing/png', async (original) => ({ ...(await original<object>()) }))

let db: typeof import('../../src/storage/db').db
let unfinished: typeof import('../../src/storage/unfinished')
let entry: typeof import('../../src/screens/free/entry')
let pngModule: typeof import('../../src/drawing/png')
let Gallery: typeof import('../../src/screens/Gallery').Gallery

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  window.location.hash = '#/gallery'
  vi.resetModules()
  ;({ db } = await import('../../src/storage/db'))
  unfinished = await import('../../src/storage/unfinished')
  entry = await import('../../src/screens/free/entry')
  pngModule = await import('../../src/drawing/png')
  ;({ Gallery } = await import('../../src/screens/Gallery'))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const strokes = [{ pts: [{ x: 0.3, y: 0.3 }, { x: 0.6, y: 0.5 }], width: 3 }]
const vase: Drawing = {
  id: 'v', kind: 'object', refId: 'vase', name: { vi: 'lọ hoa', en: 'vase' }, strokes, createdAt: 1,
}
const sun: Drawing = { ...vase, id: 's', refId: 'sun', name: { vi: 'mặt trời', en: 'sun' }, createdAt: 3 }
const free: Drawing = { id: 'f', kind: 'free', strokes, createdAt: 2 }

const pause = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)))
async function open(id?: string) {
  const view = render(<Gallery id={id} />)
  await pause()
  return view
}
const cards = () => [...document.querySelectorAll('.card')].map((c) => c.textContent)
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
/** The image is made ahead of the tap; until then the button waits. */
async function ready(name: string) {
  for (let i = 0; i < 20 && button(name).disabled; i++) await pause()
}
const press = async (name: string) => {
  await ready(name)
  await act(async () => void fireEvent.click(button(name)))
  await pause()
}
const ids = async () => (await db.listDrawings())!.map((d) => d.id)

test('chưa có tranh thì mời vẽ, kèm lối về trang đầu', async () => {
  render(<Gallery />)
  // Not before that is known.
  expect(document.body.textContent).not.toContain('No drawings yet')
  await pause()
  expect(screen.getByText('No drawings yet. Would you like to draw something?')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Back to Home' }).getAttribute('href')).toBe('#/')
})

test('tranh mới nhất trước, dưới tranh từ bài là tên hai tiếng, chạm là xem lớn', async () => {
  for (const d of [vase, free, sun]) await db.saveDrawing(d)
  await open()
  expect(cards()).toEqual(['sun · mặt trời', 'free drawing', 'vase · lọ hoa'])
  expect(document.querySelector('.card')!.getAttribute('href')).toBe('#/gallery/s')
})

test('tên lấy theo bài hiện nay, trong danh sách, khi xem lớn và ở file ảnh; bài không còn thì dùng tên đã lưu', async () => {
  const old = { vi: 'tên cũ', en: 'old name' }
  await db.saveDrawing({ ...vase, name: old, createdAt: 3 })
  await db.saveDrawing({ ...vase, id: 'c', kind: 'scene', refId: 'summer-sea', name: old, createdAt: 2 })
  await db.saveDrawing({ ...vase, id: 'g', refId: 'gone', name: old })
  const view = await open()
  expect(cards()).toEqual(['vase · lọ hoa', 'Summer by the sea · Mùa hè bên biển', 'old name · tên cũ'])
  view.unmount()
  await open('v')
  expect(document.querySelector('.large-picture')!.textContent).toContain('vase · lọ hoa')
})

test('tắt nghĩa tiếng Việt thì bộ sưu tập chỉ còn tên tiếng Anh', async () => {
  await db.setSettings({ vietnamese: false })
  await db.saveDrawing(vase)
  await open('v')
  expect(document.body.textContent).toContain('vase')
  expect(document.body.textContent).not.toMatch(/lọ hoa|·/)
})

test('chỉ vẽ những bức ở gần màn hình', async () => {
  let see: (e: { isIntersecting: boolean }[]) => void = () => {}
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof see) {
      see = callback
    }
    observe() {}
    disconnect() {}
  })
  await db.saveDrawing(vase)
  await open()
  expect(cards()).toEqual(['vase · lọ hoa'])
  expect(document.querySelector('canvas')).toBeNull()
  await act(async () => see([{ isIntersecting: true }]))
  expect(document.querySelector('canvas')).toBeTruthy()
  await act(async () => see([{ isIntersecting: false }]))
  expect(document.querySelector('canvas')).toBeNull()
})

test('xóa hỏi lại một lần; giữ lại thì tranh còn nguyên', async () => {
  await db.saveDrawing(vase)
  await open('v')
  await press('Delete')
  expect(await ids()).toEqual(['v'])
  await press('Keep it')
  expect(await ids()).toEqual(['v'])
  await press('Delete')
  await press('Delete drawing')
  expect(await ids()).toEqual([])
  expect(window.location.hash).toBe('#/gallery')
  expect(cards()).toEqual([])
})

test('xóa rồi thì không quay lại ở lần mở sau, kể cả khi còn bản chờ cất', async () => {
  await db.setInProgress(entry.finishedFree('w', strokes, 5))
  await db.setInProgress(entry.finishedFree('v', strokes, 1))
  await db.saveDrawing(vase)
  await open('w')
  await press('Delete')
  await press('Delete drawing')
  cleanup()
  await open('v')
  await press('Delete')
  await press('Delete drawing')
  await unfinished.retryUnsaved()
  expect(await ids()).toEqual([])
  expect(await db.listUnsaved()).toEqual([])
})

test('chưa xóa được thì nói nhẹ và tranh vẫn ở đó', async () => {
  await db.saveDrawing(vase)
  await open('v')
  vi.spyOn(db, 'deleteDrawing').mockResolvedValue(false)
  await press('Delete')
  await press('Delete drawing')
  expect(screen.getByRole('status').textContent).toBe("This drawing is still here. You can try again later.")
  expect(button('Delete')).toBeTruthy()
})

test('xóa bức cũ trong lúc bản mới hơn của nó vừa được cất: bản mới vẫn hiện', async () => {
  await db.saveDrawing({ ...vase, updatedAt: 1 })
  await open('v')
  const newer = { ...vase, refId: 'gone', name: { vi: 'lọ hoa mới', en: 'new vase' }, updatedAt: Date.now() + 1000 }
  const real = db.deleteDrawing
  vi.spyOn(db, 'deleteDrawing').mockImplementationOnce(async (id) => {
    await db.saveDrawing(newer)
    return real(id, 2)
  })
  await press('Delete')
  await press('Delete drawing')
  expect(window.location.hash).toBe('#/gallery')
  expect(cards()).toEqual(['new vase · lọ hoa mới'])
})

test('bức chưa cất được cũng có mặt', async () => {
  await db.setInProgress(entry.finishedFree('waiting', strokes, 9))
  await open()
  expect(cards()).toEqual(['free drawing'])
})

describe('đang vẽ dở', () => {
  const begun = { steps: [], level: 4, stepIndex: 0, strokeIndex: 0, done: false, history: [] } as const
  const drawn = strokes.map((s) => ({ ...s, stepIndex: -1, strokeIndex: -1, grade: null, level: 4 as const }))
  beforeEach(async () => {
    await db.setInProgress({
      id: 'u', route: '/draw/object/sun?l=2', session: { ...begun, steps: [], history: [], drawn },
    })
    await db.setInProgress(entry.unfinishedFree('cut', strokes))
  })
  const row = () =>
    [...document.querySelectorAll('.left-off a')].map((a) => [a.textContent, a.getAttribute('href')])
  const both = [['free drawing', '#/free?d=cut'], ['sun · mặt trời', '#/draw/object/sun?l=2&d=u']]

  test('mọi bức dở nằm trên các bức đã xong, chạm là vẽ tiếp', async () => {
    await db.saveDrawing(vase)
    await open()
    expect(screen.getByRole('heading', { name: 'Keep drawing' })).toBeTruthy()
    expect(row()).toEqual(both)
    const links = screen.getAllByRole('link').map((l) => l.getAttribute('href'))
    expect(links.slice(-3)).toEqual([both[0][1], both[1][1], '#/gallery/v'])
  })

  test('chưa có bức nào xong thì vẫn có hàng đang dở, không nói là chưa có bức nào', async () => {
    await open()
    expect(row()).toEqual(both)
    expect(document.body.textContent).not.toContain('No drawings yet')
  })

  test('bỏ một bức cũng hỏi lại một lần; giữ lại thì còn nguyên', async () => {
    await open()
    await press('Delete free drawing')
    expect(screen.getByText("Delete this drawing? You can't get it back later.")).toBeTruthy()
    await press('Keep it')
    expect(row()).toEqual(both)
    expect(await db.listInProgress()).toHaveLength(2)
    await press('Delete free drawing')
    await press('Delete drawing')
    expect(row()).toEqual(both.slice(1))
    expect((await db.listInProgress())!.map((p) => p.id)).toEqual(['u'])
  })

  test('bức dở của một món không còn trong thư viện: có hình, không tên, chỉ xóa được', async () => {
    await db.setInProgress({
      id: 'gone', route: '/draw/object/nope', session: { ...begun, steps: [], history: [], drawn },
    })
    await open()
    expect(row()).toEqual(both)
    expect(document.querySelectorAll('.left-off .picture')).not.toHaveLength(0)
    expect(document.querySelectorAll('.left-off-item')).toHaveLength(3)
    await press('Delete this drawing')
    await press('Delete drawing')
    expect((await db.listInProgress())!.map((p) => p.id).sort()).toEqual(['cut', 'u'])
  })

  test('trong lúc hỏi, trang phía sau không bấm được, và câu hỏi nằm ngoài trang đó', async () => {
    await open()
    const page = document.querySelector('main')!
    await press('Delete free drawing')
    const sheet = screen.getByRole('dialog')
    expect(sheet.getAttribute('aria-modal')).toBe('true')
    expect(page.inert).toBe(true)
    expect(page.contains(sheet)).toBe(false)
    await press('Keep it')
    expect(page.inert).toBe(false)
  })

  test('chưa bỏ được thì nói nhẹ và bức vẫn ở đó', async () => {
    await open()
    vi.spyOn(db, 'dropInProgress').mockResolvedValue(false)
    await press('Delete free drawing')
    await press('Delete drawing')
    expect(screen.getByRole('status').textContent).toBe("This drawing is still here. You can try again later.")
    expect(row()).toEqual(both)
  })
})

test('xóa xong khi người xem đã sang chỗ khác thì không kéo họ về', async () => {
  for (const d of [vase, sun]) await db.saveDrawing(d)
  const view = await open('v')
  let answer: (gone: boolean) => void = () => {}
  vi.spyOn(db, 'deleteDrawing').mockReturnValue(new Promise((resolve) => (answer = resolve)))
  await press('Delete')
  await press('Delete drawing')
  window.location.hash = '#/gallery/s'
  view.rerender(<Gallery id="s" />)
  await pause()
  answer(true)
  await pause()
  expect(window.location.hash).toBe('#/gallery/s')
  expect(cards()).toEqual(['sun · mặt trời'])
})

describe('lưu ảnh', () => {
  const png = new Blob(['x'], { type: 'image/png' })
  let share: ReturnType<typeof vi.fn>
  let downloads: string[]
  beforeEach(async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: () => () => {}, set: () => true }) as never,
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(png))
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x')
    downloads = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download)
    })
    share = vi.fn().mockResolvedValue(undefined)
    await db.saveDrawing(vase)
  })
  test('file mang tên bài hiện nay, không phải tên đã lưu', async () => {
    await db.saveDrawing({ ...vase, name: { vi: 'tên cũ', en: 'old name' } })
    canShare(false)
    await open('v')
    await press('Save image')
    expect(downloads).toEqual(['vase.png'])
  })

  const canShare = (yes: boolean) =>
    vi.stubGlobal('navigator', { share, canShare: () => yes, language: 'vi' })

  test('chia sẻ ngay trong lần chạm, với một file ảnh', async () => {
    canShare(true)
    await open('v')
    await ready('Save image')
    fireEvent.click(button('Save image'))
    // No waiting in between, or the iPad refuses.
    expect(share).toHaveBeenCalledTimes(1)
    const [file] = share.mock.calls[0][0].files as File[]
    expect(file.type).toBe('image/png')
    expect(file.name).toBe('vase.png')
    await pause()
    expect(downloads).toEqual([])
  })

  test('đóng bảng chia sẻ không phải là lỗi', async () => {
    canShare(true)
    share.mockRejectedValue(new DOMException('', 'AbortError'))
    await open('v')
    await press('Save image')
    expect(downloads).toEqual([])
    expect(screen.queryByRole('status')).toBeNull()
    expect(button('Save image').disabled).toBe(false)
  })

  test('không chia sẻ được thì tải xuống', async () => {
    canShare(false)
    await open('v')
    await press('Save image')
    canShare(true)
    share.mockRejectedValue(new DOMException('', 'NotAllowedError'))
    await press('Save image')
    expect(downloads).toEqual(['vase.png', 'vase.png'])
  })

  test('không tạo được ảnh thì nói nhẹ', async () => {
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation((done) => done(null))
    await open('v')
    await press('Save image')
    expect(screen.getByRole('status').textContent).toBe("We couldn't make the image. You can try again.")
  })

  test('lỗi ngay khi bắt đầu tạo ảnh cũng vậy, và nút vẫn bấm được', async () => {
    vi.spyOn(pngModule, 'drawingPng').mockImplementation(() => {
      throw new Error('x')
    })
    await open('v')
    await press('Save image')
    expect(screen.getByRole('status').textContent).toBe("We couldn't make the image. You can try again.")
    expect(button('Save image').disabled).toBe(false)
  })
})

describe('chưa đọc được kho', () => {
  const unread = () => screen.queryByText("We can't open all your drawings right now.")
  const empty = () => screen.queryByText('No drawings yet. Would you like to draw something?')
  const left = () => [...document.querySelectorAll('.left-off a')].map((a) => a.getAttribute('href'))

  test('nói là chưa mở được, không nói là chưa có; Thử lại đọc lại thật và tranh hiện ra', async () => {
    await db.saveDrawing(vase)
    const working = indexedDB
    vi.stubGlobal('indexedDB', undefined)
    vi.resetModules()
    ;({ Gallery } = await import('../../src/screens/Gallery'))
    await open()
    expect(unread()).toBeTruthy()
    expect(empty()).toBeNull()
    await press('Try again')
    expect(unread()).toBeTruthy()

    vi.stubGlobal('indexedDB', working)
    await press('Try again')
    expect(unread()).toBeNull()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(cards()).toEqual(['vase · lọ hoa'])
  })

  test('đọc lại được mà không có bức nào thì mới mời vẽ', async () => {
    const list = vi.spyOn(db, 'listDrawings').mockResolvedValue(null)
    await open()
    expect(empty()).toBeNull()
    list.mockRestore()
    await press('Try again')
    expect(unread()).toBeNull()
    expect(empty()).toBeTruthy()
  })

  test.each(['listInProgress', 'drawingVersion'] as const)('chỉ hàng đang dở không đọc được (%s) cũng nói', async (name) => {
    await db.setInProgress(entry.unfinishedFree('cut', strokes))
    const read = vi.spyOn(db, name as 'listInProgress').mockResolvedValue(null)
    await open()
    expect(unread()).toBeTruthy()
    expect(empty()).toBeNull()
    read.mockRestore()
    await press('Try again')
    expect(unread()).toBeNull()
    expect(left()).toEqual(['#/free?d=cut'])
  })

  test('những bức của lần mở này vẫn hiện', async () => {
    vi.spyOn(db, 'saveDrawing').mockResolvedValue(false)
    await unfinished.saveFinished(entry.finishedFree('w', strokes, 5))
    await unfinished.keepUnfinished(entry.unfinishedFree('cut', strokes))
    vi.spyOn(db, 'listDrawings').mockResolvedValue(null)
    vi.spyOn(db, 'listUnsaved').mockResolvedValue(null)
    vi.spyOn(db, 'listInProgress').mockResolvedValue(null)
    await open()
    expect(unread()).toBeTruthy()
    expect(left()).toEqual(['#/free?d=cut'])
    expect(document.querySelector('.cards .card')!.getAttribute('href')).toBe('#/gallery/w')
  })

  test('thử lại mà lần này hỏng chỗ khác thì những bức đã hiện không biến mất', async () => {
    await db.saveDrawing(vase)
    await db.setInProgress(entry.unfinishedFree('cut', strokes))
    vi.spyOn(db, 'listInProgress').mockResolvedValueOnce(null)
    await open()
    expect(cards()).toEqual(['vase · lọ hoa'])
    vi.spyOn(db, 'listDrawings').mockResolvedValueOnce(null)
    await press('Try again')
    expect(cards()).toEqual(['free drawing', 'vase · lọ hoa'])
    expect(unread()).toBeTruthy()
  })

  test('xóa một bức trong lúc đang đọc lại thì nó không hiện lại', async () => {
    for (const d of [vase, sun]) await db.saveDrawing(d)
    vi.spyOn(db, 'listInProgress').mockResolvedValueOnce(null)
    const view = await open()
    const stale = await db.listDrawings()
    let answer: (list: Drawing[] | null) => void = () => {}
    vi.spyOn(db, 'listDrawings').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    await press('Try again')
    expect(button('Opening…').disabled).toBe(true)
    view.rerender(<Gallery id="v" />)
    await pause()
    await press('Delete')
    await press('Delete drawing')
    view.rerender(<Gallery />)
    answer(stale)
    await pause()
    expect(cards()).toEqual(['sun · mặt trời'])
    expect(unread()).toBeNull()
  })
})
