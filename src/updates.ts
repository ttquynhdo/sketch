/** Errors are of no interest to the person: without a network there is simply nothing new. */
async function check(): Promise<void> {
  try {
    await (await navigator.serviceWorker?.getRegistration())?.update()
  } catch {
    // Tried again the next time.
  }
}

/**
 * Looks for a new version whenever the app is shown again: an installed app may stay open for weeks.
 * It is only fetched. It takes over the next time the app is opened, and nothing on screen changes.
 */
export function watchForUpdates(): () => void {
  const onChange = () => {
    if (document.visibilityState === 'visible') void check()
  }
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}
