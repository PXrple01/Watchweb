// Collects all bodies of the game, makes clay out of them and writes them as rows of numbers.
import { order } from './order.mjs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { cpus } from 'node:os'
import { knead, smooth } from './clay.mjs'
import { rgb } from './kit.mjs'
import { shadows } from './shade.mjs'
import { thin } from './thin.mjs'

// The bodies of a file: {name: {group: bodies, hold: {group: [x, y, z]}, on: {group: the group it hangs on},
// turn: {group: how it is turned while the body rests}}}
const files = {
  async figures() { const [{heroes},{foes},{bits},{pets}] = await Promise.all([import('./heroes.mjs'),import('./foes.mjs'),import('./bits.mjs'),import('./pets.mjs')]); return {...Object.fromEntries(Object.entries(heroes).map(([id,make]) => ['hero:'+id,make])),...foes,...bits,...pets} },
  async menus() { return (await import('./menus.mjs')).models },
  async worlds() { return (await import('./worlds.mjs')).models }
}
const clay = {menus:id => ({round:2.4,bump:.3,wave:12,most:1200,rows:26,far:id==='title' ? .22 : id==='tape' ? .2 : .07}),
  figures:id => id.startsWith('hero:') ? {round:1.7,bump:.16,wave:10,most:1500,rows:28,far:.07} : id.startsWith('pet:') ? {round:1.4,bump:.2,wave:9,most:900,rows:22,far:.09} : {round:2.6,bump:.34,wave:11,most:1000,rows:20,far:.12},
  worlds:id => id.startsWith('podium') ? {unit:1/40,round:2,bump:.4,most:500,far:.006} : {unit:1/40,round:4,bump:.9,wave:16,most:600,rows:15,far:.012}}

// One model: [[name, corners, index entries, x, y, z, parent?, the nine numbers of its turn?], …] and its numbers
function make(model, how, land) {
  const {hold = {},on = {},turn = {},...groups} = typeof model==='function' ? model() : model, out = [], rows = []
  const place = name => { const at = hold[name] ?? [0,0,0], up = on[name] ? place(on[name]) : [0,0,0]; return at.map((v, i) => v+up[i]) }
  let list = Object.entries(groups).map(([name,bodies]) => {
    const all = [bodies].flat(9).map(b => { const m = knead(b,how); return m.mesh.pos.length ? m : smooth(b) }), n = all.reduce((a, b) => a+b.mesh.pos.length/3,0), o = {name,at:place(name),pos:new Float32Array(n*3),nor:new Float32Array(n*3),index:[],color:new Float32Array(n*4),gloss:new Float32Array(n)}
    let at = 0
    for (const {mesh:{pos,nor,index},color,glow,gloss} of all) {
      o.pos.set(pos,at*3); o.nor.set(nor,at*3)
      const c = typeof color==='string' ? rgb(color) : color
      for (let i = at; i<at+pos.length/3; i++) { o.color.set([...c,glow],i*4); o.gloss[i] = gloss }
      for (const i of index) o.index.push(i+at)
      at += pos.length/3
    }
    return o
  })
  // The light is worked out for the body at rest. After that a turned group goes back upright, bodies.gd turns it again.
  const frame = Object.fromEntries(Object.entries(turn).map(([k,f]) => [k,f([{sides:[[[1,0,0],[0,1,0],[0,0,1]]]}])[0].sides[0]]))
  const turned = back => { for (const {name,pos,nor} of list) if (frame[name]) for (const row of [pos,nor]) for (let i = 0; i<row.length; i += 3) { const p = [row[i],row[i+1],row[i+2]], f = frame[name]; for (let q = 0; q<3; q++) row[i+q] = back ? p[0]*f[q][0]+p[1]*f[q][1]+p[2]*f[q][2] : p[0]*f[0][q]+p[1]*f[1][q]+p[2]*f[2][q] } }
  turned()
  shadows(list,land ? .02 : undefined)
  turned(true)
  list = list.map(g => thin(g,how.far))
  const even = (from, k) => from.map(v => Math.round(v*k)/k)
  for (const {name,pos,nor,color,gloss,light,index} of list) {
    const n = pos.length/3, uv = new Float32Array(n*2), round = new Uint32Array(index.length)
    for (let i = 0; i<n; i++) { uv[i*2] = gloss[i]; uv[i*2+1] = Math.round(light[i]*128)/128 }
    for (let i = 0; i<index.length; i += 3) { round[i] = index[i]; round[i+1] = index[i+2]; round[i+2] = index[i+1] } // the renderer wants the corners the other way round
    out.push([name,n,round.length,...(hold[name] ?? [0,0,0]),...on[name] || frame[name] ? [on[name] ?? ''] : [],...(frame[name]?.flat() ?? []).map(v => Math.round(v*1e5)/1e5)])
    rows.push(even(pos,land ? 1024 : 64),even(nor,64),color,uv,order(round,n))
  }
  // Where it touches the ground, for the soft shadow below it: middle and half width. Figures lean back in the fight,
  // so they also say how low they start and how large their sole is (field.gd puts its front edge on the ground).
  const still = list.filter(g => !/^(tool|arrow|spell|string|orbit|pet|wing|wheel)/.test(g.name))
  const box = under => { const b = [1e9,-1e9,1e9,-1e9]; for (const {pos,at} of still) for (let i = 0; i<pos.length; i += 3) if (pos[i+1]+at[1]<under) { const x = pos[i]+at[0], z = pos[i+2]+at[2]; b[0] = Math.min(b[0],x); b[1] = Math.max(b[1],x); b[2] = Math.min(b[2],z); b[3] = Math.max(b[3],z) } return b[1]<b[0] ? null : [(b[0]+b[1])/2,(b[2]+b[3])/2,(b[1]-b[0])/2,(b[3]-b[2])/2] }
  let low = 1e9, high = -1e9
  for (const {pos,at} of still) for (let i = 1; i<pos.length; i += 3) { low = Math.min(low,pos[i]+at[1]); high = Math.max(high,pos[i]+at[1]) }
  const foot = land ? box(.22) : [...box(low+(high-low)*.25),low,...box(low+(high-low)*.05)]
  return {out,hull:land ? null : hull(list),foot:foot && foot.map(v => Math.round(v*1000)/1000),data:Buffer.concat(rows.map(r => Buffer.from(r.buffer)))}
}

