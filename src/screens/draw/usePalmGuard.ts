import { useRef } from 'preact/hooks'

/**
 * The resting hand may lie on a button while the pen draws, and lifting it then counts as a tap.
 * Such a tap, with a stroke begun since the button was touched, is ignored.
 */
export function usePalmGuard() {
  const drewSince = useRef(false)
  return {
    onBegin: () => void (drewSince.current = true),
    bar: {
      onPointerDownCapture: () => void (drewSince.current = false),
      onClickCapture: (e: MouseEvent) => {
        // A click without a pointer, as from a keyboard, has no detail.
        if (e.detail === 0 || !drewSince.current) return
        e.preventDefault()
        e.stopPropagation()
      },
    },
  }
}
