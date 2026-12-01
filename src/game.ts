import { CONFIG } from './config'
import { Renderer } from './renderer'
import { PondInput } from './input'
import { PondSimulation } from './simulation'
import type { Save } from './types'
import type { PondAudio } from './audio'

export class PondGame {
  private readonly canvas: HTMLCanvasElement
  private readonly save: Save
  private readonly audio: PondAudio
  private readonly collect: () => void
  private readonly renderer: Renderer
  private readonly input: PondInput
  private simulation?: PondSimulation
  private frame?: number
  private lastTime?: number
  private hasSize = false

  constructor(
    canvas: HTMLCanvasElement,
    save: Save,
    audio: PondAudio,
    collect: () => void,
    interact: () => void,
  ) {
    this.canvas = canvas
    this.save = save
    this.audio = audio
    this.collect = collect
    this.renderer = new Renderer(canvas)
    this.input = new PondInput(canvas, () => {
      this.simulation?.resetIdle()
      interact()
    }, (point, power) => {
      if (!this.hasSize || document.hidden) return
      this.simulation?.ripple(point, power)
      this.audio.play()
    })

    document.addEventListener('pointerdown', () => this.simulation?.resetIdle())
    document.addEventListener('visibilitychange', this.onVisibilityChange)
    new ResizeObserver(this.resize).observe(canvas)
    this.resize()
  }

  get scene() {
    return this.simulation?.scene
  }

  private resize = () => {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    if (width === 0 || height === 0) {
      this.hasSize = false
      this.input.cancel()
      this.stop()
      return
    }

    this.hasSize = true
    const dpr = Math.min(devicePixelRatio || 1, CONFIG.maxDpr)
    const sizeChanged = width !== this.renderer.width || height !== this.renderer.height
    if (!this.simulation) {
      this.simulation = new PondSimulation(width, height, {
        onCollect: () => {
          this.collect()
          this.audio.play(true)
        },
      })
    } else if (sizeChanged) {
      this.input.cancel()
      this.simulation.resize(width, height)
    }
    this.renderer.resize(width, height, dpr)
    this.scheduleFrame()
  }

  private onVisibilityChange = () => {
    this.input.cancel()
    void this.audio.visibility(document.hidden)
    if (document.hidden) this.stop()
    else this.resize()
  }

  private stop() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.lastTime = undefined
  }

  private scheduleFrame() {
    if (this.frame === undefined && this.hasSize && !document.hidden) {
      this.frame = requestAnimationFrame(this.loop)
    }
  }

  private loop = (now: number) => {
    this.frame = undefined
    if (!this.hasSize || document.hidden || !this.simulation) return
    // A display change can update DPR without changing the canvas's CSS size.
    const dpr = Math.min(devicePixelRatio || 1, CONFIG.maxDpr)
    if (dpr !== this.renderer.dpr) this.renderer.resize(this.renderer.width, this.renderer.height, dpr)

    const dt = this.lastTime === undefined ? 0 : Math.min(CONFIG.maxDelta, (now - this.lastTime) / 1000)
    this.lastTime = now
    this.simulation.update(dt, this.save.reduced)
    this.renderer.draw(this.simulation.scene, this.save, this.input.preview(now))
    this.scheduleFrame()
  }
}
