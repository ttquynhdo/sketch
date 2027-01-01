type Props = { busy: boolean; onDelete(): void; onKeep(): void }

/** Asked once before a drawing goes for good, finished or not. */
export const DeleteQuestion = ({ busy, onDelete, onKeep }: Props) => (
  <>
    <span>Xóa bức này nhé? Xóa rồi thì không lấy lại được.</span>
    <div class="draw-actions">
      <button type="button" class="tool" disabled={busy} onClick={onDelete}>
        Xóa tranh
      </button>
      <button type="button" class="tool main" disabled={busy} onClick={onKeep}>
        Giữ lại
      </button>
    </div>
  </>
)

export const NOT_DELETED = 'Chưa xóa được, lát nữa mình thử lại nhé.'
