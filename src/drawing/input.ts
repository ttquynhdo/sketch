/**
 * Decides which pointer draws. One pointer draws at a time, and once a pen has been seen, touches
 * no longer draw: they are the hand resting on the screen.
 */
export class PointerFilter {
  private active: { id: number; type: string } | null = null
  private pen: boolean

  constructor(penSeen = false) {
    this.pen = penSeen
  }

  get penSeen(): boolean {
    return this.pen
  }

  /**
   * True when this pointer starts a stroke. A pen takes over from a touch, as the palm often lands first,
   * and from a pen: there is only one, so the lift of the earlier contact was never reported.
   */
  down(e: { pointerId: number; pointerType: string }): boolean {
    const isPen = e.pointerType === 'pen'
    if (isPen) this.pen = true
    if (e.pointerType === 'touch' && this.pen) return false
    // The drawing pointer going down again means its lift was never reported.
    const free = this.active === null || this.active.id === e.pointerId
    if (!free && !(isPen && this.active?.type !== 'mouse')) return false
    this.active = { id: e.pointerId, type: e.pointerType }
    return true
  }

  owns(pointerId: number): boolean {
    return this.active?.id === pointerId
  }

  up(pointerId: number): void {
    if (this.owns(pointerId)) this.active = null
  }
}
