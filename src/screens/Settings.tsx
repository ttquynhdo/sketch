import { useEffect, useState } from 'preact/hooks'
import { fingersDraw, setFingersDraw } from '../drawing/surface'
import { db } from '../storage/db'
import { changeSettings, loadSettings, useSettings } from '../storage/settings'
import { LevelIcon, LEVELS } from './draw/LevelPicker'
import { TopBar } from './TopBar'

function Switch(props: { name: string; note?: string; on: boolean; onChange(on: boolean): void }) {
  const { name, note, on, onChange } = props
  return (
    <button
      type="button"
      class="setting"
      role="switch"
      aria-label={name}
      aria-checked={on}
      onClick={() => onChange(!on)}
    >
      <span>
        {name}
        {note && <small>{note}</small>}
      </span>
      <span class="switch" aria-hidden="true" />
    </button>
  )
}

/** What was searched for and not found, noted to be added some day. */
function Wishes() {
  const [wishes, setWishes] = useState<string[] | null>(null)

  useEffect(() => {
    let here = true
    void db.getWishlist().then((w) => here && setWishes(w))
    return () => {
      here = false
    }
  }, [])

  function remove(wish: string) {
    setWishes((all) => all && all.filter((w) => w !== wish))
    void db.removeWish(wish)
  }

  if (!wishes) return null
  if (wishes.length === 0) {
    return <p>Nothing here yet. When you search for something we don't have, you can add it to this list.</p>
  }
  return (
    <ul class="wishes">
      {wishes.map((w) => (
        <li key={w}>
          <span class="typed">{w}</span>
          <button type="button" class="tool quiet" aria-label={`Delete ${w}`} onClick={() => remove(w)}>
            Delete
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Settings() {
  const { level, vietnamese, compareOverlay } = useSettings()
  const [fingers, setFingers] = useState(fingersDraw)
  useEffect(() => void loadSettings(), [])

  return (
    <main class="screen settings">
      <TopBar back="#/">
        <h1>Settings</h1>
      </TopBar>

      <section>
        <h2 id="level">How much help would you like?</h2>
        <div class="setting-levels" role="radiogroup" aria-labelledby="level">
          {LEVELS.map((l) => (
            <button
              key={l.level}
              type="button"
              class="tool"
              role="radio"
              aria-checked={l.level === level}
              onClick={() => changeSettings({ level: l.level })}
            >
              <LevelIcon level={l.level} />
              {l.name}
            </button>
          ))}
        </div>
      </section>

      <section class="setting-list">
        <Switch
          name="Show Vietnamese meanings"
          on={vietnamese}
          onChange={(on) => changeSettings({ vietnamese: on })}
        />
        <Switch
          name="Show the guide next to my lines"
          note="After you draw a line, you will see a light guide line next to it."
          on={compareOverlay}
          onChange={(on) => changeSettings({ compareOverlay: on })}
        />
        <Switch
          name="Draw with a finger"
          note="This turns off by itself when you use Apple Pencil, so your hand leaves no marks."
          on={fingers}
          onChange={(on) => {
            setFingersDraw(on)
            setFingers(on)
          }}
        />
      </section>

      <section>
        <h2>My wish list</h2>
        <Wishes />
      </section>
    </main>
  )
}
