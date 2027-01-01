import type { ComponentChildren } from 'preact'
import { BiText } from './BiText'
import { DrawingPicture } from './DrawingPicture'
import type { Unfinished } from './leftOff'

const nameOf = ({ kind, name }: Unfinished) =>
  `${kind === 'scene' ? 'cảnh ' : ''}${name ? name.vi : 'tranh tự do'}`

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
export function ResumeCards({ unfinished, english }: { unfinished: Unfinished[]; english: boolean }) {
  const [latest, ...others] = unfinished
  const { kind, name } = latest
  return (
    <>
      <ResumeCard unfinished={latest}>
        <strong>Vẽ tiếp</strong>
        <span>
          {kind === 'scene' && 'cảnh '}
          {name ? <BiText name={name} english={english} /> : 'tranh tự do'}
        </span>
      </ResumeCard>
      {others.map((u) => (
        <a key={u.id} class="resume small" href={`#${u.route}`} aria-label={`Vẽ tiếp ${nameOf(u)}`}>
          <DrawingPicture strokes={u.strokes} />
        </a>
      ))}
    </>
  )
}
