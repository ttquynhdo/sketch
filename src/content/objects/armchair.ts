import { curve, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const armchair: ObjectDef = {
  id: 'armchair',
  name: { vi: 'ghế bành', en: 'armchair' },
  aliases: ['ghế', 'cái ghế', 'chiếc ghế', 'ghế sô pha', 'ghế đọc sách', 'ghế sofa đơn', 'ghế bọc nệm', 'chair', 'reading chair', 'easy chair'],
  category: 'home',
  aspect: 1.05,
  steps: [
    {
      hint: 'Lightly draw a big rectangle, a little wider than it is tall',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'Forget the round corners. Without its legs, the chair fits in one box.',
      strokes: [poly([[0.012, 0.03], [0.988, 0.03], [0.988, 0.87], [0.012, 0.87], [0.012, 0.03]], { construction: true })],
    },
    {
      hint: 'Lightly draw a tall rectangle on each side for the arms',
      part: { vi: 'hình chữ nhật', en: 'rectangle' },
      why: 'An armchair is like a few boxes put together.',
      strokes: [
        poly([[0.012, 0.415], [0.222, 0.415], [0.222, 0.87], [0.012, 0.87], [0.012, 0.415]], { construction: true }),
        poly([[0.778, 0.415], [0.988, 0.415], [0.988, 0.87], [0.778, 0.87], [0.778, 0.415]], { construction: true }),
      ],
    },
    {
      hint: 'Draw two arms, each with a round top',
      part: { vi: 'tay ghế', en: 'arm' },
      why: 'The arms are in front, so it is easier to draw them before the back.',
      strokes: [
        curve([[0.012, 0.87], [0.012, 0.52], [0.045, 0.44], [0.115, 0.415], [0.185, 0.44], [0.222, 0.52], [0.222, 0.87]]),
        curve([[0.988, 0.87], [0.988, 0.52], [0.955, 0.44], [0.885, 0.415], [0.815, 0.44], [0.778, 0.52], [0.778, 0.87]]),
      ],
    },
    {
      hint: 'Draw a tall, round back from one arm to the other',
      part: { vi: 'lưng ghế', en: 'back' },
      strokes: [curve([[0.165, 0.429], [0.15, 0.21], [0.25, 0.07], [0.5, 0.03], [0.75, 0.07], [0.85, 0.21], [0.835, 0.429]])],
    },
    {
      hint: 'Draw a soft cushion with two long curves between the arms',
      part: { vi: 'đệm ngồi', en: 'cushion' },
      why: 'The curves bend out a little, so the cushion looks full and soft.',
      strokes: [
        curve([[0.228, 0.57], [0.5, 0.54], [0.772, 0.57]]),
        curve([[0.228, 0.7], [0.5, 0.73], [0.772, 0.7]]),
      ],
    },
    {
      hint: 'Join the arms with one long line at the bottom',
      strokes: [line([0.012, 0.87], [0.988, 0.87])],
    },
    {
      hint: 'Draw two short legs, a little narrower at the floor',
      part: { vi: 'chân ghế', en: 'leg' },
      strokes: [
        poly([[0.08, 0.87], [0.1, 0.99], [0.15, 0.99], [0.17, 0.87]]),
        poly([[0.92, 0.87], [0.9, 0.99], [0.85, 0.99], [0.83, 0.87]]),
      ],
    },
    {
      hint: 'Put an open book on the cushion: a short line, then a page on each side',
      part: { vi: 'quyển sách', en: 'book' },
      strokes: [
        line([0.5, 0.36], [0.5, 0.54]),
        poly([[0.5, 0.36], [0.34, 0.32], [0.34, 0.5], [0.5, 0.54]]),
        poly([[0.5, 0.36], [0.66, 0.32], [0.66, 0.5], [0.5, 0.54]]),
      ],
    },
  ],
}
