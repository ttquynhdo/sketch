import { useState } from 'preact/hooks'
import { useNoZoom } from './draw/useNoZoom'
import { usePalmGuard } from './draw/usePalmGuard'
import { FreePaper } from './free/FreePaper'
import { addStroke, canUndo, erase, undo } from './free/page'
import { useFreePage } from './free/useFreePage'
import { galleryRoute } from './gallery/route'
import { TopBar } from './TopBar'
import { useOpen } from './useOpen'

/** `width` as in render.ts; `line` is how thick the button shows it. */
const PENS = [
  { name: 'Nét mảnh', width: 1.5, line: 1.4 },
  { name: 'Nét vừa', width: 3, line: 3 },
  { name: 'Nét đậm', width: 7, line: 6 },
]
const DEFAULT_PEN = 1

/** A blank page. Nothing here suggests or judges. `id` opens the one left unfinished under it. */
export function Free({ id }: { id?: string }) {
  const { page, change, saving, unsaved, save } = useFreePage(id)
  const [pen, setPen] = useState(DEFAULT_PEN)
  const [eraser, setEraser] = useState(false)
  const palm = usePalmGuard()
  useNoZoom()
  const open = useOpen()

  async function finish() {
    // In place of this page: going back from the gallery should not lead to an empty one.
    if ((await save()) && open.current) window.location.replace(`#${galleryRoute()}`)
  }

  return (
    <main class="draw free">
      <div class="draw-top" {...palm.bar}>
        <TopBar back="#/">
          <h1>Vẽ tự do</h1>
        </TopBar>
        {unsaved && (
          <span class="free-note" role="status">
            Chưa cất được tranh, tranh vẫn ở đây.
          </span>
        )}
      </div>

      <div class="draw-paper">
        <FreePaper
          strokes={page.strokes}
          tool={{ width: PENS[pen].width, eraser }}
          still={saving}
          onBegin={palm.onBegin}
          onStroke={(stroke) => change((p) => addStroke(p, stroke))}
          onErase={(path) => change((p) => erase(p, path))}
        />
      </div>

      <footer class="draw-bottom" {...palm.bar}>
        <div class="tools" role="group" aria-label="Bút và tẩy">
          {PENS.map(({ name, line }, i) => (
            <button
              key={name}
              type="button"
              class="tool quiet"
              aria-label={name}
              aria-pressed={!eraser && pen === i}
              onClick={() => {
                setPen(i)
                setEraser(false)
              }}
            >
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.5 15.5c3-9 7-9 8.5-3.5s5 5.5 8.5-3.5" stroke-width={line} />
              </svg>
            </button>
          ))}
          <button
            type="button"
            class="tool quiet"
            aria-pressed={eraser}
            onClick={() => setEraser(true)}
          >
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8.5 19.5l-4.3-4.3a1.5 1.5 0 0 1 0-2.100l8.900-8.900a1.5 1.5 0 0 1 2.100 0l4.600 4.600a1.5 1.5 0 0 1 0 2.100l-8.600 8.600zM8.5 8.800l6.700 6.700M8.5 19.5h11" />
            </svg>
            Tẩy
          </button>
        </div>
        <div class="draw-actions">
          <button
            type="button"
            class="tool"
            disabled={saving || !canUndo(page)}
            onClick={() => change(undo)}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            class="tool main"
            disabled={saving || page.strokes.length === 0}
            onClick={finish}
          >
            {saving ? 'Đang cất…' : unsaved ? 'Thử cất lại' : 'Xong'}
          </button>
        </div>
      </footer>
    </main>
  )
}
