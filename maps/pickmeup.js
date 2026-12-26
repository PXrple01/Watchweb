// The tower of Pick Me Up. Every stage is one storey, so the tower grows with the series: a new
// stage puts a new storey on top. The way winds around it, always from the left to the right in
// front and back behind the wall. What stands on the storeys is invented.
// Before you draw it anew: read AGENTS.md in this folder and the plan in pickmeup.md.
import { TAU, between, box, oval } from './kit.js'
import { frame, title, trail } from './paper.js'
import * as m from './motifs.js'

const wide = 1300, middle = wide/2, high = 330, foot = 350, sky = 740
const radius = i => [383,306,343,280,213,284][i] ?? 212+44*Math.sin(i*1.6)**2
export const fonts = {'Kaisei Decol':'../rewind/kaisei-decol-700.woff2'}
export const look = {face:'"Kaisei Decol", Georgia, serif', names:{paper:'#fbecd0', accent:'#b10f2e', desk:'#1c0c10'}, hand:{paper:'#fbecd0'}}
export const colors = {
  wine:'#661331', sky:'#bd1631', sun:'#fff0cf', wall:'#eda28d', dark:'#c96f64', pale:'#f9cdb4', floor:'#f6d6b4', shadow:'#7c3340', roof:'#d8493f', teal:'#4aa99d', coral:'#ee7462',
  gold:'#ffd35c', water:'#9bd8dc', cloud:'#fff4da', wood:'#a9683d', red:'#bd1631', leaf:'#4aa99d', pine:'#2f8279', night:'#46356b', ice:'#c4ecee', stone:'#d9b5a2', mist:'#f4e4d0', pink:'#f8a59b', straw:'#efc56a'
}

// --- Round walls ---------------------------------------------------------------------------

const RAD = TAU/360, bend = .17
// A point on the wall: "angle" is 0 in the middle of the front and 90 at the right edge.
const on = (R, angle, y) => [Math.sin(angle*RAD)*R,y+Math.cos(angle*RAD)*R*bend]
const ring = (R, y, from = -90, to = 90, n = 30) => Array.from({length:n+1},(_,i) => on(R,between(from,to,i/n),y))
const open = points => Object.assign(points,{closed:false})
const band = (R, top, bottom, from = -90, to = 90) => [...ring(R,bottom,from,to),...ring(R,top,to,from)]
// An opening in the wall with a round or a pointed head
function arch(R, angle, half, y, h, pointed) {
  const turn = half/RAD/R, list = [on(R,angle-turn,y)], n = 9, rise = pointed ? half*1.650 : half
  for (let i=0; i<=n*2; i++) {
    const u = i/n-1, up = pointed ? Math.sqrt(Math.max(0,1-((Math.abs(u)+.62)/1.620)**2))/Math.sqrt(1-(.62/1.620)**2) : Math.sqrt(Math.max(0,1-u*u))
    list.push(on(R,angle+turn*u,y-h+rise-up*rise))
  }
  return [...list,on(R,angle+turn,y)]
}
function arcade(k, R, y, h, n, {from = -76, to = 76, fill = 'shadow', pointed, light, gap = .3} = {}) {
  const step = (to-from)/n, half = step*RAD*R*(1-gap)/2
  for (let i=0; i<n; i++) {
    const angle = from+step*(i+.5), hole = arch(R,angle,half,y,h,pointed)
    k.form(arch(R,angle,half+4,y,h+5,pointed),'pale',{line:1.100})
    k.form(hole,fill,{line:1.300})
    if (light) k.strokes([open([on(R,angle,y),on(R,angle,y-h)]),open([on(R,angle-step*.3,y-h*.5),on(R,angle+step*.3,y-h*.5)])],1)
    else k.shade(hole,(u,v) => .75-v*.55+(u-.5)*.5)
  }
}
// Small windows with light behind them
function lights(k, R, y, h, angles, {pointed, fill = 'gold', half = 7} = {}) {
  for (const angle of angles) {
    const hole = arch(R,angle,half,y,h,pointed)
    k.form(hole,fill,{line:1.400})
    k.strokes([open([on(R,angle,y),on(R,angle,y-h)]),open([on(R,angle-half/RAD/R,y-h*.42),on(R,angle+half/RAD/R,y-h*.42)])],.9)
  }
}
const fence = (k, R, y, {from = -90, to = 90, h = 15, fill = 'pale'} = {}) => {
  k.form(band(R,y-h,y,from,to),fill,{line:1.200})
  const n = Math.round((to-from)*R/900), posts = []
  for (let i=1; i<n; i++) { const angle = between(from,to,i/n); posts.push(open([on(R,angle,y-1),on(R,angle,y-h+3)])) }
  k.strokes(posts,1.300)
  k.line(open(ring(R,y-h+3,from,to)),1)
  k.dots(band(R,y-h,y,Math.max(from,30),to),.3)
}
// Plants that hang over an edge
function vine(k, R, angle, y, w, h, fill = 'teal') {
  const [x,top] = on(R,angle,y), r = k.roll
  k.at(x,top,1,() => {
    const n = Math.max(3,Math.round(w/13))
    for (let i=0; i<n; i++) {
      const px = -w/2+(i+.5)*w/n, long = h*r.of(.45,1)
      const d = `M${px-6} -2C${px-9} ${long*.3} ${px-5} ${long*.7} ${px} ${long}C${px+6} ${long*.7} ${px+9} ${long*.3} ${px+6} -2Z`
      k.form(d,fill,{line:1.100})
      k.shade(d,(u,v) => (u-.3)*.9)
    }
    const crown = m.puffs(0,-5,w*.58,11,Math.max(6,Math.round(w/9)),r)
    k.form(crown,fill,{line:1.200})
    k.shade(crown,(u,v) => (v-.45)*.9)
  })
}
const cypress = (k, x, y, h, fill = 'teal') => k.at(x,y,1,() => {
  const d = `M0 0C${-h*.19} ${-h*.12} ${-h*.13} ${-h*.62} 0 ${-h}C${h*.13} ${-h*.62} ${h*.19} ${-h*.12} 0 0Z`
  k.form(d,fill,{line:1.300})
  k.shade(d,u => (u-.4)*1.300)
})
const turret = (k, x, y, w, h, options) => m.tower(k,x,y,w,h,{wall:'pale',roof:'roof',windows:1,...options})
// A little tower that grows out of the wall
const bay = (k, x, y, w, h, options) => {
  const d = `M${-w/2} 0Q0 ${w*.18} ${w/2} 0C${w*.42} ${w*.55} ${w*.14} ${w*.75} 0 ${w*1.150}C${-w*.14} ${w*.75} ${-w*.42} ${w*.55} ${-w/2} 0Z`
  k.at(x,y,1,() => { k.form(d,'dark',{line:1.300}); k.dots(d,.4) })
  turret(k,x,y,w,h,options)
}
const ribs = (k, R, angles, y, h, w = 15) => { for (const angle of angles) { const [px,py] = on(R+4,angle,y); turret(k,px,py,w*(.55+.45*Math.cos(angle*RAD)),h) } }

