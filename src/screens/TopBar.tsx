import type { ComponentChildren } from 'preact'

/** The way back, and what this screen is. */
export function TopBar({ back, children }: { back: string; children: ComponentChildren }) {
  return (
    <header class="top-bar">
      <a class="tool quiet back" href={back} aria-label="Quay lại">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </a>
      {children}
    </header>
  )
}
