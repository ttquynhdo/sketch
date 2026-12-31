import { curve, line } from '../shapes'
import type { SceneDef } from '../types'

// Stage units. No background line passes through a slot, so any object can go in any of them.
export const summerSea: SceneDef = {
  id: 'summer-sea',
  name: { vi: 'Mùa hè bên biển', en: 'summer by the sea' },
  background: [
    {
      hint: 'Kẻ đường chân trời thật dài',
      part: { vi: 'đường chân trời', en: 'horizon' },
      why: 'Đường chân trời ngang tầm mắt, có nó rồi thì biết đâu là trời, đâu là biển.',
      strokes: [line([0, 0.42], [4 / 3, 0.42])],
    },
    {
      hint: 'Vẽ mép nước cong nhẹ',
      part: { vi: 'bờ biển', en: 'shore' },
      why: 'Bờ gần mình hơn nên nằm thấp hơn trên trang.',
      strokes: [curve([[0, 0.535], [0.35, 0.54], [0.7, 0.6], [1, 0.635], [4 / 3, 0.615]])],
    },
    {
      hint: 'Thêm hai nét sóng lượn, nét gần to hơn',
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
