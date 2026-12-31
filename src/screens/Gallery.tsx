import { useEffect, useState } from 'preact/hooks'
import type { Drawing } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { listPictures } from '../storage/unfinished'
import { BiText } from './BiText'
import { putAwayFree } from './free/entry'
import { LargePicture } from './gallery/LargePicture'
import { LazyPicture } from './gallery/LazyPicture'
import { galleryRoute } from './gallery/route'
import { TopBar } from './TopBar'

async function load(): Promise<Drawing[]> {
  const [finished, cutShort] = await Promise.all([listPictures(), putAwayFree(), loadSettings()])
  // Those may be among the finished ones already.
  const all = new Map([...finished, ...cutShort].map((d) => [d.id, d]))
  return [...all.values()].sort((a, b) => b.createdAt - a.createdAt)
}

/** Every finished picture, newest first. `id` is the one to show large, over the others. */
export function Gallery({ id }: { id?: string }) {
  const { english } = useSettings()
  const [pictures, setPictures] = useState<Drawing[] | null>(null)

  useEffect(() => {
    let here = true
    void load().then((p) => here && setPictures(p))
    return () => {
      here = false
    }
  }, [])

  const large = pictures?.find((d) => d.id === id)

  return (
    <>
      {/* Stays below the large picture, so that closing that one leads back to the same place. */}
      <main class="screen gallery" inert={large !== undefined}>
        <TopBar back="#/">
          <h1>Tranh của tôi</h1>
        </TopBar>
        {pictures?.length === 0 && (
          <>
            <p>Chưa có bức nào. Vẽ một cái nhé?</p>
            <a class="button" href="#/">
              Về trang đầu
            </a>
          </>
        )}
        {pictures && pictures.length > 0 && (
          <div class="cards">
            {pictures.map((d) => (
              <a key={d.id} class="card" href={`#${galleryRoute(d.id)}`}>
                <LazyPicture strokes={d.strokes} />
                <span class="card-name">
                  {d.name ? <BiText name={d.name} english={english} /> : 'vẽ tự do'}
                </span>
              </a>
            ))}
          </div>
        )}
      </main>
      {large && (
        <LargePicture
          key={large.id}
          drawing={large}
          english={english}
          onDeleted={() => setPictures((all) => all && all.filter((d) => d.id !== large.id))}
        />
      )}
    </>
  )
}
