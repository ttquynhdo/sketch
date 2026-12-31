import { useLayoutEffect } from 'preact/hooks'

/**
 * For a drawing screen, where a pinch does nothing: a page zoomed in elsewhere would otherwise stay
 * zoomed, with its buttons out of reach. Holds the zoom at 1 for as long as the screen is up.
 */
export function useNoZoom(): void {
  useLayoutEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
    if (!meta) return
    const before = meta.content
    meta.content = `${before}, maximum-scale=1`
    return () => {
      meta.content = before
    }
  }, [])
}