// Travellers on the stairs, only their shadows. They hold a flag, a staff, a shield or a bow.
const travellers = {staff:'M9 0L13 -34', bow:'M10 -24Q19 -12 8 -1'}
function traveller(k, x, y, s, what) {
  k.at(x,y,s,() => {
    k.flat('M-7 0L-5 -10L-8 -13Q-6 -25 1 -26Q8 -24 7 -13L9 -1H5L2 -9L-3 0Z','ink')
    k.flat(oval(2,-29,4.600),'ink')
    if (what==='staff') k.flat('M-5 -31L2 -43L10 -30Q2 -33 -5 -31Z','ink')
    if (what==='shield') k.flat(oval(-6,-15,6,8),'ink')
    if (what==='flag') { k.strokes(['M5 -14L13 -58'],2.200); k.flat('M13 -58Q22 -61 30 -55T50 -53Q38 -49 31 -46T11 -42Z','ink') }
    else if (travellers[what]) k.strokes([travellers[what]],1.800)
  })
}

// --- The storeys ---------------------------------------------------------------------------

// "front" is what stands on the terrace below, in front of the storey. "wall" is what is built
// into it. Both get the radius of the storey, 0 is the height of its floor.
const storeys = [
  // The gate at the foot of the tower
  {wall(k, R) {
    lights(k,R,-196,52,[-66,-52,52,66],{pointed:true,half:11})
    arcade(k,R,-26,96,3,{from:-82,to:-34,pointed:true})
    arcade(k,R,-26,96,3,{from:34,to:82,pointed:true})
    lights(k,R,-168,26,[-59,59],{half:6})
    ribs(k,R,[-73,-45,45,73],-150,96)
    k.form(arch(R+8,0,104,6,268,true),'pale',{line:1.700}); k.form(arch(R+8,0,90,6,250,true),'dark',{line:1.300}); k.form(arch(R+8,0,74,6,228,true),'shadow',{line:1.500})
    k.shade(arch(R+8,0,74,6,228,true),(u,v) => .9-v*.7)
    const [,y] = on(R+8,0,6)
    k.form(`M-9 ${y-228}H9L44 ${y}H-44Z`,'gold',{line:0}); k.form(`M-3 ${y-228}H3L16 ${y}H-16Z`,'sun',{line:0})
    k.at(0,y-196,1,() => { for (let i=0; i<6; i++) k.at(0,0,1,() => k.form('M0 0C-9 -8 -9 -17 0 -22C9 -17 9 -8 0 0Z','teal',{line:1.100}),{turn:i*TAU/6}); k.form(oval(0,0,6),'gold',{line:1.200}) })
  }, front(k, R) {
    const [,y] = on(R,0,4)
    for (const side of [-1,1]) { turret(k,side*122,y-8,38,214,{windows:3,flag:'teal'}); m.tree(k,side*182,y+2,1.500,{leaf:side<0 ? 'coral' : 'teal'}); m.bush(k,side*152,y+10,1.700,side<0 ? 'teal' : 'coral') }
    for (let i=0; i<5; i++) k.form(`M${-78-i*15} ${y+4+i*11}H${78+i*15}V${y+16+i*11}H${-78-i*15}Z`,i%2 ? 'floor' : 'pale',{line:1.200})
    traveller(k,-34,y+24,.95,'shield'); traveller(k,30,y+34,1,'staff'); traveller(k,58,y+52,1.050,'bow')
  }},
  // A garden over an arcade
  {wall(k, R) {
    arcade(k,R,-112,128,9,{from:-84,to:84})
    lights(k,R,-128,46,[-74.700,-56,-37.300,-18.700,0,18.700,37.300,56,74.700],{half:7})
  }, front(k, R) {
    const y = R*bend
    cypress(k,-206,y-22,112,'pine'); cypress(k,-172,y-14,158); cypress(k,-136,y-8,124,'pine')
    m.tree(k,-78,y+6,2.700,{leaf:'coral'}); m.tree(k,206,y-22,2.500,{leaf:'coral'}); m.tree(k,170,y-8,2.900,{leaf:'teal'})
    k.at(56,y+4,1.900,() => {
      k.form('M-40 0A40 9 0 0 0 40 0V-7A40 9 0 0 0 -40 -7Z','pale'); k.form(oval(0,-7,40,9),'floor',{line:1.200})
      k.flat('M-28 -8H28V-48H-28Z','shadow',.85); for (const x of [-30,-11,11,30]) m.pillar(k,x,-6+(Math.abs(x)<20 ? 4 : 0),6,44,{fill:'cloud'})
      k.form('M-38 -52A38 7 0 0 0 38 -52V-58H-38Z','pale'); k.form('M-35 -57C-36 -86 -14 -94 0 -98C14 -94 36 -86 35 -57A36 6 0 0 1 -35 -57Z','roof'); k.shade('M-35 -57C-36 -86 -14 -94 0 -98C14 -94 36 -86 35 -57A36 6 0 0 1 -35 -57Z',u => (u-.45)*1.200); k.strokes(['M0 -98V-110'],2); k.form(oval(0,-112,3),'gold',{line:1})
    })
    m.bush(k,-34,y+14,2.300,'teal'); m.bush(k,140,y+10,2.100,'coral'); m.bush(k,-116,y+10,2.200,'teal')
  }, edge:[[-66,96,104],[-34,60,60,'coral'],[24,104,92],[62,84,112,'coral']]},
  // The great arch with its light, and travellers on the stairs
  {crowd:true, wall(k, R) {
    const y = -118
    k.form(arch(R,-6,78,y,186,true),'pale',{line:1.600}); k.form(arch(R,-6,64,y,168,true),'dark',{line:1.300}); k.form(arch(R,-6,54,y,152,true),'shadow',{line:1.400})
    k.shade(arch(R,-6,54,y,152,true),(u,v) => .85-v*.55)
    const [x,b] = on(R,-6,y); k.form(`M${x-5} ${b-146}H${x+5}L${x+10} ${b}H${x-10}Z`,'gold',{line:.8}); k.form(`M${x-2} ${b-146}H${x+2}L${x+4} ${b}H${x-4}Z`,'sun',{line:0})
    lights(k,R,-190,40,[-62,-46,34,50,66],{pointed:true,half:9}); lights(k,R,-120,26,[-60,-44],{half:6}); lights(k,R,-138,26,[40,56],{half:6})
    ribs(k,R,[-33,21],-118,128,24); ribs(k,R,[-70,-53,43,60,76],-150,70,14)
  }, edge:[[-70,74,90],[70,70,84,'coral'],[-26,44,40,'coral']]},
  // Ruins with a bridge of ropes, and water that falls out of the wall
  {wall(k, R) {
    arcade(k,R,-196,78,11,{from:-86,to:86,fill:'water'}); lights(k,R,-122,34,[-74,-60,-46,4,18],{half:7}); lights(k,R,-60,30,[48,62,76],{half:7})
    // The water runs over the sill, falls to the terrace and from there down the next storey.
    const [a,ay] = on(R+4,27,-200), [b,by] = on(R+4,57,-200), low = on(R+4,42,6)[1], long = low-ay
    const d = `M${a-3} ${ay-34}C${a+8} ${ay-46} ${a+18} ${ay-40} ${a+26} ${ay-36}C${a+40} ${ay-46} ${b-24} ${ay-50} ${b-14} ${by-34}C${b-4} ${by-42} ${b+8} ${by-32} ${b+8} ${by-14}C${b+22} ${by+long*.3} ${b+12} ${by+long*.55} ${b+24} ${low}H${a-8}C${a+4} ${ay+long*.6} ${a-16} ${ay+long*.3} ${a-3} ${ay-34}Z`
    k.form(d,'water',{line:1.700})
    k.shade(d,(u,v) => (u-.62)*1.300+(v<.12 ? .16-v : 0))
    const drops = []
    for (let i=0; i<24; i++) { const u = k.roll(), y = between(ay-24,low-70,k.roll()), x = between(a+2,b+6,u); drops.push(`M${x} ${y}C${x+3} ${y+18} ${x-4} ${y+34} ${x+(u-.5)*12} ${y+52+k.roll()*30}`) }
    k.strokes(drops,3,'cloud')
    k.strokes(drops.slice(0,11).map(l => l.replace(/^M([\d.-]+)/,(_,n) => 'M'+(Number(n)+5))),1.200)
  }, front(k, R) {
    const y = R*bend, wall = (x, w, h, lean) => { const d = `M${x-w/2} ${y-6}V${y-h}L${x-w*.3} ${y-h-14}L${x-w*.12} ${y-h+4}L${x+w*.1} ${y-h-20*lean}L${x+w*.26} ${y-h+10}L${x+w/2} ${y-h*.62}V${y-6}Z`; k.form(d,'wall',{line:1.600}); k.shade(d,(u,v) => (u-.42)*.9); k.strokes([`M${x-w*.4} ${y-h*.7}h${w*.2}`,`M${x-w*.1} ${y-h*.5}h${w*.24}`,`M${x-w*.38} ${y-h*.3}h${w*.22}`,`M${x+w*.08} ${y-h*.26}h${w*.2}`],1.200) }
    wall(-166,96,150,1); wall(6,84,120,-1)
    k.form(`M-186 ${y-6}V${y-66}A19 19 0 0 1 -148 ${y-66}V${y-6}Z`,'shadow'); k.form(`M-12 ${y-6}V${y-54}A16 16 0 0 1 20 ${y-54}V${y-6}Z`,'shadow')
    const rope = [], planks = []
    for (const lift of [0,-24]) rope.push(`M-120 ${y-104+lift}Q-78 ${y-54+lift} -36 ${y-98+lift}`)
    for (let i=0; i<=12; i++) { const u = i/12, x = -120+84*u, sag = y-104+(1-(2*u-1)**2)*23.500+6*u; planks.push(`M${x-3} ${sag+1}L${x+3} ${sag-1}`); if (i%2===0) rope.push(`M${x} ${sag}V${sag-24}`) }
    k.strokes(rope,1.400); k.strokes(planks,4,'wood')
    m.bush(k,-218,y-20,2.300,'coral'); m.bush(k,-92,y+4,2,'teal'); m.tree(k,68,y+4,2,{leaf:'coral'}); m.bush(k,-206,y-150,1.400,'teal'); m.bush(k,34,y-92,1.300,'coral')
  }, after(k, R) {
    const spray = (angle, w, h) => { const [x,y] = on(R+4,angle,4), d = m.puffs(x,y,w,h,12,k.roll); k.form(d,'cloud',{line:1.500}); k.shade(d,(u,v) => (v-.42)*.9) }
    const [a,ay] = on(R+18,38,8), [b] = on(R+18,55,8), d = `M${a} ${ay}C${a+4} ${ay+90} ${a-8} ${ay+170} ${a+2} ${ay+262}H${b+4}C${b+12} ${ay+170} ${b} ${ay+90} ${b+4} ${ay-10}Z`
    k.form(d,'water',{line:1.500}); k.shade(d,u => (u-.5)*1.200)
    const lines = []; for (let i=0; i<11; i++) { const x = between(a+5,b,k.roll()), y = ay+k.roll()*190; lines.push(`M${x} ${y}q4 ${24+k.roll()*20} 1 ${52+k.roll()*20}`) } k.strokes(lines,2.600,'cloud'); k.strokes(lines.slice(0,5).map(l => l.replace(/^M([\d.-]+)/,(_,n) => 'M'+(Number(n)+4))),1.100)
    spray(44,74,24); k.at((a+b)/2,ay+262,1,() => { const foam = m.puffs(0,0,46,15,10,k.roll); k.form(foam,'cloud',{line:1.500}); k.shade(foam,(u,v) => (v-.42)*.9) })
  }, edge:[[-58,90,86],[-6,60,54,'coral']]},
  // The stargazers: a dome with a telescope, a clock of the planets
  {wall(k, R) {
    lights(k,R,-176,64,[-72,-58,-44,46,60,74],{half:9}); lights(k,R,-112,30,[-66,-51],{half:6}); ribs(k,R,[-30,33],-120,140,20)
    const [x,y] = on(R,2,-190)
    k.form(oval(x,y,70),'pale',{line:1.800}); k.form(oval(x,y,59),'night',{line:1.400})
    k.flat(oval(x-30,y-22,1.800)+oval(x+18,y-38,1.500)+oval(x+36,y+14,1.800)+oval(x-14,y+38,1.600)+oval(x-40,y+12,1.300)+oval(x+6,y-14,1.300)+oval(x+30,y-20,1.200),'sun')
    for (const [rx,ry,turn,px,fill] of [[50,17,.4,46,'coral'],[50,17,-.7,-44,'teal'],[36,30,1.200,34,'gold']]) k.at(x,y,1,() => { k.line(oval(0,0,rx,ry),1.800,'gold'); k.form(oval(px,ry*Math.sqrt(Math.max(0,1-(px/rx)**2)),6),fill,{line:1.200}) },{turn})
    k.form(oval(x,y,11),'gold',{line:1.400})
  }, front(k, R) {
    const y = R*bend
    k.at(-140,y-10,1.700,() => {
      k.form('M-34 0V-42H34V0Q0 8 -34 0Z','pale'); k.dots('M8 3V-42H34V0Q20 3 8 3Z',.34); k.flat('M-22 1V-24A6 6 0 0 1 -10 -24V2Z M12 2V-24A6 6 0 0 1 24 -24V1Z','gold'); k.line('M-22 1V-24A6 6 0 0 1 -10 -24V2Z M12 2V-24A6 6 0 0 1 24 -24V1Z',1.200)
      k.form('M-4 -62L52 -92L58 -80L2 -48Z','gold'); k.dots('M2 -48L58 -80L55 -86L-1 -55Z',.45); k.form('M50 -95L58 -78L62 -80L54 -97Z','wood',{line:1.200})
      k.form('M-38 -42C-38 -72 -12 -82 0 -82L-3 -60L6 -46L12 -42Z','teal'); k.form('M38 -42C38 -58 30 -70 18 -77L12 -42Z','teal'); k.dots('M38 -42C38 -58 30 -70 18 -77L16 -42Z',.42)
    })
    cypress(k,156,y-12,132); cypress(k,186,y-22,98,'pine'); m.tree(k,112,y+2,2.300,{leaf:'coral'}); m.bush(k,-44,y+10,2.100,'teal'); m.bush(k,68,y+12,1.900,'coral')
  }, edge:[[-30,64,60,'coral'],[44,92,88]]},
  // Halls full of light, with balconies and flags
  {wall(k, R) {
    arcade(k,R,-206,72,13,{from:-86,to:86,fill:'gold',light:true,gap:.26})
    lights(k,R,-116,54,[-74,-60,-46,-32,-18,-4],{pointed:true,half:8})
    for (const [angle,fill] of [[-68,'teal'],[-40,'red'],[-11,'teal'],[20,'red'],[50,'teal'],[76,'red']]) { const [x,y] = on(R+4,angle,-198), w = 15*Math.cos(angle*RAD)+4; k.form(`M${x-w} ${y}H${x+w}V${y+66}L${x} ${y+52}L${x-w} ${y+66}Z`,fill,{line:1.400}); k.shade(`M${x-w} ${y}H${x+w}V${y+66}L${x} ${y+52}L${x-w} ${y+66}Z`,u => (u-.4)*.9); k.form(`M${x-w*.4} ${y+24}L${x} ${y+12}L${x+w*.4} ${y+24}L${x} ${y+36}Z`,'gold',{line:1}) }
  }, front(k, R) {
    const y = R*bend
    for (const [x,s,roof] of [[-186,2.700,'roof'],[-120,2.200,'teal'],[134,2.500,'roof'],[82,2,'teal']]) m.house(k,x,y-8-Math.abs(x)*.05,s,{wall:'pale',roof,tall:6})
    m.tree(k,-34,y+8,2.300,{leaf:'coral'}); m.bush(k,44,y+10,2,'teal'); k.strokes([`M-128 ${y-70}Q-60 ${y-46} 20 ${y-76}T140 ${y-66}`],1.200)
    for (const [x,dy,fill] of [[-104,-60,'cloud'],[-76,-53,'coral'],[-46,-51,'cloud'],[-12,-58,'teal'],[44,-68,'cloud'],[76,-61,'gold'],[104,-59,'cloud']]) k.form(`M${x-8} ${y+dy}h16v15h-16Z`,fill,{line:1})
  }, edge:[[-66,84,88],[26,70,60,'coral'],[70,64,80]]},
  // A ring for fights
  {wall(k, R) {
    arcade(k,R,-196,62,12,{from:-88,to:88}); arcade(k,R,-116,62,12,{from:-88,to:14})
  }, front(k, R) {
    const y = R*bend
    m.arena(k,-74,y-22,170,46,{wall:'pale',floor:'straw',arches:11})
    for (const [x,fill] of [[-152,'red'],[-114,'teal'],[-34,'red'],[2,'teal']]) m.banner(k,x,y-62-(x>-120 && x<-30 ? 18 : 0),1.300,{fill})
    for (const x of [66,94,122]) { k.form(`M${x-3} ${y}V${y-64}H${x+3}V${y}Z`,'wood',{line:1.200}); k.form(oval(x,y-52,14),x===94 ? 'gold' : 'teal'); k.form(oval(x,y-52,5),'red',{line:1.100}) }
    m.tree(k,160,y-18,1.700,{leaf:'coral'}); m.bush(k,40,y+12,1.400,'teal')
  }, edge:[[-50,60,50,'coral'],[52,64,58]]},
  // The clockwork
  {wall(k, R) {
    const [x,y] = on(R,-4,-190)
    k.form(oval(x,y,86),'pale',{line:1.900}); k.form(oval(x,y,72),'sun',{line:1.300})
    for (let i=0; i<12; i++) k.at(x,y,1,() => k.flat(i%3 ? 'M-1.500 -58H1.500V-67H-1.500Z' : 'M-3 -52H3V-67H-3Z','ink'),{turn:i*TAU/12})
    k.form(`M${x-3} ${y}L${x-6} ${y-30}L${x} ${y-44}L${x+6} ${y-30}L${x+3} ${y}Z`,'red',{line:1.200}); k.at(x,y,1,() => k.form('M-3 4L-4 -40L0 -58L4 -40L3 4Z','ink',{line:1}),{turn:.9}); k.form(oval(x,y,6),'gold',{line:1.300})
    for (const [angle,h,r,fill] of [[42,-168,40,'gold'],[62,-206,28,'teal'],[-54,-166,34,'gold'],[-72,-206,24,'coral']]) { const [gx,gy] = on(R,angle,h), flat = Math.cos(angle*RAD); k.at(gx,gy,1,() => { for (let i=0; i<10; i++) k.at(0,0,1,() => k.form(box(-r*.13,-r*1.200,r*.26,r*.4),fill,{line:1.100}),{turn:i*TAU/10}); k.form(oval(0,0,r),fill,{line:1.500}); k.shade(oval(0,0,r),(u,v) => (u+v-.9)*.7); k.form(oval(0,0,r*.36),'shadow',{line:1.300}) },{wide:flat}) }
  }, front(k, R) {
    const y = R*bend
    m.tree(k,-150,y-14,1.700,{leaf:'teal'}); cypress(k,-118,y-4,84,'pine'); turret(k,128,y-6,34,92,{flag:'red'}); m.bush(k,84,y+8,1.600,'coral'); m.bush(k,-78,y+10,1.500,'coral')
  }, edge:[[-34,54,48],[58,60,56,'coral']]},
  // Crystals have grown through the wall
  {wall(k, R) {
    lights(k,R,-180,50,[-72,-58,66,78],{pointed:true,half:9})
    const cave = arch(R,-2,92,-114,150); k.form(cave,'shadow',{line:1.700}); k.shade(cave,(u,v) => .85-v*.6)
    const [x,y] = on(R,-2,-116); for (const [dx,s,fill] of [[-52,2.500,'ice'],[46,2.300,'pink'],[-6,3.800,'ice']]) m.crystal(k,x+dx,y,s,fill)
  }, front(k, R) {
    const y = R*bend
    m.crystal(k,-150,y-8,3.100,'pink'); m.crystal(k,-106,y+4,2,'ice'); m.crystal(k,142,y-8,2.700,'ice'); m.bush(k,104,y+6,1.500,'teal'); m.bush(k,-66,y+10,1.500,'coral')
  }, edge:[[-60,56,52],[40,58,46,'coral']]},
  // The bells
  {wall(k, R) {
    arcade(k,R,-120,150,5,{from:-80,to:80,gap:.24})
    for (const [i,angle] of [-64,-32,0,32,64].entries()) { const [x,y] = on(R,angle,-206), s = 1.750*Math.cos(angle*RAD)**.4; k.at(x,y,s,() => { k.strokes(['M0 -24V-10'],2.400); const d = 'M-4 -12Q0 -16 4 -12Q11 -8 11 6Q12 15 17 20H-17Q-12 15 -11 6Q-11 -8 -4 -12Z'; k.form(d,i%2 ? 'teal' : 'gold'); k.shade(d,u => (u-.4)*1.100); k.form(oval(0,22,4),'wood',{line:1.100}) }) }
  }, front(k, R) {
    const y = R*bend
    m.tree(k,-154,y-14,1.800,{leaf:'coral'}); m.pagoda(k,128,y-2,2.700,{floors:2,wall:'pale',roof:'teal'}); m.bush(k,-110,y+4,1.600,'teal'); cypress(k,-74,y+6,72)
  }, edge:[[-24,62,54,'coral'],[60,60,50]]},
  // Mills for the wind up here
  {wall(k, R) { lights(k,R,-196,54,[-72,-58,-44,-30,-16,-2,12,26,40,54,68],{pointed:true,half:8}); arcade(k,R,-112,56,7,{from:-86,to:-8}) }, front(k, R) {
    const y = R*bend
    m.mill(k,-128,y-6,3.300,{wall:'pale',roof:'teal'}); m.mill(k,-46,y+6,2.300,{wall:'pale'}); m.mill(k,136,y-6,2.800,{wall:'pale',roof:'roof'}); m.bush(k,40,y+10,1.500,'coral'); m.bush(k,86,y+6,1.500,'teal')
  }, edge:[[-60,60,56,'coral'],[50,60,50]]},
  // Snow, so high up
  {wall(k, R) {
    const cave = arch(R,-8,70,-116,150,true); k.form(cave,'ice',{line:1.700}); k.shade(cave,(u,v) => .5-v*.4); lights(k,R,-186,52,[-70,-54,32,48,64],{pointed:true,half:9,fill:'ice'})
    const list = []; for (let a=-84; a<86; a+=7) { const [x,y] = on(R+2,a,-298), h = k.roll.of(16,46); list.push(`M${x-6} ${y}L${x} ${y+h}L${x+6} ${y}Z`) } for (const d of list) k.form(d,'ice',{line:1.100})
  }, front(k, R) {
    const y = R*bend
    for (const [x,s] of [[-160,2],[-128,2.600],[-88,1.800],[118,2.300],[156,1.900]]) m.pine(k,x,y-4,s,{snow:true}); k.at(8,y+6,1.600,() => { k.form(oval(0,-12,14),'cloud'); k.form(oval(0,-32,10),'cloud'); k.flat(oval(-3,-34,1.300)+oval(4,-34,1.300)+oval(0,-14,1.300)+oval(0,-7,1.300),'ink'); k.form('M0 -31L11 -29L0 -28Z','coral',{line:1}) })
  }, edge:[]}
]

