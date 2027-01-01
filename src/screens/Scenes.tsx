import { useEffect, useMemo } from 'preact/hooks'
import { allScenes, getObject } from '../content'
import type { SceneDef } from '../content/types'
import { sceneGuide } from '../scene/compose'
import { loadSettings, useSettings } from '../storage/settings'
import { BiText } from './BiText'
import { ModelPicture } from './ModelPicture'
import { sceneRoute } from './sceneRoute'
import { TopBar } from './TopBar'

const setup = ({ id }: SceneDef) => `#${sceneRoute({ id })}`

function SceneCard({ scene, vietnamese }: { scene: SceneDef; vietnamese: boolean }) {
  const steps = useMemo(() => sceneGuide(scene, {}, getObject), [scene])
  return (
    <a class="card" href={setup(scene)}>
      <ModelPicture steps={steps} />
      <span class="card-name">
        <BiText name={scene.name} vietnamese={vietnamese} />
      </span>
    </a>
  )
}

/** The scenes to choose from. */
export function Scenes() {
  const { vietnamese } = useSettings()
  useEffect(() => void loadSettings(), [])

  return (
    <main class="screen">
      <TopBar back="#/idea">
        <h1>Draw a scene</h1>
      </TopBar>
      <div class="cards large">
        {allScenes.map((s) => (
          <SceneCard key={s.id} scene={s} vietnamese={vietnamese} />
        ))}
      </div>
    </main>
  )
}
