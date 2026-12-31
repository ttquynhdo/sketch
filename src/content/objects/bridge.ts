import { arc, curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const bridge: ObjectDef = {
  id: 'bridge',
  name: { vi: 'cây cầu', en: 'bridge' },
  aliases: ['cầu', 'cái cầu', 'chiếc cầu', 'cầu đá', 'cầu vòm'],
  category: 'buildings',
  aspect: 2.5,
  steps: [
    {
      hint: 'Vẽ nhẹ một đường cong dài, vồng lên ở giữa',
      why: 'Có đường này trước, mọi phần khác của cầu cứ thế bám theo.',
      strokes: [curve([[0.096, 0.49], [0.5, 0.33], [0.904, 0.49]], { construction: true })],
    },
    {
      hint: 'Dựng hai cột cao ở hai đầu cầu',
      strokes: [
        poly([[0.024, 0.99], [0.024, 0.23], [0.096, 0.23], [0.096, 0.99], [0.024, 0.99]]),
        poly([[0.904, 0.99], [0.904, 0.23], [0.976, 0.23], [0.976, 0.99], [0.904, 0.99]]),
      ],
    },
    {
      hint: 'Vẽ hai đường cong ôm hai bên nét mờ',
      part: { vi: 'mặt cầu', en: 'deck' },
      strokes: [
        curve([[0.096, 0.44], [0.5, 0.28], [0.904, 0.44]]),
        curve([[0.096, 0.54], [0.5, 0.38], [0.904, 0.54]]),
      ],
    },
    {
      hint: 'Vẽ ba vòm cong, vòm giữa rộng nhất',
      part: { vi: 'vòm', en: 'arch' },
      strokes: [
        arc(0.204, 0.76, 0.108, 0.18, 180, 360),
        arc(0.5, 0.76, 0.14, 0.28, 180, 360),
        arc(0.796, 0.76, 0.108, 0.18, 180, 360),
      ],
    },
    {
      hint: 'Kéo mỗi trụ từ chân vòm xuống nước',
      part: { vi: 'trụ cầu', en: 'pillar' },
      why: 'Trụ đứng đúng dưới chân vòm nên trông cầu rất chắc.',
      strokes: [
        poly([[0.312, 0.76], [0.312, 0.99], [0.36, 0.99], [0.36, 0.76]]),
        poly([[0.64, 0.76], [0.64, 0.99], [0.688, 0.99], [0.688, 0.76]]),
      ],
    },
    {
      hint: 'Thêm tay vịn và ba cọc nhỏ',
      part: { vi: 'lan can', en: 'railing' },
      strokes: [
        curve([[0.096, 0.31], [0.5, 0.15], [0.904, 0.31]]),
        line([0.298, 0.19], [0.298, 0.32]),
        line([0.5, 0.15], [0.5, 0.28]),
        line([0.702, 0.19], [0.702, 0.32]),
      ],
    },
    {
      hint: 'Đặt một ngọn đèn tròn lên mỗi cột',
      part: { vi: 'đèn', en: 'lamp' },
      strokes: [ellipse(0.06, 0.15, 0.032, 0.08), ellipse(0.94, 0.15, 0.032, 0.08)],
    },
  ],
}
