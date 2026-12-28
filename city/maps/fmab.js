// The sheet of an alchemist. Eight places lie on a ring, the ninth in its middle. Every arc you
// finish charges a part of the circle, and when everything is done the whole of it glows. The
// circle is an own drawing, and so are the places.
// Before you draw it anew: read AGENTS.md in this folder and the plan in fmab.md.
import { TAU, dice, between, box, flow, oval } from './kit.js'
import { compass, frame, title } from './paper.js'
import * as m from './motifs.js'

const size = [1600,1720], cx = 800, cy = 868, R = 556, r = 134, heart = 222
export const fonts = {'Old Standard TT':'../rewind/old-standard-tt-700.woff2'}
export const look = {face:'"Old Standard TT", Georgia, serif', names:{paper:'#f1e4c8', accent:'#ffd25a', lit:'#fff3d6', dark:'#1a2547', pale:'#7a6a58'}, hand:{paper:'#f3e6ca', ink:'#1c1420'}}
export const colors = {
  night:'#22315e', deep:'#182347', gold:'#f0b83c', glow:'#ffd976', red:'#a92a2c', spark:'#8fd8ff', sky:'#8cc9e6', leaf:'#8fb35a', grass:'#a9c766', pine:'#3f7461', wood:'#64412f', sand:'#e8c78a', rock:'#c4744a', brick:'#a4523f',
  stone:'#b9b2ae', wall:'#f4e6c6', roof:'#b8452f', water:'#5fa9c9', ice:'#d5ebf2', cloud:'#fffaf0', dusk:'#ef9a52', ember:'#c94a34', steel:'#8c9bb0', mist:'#e5dcc8', straw:'#e3b65a', pink:'#e8a0a8', field:'#dcc06a'
}
const open = points => Object.assign(points,{closed:false})
const at = (angle, far) => [cx+Math.cos(angle)*far,cy+Math.sin(angle)*far]
const fill = (k, tint) => k.flat(box(-240,-240,480,480),tint)
const fade = (k, tint, amount) => k.shade(box(-240,-240,480,480),amount,{tint})

