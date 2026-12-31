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
    return <p>Chưa có món nào. Tìm món gì mà chưa thấy, mình ghi lại vào đây được.</p>
  }
  return (
    <ul class="wishes">
      {wishes.map((w) => (
        <li key={w}>
          <span>{w}</span>
          <button type="button" class="tool quiet" aria-label={`Xóa ${w}`} onClick={() => remove(w)}>
            Xóa
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Settings() {
  const { level, english, compareOverlay } = useSettings()
  const [fingers, setFingers] = useState(fingersDraw)
  useEffect(() => void loadSettings(), [])

  return (
    <main class="screen settings">
      <TopBar back="#/">
        <h1>Cài đặt</h1>
      </TopBar>

      <section>
        <h2 id="level">Mức hỗ trợ khi bắt đầu vẽ</h2>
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
          name="Hiện tiếng Anh"
          on={english}
          onChange={(on) => changeSettings({ english: on })}
        />
        <Switch
          name="So nét của tôi với nét mẫu"
          note="Vẽ xong một nét thì nét mẫu hiện mờ bên cạnh."
          on={compareOverlay}
          onChange={(on) => changeSettings({ compareOverlay: on })}
        />
        <Switch
          name="Vẽ bằng ngón tay"
          note="Khi dùng bút, mục này tự tắt để tay tì lên không thành nét."
          on={fingers}
          onChange={(on) => {
            setFingersDraw(on)
            setFingers(on)
          }}
        />
      </section>

      <section>
        <h2>Món mong muốn</h2>
        <Wishes />
      </section>
    </main>
  )
}