// --- The sheet -----------------------------------------------------------------------------

// The stairs of a storey: the points of their upper edge, from the left to the right
const climb = (R, from = -90, to = 90, n = 26) => Array.from({length:n+1},(_,i) => { const a = between(from,to,i/n); return on(R+17,a,-(a+90)/180*high*.5) })

export function plan(arcs) {
  const h = sky+foot+high*arcs.length, base = i => h-foot-high*i
  const places = arcs.map(({id},i) => ({id, floor:i, base:base(i), x:middle, y:base(i)-(i ? 118 : 60), r:radius(i)}))
  // From storey to storey: in front along the stairs, then behind the wall
  const way = list => list.map(({floor}, i) => {
    const line = (n, from, to) => climb(radius(n),from,to).map(([x,y]) => [x+middle,y+base(n)+10])
    if (!i) return [[middle,h-46],[middle,h-150],[middle,base(0)+radius(0)*bend+8]]
    return [...line(floor-1,floor===1 ? 34 : 2,90),...line(floor,-90,2)]
  })
  return {size:[wide,h], folds:[2,2], zoom:.76, tall:true, places, way}
}

function storey(k, i) {
  const R = radius(i), up = -high, plan = storeys[i%storeys.length], body = band(R,up,0), r = k.roll
  k.form(body,'wall',{line:1.900})
  // Stones
  const joints = []
  for (let n=0; n<R*.52; n++) { const a = r.of(-84,84), y = up+34+Math.floor(r()*17)*17, long = r.of(2,4.500); joints.push(open(ring(R,y,a,a+long,2))); if (n%2) joints.push(open([on(R,a,y),on(R,a,y+r.of(7,14))])) }
  k.strokes(joints,1.100)
  arcade(k,R,up+58,24,Math.round(R/11),{from:-88,to:88,fill:'dark',gap:.36})
  plan.wall?.(k,R)
  k.shade(body,(u,v) => (u-.5)*.95+Math.max(0,.13-v)*2.400-(u<.12 ? .1 : 0)+(u<.05 ? .3 : 0))
  // The edge at the top juts out a little.
  const out = R+13
  k.form(band(out,up+2,up+17),'pale',{line:1.500})
  k.strokes(Array.from({length:23},(_,j) => { const a = -85+j*170/22; return open([on(out,a,up+17),on(out,a,up+27)]) }),3.200)
  k.dots(band(out,up+2,up+17,24,90),.36)
  // The floor of the terrace lies flat on the map. What comes above stands on it.
  k.ground(() => k.form([...ring(out,up+2),...ring(out,up+2,90,270)],'floor',{line:1.500}))
}
function stairs(k, i, crowd) {
  if (!i) return
  const R = radius(i), edge = climb(R), low = climb(R,-90,90).map(([x,y]) => [x,y+20])
  k.dots([...low,...low.toReversed().map(([x,y]) => [x,y+18])],.5)
  k.form([...edge,...low.toReversed()],'pale',{line:1.500})
  k.strokes(Array.from({length:35},(_,j) => { const [x,y] = climb(R,-87+j*5.100,-87+j*5.100,1)[0]; return open([[x,y+20],[x,y+28]]) }),3)
  if (crowd) for (const [a,what] of [[-66,'shield'],[-51,'staff'],[-36,'bow'],[-21,'shield'],[-4,'flag']]) { const [x,y] = climb(R,a,a,1)[0]; traveller(k,x,y+4,1.700,what) }
  // The rail
  const posts = [], rail = edge.map(([x,y]) => [x,y-12])
  for (let j=0; j<=30; j++) { const [x,y] = climb(R,-88+j*5.860,-88+j*5.860,1)[0]; posts.push(open([[x,y+1],[x,y-12]])) }
  if (crowd) return
  k.strokes(posts,1.300)
  k.line(open(rail),2.200)
}

