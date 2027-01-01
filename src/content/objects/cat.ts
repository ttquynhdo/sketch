import { curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const cat: ObjectDef = {
  id: 'cat',
  name: { vi: 'mèo', en: 'cat' },
  aliases: ['con mèo', 'mèo ngủ', 'con mèo ngủ', 'mèo cuộn tròn', 'mèo con', 'sleeping cat', 'kitty', 'kitten'],
  category: 'living',
  aspect: 1.7,
  steps: [
    {
      hint: 'Lightly draw a big, wide oval for the body',
      part: { vi: 'hình bầu dục', en: 'oval' },
      why: 'A sleeping cat is almost one oval, like a loaf of bread.',
      strokes: [ellipse(0.568, 0.554, 0.389, 0.411, { construction: true })],
    },
    {
      hint: 'Lightly draw a smaller oval for the head, low on the left side',
      part: { vi: 'hình bầu dục', en: 'oval' },
      why: 'The head is a small oval in front of the big one.',
      strokes: [ellipse(0.289, 0.589, 0.174, 0.241, { construction: true })],
    },
    {
      hint: 'Lightly draw two small triangles for the ears',
      part: { vi: 'hình tam giác', en: 'triangle' },
      why: 'Small parts have big shapes too. An ear is a triangle with a soft tip.',
      strokes: [
        poly([[0.121, 0.52], [0.095, 0.29], [0.212, 0.374], [0.121, 0.52]], { construction: true }),
        poly([[0.327, 0.354], [0.43, 0.215], [0.44, 0.46], [0.327, 0.354]], { construction: true }),
      ],
    },
    {
      hint: 'Draw a round head, low on the left side',
      part: { vi: 'đầu', en: 'head' },
      strokes: [ellipse(0.289, 0.589, 0.174, 0.241)],
    },
    {
      hint: 'Draw two ears with soft, round tips',
      part: { vi: 'tai', en: 'ear' },
      why: 'One ear sits a little higher, so the head seems to rest on its side.',
      strokes: [
        curve([[0.121, 0.528], [0.093, 0.402], [0.106, 0.299], [0.154, 0.306], [0.212, 0.374]]),
        curve([[0.327, 0.354], [0.373, 0.254], [0.419, 0.225], [0.448, 0.317], [0.435, 0.457]]),
      ],
    },
    {
      hint: 'From the ear, draw one big curve over the back and down',
      part: { vi: 'lưng', en: 'back' },
      why: 'One long, round curve makes the cat look soft and calm.',
      strokes: [curve([[0.446, 0.375], [0.526, 0.223], [0.674, 0.134], [0.821, 0.223], [0.905, 0.393], [0.932, 0.589]])],
    },
    {
      hint: 'Draw a long tail: one line along the floor to the tip, then one line back',
      part: { vi: 'đuôi', en: 'tail' },
      strokes: [
        curve([[0.932, 0.589], [0.921, 0.741], [0.863, 0.866], [0.684, 0.946], [0.474, 0.955], [0.305, 0.949], [0.258, 0.938], [0.242, 0.918], [0.239, 0.897]]),
        curve([[0.239, 0.897], [0.242, 0.877], [0.258, 0.859], [0.305, 0.848], [0.474, 0.839], [0.684, 0.812], [0.8, 0.696]]),
      ],
    },
    {
      hint: 'Draw the back leg, a round curve above the tail',
      part: { vi: 'chân sau', en: 'back leg' },
      strokes: [curve([[0.618, 0.821], [0.579, 0.661], [0.632, 0.5], [0.742, 0.464]])],
    },
    {
      hint: 'Draw two closed eyes, each one a small curve',
      part: { vi: 'mắt', en: 'eye' },
      strokes: [
        curve([[0.189, 0.627], [0.204, 0.651], [0.226, 0.657], [0.246, 0.641], [0.257, 0.611]]),
        curve([[0.324, 0.594], [0.34, 0.619], [0.361, 0.624], [0.381, 0.609], [0.392, 0.578]]),
      ],
    },
    {
      hint: 'Draw a small nose, then a smile with two little curves',
      part: { vi: 'mũi', en: 'nose' },
      strokes: [
        curve([[0.275, 0.656], [0.294, 0.646], [0.315, 0.646], [0.298, 0.691], [0.275, 0.656]]),
        curve([[0.298, 0.691], [0.282, 0.747], [0.256, 0.73]]),
        curve([[0.298, 0.691], [0.323, 0.738], [0.345, 0.709]]),
      ],
    },
    {
      hint: 'Add two whiskers on each side of the face',
      part: { vi: 'ria', en: 'whisker' },
      strokes: [
        line([0.171, 0.699], [0.097, 0.698]),
        line([0.174, 0.734], [0.108, 0.777]),
        line([0.421, 0.639], [0.493, 0.604]),
        line([0.424, 0.674], [0.494, 0.685]),
      ],
    },
    {
      hint: 'Add three stripes on the back, each one a short curve',
      part: { vi: 'vằn', en: 'stripe' },
      strokes: [
        curve([[0.589, 0.17], [0.611, 0.241], [0.605, 0.321]]),
        curve([[0.684, 0.134], [0.711, 0.223], [0.705, 0.321]]),
        curve([[0.779, 0.179], [0.805, 0.268], [0.8, 0.357]]),
      ],
    },
  ],
}
