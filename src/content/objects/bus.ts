import { arc, curve, ellipse, line, poly } from '../shapes'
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
        ellipse(0.23, 0.84, 0.08, 0.16, { construction: true }),
        ellipse(0.67, 0.84, 0.08, 0.16, { construction: true }),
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
        curve([[0.8, 0.05], [0.905, 0.076], [0.953, 0.16], [0.97, 0.36]]),
      ],
    },
    {
      hint: 'Draw the sides and the bottom, with two gaps for the wheels',
      part: { vi: 'thân xe', en: 'body' },
      strokes: [
        poly([[0.02, 0.34], [0.02, 0.84], [0.15, 0.84]]),
        line([0.31, 0.84], [0.59, 0.84]),
        poly([[0.97, 0.36], [0.98, 0.84], [0.75, 0.84]]),
      ],
    },
    {
      hint: 'Draw a round wheel in each gap',
      part: { vi: 'bánh xe', en: 'wheel' },
      why: 'Both wheels are the same size and touch the same road, so the bus looks steady.',
      strokes: [ellipse(0.23, 0.84, 0.08, 0.16), ellipse(0.67, 0.84, 0.08, 0.16)],
    },
    {
      hint: 'Draw three windows in a row',
      part: { vi: 'cửa sổ', en: 'window' },
      strokes: [
        poly([[0.07, 0.22], [0.26, 0.22], [0.26, 0.5], [0.07, 0.5], [0.07, 0.22]]),
        poly([[0.305, 0.22], [0.495, 0.22], [0.495, 0.5], [0.305, 0.5], [0.305, 0.22]]),
        poly([[0.54, 0.22], [0.73, 0.22], [0.73, 0.5], [0.54, 0.5], [0.54, 0.22]]),
      ],
    },
    {
      hint: 'Draw a tall door, then a line down the middle',
      part: { vi: 'cửa', en: 'door' },
      strokes: [
        poly([[0.78, 0.84], [0.78, 0.22], [0.9, 0.22], [0.9, 0.84]]),
        line([0.84, 0.22], [0.84, 0.84]),
      ],
    },
    {
      hint: 'Add a small headlight at the front',
      part: { vi: 'đèn pha', en: 'headlight' },
      strokes: [ellipse(0.94, 0.66, 0.02, 0.05)],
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
