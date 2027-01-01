import type { Stroke } from './types'

type ShapeOptions = { construction?: boolean }
type XY = [number, number]

function stroke(pts: XY[], smooth: boolean, o?: ShapeOptions): Stroke {
  const s: Stroke = { pts: pts.map(([x, y]) => ({ x, y })), smooth }
  if (o?.construction) s.construction = true
  return s
}

// Angles are in degrees, as on a canvas: 0 is to the right, 90 is downwards.
function around(cx: number, cy: number, rx: number, ry: number, deg: number): XY {
  const rad = (deg * Math.PI) / 180
  return [cx + rx * Math.cos(rad), cy + ry * Math.sin(rad)]
}

export function line(a: XY, b: XY, o?: ShapeOptions): Stroke {
  return stroke([a, b], false, o)
}

export function poly(pts: XY[], o?: ShapeOptions): Stroke {
  return stroke(pts, false, o)
}

// Sharp corners belong in poly: curve bulges at them.
export function curve(pts: XY[], o?: ShapeOptions): Stroke {
  return stroke(pts, true, o)
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, o?: ShapeOptions): Stroke {
  // Close enough together to keep the ends of a flat ellipse round.
  const pts = Array.from({ length: 36 }, (_, i) => around(cx, cy, rx, ry, i * 10))
  // The very same point: computed again, floating point would leave a tiny gap.
  pts.push(pts[0])
  return stroke(pts, true, o)
}

export function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fromDeg: number,
  toDeg: number,
  o?: ShapeOptions,
): Stroke {
  // At most 45 degrees between points keeps the smoothed curve close to the true arc.
  const segments = Math.max(2, Math.ceil(Math.abs(toDeg - fromDeg) / 45))
  const pts = Array.from({ length: segments + 1 }, (_, i) =>
    around(cx, cy, rx, ry, fromDeg + ((toDeg - fromDeg) * i) / segments),
  )
  return stroke(pts, true, o)
}

/**
 * A closed shape with straight sides and round corners, through the corner points given. `rx` and `ry` are
 * the size of a corner. It is smooth, because it has no corners to stop at. It starts at the first point,
 * which may also lie along a side: the hint dots are spread evenly from there.
 */
export function rounded(pts: XY[], rx: number, ry: number): Stroke {
  const corner = (at: XY, before: XY, after: XY): XY[] => {
    const towards = (to: XY): XY => [
      at[0] + Math.sign(to[0] - at[0]) * Math.min(rx, Math.abs(to[0] - at[0])),
      at[1] + Math.sign(to[1] - at[1]) * Math.min(ry, Math.abs(to[1] - at[1])),
    ]
    const [a, b] = [towards(before), towards(after)]
    return Array.from({ length: 9 }, (_, k): XY => {
      const t = k / 8
      const mix = (n: 0 | 1) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * at[n] + t ** 2 * b[n]
      return [mix(0), mix(1)]
    })
  }
  const [first, ...others] = pts.map((at, i) =>
    corner(at, pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]),
  )
  return stroke([...first.slice(4), ...others.flat(), ...first.slice(0, 5)], true)
}
