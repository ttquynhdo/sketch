import { STAGE_ASPECT } from '../../geometry/path'
import { ellipse, line } from '../shapes'
import type { SceneDef } from '../types'

// Stage units. No background line passes through a slot, so any object can go in any of them.
export const readingCorner: SceneDef = {
  id: 'reading-corner',
  name: { vi: 'Góc đọc sách buổi tối', en: 'Evening reading corner' },
  background: [
    {
      hint: 'Draw the edge of the floor in two lines, with a wide gap between them',
      part: { vi: 'sàn nhà', en: 'floor' },
      why: 'Something will stand here, in front of the wall, and hide this part of the line.',
      strokes: [line([0, 0.64], [0.505, 0.64]), line([0.965, 0.64], [STAGE_ASPECT, 0.64])],
    },
    {
      hint: 'Draw a big, flat oval on the floor, then a smaller one inside it',
      part: { vi: 'tấm thảm', en: 'rug' },
      why: 'We see the floor from low down, so a round rug looks like a flat oval.',
      strokes: [ellipse(0.67, 0.858, 0.52, 0.128), ellipse(0.67, 0.858, 0.47, 0.107)],
    },
  ],
  slots: [
    { id: 'window', x: 0.06, y: 0.1, w: 0.4, h: 0.43, objectId: 'window' },
    { id: 'armchair', x: 0.505, y: 0.282, w: 0.46, h: 0.438, objectId: 'armchair' },
    { id: 'floor-lamp', x: 1.01, y: 0.03, w: 0.25, h: 0.61, objectId: 'floor-lamp' },
    { id: 'cat', x: 0.48, y: 0.767, w: 0.342, h: 0.18, objectId: 'cat' },
  ],
}
