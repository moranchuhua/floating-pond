import { DECORATION_ID } from './config'
import type { ChargePreview } from './input'
import type { PondScene } from './simulation'
import type { Point } from './types'

const TAU = Math.PI * 2

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(1, 0.76)
  ctx.shadowColor = '#315c5930'
  ctx.shadowBlur = 13
  ctx.shadowOffsetY = 9
  const gradient = ctx.createRadialGradient(-size * 0.3, -size * 0.4, 0, 0, 0, size)
  gradient.addColorStop(0, '#a8b99a')
  gradient.addColorStop(0.6, '#86a38a')
  gradient.addColorStop(1, '#6e9381')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, size, 0.18, TAU - 0.15)
  ctx.closePath()
  ctx.fill()

  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = '#d7ddbc50'
  ctx.lineWidth = 0.8
  for (let i = 0; i < 11; i++) {
    const a = 0.45 + i * 0.51
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(
      Math.cos(a + 0.12) * size * 0.5, Math.sin(a + 0.12) * size * 0.5,
      Math.cos(a) * size * 0.92, Math.sin(a) * size * 0.92,
    )
    ctx.stroke()
  }
  ctx.restore()
}

function drawLotus(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  // The gradient rotates together with each petal.
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 7; i++) {
      ctx.save()
      ctx.rotate(i * TAU / 7 + ring * 0.4)
      const gradient = ctx.createLinearGradient(0, 0, 0, -size)
      gradient.addColorStop(0, '#f1dcd1')
      gradient.addColorStop(0.6, '#e7bdb9')
      gradient.addColorStop(1, '#d49da7')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.moveTo(0, 3)
      ctx.bezierCurveTo(-size * 0.55, -size * 0.3, -size * 0.25, -size * 0.8, 0, -size * (ring ? 0.7 : 1))
      ctx.bezierCurveTo(size * 0.4, -size * 0.6, size * 0.5, -size * 0.15, 0, 3)
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.fillStyle = '#e8d8a1'
  ctx.beginPath()
  ctx.ellipse(0, 0, size * 0.15, size * 0.12, 0, 0, TAU)
  ctx.fill()
  ctx.restore()
}

function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.shadowColor = '#4a605325'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 6
  const gradient = ctx.createLinearGradient(0, -size, 0, size)
  gradient.addColorStop(0, '#c4c7b7')
  gradient.addColorStop(0.5, '#acb5a8')
  gradient.addColorStop(1, '#8e9e93')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.ellipse(0, 0, size, size * 0.62, 0, 0, TAU)
  ctx.fill()
  ctx.restore()
}

