import { curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const floorLamp: ObjectDef = {
  id: 'floor-lamp',
  name: { vi: 'đèn cây', en: 'floor lamp' },
  aliases: ['đèn đứng', 'đèn sàn', 'đèn cây đứng', 'cây đèn', 'đèn', 'cái đèn', 'đèn đọc sách', 'lamp', 'standing lamp', 'reading lamp', 'light'],
  category: 'home',
  aspect: 0.38,
  steps: [
    {
      hint: 'Lightly draw a line straight down',
      part: { vi: 'đường thẳng', en: 'straight line' },
      why: 'This line helps the lamp stand up straight.',
      strokes: [line([0.5, 0.02], [0.5, 0.98], { construction: true })],
    },
    {
      hint: 'Lightly draw a rectangle at the top for the shade',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'The sides lean in, but the shade still fits in a simple box.',
      strokes: [poly([[0.06, 0.02], [0.94, 0.02], [0.94, 0.25], [0.06, 0.25], [0.06, 0.02]], { construction: true })],
    },
    {
      hint: 'Lightly draw a flat oval at the bottom for the base',
      part: { vi: 'hình bầu dục', en: 'oval' },
      why: 'A round base looks flat and wide when we see it from the side.',
      strokes: [ellipse(0.5, 0.96, 0.3, 0.035, { construction: true })],
    },
    {
      hint: 'Draw the shade: a short curve, two sides, and a wide curve below',
      part: { vi: 'chao đèn', en: 'lampshade' },
      why: 'The shade is wide at the bottom, so the light spreads out below it.',
      strokes: [
        curve([[0.3, 0.025], [0.5, 0.015], [0.7, 0.025]]),
        line([0.3, 0.025], [0.06, 0.23]),
        line([0.7, 0.025], [0.94, 0.23]),
        curve([[0.06, 0.23], [0.5, 0.265], [0.94, 0.23]]),
      ],
    },
    {
      hint: 'Draw two long lines straight down, close together',
      part: { vi: 'thân đèn', en: 'pole' },
      strokes: [line([0.455, 0.264], [0.455, 0.921]), line([0.545, 0.264], [0.545, 0.921])],
    },
    {
      hint: 'Draw a low, round base with a flat bottom',
      part: { vi: 'đế đèn', en: 'base' },
      why: 'A wide base keeps a tall lamp steady.',
      strokes: [curve([[0.2, 1], [0.28, 0.945], [0.5, 0.92], [0.72, 0.945], [0.8, 1]]), line([0.2, 1], [0.8, 1])],
    },
    {
      hint: 'Draw a short chain under the shade, with a small ball at the end',
      part: { vi: 'dây bật đèn', en: 'pull chain' },
      strokes: [line([0.74, 0.253], [0.74, 0.34]), ellipse(0.74, 0.36, 0.053, 0.02)],
    },
  ],
}
