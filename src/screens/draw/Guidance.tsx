import { useState } from 'preact/hooks'
import type { GuideStep } from '../../scene/compose'
import { Name } from './Name'

/** The words of one step. They keep to the same space, so that the paper never moves. */
export function Guidance(props: { step: GuideStep; vietnamese: boolean; onReplay?: () => void }) {
  const { step, vietnamese, onReplay } = props
  const [why, setWhy] = useState(false)

  return (
    <div class="guidance">
      <div class="guidance-names">
        {step.owner && <Name name={step.owner} vietnamese={vietnamese} class="owner" />}
        {step.part && <Name name={step.part} vietnamese={vietnamese} />}
        {step.why && (
          <button type="button" class="tool quiet why" aria-pressed={why} onClick={() => setWhy(!why)}>
            Why?
          </button>
        )}
        {onReplay && (
          <button type="button" class="tool quiet" onClick={onReplay}>
            Watch again
          </button>
        )}
      </div>
      <p>{why ? step.why : step.hint}</p>
    </div>
  )
}
