import { curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const nightWindow: ObjectDef = {
  id: 'window',
  name: { vi: 'cửa sổ', en: 'window' },
  aliases: ['cái cửa sổ', 'khung cửa sổ', 'cửa sổ có trăng', 'rèm cửa', 'màn cửa', 'curtains', 'window with curtains', 'night window'],
  category: 'home',
  aspect: 0.95,
  steps: [
    {
      hint: 'Lightly draw a tall rectangle for the window',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'With the window first, everything else has a place to go.',
      strokes: [poly([[0.22, 0.14], [0.78, 0.14], [0.78, 0.84], [0.22, 0.84], [0.22, 0.14]], { construction: true })],
    },
    {
      hint: 'Lightly draw a long, thin rectangle on each side for the curtains',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'A curtain has soft folds, but it still fits in a simple box.',
      strokes: [
        poly([[0.02, 0.06], [0.19, 0.06], [0.19, 0.97], [0.02, 0.97], [0.02, 0.06]], { construction: true }),
        poly([[0.81, 0.06], [0.98, 0.06], [0.98, 0.97], [0.81, 0.97], [0.81, 0.06]], { construction: true }),
      ],
    },
    {
      hint: 'Lightly draw a circle for the moon, at the top right of the window',
      part: { vi: 'hình tròn', en: 'circle' },
      why: 'A thin moon is a circle with a part hidden in the dark.',
      strokes: [ellipse(0.66, 0.325, 0.115, 0.115, { construction: true })],
    },
    {
      hint: 'Draw the window frame, a tall rectangle',
      part: { vi: 'khung cửa sổ', en: 'window frame' },
      strokes: [poly([[0.22, 0.14], [0.78, 0.14], [0.78, 0.84], [0.22, 0.84], [0.22, 0.14]])],
    },
    {
      hint: 'Draw one line down the middle and one line across',
      why: 'Now there are four small spaces, and the moon can sit in one of them.',
      strokes: [line([0.5, 0.14], [0.5, 0.84]), line([0.22, 0.52], [0.78, 0.52])],
    },
    {
      hint: 'Draw a long, flat box under the frame',
      part: { vi: 'bệ cửa sổ', en: 'windowsill' },
      strokes: [poly([[0.18, 0.84], [0.82, 0.84], [0.82, 0.91], [0.18, 0.91], [0.18, 0.84]])],
    },
    {
      hint: 'Draw a long line above the window, with a small ball at each end',
      part: { vi: 'thanh treo rèm', en: 'curtain rod' },
      strokes: [line([0.07, 0.06], [0.93, 0.06]), ellipse(0.038, 0.06, 0.032, 0.03), ellipse(0.962, 0.06, 0.032, 0.03)],
    },
    {
      hint: 'Draw a curtain on each side: two curves, then a short line at the bottom',
      part: { vi: 'rèm', en: 'curtain' },
      why: 'The curtains are narrow in the middle, as if a ribbon holds them.',
      strokes: [
        curve([[0.09, 0.06], [0.07, 0.35], [0.06, 0.58], [0.02, 0.97]]),
        curve([[0.19, 0.06], [0.17, 0.35], [0.11, 0.58], [0.15, 0.97]]),
        line([0.02, 0.97], [0.15, 0.97]),
        curve([[0.91, 0.06], [0.93, 0.35], [0.94, 0.58], [0.98, 0.97]]),
        curve([[0.81, 0.06], [0.83, 0.35], [0.89, 0.58], [0.85, 0.97]]),
        line([0.98, 0.97], [0.85, 0.97]),
      ],
    },
    {
      hint: 'Draw the moon with a big curve, then a smaller curve inside it',
      part: { vi: 'mặt trăng', en: 'moon' },
      why: 'Both curves start and end together, so the moon has sharp tips.',
      strokes: [
        curve([[0.67, 0.21], [0.58, 0.245], [0.545, 0.325], [0.58, 0.405], [0.67, 0.44]]),
        curve([[0.67, 0.21], [0.625, 0.26], [0.61, 0.325], [0.625, 0.39], [0.67, 0.44]]),
      ],
    },
    {
      hint: 'Add two stars. For each one, draw four short curves that bend in',
      part: { vi: 'ngôi sao', en: 'star' },
      strokes: [
        curve([[0.36, 0.22], [0.384, 0.291], [0.442, 0.32]]),
        curve([[0.442, 0.32], [0.384, 0.349], [0.36, 0.42]]),
        curve([[0.36, 0.42], [0.336, 0.349], [0.278, 0.32]]),
        curve([[0.278, 0.32], [0.336, 0.291], [0.36, 0.22]]),
        curve([[0.64, 0.6], [0.659, 0.657], [0.705, 0.68]]),
        curve([[0.705, 0.68], [0.659, 0.703], [0.64, 0.76]]),
        curve([[0.64, 0.76], [0.621, 0.703], [0.575, 0.68]]),
        curve([[0.575, 0.68], [0.621, 0.657], [0.64, 0.6]]),
      ],
    },
  ],
}
