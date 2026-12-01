import { DEFAULT_VOLUME } from './config'

const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25]
const HARMONICS = [[1, 0.65], [2, 0.16], [3, 0.04]] as const

export class PondAudio {
  private output?: { context: AudioContext; master: GainNode }
  private enabled = false
  private volume = DEFAULT_VOLUME
  private hidden = document.hidden
  private note = 0

  async configure(enabled: boolean, volume: number, gesture = false) {
    this.enabled = enabled
    this.volume = volume
    try {
      if (!this.output && enabled && gesture) {
        const context = new AudioContext()
        const master = context.createGain()
        master.connect(context.destination)
        this.output = { context, master }
      }

      if (!this.output) return
      const { context, master } = this.output
      master.gain.setTargetAtTime(enabled ? volume * 0.3 : 0, context.currentTime, 0.08)
      await this.syncPlayback(gesture)
    } catch {
      // Audio support is optional.
    }
  }

  visibility(hidden: boolean) {
    this.hidden = hidden
    return this.syncPlayback(true)
  }

  private async syncPlayback(allowResume: boolean) {
    const context = this.output?.context
    if (!context) return
    try {
      if (!this.enabled || this.hidden) await context.suspend()
      else if (allowResume) await context.resume()
    } catch {
      // Browsers can require a fresh gesture after a visibility change.
    }
  }

  play(collected = false) {
    if (!this.output || !this.enabled || this.hidden || !this.volume) return
    const { context, master } = this.output
    if (context.state !== 'running') return

    const frequency = collected ? NOTES[this.note++ % NOTES.length]! : 174.61
    for (const [multiple, level] of HARMONICS) {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      const now = context.currentTime
      oscillator.frequency.value = frequency * multiple
      envelope.gain.setValueAtTime(0, now)
      envelope.gain.linearRampToValueAtTime(level * (collected ? 0.6 : 0.12), now + 0.018)
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 2.5)
      oscillator.connect(envelope)
      envelope.connect(master)
      oscillator.start()
      oscillator.stop(now + 2.6)
      oscillator.onended = () => {
        oscillator.disconnect()
        envelope.disconnect()
      }
    }
  }
}
