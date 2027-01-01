import { useEffect, useState } from 'preact/hooks'
import type { Drawing } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { deleteUnfinished, listPictures } from '../storage/unfinished'
import { BiText } from './BiText'
import { NOT_DELETED } from './gallery/DeleteQuestion'
import { DeleteSheet } from './gallery/DeleteSheet'
import { LargePicture } from './gallery/LargePicture'
import { LazyPicture } from './gallery/LazyPicture'
import { galleryRoute } from './gallery/route'
import { UnfinishedRow } from './gallery/UnfinishedRow'
import { listLeftOff, type LeftOff } from './leftOff'
import { TopBar } from './TopBar'

type Shown = { pictures: Drawing[]; unfinished: LeftOff[] }

async function load(): Promise<Shown> {
  const [pictures, unfinished] = await Promise.all([listPictures(), listLeftOff(), loadSettings()])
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
  // The unfinished drawing in question, whether it is being deleted, and what came of it.
  const [asking, setAsking] = useState<LeftOff | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  async function remove({ id }: LeftOff) {
    setBusy(true)
    const gone = await deleteUnfinished(id)
    setBusy(false)
    setAsking(null)
    if (gone) setShown((s) => s && { ...s, unfinished: s.unfinished.filter((d) => d.id !== id) })
    else setNote(NOT_DELETED)
  }

  const replace = (id: string, newer?: Drawing) =>
    setShown(
      (s) => s && { ...s, pictures: s.pictures.flatMap((d) => (d.id === id ? (newer ?? []) : d)) },
    )

  return (
    <>
      {/* Stays below the large picture, so that closing that one leads back to the same place. */}
      <main class="screen gallery" inert={large !== undefined || asking !== null}>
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
            list={unfinished}
            english={english}
            note={note}
            onDelete={(u) => {
              setNote('')
              setAsking(u)
            }}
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
      {asking && (
        <DeleteSheet
          strokes={asking.strokes}
          busy={busy}
          onDelete={() => remove(asking)}
          onKeep={() => setAsking(null)}
        />
      )}
      {large && (
        <LargePicture
          key={large.id}
          drawing={large}
          english={english}
          onDeleted={(newer) => replace(large.id, newer)}
        />
      )}
    </>
  )
}
