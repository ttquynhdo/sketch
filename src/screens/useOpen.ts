import { useLayoutEffect, useRef } from 'preact/hooks'

/** Whether the component is still on screen, for what comes after waiting. */
export function useOpen() {
  const open = useRef(true)
  useLayoutEffect(
    () => () => {
      open.current = false
    },
    [],
  )
  return open
}
