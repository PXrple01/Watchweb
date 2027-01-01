// What stands on the pages: the name of the game, the signs of the ranks, the moons, the tape of the pause and the
// round table a figure stands on. One point is as large as one point of the figures.
import { readFileSync } from 'node:fs'
import { TAU, ball, bend, drum, gem, lathe, mix, move, plate, puff, shift, stretch, tube, turnX, turnZ } from './kit.mjs'
import { ball3, lump, roll, slab } from './clay.mjs'
import { looks } from '../../phase-shift/ranks.js'
import { signs } from '../../phase-shift/signs.js'
import { ways } from '../../phase-shift/ways.js'
import { lines } from './drawn.mjs'

const letters = JSON.parse(readFileSync(new URL('./title.json',import.meta.url),'utf8'))
export const models = {}
const round = {smooth:true,line:0,crease:62}

// --- PHASE SHIFT: ten thick letters, none of them quite straight ---
// They lean to the right like the writing in the browser version. Every word has its own colour.
const words = [['PHASE','#fffaff'],['SHIFT','#c79bff']], bold = 30
{
  const all = [], tilts = [-3,2,-2,3,-1.5,2.5,-2,1.5,-3,2.5], ups = [1.5,-1.5,1,-1,1.5,-1,1.5,-1.5,.5,-.5]
  let x = 0, n = 0
  for (const [word,c] of words) {
    for (const l of word) {
      const {wide,rows} = letters[l], [a,b] = [Math.min(...rows.flat().map(p => p[0])),Math.max(...rows.flat().map(p => p[0]))]
      const body = slab(rows.map(r => r.map(([u,v]) => [u-(a+b)/2+(v-35)*.2,v-36])),bold,c,{seed:n+1,cells:36,bump:.8,wave:30,round:12,fat:2.6,gloss:.35})
      const {mesh} = body, t = tilts[n]*Math.PI/180, cos = Math.cos(t), sin = Math.sin(t), half = (b-a)/2
      for (const [row,at] of [[mesh.pos,[x+half,ups[n],0]],[mesh.nor,[0,0,0]]]) for (let i = 0; i<row.length; i += 3) { const [u,v] = [row[i],row[i+1]]; row[i] = u*cos-v*sin+at[0]; row[i+1] = u*sin+v*cos+at[1]; row[i+2] += at[2] }
      all.push(body)
      x += b-a+13.5; n++
    }
    x += 22
  }
  const mid = (x-35.5)/2
  for (const {mesh} of all) for (let i = 0; i<mesh.pos.length; i += 3) mesh.pos[i] -= mid
  // Every letter is a part of its own, so that each one gets its own black line
  models.title = Object.fromEntries(all.map((b, i) => ['l'+i,b]))
}