// What you see through the round windows: first the picture behind the glass, then what stands in
// front of it. That part steps out of the window and stands up, so it may be a little wider. 0, 0
// is the middle of the window, the ground lies near 50 and the lower rim near 130.
const views = [
  // A farm on a green hill
  [k => {
    fill(k,'sky'); fade(k,'cloud',(u,v) => v*1.050-.28); m.cloud(k,-66,-58,104,28); m.cloud(k,74,-74,82,22); m.cloud(k,20,-26,60,14)
    for (const [d,tint] of [['M-150 40C-100 6 -60 12 -20 26C30 0 90 -6 150 24V150H-150Z','pine'],['M-150 62C-90 30 -40 34 10 44C60 26 110 30 150 50V150H-150Z','leaf']]) { k.form(d,tint,{open:true}); k.shade(d,(u,v) => (u-.3)*.5) }
    const hill = 'M-150 98C-90 46 40 26 150 82V150H-150Z'; k.form(hill,'grass',{open:true,line:1.800}); k.shade(hill,(u,v) => (v-.4)*.9)
    k.form('M40 48C36 70 10 84 -6 150H62C52 110 56 76 52 48Z','sand',{line:1.400})
  }, k => {
    k.form('M44 50V6L88 2V46Z','wall',{line:1.600,dots:.3}); k.form('M14 4L44 -28L92 -32L98 0L54 5L42 -10Z','red',{line:1.600}); k.dots('M44 -28L92 -32L98 0L58 4Z',.24); m.gable(k,36,50,44,44,{wall:'wall',roof:'red',rows:2,lit:[1]}); k.flat(box(58,16,8,11)+box(74,14.500,8,11)+box(58,33,8,11)+box(74,31.500,8,11),'ink'); k.form(box(70,-48,12,22),'stone',{line:1.400})
    m.tree(k,-62,66,4); k.strokes(['M-44 14V58','M-32 16V58'],1.500); k.form(box(-48,57,20,4),'wood',{line:1.200})
    for (const [x,y,s] of [[-100,82,1],[-82,94,1.150],[-8,72,.8]]) k.at(x,y,s,() => { k.strokes(['M-5 0V6','M5 0V6'],2); k.form(m.puffs(0,-4,11,7,8,k.roll),'cloud',{line:1.300}); k.form(oval(-12,-6,4,3.300),'stone',{line:1.200}) })
    for (let i=0; i<5; i++) k.strokes([`M${64+i*15} ${66+i*4}V${51+i*4}`,`M${64+i*15} ${57+i*4}l15 4`],2.200,'wood')
  }],
  // Bricks, smoke and a light in the cellar
  [k => {
    fill(k,'night'); fade(k,'deep',(u,v) => .8-v); k.form(oval(-70,-70,24),'glow',{line:1.500}); k.shade(oval(-70,-70,24),(u,v) => (u+v-1)*.9); k.flat([[-20,-100],[34,-92],[88,-64],[-108,-22],[104,-24],[4,-64],[62,-112]].map(([x,y]) => oval(x,y,1.700)).join(''),'cloud')
    k.flat(box(-150,56,300,100),'deep'); k.flat(box(-150,98,300,60),'night'); k.shade(box(-150,96,300,60),() => .3)
  }, k => {
    for (const [x,h] of [[46,72],[70,58]]) { k.form(`M${x-8} -20L${x-6} ${-20-h}H${x+6}L${x+8} -20Z`,'brick',{line:1.500}); k.dots(`M${x} -20V${-20-h}H${x+6}L${x+8} -20Z`,.42); k.form(box(x-8,-24-h,16,6),'stone',{line:1.200}); const smoke = m.puffs(x+16,-38-h,20,10,9,k.roll); k.form(smoke,'steel',{line:1.300}); k.shade(smoke,(u,v) => v*.7) }
    m.block(k,0,58,184,86,{wall:'brick',cap:'stone',rows:3,cols:8,lit:[3,12]}); k.form('M-34 -28L0 -52L34 -28Z','brick',{line:1.600}); k.dots('M6 -48L34 -28H6Z',.4); k.form(oval(0,-36,11),'cloud',{line:1.400}); k.write('5',0,-29,20,{align:'center'})
    const wall = 'M-112 98V52H112V98Z'; k.form(wall,'stone',{line:1.700}); k.shade(wall,(u,v) => u*.4+v*.4-.1); k.form(box(-115,46,230,8),'steel',{line:1.400}); for (const x of [-34,34]) k.form(box(x-8,34,16,66),'stone',{line:1.600}); k.form(box(-26,52,52,48),'ink',{line:0}); m.fence(k,0,98,52,44,{step:7,tint:'steel'})
    k.form(box(-98,64,34,12),'red',{line:1.500}); k.strokes(['M-86 64V76','M-76 64V76'],1.500); k.shade('M-98 76H-64L-50 98H-112Z',(u,v) => .8-v*.7,{tint:'red'}); const wire = []; for (let i=0; i<18; i++) wire.push(`M${-109+i*12.500} 46a6 7 0 1 1 7 1`); k.loose(() => k.strokes(wire,1.300,'steel'))
  }],
  // The town of the mechanics and the island in the lake
  [k => {
    fill(k,'dusk'); fade(k,'glow',(u,v) => v*.9-.2)
    k.form('M-150 -40L-118 -52L-100 -20L-84 6L-92 60H-150Z','rock',{line:1.700}); k.shade('M-150 -40L-118 -52L-100 -20L-84 6L-92 60H-150Z',(u,v) => u-.3); k.form('M6 60L-6 14L4 -30L22 -58L40 -60V60Z','rock',{line:1.700}); k.shade('M6 60L-6 14L4 -30L22 -58L40 -60V60Z',(u,v) => u*.8); k.strokes(['M-140 -20L-112 -26','M-146 6L-100 0','M-144 32L-94 30','M8 -20H30','M2 12L30 8','M8 38H30'],1.200)
    k.flat(box(-150,56,160,100),'sand')
    // On the other side the lake
    k.clip('M12 -150L-2 -40L16 10L0 60L10 150H150V-150Z',() => {
      fill(k,'sky'); fade(k,'cloud',(u,v) => v-.4); m.cloud(k,76,-70,86,24); m.peak(k,60,14,100,58,{fill:'pine',snow:0}); m.peak(k,118,14,90,72,{fill:'pine',snow:0}); k.form(box(-10,12,170,140),'water',{line:1.500}); k.strokes(['M20 40q7 -5 14 0t14 0','M96 62q7 -5 14 0t14 0','M30 92q7 -5 14 0t14 0','M88 104q7 -5 14 0'],1.500,'cloud')
      k.form('M34 60C38 42 56 36 76 38C98 38 112 48 114 60C96 70 52 70 34 60Z','leaf',{line:1.600}); k.shade('M34 60C38 42 56 36 76 38C98 38 112 48 114 60C96 70 52 70 34 60Z',(u,v) => v-.4)
    })
    k.line(open([[12,-150],[-2,-40],[16,10],[0,60],[10,150]]),5,'ink',true); k.line(open([[12,-150],[-2,-40],[16,10],[0,60],[10,150]]),2.400,'paper',true)
  }, k => {
    const gear = (x, y, s, tint) => k.at(x,y,s,() => { for (let i=0; i<9; i++) k.at(0,0,1,() => k.form(box(-3,-17,6,8),tint,{line:1.100}),{turn:i*TAU/9}); k.form(oval(0,0,12),tint,{line:1.500}); k.shade(oval(0,0,12),(u,v) => (u+v-.9)*.8); k.form(oval(0,0,4.500),'ink',{line:0}) })
    for (const [x,y] of [[-52,-24],[-90,-2]]) k.form(box(x-3,y,6,52),'steel',{line:1.300}); gear(-52,-34,1.750,'steel'); gear(-90,-8,1.150,'gold')
    for (const [x,y,w,h,c] of [[-88,62,34,34,'wall'],[-52,58,30,42,'stone'],[-20,62,32,32,'wall']]) { m.block(k,x,y,w,h,{wall:c,rows:2,cols:2,lit:[k.roll()>.5 ? 0 : 3]}); k.form(`M${x-w/2-4} ${y-12}H${x+w/2+4}L${x+w/2} ${y-20}H${x-w/2}Z`,'red',{line:1.200}) }
    k.form('M-34 96L-14 78L-10 82L-30 100Z M-17 74A9 9 0 1 1 -6 85L-10 80A4 4 0 1 0 -13 77Z','steel',{line:1.300}); m.cactus(k,-90,96,1.500)
    for (const [x,y,s] of [[52,50,1.500],[96,50,1.450],[84,44,1.750],[64,46,1.750],[74,57,1.900]]) m.tree(k,x,y,s); m.boat(k,50,98,1.500)
  }],
  // Riders from the east
  [k => {
    fill(k,'glow'); fade(k,'dusk',(u,v) => .8-v*1.050); k.form(oval(38,-14,46),'cloud',{line:1.600}); k.shade(oval(38,-14,46),(u,v) => (v-.35)*.8,{tint:'dusk'})
    for (const [d,tint] of [['M-150 34C-100 6 -40 8 0 26C40 6 100 4 150 26V150H-150Z','straw'],['M-150 70C-80 34 -20 40 40 58C90 34 130 38 150 50V150H-150Z','sand']]) { k.form(d,tint,{open:true,line:1.700}); k.shade(d,(u,v) => Math.abs(u-.42)*.5) }
    m.dune(k,-104,128,120,26); m.dune(k,70,136,150,30)
  }, k => {
    k.at(-70,26,1,() => { m.pagoda(k,0,0,2.100,{floors:4,roof:'red'}); m.pagoda(k,40,4,1.300,{floors:3,roof:'red'}) })
    for (const [x,y,h,broken] of [[82,44,58],[104,50,44,1],[122,46,30,1]]) m.pillar(k,x,y,13,h,{fill:'wall',broken}); k.form('M74 -16H114V-24H74Z','wall',{line:1.400})
    for (const [x,y,s] of [[-74,80,1.250],[-26,88,1.350],[26,92,1.450]]) k.at(x,y,s,() => { k.form('M-20 0V-14C-24 -18 -22 -26 -16 -26C-12 -34 -4 -34 -1 -26C3 -34 11 -34 13 -25C18 -24 20 -30 20 -38L27 -40L31 -36L25 -34C25 -24 22 -16 16 -14V0H12.500V-12H-15.500V0Z','wood',{line:1.300}); k.dots('M-20 0V-14L16 -16V0H12.500V-12H-15.500V0Z',.36); k.form('M-9 -27H7L9 -17H-11Z','red',{line:1.100}); k.form('M-6 -26Q-7 -40 -1 -41Q5 -40 4 -26Z','cloud',{line:1.200}); k.form(oval(-1,-44,4.500),'sand',{line:1.200}); k.form('M-9 -45Q-1 -54 7 -45Z','gold',{line:1.200}) })
  }],
  // A door in an empty white room
  [k => {
    fill(k,'cloud'); for (let i=1; i<9; i++) k.line(oval(0,30,i*24+16,i*20+12),1,'stone'); fade(k,'stone',(u,v) => Math.hypot(u-.5,v-.5)*1.100-.32)
    k.form(oval(0,86,96,17),'stone',{line:1.500}); k.shade(oval(0,86,96,17),(u,v) => .4)
  }, k => {
    k.form('M-66 84V-78Q0 -112 66 -78V84Z','stone',{line:2}); k.shade('M-66 84V-78Q0 -112 66 -78V84Z',u => (u-.5)*1.050); k.form('M-52 82V-68Q0 -92 52 -68V82Z','ink',{line:0})
    for (const side of [-1,1]) k.at(0,0,1,() => {
      const door = 'M12 82V-79Q34 -77 52 -68V82Z'; k.form(door,'steel',{line:1.700}); k.shade(door,(u,v) => u*.5-.05)
      k.form('M12 82V-79L4 -72V90Z','wall',{line:1.300}); for (const [y,s] of [[-44,1],[4,1],[52,1]]) k.at(32,y,s,() => { k.form('M0 -19L14 0L0 19L-14 0Z','stone',{line:1.400}); k.form('M0 -11L8 0L0 11L-8 0Z','gold',{line:1.200}); k.form(oval(0,0,2.700),'ink',{line:0}) }); k.strokes(['M18 -64V72','M46 -60V72'],1.100)
    },{flip:side<0})
    for (const [x,y,s] of [[-6,70,1],[4,84,1.250],[-14,92,1.150],[14,96,1.100]]) { const d = m.puffs(x,y,14*s,8*s,8,k.roll); k.form(d,'deep',{line:1.200}); k.shade(d,(u,v) => v*.6) } k.strokes(['M-2 60Q-10 30 2 4T-1 -50','M3 60Q9 34 3 14'],1.800,'steel')
  }],
  // A town that burned down
  [k => {
    fill(k,'ember'); fade(k,'dusk',(u,v) => v*1.200-.25); k.form(oval(-52,-6,34),'glow',{line:1.500})
    for (const [x,y,s] of [[24,-40,1.200],[84,-60,1.450],[-90,-66,1]]) { for (let i=0; i<4; i++) { const d = m.puffs(x+i*9*s,y-i*20*s,(16+i*5)*s,(10+i*3)*s,8,k.roll); k.form(d,'deep',{line:1.200}); k.shade(d,(u,v) => v*.8) } }
    k.flat(box(-150,40,300,120),'sand'); const ground = 'M-150 72C-90 46 -20 52 30 48C80 44 120 52 150 54V150H-150Z'; k.form(ground,'sand',{open:true,line:1.700}); k.shade(ground,(u,v) => v*.5+.05)
  }, k => {
    const broken = (d, tint = 'wall') => { k.form(d,tint,{line:1.700}); k.shade(d,u => (u-.38)*.9) }
    broken('M-122 66V-2L-108 -10L-102 6L-88 -6L-80 10V66Z'); broken('M-70 64V-14C-70 -46 -44 -58 -30 -60L-38 -36L-22 -44L-16 -20L-2 -30V64Z','sand'); broken('M22 64V-34H42V-20H54V-34H66L70 -8L82 -14V64Z'); broken('M88 68V12L98 2L103 15L114 6L124 18V68Z','sand')
    k.flat('M-112 34V20A6 6 0 0 1 -100 20V34Z M-52 64V18A12 12 0 0 1 -28 18V64Z M34 14V-4A6 6 0 0 1 46 -4V14Z M56 64V32A8 8 0 0 1 72 32V64Z M98 46V32A5 5 0 0 1 108 32V46Z','ink')
    for (const [x,y,s] of [[-92,82,1.500],[-14,76,1.300],[62,82,1.700],[96,84,1.200],[-54,100,1.100]]) m.rock(k,x,y,s,'wall'); k.strokes(['M6 106Q8 94 6 84'],2.600,'pine'); k.form('M6 92Q-6 92 -9 82Q3 80 6 92Z M6 87Q18 86 20 75Q8 74 6 87Z','leaf',{line:1.300})
  }],
  // The wall in the north
  [k => {
    fill(k,'steel'); fade(k,'cloud',(u,v) => v*1.100-.2); m.peak(k,-86,50,170,170,{fill:'stone',snow:.5}); m.peak(k,92,50,170,190,{fill:'stone',snow:.52}); m.peak(k,4,44,130,98,{fill:'stone',snow:.4})
    const snow = 'M-150 66C-90 50 -30 68 20 58C70 50 110 66 150 56V150H-150Z'; k.form(snow,'cloud',{open:true,line:1.700}); k.shade(snow,(u,v) => (v-.2)*.4)
    const flakes = []; for (let i=0; i<46; i++) flakes.push(oval(k.roll.of(-130,130),k.roll.of(-130,120),k.roll.of(1.400,2.800))); k.form(flakes.join(''),'cloud',{line:.7})
  }, k => {
    let edge = 'M-117.500 84V-22'; for (let i=0; i<10; i++) edge += 'h13v9h10.500v-9'; const wall = edge+'V84Z'; k.form(wall,'ice',{line:2}); k.shade(wall,(u,v) => u*.36+v*.2-.12); k.strokes([-2,16,34,54].map(y => `M-117 ${y}H117`),1); const joints = []; for (let j=0; j<4; j++) for (let i=0; i<10; i++) joints.push(`M${-113+i*23.500+(j%2)*12} ${-2+j*18}v17`); k.strokes(joints,.9)
    for (const x of [-90,-50,50,90]) { k.form(box(x-9,6,18,14),'ink',{line:1.300}); k.form(`M${x-4} 9H${x+4}L${x+6} 28H${x-6}Z`,'steel',{line:1.300}); k.form(oval(x,28,6.500,4),'ink',{line:1.200}) }
    k.form('M-22 84V30A22 22 0 0 1 22 30V84Z','deep',{line:1.700}); k.strokes(['M0 10V84','M-22 48H22','M-11 14V84','M11 14V84'],1.500,'steel'); m.tower(k,0,-14,34,30,{wall:'ice',roof:'night',top:'wall',windows:1}); k.at(0,-54,1.900,() => m.banner(k,0,0,1,{fill:'night'}))
    const drift = 'M-120 84C-96 70 -40 88 -24 82Q0 90 24 82C50 72 92 86 120 78C118 94 60 102 0 102C-60 102 -118 98 -120 84Z'; k.form(drift,'cloud',{line:1.600}); k.shade(drift,(u,v) => (v-.3)*.5); for (const [x,y,s] of [[-96,96,1.400],[-72,104,1.600],[78,102,1.500],[100,96,1.400]]) m.pine(k,x,y,s,{snow:true})
  }],
  // Five minutes to twelve
  [k => {
    fill(k,'deep'); fade(k,'night',(u,v) => v*1.200-.1); k.form(oval(0,-34,86),'glow',{line:1.700}); k.shade(oval(0,-34,86),(u,v) => (u*.6+v*.6-.55)*.7,{tint:'dusk'}); k.flat([[-104,-60],[-94,-10],[104,-44],[112,2],[-60,-116],[70,-108],[-120,20]].map(([x,y]) => oval(x,y,1.900)).join(''),'cloud')
    k.flat(box(-150,56,300,100),'deep'); k.shade(box(-150,56,300,100),(u,v) => .5-v*.4,{tint:'steel'})
  }, k => {
    for (const [x,y,w,h,roof] of [[-103,66,46,46,'roof'],[-62,62,42,58,'steel'],[64,62,42,60,'roof'],[104,66,44,44,'steel']]) m.gable(k,x,y,w,h,{wall:'stone',roof,rows:2,lit:[k.roll()>.5 ? 0 : 3,1]})
    const tower = 'M-29 90V-70H29V90Z'; k.form(tower,'wall',{line:1.900}); k.shade(tower,u => (u-.45)*1.100); k.form('M-35 -68V-76H35V-68Z M-33 -8V-14H33V-8Z','stone',{line:1.400}); k.form('M-34 -76L0 -128L34 -76Z','night',{line:1.800}); k.dots('M0 -128L34 -76H8Z',.4); k.strokes(['M0 -128V-142'],2); k.form(oval(0,-41,24),'cloud',{line:2.200}); const ticks = []; for (let i=0; i<12; i++) { const a = i*TAU/12; ticks.push(`M${Math.cos(a)*18.500} ${-41+Math.sin(a)*18.500}L${Math.cos(a)*22} ${-41+Math.sin(a)*22}`) } k.strokes(ticks,1.900); k.at(0,-41,1,() => { k.at(0,0,1,() => k.form('M-1.700 3H1.700L1 -11H-1Z','ink',{line:.8}),{turn:-.04}); k.at(0,0,1,() => k.form('M-1.200 4H1.200L.6 -18H-.6Z','red',{line:.8}),{turn:-TAU/12}) }); k.flat('M-7 26V10A7 7 0 0 1 7 10V26Z M-8 90V56A8 8 0 0 1 8 56V90Z','ink'); k.form('M-7 26V10A7 7 0 0 1 7 10V26Z','glow',{line:1.300})
    for (const [x,y,w,h,roof] of [[-82,96,48,44,'steel'],[-39,102,42,40,'roof'],[39,102,42,42,'steel'],[82,96,48,46,'roof']]) m.gable(k,x,y,w,h,{wall:'wall',roof,rows:2,lit:[0,3]})
  }],
  // The palace under the black sun
  [k => {
    fill(k,'ember'); fade(k,'deep',(u,v) => .95-v*1.300); const rays = []; for (let i=0; i<40; i++) { const a = i*TAU/40, far = i%2 ? 128 : 172; rays.push(`M${Math.cos(a)*62} ${-104+Math.sin(a)*62}L${Math.cos(a)*far} ${-104+Math.sin(a)*far}`) } k.strokes(rays,5,'gold'); k.form(oval(0,-104,56),'glow',{line:1.800}); k.form(oval(0,-104,46),'ink',{line:0}); k.line(oval(0,-104,51),2,'cloud')
    m.cloud(k,-140,-30,130,30,{fill:'dusk'}); m.cloud(k,142,-44,130,30,{fill:'dusk'}); k.flat(box(-240,74,480,200),'stone'); k.shade(box(-240,74,480,200),(u,v) => .36-v*.6)
  }, k => {
    for (const side of [-1,1]) k.at(0,0,1,() => { const wing = 'M46 76V4H188V76Z'; k.form(wing,'cloud',{line:1.800}); k.shade(wing,u => u*.36); k.form('M42 4V-5H192V4Z','wall',{line:1.400}); k.flat([58,78,98,118,138].map(x => `M${x} 34V20a4.500 4.500 0 0 1 9 0V34Z M${x} 66V50h9V66Z`).join(''),'ink'); k.form('M150 76V-16H180V76Z','cloud',{line:1.600}); k.dots('M168 76V-16H180V76Z',.4); k.form('M146 -16L165 -44L184 -16Z','night',{line:1.500}); k.at(165,-42,1.400,() => m.banner(k,0,0,1,{fill:'red'})); k.flat('M160 20V4a5 5 0 0 1 10 0V20Z','ink') },{flip:side<0})
    k.form('M-50 78V-20H50V78Z','cloud',{line:2}); k.dots('M20 78V-20H50V78Z',.3); k.form('M-62 -18L0 -50L62 -18Z','wall',{line:1.900}); k.form('M-38 -23L0 -43L38 -23Z','night',{line:1.300}); k.form('M-34 -44C-34 -78 34 -78 34 -44Z','ice',{line:1.700}); k.dots('M4 -69C28 -68 34 -56 34 -44H10Z',.4); k.form(box(-38,-48,76,6),'wall',{line:1.300}); k.form(oval(0,-71,4),'gold',{line:1.300}); k.flat('M-11 78V26A11 11 0 0 1 11 26V78Z','ink'); for (const x of [-42,-24,24,42]) m.pillar(k,x,74,10,84,{fill:'cloud'})
    for (let i=0; i<6; i++) k.form(box(-56-i*12,78+i*13,112+i*24,14),i%2 ? 'wall' : 'cloud',{line:1.500}); for (const x of [-150,-178,150,178]) m.pine(k,x,112,1.700); k.form('M-22 78H22L52 160H-52Z','red',{line:1.400}); k.shade('M-22 78H22L52 160H-52Z',(u,v) => u*.4)
  }]
]
const later = [k => fill(k,'night'), k => k.write('?',0,34,110,{align:'center',tint:'glow'})]
// Old signs of the alchemists
const signs = [
  ['M0 -8L8 6H-8Z'],['M0 8L8 -6H-8Z'],['M0 -8L8 6H-8Z','M-6 1H6'],['M0 8L8 -6H-8Z','M-6 -1H6'],[oval(0,0,7),oval(0,0,1.500)],['M3 -8A8 8 0 1 0 3 8A9.500 9.500 0 0 1 3 -8Z'],
  [oval(0,-3,4.500),'M0 1.500V9','M-4 5.500H4','M-5 -9Q0 -5 5 -9'],[oval(0,-3,4.500),'M0 1.500V9','M-4 5.500H4'],[oval(-1.500,1.500,5),'M2 -2L8 -8','M3.500 -8H8V-3.500'],[oval(0,0,6.500),'M-6.500 0H6.500'],['M0 -8L6 1H-6Z','M0 1V9','M-4 5H4'],['M-3 -8V5Q-3 9 1 6','M-7 -5H2','M-3 0Q4 -4 5 1T2 9']
]
const roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII']