// "trail" draws straight on the sheet, so it needs the pen at the right place.
const penAt = ({pen}, x, y, draw) => { pen.save(); pen.translate(x,y); draw(); pen.restore() }

export async function draw(k, {size:[w,h], places, tone, way, count, pause, t, words, arcs}) {
  const {pen, roll} = k, top = places.at(-1), seen = places.filter(p => tone(p.id)>0), all = seen.length===places.length, last = seen.at(-1)
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  k.dots(box(0,0,w,h),.05,'dark')
  // The sky is red as far up as you have climbed, and the sun stands behind the storey where you are.
  const level = !last ? h : all ? -260 : last.base-high-70
  if (last) {
    k.flat(box(0,Math.max(0,level+240),w,h),'sky')
    const base = Math.max(level+240,h-1440)
    k.shade(box(0,base,w,h-base),(u,v) => v*v*.94,{tint:'wine'})
    k.shade(box(0,Math.max(0,level),w,245),(u,v,x,y) => (y-level)/240,{tint:'sky'})
  }
  await pause()
  const here = last ?? places[0], cy = here.base-high*.42, big = 436
  k.tone = last ? 1 : 0
  const rays = []
  for (let i=0; i<64; i++) { const a = i*TAU/64+roll.of(-.03,.03), from = big+roll.of(34,60), to = from+roll.of(26,i%3 ? 90 : 190); rays.push(open([[middle+Math.cos(a)*from,cy+Math.sin(a)*from],[middle+Math.cos(a)*to,cy+Math.sin(a)*to]])) }
  k.strokes(rays,k.tone ? 4.500 : 1.300,k.tone ? 'sun' : 'ink')
  k.form(oval(middle,cy,big-14),'sun',{line:k.tone ? 0 : 1.300})
  pen.strokeStyle = k.color(k.tone ? 'sun' : 'ink')
  pen.lineWidth = k.tone ? 7 : 1.300
  pen.setLineDash([64,17])
  pen.beginPath()
  pen.arc(middle,cy,big+7,0,TAU)
  pen.stroke()
  pen.setLineDash([])
  await pause()
  // Clouds behind the tower, on every height
  const lit = y => last && y>level+90 ? 1 : 0
  for (let i=0, y=h-560; y>sky*.55; i++, y-=roll.of(150,205)) {
    const side = i%2 ? 1 : -1, x = middle+side*roll.of(360,540)
    k.tone = lit(y)
    m.cloud(k,x,y,roll.of(220,360),roll.of(38,62),{line:1.500,dots:.95})
  }
  // Dark clouds far away
  for (const [x,dy,s,flip] of [[1085,-250,1,false],[232,232,.85,true],[1110,560,.8,false]]) {
    k.tone = lit(cy+dy)
    if (k.tone && Math.abs(cy+dy-h)>420) k.at(x,cy+dy,s,() => k.flat('M-118 6C-84 2 -70 -7 -46 -3C-30 -16 -8 -14 4 -6C20 -22 44 -24 60 -10C84 -16 104 -28 124 -26C112 -12 118 -4 124 4C98 0 88 12 64 10C40 18 26 10 8 13C-20 20 -44 12 -64 12C-82 14 -98 10 -118 6Z','shadow'),{flip})
  }
  // Birds
  k.tone = last ? 1 : 0
  k.strokes([[-300,-120,1],[-262,-146,.8],[-330,-164,.65],[318,60,.9],[352,38,.7]].map(([x,y,s]) => { const X = middle+x, Y = cy+y; return `M${X-17*s} ${Y-5*s}Q${X-7*s} ${Y-11*s} ${X} ${Y}Q${X+8*s} ${Y-11*s} ${X+19*s} ${Y-8*s}` }),3)
  await pause()

  // The kite and the winding basket are on the far side of the ramp.
  k.tone = lit(h-1440)
  k.at(1017,h-533,1,() => {
    k.line('M-87 0C343 -122 -42 -519 171 -1021',2)
    k.form('M171 -1108L231 -1034L171 -934L114 -1034Z','gold')
    k.form('M171 -1108V-1034H114ZM231 -1034H171V-934Z','teal')
    k.line('M171 -934Q152 -889 203 -873T197 -792',3)
    for (const [x,y] of [[169,-910],[195,-878],[222,-841]]) k.form([[x-12,y-8],[x+14,y+11],[x+14,y-10],[x-11,y+9]],'coral')
  })
  k.tone = lit(h-893)
  k.at(1117,h-864,1,() => {
    for (const dx of [-5,5]) k.line(open([[dx,-655],[dx,-42]]),2.5)
    k.form('M-45 0H44L31 49H-29Z','wood')
    k.strokes(['M-43 0L0 -47L42 0','M-33 12H39M-28 30H34M-15 0V47M15 0V47'],3)
    traveller(k,-15,2,.92,'staff')
  })
  // Above the last storey nobody knows how it goes on.
  k.tone = 0
  k.seed(77)
  k.at(middle,top.base-high,1,() => {
    const R = radius(top.floor+1), d = band(R,-240,0)
    k.form(d,'wall',{line:1.300}); arcade(k,R,-120,74,9,{from:-84,to:84}); k.shade(d,u => (u-.5)*.6)
  })
  // The way lies on the paper and on what stands up there. It needs no white edge.
  const steps = (points, here, base) => k.loose(() => {
    const own = k.tone
    k.tone = here<count ? 1 : 0
    penAt(k,middle,base,() => trail(k,points,{done:here<count,width:5}))
    k.tone = own
  })
  const bodies = []
  for (const p of places) {
    const {floor:i} = p, R = radius(i), {crowd, front, after} = storeys[i%storeys.length]
    k.tone = tone(p.id)
    k.seed(p.id+9)
    k.boxes.set(p.id,[middle-150,p.base-(i ? 230 : 250),middle+150,p.base+(i ? 30 : 96)])
    // The storey with its stairs and the little towers that grow out of the wall on both sides
    k.at(middle,p.base,1,() => bodies.push(k.stand(p.id,() => {
      storey(k,i)
      stairs(k,i,crowd)
      // Two parts of the way belong to every storey.
      for (const here of i ? [i,i+1] : [1]) {
        const part = way[here]?.filter(([,y]) => y>p.base-high*.56 && y<p.base+R*bend+40).map(([x,y]) => [x-middle,y-p.base])
        if (part?.length) steps(part,here,p.base)
      }
      if (i%6===2 || i%6===3) {
        k.at(-R*.5,-12,1,() => {
          const crack = 'M0 5L-28 -65L-7 -112L-49 -166L-27 -199L-32 -248L14 -312'
          k.line(crack,10,'shadow')
          k.line(crack,3)
          for (let j=1;j<5;j++) k.at(-22,-67*j,1,() => {
            k.form(box(-38,-6,82,12),'wood')
            for (const a of [-30,31]) k.form(oval(a,0,3),'gold')
          },{turn:j%2 ? -.38 : .25})
        })
      }
    })))
    await pause()
    for (const side of [-1,1]) {
      k.at(middle+side*(R-9),p.base,1,() => k.stand(p.id,() => wing(k,i,side),{late:true}),{flip:side<0})
    }
    // The place itself: what stands in front of it. Its foot is hidden behind the edge of the
    // storey below.
    const out = i ? radius(i-1)+13 : 0, above = [...ring(out,-5),[out+90,-high-90],[-out-90,-high-90]]
    if (front) k.at(middle,p.base,1,() => k.stand(p.id,() => i ? k.clip(above,() => front(k,R)) : (front(k,R), steps([[0,R*bend+58],[0,R*bend+8]],0,p.base)),{late:true}))
    // That edge belongs in front of all this.
    if (i) {
      const below = places[i-1]
      k.tone = tone(below.id)
      k.at(middle,p.base,1,() => k.stand(below.id,() => { fence(k,out,2); for (const [angle,wide,long,fill] of storeys[(i-1)%storeys.length].edge ?? []) vine(k,out,angle,2,wide,long,fill) },{on:bodies[i-1]}))
      k.tone = tone(p.id)
    }
    if (after) k.at(middle,p.base,1,() => k.stand(p.id,() => after(k,R),{on:bodies[i]}))
    await pause()
  }
  // The first steps, up to the gate
  k.tone = count ? 1 : 0
  trail(k,way[0],{done:count>0,width:5})
  // The sea of clouds at the foot, and clouds where the tower gets lost
  k.seed(31)
  k.tone = last ? 1 : 0
  for (const [y,n,s] of [[h-122,5,1],[h-62,4,1.250],[h-6,4,1.500]]) for (let i=0; i<=n; i++) { const x = (i+(n%2 ? .1 : .5))*w/n; if (y<h-100 && Math.abs(x-middle)<190) continue; m.cloud(k,x,y,roll.of(330,430)*s,roll.of(70,104)*s,{line:1.800,dots:1}) }
  k.tone = 0
  for (const [dx,dy,wide,tall] of [[-90,-330,470,70],[120,-262,430,64],[-160,-196,360,54],[170,-150,330,50],[0,-404,380,66]]) m.cloud(k,middle+dx,top.base-high+dy+70,wide,tall,{fill:'mist',line:1.400,dots:.8})
  k.write('?',middle,top.base-high-286,90,{align:'center',edge:'paper'})
  k.tone = tone(1)
  for (const side of [-1,1]) k.at(side>0 ? w : 0,h,1,() => {
    k.form('M0 0V-501L69 -333L104 -362L120 -193L167 -236L214 -125L327 -166L365 0Z','ink')
    k.flat('M17 -407L69 -333L104 -362L74 -274ZM144 -181L167 -236L214 -125L177 -162Z','wine')
  },{flip:side>0})
  k.at(328,h-138,1,() => {
    k.form(box(-8,-92,16,207),'wood')
    k.form('M-101 -70H67L105 -35L67 0H-101Z','floor')
    k.write(t('Noch weit','Still far'),-10,-24,31,{align:'center',most:146})
  },{turn:-.17})
  // A ruler with the chapters
  for (const p of places) {
    const known = tone(p.id)>0, y = p.base+radius(p.floor)*0, ink = known ? 'sun' : 'ink'
    k.tone = known ? 1 : 0
    pen.strokeStyle = k.color(ink)
    pen.lineWidth = 2
    pen.beginPath()
    pen.moveTo(96,y); pen.lineTo(96,y-high+10); pen.moveTo(84,y); pen.lineTo(108,y); pen.moveTo(84,y-high+10); pen.lineTo(108,y-high+10)
    for (let i=1; i<8; i++) { pen.moveTo(96,y-i*high/8); pen.lineTo(i===4 ? 110 : 103,y-i*high/8) }
    pen.stroke()
    k.write(arcs[p.floor].range,118,y-high/2+9,25,{tint:ink,edge:known ? 'sky' : 'paper'})
  }
  k.tone = 1
  title(k,middle,172,430,'Pick Me Up',words,{size:58,fill:'roof',tint:all ? 'sun' : 'ink',above:t('Turmriss','Plan of the tower')})
  frame(k,w,h)
}

