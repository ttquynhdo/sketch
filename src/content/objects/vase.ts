import { curve, ellipse, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const vase: ObjectDef = {
  id: 'vase',
  name: { vi: 'lọ hoa', en: 'vase' },
  aliases: ['bình hoa', 'lọ cắm hoa', 'bình cắm hoa', 'bình bông', 'cái lọ', 'flower vase', 'vase of flowers', 'flowers'],
  category: 'home',
  aspect: 0.6,
  steps: [
    {
      hint: 'Lightly draw an oval for the body, like an egg',
      part: { vi: 'hình bầu dục', en: 'oval' },
      why: 'Without the neck and the flower, the vase looks like an egg.',
      strokes: [ellipse(0.5, 0.77, 0.283, 0.2, { construction: true })],
    },
    {
      hint: 'Lightly draw a small rectangle on top for the neck',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'The neck is a small box that stands on the oval.',
      strokes: [poly([[0.367, 0.46], [0.633, 0.46], [0.633, 0.58], [0.367, 0.58], [0.367, 0.46]], { construction: true })],
    },
    {
      hint: 'Lightly draw a circle above it for the whole flower',
      part: { vi: 'hình tròn', en: 'circle' },
      why: 'All the petals together make one circle. The single petals come later.',
      strokes: [ellipse(0.63, 0.17, 0.235, 0.145, { construction: true })],
    },
    {
      hint: 'Draw two round sides, then close the bottom',
      part: { vi: 'thân lọ', en: 'body' },
      why: 'We see the vase a little from above, so the bottom edge looks curved.',
      strokes: [
        curve([[0.417, 0.57], [0.225, 0.71], [0.242, 0.86], [0.367, 0.98]]),
        curve([[0.583, 0.57], [0.775, 0.71], [0.758, 0.86], [0.633, 0.98]]),
        curve([[0.367, 0.98], [0.5, 0.998], [0.633, 0.98]]),
      ],
    },
    {
      hint: 'Draw two short lines going up, wider apart at the top',
      part: { vi: 'cổ lọ', en: 'neck' },
      strokes: [
        curve([[0.417, 0.57], [0.425, 0.52], [0.367, 0.47]]),
        curve([[0.583, 0.57], [0.575, 0.52], [0.633, 0.47]]),
      ],
    },
    {
      hint: 'Join the two sides with a flat oval',
      part: { vi: 'miệng lọ', en: 'rim' },
      why: 'We see the vase a little from above, so the round rim looks like an oval.',
      strokes: [ellipse(0.5, 0.47, 0.133, 0.022)],
    },
    {
      hint: 'Draw two stems up from the rim, then a short one off the taller stem',
      part: { vi: 'cành', en: 'stem' },
      why: 'A gentle curve makes a stem look soft and fresh.',
      strokes: [
        curve([[0.517, 0.49], [0.517, 0.37], [0.583, 0.225]]),
        curve([[0.483, 0.49], [0.413, 0.405], [0.285, 0.345], [0.14, 0.29]]),
        curve([[0.511, 0.415], [0.64, 0.385], [0.79, 0.358]]),
      ],
    },
    {
      hint: 'Start the flower with a small circle on top of the taller stem',
      part: { vi: 'bông hoa', en: 'flower' },
      strokes: [ellipse(0.608, 0.17, 0.077, 0.046)],
    },
    {
      hint: 'Draw five round petals around the small circle',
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
      hint: 'Draw a leaf around the end of each side stem, with two curves that meet',
      part: { vi: 'lá', en: 'leaf' },
      strokes: [
        curve([[0.285, 0.345], [0.222, 0.264], [0.05, 0.245]]),
        curve([[0.285, 0.345], [0.137, 0.335], [0.05, 0.245]]),
        curve([[0.64, 0.385], [0.742, 0.338], [0.9, 0.345]]),
        curve([[0.64, 0.385], [0.773, 0.404], [0.9, 0.345]]),
      ],
    },
    {
      hint: 'Add two curves across the body of the vase',
      why: 'Curves that go around the body make the vase look round.',
      strokes: [
        curve([[0.217, 0.73], [0.5, 0.775], [0.783, 0.73]]),
        curve([[0.218, 0.8], [0.5, 0.845], [0.782, 0.8]]),
      ],
    },
  ],
}
