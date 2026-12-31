import { useEffect, useState } from 'preact/hooks'
import { db, DEFAULT_SETTINGS, type Settings } from './db'

// What every screen goes by. Storage only remembers it for next time, so a change takes effect at
// once and stays for as long as the app is open, even when it cannot be stored.
let current: Settings = { ...DEFAULT_SETTINGS }
let changed: Partial<Settings> = {}
const listeners = new Set<(s: Settings) => void>()

function publish(next: Settings): Settings {
  current = next
  for (const listen of listeners) listen(next)
  return next
}

/** What is known right now: the defaults until something has been loaded. */
export const currentSettings = (): Settings => current

/**
 * The stored settings, under whatever has been changed since the app opened. When they cannot be
 * read, what is known stays. Never rejects.
 */
export async function loadSettings(): Promise<Settings> {
  const stored = await db.readSettings()
  return stored ? publish({ ...stored, ...changed }) : current
}

export function changeSettings(p: Partial<Settings>): void {
  changed = { ...changed, ...p }
  publish({ ...current, ...p })
  void db.setSettings(p)
}

/** The settings, kept up to date. Reading them from storage is up to the screen. */
export function useSettings(): Settings {
  const [settings, setSettings] = useState(current)
  useEffect(() => {
    listeners.add(setSettings)
    setSettings(current)
    return () => {
      listeners.delete(setSettings)
    }
  }, [])
  return settings
}
