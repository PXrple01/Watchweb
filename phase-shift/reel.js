// A very strong hit knocks an enemy off balance. For a moment it sways like soft clay, crumbs break off and small
// stars circle around its head. game.js decides who reels (tune.reel), this only knows how it looks. The flat
// drawing and the 3D version both ask here, so that it is the same in both.
import { TAU, ahead, clamp } from './math.js'

export const soft = k => { k = clamp(k,0,1); return k*k*(3-2*k) }
export const chance = (seed, i) => { const n = Math.sin(seed*91.7+i*47.3)*4375.5; return n-Math.floor(n) }
const steady = {lean:0,tall:1,wide:1}
export const cream = '#fff3d0', gold = '#ffd874', splash = .22

// How it stands. r: what game.js keeps in o.reel · lean: how far it tips over to the side it was pushed to
export function sway(r, calm) {
  if (!r || calm) return steady
  const t = r.end-r.left, tall = 1-.3*soft(t/.05)*Math.exp(-t*7)*Math.cos(t*17)
  return {lean:.42*soft(t/.1)*Math.exp(-t*2.2)*Math.cos(Math.max(0,t-.1)*10)*soft(r.left/.2),tall,wide:1/Math.sqrt(tall)}
}
// Three stars around its head. a: where on the circle, more than 0 is in front · k: how large they are now
export function stars(r, calm) {
  const t = r.end-r.left, k = soft(t/.16)*soft(r.left/.18)
  return Array.from({length:3},(_, i) => ({a:r.seed*TAU+i*TAU/3+(calm ? 0 : t*4),k}))
}
// The crumbs: they fly off, hop once, lie flat and get smaller. up: how high, flat: 1 is as round as in the air
export function crumbs(f) {
  const t = f.end-f.left
  return Array.from({length:6},(_, i) => {
    const [a,b,c] = [0,1,2].map(k => chance(f.seed,i*3+k)), fall = .34+.1*b, s = Math.min(1,t/fall), hop = clamp((t-fall)/.18,0,1), high = 9+13*c
    const p = ahead(f,f.a+(a-.5)*3.8,(f.r*(1+1.4*b)+12)*(1-(1-Math.min(1,t/(fall+.18)))**2))
    return {...p,i,up:(f.r*.7+f.up)*(1-s)+4*high*(s*(1-s)+.2*hop*(1-hop)),r:(f.r*.13+1.9)*(.75+.6*c)*soft(f.left/.3),flat:1-.42*soft((t-fall)/.07)*(hop<1 ? .6 : 1),turn:(a-.5)*9*Math.min(1,t/fall)}
  })
}
// The splash at the place where it was hit, only for a moment: a soft flower
export function flower(f) {
  const t = f.end-f.left
  return t>=splash ? null : {...ahead(f,f.a,-f.r*.7),r:f.r*.9*soft(t/.06)*soft((splash-t)/.11)}
}
// The edge of a clay star, or of a flower with n leaves. Always round.
export const edge = (x, y, r, n = 5, deep = .24, turn = 0) => Array.from({length:n*8},(_, i) => { const a = i/(n*8)*TAU; return [x+Math.sin(a+turn)*r*(1-deep+deep*Math.cos(a*n)),y-Math.cos(a+turn)*r*(1-deep+deep*Math.cos(a*n))] })
