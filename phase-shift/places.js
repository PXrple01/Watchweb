// The five places of a run, one for each map: a calm colour for the ground and stones of its own.
// glow: the middle of the field · edge: around it · grid: the fine lines · map: the ground of the map
import { ink } from './ink.js'
import { TAU } from './math.js'

// --- Stones. All points are in sizes of the stone: 0 0 is where it stands, -1 is one radius up. ---

// A crystal with a bright and a dark side
const crystal = (put, [light,dark], u, v, w, h, lean) => {
  const tip = [u+lean,v-h], edge = [[u+w*.1,v+w*.35],[u+w*.15+lean*.6,v-h*.5]]
  put([[u-w,v],[u-w+lean*.7,v-h*.66],tip,edge[1],edge[0]],light)
  put([tip,[u+w+lean*.7,v-h*.58],[u+w,v-.03],...edge],dark)
}
// A column with six sides
const column = (put, [left,front,right,top], u, v, w, h) => {
  const q = w*.42, s = w*.52
  put([[u-w,v-h],[u-s,v-h+q],[u-s,v+q],[u-w,v]],left)
  put([[u-s,v-h+q],[u+s,v-h+q],[u+s,v+q],[u-s,v+q]],front)
  put([[u+s,v-h+q],[u+w,v-h],[u+w,v],[u+s,v+q]],right)
  put([[u-w,v-h],[u-s,v-h-q],[u+s,v-h-q],[u+w,v-h],[u+s,v-h+q],[u-s,v-h+q]],top)
}
const stones = {
  boulder(put, left) {
    put([[-1,0],[-.72,-.7],[-.1,-1.05],[.55,-.86],[1,-.2],[.9,.2],[-.7,.24]],'#35315d')
    put([[-1,0],[-.72,-.7],[-.22,-.46],[-.4,.22],[-.7,.24]],left ? '#474178' : '#2c2950')
    put([[-.72,-.7],[-.1,-1.05],[.55,-.86],[.24,-.5],[-.22,-.46]],'#59528b')
    put([[.55,-.86],[1,-.2],[.9,.2],[.4,.22],[.24,-.5]],left ? '#262347' : '#453f74')
  },
  ice(put, left, v) {
    const cold = left ? ['#5f86ab','#36536f'] : ['#36536f','#5f86ab'], front = left ? ['#7ba3c6','#456788'] : ['#456788','#7ba3c6']
    crystal(put,cold,-.42,-.06,.34,.95+v*.2,-.2)
    crystal(put,cold,.5,-.08,.32,.8+v*.15,.24)
    crystal(put,front,.04,.1,.42,1.3,.04)
    crystal(put,front,-.68,.16,.22,.46,-.12)
    crystal(put,front,.72,.18,.2,.38,.1)
  },
  moss(put, left) {
    put([[-1,-.02],[-.9,-.46],[-.56,-.84],[-.08,-1],[.46,-.9],[.84,-.56],[1,-.12],[.88,.18],[.4,.28],[-.5,.28],[-.9,.18]],'#2f4648')
    put(left ? [[-1,-.02],[-.9,-.46],[-.5,-.5],[-.56,.02],[-.42,.28],[-.5,.28],[-.9,.18]] : [[1,-.12],[.84,-.56],[.5,-.5],[.56,.04],[.42,.28],[.88,.18]],'#3e5b5b')
    put([[-.98,-.3],[-.86,-.6],[-.5,-.94],[-.06,-1.1],[.5,-.98],[.88,-.62],[.96,-.36],[.8,-.28],[.66,-.42],[.46,-.24],[.26,-.4],[.02,-.2],[-.2,-.42],[-.46,-.22],[-.62,-.4],[-.82,-.2]],'#41694f')
    put([[-.74,-.66],[-.46,-.9],[-.06,-1.05],[.46,-.93],[.7,-.72],[.3,-.68],[-.1,-.78],[-.44,-.62]],'#5c8a62')
  },
  basalt(put, left, v) {
    const c = left ? ['#6b4a55','#4d333f','#38242f','#85606a'] : ['#38242f','#4d333f','#6b4a55','#85606a']
    column(put,c,-.16,-.3,.4,.62+v*.3)
    column(put,c,.5,-.12,.38,.36+v*.2)
    column(put,c,-.62,-.04,.36,.3+.2*(1-v))
    column(put,c,.06,.12,.4,.2)
  },
  shard(put, left) {
    const light = left ? '#6a5a9c' : '#3a3160', dark = left ? '#3a3160' : '#6a5a9c'
    put([[-.98,.1],[-.72,-.3],[-.1,-.36],[.62,-.3],[1,.06],[.7,.28],[-.6,.28]],'#2b2447')
    put([[-.72,-.3],[-.1,-.36],[.62,-.3],[.3,-.12],[-.5,-.1]],'#4a3f74')
    put([[-.46,-.12],[-.34,-.94],[-.02,-.78],[.02,-.02]],light)
    put([[-.02,-.78],[.28,-.98],[.42,-.14],[.02,-.02]],dark)
    // the piece that has broken off does not fall
    put([[-.32,-1.1],[-.08,-1.5],[0,-.96]],light)
    put([[-.08,-1.5],[.26,-1.16],[0,-.96]],dark)
    put([[.62,-.62],[.74,-.86],[.86,-.6],[.74,-.44]],dark)
  }
}
export const places = [
  {id:'dusk',de:'Dämmerfeld',en:'Duskfield',glow:'#33305b',edge:'#1c1e3e',grid:'#8db5fc0c',map:'#201f42',stone:stones.boulder},
  {id:'frost',de:'Frosthöhe',en:'Frost Heights',glow:'#213752',edge:'#142640',grid:'#a9dcff0e',map:'#182b45',stone:stones.ice},
  {id:'moss',de:'Moosgrund',en:'Moss Hollow',glow:'#1e3b37',edge:'#10292a',grid:'#a5f0cc0c',map:'#153032',stone:stones.moss},
  {id:'ember',de:'Glutschlucht',en:'Ember Gorge',glow:'#462c3b',edge:'#2a1a28',grid:'#ffb59a0d',map:'#35212e',stone:stones.basalt},
  {id:'reef',de:'Sternenriff',en:'Star Reef',glow:'#372a60',edge:'#191336',grid:'#dcc4ff0d',map:'#211a3e',stone:stones.shard}
]
export const placeOf = wave => places[Math.min(places.length,Math.max(1,Math.ceil(wave/20)))-1]

// Draws a stone k: {x, y, r, turn}. turn decides which side is bright and how high it is.
export function drawStone(c, k, place) {
  const r = k.r*1.04, y = k.y+r*.42, s = k.turn<.5 ? -1 : 1
  c.beginPath()
  c.ellipse(k.x+r*.1,y+r*.16,r*1.12,r*.32,0,0,TAU)
  c.fillStyle = '#0a0b1a99'
  c.fill()
  const draw = paint => place.stone((points, fill) => {
    c.beginPath()
    points.forEach(([u,v], i) => i ? c.lineTo(k.x+u*r*s,y+v*r) : c.moveTo(k.x+u*r*s,y+v*r))
    c.closePath()
    paint(fill)
  },s>0,k.turn*2%1)
  // First all sides in black and larger, that is the outline. Then the sides with thin lines between them.
  c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle = ink
  c.lineWidth = 6.4
  draw(() => { c.stroke(); c.fill() })
  c.lineWidth = 1.3
  draw(fill => { c.fillStyle = fill; c.fill(); c.stroke() })
}
