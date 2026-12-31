import { curve, line } from '../shapes'
import type { SceneDef } from '../types'

// Stage units. Background lines stop where the bridge and the palm trunk stand in front of them.
export const summerSea: SceneDef = {
  id: 'summer-sea',
  name: { vi: 'Mùa hè bên biển', en: 'summer by the sea' },
  background: [
    {
      hint: 'Kẻ đường chân trời, chừa một khoảng cho cây cầu',
      part: { vi: 'đường chân trời', en: 'horizon' },
      why: 'Đường chân trời ngang tầm mắt, có nó rồi thì biết đâu là trời, đâu là biển.',
      strokes: [line([0, 0.42], [0.095, 0.42]), line([0.615, 0.42], [4 / 3, 0.42])],
    },
    {
      hint: 'Vẽ mép nước cong nhẹ, chừa chỗ cho thân cây',
      part: { vi: 'bờ biển', en: 'shore' },
      why: 'Bờ gần mình hơn nên nằm thấp hơn trên trang.',
      strokes: [
        curve([[0, 0.82], [0.07, 0.818], [0.143, 0.81]]),
        curve([[0.18, 0.804], [0.36, 0.752], [0.6, 0.688], [0.9, 0.675], [4 / 3, 0.69]]),
      ],
    },
    {
      hint: 'Thêm hai nét sóng lượn trên mặt biển',
      part: { vi: 'sóng', en: 'wave' },
      strokes: [
        curve([[0.44, 0.61], [0.48, 0.595], [0.52, 0.61], [0.56, 0.595], [0.6, 0.61]]),
        curve([[0.92, 0.53], [0.96, 0.515], [1, 0.53], [1.04, 0.515], [1.08, 0.53]]),
      ],
    },
  ],
  slots: [
    { id: 'sun', x: 0.95, y: 0.06, w: 0.24, h: 0.24, objectId: 'sun' },
    { id: 'bridge', x: 0.08, y: 0.3, w: 0.55, h: 0.22, objectId: 'bridge' },
    { id: 'palm-tree', x: 0.05, y: 0.56, w: 0.28, h: 0.4, objectId: 'palm-tree' },
    { id: 'bus', x: 0.55, y: 0.7, w: 0.55, h: 0.26, objectId: 'bus' },
  ],
}
