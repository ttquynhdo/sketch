import { curve, ellipse } from '../shapes'
import type { ObjectDef } from '../types'

export const palmTree: ObjectDef = {
  id: 'palm-tree',
  name: { vi: 'cây dừa', en: 'palm tree' },
  aliases: ['dừa', 'cây cọ', 'coconut tree', 'coconut palm', 'palm'],
  category: 'nature',
  aspect: 0.7,
  steps: [
    {
      hint: 'Vẽ nhẹ một đường cong, hơi ngả sang bên',
      why: 'Một đường cong duy nhất đã cho cây dáng ngả theo gió.',
      strokes: [curve([[0.343, 0.95], [0.386, 0.65], [0.543, 0.31]], { construction: true })],
    },
    {
      hint: 'Vẽ hai nét ôm hai bên đường cong, trên nhỏ dưới to',
      part: { vi: 'thân cây', en: 'trunk' },
      strokes: [
        curve([[0.243, 0.95], [0.329, 0.65], [0.534, 0.31]]),
        curve([[0.443, 0.95], [0.457, 0.66], [0.583, 0.31]]),
      ],
    },
    {
      hint: 'Vẽ hai tàu lá rủ xuống hai bên',
      part: { vi: 'lá', en: 'leaf' },
      why: 'Lá nào cũng tỏa ra từ cùng một ngọn cây.',
      strokes: [
        curve([[0.557, 0.3], [0.243, 0.245], [0.057, 0.45], [0.286, 0.325], [0.557, 0.3]]),
        curve([[0.557, 0.3], [0.836, 0.26], [0.943, 0.48], [0.771, 0.34], [0.557, 0.3]]),
      ],
    },
    {
      hint: 'Vẽ thêm ba tàu lá vươn lên',
      part: { vi: 'lá', en: 'leaf' },
      strokes: [
        curve([[0.557, 0.3], [0.329, 0.11], [0.057, 0.17], [0.3, 0.18], [0.557, 0.3]]),
        curve([[0.557, 0.3], [0.489, 0.12], [0.564, 0.01], [0.633, 0.12], [0.557, 0.3]]),
        curve([[0.557, 0.3], [0.771, 0.12], [0.993, 0.21], [0.779, 0.19], [0.557, 0.3]]),
      ],
    },
    {
      hint: 'Treo hai quả tròn ngay dưới ngọn',
      part: { vi: 'quả dừa', en: 'coconut' },
      strokes: [ellipse(0.416, 0.36, 0.069, 0.048), ellipse(0.626, 0.37, 0.069, 0.048)],
    },
    {
      hint: 'Thêm vài nét cong ngang thân',
      why: 'Mấy nét cong này cho thấy thân cây tròn.',
      strokes: [
        curve([[0.391, 0.53], [0.439, 0.553], [0.49, 0.54]]),
        curve([[0.329, 0.65], [0.393, 0.675], [0.457, 0.66]]),
        curve([[0.277, 0.79], [0.357, 0.82], [0.437, 0.8]]),
      ],
    },
    {
      hint: 'Vẽ một ụ cát thấp dưới gốc',
      part: { vi: 'cát', en: 'sand' },
      strokes: [curve([[0.029, 0.99], [0.343, 0.948], [0.714, 0.99]])],
    },
  ],
}
