import { useEffect, useState } from 'preact/hooks'
import type { Bi } from '../../content/types'
import { canSpeak, speak } from '../../words/speak'

// How long the button stays lit after a tap, about as long as a word takes.
const LIT_MS = 900

/** A name in both languages. Tapping it reads the English one aloud. */
export function Name({ name, english, class: kind = '' }: { name: Bi; english: boolean; class?: string }) {
  const [taps, setTaps] = useState(0)

  useEffect(() => {
    if (taps === 0) return
    const timer = setTimeout(() => setTaps(0), LIT_MS)
    return () => clearTimeout(timer)
  }, [taps])

  if (!english) return <span class={`name ${kind}`}>{name.vi}</span>

  const words = (
    <span>
      {name.vi} · <span lang="en">{name.en}</span>
    </span>
  )
  if (!canSpeak()) return <span class={`name ${kind}`}>{words}</span>

  const read = () => {
    speak(name.en)
    setTaps((n) => n + 1)
  }
  return (
    <button type="button" class={`name ${kind}`} data-lit={taps > 0 || undefined} onClick={read}>
      {words}
      <svg class="icon" viewBox="0 0 24 24" role="img" aria-label="Nghe đọc tiếng Anh">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
        <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
      </svg>
    </button>
  )
}
