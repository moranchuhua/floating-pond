import { PondAudio } from '/src/audio.ts'
import { PondGame } from '/src/game.ts'
import { PondInput } from '/src/input.ts'
import { Renderer } from '/src/renderer.ts'
import { PondSimulation } from '/src/simulation.ts'
import { loadSave, SAVE_KEY } from '/src/storage.ts'
import { PondUI } from '/src/ui.ts'

const WIDTH = 1200
const HEIGHT = 720
const petal = (x, y, id = 9001) => ({ id, x, y, vx: 0, vy: 0, angle: 0, size: 10, tone: 0, age: 2 })
const fixture = () => new PondSimulation(WIDTH, HEIGHT, { initialPetals: [petal(300, 300)] })

export async function run() {
  const results = []
  const check = (name, condition) => {
    if (!condition) throw new Error(name)
    results.push(name)
  }

  const backup = localStorage.getItem(SAVE_KEY)
  try {
    localStorage.removeItem(SAVE_KEY)
    const save = loadSave()
    const audio = new PondAudio()
    const ui = new PondUI(document.querySelector('#app'), save, audio)
    const firstCard = document.querySelector('[data-decor="0"]')

    const waves = fixture()
    waves.ripple({ x: 275, y: 300 }, 1)
    for (let i = 0; i < 20; i++) waves.update(1 / 120, false)
    check('波纹向外推动花瓣', waves.scene.petals[0].vx > 10 && waves.scene.petals[0].x > 300)
    check('同一道波纹只施力一次', waves.scene.ripples[0].hit.size === 1)

    const movement = dt => {
      const simulation = fixture()
      simulation.ripple({ x: 275, y: 300 }, 1)
      for (let t = 0; t < 1 - dt / 2; t += dt) simulation.update(dt, false)
      return simulation.scene.petals[0].x
    }
    check('30/120 帧率下位移差小于 3 像素', Math.abs(movement(1 / 30) - movement(1 / 120)) < 3)

    const surge = fixture()
    for (let i = 0; i < 50; i++) surge.ripple({ x: 295, y: 300 }, 1.65)
    surge.update(0.033, false)
    const moved = surge.scene.petals[0]
    check('速度和波纹数量有上限', Math.hypot(moved.vx, moved.vy) <= 72.001 && surge.scene.ripples.length === 12)

    const idle = fixture()
    for (let i = 0; i < 14; i++) idle.update(1, false)
    idle.update(0.99, false)
    const before = { ...idle.scene.petals[0] }
    idle.update(0.02, false)
    const after = idle.scene.petals[0]
    const dx = idle.scene.target.x - before.x
    const dy = idle.scene.target.y - before.y
    check('闲置时花瓣向目标漂移', (after.vx - before.vx) * dx + (after.vy - before.vy) * dy > 0)
    const interrupted = fixture()
    for (let i = 0; i < 14; i++) interrupted.update(1, false)
    interrupted.update(0.99, false)
    interrupted.ripple({ x: 0, y: 0 }, 1)
    interrupted.update(0.02, false)
    const resumed = interrupted.scene.petals[0]
    check('操作后退出闲置模式', (after.vx - resumed.vx) * dx + (after.vy - resumed.vy) * dy > 0)

    const collection = new PondSimulation(WIDTH, HEIGHT, {
      initialPetals: Array.from({ length: 30 }, (_, i) => petal(WIDTH * 0.64 + 2, HEIGHT * 0.46, i)),
      onCollect: () => ui.collect(),
    })
    collection.update(0.016, false)
    check('实际吸附收集触发计数', Number(document.querySelector('#session-count').textContent) === 30)
    check('六种装饰全部解锁', save.unlocked.length === 6 && save.enabled.length === 6)
    check('微光粒子数量受限', collection.scene.particles.length === 80)
    collection.update(1.5, false)
    check('按间隔补充花瓣', collection.scene.petals.length === 1)
    document.querySelector('#decor-toggle').click()
    document.querySelector('[data-decor="0"]').click()
    check('装饰可隐藏并存档', !loadSave().enabled.includes(0))
    document.querySelector('[data-decor="0"]').click()
    check('装饰可重新显示', loadSave().enabled.includes(0))
    check('解锁和切换保留装饰按钮及焦点',
      document.querySelector('[data-decor="0"]') === firstCard && document.activeElement === firstCard)

    localStorage.setItem(SAVE_KEY, '{bad')
    check('损坏存档可容错', loadSave().total === 0)
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, total: 10 }))
    check('缺失字段可恢复', loadSave().unlocked.length === 2 && loadSave().volume === 0.35)
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, total: 10, unlocked: [5], enabled: [1, 5, 1] }))
    const legacy = loadSave()
    check('旧存档保留主动隐藏的装饰', legacy.unlocked.join() === '0,1' && legacy.enabled.join() === '1')
    const getItem = Storage.prototype.getItem
    try {
      Storage.prototype.getItem = () => { throw new Error('unavailable') }
      check('存储不可用仍能初始化', loadSave().total === 0)
    } finally {
      Storage.prototype.getItem = getItem
    }

    checkInput(check)
    await checkLifecycle(check, save, audio, ui)
    checkBackground(check)
    return { passed: results.length, results }
  } finally {
    if (backup === null) localStorage.removeItem(SAVE_KEY)
    else localStorage.setItem(SAVE_KEY, backup)
  }
}

