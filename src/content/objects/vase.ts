import { curve, ellipse } from '../shapes'
import type { ObjectDef } from '../types'

export const vase: ObjectDef = {
  id: 'vase',
  name: { vi: 'lọ hoa', en: 'vase' },
  aliases: ['bình hoa', 'lọ cắm hoa', 'bình cắm hoa', 'bình bông', 'cái lọ', 'flower vase'],
  category: 'home',
  aspect: 0.6,
  steps: [
    {
      hint: 'Vẽ thật nhẹ một hình trứng',
      why: 'Vẽ nhẹ một hình trứng trước để biết lọ to chừng nào.',
      strokes: [ellipse(0.5, 0.77, 0.283, 0.2, { construction: true })],
    },
    {
      hint: 'Lượn hai bên hông theo hình trứng, rồi khép đáy',
      part: { vi: 'thân lọ', en: 'body' },
      why: 'Nhìn hơi từ trên xuống, đáy tròn cũng cong nhẹ như miệng lọ.',
      strokes: [
        curve([[0.417, 0.57], [0.225, 0.71], [0.242, 0.86], [0.367, 0.98]]),
        curve([[0.583, 0.57], [0.775, 0.71], [0.758, 0.86], [0.633, 0.98]]),
        curve([[0.367, 0.98], [0.5, 0.998], [0.633, 0.98]]),
      ],
    },
    {
      hint: 'Kéo hai nét ngắn lên trên, hơi loe ra',
      part: { vi: 'cổ lọ', en: 'neck' },
      strokes: [
        curve([[0.417, 0.57], [0.425, 0.52], [0.367, 0.47]]),
        curve([[0.583, 0.57], [0.575, 0.52], [0.633, 0.47]]),
      ],
    },
    {
      hint: 'Nối hai bên bằng một vòng dẹt',
      part: { vi: 'miệng lọ', en: 'rim' },
      why: 'Nhìn hơi từ trên xuống, miệng tròn trông thành dẹt.',
      strokes: [ellipse(0.5, 0.47, 0.133, 0.022)],
    },
    {
      hint: 'Từ miệng lọ, thả hai cành cong lên',
      part: { vi: 'cành', en: 'stem' },
      why: 'Cành cong nhẹ trông mềm và tươi hơn cành thẳng.',
      strokes: [
        curve([[0.517, 0.49], [0.517, 0.37], [0.583, 0.225]]),
        curve([[0.483, 0.49], [0.417, 0.4], [0.267, 0.33]]),
      ],
    },
    {
      hint: 'Bắt đầu bông hoa bằng một vòng tròn nhỏ ở đầu cành',
      part: { vi: 'bông hoa', en: 'flower' },
      strokes: [ellipse(0.608, 0.17, 0.077, 0.046)],
    },
    {
      hint: 'Vẽ năm cánh tròn quanh vòng nhỏ',
      part: { vi: 'cánh hoa', en: 'petal' },
      strokes: [
        curve([[0.592, 0.125], [0.583, 0.047], [0.684, 0.029], [0.749, 0.079], [0.665, 0.139]]),
        curve([[0.675, 0.147], [0.796, 0.118], [0.855, 0.17], [0.796, 0.222], [0.675, 0.193]]),
        curve([[0.665, 0.201], [0.749, 0.261], [0.684, 0.311], [0.583, 0.293], [0.592, 0.215]]),
        curve([[0.577, 0.212], [0.508, 0.279], [0.409, 0.257], [0.405, 0.194], [0.532, 0.175]]),
        curve([[0.532, 0.165], [0.405, 0.146], [0.409, 0.083], [0.508, 0.062], [0.577, 0.128]]),
      ],
    },
    {
      hint: 'Mỗi chiếc lá là hai nét cong gặp nhau',
      part: { vi: 'lá', en: 'leaf' },
      strokes: [
        curve([[0.267, 0.33], [0.117, 0.31], [0.05, 0.2]]),
        curve([[0.267, 0.33], [0.233, 0.23], [0.05, 0.2]]),
        curve([[0.515, 0.42], [0.633, 0.358], [0.817, 0.38]]),
        curve([[0.515, 0.42], [0.683, 0.442], [0.817, 0.38]]),
      ],
    },
    {
      hint: 'Thêm hai đường cong ôm quanh thân lọ',
      why: 'Đường cong ôm theo thân làm chiếc lọ trông tròn.',
      strokes: [
        curve([[0.217, 0.73], [0.5, 0.775], [0.783, 0.73]]),
        curve([[0.218, 0.8], [0.5, 0.845], [0.782, 0.8]]),
      ],
    },
  ],
}