// Small independent flaps change the outline and give each age its own masonry.
function wing(k,i,side) {
  const age = i%6
  if (age===0) {
    k.form('M-55 13L-35 -300H24L97 -12L65 14Z','wall')
    k.form('M25 -301L96 -12L65 14L-5 -276Z','dark')
    k.dots('M25 -301L96 -12L65 14L-5 -276Z',.43)
    bay(k,8,-222,66,100,{windows:3})
    for (let j=0;j<4;j++) k.line(open([[-44,-165+j*39],[23+9*j,-163+j*39]]),3)
  } else if (age===1) {
    k.form('M-14 -36V-189H117V-26H99V-85C99 -161 22 -166 22 -75L24 -32Z','pale')
    k.form(box(-19,-201,145,22),'teal')
    cypress(k,72,-201,91)
    cypress(k,43,-201,51)
    m.bush(k,98,-202,1.9)
    for (let j=0;j<5;j++) k.form(oval(106+j*4,-204+j*18,6,16),'teal')
  } else if (age===2) {
    k.form('M-39 1V-272H81V-41L37 1Z','wall')
    k.form('M49 -1V-268H81V-41Z','dark')
    for (const x of [-43,-6,31,68]) k.form(box(x,-297,23,37),'pale')
    k.form(box(-45,-261,137,19),'pale')
    for (const y of [-206,-142,-73]) k.flat(box(6,y,9,38),'shadow')
    m.banner(k,38,-277,2.1,{fill:'teal'})
    if (side>0) {
      k.form('M24 -98L133 -152L144 -119L48 -78Z','night')
      k.form(oval(105,-141,21,9),'wood')
      k.form(oval(108,-150,6,8),'cloud')
    }
  } else if (age===3) {
    k.form('M-46 -77V-202H13L29 -209L35 -192H90L69 -166L81 -157L53 -147Q-14 -141 -16 -79Z','dark')
    k.form('M-45 -209H30L39 -202L104 -211L91 -189H-44Z','pale')
    for (const x of [19,57,81]) k.line(open([[x,-205],[x,-237]]),3)
    k.line('M-4 -239Q53 -218 81 -237L113 -253',3)
    k.form('M24 -107L47 -99L36 -79Z','wall')
    k.form('M51 -39L76 -33L71 -19L49 -13Z','wall')
  } else if (age===4) {
    k.form('M-37 -18Q88 -29 84 -173H115Q116 23 -39 12Z','dark')
    turret(k,100,-120,88,137,{roof:'teal',top:'dome',windows:2})
    k.form(oval(100,-218,29),'gold')
    for (let j=0;j<3;j++) k.flat(oval(100+14*Math.sin(j*TAU/3),-218-14*Math.cos(j*TAU/3),8),'night')
    k.line('M102 -283V-343',3)
    k.form(oval(102,-347,8),'gold')
  } else {
    k.form('M-26 8L-11 -144H158L109 -88L42 -59Z','dark')
    k.dots('M-15 -134H135L45 -65Z',.47)
    for (const [x,s] of [[126,1.65],[80,2.2],[11,2.8]]) m.house(k,x,-148,s,{wall:'pale',roof:x===80 ? 'teal' : 'roof'})
    k.form(box(-16,-152,178,17),'pale')
  }
  traveller(k,-51,-25,.85,side>0 ? 'staff' : 'shield')
}

