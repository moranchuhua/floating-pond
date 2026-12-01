export interface Point {
  x: number
  y: number
}

export interface Petal extends Point {
  id: number
  vx: number
  vy: number
  angle: number
  size: number
  tone: number
  age: number
}

export interface Ripple extends Point {
  radius: number
  previous: number
  max: number
  power: number
  hit: Set<number>
}

export interface Particle extends Point {
  vx: number
  vy: number
  life: number
  max: number
}

export interface Save {
  version: 1
  total: number
  unlocked: number[]
  enabled: number[]
  sound: boolean
  volume: number
  reduced: boolean
}
