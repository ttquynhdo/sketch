import { BiText } from '../BiText'
import type { LeftOff } from '../leftOff'
import { LazyPicture } from './LazyPicture'

type Props = { list: LeftOff[]; vietnamese: boolean; note: string; onDelete(drawing: LeftOff): void }

/** Every drawing left unfinished, in a row that scrolls sideways. Tapping one goes on with it. */
export function UnfinishedRow({ list, vietnamese, note, onDelete }: Props) {
  return (
    <section>
      <div class="left-off-top">
        <h2>Keep drawing</h2>
        {note && <span role="status">{note}</span>}
      </div>
      <div class="left-off">
        {list.map((u) => (
          <div key={u.id} class="left-off-item">
            {u.route === null ? (
              // Of something no longer in the library: it can only be looked at, or deleted.
              <div class="card gone">
                <LazyPicture strokes={u.strokes} />
              </div>
            ) : (
              <a class="card" href={`#${u.route}`}>
                <LazyPicture strokes={u.strokes} />
                <span class="card-name">
                  {u.name ? <BiText name={u.name} vietnamese={vietnamese} /> : 'free drawing'}
                </span>
              </a>
            )}
            <button
              type="button"
              class="tool quiet"
              aria-label={`Delete ${u.name?.en ?? (u.route === null ? 'this drawing' : 'free drawing')}`}
              onClick={() => onDelete(u)}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
