import { useEffect, useState } from 'preact/hooks'
import { Home } from './screens/Home'
import { Review } from './screens/Review'

function currentPath(): string {
  return window.location.hash.slice(1) || '/'
}

/** Accepts '/browse' or '#/browse'. */
export function navigate(path: string): void {
  window.location.hash = path
}

/** The hash path without the leading '#', including any query part. */
export function useRoute(): string {
  const [path, setPath] = useState(currentPath)

  useEffect(() => {
    const update = () => setPath(currentPath())
    window.addEventListener('hashchange', update)
    // The hash may have changed between the first render and this effect.
    update()
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return path
}

export function App() {
  const [path] = useRoute().split('?')

  if (path === '/') return <Home />
  if (path === '/review') return <Review />

  return (
    <main class="screen">
      <p>Chỗ này sắp có.</p>
      <a class="button" href="#/">
        Về trang đầu
      </a>
    </main>
  )
}
