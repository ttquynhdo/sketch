let asked = false

/**
 * Asks the browser not to clear what is stored here when it runs short of space. Call it once there
 * is something to keep. Asks once per run of the app, waits for nothing and never fails.
 */
export function askToPersist(): void {
  if (asked) return
  asked = true
  try {
    // Missing in some browsers, and on pages that are not served securely.
    void navigator.storage?.persist?.().catch(() => {})
  } catch {
    // Being refused changes nothing for the person.
  }
}