export function plan(arcs) {
  // The last place is the heart of the circle. All others share the ring.
  const n = arcs.length-1, places = arcs.map(({id},i) => {
    const angle = -TAU/4+i*TAU/n, [x,y] = i<n ? at(angle,R) : [cx,cy]
    return {id, i, angle, x, y, r:i<n ? r : heart, heart:i===n}
  })
  const way = list => list.map((p,i) => {
    if (!i) return [[p.x,p.y]]
    const q = list[i-1]
    if (!p.heart) return Array.from({length:33},(_,s) => at(between(q.angle,p.angle,s/32),R))
    // From the ring in a wide turn to the middle
    return flow([[q.x,q.y],at(q.angle+.34,R*.66),at(q.angle+1,R*.46),[p.x,p.y]])
  })
  return {size, folds:[4,2], zoom:1.04, places, way}
}

export async function draw(k, sheet) {
  const {places, tone, way, count, pause, t, words, arcs} = sheet, {pen} = k, [w,h] = size, n = places.length-1
  const known = i => tone(places[(i+n)%n].id)>0, all = places.every(p => tone(p.id)>0), circle = places.slice(0,n)
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  k.shade(box(0,0,w,h),(u,v) => Math.hypot(u-.5,v-.5)*.62-.2,{tint:'wood'})
  // The metal instrument rests on a carpenter's bench.
  k.form(box(28,28,w-56,h-56),'wood')
  for (let j=0;j<83;j++) {
    const y = 52+j*20
    k.line(open([[32,y],[422,y+Math.sin(j)*14],[924,y-3],[1568,y+7]]),j%9 ? 1 : 4,'brick')
  }
  k.form(oval(cx+19,cy+21,750),'deep')
  k.form(oval(cx,cy,752),'gold')
  k.form(oval(cx,cy,742),'paper')
  for (const [x,y] of [[121,332],[349,260],[1424,361],[1490,1363],[1248,1539],[584,1642],[179,1399]]) {
    k.form(oval(x,y,16),'steel')
    k.line(open([[x-8,y+7],[x+8,y-7]]),4)
  }
  k.at(1368,1595,1,() => {
    k.form(box(-159,-70,318,140),'sand')
    k.line(box(-148,-61,296,122),2)
    for (let i=0;i<9;i++) k.flat(box(-126+i*7,-47,3,69),'ink')
    for (const x of [-102,-60,-18]) k.form(oval(x,39,7),'wood')
  },{turn:.17})
  k.at(168,1443,1,() => {
    k.form('M-62 55L-49 -44L-15 -13L35 -11L63 -39L58 52Z','ink')
    for (const x of [-21,22]) k.flat(oval(x,13,9,6),'gold')
  })

  // Every place you know prints its part of the circle.
  const part = TAU/n, slice = (i, far) => [[cx,cy],...Array.from({length:19},(_,s) => at(-TAU/4+(i-.5+s/18)*part,far))]
  if (all) k.flat(oval(cx,cy,742),'night')
  else for (const p of circle) if (known(p.i)) k.flat(slice(p.i,742),'night')
  const lit = angle => all || known(Math.round((angle+TAU/4)/part))
  // Its edges run out in dots.
  for (const p of circle) if (!all && known(p.i)) for (const side of [-1,1]) if (!known(p.i+side)) k.shade(slice(p.i+side,742),(u,v,x,y) => { let a = Math.atan2(y-cy,x-cx)+TAU/4-p.angle-TAU/4; a = Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))-part/2; const far = a*Math.hypot(x-cx,y-cy); return Math.hypot(x-cx,y-cy)>741 ? 0 : far<0 ? 0 : .92-far/86 },{tint:'night'})
  await pause()

  // Lines of the circle. On a dark part they are gold, on the white one pale ink.
  const arc = (far, width, step = 10) => { for (let i=0; i<360/step; i++) { const a = i*step*TAU/360-TAU/4, on = lit(a+step/2*TAU/360); k.tone = on ? 1 : 0; k.line(open(Array.from({length:6},(_,s) => at(a+s*step*TAU/360/5,far))),width,on ? 'gold' : 'ink',true) } }
  for (const [far,width] of [[742,3.400],[734,1.200],[702,1.800],[410,1.500],[400,1.100],[300,2.200]]) arc(far,width)
  for (let i=0; i<360; i++) { const a = i*TAU/360-TAU/4; k.tone = lit(a) ? 1 : 0; const from = i%30===0 ? 710 : i%5 ? 728 : 720; k.line(open([at(a,from),at(a,734)]),i%5 ? 1 : 1.700,k.tone ? 'gold' : 'ink',true) }
  // Grooves and heads of rivets in the brass.
  for (const far of [315,327,358,366,384,395,646,652,695]) arc(far,1.2)
  for (let i=0;i<144;i++) {
    const a = i*TAU/144
    k.tone = lit(a) ? 1 : 0
    k.line(open([at(a,329),at(a+.037,353)]),1.6,k.tone ? 'gold' : 'ink')
    if (i%9===4) {
      const [x,y] = at(a,667)
      k.form(oval(x,y,11),'gold')
      k.line(open([[x-5,y+5],[x+5,y-5]]),2)
    }
  }
  for (let i=0;i<9;i++) {
    const a = i*TAU/9+.18, [x,y] = at(a,671)
    k.tone = lit(a) ? 1 : 0
    k.at(x,y,1.91,() => k.strokes(signs[i],1.6,k.tone ? 'glow' : 'ink'),{turn:a+TAU/4})
  }
  for (const p of circle.slice(0,n/2)) {
    const on = known(p.i) && known(p.i+n/2)
    k.tone = on ? 1 : 0
    for (const side of [-1,1]) {
      const a = at(p.angle,side*251), b = at(p.angle,side*399)
      k.line(open([a,b]),on ? 7 : 3,'ink')
      if (on) k.line(open([a,b]),3,'glow')
    }
  }
  await pause()


  // The way on the ring
  const d = list => { const path = new Path2D(); for (const points of list) points.forEach(([x,y],i) => path[i ? 'lineTo' : 'moveTo'](x,y)); return path }
  const lay = (list, on) => {
    if (!list.length) return
    const path = d(list)
    pen.save()
    pen.lineJoin = pen.lineCap = 'round'
    if (on) for (const [size,part] of [[118,.12],[86,.26],[58,.5]]) { pen.strokeStyle = k.screen(part,'gold'); pen.lineWidth = size; pen.stroke(path) }
    for (const [size,tint] of on ? [[32,'ink'],[26,'gold'],[9,'cloud']] : [[27,'ink'],[24,'paper'],[2,'ink']]) { pen.strokeStyle = k.color(tint); pen.lineWidth = size; if (!on && size===2) pen.setLineDash([3,11]); pen.stroke(path) }
    pen.restore()
  }
  k.tone = 0
  lay(way.slice(Math.max(1,count)),false)
  if (n>1 && !all) { const a = circle.at(-1), b = circle[0]; lay([Array.from({length:33},(_,s) => at(between(a.angle,b.angle+TAU,s/32),R))],false) }
  k.tone = 1
  const done = way.slice(1,count)
  if (all && n>1) { const a = circle.at(-1), b = circle[0]; done.push(Array.from({length:33},(_,s) => at(between(a.angle,b.angle+TAU,s/32),R))) }
  lay(done,true)
  // Lightning runs along the charged part. It has its own dice, because there is more and more of it.
  const sparks = dice(27)
  const bolt = (x, y, turn, long) => { const list = [[x,y]]; for (let i=1; i<6; i++) { const a = turn+sparks.of(-.95,.95), [px,py] = list.at(-1); list.push([px+Math.cos(a)*long/5,py+Math.sin(a)*long/5]) } k.line(open(list),7,'ink'); k.line(open(list),4.200,'spark'); k.line(open(list),1.300,'cloud') }
  if (all) for (const points of done) for (const u of [.36,.5,.64]) { const p = points[Math.round(points.length*u)]; if (!p) continue; const out = Math.atan2(p[1]-cy,p[0]-cx), side = sparks()>.5 ? 0 : TAU/2; bolt(...p,out+side,sparks.of(56,96)) }
  await pause()

  for (const p of places) {
    const far = p.r, own = tone(p.id), scale = p.heart ? 1 : far/132
    k.tone = own
    k.seed(p.id+9)
    if (p.heart && all) { const rays = []; for (let i=0; i<48; i++) { const a = i*TAU/48, long = i%2 ? 268 : 292; rays.push(`M${cx+Math.cos(a)*232} ${cy+Math.sin(a)*232}L${cx+Math.cos(a)*long} ${cy+Math.sin(a)*long}`) } k.strokes(rays,6,'gold') }
    if (own) {
      // The hinge and the open brass lip peek out behind the case.
      k.at(p.x,p.y,1,() => {
        k.form(oval(0,-far*.78,far*.69,far*.55),'gold',{line:3})
        k.form(oval(0,-far*.78,far*.62,far*.49),'deep')
        k.dots(oval(0,-far*.78,far*.62,far*.49),.22,'glow')
      },{turn:p.heart ? .54 : p.angle+.88})
    }
    k.form(oval(p.x,p.y,far+15),own ? 'gold' : 'paper',{line:2.400})
    k.shade(oval(p.x,p.y,far+15),(u,v) => (u*.6+v*.7-.62)*.9)
    const ticks = []; for (let i=0; i<72; i++) { const a = i*TAU/72; ticks.push(open([[p.x+Math.cos(a)*(far+(i%6 ? 9 : 5)),p.y+Math.sin(a)*(far+(i%6 ? 9 : 5))],[p.x+Math.cos(a)*(far+14),p.y+Math.sin(a)*(far+14)]])) } k.strokes(ticks,1.200)
    k.flat(oval(p.x,p.y,far),'paper')
    const [behind,front] = views[places.length===views.length ? p.i : p.heart ? 8 : p.i] ?? later
    k.at(p.x,p.y,scale,() => k.clip(oval(0,0,(far-1)/scale),() => behind(k)))
    k.line(oval(p.x,p.y,far),2.600)
    const [l,u,r,b] = k.bounds(() => k.at(p.x,p.y,scale,() => {
      k.stand(p.id,() => scenery(k,p))
      k.stand(p.id,() => front(k),{late:true})
      if (p.heart) k.stand(p.id,() => {
        k.form('M-67 160L-27 79H27L67 160Z','red')
        for (let j=0;j<6;j++) k.line(open([[-27-j*6,85+j*13],[27+j*6,85+j*13]]),2,'glow')
        for (const s of [-1,1]) {
          m.pillar(k,s*106,148,19,63)
          k.form(oval(s*106,77,13),'gold')
        }
      },{late:true})
    }))
    if (!own) k.at(p.x,p.y,far/132,() => lid(k,p))
    k.boxes.set(p.id,[Math.min(l,p.x-far-6),Math.min(u,p.y-far-13),Math.max(r,p.x+far+6),Math.max(b,p.y+far+27)])
    // The number and the episodes
    k.at(p.x,p.y+far+9,1,() => { k.form('M-74 -15H74L66 0L74 15H-74L-66 0Z',own ? 'red' : 'paper',{line:1.700}); k.write(`${roman[p.i] ?? p.i+1} · ${arcs[p.i].range}`,0,7.500,21,{align:'center',tint:own ? 'cloud' : 'ink'}) })
    await pause()
  }
  // Things from the table of the alchemist
  k.tone = 1
  k.at(1420,156,1.51,() => {
    k.form('M-9 -76V-48C-9 -34 -48 -14 -48 18C-48 46 -26 58 0 58C26 58 48 46 48 18C48 -14 9 -34 9 -48V-76Z','cloud',{line:2.200}); k.form('M-46 8C-30 -2 -16 16 0 8C16 0 30 14 46 6C50 40 28 54 0 54C-28 54 -50 40 -46 8Z','red',{line:1.600}); k.shade('M-46 8C-30 -2 -16 16 0 8C16 0 30 14 46 6C50 40 28 54 0 54C-28 54 -50 40 -46 8Z',(u,v) => (u*.7+v*.4-.4)); k.form(box(-13,-86,26,11),'wood',{line:1.700}); for (const [x,y,s] of [[-18,30,5],[4,22,3.500],[18,36,4.500],[-4,40,3]]) k.form(oval(x,y,s),'pink',{line:1.200}); k.strokes(['M-36 14C-37 0 -20 -14 -16 -24'],3,'paper')
    k.at(-112,46,1,() => { k.form('M-34 -22H34C34 4 20 14 0 14C-20 14 -34 4 -34 -22Z','stone',{line:1.900}); k.shade('M-34 -22H34C34 4 20 14 0 14C-20 14 -34 4 -34 -22Z',u => u-.35); k.form('M-39 -28H39V-20H-39Z','stone',{line:1.700}); k.form('M8 -28L30 -72L39 -68L20 -28Z','wood',{line:1.600}); k.form('M-16 14H16L22 24H-22Z','stone',{line:1.600}) })
    m.crystal(k,78,58,1.900,'gold')
  })
  k.at(202,1570,1.83,() => { k.form('M-86 26C-60 10 -26 10 0 26C26 10 60 10 86 26V-28C60 -44 26 -44 0 -28C-26 -44 -60 -44 -86 -28Z','cloud',{line:2.200}); k.dots('M0 26C26 10 60 10 86 26V-28C60 -44 26 -44 0 -28Z',.16); k.strokes(['M0 26V-28','M-72 -20C-54 -28 -30 -28 -14 -18','M-72 -8C-54 -16 -30 -16 -14 -6','M-72 4C-54 -4 -30 -4 -14 6'],1.500); k.at(42,-6,1.500,() => k.strokes([oval(0,0,12),'M0 -12L10.400 6H-10.400Z',oval(0,0,4)],1.300)); k.form('M70 -40C96 -78 104 -84 122 -92C118 -70 108 -56 78 -32L66 -26Z','red',{line:1.700}); k.strokes(['M66 -26L112 -82'],1.500) })
  compass(k,1440,1540,80,{star:'red',north:t('N','N')})
  title(k,262,132,330,'Fullmetal Alchemist',words,{size:36,fill:'red',tint:'cloud',above:t('Transmutationskreis','Transmutation circle')})
  frame(k,w,h)
}

