// The map: one for every 20 waves. Rooms are joined by paths that split and meet again. Every fifth
// row holds the bosses, each at the end of its own branch.
//
// g.board: {act, at, been, nodes}. A room is {row, lane, kind, twist, boss, to}, to are the next ones.
import { openRoom } from './rooms.js'
import { newTwist } from './twists.js'
import { wayOf, ways } from './ways.js'
import { worthOf } from './items.js'

export const lanes = 5, rows = 20
const last = 100

export function drawMap(g, act) {
  const nodes = [], {random} = g, find = (row, lane) => nodes.findIndex(n => n.row===row && n.lane===lane)
  const put = (row, lane, more) => { let i = find(row,lane); if (i<0) i = nodes.push({row,lane,to:[],...more})-1; return i }
  const join = (a, b) => { if (!nodes[a].to.includes(b)) nodes[a].to.push(b) }
  const pick = list => list[Math.floor(random()*list.length)]
  let bosses = []
  for (let part = 0; part<rows/5; part++) {
    const base = part*5, end = part===rows/5-1
    // Where the paths of this part start: three at the beginning, later two behind every boss
    const starts = bosses.length ? bosses.flatMap(b => { const l = nodes[b].lane; return (l<2 ? [[0,1],[0,2],[1,2]] : l>2 ? [[3,4],[2,4],[2,3]] : [[1,3],[0,3],[1,4]])[Math.floor(random()*3)].map(lane => ({lane,from:b})) })
      : [{lane:pick([0,1])},{lane:2},{lane:pick([3,4])}]
    if (starts.length<4) starts.push({...pick(starts)})
    const steps = [] // no two paths may cross
    for (const s of starts) {
      let lane = s.lane, at = put(base+1,lane)
      if (s.from!==undefined) join(s.from,at)
      for (let r = 2; r<5; r++) {
        let to = Math.max(0,Math.min(lanes-1,lane+pick([-1,0,1])))
        if (steps.some(q => q[0]===r && q[1]===to && q[2]===lane && to!==lane)) to = lane
        steps.push([r,lane,to])
        const next = put(base+r,to)
        join(at,next)
        at = next
        lane = to
      }
    }
    // The bosses of this part. The one that has defeated you waits in one of the rooms, so there is a way around it.
    const before = nodes.map((n, i) => i).filter(i => nodes[i].row===base+4), wave = (act-1)*rows+base+5
    bosses = []
    const doors = end ? [2] : [1,3], names = doors.map(() => { if (wave===last) return 'shadow'; const id = g.order1.shift(); g.order1.push(id); return id })
    const own = names.indexOf(g.nemesis?.id), foe = !g.nemesis || wave<g.nemesis.wave || wave===last ? -1 : own<0 ? Math.floor(random()*doors.length) : own
    for (const [door,lane] of doors.entries()) {
      let from = before.filter(i => end || (lane<2 ? nodes[i].lane<=2 : nodes[i].lane>=2))
      if (!from.length) from = [before.sort((a, b) => Math.abs(nodes[a].lane-lane)-Math.abs(nodes[b].lane-lane))[0]]
      const b = put(base+5,lane,{kind:'boss',boss:names[door],...door===foe && {nemesis:true}})
      from.forEach(i => join(i,b))
      bosses.push(b)
    }
  }
  // What is in the rooms. Rooms with the same way in differ, and there is never a stop after a stop.
  for (const [i,n] of nodes.map((n, i) => [i,n]).sort((a, b) => a[1].row-b[1].row)) {
    if (n.boss) continue
    const wave = (act-1)*rows+n.row, step = n.row%5, from = nodes.filter(x => x.to.includes(i))
    const beside = new Set(from.flatMap(x => x.to.map(k => nodes[k].kind)))
    const stop = step>2 && !from.some(x => wayOf[x.kind]?.room) && random()<(step===3 ? .4 : .5)
    const open = ways.filter(w => !w.room===!stop && !beside.has(w.id) && !g.locked.has('way:'+w.id) && (w.from ?? 1)<=wave && !(w.id==='prism' && n.row>14) && !(w.id==='smith' && wave<8))
    let x = random()*open.reduce((s, w) => s+(w.w ?? 1),0)
    n.kind = (open.find(w => (x -= w.w ?? 1)<=0) ?? open[0]).id
    if (n.kind==='wild') { const t = newTwist(g,Math.max(4,wave)); if (t) n.twist = t.id; else n.kind = 'fight' }
  }
  g.board = {act,at:-1,been:[],nodes}
}

// Someone nobody has invited can wait at the end of the second, third or fourth map, once in a run.
// g.called: 0 not yet, 1 it waits, 2 you have met it. What calls it is in cleared() in game.js.
export const uninvited = (g, n) => g.called===1 && n.row===rows && g.board.act>1 && g.board.act<last/rows
// Who waits in the room of a boss
export const bossOf = (g, n) => uninvited(g,n) ? 'zero' : n.nemesis && g.nemesis ? g.nemesis.id : n.boss

// The part of the map you can see: from the bosses you have just passed to the next ones, and not further
export function sight(board) {
  const row = board.nodes[board.at]?.row ?? 0, from = Math.floor(row/5)*5
  return {row,from,to:from+5}
}
// The rooms you can go to next
export function choices(g) {
  const {at,nodes} = g.board
  if (at<0) return nodes.map((n, i) => i).filter(i => nodes[i].row===1)
  const here = nodes[at], next = [...here.to]
  const wide = worthOf(g,'fliegender-teppich') ? lanes : worthOf(g,'kompass')
  if (wide) nodes.forEach((n, i) => { if (n.row===here.row+1 && Math.abs(n.lane-here.lane)<=wide && !next.includes(i)) next.push(i) })
  return next.sort((a, b) => nodes[a].lane-nodes[b].lane)
}
// Enter a room: a fight starts, a stop opens.
export function go(g, i) {
  if (!choices(g).includes(i)) return false
  const n = g.board.nodes[i], w = wayOf[n.kind] ?? null
  g.board.at = i
  g.board.been.push(i)
  g.way = w
  g.road = {}
  if (w) { g.met.ways.add(w.id); g.count('ways') }
  g.wave = (g.board.act-1)*rows+n.row-1
  if (!w?.room) { g.next(); return true }
  g.wave++
  g.twist = null
  g.count('rooms')
  g.refresh()
  openRoom(g)
  return true
}
// After a wave, a shop or a stop: a new map if this one is done, straight on if there is only one way.
export function onward(g) {
  if (!g.board || g.board.nodes[g.board.at]?.row===rows) drawMap(g,Math.floor(g.wave/rows)+1)
  const list = choices(g)
  if (list.length===1) { g.led = true; return go(g,list[0]) } // nobody has read where this leads, so the page says it
  g.state = 'map'
}
