import { useState } from 'preact/hooks'
import type { GuideStep } from '../../scene/compose'
import { Name } from './Name'

/** The words of one step. They keep to the same space, so that the paper never moves. */
export function Guidance(props: { step: GuideStep; english: boolean; onReplay?: () => void }) {
  const { step, english, onReplay } = props
  const [why, setWhy] = useState(false)

  return (
    <div class="guidance">
      <div class="guidance-names">
        {step.owner && <Name name={step.owner} english={english} class="owner" />}
        {step.part && <Name name={step.part} english={english} />}
        {step.why && (
          <button type="button" class="tool quiet why" aria-pressed={why} onClick={() => setWhy(!why)}>
            Vì sao?
          </button>
        )}
        {onReplay && (
          <button type="button" class="tool quiet" onClick={onReplay}>
            Xem lại
          </button>
        )}
      </div>
      <p>{why ? step.why : step.hint}</p>
    </div>
  )
}
