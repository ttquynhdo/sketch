/** Offers the image as a download. */
function download(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  // Not at once: the browser may still be reading it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * Hands the image to the system's share sheet, or downloads it where there is none. Call it right
 * in the tap, with the file ready: iPad Safari shares only as the direct result of one.
 */
export async function saveImage(file: File): Promise<void> {
  const data = { files: [file] }
  // Missing in some browsers, whatever the types say.
  if (!navigator.canShare?.(data)) return download(file)
  try {
    await navigator.share(data)
  } catch (error) {
    // Closing the sheet without choosing anything is fine.
    if ((error as DOMException)?.name !== 'AbortError') download(file)
  }
}
