import { render } from '@testing-library/preact'
import { Draw } from '../../../src/screens/Draw'
import { Free } from '../../../src/screens/Free'

const BEFORE = 'width=device-width, initial-scale=1, viewport-fit=cover'
let meta: HTMLMetaElement

beforeEach(() => {
  meta = document.createElement('meta')
  meta.name = 'viewport'
  meta.content = BEFORE
  document.head.append(meta)
})

afterEach(() => meta.remove())

test.each([
  ['vẽ theo hướng dẫn', () => <Draw kind="object" id="sun" />],
  ['vẽ tự do', () => <Free />],
])('%s: trang không phóng to được, rời đi thì trả lại như cũ', (_, screen) => {
  const view = render(screen())
  expect(meta.content).toBe(`${BEFORE}, maximum-scale=1`)
  view.unmount()
  expect(meta.content).toBe(BEFORE)
})
