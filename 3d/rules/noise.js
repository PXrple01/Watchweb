// Takes the place of sounds.js: Godot plays them. They are the same ones, see make/sounds.mjs.
import { level, strength } from '../../phase-shift/volume.js'
import { world } from './page.js'

export const wake = () => { world.orders.push(['wake']) }
export const quiet = () => { world.orders.push(['quiet']) }
export const play = name => { if (level()) world.orders.push(['sound',name]) }
export const sample = name => { if (level()) world.orders.push(['sample',name]) }
export const loudness = strength
