import { curve, ellipse } from '../shapes'
import type { ObjectDef } from '../types'

export const palmTree: ObjectDef = {
  id: 'palm-tree',
  name: { vi: 'cây dừa', en: 'palm tree' },
  aliases: ['dừa', 'cây cọ', 'coconut tree', 'coconut palm', 'palm', 'tree'],
  category: 'nature',
  aspect: 0.7,
  steps: [
    {
      hint: 'Lightly draw a curve that leans a little to one side',
      part: { vi: 'đường cong', en: 'curve' },
      why: 'One curve is enough to show a tree leaning in the wind.',
      strokes: [curve([[0.343, 0.95], [0.386, 0.65], [0.543, 0.31]], { construction: true })],
    },
    {
      hint: 'Lightly draw a big, wide oval at the top for all the leaves',
      part: { vi: 'hình bầu dục', en: 'oval' },
      why: 'Many leaves together make one big shape. The single leaves come later.',
      strokes: [ellipse(0.525, 0.245, 0.47, 0.24, { construction: true })],
    },
    {
      hint: 'Draw two curved lines for the trunk, closer together at the top',
      part: { vi: 'thân cây', en: 'trunk' },
      strokes: [
        curve([[0.243, 0.95], [0.329, 0.65], [0.534, 0.31]]),
        curve([[0.443, 0.95], [0.457, 0.66], [0.583, 0.31]]),
      ],
    },
    {
      hint: 'Draw two hanging leaves that start and end at the top of the trunk',
      part: { vi: 'lá', en: 'leaf' },
      why: 'All the leaves grow from the same place, the top of the trunk.',
      strokes: [
        curve([[0.557, 0.3], [0.243, 0.245], [0.057, 0.45], [0.286, 0.325], [0.557, 0.3]]),
        curve([[0.557, 0.3], [0.836, 0.26], [0.943, 0.48], [0.771, 0.34], [0.557, 0.3]]),
      ],
    },
    {
      hint: 'Add three leaves that reach up, then come back to the top of the trunk',
      part: { vi: 'lá', en: 'leaf' },
      strokes: [
        curve([[0.557, 0.3], [0.329, 0.11], [0.057, 0.17], [0.3, 0.18], [0.557, 0.3]]),
        curve([[0.557, 0.3], [0.489, 0.12], [0.564, 0.01], [0.633, 0.12], [0.557, 0.3]]),
        curve([[0.557, 0.3], [0.771, 0.12], [0.993, 0.21], [0.779, 0.19], [0.557, 0.3]]),
      ],
    },
    {
      hint: 'Add two round coconuts just under the leaves',
      part: { vi: 'quả dừa', en: 'coconut' },
      strokes: [ellipse(0.416, 0.36, 0.069, 0.048), ellipse(0.626, 0.37, 0.069, 0.048)],
    },
    {
      hint: 'Add two short curves across the trunk',
      why: 'These curves make the trunk look round.',
      strokes: [
        curve([[0.329, 0.65], [0.393, 0.675], [0.457, 0.66]]),
        curve([[0.277, 0.79], [0.357, 0.82], [0.437, 0.8]]),
      ],
    },
    {
      hint: 'Draw a low hill of sand under the tree',
      part: { vi: 'cát', en: 'sand' },
      strokes: [curve([[0.029, 0.99], [0.343, 0.948], [0.714, 0.99]])],
    },
  ],
}
