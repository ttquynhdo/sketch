import type { Ink } from '../../drawing/render'
import { DrawingPicture } from '../DrawingPicture'
import { DeleteQuestion } from './DeleteQuestion'

type Props = { strokes: Ink[]; busy: boolean; onDelete(): void; onKeep(): void }

/**
 * The question about one drawing in a list, with its picture. It lies over the page, so that nothing
 * there moves. The page behind is to be inert meanwhile.
 */
export const DeleteSheet = ({ strokes, ...question }: Props) => (
  <div class="ask">
    <div class="ask-sheet" role="dialog" aria-modal="true" aria-label="Delete this drawing?">
      <DrawingPicture strokes={strokes} />
      <DeleteQuestion {...question} />
    </div>
  </div>
)
