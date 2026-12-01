import { CONFIG } from './config'
import type { Point } from './types'

export interface ChargePreview {
  readonly point: Readonly<Point>
  readonly progress: number
}

export class PondInput {
  private readonly canvas: HTMLCanvasElement
  private held?: { id: number; start: number; point: Point }

  constructor(
    canvas: HTMLCanvasElement,
    interact: () => void,
    release: (point: Point, power: number) => void,
  ) {
    this.canvas = canvas
    canvas.addEventListener('pointerdown', event => {
      if (this.held || (event.pointerType === 'mouse' && event.button !== 0)) return
      event.preventDefault()
      interact()
      const rect = canvas.getBoundingClientRect()
      canvas.setPointerCapture(event.pointerId)
      this.held = {
        id: event.pointerId,
        start: performance.now(),
        point: { x: event.clientX - rect.left, y: event.clientY - rect.top },
      }
    })
    canvas.addEventListener('pointerup', event => {
      if (this.held?.id !== event.pointerId) return
      const { point, progress } = this.preview(performance.now())!
      this.cancel()
      release(point, 1 + progress * CONFIG.chargeBoost)
    })
    const cancelPointer = (event: PointerEvent) => {
      if (this.held?.id === event.pointerId) this.cancel()
    }
    canvas.addEventListener('pointercancel', cancelPointer)
    canvas.addEventListener('lostpointercapture', cancelPointer)
    window.addEventListener('blur', () => this.cancel())
    canvas.addEventListener('contextmenu', event => event.preventDefault())
    canvas.addEventListener('keydown', event => {
      if (event.code !== 'Space' && event.code !== 'Enter') return
      event.preventDefault()
      if (event.repeat) return
      interact()
      release({ x: canvas.clientWidth * 0.43, y: canvas.clientHeight * 0.53 }, 1)
    })
  }

  preview(now: number): ChargePreview | undefined {
    if (!this.held) return
    const progress = Math.max(0, Math.min(1, (now - this.held.start) / CONFIG.chargeDurationMs))
    return { point: this.held.point, progress }
  }

  cancel() {
    if (!this.held) return
    const { id } = this.held
    this.held = undefined
    if (this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
  }
}
