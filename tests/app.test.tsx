import { act, fireEvent, render, screen } from '@testing-library/preact'
import { App, navigate, useRoute } from '../src/app'

function RouteProbe() {
  return <output>{useRoute()}</output>
}

beforeEach(() => {
  window.location.hash = ''
})

async function go(path: string) {
  await act(async () => {
    navigate(path)
    // happy-dom fires hashchange asynchronously.
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

test('mở ứng dụng thấy hai lối, lối có ý rồi dẫn tới ô tìm kiếm', async () => {
  render(<App />)
  expect(screen.getByText('Pick for me')).toBeTruthy()
  expect(screen.getByText('I have an idea')).toBeTruthy()
  await go('/idea')
  expect(screen.getByRole('searchbox')).toBeTruthy()
})

test('useRoute trả về đường dẫn không có dấu #, giữ nguyên phần truy vấn', async () => {
  render(<RouteProbe />)
  expect(screen.getByRole('status').textContent).toBe('/')

  await go('/draw/scene/x?l=4')
  expect(screen.getByRole('status').textContent).toBe('/draw/scene/x?l=4')
})

test('useRoute đọc đúng đường dẫn đã có sẵn khi mở ứng dụng', () => {
  window.location.hash = '#/gallery'
  render(<RouteProbe />)
  expect(screen.getByRole('status').textContent).toBe('/gallery')
})

test('sang màn khác rồi quay về trang đầu', async () => {
  render(<App />)

  await go('/chua-co')
  expect(screen.queryByText('Pick for me')).toBeNull()
  expect(screen.getByText('Back to Home').getAttribute('href')).toBe('#/')

  await go('#/')
  expect(screen.getByText('Pick for me')).toBeTruthy()
})

test('ba màn hình có đường dẫn riêng, và đều có lối về trang đầu', async () => {
  render(<App />)
  for (const [path, title] of [
    ['/free', 'Free drawing'],
    ['/gallery', 'My drawings'],
    ['/settings', 'Settings'],
  ]) {
    await go(path)
    expect(screen.getByRole('heading', { name: title, level: 1 })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/')
  }
})

test('từ vẽ quay lại đúng trang đã rời, chữ đã tìm còn nguyên; về trang đầu rồi thì bắt đầu lại', async () => {
  const back = () => screen.getByRole('link', { name: 'Back' }).getAttribute('href')
  const box = () => screen.getByRole<HTMLInputElement>('searchbox')
  render(<App />)
  await go('/draw/object/vase')
  expect(back()).toBe('#/')

  await go('/idea')
  await act(async () => void fireEvent.input(box(), { target: { value: 'bus' } }))
  await go('/draw/object/bus')
  expect(back()).toBe('#/idea')
  await go('/idea')
  expect(box().value).toBe('bus')
  expect(screen.getByRole('link', { name: 'bus · xe buýt' })).toBeTruthy()
  await go('/free')
  expect(back()).toBe('#/idea')

  await go('/')
  await go('/free')
  expect(back()).toBe('#/')
  await go('/')
  await go('/idea')
  expect(box().value).toBe('')
})
