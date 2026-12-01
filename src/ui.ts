import { CONFIG, DECORATIONS, PETALS_PER_DECORATION, TARGET_POSITION, unlockedDecorationCount } from './config'
import type { Save } from './types'
import { saveProgress } from './storage'
import type { PondAudio } from './audio'

const paths = {
  lotus: '<path d="M24 39C8 36 7 24 8 21c10 0 16 6 16 18Zm0 0C40 36 41 24 40 21c-10 0-16 6-16 18Z"/><path d="M24 37C12 27 18 15 24 9c6 6 12 18 0 28Z"/>',
  grass: '<path d="M24 40V14m0 26C20 20 14 15 10 13m14 27c4-20 10-25 14-27M23 38C15 33 10 24 9 23m16 15c8-5 13-14 14-15"/>',
  stone: '<path d="M8 31c0-8 9-12 17-11s15 6 15 12c0 8-33 9-32-1Z"/><path d="M17 20c0-5 6-9 12-8s11 5 10 12M13 30c4-4 10-5 15-4"/>',
  leaf: '<path d="M10 28c-2-11 11-19 23-16 10 14-1 29-14 24l7-10Z"/><path d="m12 20 11 4m-4-10 7 8"/>',
  fish: '<path d="M11 25c8-16 20-16 25-1-5 14-17 15-25 1Zm0 0-7-8v16Z"/><path d="m24 15 4-5 3 7m-7 17 4 5 3-8"/><circle cx="31" cy="23" r="1"/>',
  spark: '<path d="m24 7 4 13 13 4-13 4-4 13-4-13-13-4 13-4Z"/><path d="m38 7 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>',
  sound: '<path d="m9 19 7 0 9-7v24l-9-7H9Z"/><path d="M31 17c5 4 5 10 0 14m5-19c9 7 9 17 0 24"/>',
  mute: '<path d="m9 19 7 0 9-7v24l-9-7H9Z"/><path d="m32 19 9 10m0-10-9 10"/>',
  settings: '<circle cx="24" cy="24" r="6"/><path d="m20 9 8 0 1 5 4 2 5-1 4 7-4 4-1 4 1 5-7 4-4-4-5-1-5 1-4-7 4-4 1-4-1-5 7-4Z"/>',
} as const

type Icon = keyof typeof paths

function renderIcon(svg: SVGElement, name: Icon) {
  svg.setAttribute('viewBox', '0 0 48 48')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.6')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = paths[name]
}

function readControls(root: HTMLElement) {
  const get = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  return {
    sound: get<HTMLButtonElement>('#sound'),
    soundIcon: get<SVGElement>('#sound svg'),
    soundCheck: get<HTMLInputElement>('#sound-check'),
    volume: get<HTMLInputElement>('#volume'),
    volumeOutput: get('#volume-output'),
    reduced: get<HTMLInputElement>('#reduced'),
    settings: get('#settings'),
    settingsButton: get<HTMLButtonElement>('#settings-button'),
    settingsClose: get<HTMLButtonElement>('#settings-close'),
    decorations: get('#decorations'),
    decorToggle: get<HTMLButtonElement>('#decor-toggle'),
    decorClose: get<HTMLButtonElement>('#decor-close'),
    decorList: get('#decor-list'),
    decorationThreshold: get('#decoration-threshold'),
    unlockCount: get('.unlock-count'),
    intro: get('#intro'),
    pondWrap: get('.pond-wrap'),
    toast: get('#toast'),
    sessionCount: get('#session-count'),
    progressTitle: get('#progress-title'),
    progressSubtitle: get('#progress-subtitle'),
  }
}

type Decoration = typeof DECORATIONS[number]

export class PondUI {
  private readonly save: Save
  private readonly audio: PondAudio
  private readonly controls: ReturnType<typeof readControls>
  private readonly cards: ReturnType<PondUI['createCard']>[]
  private session = 0
  private toastTimer = 0

