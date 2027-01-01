import { arc, curve, ellipse, line, poly, rounded } from '../shapes'
import type { ObjectDef } from '../types'

export const bus: ObjectDef = {
  id: 'bus',
  name: { vi: 'xe buýt', en: 'bus' },
  aliases: ['xe bus', 'xe buyt', 'ô tô buýt', 'xe khách', 'coach', 'city bus', 'school bus'],
  category: 'vehicles',
  aspect: 2,
  steps: [
    {
      hint: 'Lightly draw a long rectangle',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'Almost any bus or car can start as a simple box.',
      strokes: [poly([[0.02, 0.05], [0.98, 0.05], [0.98, 0.84], [0.02, 0.84], [0.02, 0.05]], { construction: true })],
    },
    {
      hint: 'Lightly draw two circles for the wheels',
      part: { vi: 'hình tròn', en: 'circle' },
      why: 'Half of each wheel is below the box, so the bus stands on the road.',
      strokes: [
        ellipse(0.23, 0.84, 0.07, 0.14, { construction: true }),
        ellipse(0.65, 0.84, 0.07, 0.14, { construction: true }),
      ],
    },
    {
      hint: 'Lightly draw one long, flat rectangle for all the windows',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'Things in a row are easier to see as one shape first.',
      strokes: [poly([[0.07, 0.22], [0.73, 0.22], [0.73, 0.5], [0.07, 0.5], [0.07, 0.22]], { construction: true })],
    },
    {
      hint: 'Draw a flat roof with two round corners',
      part: { vi: 'mui xe', en: 'roof' },
      strokes: [
        curve([[0.02, 0.34], [0.035, 0.15], [0.08, 0.075], [0.18, 0.05]]),
        line([0.18, 0.05], [0.8, 0.05]),
        curve([[0.8, 0.05], [0.905, 0.076], [0.956, 0.16], [0.975, 0.36]]),
      ],
    },
    {
      hint: 'Draw the sides and the bottom, with a round arch over each wheel',
      part: { vi: 'thân xe', en: 'body' },
      strokes: [
        poly([[0.02, 0.34], [0.02, 0.84], [0.14, 0.84]]),
        arc(0.23, 0.84, 0.09, 0.18, 180, 360),
        line([0.32, 0.84], [0.56, 0.84]),
        arc(0.65, 0.84, 0.09, 0.18, 180, 360),
        poly([[0.975, 0.36], [0.975, 0.84], [0.74, 0.84]]),
      ],
    },
    {
      hint: 'Draw a round wheel under each arch, with a small circle inside',
      part: { vi: 'bánh xe', en: 'wheel' },
      why: 'Both wheels are the same size and touch the same road, so the bus looks steady.',
      strokes: [
        ellipse(0.23, 0.84, 0.07, 0.14),
        ellipse(0.23, 0.84, 0.03, 0.06),
        ellipse(0.65, 0.84, 0.07, 0.14),
        ellipse(0.65, 0.84, 0.03, 0.06),
      ],
    },
    {
      hint: 'Draw three windows in a row, with round corners',
      part: { vi: 'cửa sổ', en: 'window' },
      why: 'Round corners make the glass look soft, as on a real bus.',
      strokes: [
        rounded([[0.07, 0.22], [0.27, 0.22], [0.27, 0.5], [0.07, 0.5]], 0.03, 0.06),
        rounded([[0.3, 0.22], [0.5, 0.22], [0.5, 0.5], [0.3, 0.5]], 0.03, 0.06),
        rounded([[0.53, 0.22], [0.73, 0.22], [0.73, 0.5], [0.53, 0.5]], 0.03, 0.06),
      ],
    },
    {
      hint: 'Draw a tall door with round corners, then a line down the middle',
      part: { vi: 'cửa', en: 'door' },
      strokes: [
        rounded([[0.775, 0.5], [0.775, 0.2], [0.89, 0.2], [0.89, 0.8], [0.775, 0.8]], 0.03, 0.06),
        line([0.8325, 0.2], [0.8325, 0.8]),
      ],
    },
    {
      hint: 'Draw the front window: one curve that starts and ends at the front edge',
      part: { vi: 'kính chắn gió', en: 'windshield' },
      why: 'The glass goes around the front, so from the side we see only a thin part of it.',
      strokes: [curve([[0.962, 0.2], [0.926, 0.24], [0.915, 0.36], [0.926, 0.48], [0.975, 0.52]])],
    },
    {
      hint: 'Add a small headlight at the front',
      part: { vi: 'đèn pha', en: 'headlight' },
      strokes: [ellipse(0.94, 0.68, 0.02, 0.05)],
    },
    {
      hint: 'Draw a long stripe from the back to the door',
      part: { vi: 'sọc', en: 'stripe' },
      strokes: [line([0.02, 0.59], [0.775, 0.59])],
    },
    {
      hint: 'Draw a passenger in the middle window: a head and shoulders',
      part: { vi: 'hành khách', en: 'passenger' },
      strokes: [
        ellipse(0.4, 0.34, 0.03, 0.065),
        arc(0.4, 0.5, 0.06, 0.09, 180, 360),
      ],
    },
  ],
}