// A smaller cousin of the kite behind the ramp. The bows swing with the tail.
const kite = {name:'kite',paths:[
  ['M50 54C50 67 31 68 38 79S58 85 48 98','none'],
  ['M39 69L32 62L29 69L47 73L46 65ZM43 84L40 76L34 82L47 93L52 86Z','#ef694a'],
  ['M50 3L73 25L50 55L27 25Z'],
  ['M50 3V25H27ZM50 25H73L50 55Z','#249a90'],
  ['M50 13L59 25L50 38L41 25Z','#fff2c7']
]}

export function air({drift,places,here,tone}) {
  // The ramp fills the screen on a phone. Bring scraps of cloud across its edges.
  for (const side of [-1,1]) {
    drift('wisp',middle+side*275,here.base-216+side*46,157,'#fff6dc',9+side,-side*132,-16,0,.92)
    drift('gull',middle-164,here.base-355+side*18,side<0 ? 44 : 33,'#472032',10+side,305,-52,6,1)
    drift('star',middle+side*62,here.base-105,32,tone(here.id) ? '#fff69b' : '#aa552b',3.3+side*.45,6,-36,65)
  }
  drift(kite,middle+143,here.base-133,122,'#ffbe31',6.8,31,-68,12,1)
  for (const p of places.filter(p => Math.abs(p.floor-here.floor)<=5)) {
    const sign = p.floor%2 ? -1 : 1
    drift('cloud',middle+sign*(p.r+125),p.base-107,203,tone(p.id) ? '#fff1db' : '#cbb799',17+p.floor%4,sign*83,-9,0,.62)
    if (!tone(p.id)) continue
    drift('ember',middle-124,p.base-58,18,'#fff09c',5,-24,-138,45)
    if (p.floor%storeys.length===3) {
      for (let i=0;i<5;i++) {
        drift('rain',middle+p.r*(.63+i*.041),p.base+58,53,'#fffcee',1.8+i*.13,3,226)
      }
    }
  }
}
