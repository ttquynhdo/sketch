import { curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const personStanding: ObjectDef = {
  id: 'person-standing',
  name: { vi: 'người', en: 'person' },
  aliases: ['người đứng', 'con người', 'bạn nhỏ', 'người vẫy tay', 'bé gái', 'cô bé', 'human', 'standing person', 'people', 'girl', 'child', 'kid'],
  category: 'living',
  aspect: 0.623,
  steps: [
    {
      hint: 'Lightly draw a big circle at the top for the head',
      part: { vi: 'hình tròn', en: 'circle' },
      why: 'Hair and face together are one circle.',
      strokes: [ellipse(0.461, 0.223, 0.343, 0.199, { construction: true })],
    },
    {
      hint: 'Lightly draw a tall triangle under the head for the dress',
      part: { vi: 'hình tam giác', en: 'triangle' },
      why: 'A dress is narrow at the top and wide at the bottom, like a triangle.',
      strokes: [poly([[0.461, 0.41], [0.724, 0.77], [0.197, 0.77], [0.461, 0.41]], { construction: true })],
    },
    {
      hint: 'Draw the face, like a wide letter U',
      part: { vi: 'mặt', en: 'face' },
      strokes: [curve([[0.211, 0.246], [0.237, 0.344], [0.355, 0.41], [0.461, 0.422], [0.566, 0.41], [0.684, 0.344], [0.711, 0.246]])],
    },
    {
      hint: 'Draw the hair: one big curve over the head, then two small ones over the face',
      part: { vi: 'tóc', en: 'hair' },
      why: 'A big head makes a person look like a child.',
      strokes: [
        curve([[0.289, 0.384], [0.158, 0.344], [0.118, 0.18], [0.25, 0.057], [0.461, 0.025], [0.671, 0.057], [0.803, 0.18], [0.763, 0.344], [0.632, 0.384]]),
        curve([[0.421, 0.139], [0.329, 0.221], [0.211, 0.246]]),
        curve([[0.421, 0.139], [0.539, 0.213], [0.711, 0.246]]),
      ],
    },
    {
      hint: 'Draw the dress, narrow at the top and wide at the bottom',
      part: { vi: 'váy liền', en: 'dress' },
      strokes: [
        curve([[0.368, 0.418], [0.316, 0.492], [0.25, 0.639], [0.197, 0.754]]),
        curve([[0.553, 0.418], [0.605, 0.492], [0.671, 0.639], [0.724, 0.754]]),
        curve([[0.197, 0.754], [0.329, 0.783], [0.461, 0.787], [0.592, 0.783], [0.724, 0.754]]),
      ],
    },
    {
      hint: 'Draw each arm with one curve, out to the hand and back. One arm is down, and one waves hello',
      part: { vi: 'cánh tay', en: 'arm' },
      strokes: [
        curve([[0.336, 0.459], [0.197, 0.541], [0.118, 0.631], [0.145, 0.672], [0.211, 0.664], [0.267, 0.6]]),
        curve([[0.592, 0.467], [0.737, 0.434], [0.816, 0.344], [0.882, 0.311], [0.934, 0.344], [0.868, 0.459], [0.645, 0.57]]),
      ],
    },
    {
      hint: 'Draw two short legs, each one with two lines',
      part: { vi: 'chân', en: 'leg' },
      strokes: [
        line([0.342, 0.783], [0.342, 0.887]),
        line([0.434, 0.787], [0.434, 0.893]),
        line([0.487, 0.787], [0.487, 0.893]),
        line([0.579, 0.783], [0.579, 0.887]),
      ],
    },
    {
      hint: 'Draw two round shoes that point out to the sides',
      part: { vi: 'giày', en: 'shoe' },
      strokes: [
        curve([[0.434, 0.893], [0.342, 0.885], [0.224, 0.918], [0.224, 0.967], [0.329, 0.975], [0.434, 0.967], [0.434, 0.893]]),
        curve([[0.487, 0.893], [0.579, 0.885], [0.697, 0.918], [0.697, 0.967], [0.592, 0.975], [0.487, 0.967], [0.487, 0.893]]),
      ],
    },
    {
      hint: 'Draw two curved eyes',
      part: { vi: 'mắt', en: 'eye' },
      strokes: [
        curve([[0.309, 0.307], [0.329, 0.29], [0.355, 0.284], [0.382, 0.29], [0.401, 0.307]]),
        curve([[0.52, 0.307], [0.539, 0.29], [0.566, 0.284], [0.592, 0.29], [0.612, 0.307]]),
      ],
    },
    {
      hint: 'Add a small smile',
      part: { vi: 'nụ cười', en: 'smile' },
      strokes: [curve([[0.408, 0.344], [0.43, 0.361], [0.461, 0.366], [0.491, 0.361], [0.513, 0.344]])],
    },
  ],
}
