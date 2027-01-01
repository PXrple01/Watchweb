// Small pieces of clay for the fight: the stars around an enemy that reels, the splash of a very strong hit and the
// crumbs that break off. The crumbs are white, their colour comes from the enemy. A crumb is 20 points
// in size and turns around its middle. field.gd puts it onto the ground.
import { dice, puff, rock, shift } from './kit.mjs'
import { arrow } from './heroes.mjs'
import { cream, edge, gold } from '../../phase-shift/reel.js'

const random = dice(23), up = points => points.map(([x,y]) => [x,-y])
export const bits = {
  arrow:{body:shift(arrow(),0,0,-9)}, // it flies, the middle of it is at 0
  star:{body:puff(up(edge(0,0,20,5,.24)),13,gold,{soft:3.4,gloss:.35})},
  splash:{body:puff(up(edge(0,0,20,7,.16)),9,cream,{soft:3})},
  ...Object.fromEntries([0,1,2].map(i => ['crumb'+i,{body:rock(20,'#ffffff',random,{rough:.3,squash:.88})}]))
}