  constructor(root: HTMLElement, save: Save, audio: PondAudio) {
    this.save = save
    this.audio = audio
    const controls = this.controls = readControls(root)

    for (const svg of root.querySelectorAll<SVGElement>('svg[data-icon]')) {
      renderIcon(svg, svg.dataset.icon as Icon)
    }
    this.cards = DECORATIONS.map((decoration, index) => this.createCard(decoration, index))
    controls.decorList.append(...this.cards.map(card => card.button))
    controls.decorationThreshold.textContent = String(PETALS_PER_DECORATION)
    controls.pondWrap.style.setProperty('--target-x', `${TARGET_POSITION.x * 100}%`)
    controls.pondWrap.style.setProperty('--target-y', `${TARGET_POSITION.y * 100}%`)
    controls.pondWrap.style.setProperty('--target-radius', `${CONFIG.capture}px`)
    this.renderProgress()
    this.renderDecorations()
    this.renderSound()
    this.renderVolume()
    this.renderMotion()
    void audio.configure(save.sound, save.volume)

    controls.sound.addEventListener('click', () => this.setSound(!save.sound))
    controls.soundCheck.addEventListener('change', () => this.setSound(controls.soundCheck.checked))
    controls.volume.addEventListener('input', () => {
      save.volume = Number(controls.volume.value) / 100
      saveProgress(save)
      void audio.configure(save.sound, save.volume, true)
      this.renderVolume()
    })
    controls.reduced.addEventListener('change', () => {
      save.reduced = controls.reduced.checked
      saveProgress(save)
      this.renderMotion()
    })
    controls.settingsButton.addEventListener('click', () => this.toggleSettings())
    controls.settingsClose.addEventListener('click', () => this.toggleSettings(false))
    controls.decorToggle.addEventListener('click', () => this.toggleDecorations())
    controls.decorClose.addEventListener('click', () => {
      this.toggleDecorations(false)
      controls.decorToggle.focus()
    })

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return
      this.toggleSettings(false)
      this.toggleDecorations(false)
    })
    document.addEventListener('pointerdown', event => {
      if (event.target instanceof Element && !event.target.closest('#settings, #settings-button')) {
        this.toggleSettings(false)
      }
    })
  }

  interact() {
    this.controls.intro.classList.add('gone')
    void this.audio.configure(this.save.sound, this.save.volume, true)
  }

  collect() {
    this.session++
    this.save.total = Math.min(Number.MAX_SAFE_INTEGER, this.save.total + 1)
    const count = unlockedDecorationCount(this.save.total)
    if (count > this.save.unlocked.length) {
      const newlyUnlocked = DECORATIONS.slice(this.save.unlocked.length, count)
      for (const decoration of newlyUnlocked) {
        this.save.unlocked.push(decoration.id)
        this.save.enabled.push(decoration.id)
      }
      this.showUnlock(newlyUnlocked.at(-1)!)
      this.renderDecorations()
    }
    saveProgress(this.save)
    this.renderProgress()
  }

  private setSound(enabled: boolean) {
    this.save.sound = enabled
    void this.audio.configure(enabled, this.save.volume, true).then(() => {
      if (enabled && this.save.sound) this.audio.play(true)
    })
    saveProgress(this.save)
    this.renderSound()
  }

  private showUnlock(decoration: Decoration) {
    const { toast } = this.controls
    toast.textContent = `新风景 · ${decoration.name}已来到小池`
    toast.classList.add('show')
    clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => toast.classList.remove('show'), 4600)
  }

  private renderProgress() {
    const { sessionCount, progressTitle, progressSubtitle, unlockCount } = this.controls
    const next = DECORATIONS[this.save.unlocked.length]
    sessionCount.textContent = String(this.session)
    progressTitle.textContent = next
      ? `再拾 ${PETALS_PER_DECORATION - this.save.total % PETALS_PER_DECORATION} 片，遇见${next.name}`
      : '六种风景，都已与你相遇'
    progressSubtitle.textContent = `已拾起 ${this.save.total} 片温柔时光`
    unlockCount.textContent = `${this.save.unlocked.length} / ${DECORATIONS.length}`
  }

  private createCard(decoration: Decoration, index: number) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'decor-card'
    button.dataset.decor = String(decoration.id)
    const art = document.createElement('span')
    art.className = 'decor-art'
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    renderIcon(svg, decoration.icon)
    art.append(svg)
    const name = document.createElement('span')
    name.textContent = decoration.name
    const status = document.createElement('small')
    button.append(art, name, status)
    const required = (index + 1) * PETALS_PER_DECORATION

    button.addEventListener('click', () => {
      const { id } = decoration
      this.save.enabled = this.save.enabled.includes(id)
        ? this.save.enabled.filter(enabledId => enabledId !== id)
        : [...this.save.enabled, id]
      saveProgress(this.save)
      this.renderDecorations()
      button.focus()
    })
    return { decoration, button, status, required }
  }

  private renderDecorations() {
    for (const { decoration, button, status, required } of this.cards) {
      const unlocked = this.save.unlocked.includes(decoration.id)
      const enabled = this.save.enabled.includes(decoration.id)
      button.disabled = !unlocked
      button.classList.toggle('active', enabled)
      button.setAttribute('aria-label', unlocked ? decoration.name : `${decoration.name}，累计收集 ${required} 片后解锁`)
      if (unlocked) {
        button.setAttribute('aria-pressed', String(enabled))
        status.textContent = enabled ? '已放入小池 · ✓' : '轻点放入'
      } else {
        button.removeAttribute('aria-pressed')
        status.textContent = `${required} 片解锁`
      }
    }
  }

  private renderSound() {
    const { sound, soundIcon, soundCheck } = this.controls
    const { sound: enabled } = this.save
    const label = enabled ? '关闭声音' : '开启声音'
    renderIcon(soundIcon, enabled ? 'sound' : 'mute')
    sound.setAttribute('aria-label', label)
    sound.setAttribute('aria-pressed', String(enabled))
    sound.title = label
    soundCheck.checked = enabled
  }

  private renderVolume() {
    const percent = Math.round(this.save.volume * 100)
    this.controls.volume.value = String(percent)
    this.controls.volumeOutput.textContent = `${percent}%`
  }

  private renderMotion() {
    this.controls.reduced.checked = this.save.reduced
    document.documentElement.classList.toggle('reduced-motion', this.save.reduced)
  }

  private toggleSettings(open = this.controls.settings.hidden) {
    const { settings, settingsButton, settingsClose } = this.controls
    const restoreFocus = !settings.hidden && settings.contains(document.activeElement)
    settings.hidden = !open
    settingsButton.setAttribute('aria-expanded', String(open))
    if (open) settingsClose.focus()
    else if (restoreFocus) settingsButton.focus()
  }

  private toggleDecorations(open = this.controls.decorations.hidden) {
    this.controls.decorations.hidden = !open
    this.controls.decorToggle.setAttribute('aria-expanded', String(open))
  }
}
