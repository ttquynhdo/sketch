import { curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const cat: ObjectDef = {
  id: 'cat',
  name: { vi: 'mèo', en: 'cat' },
  aliases: ['con mèo', 'mèo ngủ', 'con mèo ngủ', 'mèo cuộn tròn', 'mèo con', 'sleeping cat', 'kitty', 'kitten'],
  category: 'living',
  aspect: 1.9,
  steps: [
    {
      hint: 'Lightly draw a big, flat oval',
      why: 'A sleeping cat is almost one round shape, like a loaf of bread.',
      strokes: [ellipse(0.52, 0.55, 0.45, 0.43, { construction: true })],
    },
    {
      hint: 'Draw a round head, low on the left side',
      part: { vi: 'đầu', en: 'head' },
      strokes: [ellipse(0.27, 0.6, 0.17, 0.27)],
    },
    {
      hint: 'Draw two pointed ears on top of the head',
      part: { vi: 'tai', en: 'ear' },
      strokes: [
        poly([[0.14, 0.426], [0.14, 0.19], [0.24, 0.334]]),
        poly([[0.3, 0.334], [0.4, 0.19], [0.4, 0.426]]),
      ],
    },
    {
      hint: 'From the head, draw one big curve over the back and down',
      part: { vi: 'lưng', en: 'back' },
      why: 'One long, round curve makes the cat look soft and calm.',
      strokes: [curve([[0.425, 0.489], [0.5, 0.25], [0.67, 0.13], [0.85, 0.24], [0.96, 0.47], [0.955, 0.68]])],
    },
    {
      hint: 'From the end of the back, draw the tail with two curves that meet under the head',
      part: { vi: 'đuôi', en: 'tail' },
      strokes: [
        curve([[0.955, 0.68], [0.81, 0.77], [0.6, 0.75], [0.43, 0.8], [0.33, 0.91]]),
        curve([[0.955, 0.68], [0.86, 0.91], [0.63, 0.985], [0.42, 0.98], [0.33, 0.91]]),
      ],
    },
    {
      hint: 'Draw two closed eyes, each one a small curve',
      part: { vi: 'mắt', en: 'eye' },
      strokes: [
        curve([[0.145, 0.55], [0.187, 0.615], [0.23, 0.55]]),
        curve([[0.31, 0.55], [0.353, 0.615], [0.395, 0.55]]),
      ],
    },
    {
      hint: 'Draw a small nose, then a smile with two little curves',
      part: { vi: 'mũi', en: 'nose' },
      strokes: [
        poly([[0.235, 0.63], [0.305, 0.63], [0.27, 0.7], [0.235, 0.63]]),
        curve([[0.21, 0.735], [0.24, 0.775], [0.27, 0.7]]),
        curve([[0.27, 0.7], [0.3, 0.775], [0.33, 0.735]]),
      ],
    },
    {
      hint: 'Add two whiskers on each side of the face',
      part: { vi: 'ria', en: 'whisker' },
      strokes: [
        line([0.13, 0.67], [0.03, 0.64]),
        line([0.13, 0.72], [0.035, 0.74]),
        line([0.41, 0.67], [0.51, 0.64]),
        line([0.41, 0.72], [0.505, 0.72]),
      ],
    },
    {
      hint: 'Add three stripes on the back, each one a short curve',
      part: { vi: 'vằn', en: 'stripe' },
      strokes: [
        curve([[0.58, 0.16], [0.605, 0.26], [0.595, 0.36]]),
        curve([[0.69, 0.131], [0.715, 0.24], [0.705, 0.36]]),
        curve([[0.8, 0.188], [0.82, 0.285], [0.81, 0.38]]),
      ],
    },
  ],
}
