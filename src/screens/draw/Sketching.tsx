import type { Bi } from '../../content/types'
import type { Level } from '../../guide/session'
import { Name } from './Name'

const ASK: Record<Exclude<Level, 1>, string> = {
  2: 'Draw the big shapes you see, right over the picture. Keep it light.',
  3: 'Draw the big shapes you see, between the four corners. Keep it light.',
  4: 'Look at the small picture and draw the big shapes you see. Keep it light.',
}
const SHOWN = 'Here is one way to see it. Yours can be different.'

/** The words while the person looks for the big shapes. */
export function Sketching(props: { level: Level; shapes: boolean; owner?: Bi; vietnamese: boolean }) {
  const { level, shapes, owner, vietnamese } = props
  return (
    <div class="guidance">
      <div class="guidance-names">
        {owner && <Name name={owner} vietnamese={vietnamese} class="owner" />}
      </div>
      <p role="status">{shapes ? SHOWN : ASK[level === 1 ? 2 : level]}</p>
    </div>
  )
}
