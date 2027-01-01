import { arc, curve, ellipse, line, poly } from '../shapes'
import type { ObjectDef } from '../types'

export const personStanding: ObjectDef = {
  id: 'person-standing',
  name: { vi: 'người', en: 'person' },
  aliases: ['người đứng', 'con người', 'bạn nhỏ', 'người vẫy tay', 'bé gái', 'cô bé', 'human', 'standing person', 'people', 'girl', 'child', 'kid'],
  category: 'living',
  aspect: 0.6,
  steps: [
    {
      hint: 'Lightly draw a line straight down',
      why: 'This line helps the person stand up straight.',
      strokes: [line([0.45, 0.06], [0.45, 0.98], { construction: true })],
    },
    {
      hint: 'Draw a round head at the top of the line',
      part: { vi: 'đầu', en: 'head' },
      strokes: [ellipse(0.45, 0.175, 0.192, 0.12)],
    },
    {
      hint: 'Draw the hair down to each side, then a round bun on top',
      part: { vi: 'tóc', en: 'hair' },
      strokes: [
        curve([[0.5, 0.059], [0.417, 0.13], [0.262, 0.155]]),
        curve([[0.5, 0.059], [0.542, 0.12], [0.638, 0.155]]),
        curve([[0.392, 0.06], [0.375, 0.02], [0.45, 0.006], [0.525, 0.02], [0.508, 0.06]]),
      ],
    },
    {
      hint: 'Draw the body as a long shirt, wider at the bottom',
      part: { vi: 'thân', en: 'body' },
      why: 'The shirt is only a little longer than the head, so the person looks like a child.',
      strokes: [
        curve([[0.383, 0.287], [0.308, 0.33], [0.292, 0.45], [0.258, 0.61]]),
        curve([[0.517, 0.287], [0.592, 0.33], [0.608, 0.45], [0.642, 0.61]]),
        curve([[0.258, 0.61], [0.45, 0.63], [0.642, 0.61]]),
      ],
    },
    {
      hint: 'Draw one arm down, and one arm up to wave hello',
      part: { vi: 'tay', en: 'arm' },
      strokes: [
        curve([[0.317, 0.32], [0.15, 0.51], [0.175, 0.56], [0.242, 0.54], [0.293, 0.44]]),
        curve([[0.583, 0.32], [0.733, 0.29], [0.833, 0.16], [0.933, 0.18], [0.607, 0.43]]),
      ],
    },
    {
      hint: 'Draw two legs, like long tubes',
      part: { vi: 'chân', en: 'leg' },
      strokes: [
        poly([[0.3, 0.617], [0.308, 0.91], [0.417, 0.91], [0.45, 0.69]]),
        poly([[0.6, 0.617], [0.592, 0.91], [0.483, 0.91], [0.45, 0.69]]),
      ],
    },
    {
      hint: 'Draw two round shoes that point out to the sides',
      part: { vi: 'giày', en: 'shoe' },
      strokes: [
        curve([[0.308, 0.91], [0.2, 0.955], [0.233, 0.99], [0.4, 0.99], [0.417, 0.91]]),
        curve([[0.592, 0.91], [0.7, 0.955], [0.667, 0.99], [0.5, 0.99], [0.483, 0.91]]),
      ],
    },
    {
      hint: 'Draw two curved eyes and a smile',
      part: { vi: 'nụ cười', en: 'smile' },
      strokes: [
        curve([[0.34, 0.2], [0.375, 0.18], [0.41, 0.2]]),
        curve([[0.49, 0.2], [0.525, 0.18], [0.56, 0.2]]),
        arc(0.45, 0.215, 0.067, 0.03, 160, 20),
      ],
    },
  ],
}
