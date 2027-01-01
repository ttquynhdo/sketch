import { useEffect, useState } from 'preact/hooks'
import { Browse } from './screens/Browse'
import { Draw } from './screens/Draw'
import { parseDrawRoute } from './screens/draw/route'
import { Free } from './screens/Free'
import { parseFreeRoute } from './screens/free/entry'
import { Gallery } from './screens/Gallery'
import { parseGalleryRoute } from './screens/gallery/route'
import { Home } from './screens/Home'
import { Review } from './screens/Review'
import { Scenes } from './screens/Scenes'
import { SceneSetup } from './screens/SceneSetup'
import { parseSceneRoute } from './screens/sceneRoute'
import { Settings } from './screens/Settings'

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
  const route = useRoute()
  const [path, query] = route.split('?')
  const drawing = parseDrawRoute(path, query)
  const scene = parseSceneRoute(path, query)
  const free = parseFreeRoute(path, query)
  const gallery = parseGalleryRoute(path)

  if (path === '/') return <Home />
  if (path === '/browse') return <Browse />
  if (path === '/scene') return <Scenes />
  if (scene) return <SceneSetup key={scene.id} {...scene} />
  if (free) return <Free key={route} {...free} />
  if (gallery) return <Gallery {...gallery} />
  if (path === '/settings') return <Settings />
  if (path === '/review') return <Review />
  // The key starts afresh when the path leads from one drawing straight to another.
  if (drawing) return <Draw key={route} {...drawing} />

  return (
    <main class="screen">
      <p>This page is coming soon.</p>
      <a class="button" href="#/">
        Back to Home
      </a>
    </main>
  )
}
