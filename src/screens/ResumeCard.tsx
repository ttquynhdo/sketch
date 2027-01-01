import type { ComponentChildren } from 'preact'
import { DrawingPicture } from './DrawingPicture'
import type { Unfinished } from './leftOff'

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