function lid(k,p) {
  k.form(oval(0,0,133),'paper',{line:3})
  k.dots(oval(0,0,130),.14)
  k.form(oval(0,0,108),'paper')
  for (let j=0;j<12;j++) k.at(0,0,1,() => {
    k.form('M-8 -116L0 -128L8 -116L0 -111Z','paper')
    k.line('M-9 -87Q0 -101 9 -87',2)
  },{turn:j*TAU/12})
  k.at(0,0,6.6,() => k.strokes(signs[p.i%9],.84))
  if (p.heart) for (let i=0;i<3;i++) k.at(0,0,1,() => k.form(oval(0,-72,8),'ink'),{turn:i*TAU/3})
}

function scenery(k,p) {
  if (p.heart) {
    for (const x of [-115,115]) {
      m.tower(k,x,17,50,105,{wall:'stone',roof:'gold',windows:3})
      m.dome(k,x,-82,.89,{roof:'gold'})
    }
  } else if ([0,3,6].includes(p.i)) {
    const snow = p.i===6
    m.peak(k,-39,18,151,87,{fill:snow ? 'steel' : 'pine',snow:snow ? .66 : .17})
    m.peak(k,46,16,156,66,{fill:snow ? 'ice' : 'grass',snow:.18})
  } else if (p.i===4) {
    for (const s of [-1,1]) m.pillar(k,s*83,39,15,120,{fill:'stone'})
  } else {
    for (let j=0;j<6;j++) {
      const x = j*37-92
      m.gable(k,x,17,37,35+(j*33+p.i*15)%39,{wall:p.i===5 ? 'brick' : 'stone',roof:'deep',rows:2,cols:2})
    }
  }
}

export function air({drift,places,here,tone}) {
  for (const p of places) {
    if (p.heart || !tone(p.id)) continue
    const a = p.angle+.32, [x,y] = at(a,R)
    drift('star',x,y,34,'#fff5b4',4+p.i*.42,-Math.sin(a)*67,Math.cos(a)*67,87)
    drift('ember',p.x+84,p.y+31,12,'#ffe188',5+p.i*.61,8,-73,97)
  }
  for (let i=0;i<3;i++) drift('ring',1428-i*9,200,12+i*7,'#fff6d6',3.3+i*.55,4,-66)
  // Highlights run along the brass rim, including the larger central window.
  for (let i=0;i<5;i++) {
    drift('orbit',here.x,here.y,i%2 ? 22 : 32,i%2 ? '#ffcd48' : '#fff3aa',here.heart ? 28 : 19,here.r+8,0)
  }
  for (const side of [-1,1]) drift('spark',here.x+side*82,here.y-57,31,'#ffd85b',4.4+side*.6,14,-44,73)
  if (places.every(p => tone(p.id)===1)) for (let i=0;i<8;i++) {
    const [x,y] = at(TAU*i/8,270)
    drift('light',x,y,44,'#99dbff',4+i*.44,0,3,49)
  }
}
