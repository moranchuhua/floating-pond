import { CONFIG, TARGET_POSITION } from './config'
import type { Particle, Petal, Point, Ripple } from './types'

export interface PondScene {
  readonly petals: readonly Readonly<Petal>[]
  readonly ripples: readonly Readonly<Omit<Ripple, 'hit'> & { hit: ReadonlySet<number> }>[]
  readonly particles: readonly Readonly<Particle>[]
  readonly target: Readonly<Point>
  readonly time: number
}

interface SimulationOptions {
  onCollect?: () => void
  initialPetals?: readonly Readonly<Petal>[]
}

export class PondSimulation {
  private petals: Petal[]
  private ripples: Ripple[] = []
  private particles: Particle[] = []
  private target: Point
  private width: number
  private height: number
  private nextPetalId = 0
  private time = 0
  private idle = 0
  private spawn = 0
  private readonly onCollect?: () => void

  constructor(width: number, height: number, options: SimulationOptions = {}) {
    this.width = width
    this.height = height
    this.target = this.createTarget()
    this.onCollect = options.onCollect
    this.petals = options.initialPetals?.map(petal => ({ ...petal })) ?? []
    if (options.initialPetals) {
      for (const petal of this.petals) this.nextPetalId = Math.max(this.nextPetalId, petal.id + 1)
    } else {
      for (let i = 0; i < CONFIG.petals; i++) this.addPetal(true)
    }
  }

  get scene(): PondScene {
    return { petals: this.petals, ripples: this.ripples, particles: this.particles, target: this.target, time: this.time }
  }

  resize(width: number, height: number) {
    if (width <= 0 || height <= 0) return
    const scaleX = width / this.width
    const scaleY = height / this.height
    this.width = width
    this.height = height
    this.target = this.createTarget()
    for (const petal of this.petals) {
      petal.x *= scaleX
      petal.y *= scaleY
      this.contain(petal)
    }
    this.ripples = []
    this.particles = []
  }

  resetIdle() {
    this.idle = 0
  }

  ripple(point: Point, power: number) {
    this.resetIdle()
    this.ripples.push({ ...point, radius: 0, previous: 0, max: CONFIG.rippleRadius * power, power, hit: new Set() })
    if (this.ripples.length > CONFIG.maxRipples) this.ripples.shift()
  }

  update(dt: number, reduced: boolean) {
    this.time += dt
    this.idle += dt
    this.spawn += dt
    for (const ripple of this.ripples) {
      ripple.previous = ripple.radius
      ripple.radius += CONFIG.rippleSpeed * dt
    }

    for (const petal of this.petals) {
      petal.age += dt
      this.applyRipples(petal, dt)
      this.movePetal(petal, dt)
      if (Math.hypot(this.target.x - petal.x, this.target.y - petal.y) < CONFIG.capture) {
        petal.age = -100
        this.onCollect?.()
        this.addParticles(petal, reduced ? 5 : 16)
      }
    }

    this.petals = this.petals.filter(petal => petal.age > -10)
    this.ripples = this.ripples.filter(ripple => ripple.radius < ripple.max)
    for (const particle of this.particles) {
      particle.life -= dt
      particle.x += particle.vx * dt
      particle.y += particle.vy * dt
    }
    this.particles = this.particles.filter(particle => particle.life > 0)
    if (this.particles.length > CONFIG.maxParticles) {
      this.particles.splice(0, this.particles.length - CONFIG.maxParticles)
    }

    if (this.petals.length < CONFIG.petals && this.spawn > CONFIG.respawnAfter) {
      this.addPetal()
      this.spawn = 0
    }
  }

  private createTarget(): Point {
    return { x: this.width * TARGET_POSITION.x, y: this.height * TARGET_POSITION.y }
  }

  private addPetal(initial = false) {
    let x = 0
    let y = 0
    for (let i = 0; i < 30; i++) {
      x = this.width * (0.22 + Math.random() * 0.52)
      y = this.height * (0.24 + Math.random() * 0.5)
      if (Math.hypot(x - this.target.x, y - this.target.y) > 115) break
    }
    this.petals.push({
      id: this.nextPetalId++, x, y, vx: 0, vy: 0,
      angle: Math.random() * Math.PI * 2,
      size: 9 + Math.random() * 4,
      tone: Math.random() > 0.5 ? 1 : 0,
      age: initial ? 2 : 0,
    })
  }

  private contain(petal: Petal) {
    const { width, height } = this
    const nx = (petal.x - width * 0.5) / (width * 0.405)
    const ny = (petal.y - height * 0.51) / (height * 0.365)
    const length = Math.hypot(nx, ny)
    if (length <= 1) return
    petal.x = width * 0.5 + nx / length * width * 0.405
    petal.y = height * 0.51 + ny / length * height * 0.365
    petal.vx *= -0.25
    petal.vy *= -0.25
  }

  private applyRipples(petal: Petal, dt: number) {
    for (const ripple of this.ripples) {
      if (ripple.hit.has(petal.id)) continue
      const dx = petal.x - ripple.x
      const dy = petal.y - ripple.y
      const distance = Math.hypot(dx, dy)
      if (distance > ripple.radius + petal.size || distance < ripple.previous - petal.size - CONFIG.maxSpeed * dt) continue

      ripple.hit.add(petal.id)
      const angle = distance < 1 ? petal.angle : Math.atan2(dy, dx)
      const strength = CONFIG.impulse * ripple.power * (1 - distance / (ripple.max * 1.3))
      petal.vx += Math.cos(angle) * strength
      petal.vy += Math.sin(angle) * strength
    }
  }

  private movePetal(petal: Petal, dt: number) {
    const dx = this.target.x - petal.x
    const dy = this.target.y - petal.y
    const distance = Math.hypot(dx, dy)
    const directionScale = Math.max(1, distance)
    let pull = this.idle > CONFIG.idleAfter ? CONFIG.idlePull : 0
    if (distance < CONFIG.attraction) pull = (1 - distance / CONFIG.attraction) * 72 + 12
    petal.vx += (Math.sin(this.time * 0.25 + petal.id) * CONFIG.current + dx / directionScale * pull) * dt
    petal.vy += (Math.cos(this.time * 0.2 + petal.id) * CONFIG.current * 0.6 + dy / directionScale * pull) * dt

    const damping = Math.exp(-CONFIG.damping * dt)
    petal.vx *= damping
    petal.vy *= damping
    const speed = Math.hypot(petal.vx, petal.vy)
    if (speed > CONFIG.maxSpeed) {
      petal.vx *= CONFIG.maxSpeed / speed
      petal.vy *= CONFIG.maxSpeed / speed
    }
    petal.x += petal.vx * dt
    petal.y += petal.vy * dt
    petal.angle += (petal.vx + petal.vy) * dt * 0.002
    this.contain(petal)
  }

  private addParticles(point: Point, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 8 + Math.random() * 25
      const life = 0.8 + Math.random()
      this.particles.push({
        x: point.x, y: point.y, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 6, life, max: life,
      })
    }
  }
}