function checkBackground(check) {
  const canvas = document.createElement('canvas')
  const renderer = new Renderer(canvas)
  renderer.resize(120, 80, 1)
  const context = canvas.getContext('2d')
  context.fillRect(0, 0, 1, 1)
  renderer.resize(120, 80, 1)
  renderer.resize(0, 80, 1)
  check('相同尺寸和零尺寸复用背景', canvas.width === 120 && context.getImageData(0, 0, 1, 1).data[3] === 255)
  renderer.resize(120, 80, 2)
  check('设备像素比变化更新画布', canvas.width === 240 && canvas.height === 160)
}

function checkInput(check) {
  const canvas = document.createElement('canvas')
  const captured = new Set()
  canvas.setPointerCapture = id => captured.add(id)
  canvas.hasPointerCapture = id => captured.has(id)
  canvas.releasePointerCapture = id => captured.delete(id)
  const releases = []
  const input = new PondInput(canvas, () => {}, (...args) => releases.push(args))
  const pointer = (type, pointerId) => canvas.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: 'touch' }))

  pointer('pointerdown', 1)
  pointer('pointercancel', 2)
  pointer('lostpointercapture', 2)
  check('其他指针取消或丢失捕获后保留长按', captured.has(1) && !!input.preview(performance.now()))
  check('长按预览到达上限', input.preview(performance.now() + 1200)?.progress === 1)
  pointer('pointerup', 1)
  check('原指针释放一次并解除捕获', releases.length === 1 && releases[0][1] >= 1 && !captured.has(1))

  pointer('pointerdown', 1)
  pointer('pointercancel', 1)
  check('当前指针取消时清理长按和捕获', !input.preview(performance.now()) && !captured.has(1) && releases.length === 1)
}

async function checkLifecycle(check, save, audio, ui) {
  const canvas = document.querySelector('#pond')
  const request = window.requestAnimationFrame.bind(window)
  const originalRequest = window.requestAnimationFrame
  const originalCancel = window.cancelAnimationFrame
  const initialStyle = canvas.getAttribute('style')
  const pending = new Map()
  let id = 0
  const tick = now => {
    const batch = [...pending.values()]
    pending.clear()
    batch.forEach(callback => callback(now))
  }
  const layout = () => new Promise(resolve => request(() => request(resolve)))
  const visibility = hidden => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
    document.dispatchEvent(new Event('visibilitychange'))
  }

  window.requestAnimationFrame = callback => {
    pending.set(++id, callback)
    return id
  }
  window.cancelAnimationFrame = frame => pending.delete(frame)
  try {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    canvas.style.width = '600px'
    canvas.style.height = '420px'
    const game = new PondGame(canvas, save, audio, () => ui.collect(), () => ui.interact())
    tick(1000)
    tick(1016)
    const time = game.scene.time
    visibility(true)
    tick(5000)
    check('后台没有排队帧和模拟更新', pending.size === 0 && game.scene.time === time)
    visibility(false)
    visibility(false)
    check('重复恢复只安排一个动画帧', pending.size === 1)
    tick(6000)
    check('前台第一帧时间差归零', game.scene.time === time)

    canvas.style.width = '0'
    await layout()
    check('零尺寸暂停并保留有效场景', pending.size === 0 && game.scene.time === time && game.scene.target.x === 600 * 0.64)
    canvas.style.width = '300px'
    await layout()
    tick(7000)
    check('恢复尺寸后花瓣坐标有限且无时间跳变',
      game.scene.time === time && game.scene.target.x === 300 * 0.64 &&
      game.scene.petals.every(p => Number.isFinite(p.x) && p.x >= 0 && p.x <= 300 && Number.isFinite(p.y)))
    visibility(true)
  } finally {
    delete document.hidden
    window.requestAnimationFrame = originalRequest
    window.cancelAnimationFrame = originalCancel
    if (initialStyle === null) canvas.removeAttribute('style')
    else canvas.setAttribute('style', initialStyle)
  }
}
