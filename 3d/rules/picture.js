// Takes the place of draw.js in the 3D version: instead of drawing, it writes down what is to be seen.
import { stage } from './scene.js'
import { nudge } from './ult-fx.js'

export const tilt = 52*Math.PI/180
export const main = stage(tilt)
export const shown = {g:null,now:null,small:new Map()} // small: the little stages on the pages where you choose something
export const prepare = async () => {}

export function draw(ctx, g, more = {}) {
  const {canvas} = ctx
  if (!more.bare) { shown.g = g; shown.now = main.show(g,more); const {list,...view} = more.view ?? {}; shown.now.view = more.view ? view : null; shown.now.push = nudge(g,more.calm); return }
  let s = shown.small.get(canvas)
  if (!s) shown.small.set(canvas,s = stage(tilt,1024))
  s.now = s.show(g,more)
}
