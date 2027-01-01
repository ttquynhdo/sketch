import type { ComponentChildren } from 'preact'
import { BiText } from './BiText'
import { DrawingPicture } from './DrawingPicture'
import type { Unfinished } from './leftOff'

const nameOf = ({ kind, name }: Unfinished) =>
  `${kind === 'scene' ? 'scene ' : ''}${name ? name.en : 'free drawing'}`

/** A drawing left unfinished, as it stands, with words beside it. Tapping it goes on from there. */
export function ResumeCard(props: { unfinished: Unfinished; class?: string; children: ComponentChildren }) {
  const { unfinished, class: kind = '', children } = props
  return (
    <a class={`resume ${kind}`} href={`#${unfinished.route}`}>
      <DrawingPicture strokes={unfinished.strokes} />
      <span class="resume-words">{children}</span>
    </a>
  )
}

/** The one left last, and smaller, the ones before it. */
export function ResumeCards({ unfinished, vietnamese }: { unfinished: Unfinished[]; vietnamese: boolean }) {
  const [latest, ...others] = unfinished
  const { kind, name } = latest
  return (
    <>
      <ResumeCard unfinished={latest}>
        <strong>Keep drawing</strong>
        <span>
          {kind === 'scene' && 'scene: '}
          {name ? <BiText name={name} vietnamese={vietnamese} /> : 'free drawing'}
        </span>
      </ResumeCard>
      {others.map((u) => (
        <a key={u.id} class="resume small" href={`#${u.route}`} aria-label={`Keep drawing: ${nameOf(u)}`}>
          <DrawingPicture strokes={u.strokes} />
        </a>
      ))}
    </>
  )
}
