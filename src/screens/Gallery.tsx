import { useEffect, useState } from 'preact/hooks'
import type { Drawing } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { listPictures } from '../storage/unfinished'
import { BiText } from './BiText'
import { LargePicture } from './gallery/LargePicture'
import { LazyPicture } from './gallery/LazyPicture'
import { galleryRoute } from './gallery/route'
import { UnfinishedRow } from './gallery/UnfinishedRow'
import { listUnfinished, type Unfinished } from './leftOff'
import { TopBar } from './TopBar'

type Shown = { pictures: Drawing[]; unfinished: Unfinished[] }

async function load(): Promise<Shown> {
  const [pictures, unfinished] = await Promise.all([listPictures(), listUnfinished(), loadSettings()])
  return { pictures, unfinished }
}

/** What is unfinished, and below it every finished picture, newest first. `id` is the one to show large, over the others. */
export function Gallery({ id }: { id?: string }) {
  const { english } = useSettings()
  const [shown, setShown] = useState<Shown | null>(null)

  useEffect(() => {
    let here = true
    void load().then((p) => here && setShown(p))
    return () => {
      here = false
    }
  }, [])

  const { pictures = [], unfinished = [] } = shown ?? {}
  const large = pictures.find((d) => d.id === id)
  const forget = (list: 'pictures' | 'unfinished', gone: string) =>
    setShown((s) => s && { ...s, [list]: s[list].filter((d) => d.id !== gone) })

  return (
    <>
      {/* Stays below the large picture, so that closing that one leads back to the same place. */}
      <main class="screen gallery" inert={large !== undefined}>
        <TopBar back="#/">
          <h1>Tranh của tôi</h1>
        </TopBar>
        {shown && pictures.length + unfinished.length === 0 && (
          <>
            <p>Chưa có bức nào. Vẽ một cái nhé?</p>
            <a class="button" href="#/">
              Về trang đầu
            </a>
          </>
        )}
        {unfinished.length > 0 && (
          <UnfinishedRow
            unfinished={unfinished}
            english={english}
            onDeleted={(gone) => forget('unfinished', gone)}
          />
        )}
        {unfinished.length > 0 && pictures.length > 0 && <h2>Đã vẽ xong</h2>}
        {pictures.length > 0 && (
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
          onDeleted={() => forget('pictures', large.id)}
        />
      )}
    </>
  )
}
