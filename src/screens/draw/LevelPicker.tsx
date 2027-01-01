import { useState } from 'preact/hooks'
import type { Level } from '../../guide/session'

/** Named after what the person does; the picture shows how much is given. */
export const LEVELS: { level: Level; name: string; icon: preact.JSX.Element }[] = [
  { level: 1, name: 'Trace the lines', icon: <path d="M3 17C7 5 17 5 21 17" stroke-dasharray="3 3.6" /> },
  {
    level: 2,
    name: 'Follow the dots',
    icon: (
      <>
        <circle cx="4" cy="16.5" r="2" />
        <circle cx="12" cy="8" r="2" />
        <circle cx="20" cy="16.5" r="2" />
      </>
    ),
  },
  {
    level: 3,
    name: 'Watch, then draw',
    icon: (
      <>
        <path d="M2.5 12C7 5 17 5 21.5 12 17 19 7 19 2.5 12z" />
        <circle cx="12" cy="12" r="2.8" />
      </>
    ),
  },
  { level: 4, name: 'On your own', icon: <path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5" /> },
]

export const LevelIcon = ({ level }: { level: Level }) => (
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
    {LEVELS[level - 1].icon}
  </svg>
)

export function LevelPicker({ level, onPick }: { level: Level; onPick(level: Level): void }) {
  const [open, setOpen] = useState(false)

  return (
    <div class="levels">
      <button type="button" class="tool" aria-expanded={open} onClick={() => setOpen(!open)}>
        <LevelIcon level={level} />
        {LEVELS[level - 1].name}
      </button>
      {open && (
        <>
          {/* Takes the tap that closes the list, so that it leaves no mark on the paper. */}
          <div class="levels-away" onPointerDown={() => setOpen(false)} />
          <ul class="levels-list">
            {LEVELS.map((l) => (
              <li key={l.level}>
                <button
                  type="button"
                  aria-current={l.level === level || undefined}
                  onClick={() => {
                    setOpen(false)
                    if (l.level !== level) onPick(l.level)
                  }}
                >
                  <LevelIcon level={l.level} />
                  {l.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
