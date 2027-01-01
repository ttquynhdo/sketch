import { arc, curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const bridge: ObjectDef = {
  id: 'bridge',
  name: { vi: 'cây cầu', en: 'bridge' },
  aliases: ['cầu', 'cái cầu', 'chiếc cầu', 'cầu đá', 'cầu vòm', 'stone bridge', 'arch bridge'],
  category: 'buildings',
  aspect: 2.5,
  steps: [
    {
      hint: 'Lightly draw a long rectangle for the whole bridge',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'Look at the two posts and the ground. Together they make a rectangle.',
      strokes: [poly([[0.024, 0.23], [0.976, 0.23], [0.976, 0.99], [0.024, 0.99], [0.024, 0.23]], { construction: true })],
    },
    {
      hint: 'Lightly draw a long curve inside it, higher in the middle',
      part: { vi: 'đường cong', en: 'curve' },
      why: 'The top of the bridge will follow this curve.',
      strokes: [curve([[0.096, 0.49], [0.5, 0.33], [0.904, 0.49]], { construction: true })],
    },
    {
      hint: 'Draw a tall post at each end of the bridge',
      strokes: [
        poly([[0.024, 0.99], [0.024, 0.23], [0.096, 0.23], [0.096, 0.99], [0.024, 0.99]]),
        poly([[0.904, 0.99], [0.904, 0.23], [0.976, 0.23], [0.976, 0.99], [0.904, 0.99]]),
      ],
    },
    {
      hint: 'Draw two long curves, one under the other, higher in the middle',
      part: { vi: 'mặt cầu', en: 'deck' },
      strokes: [
        curve([[0.096, 0.44], [0.5, 0.28], [0.904, 0.44]]),
        curve([[0.096, 0.54], [0.5, 0.38], [0.904, 0.54]]),
      ],
    },
    {
      hint: 'Draw three arches, with the widest one in the middle',
      part: { vi: 'vòm', en: 'arch' },
      strokes: [
        arc(0.204, 0.76, 0.108, 0.18, 180, 360),
        arc(0.5, 0.76, 0.14, 0.28, 180, 360),
        arc(0.796, 0.76, 0.108, 0.18, 180, 360),
      ],
    },
    {
      hint: 'Draw two pillars between the arches, straight down',
      part: { vi: 'trụ cầu', en: 'pillar' },
      why: 'The pillars hold up the arches, so the bridge looks strong.',
      strokes: [
        poly([[0.312, 0.76], [0.312, 0.99], [0.36, 0.99], [0.36, 0.76]]),
        poly([[0.64, 0.76], [0.64, 0.99], [0.688, 0.99], [0.688, 0.76]]),
      ],
    },
    {
      hint: 'Draw a curve above the deck, then three short lines down to it',
      part: { vi: 'lan can', en: 'railing' },
      strokes: [
        curve([[0.096, 0.31], [0.5, 0.15], [0.904, 0.31]]),
        line([0.298, 0.19], [0.298, 0.32]),
        line([0.5, 0.15], [0.5, 0.28]),
        line([0.702, 0.19], [0.702, 0.32]),
      ],
    },
    {
      hint: 'Put a round lamp on top of each post',
      part: { vi: 'đèn', en: 'lamp' },
      strokes: [ellipse(0.06, 0.15, 0.032, 0.08), ellipse(0.94, 0.15, 0.032, 0.08)],
    },
  ],
}