// Its outermost corners, seen from all sides: enough to know how low it reaches, no matter how it is turned
const sides = Array.from({length:64},(_, i) => { const y = 1-(i+.5)/32, r = Math.sqrt(1-y*y); return [Math.cos(i*2.39996)*r,y,Math.sin(i*2.39996)*r] })
function hull(list) {
  const out = new Map()
  for (const [x,y,z] of sides) {
    let far = -1e9, best
    for (const {pos,at} of list) for (let i = 0; i<pos.length; i += 3) { const d = (pos[i]+at[0])*x+(pos[i+1]+at[1])*y+(pos[i+2]+at[2])*z; if (d>far) { far = d; best = [pos[i]+at[0],pos[i+1]+at[1],pos[i+2]+at[2]] } }
    best = best.map(v => Math.round(v*100)/100)
    out.set(best.join(),best)
  }
  return [...out.values()].flat()
}

// Answers with the bytes of one file. A few helpers work at the same time.
export async function pack(file) {
  const ids = Object.keys(await files[file]()), done = {}, todo = [...ids]
  await Promise.all(Array.from({length:Math.min(4,cpus().length)},() => new Promise((good, bad) => {
    const w = new Worker(new URL(import.meta.url),{workerData:file}), next = () => { const id = todo.shift(); id===undefined ? (w.terminate(),good()) : w.postMessage(id) }
    w.on('message',({id,out,foot,hull,data}) => { if (id) done[id] = {out,foot,hull,data:Buffer.from(data)}; next() })
    w.on('error',bad)
  })))
  const list = {}, rows = []
  let at = 0
  for (const id of ids) { list[id] = done[id].out.map(([name,n,m,...more]) => { const from = at; at += n*(12+12+16+8)+m*4; return [name,from,n,m,...more] }); rows.push(done[id].data) }
  const feet = Object.fromEntries(ids.filter(id => done[id].foot && !id.startsWith('podium')).map(id => [id,done[id].foot]))
  const hulls = Object.fromEntries(ids.filter(id => done[id].hull && !id.startsWith('hero:')).map(id => [id,done[id].hull]))
  const head = Buffer.from(JSON.stringify({bodies:list,feet,hulls})), size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  return Buffer.concat([size,head,...rows])
}
if (!isMainThread && workerData in files) {
  const models = await files[workerData]()
  parentPort.on('message',id => { const {out,foot,hull,data} = make(models[id],clay[workerData](id),workerData==='worlds'); parentPort.postMessage({id,out,foot,hull,data}) })
  parentPort.postMessage({})
}
