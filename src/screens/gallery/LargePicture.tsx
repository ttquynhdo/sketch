import { useEffect, useState } from 'preact/hooks'
import { drawingPng } from '../../drawing/png'
import type { Drawing } from '../../storage/db'
import { deletePicture, listPictures } from '../../storage/unfinished'
import { Name } from '../draw/Name'
import { DrawingPicture } from '../DrawingPicture'
import { TopBar } from '../TopBar'
import { useOpen } from '../useOpen'
import { DeleteQuestion, NOT_DELETED } from './DeleteQuestion'
import { nameOf } from './nameOf'
import { galleryRoute } from './route'
import { saveImage } from './saveImage'

/** One picture, large, with what can be done with it. */
export function LargePicture(props: { drawing: Drawing; vietnamese: boolean; onDeleted(newer?: Drawing): void }) {
  const { drawing, vietnamese, onDeleted } = props
  const name = nameOf(drawing)
  // Made ahead of the tap (see saveImage). Undefined while being made, null when that failed.
  const [file, setFile] = useState<File | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const open = useOpen()

  async function makeFile(): Promise<File | null> {
    try {
      const blob = await drawingPng(drawing.strokes)
      return blob && new File([blob], `${name?.en ?? 'free drawing'}.png`, { type: 'image/png' })
    } catch {
      return null
    }
  }

  useEffect(() => void makeFile().then(setFile), [])

  async function save() {
    setNote('')
    setBusy(true)
    if (file) await saveImage(file)
    else {
      const made = await makeFile()
      setFile(made)
      setNote(made ? 'Your image is ready. Tap Save image.' : "We couldn't make the image. You can try again.")
    }
    setBusy(false)
  }

  async function remove() {
    setBusy(true)
    if (await deletePicture(drawing.id)) {
      // One finished meanwhile under the same id has been kept.
      const newer = (d: Drawing) =>
        d.id === drawing.id && (d.updatedAt ?? 0) > (drawing.updatedAt ?? 0)
      onDeleted((await listPictures()).find(newer))
      // The person may be looking at something else by now.
      if (open.current) window.location.replace(`#${galleryRoute()}`)
      return
    }
    setBusy(false)
    setAsking(false)
    setNote(NOT_DELETED)
  }

  return (
    <div class="draw large-picture">
      <div class="draw-top">
        <TopBar back={`#${galleryRoute()}`}>
          {name ? (
            <Name name={name} vietnamese={vietnamese} class="title" />
          ) : (
            <span class="name title">free drawing</span>
          )}
        </TopBar>
      </div>

      <div class="draw-paper">
        <DrawingPicture strokes={drawing.strokes} />
      </div>

      <div class="draw-bottom">
        {asking ? (
          <DeleteQuestion busy={busy} onDelete={remove} onKeep={() => setAsking(false)} />
        ) : (
          <>
            <button
              type="button"
              class="tool quiet"
              disabled={busy}
              onClick={() => {
                setNote('')
                setAsking(true)
              }}
            >
              Delete
            </button>
            {note && <span role="status">{note}</span>}
            <button
              type="button"
              class="tool main"
              disabled={busy || file === undefined}
              onClick={save}
            >
              Save image
            </button>
          </>
        )}
      </div>
    </div>
  )
}