// --- The signs of the ranks, the same as in ranks.js: a stone in a metal frame, later with wings and a crown ---
const corners = (n, r, turn, tall) => Array.from({length:n},(_, i) => { const a = i/n*TAU+TAU/4+turn; return [Math.cos(a)*r,Math.sin(a)*r*tall] })
const wings = {Silver:[1,46,.62,.43],Gold:[2,50,.72,.43],Platinum:[2,51,.72,.43],Emerald:[3,52,.8,.43],Diamond:[3,53,.8,.43],Master:[4,54,.84,.4],Grandmaster:[4,55,.84,.4],Challenger:[5,62,1.02,.42]}
const crowns = {Platinum:[1,17],Emerald:[1,19],Diamond:[3,20],Master:[3,24],Grandmaster:[5,25],Challenger:[5,26]}
for (const [name,{metal,gem:stone,n}] of Object.entries(looks)) {
  const turn = n===8 ? TAU/16 : 0, out = [], blades = wings[name], points = crowns[name], c = name==='Challenger' ? '#4f93ea' : metal
  if (blades) for (let i = 0; i<blades[0]; i++) {
    const [m,far,up,step] = blades, a = up-i*step, r = far-i*far*.13, p = (d, w) => [Math.cos(a)*d+Math.sin(a)*w,-5+Math.sin(a)*d-Math.cos(a)*w]
    const blade = shift(puff([p(12,-6),p(r*.6,-6.5),p(r,-4.5),p(r*.76,4.5),p(12,8)],8.5-i*.6,mix(c,'#ffffff',.3-i*.1),{soft:2.4}),0,0,-5+i*1.5)
    out.push(blade,stretch(blade,-1,1,1))
  }
  if (points) for (let i = 0; i<points[0]; i++) {
    const k = i-(points[0]-1)/2, x = k*10, y = 23-Math.abs(k)*3.4, h = points[1]-Math.abs(k)*5
    out.push(shift(puff([[x-6.4,y-4],[x+6.4,y-4],[x+4+k*2,y+h*.4],[x+k*3,y+h],[x-4+k*2,y+h*.4]],8,mix(metal,'#ffffff',.22),{soft:1.6}),0,0,-3),shift(ball(2.6,mix(stone,'#ffffff',.2),{n:14,rows:8,gloss:.7,...round}),x+k*3,y+h,-2))
  }
  out.push(puff(corners(n,28,turn,1.1),13,metal,{soft:3,gloss:.3}))
  // A dark bed, and the stone in it with soft flat sides
  out.push(shift(puff(corners(n,20.5,turn,1.1),6,mix(metal,'#0b0a1e',.62),{soft:2.4}),0,0,5.2))
  out.push(shift({...stretch(turnX(lathe([[17.6,0],[17.2,4],[10.5,10.5],[0,11.5]],n,stone,{turn:n%2 || n===8 ? .5 : 0,gloss:.9}),Math.PI/2),1,1.1,1),soft:.16},0,0,5))
  out.push(shift(ball(2,'#ffffff',{n:12,rows:7,glow:.55,...round}),-6.5,8,14.5))
  models['rank:'+name] = {body:out.flat(9)}
}

// --- The three moons ---
const holes = [[-.36,.3,.23],[.3,.36,.17],[-.3,-.36,.17],[.36,-.2,.25],[.02,.02,.11],[.05,-.64,.12]]
const moon = c => lump([ball3(0,0,0,17),...holes.map(([x,y,r]) => { const z = Math.sqrt(1-x*x-y*y); return ball3(x*18.4,y*18.4,z*18.4,r*16,{cut:true}) })],c,{blend:1.6,bump:.008,wave:.3,cells:34,gloss:.2})
const cut = (b, right) => ({...b,sides:b.sides.map(s => s.map(([x,y,z]) => [right ? Math.max(.15,x) : Math.min(-.15,x),y,z]))})
const dark = '#6a5fc0', light = '#fff0bd'
models['moon:new'] = {body:[moon(dark)]}
models['moon:full'] = {body:[moon(light)]}
models['moon:half'] = {body:[cut(moon(dark),false),cut(moon(light),true)]}

// --- The tape of the pause. In the drawing of the browser version it is 300 wide and 84 high, the middle is 0 ---
const plaque = (w, h, r) => [[1,1],[-1,1],[-1,-1],[1,-1]].flatMap(([u,v], q) => Array.from({length:6},(_, i) => { const a = q*TAU/4+i/5*TAU/4; return [u*(w/2-r)+Math.cos(a)*r,v*(h/2-r)+Math.sin(a)*r] }))
const raise = (b, z) => { for (let i = 2; i<b.mesh.pos.length; i += 3) b.mesh.pos[i] += z; return b }
const screw = (x, y) => [shift(turnX(drum(4.2,3.4,18,'#b7a6ea',{...round}),Math.PI/2),x,y,9),shift(plate([[-3,-.8],[3,-.8],[3,.8],[-3,.8]],1,'#3b3372'),x,y,13)]
const flat = (w, h, r, depth, c, more) => slab([plaque(w,h,r)],depth,c,{cells:60,round:depth*.45,bump:.35,wave:40,...more})
models.tape = {body:[flat(300,88,19,24,'#5a4fae',{gloss:.2}),raise(flat(272,62,30,8,'#1c1940',{seed:3}),9.5),...[[-141,35],[141,35],[-141,-35],[141,-35]].flatMap(([x,y]) => screw(x,y))].flat(9)}
// The reels turn by themselves and lie on top, so they are bodies of their own
models['tape:reel'] = {
  hold:{hub:[0,0,40]}, // away from the reel, or its middle would be dark
  reel:[turnX(drum(30,7,44,'#8474dc',{cut:.12,...round}),Math.PI/2)],
  hub:[turnX(lathe([[6,0],[12.4,0],[13,2],[12.4,4],[6,4]],36,'#e6dcff',{hole:true,...round}),Math.PI/2),...Array.from({length:6},(_, i) => turnZ(shift(plate([[-1.5,0],[1.5,0],[1.3,4.4],[-1.3,4.4]],4,'#e6dcff'),0,5.4,2),i*TAU/6))].flat(9)
}

