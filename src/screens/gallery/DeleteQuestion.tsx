type Props = { busy: boolean; onDelete(): void; onKeep(): void }

/** Asked once before a drawing goes for good, finished or not. */
export const DeleteQuestion = ({ busy, onDelete, onKeep }: Props) => (
  <>
    <span>Delete this drawing? You can't get it back later.</span>
    <div class="draw-actions">
      <button type="button" class="tool" disabled={busy} onClick={onDelete}>
        Delete drawing
      </button>
      <button type="button" class="tool main" disabled={busy} onClick={onKeep}>
        Keep it
      </button>
    </div>
  </>
)

export const NOT_DELETED = 'This drawing is still here. You can try again later.'
