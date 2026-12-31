import { arc, curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const bus: ObjectDef = {
  id: 'bus',
  name: { vi: 'xe buýt', en: 'bus' },
  aliases: ['xe bus', 'xe buyt', 'ô tô buýt', 'xe khách'],
  category: 'vehicles',
  aspect: 2,
  steps: [
    {
      hint: 'Vẽ nhẹ một hình chữ nhật dài',
      why: 'Gần như chiếc xe nào cũng bắt đầu từ một chiếc hộp.',
      strokes: [poly([[0.02, 0.05], [0.98, 0.05], [0.98, 0.84], [0.02, 0.84], [0.02, 0.05]], { construction: true })],
    },
    {
      hint: 'Vẽ mui thẳng, bo tròn hai góc',
      part: { vi: 'mui xe', en: 'roof' },
      strokes: [
        curve([[0.02, 0.34], [0.035, 0.15], [0.08, 0.075], [0.18, 0.05]]),
        line([0.18, 0.05], [0.8, 0.05]),
        curve([[0.8, 0.05], [0.905, 0.076], [0.953, 0.16], [0.97, 0.36]]),
      ],
    },
    {
      hint: 'Kéo hai bên xuống, chừa hai chỗ trống cho bánh',
      part: { vi: 'thân xe', en: 'body' },
      strokes: [
        poly([[0.02, 0.34], [0.02, 0.84], [0.15, 0.84]]),
        line([0.31, 0.84], [0.59, 0.84]),
        poly([[0.97, 0.36], [0.98, 0.84], [0.75, 0.84]]),
      ],
    },
    {
      hint: 'Đặt hai vòng tròn vào chỗ trống',
      part: { vi: 'bánh xe', en: 'wheel' },
      why: 'Hai bánh bằng nhau và chạm cùng một mặt đường thì xe đứng vững.',
      strokes: [ellipse(0.23, 0.84, 0.08, 0.16), ellipse(0.67, 0.84, 0.08, 0.16)],
    },
    {
      hint: 'Thêm một vòng nhỏ giữa mỗi bánh',
      strokes: [ellipse(0.23, 0.84, 0.03, 0.06), ellipse(0.67, 0.84, 0.03, 0.06)],
    },
    {
      hint: 'Vẽ ba ô cửa sổ thẳng hàng',
      part: { vi: 'cửa sổ', en: 'window' },
      strokes: [
        poly([[0.07, 0.22], [0.26, 0.22], [0.26, 0.5], [0.07, 0.5], [0.07, 0.22]]),
        poly([[0.305, 0.22], [0.495, 0.22], [0.495, 0.5], [0.305, 0.5], [0.305, 0.22]]),
        poly([[0.54, 0.22], [0.73, 0.22], [0.73, 0.5], [0.54, 0.5], [0.54, 0.22]]),
      ],
    },
    {
      hint: 'Vẽ cửa cao, thêm một nét chia đôi',
      part: { vi: 'cửa', en: 'door' },
      strokes: [
        poly([[0.78, 0.84], [0.78, 0.22], [0.9, 0.22], [0.9, 0.84]]),
        line([0.84, 0.22], [0.84, 0.84]),
      ],
    },
    {
      hint: 'Thêm một ngọn đèn nhỏ ở đầu xe',
      part: { vi: 'đèn', en: 'headlight' },
      strokes: [ellipse(0.94, 0.66, 0.02, 0.05)],
    },
    {
      hint: 'Cho một người ngồi bên cửa sổ',
      part: { vi: 'hành khách', en: 'passenger' },
      strokes: [
        ellipse(0.4, 0.34, 0.03, 0.065),
        arc(0.4, 0.5, 0.06, 0.09, 180, 360),
      ],
    },
  ],
}
