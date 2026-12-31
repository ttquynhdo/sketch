import { act, render, screen } from '@testing-library/preact'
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

test('mở ứng dụng thấy hai lối vào và ô tìm kiếm', () => {
  render(<App />)
  expect(screen.getByRole('searchbox')).toBeTruthy()
  expect(screen.getByText('Vẽ một cảnh')).toBeTruthy()
  expect(screen.getByText('Vẽ tự do')).toBeTruthy()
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
  expect(screen.queryByRole('searchbox')).toBeNull()
  expect(screen.getByText('Về trang đầu').getAttribute('href')).toBe('#/')

  await go('#/')
  expect(screen.getByRole('searchbox')).toBeTruthy()
})

test('ba màn hình có đường dẫn riêng, và đều có lối về trang đầu', async () => {
  render(<App />)
  for (const [path, title] of [
    ['/free', 'Vẽ tự do'],
    ['/gallery', 'Tranh của tôi'],
    ['/settings', 'Cài đặt'],
  ]) {
    await go(path)
    expect(screen.getByRole('heading', { name: title, level: 1 })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Quay lại' }).getAttribute('href')).toBe('#/')
  }
})
