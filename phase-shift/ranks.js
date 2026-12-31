// The signs of the ranks: a cut stone in a metal frame. Every rank adds something, from a bare plate up to
// wings and a crown. All of it is calculated from corners, with the light from the upper left.
import { outline } from './ink.js'
import { TAU } from './math.js'

const mix = (a, b, k) => '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const lit = (c, k) => k>0 ? mix(c,'#ffffff',k*.72) : mix(c,'#0b0a1e',-k*.72)
const flat = (points, c) => `<path d="M${points.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}z" fill="${c}" stroke="${c}" stroke-width=".3"/>`
// A shape with n corners around the middle of the sign
const ring = (n, r, turn = 0, y = 50, tall = 1) => Array.from({length:n},(_, i) => { const a = i/n*TAU-TAU/4+turn; return [50+Math.cos(a)*r,y+Math.sin(a)*r*tall] })
// How much light the side between two corners gets
const light = ([x,y], [u,v]) => { const a = Math.atan2(v-y,u-x)-Math.PI/2; return -(Math.cos(a)*.6+Math.sin(a)*.8) }
const sides = (points, make) => points.map((p, i) => make(p,points[(i+1)%points.length],i)).join('')
// The metal around it, and a stone with a flat top
const frame = (out, into, c) => sides(out,(p, q, i) => flat([p,q,into[(i+1)%into.length],into[i]],lit(c,light(p,q)*.62)))
const stone = (out, top, c) => frame(out,top,c)+flat(top,lit(c,.2))
const both = s => s+`<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`
// Wings: wide blades on both sides that lie over each other, the upper ones are longer
const wings = (n, c, far, up = .95, step = .43) => both(Array.from({length:n},(_, i) => {
  const a = -up+i*step, r = far-i*far*.13, p = (d, w) => [50+Math.cos(a)*d-Math.sin(a)*w,55+Math.sin(a)*d+Math.cos(a)*w]
  const tip = p(r,-5), knee = p(r*.74,4.5)
  return flat([p(14,-6),p(r*.6,-6.5),tip,knee,p(14,8)],'#0f0e22')+flat([p(14,-4.5),p(r*.6,-5),p(r-3,-4.2),p(14,1.5)],lit(c,.36-i*.08))+flat([p(14,1.5),p(r-3,-4.2),p(r*.74,2.9),p(14,6.5)],lit(c,-.2-i*.08))
}).reverse().join(''))
const crown = (n, c, foot, high) => Array.from({length:n},(_, i) => i).sort((a, b) => Math.abs(b-(n-1)/2)-Math.abs(a-(n-1)/2)).map(i => {
  const k = i-(n-1)/2, x = 50+k*9.5, y = foot+Math.abs(k)*3.4, h = high-Math.abs(k)*5.5, top = [x+k*3,y-h]
  return flat([[x-6.6,y],[top[0],top[1]-2.6],[x+6.6,y],[x,y+8]],'#0f0e22')+flat([[x-5,y],top,[x,y+6]],lit(c,.44))+flat([[x,y+6],top,[x+5,y]],lit(c,-.16))
}).join('')

// metal: the frame · gem: the stone in it · n: its corners · more: what lies behind it
export const looks = {
  Iron:{metal:'#84818f',gem:'#55526a',n:4},
  Bronze:{metal:'#b9764a',gem:'#8a4c2c',n:5},
  Silver:{metal:'#a9b6c9',gem:'#7589a8',n:6,more:c => wings(1,c,46,.62)},
  Gold:{metal:'#dfa63a',gem:'#f6cf69',n:6,more:c => wings(2,c,50,.72)},
  Platinum:{metal:'#5fa9ac',gem:'#7fe6d8',n:6,more:c => wings(2,c,51,.72)+crown(1,c,26,17)},
  Emerald:{metal:'#2f9a66',gem:'#4fe39a',n:8,more:c => wings(3,c,52,.8)+crown(1,c,26,19)},
  Diamond:{metal:'#5b7fe0',gem:'#a8ccff',n:8,more:c => wings(3,c,53,.8)+crown(3,c,26,20)},
  Master:{metal:'#8f55d6',gem:'#dba6ff',n:8,more:c => wings(4,c,54,.84,.4)+crown(3,c,26,24)},
  Grandmaster:{metal:'#c23b50',gem:'#ff8d86',n:8,more:c => wings(4,c,55,.84,.4)+crown(5,c,27,25)},
  Challenger:{metal:'#e0b04a',gem:'#7fe9ff',n:8,more:c => wings(5,'#4f93ea',62,1.02,.42)+wings(4,c,47,.8,.42)+crown(5,c,27,26)}
}
export const tint = name => looks[name].gem
export function emblem(name) {
  const {metal,gem,n,more} = looks[name], turn = n===8 ? TAU/16 : 0, tall = 1.1
  const s = `${more?.(metal) ?? ''}${flat(ring(n,29,turn,52,tall),'#0f0e22')}${frame(ring(n,27,turn,52,tall),ring(n,20,turn,52,tall),metal)}${stone(ring(n,18.5,turn,52,tall),ring(n,10,turn,52,tall),gem)}`
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${outline(s,2.6)}${s}</svg>`
}
