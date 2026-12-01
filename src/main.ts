import './style.css'
import { loadSave } from './storage'
import { PondAudio } from './audio'
import { PondUI } from './ui'
import { PondGame } from './game'

const root = document.querySelector<HTMLElement>('#app')!
const save = loadSave()
const audio = new PondAudio()
const ui = new PondUI(root, save, audio)
new PondGame(root.querySelector<HTMLCanvasElement>('#pond')!, save, audio, () => ui.collect(), () => ui.interact())
