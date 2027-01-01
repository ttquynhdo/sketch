/**
 * Writes another query into the address of the page now open, without adding a step back. Does
 * nothing once the person is on the way to another page.
 */
export function replaceAddress(route: string): void {
  const now = window.location.hash.slice(1)
  if (now === route || now.split('?')[0] !== route.split('?')[0]) return
  window.history.replaceState(null, '', `#${route}`)
}
