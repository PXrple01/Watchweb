// Sounds of the recap, made from the same parts as all the others, see sound.js.
import { tone, noise, clack, bell, drum, motor, sheet, thump, spring } from '../sound.js'

// A tooth of a reel
export const tooth = (out, t, pitch = 1) => { noise(out,t,.02,2600*pitch,1900*pitch,.12,{q:3}); clack(out,t,.05,1.5*pitch) }
