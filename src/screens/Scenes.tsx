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

/** Where "Vẽ một cảnh" leads: with a single scene there is nothing to choose. */
export const scenesLink = () => (allScenes.length === 1 ? setup(allScenes[0]) : '#/scene')

function SceneCard({ scene, english }: { scene: SceneDef; english: boolean }) {
  const steps = useMemo(() => sceneGuide(scene, {}, getObject), [scene])
  return (
    <a class="card" href={setup(scene)}>
      <ModelPicture steps={steps} />
      <span class="card-name">
        <BiText name={scene.name} english={english} />
      </span>
    </a>
  )
}

/** The scenes to choose from. */
export function Scenes() {
  const { english } = useSettings()
  useEffect(() => void loadSettings(), [])

  return (
    <main class="screen">
      <TopBar back="#/">
        <h1>Vẽ một cảnh</h1>
      </TopBar>
      <div class="cards large">
        {allScenes.map((s) => (
          <SceneCard key={s.id} scene={s} english={english} />
        ))}
      </div>
    </main>
  )
}