// --- The round table a figure stands on. ring gets the colour of the figure ---
const hoop = (r, y, thick, c, more) => tube(bend(Array.from({length:40},(_, i) => [Math.cos(i/40*TAU)*r,y,Math.sin(i/40*TAU)*r]).concat([[r,y,0]]),1),thick,c,{n:10,...round,...more})
const dish = (list, c, more) => lathe(list,64,c,{...round,...more})
models.plinth = {
  body:[dish([[31,-9],[36,-8.6],[37.5,-6],[36.6,-3],[34.6,-1.6],[24,-1.5],[0,-1.3]],'#7468bd'),dish([[27,-14],[32,-13.6],[33,-11],[31.6,-8.4],[27,-8.4]],'#4a4187'),dish([[34.2,-3.2],[36.4,-2.6],[36.9,-1.2],[35.8,.2],[34,.3],[32.9,-.6],[32.8,-1.6]],'#e2a34b',{hole:true,gloss:.7})].flat(9),
  ring:[dish([[25,-2],[29.4,-2],[30,-1],[29.2,-.1],[25.4,-.1],[24.7,-1]],'#ffffff',{hole:true,glow:.55})]
}

// --- The signs of the rooms on the map: thick pieces of clay that lie flat on their plates. They are white and get their colour there ---
for (const id of new Set([...ways.map(w => w.icon),'ask'])) {
  const rows = lines(signs[id]).map(o => o.row), all = rows.flat(), [x,y] = [0,1].map(q => (Math.min(...all.map(p => p[q]))+Math.max(...all.map(p => p[q])))/2)
  const far = Math.max(...all.map(p => Math.hypot(p[0]-x,p[1]-y))), k = 20.5/far // so large that the ring of the plate stays free
  const b = slab(rows.map(r => r.map(([u,v]) => [(u-x)*k,(y-v)*k])),6.4,'#ffffff',{seed:id.length,cells:48,round:2.2,bump:.25,wave:22,fat:.5,gloss:.3}), {pos,nor} = b.mesh
  for (const row of [pos,nor]) for (let i = 0; i<row.length; i += 3) [row[i+1],row[i+2]] = [row[i+2],-row[i+1]]
  models['sign:'+id] = {body:[b]}
}

// --- The pot of the furnace, with a channel from each side. One point here is four in the drawing of the browser version ---
{
  const way = (k, up, near) => bend([[-41,10],[-35,10.2],[-29,9],[-24.4,5.4],[-22.4,2.2]].map(([x,y]) => [x*k,y+up,near]),4)
  const glob = (r, y, c) => shift(stretch(ball(r,c,{n:48,rows:14,glow:.8,...round}),1,.09,1),0,y,0)
  const channel = k => tube(way(k,0,0),2.7,'#4a4187',{n:12,...round}), run = k => ({body:tube(way(k,.9,1.7),1.5,'#ffa64d',{n:10,glow:.75,...round})})
  models.pot = {
    body:[channel(-1),channel(1),dish([[0,-19],[15,-19],[18,-17.6],[20.4,-13],[24.4,-2.6],[24.2,-1.8],[0,-1.7]],'#6c60bf'),dish([[23,-2.6],[25.4,-2.8],[27.2,-1],[27.4,1.2],[26.2,3],[24,3.1],[22.7,1.6],[22.4,-.8]],'#8174d6',{hole:true}),
      dish([[21.4,-10.6],[23,-10],[23.4,-8.4],[22.6,-7],[21.6,-7]],'#8b80dc',{hole:true}),dish([[0,-1.5],[22.2,-1.5],[22.2,-.9],[0,-.7]],'#17132f')].flat(9),
    one:run(1).body,two:run(-1).body,
    hot:[dish([[0,-.6],[22.4,-.6],[22.4,0],[14,.6],[0,.7]],'#ff7a35',{glow:.75}),glob(17,.4,'#ffa24a'),glob(10,1.7,'#ffc978')].flat(9)
  }
}
