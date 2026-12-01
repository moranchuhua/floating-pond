import { DECORATIONS, DEFAULT_VOLUME, unlockedDecorationCount } from './config'
import type { Save } from './types'

export const SAVE_KEY = 'floating-pond-v1'

export function loadSave(): Save {
  const defaults: Save = {
    version: 1,
    total: 0,
    unlocked: [],
    enabled: [],
    sound: false,
    volume: DEFAULT_VOLUME,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }

  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')
    if (typeof parsed !== 'object' || parsed === null) return defaults
    const { version, total, enabled, sound, volume, reduced } = parsed as Partial<Record<keyof Save, unknown>>
    if (version !== defaults.version) return defaults

    const validTotal = typeof total === 'number' && Number.isSafeInteger(total) && total >= 0 ? total : 0
    const unlocked = DECORATIONS.slice(0, unlockedDecorationCount(validTotal)).map(decoration => decoration.id)
    return {
      version,
      total: validTotal,
      unlocked,
      enabled: Array.isArray(enabled) ? unlocked.filter(id => enabled.includes(id)) : [...unlocked],
      sound: sound === true,
      volume: typeof volume === 'number' && Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : defaults.volume,
      reduced: typeof reduced === 'boolean' ? reduced : defaults.reduced,
    }
  } catch {
    return defaults
  }
}

export function saveProgress(save: Save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
  } catch {
    // Play continues in memory if storage is unavailable.
  }
}
