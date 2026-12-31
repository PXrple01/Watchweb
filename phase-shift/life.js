// Life bars as in League. What a hit takes stays in the bar for a moment and is gone quickly after
// that. A strong hit flashes and shakes the bar, and its part is bright on the left and dark on the
// right, so you always see at once how much is left. Thin marks are 100 life, thick ones 1000.
import { ink } from './ink.js'
import { clamp } from './math.js'

const back = '#322d54', lost = ['#fff4cf','#ffc457','#ff8a3d','#d8433f','#8c1f3b'], pale = '#f4e9ff'

// One bar remembers in s: now, the life it shows · old: up to where the lost part goes · wait: how
// long that stays · flash and glow: 1 right after a strong hit or a big healing, then down to 0.
// share: the life that is left, 0 to 1 · big: from here on a hit is strong
export function follow(s, share, past, big = .3) {
  s.now ??= s.old = share
  const n = s.now-share
  s.wait = Math.max(0,(s.wait || 0)-past)
  s.flash = Math.max(0,(s.flash || 0)-past/.5)
  s.glow = Math.max(0,(s.glow || 0)-past/.6)
  s.sum = Math.max(0,(s.sum || 0)-past*big*3)+Math.max(0,n) // hits right after each other count together
  if (n>.0004) {
    const strong = s.sum>=big
    s.wait = Math.max(s.wait,strong ? .42 : .14)
    if (strong) { s.flash = 1; s.sum = 0; s.strong = true }
  } else if (n<-.06) { s.glow = 1; s.from = s.now }
  s.now = share
  if (!s.wait) s.old = share+(s.old-share)*Math.exp(-past*(s.strong ? 17 : 10))
  if (s.old<share+.003) { s.old = share; s.strong = false }
  return s
}
export const shake = (s, calm) => calm || !s.flash ? 0 : Math.sin(s.flash*31)*s.flash**2*2.6

// The lost part in steps, from its dark end to its bright one: draw(share, colour) covers everything up to there.
export function lostPart(s, calm, draw) {
  if (s.old<=s.now) return
  if (!s.strong) return draw(s.old,pale)
  const white = calm ? 0 : clamp((s.flash-.74)/.26,0,1)
  for (let i = 0; i<lost.length; i++) draw(s.old-(s.old-s.now)*i/lost.length,lost[lost.length-1-i])
  if (white) draw(s.old,`rgba(255,255,255,${white.toFixed(2)})`)
}

// x: the middle of the bar, y: its upper edge · hp, max, guard: in points · line: how thick its outline is
export function bar(c, s, {x, y, w, h, hp, max, guard = 0, col, line = 2, marks = false, calm = false}) {
  const all = Math.max(max,hp+guard), k = max/all, left = x-w/2+shake(s,calm), px = share => w*clamp(share*k,0,1)
  const part = (from, to, fill, up = 0) => { c.fillStyle = fill; c.fillRect(left+from,y-up,to-from,h+2*up) }
  c.lineJoin = 'round'
  c.strokeStyle = ink
  c.lineWidth = line*2
  c.strokeRect(left,y,w,h)
  part(0,w,back)
  // A strong hit makes its part jump out of the bar for a moment
  const life = px(s.now), pop = calm ? 0 : clamp((s.flash-.5)/.5,0,1)*Math.min(3,h*.28)
  if (s.strong && pop>.2) c.strokeRect(left+life,y-pop,px(s.old)-life,h+2*pop)
  lostPart(s,calm,(share, fill) => part(life,px(share),fill,s.strong ? pop : 0))
  part(0,life,col)
  c.fillStyle = '#ffffff4d'
  c.fillRect(left,y,life,h*.34)
  if (s.glow>0 && s.from<s.now) part(px(s.from),life,`rgba(255,255,255,${(.75*s.glow).toFixed(2)})`)
  // A shield follows the life. If both are more than the bar holds, everything moves closer together.
  const end = Math.min(w,life+w*guard/all)
  if (guard>0) part(life,end,'#eef6ff')
  if (!marks) return
  c.fillStyle = ink
  for (const [step,wide,high] of [[100,.9,.5],[1000,1.9,1]]) {
    const far = w*step/all
    if (far<3.1) continue // too close together to read
    for (let i = 1; i*far<end-1; i++) if (step>100 || i%10) c.fillRect(left+i*far-wide/2,y,wide,h*high)
  }
}
