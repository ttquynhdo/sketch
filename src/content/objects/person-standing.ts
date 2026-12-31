import { arc, curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const personStanding: ObjectDef = {
  id: 'person-standing',
  name: { vi: 'người đứng', en: 'person' },
  aliases: ['người', 'con người', 'bạn nhỏ', 'người vẫy tay', 'human', 'standing person'],
  category: 'living',
  aspect: 0.6,
  steps: [
    {
      hint: 'Vẽ nhẹ một đường dọc, rồi một vòng tròn ở trên',
      why: 'Đường dọc giữ cho người đứng thẳng, vòng tròn cho biết đầu to chừng nào.',
      strokes: [
        line([0.45, 0.06], [0.45, 0.98], { construction: true }),
        ellipse(0.45, 0.175, 0.192, 0.12, { construction: true }),
      ],
    },
    {
      hint: 'Vẽ lại vòng tròn cho rõ',
      part: { vi: 'đầu', en: 'head' },
      strokes: [ellipse(0.45, 0.175, 0.192, 0.12)],
    },
    {
      hint: 'Vuốt tóc sang hai bên, thêm một búi tròn',
      part: { vi: 'tóc', en: 'hair' },
      strokes: [
        curve([[0.5, 0.059], [0.417, 0.13], [0.262, 0.155]]),
        curve([[0.5, 0.059], [0.542, 0.12], [0.638, 0.155]]),
        curve([[0.392, 0.06], [0.375, 0.02], [0.45, 0.006], [0.525, 0.02], [0.508, 0.06]]),
      ],
    },
    {
      hint: 'Vẽ chiếc áo rộng dần xuống dưới',
      part: { vi: 'thân', en: 'body' },
      why: 'Thân áo dài chừng một đầu rưỡi thì dáng cân đối.',
      strokes: [
        curve([[0.383, 0.287], [0.308, 0.33], [0.292, 0.45], [0.258, 0.61]]),
        curve([[0.517, 0.287], [0.592, 0.33], [0.608, 0.45], [0.642, 0.61]]),
        curve([[0.258, 0.61], [0.45, 0.63], [0.642, 0.61]]),
      ],
    },
    {
      hint: 'Một tay buông, một tay giơ lên chào',
      part: { vi: 'tay', en: 'arm' },
      strokes: [
        curve([[0.317, 0.32], [0.15, 0.51], [0.175, 0.56], [0.242, 0.54], [0.293, 0.44]]),
        curve([[0.583, 0.32], [0.733, 0.29], [0.833, 0.16], [0.933, 0.18], [0.607, 0.43]]),
      ],
    },
    {
      hint: 'Mỗi chân là một ống dài',
      part: { vi: 'chân', en: 'leg' },
      strokes: [
        poly([[0.3, 0.617], [0.308, 0.91], [0.417, 0.91], [0.45, 0.69]]),
        poly([[0.6, 0.617], [0.592, 0.91], [0.483, 0.91], [0.45, 0.69]]),
      ],
    },
    {
      hint: 'Vẽ đôi giày tròn, mũi hướng ra ngoài',
      part: { vi: 'bàn chân', en: 'foot' },
      strokes: [
        curve([[0.308, 0.91], [0.2, 0.955], [0.233, 0.99], [0.4, 0.99], [0.417, 0.91]]),
        curve([[0.592, 0.91], [0.7, 0.955], [0.667, 0.99], [0.5, 0.99], [0.483, 0.91]]),
      ],
    },
    {
      hint: 'Hai mắt nhỏ và một nụ cười',
      part: { vi: 'nụ cười', en: 'smile' },
      strokes: [
        line([0.375, 0.175], [0.375, 0.2]),
        line([0.525, 0.175], [0.525, 0.2]),
        arc(0.45, 0.215, 0.067, 0.03, 160, 20),
      ],
    },
  ],
}
