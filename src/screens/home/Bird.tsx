import { useEffect, useState } from 'preact/hooks'
import { GUIDE } from '../../drawing/render'

// Until the app is closed. Coming back to this page should be quiet.
let drawn = false

/**
 * The bird of the logo. When the app opens it draws itself the way the person draws here: dots first,
 * then lines of ink. Then it beats its wing once and rests.
 */
export function Bird() {
  const [drawing] = useState(() => !drawn)
  useEffect(() => void (drawn = true), [])

  return (
    <div class="bird-space" aria-hidden="true">
      {/* pathLength lets the styles draw every line from 0 to 1, whatever its real length. */}
      <svg class={drawing ? 'bird drawing' : 'bird'} viewBox="50 104 412 334">
        <g fill={GUIDE}>
          <circle cx="78" cy="412" r="14" />
          <circle cx="116" cy="390" r="17" />
          <circle cx="155" cy="360" r="20" />
        </g>
        <g class="bird-flying">
          <path
            class="bird-body"
            pathLength={1}
            d="M180 302C196 396 398 408 404 246C406 160 302 152 290 220C282 264 236 294 180 302Z"
          />
          <path
            class="bird-wing"
            pathLength={1}
            d="M308 274C298 204 244 150 190 156C152 164 160 206 194 206C180 238 206 260 232 250C234 278 246 300 262 314C290 328 314 306 308 274Z"
          />
          <path class="bird-beak" pathLength={1} d="M414 226L432 239L414 252Z" />
          <path class="bird-eye" pathLength={1} d="M340 222q14 14 28 0" />
        </g>
      </svg>
    </div>
  )
}
