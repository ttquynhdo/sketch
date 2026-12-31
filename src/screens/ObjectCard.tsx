import { useMemo } from 'preact/hooks'
import type { ObjectDef } from '../content/types'
import { objectGuide } from '../scene/compose'
import { BiText } from './BiText'
import { drawRoute } from './draw/route'
import { ModelPicture } from './ModelPicture'

/** What a card shows of an object: its picture and its name. */
export function ObjectFace({ object, english }: { object: ObjectDef; english: boolean }) {
  const steps = useMemo(() => objectGuide(object), [object])
  return (
    <>
      <ModelPicture steps={steps} />
      <span class="card-name">
        <BiText name={object.name} english={english} />
      </span>
    </>
  )
}

/** Cards that each lead straight to drawing the object. */
export function ObjectCards({ objects, english }: { objects: ObjectDef[]; english: boolean }) {
  return (
    <div class="cards">
      {objects.map((o) => (
        <a key={o.id} class="card" href={`#${drawRoute({ kind: 'object', id: o.id })}`}>
          <ObjectFace object={o} english={english} />
        </a>
      ))}
    </div>
  )
}
