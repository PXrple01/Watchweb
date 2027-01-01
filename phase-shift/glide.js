// The rules move in steps of 1/120 second, but a screen shows its pictures whenever it wants. Without help some pictures
// would show no step and others two, and that looks like stuttering. So every picture shows a moment between the last two steps.
// note() remembers how things were before the last step, show() puts them in between, draws, and puts them back.
// The rules never see it: what counts is always the true place.
const far = 40, turn = .4, beat = .02 // larger changes in one step are a jump, a flash for example, and are shown at once
const most = {x:far,y:far,tx:far,ty:far,r:far,a:turn,face:turn,gap:turn,left:beat,time:beat,born:beat,gone:beat}
const place = ['x','y'], lists = {
  foes:['x','y','a','face','born','gone'],bolts:place,shots:['x','y','a','time'],warns:['x','y','tx','ty','a','left'],
  rings:['x','y','r','gap'],pets:['x','y','a','r','left'],pools:['x','y','left'],mines:['x','y','left'],fx:['x','y','tx','ty','left']
}
const between = (now, old, k) => now+(old-now)*k

export function glide() {
  const who = [], key = [], was = []
  let n = 0, game = null
  const put = (o, keys) => { for (const k of keys) { const v = o[k]; if (typeof v==='number') { who[n] = o; key[n] = k; was[n++] = v } } }
  const beams = new Map()
  function note(g) {
    n = 0
    game = g
    beams.clear()
    g.time>=0 && put(g,['time'])
    put(g.hero,place)
    if (g.hero.cd) put(g.hero.cd,Object.keys(g.hero.cd))
    for (const k in lists) for (const o of g[k]) put(o,lists[k])
    for (const o of g.foes) if (o.beams) beams.set(o,o.beams)
    for (const [b] of g.on) if (b.a!==undefined) put(b,['a'])
  }
  // part: how much of the next step has already passed, 0 to 1
  function show(g, part, draw) {
    if (game!==g) return draw()
    const k = 1-part, back = []
    for (let i = 0; i<n; i++) {
      const o = who[i], p = key[i], now = o[p], d = was[i]-now
      if (d===0 || !(Math.abs(d)<(most[p] ?? beat))) continue
      back.push(o,p,now)
      o[p] = now+d*k
    }
    for (const [o,old] of beams) {
      const now = o.beams
      if (!now || now===old || now.length!==old.length) continue
      back.push(o,'beams',now)
      o.beams = now.map((l, i) => Math.hypot(l.x-old[i].x,l.y-old[i].y)<far*2 ? {...l,x:between(l.x,old[i].x,k),y:between(l.y,old[i].y,k)} : l)
    }
    try { return draw() } finally { for (let i = back.length-3; i>=0; i -= 3) back[i][back[i+1]] = back[i+2] }
  }
  return {note,show,clear() { n = 0; game = null; beams.clear() }}
}
