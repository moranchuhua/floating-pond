export const CONFIG = {
  petals: 8,
  maxSpeed: 72,
  damping: 1.25,
  current: 4.5,
  rippleSpeed: 165,
  rippleRadius: 190,
  impulse: 58,
  maxRipples: 12,
  attraction: 105,
  capture: 23,
  idleAfter: 15,
  idlePull: 17,
  maxParticles: 80,
  respawnAfter: 1.5,
  maxDpr: 2,
  maxDelta: 0.033,
  chargeDurationMs: 1100,
  chargeBoost: 0.65,
}
export const PETALS_PER_DECORATION = 5
export const DEFAULT_VOLUME = 0.35
export const TARGET_POSITION = { x: 0.64, y: 0.46 } as const

// These IDs are persisted in version 1 saves.
export const DECORATION_ID = {
  lotus: 0,
  grass: 1,
  stone: 2,
  duckweed: 3,
  koi: 4,
  fireflies: 5,
} as const

export const DECORATIONS = [
  { id: DECORATION_ID.lotus, name: '初夏荷花', icon: 'lotus' },
  { id: DECORATION_ID.grass, name: '岸边水草', icon: 'grass' },
  { id: DECORATION_ID.stone, name: '叠叠青石', icon: 'stone' },
  { id: DECORATION_ID.duckweed, name: '浮萍点点', icon: 'leaf' },
  { id: DECORATION_ID.koi, name: '一尾锦鲤', icon: 'fish' },
  { id: DECORATION_ID.fireflies, name: '萤火微光', icon: 'spark' },
] as const

export function unlockedDecorationCount(total: number) {
  return Math.min(DECORATIONS.length, Math.floor(total / PETALS_PER_DECORATION))
}
