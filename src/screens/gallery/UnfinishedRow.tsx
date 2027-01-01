import { useState } from 'preact/hooks'
import { deleteUnfinished } from '../../storage/unfinished'
import { BiText } from '../BiText'
import { DrawingPicture } from '../DrawingPicture'
import type { Unfinished } from '../leftOff'
import { DeleteQuestion, NOT_DELETED } from './DeleteQuestion'
import { LazyPicture } from './LazyPicture'

type Props = { unfinished: Unfinished[]; english: boolean; onDeleted(id: string): void }

/** Every drawing left unfinished, in a row that scrolls sideways. Tapping one goes on with it. */
export function UnfinishedRow({ unfinished, english, onDeleted }: Props) {
  const [asking, setAsking] = useState<Unfinished | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  async function remove({ id }: Unfinished) {
    setBusy(true)
    const gone = await deleteUnfinished(id)
    setBusy(false)
    setAsking(null)
    if (gone) onDeleted(id)
    else setNote(NOT_DELETED)
  }

  return (
    <section>
      <div class="left-off-top">
        <h2>Đang vẽ dở</h2>
        {note && <span role="status">{note}</span>}
      </div>
      <div class="left-off">
        {unfinished.map((u) => (
          <div key={u.id} class="left-off-item">
            <a class="card" href={`#${u.route}`}>
              <LazyPicture strokes={u.strokes} />
              <span class="card-name">
                {u.name ? <BiText name={u.name} english={english} /> : 'vẽ tự do'}
              </span>
            </a>
            <button
              type="button"
              class="tool quiet"
              aria-label={`Xóa ${u.name?.vi ?? 'vẽ tự do'}`}
              onClick={() => {
                setNote('')
                setAsking(u)
              }}
            >
              Xóa
            </button>
          </div>
        ))}
      </div>
      {/* Over the page, so that nothing in it moves, and nothing else is tapped meanwhile. */}
      {asking && (
        <div class="ask">
          <div class="ask-sheet" role="dialog" aria-label="Xóa bức này nhé?">
            <DrawingPicture strokes={asking.strokes} />
            <DeleteQuestion busy={busy} onDelete={() => remove(asking)} onKeep={() => setAsking(null)} />
          </div>
        </div>
      )}
    </section>
  )
}
