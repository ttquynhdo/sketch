import { arc, curve, ellipse, line } from '../shapes'
import type { ObjectDef } from '../types'

export const sun: ObjectDef = {
  id: 'sun',
  name: { vi: 'mặt trời', en: 'sun' },
  aliases: ['ông mặt trời', 'mặt trời cười', 'nắng', 'ông trời', 'sunshine'],
  category: 'nature',
  aspect: 1,
  steps: [
    {
      hint: 'Vẽ một vòng tròn thật thoải mái',
      why: 'Chừa giấy trắng quanh vòng tròn để nắng có chỗ tỏa ra.',
      strokes: [ellipse(0.5, 0.5, 0.25, 0.25)],
    },
    {
      hint: 'Kẻ bốn tia dài: trên, dưới, trái, phải',
      part: { vi: 'tia nắng', en: 'ray' },
      why: 'Bốn tia chính trước, các tia sau dễ chia đều hơn.',
      strokes: [
        line([0.5, 0.18], [0.5, 0.02]),
        line([0.82, 0.5], [0.98, 0.5]),
        line([0.5, 0.82], [0.5, 0.98]),
        line([0.18, 0.5], [0.02, 0.5]),
      ],
    },
    {
      hint: 'Thêm bốn tia ngắn vào giữa',
      part: { vi: 'tia nắng', en: 'ray' },
      strokes: [
        line([0.726, 0.274], [0.8, 0.2]),
        line([0.726, 0.726], [0.8, 0.8]),
        line([0.274, 0.726], [0.2, 0.8]),
        line([0.274, 0.274], [0.2, 0.2]),
      ],
    },
    {
      hint: 'Hai mắt lim dim và một nụ cười',
      part: { vi: 'nụ cười', en: 'smile' },
      strokes: [
        curve([[0.35, 0.45], [0.405, 0.488], [0.46, 0.45]]),
        curve([[0.54, 0.45], [0.595, 0.488], [0.65, 0.45]]),
        arc(0.5, 0.54, 0.09, 0.07, 160, 20),
      ],
    },
  ],
}