function drawGrass(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, time: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  for (let i = 0; i < 9; i++) {
    const angle = (i - 4) * 0.19
    const length = size * (0.65 + (i % 3) * 0.16)
    const tip = Math.sin(angle) * length
    ctx.strokeStyle = i % 2 ? '#7c9987' : '#a0b399'
    ctx.lineWidth = 1.4 + i % 3
    ctx.beginPath()
    ctx.moveTo(i - 4, 0)
    ctx.quadraticCurveTo(tip * 0.5, -length * 0.6, tip + Math.sin(time + i) * 3, -length)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBackground(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = '#f5f3eb'
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(width * 0.5, height * 0.51)
  ctx.scale(width * 0.485, height * 0.46)

  const water = ctx.createRadialGradient(-0.4, -0.5, 0, 0.1, 0.2, 1.3)
  water.addColorStop(0, '#d8e7db')
  water.addColorStop(0.38, '#b9d4ce')
  water.addColorStop(0.75, '#a1c7c4')
  water.addColorStop(1, '#85b3b2')
  ctx.shadowColor = '#78988c28'
  ctx.shadowBlur = 0.035
  ctx.fillStyle = water
  ctx.beginPath()
  ctx.moveTo(-0.98, -0.08)
  ctx.bezierCurveTo(-1.08, -0.66, -0.65, -1.02, -0.17, -0.95)
  ctx.bezierCurveTo(0.34, -1.08, 0.96, -0.85, 0.98, -0.22)
  ctx.bezierCurveTo(1.13, 0.3, 0.76, 0.98, 0.22, 0.96)
  ctx.bezierCurveTo(-0.32, 1.13, -1.02, 0.71, -0.98, -0.08)
  ctx.closePath()
  ctx.fill()
  ctx.clip()

  // Keep the speckles in the same positions when the background is rebuilt.
  let seed = 97
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 2700; i++) {
    ctx.fillStyle = i % 2 ? '#fff9e70b' : '#3e777507'
    ctx.beginPath()
    ctx.ellipse(random() * 2 - 1, random() * 2 - 1, 0.001 + random() * 0.005, 0.001 + random() * 0.004, 0, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

function drawReflections(ctx: CanvasRenderingContext2D, width: number, height: number, scale: number, time: number) {
  ctx.lineWidth = 1
  ctx.strokeStyle = '#f8fff32b'
  for (let i = 0; i < 26; i++) {
    const x = width * (0.15 + ((i * 0.173) % 0.7)) + Math.sin(time * 0.22 + i) * 5
    const y = height * (0.15 + ((i * 0.137) % 0.68))
    ctx.beginPath()
    ctx.ellipse(x, y, (18 + i % 4 * 12) * scale, 3 * scale, -0.12, 0.1, 2.5)
    ctx.stroke()
  }
}

function drawKoi(ctx: CanvasRenderingContext2D, width: number, height: number, scale: number, time: number) {
  const sway = Math.sin(time * 0.14)
  ctx.save()
  ctx.translate(width * 0.34 + sway * 35 * scale, height * 0.72)
  ctx.rotate(sway * 0.4)
  ctx.globalAlpha = 0.42
  ctx.fillStyle = '#cfaa89'
  ctx.beginPath()
  ctx.ellipse(0, 0, 27 * scale, 9 * scale, 0, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-23 * scale, 0)
  ctx.lineTo(-40 * scale, -10 * scale)
  ctx.lineTo(-37 * scale, 12 * scale)
  ctx.fill()
  ctx.restore()
}

function drawShore(
  ctx: CanvasRenderingContext2D, width: number, height: number, scale: number, time: number, enabled: readonly number[],
) {
  drawStone(ctx, width * 0.10, height * 0.76, 42 * scale, 0.4)
  drawStone(ctx, width * 0.14, height * 0.82, 28 * scale, -0.2)
  drawStone(ctx, width * 0.08, height * 0.82, 21 * scale, -0.3)
  drawGrass(ctx, width * 0.12, height * 0.78, 100 * scale, time * 0.4)
  drawGrass(ctx, width * 0.92, height * 0.29, 95 * scale, time * 0.4)
  if (enabled.includes(DECORATION_ID.grass)) {
    drawGrass(ctx, width * 0.82, height * 0.85, 95 * scale, time * 0.4)
    drawGrass(ctx, width * 0.77, height * 0.88, 67 * scale, time * 0.4)
  }
  if (enabled.includes(DECORATION_ID.stone)) {
    drawStone(ctx, width * 0.87, height * 0.72, 43 * scale, -0.2)
    drawStone(ctx, width * 0.91, height * 0.77, 29 * scale, 0.3)
  }
}

function drawTarget(
  ctx: CanvasRenderingContext2D, { x, y }: Point, width: number, height: number, scale: number, time: number, lotus: boolean,
) {
  const radius = 68 * Math.max(scale, 0.65)
  const glow = ctx.createRadialGradient(x, y, 4, x, y, radius)
  glow.addColorStop(0, '#edf7ebc9')
  glow.addColorStop(0.5, '#d8eadd57')
  glow.addColorStop(1, '#d8eadd00')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, TAU)
  ctx.fill()

  drawLeaf(ctx, x + 60 * scale, y - 38 * scale, 65 * scale, -0.4 + Math.sin(time * 0.4) * 0.025)
  drawLeaf(ctx, x + 119 * scale, y + 13 * scale, 43 * scale, 1.7 + Math.sin(time * 0.3) * 0.03)
  drawLeaf(ctx, width * 0.23, height * 0.27, 34 * scale, 0.7 + Math.sin(time * 0.3) * 0.025)
  if (lotus) drawLotus(ctx, x + 75 * scale, y - 58 * scale, 36 * scale)
}

function drawDuckweed(ctx: CanvasRenderingContext2D, width: number, height: number, scale: number) {
  for (let i = 0; i < 7; i++) {
    drawLeaf(ctx, width * 0.28 + Math.sin(i * 3) * 30 * scale, height * 0.8 + Math.cos(i * 2) * 12 * scale, (7 + i % 3 * 2) * scale, i)
  }
}

function drawRipples(ctx: CanvasRenderingContext2D, ripples: PondScene['ripples']) {
  for (const { x, y, radius, max } of ripples) {
    const alpha = Math.max(0, 1 - radius / max)
    ctx.lineWidth = 1.1
    ctx.strokeStyle = `rgba(252,255,239,${alpha * 0.68})`
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, TAU)
    ctx.stroke()
    ctx.strokeStyle = `rgba(91,143,140,${alpha * 0.18})`
    ctx.beginPath()
    ctx.arc(x, y + 2, Math.max(0, radius - 6), 0, TAU)
    ctx.stroke()
  }
}

function drawPetals(ctx: CanvasRenderingContext2D, petals: PondScene['petals'], time: number) {
  for (const { id, x, y, angle, age, size, tone } of petals) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle + Math.sin(time * 0.6 + id) * 0.1)
    ctx.globalAlpha = Math.min(1, age / 1.5)
    ctx.shadowColor = '#567a7833'
    ctx.shadowBlur = 5
    ctx.shadowOffsetY = 4
    const gradient = ctx.createLinearGradient(0, -size, 0, size)
    gradient.addColorStop(0, tone ? '#f1d9ca' : '#f5d2d3')
    gradient.addColorStop(1, tone ? '#dab5ad' : '#dba3b1')
    ctx.fillStyle = gradient

    ctx.beginPath()
    ctx.moveTo(0, -size)
    ctx.bezierCurveTo(size * 1.2, -size * 0.3, size * 0.6, size * 0.8, 0, size)
    ctx.bezierCurveTo(-size * 0.85, size * 0.35, -size * 0.7, -size * 0.4, 0, -size)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = '#fff4e771'
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.moveTo(0, -size * 0.6)
    ctx.quadraticCurveTo(-2, 0, 0, size * 0.7)
    ctx.stroke()
    ctx.restore()
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: PondScene['particles']) {
  ctx.fillStyle = '#fff9d7'
  for (const { x, y, life, max } of particles) {
    ctx.globalAlpha = life / max
    ctx.beginPath()
    ctx.arc(x, y, 1.8, 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawFireflies(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, count: number) {
  ctx.fillStyle = '#fffbd3'
  for (let i = 0; i < count; i++) {
    const x = width * (0.2 + (i * 0.173) % 0.6)
    const y = height * (0.2 + (i * 0.13) % 0.6) + Math.sin(time * 0.3 + i) * 7
    ctx.globalAlpha = 0.3 + Math.sin(time + i) * 0.2
    ctx.beginPath()
    ctx.arc(x, y, 1.7, 0, TAU)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawCharge(ctx: CanvasRenderingContext2D, { point, progress }: ChargePreview) {
  ctx.strokeStyle = '#fffce4b0'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(point.x, point.y, 9 + progress * 15, 0, TAU)
  ctx.stroke()
}

export class Renderer {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly background = document.createElement('canvas')
  width = 0
  height = 0
  dpr = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
  }

  resize(width: number, height: number, dpr: number) {
    if (width <= 0 || height <= 0) return
    if (width === this.width && height === this.height && dpr === this.dpr) return
    this.width = width
    this.height = height
    this.dpr = dpr

    for (const canvas of [this.canvas, this.background]) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const backgroundContext = this.background.getContext('2d')!
    backgroundContext.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawBackground(backgroundContext, width, height)
  }

  draw(scene: PondScene, options: { reduced: boolean; enabled: readonly number[] }, held?: ChargePreview) {
    const { ctx, width, height } = this
    const { reduced, enabled } = options
    const scale = Math.min(width / 1000, height / 620)
    const time = reduced ? 0 : scene.time

    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(this.background, 0, 0, width, height)
    drawReflections(ctx, width, height, scale, time)
    if (enabled.includes(DECORATION_ID.koi)) drawKoi(ctx, width, height, scale, time)
    drawShore(ctx, width, height, scale, time, enabled)
    drawTarget(ctx, scene.target, width, height, scale, time, enabled.includes(DECORATION_ID.lotus))
    if (enabled.includes(DECORATION_ID.duckweed)) drawDuckweed(ctx, width, height, scale)

    drawRipples(ctx, scene.ripples)
    drawPetals(ctx, scene.petals, time)
    drawParticles(ctx, scene.particles)
    if (enabled.includes(DECORATION_ID.fireflies)) drawFireflies(ctx, width, height, time, reduced ? 3 : 12)
    if (held) drawCharge(ctx, held)
  }
}
