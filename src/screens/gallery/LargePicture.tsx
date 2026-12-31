import { useEffect, useState } from 'preact/hooks'
import { drawingPng } from '../../drawing/png'
import type { Drawing } from '../../storage/db'
import { deletePicture } from '../../storage/unfinished'
import { Name } from '../draw/Name'
import { DrawingPicture } from '../DrawingPicture'
import { TopBar } from '../TopBar'
import { useOpen } from '../useOpen'
import { galleryRoute } from './route'
import { saveImage } from './saveImage'

/** One picture, large, with what can be done with it. */
export function LargePicture(props: { drawing: Drawing; english: boolean; onDeleted(): void }) {
  const { drawing, english, onDeleted } = props
  // Made ahead of the tap (see saveImage). Undefined while being made, null when that failed.
  const [file, setFile] = useState<File | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const open = useOpen()

  async function makeFile(): Promise<File | null> {
    const name = drawing.name?.vi ?? 'tranh tự do'
    try {
      const blob = await drawingPng(drawing.strokes)
      return blob && new File([blob], `${name}.png`, { type: 'image/png' })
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
      setNote(made ? 'Ảnh đã sẵn sàng, bấm Lưu ảnh nhé.' : 'Chưa tạo được ảnh, mình thử lại nhé.')
    }
    setBusy(false)
  }

  async function remove() {
    setBusy(true)
    if (await deletePicture(drawing.id)) {
      onDeleted()
      // The person may be looking at something else by now.
      if (open.current) window.location.replace(`#${galleryRoute()}`)
      return
    }
    setBusy(false)
    setAsking(false)
    setNote('Chưa xóa được, lát nữa mình thử lại nhé.')
  }

  return (
    <div class="draw large-picture">
      <div class="draw-top">
        <TopBar back={`#${galleryRoute()}`}>
          {drawing.name ? (
            <Name name={drawing.name} english={english} class="title" />
          ) : (
            <span class="name title">vẽ tự do</span>
          )}
        </TopBar>
      </div>

      <div class="draw-paper">
        <DrawingPicture strokes={drawing.strokes} />
      </div>

      <div class="draw-bottom">
        {asking ? (
          <>
            <span>Xóa bức này nhé? Xóa rồi thì không lấy lại được.</span>
            <div class="draw-actions">
              <button type="button" class="tool" disabled={busy} onClick={remove}>
                Xóa tranh
              </button>
              <button type="button" class="tool main" disabled={busy} onClick={() => setAsking(false)}>
                Giữ lại
              </button>
            </div>
          </>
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
              Xóa
            </button>
            {note && <span role="status">{note}</span>}
            <button
              type="button"
              class="tool main"
              disabled={busy || file === undefined}
              onClick={save}
            >
              Lưu ảnh
            </button>
          </>
        )}
      </div>
    </div>
  )
}
