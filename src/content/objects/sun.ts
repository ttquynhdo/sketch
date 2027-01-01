import { arc, curve, ellipse, line } from '../shapes'
import type { ObjectDef } from '../types'

export const sun: ObjectDef = {
  id: 'sun',
  name: { vi: 'mặt trời', en: 'sun' },
  aliases: ['ông mặt trời', 'mặt trời cười', 'nắng', 'ông trời', 'sunshine', 'sunny', 'smiling sun'],
  category: 'nature',
  aspect: 1,
  steps: [
    {
      hint: 'Lightly draw a big circle, then a smaller one in the middle',
      part: { vi: 'hình tròn', en: 'circle' },
      why: 'The small circle is the sun. The big one shows how far its light goes.',
      strokes: [
        ellipse(0.5, 0.5, 0.48, 0.48, { construction: true }),
        ellipse(0.5, 0.5, 0.25, 0.25, { construction: true }),
      ],
    },
    {
      hint: 'Take your time and draw the sun, a circle in the middle',
      why: 'Empty space around the circle gives the rays room to shine.',
      strokes: [ellipse(0.5, 0.5, 0.25, 0.25)],
    },
    {
      hint: 'Draw four long rays: up, down, left, and right',
      part: { vi: 'tia nắng', en: 'ray' },
      why: 'With these four rays first, it is easier to place the others evenly.',
      strokes: [
        line([0.5, 0.18], [0.5, 0.02]),
        line([0.82, 0.5], [0.98, 0.5]),
        line([0.5, 0.82], [0.5, 0.98]),
        line([0.18, 0.5], [0.02, 0.5]),
      ],
    },
    {
      hint: 'Add four short rays between the long ones',
      part: { vi: 'tia nắng', en: 'ray' },
      strokes: [
        line([0.726, 0.274], [0.8, 0.2]),
        line([0.726, 0.726], [0.8, 0.8]),
        line([0.274, 0.726], [0.2, 0.8]),
        line([0.274, 0.274], [0.2, 0.2]),
      ],
    },
    {
      hint: 'Draw two sleepy eyes and a smile',
      part: { vi: 'nụ cười', en: 'smile' },
      strokes: [
        curve([[0.35, 0.45], [0.405, 0.488], [0.46, 0.45]]),
        curve([[0.54, 0.45], [0.595, 0.488], [0.65, 0.45]]),
        arc(0.5, 0.54, 0.09, 0.07, 160, 20),
      ],
    },
  ],
}
