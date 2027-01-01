import { STAGE_ASPECT } from '../../geometry/path'
import { curve, line } from '../shapes'
import type { SceneDef } from '../types'

// Stage units. No background line passes through a slot, so any object can go in any of them.
export const summerSea: SceneDef = {
  id: 'summer-sea',
  name: { vi: 'Mùa hè bên biển', en: 'Summer by the sea' },
  background: [
    {
      hint: 'Draw the horizon, one long line across the page',
      part: { vi: 'đường chân trời', en: 'horizon' },
      why: 'The horizon is as high as your eyes. It shows where the sky meets the sea.',
      strokes: [line([0, 0.42], [STAGE_ASPECT, 0.42])],
    },
    {
      hint: 'Draw the shore with one soft curve',
      part: { vi: 'bờ biển', en: 'shore' },
      why: 'The shore is closer to us, so it is lower on the page.',
      strokes: [curve([[0, 0.535], [0.35, 0.54], [0.7, 0.6], [1, 0.635], [STAGE_ASPECT, 0.615]])],
    },
    {
      hint: 'Add two waves, and make the closer one bigger',
      part: { vi: 'sóng', en: 'wave' },
      strokes: [
        curve([[1.02, 0.475], [1.055, 0.461], [1.09, 0.475], [1.125, 0.489], [1.16, 0.475]]),
        curve([[0.75, 0.53], [0.8, 0.51], [0.85, 0.53], [0.9, 0.55], [0.95, 0.53]]),
      ],
    },
  ],
  slots: [
    { id: 'sun', x: 0.95, y: 0.06, w: 0.24, h: 0.24, objectId: 'sun' },
    { id: 'bridge', x: 0.08, y: 0.2, w: 0.55, h: 0.22, objectId: 'bridge' },
    { id: 'palm-tree', x: 0.05, y: 0.57, w: 0.28, h: 0.39, objectId: 'palm-tree' },
    { id: 'bus', x: 0.55, y: 0.7, w: 0.55, h: 0.26, objectId: 'bus' },
  ],
}
