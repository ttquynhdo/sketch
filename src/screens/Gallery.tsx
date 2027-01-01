import { useEffect, useRef, useState } from 'preact/hooks'
import type { Drawing } from '../storage/db'
import { loadSettings, useSettings } from '../storage/settings'
import { deleteUnfinished, listPictures } from '../storage/unfinished'
import { BiText } from './BiText'
import { NOT_DELETED } from './gallery/DeleteQuestion'
import { DeleteSheet } from './gallery/DeleteSheet'
import { LargePicture } from './gallery/LargePicture'
import { LazyPicture } from './gallery/LazyPicture'
import { nameOf } from './gallery/nameOf'
import { galleryRoute } from './gallery/route'
import { UnfinishedRow } from './gallery/UnfinishedRow'
import { wasHome } from './hub'
import { listLeftOff, type LeftOff } from './leftOff'
import { TopBar } from './TopBar'

/** `unread` when some of it could not be read, so that there may be more. */
type Shown = { pictures: Drawing[]; unfinished: LeftOff[]; unread: boolean }

async function load(): Promise<Shown> {
  let unread = false
  const note = () => void (unread = true)
  const [pictures, unfinished] = await Promise.all([listPictures(note), listLeftOff(note), loadSettings()])
  return { pictures, unfinished, unread }
}

/** What is known after reading again. What was shown stays when this time it could not be read. */
function renewed(now: Shown, before: Shown | null): Shown {
  if (!now.unread || !before) return now
  const withOld = <T extends { id: string }>(list: T[], old: T[]) => [
    ...list,
    ...old.filter((o) => !list.some((d) => d.id === o.id)),
  ]
  return {
    pictures: withOld(now.pictures, before.pictures).sort((a, b) => b.createdAt - a.createdAt),
    unfinished: withOld(now.unfinished, before.unfinished),
    unread: true,
  }
}

/** What is unfinished, and below it every finished picture, newest first. `id` is the one to show large, over the others. */
export function Gallery({ id }: { id?: string }) {
  const { vietnamese } = useSettings()
  const [shown, setShown] = useState<Shown | null>(null)

  const [reading, setReading] = useState(false)
  // The latest time of reading, or null while none is under way. Only that one counts.
  const current = useRef<object | null>(null)

  async function read() {
    const mine = (current.current = {})
    setReading(true)
    const now = await load()
    if (current.current !== mine) return
    current.current = null
    setShown((before) => renewed(now, before))
    setReading(false)
  }

  useEffect(wasHome, [])
  useEffect(() => {
    void read()
    return () => {
      current.current = null
    }
  }, [])

  /** After a deletion. What is being read may be from before it. */
  function readAnew() {
    if (current.current) void read()
  }

  const { pictures = [], unfinished = [], unread = false } = shown ?? {}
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
    if (!gone) return setNote(NOT_DELETED)
    setShown((s) => s && { ...s, unfinished: s.unfinished.filter((d) => d.id !== id) })
    readAnew()
  }

  function replace(id: string, newer?: Drawing) {
    setShown(
      (s) => s && { ...s, pictures: s.pictures.flatMap((d) => (d.id === id ? (newer ?? []) : d)) },
    )
    readAnew()
  }

  return (
    <>
      {/* Stays below the large picture, so that closing that one leads back to the same place. */}
      <main class="screen gallery" inert={large !== undefined || asking !== null}>
        <TopBar back="#/">
          <h1>My drawings</h1>
        </TopBar>
        {unread && (
          <div class="unread">
            <p role="status">We can't open all your drawings right now.</p>
            <button type="button" class="tool" disabled={reading} onClick={read}>
              {reading ? 'Opening…' : 'Try again'}
            </button>
          </div>
        )}
        {shown && !unread && pictures.length + unfinished.length === 0 && (
          <>
            <p>No drawings yet. Would you like to draw something?</p>
            <a class="button" href="#/">
              Back to Home
            </a>
          </>
        )}
        {unfinished.length > 0 && (
          <UnfinishedRow
            list={unfinished}
            vietnamese={vietnamese}
            note={note}
            onDelete={(u) => {
              setNote('')
              setAsking(u)
            }}
          />
        )}
        {unfinished.length > 0 && pictures.length > 0 && <h2>Finished drawings</h2>}
        {pictures.length > 0 && (
          <div class="cards">
            {pictures.map((d) => {
              const name = nameOf(d)
              return (
                <a key={d.id} class="card" href={`#${galleryRoute(d.id)}`}>
                  <LazyPicture strokes={d.strokes} />
                  <span class="card-name">
                    {name ? <BiText name={name} vietnamese={vietnamese} /> : 'free drawing'}
                  </span>
                </a>
              )
            })}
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
          vietnamese={vietnamese}
          onDeleted={(newer) => replace(large.id, newer)}
        />
      )}
    </>
  )
}
