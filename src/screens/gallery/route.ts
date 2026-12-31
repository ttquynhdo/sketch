/** The whole gallery, or one picture of it, large. */
export const galleryRoute = (id?: string) => (id ? `/gallery/${encodeURIComponent(id)}` : '/gallery')

/** Null when `path` is not the gallery. */
export function parseGalleryRoute(path: string): { id?: string } | null {
  const match = /^\/gallery(?:\/([^/]+))?$/.exec(path)
  if (!match) return null
  if (!match[1]) return {}
  try {
    return { id: decodeURIComponent(match[1]) }
  } catch {
    return {}
  }
}
