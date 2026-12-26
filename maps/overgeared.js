// The mine of Overgeared, cut open from the side. Every stage is one gallery, and a new stage
// digs a new one below all others. The way goes down with the rails and the shafts, from the
// first anvil under the moon to the light at the bottom. What lies in the galleries is invented.
// Before you draw it anew: read AGENTS.md in this folder and the plan in overgeared.md.
import { TAU, between, box, flow, oval } from './kit.js'
import { frame, title, trail } from './paper.js'
import * as m from './motifs.js'

const wide = 1500, sky = 620, high = 312, foot = 260, left = 150, right = wide-150
export const fonts = {'Abril Fatface':'../rewind/abril-fatface.woff2'}
export const look = {face:'"Abril Fatface", Georgia, serif', names:{paper:'#f7ead0', ink:'#1d1026', pale:'#7a6d6a', accent:'#e2562b', desk:'#120b18', lit:'#fff4dc', dark:'#1d1026'}, hand:{paper:'#f7ead0', ink:'#1d1026'}}
export const colors = {
  sky:'#5b2f86', moon:'#f4dfa0', earth:'#4d2c4a', deep:'#33203c', rock:'#6d4460', cave:'#241631', glow:'#ff8a2b', fire:'#ffcf4a', red:'#e2562b', gold:'#f2b632', wood:'#a5673a', beam:'#8a5230', leaf:'#5fa25a', pine:'#3f7f5c', stone:'#a98fa6', steel:'#8fa3b8',
  cloud:'#fff4e0', wall:'#e9d3b4', roof:'#b0452f', ice:'#8fe0e6', green:'#7be0a0', pink:'#f07fb0', violet:'#a883e6', water:'#5fbfd6', sand:'#dcb57c', straw:'#e6b85a', mist:'#eadfd6', grass:'#6faf5e'
}
const shaftAt = i => [312,1304,271,1116,192,1255,361,1150][i%8]
const open = points => Object.assign(points,{closed:false})

// --- Things in the mine ----------------------------------------------------------------------

function lantern(k, x, y, s = 1) {
  k.at(x,y,s,() => {
    k.strokes(['M0 -16V-8'],1.400)
    k.shade(oval(0,1,31),(u,v) => .9-Math.hypot(u-.5,v-.5)*1.900,{tint:'glow'})
    k.form('M-5 -8H5L6 6H-6Z','fire',{line:1.300}); k.form('M-6.500 -9H6.500V-6H-6.500Z M-6.500 5H6.500V8.500H-6.500Z','steel',{line:1})
  })
}
function anvil(k, x, y, s = 1) {
  k.at(x,y,s,() => {
    k.form('M-16 0V-14H16V0Z','wood',{line:1.300}); k.strokes(['M-8 -14V0','M2 -14V0','M10 -14V0'],.8)
    k.form('M-9 -14Q-7 -20 -9 -23H-27Q-20 -33 -10 -33H22V-26Q14 -23 11 -14Z','steel',{line:1.500}); k.dots('M2 -14L3 -24L22 -30V-26Q14 -23 11 -14Z',.46)
  })
}
const hammer = (k, x, y, s, turn = 0) => k.at(x,y,s,() => { k.form('M-1.800 0V-30H1.800V0Z','wood',{line:1.200}); k.form('M-9 -30V-39H9V-30Z','steel',{line:1.400}); k.dots('M2 -30V-39H9V-30Z',.46) },{turn})
const sword = (k, x, y, s, turn = 0, fill = 'steel') => k.at(x,y,s,() => { k.form('M-3.200 0V-40L0 -47L3.200 -40V0Z',fill,{line:1.200}); k.dots('M0 0V-47L3.200 -40V0Z',.36); k.form('M-9 0H9V3.500H-9Z','gold',{line:1.100}); k.form('M-1.700 3.500H1.700V12H-1.700Z','wood',{line:1}); k.form(oval(0,14,2.600),'gold',{line:1}) },{turn})
const shield = (k, x, y, s, fill = 'red') => k.at(x,y,s,() => { const d = 'M-13 -30Q0 -34 13 -30Q15 -10 0 0Q-15 -10 -13 -30Z'; k.form(d,fill,{line:1.500}); k.shade(d,u => (u-.45)*1.100); k.form('M0 -26L3.500 -18L11 -17L5.500 -12L7 -5L0 -9L-7 -5L-5.500 -12L-11 -17L-3.500 -18Z','gold',{line:1}) })
function cart(k, x, y, s, load = 'gold', flip) {
  k.at(x,y,s,() => {
    const heap = m.puffs(0,-24,20,9,9,k.roll,.24); k.form(heap,load,{line:1.300}); k.shade(heap,(u,v) => (u*.5+v*.8-.6))
    k.form('M-24 -24H24L19 -5H-19Z','steel',{line:1.600}); k.dots('M4 -24H24L19 -5H4Z',.44); k.form('M-26 -26.500H26V-22H-26Z','steel',{line:1.300})
    for (const px of [-12,12]) { k.form(oval(px,-3,6.500),'wood',{line:1.300}); k.form(oval(px,-3,2),'steel',{line:1}) }
  },{flip})
}
const chest = (k, x, y, s) => k.at(x,y,s,() => { k.form('M-18 0V-15H18V0Z','wood',{line:1.500}); k.dots('M4 0V-15H18V0Z',.4); k.form(m.puffs(0,-17,15,5,9,k.roll),'gold',{line:1.100}); k.form('M-18 -16Q-20 -32 -4 -34H10Q22 -32 18 -16L14 -18Q15 -28 8 -29H-4Q-13 -28 -14 -18Z','wood',{line:1.400}); k.form('M-3 -12H3V-5H-3Z','gold',{line:1.100}) })
const coins = (k, x, y, w, h) => { const d = `M${x-w/2} ${y}Q${x-w*.3} ${y-h*.7} ${x-w*.06} ${y-h}Q${x+w*.26} ${y-h*.8} ${x+w/2} ${y}Z`; k.form(d,'gold',{line:1.500}); k.shade(d,(u,v) => (u-.35)*.9); const list = []; for (let i=0; i<w/7; i++) { const u = k.roll.of(.12,.88), top = Math.sin(u*Math.PI)**.8*h; list.push(oval(x-w/2+u*w,y-k.roll()*top*.8-3,3.800,2)) } k.strokes(list,.9) }
const fire = (k, x, y, s) => k.at(x,y,s,() => { k.form('M-15 0C-22 -14 -10 -22 -12 -36C-4 -30 -2 -26 -1 -20C2 -30 2 -40 -2 -50C12 -40 20 -20 14 0Z','red',{line:1.400}); k.form('M-9 0C-13 -9 -5 -15 -5 -24C2 -18 8 -10 8 0Z','fire',{line:1.100}) })
const pick = (k, x, y, s, turn = 0) => k.at(x,y,s,() => { k.form('M-1.700 0V-32H1.700V0Z','wood',{line:1.200}); k.form('M-19 -27Q0 -42 19 -27Q0 -34 -19 -27Z','steel',{line:1.400}) },{turn})
// Somebody who digs, with a lamp on the helmet
const miner = (k, x, y, s, flip) => k.at(x,y,s*1.080,() => {
  k.form('M-7 0L-6 -12H7L10 0H4.500L1 -7L-2 0Z','steel',{line:1.200}); k.form('M-8 -10Q-10 -25 0 -26Q10 -25 8 -10Z','red',{line:1.300}); k.dots('M2 -10V-26Q10 -25 8 -10Z',.36); k.strokes(['M-4 -25V-11','M3.500 -25.500V-11'],1.500,'beam')
  k.form(oval(1,-30,5.400),'sand',{line:1.200}); k.flat(oval(3.600,-30.500,.9),'ink'); k.form('M-6 -31.500Q-5 -39 1.500 -39Q8 -39 8.500 -31.500H11V-30H-6Z','gold',{line:1.200}); k.form(oval(9,-35,2.300),'fire',{line:1})
  k.line(Object.assign([[12,-15],[24,-40]],{closed:false}),3.400,'ink',true); k.line(Object.assign([[12,-15],[24,-40]],{closed:false}),1.900,'wood',true); k.form('M9 -45Q27 -48 37 -29Q27 -40 10 -41.500Z','steel',{line:1.200})
  k.line(Object.assign([[4,-21],[15,-22]],{closed:false}),5,'ink',true); k.line(Object.assign([[4,-21],[15,-22]],{closed:false}),3,'red',true); k.form(oval(16,-22.500,2.500),'sand',{line:1})
},{flip})
const props = (k, x, y, h, w = 130) => { k.form(`M${x-w/2} ${y}V${y-h}h13V${y}Z`,'beam',{line:1.500}); k.form(`M${x+w/2-13} ${y}V${y-h}h13V${y}Z`,'beam',{line:1.500}); k.form(`M${x-w/2-13} ${y-h}h${w+26}v-14h${-w-26}Z`,'beam',{line:1.600}); k.dots(`M${x+w/2-6} ${y}V${y-h}h6V${y}Z`,.44); k.strokes([`M${x-w/2+4} ${y-6}V${y-h+8}`,`M${x+w/2-8} ${y-6}V${y-h+8}`,`M${x-w/2} ${y-h-7}h${w}`],.9); k.form(`M${x-w/2+13} ${y-h}l22 0l-22 22Z M${x+w/2-13} ${y-h}l-22 0l22 22Z`,'beam',{line:1.200}) }
// The rails run along the floor of a gallery, the way runs between them.
function rails(k, from, to, y) {
  const ties = [], line = lift => open([[from,y+lift],[to,y+lift]])
  for (let x=from+12; x<to; x+=25) ties.push(open([[x,y-9],[x+3,y+11]]))
  k.strokes(ties,8,'beam')
  for (const lift of [-7,8]) { k.line(line(lift),4,'ink',true); k.line(line(lift),1.600,'steel',true) }
}

// --- The galleries ----------------------------------------------------------------------------

// The floor of a gallery is at 0, "w" is half of its width and "h" its height.
const galleries = [
  // The first anvil, in a hut on the hill: this gallery lies in the open air.
  {open:true, draw(k) {
    k.at(-250,-4,1,() => { for (const [x,y,s] of [[-96,8,2.500],[-60,2,3.100],[132,16,2.300],[166,26,2.900]]) m.pine(k,x,y,s) })
    k.at(-210,4,1,() => {
      k.form('M-92 0V-96H92V0Z','wall',{line:1.900}); k.dots('M24 0V-96H92V0Z',.36); k.strokes(['M-92 -48H-30','M30 -48H92','M-60 -96V0','M60 -96V0'],3,'beam')
      k.form('M-116 -90L-62 -172H70L118 -90Z','roof',{line:2}); k.shade('M-116 -90L-62 -172H70L118 -90Z',(u,v) => (u-.45)*.8+v*.12); const tiles = []; for (let j=1; j<5; j++) for (let i=0; i<11; i++) { const y = -172+j*16.500, a = -62-j*10.800+i*(132+j*20)/11; tiles.push(`M${a} ${y}q6 6 12 0`) } k.strokes(tiles,1)
      k.form('M34 -158V-214H66V-150Z','stone',{line:1.700}); k.dots('M52 -158V-214H66V-150Z',.42); k.form('M28 -214H72V-224H28Z','stone',{line:1.400})
      k.form('M-34 0V-66Q0 -86 34 -66V0Z','cave',{line:1.700}); fire(k,0,-2,1.150); k.form('M-34 0V-66L-56 -60V6Z','wood',{line:1.300}); k.strokes(['M-42 -62V3','M-49 -61V5'],.9)
      k.at(-92,-66,1,() => { k.strokes(['M0 0H-34'],3); k.form('M-32 3H-6V26H-32Z','wood',{line:1.300}) }); k.at(-111,-51,1,() => hammer(k,0,8,.55,.7))
    })
    for (const [dx,dy,r] of [[-160,-240,17],[-142,-268,22],[-108,-296,27],[-62,-318,25]]) { const d = m.puffs(dx,dy,r*1.200,r*.8,8,k.roll); k.form(d,'cloud',{line:1.400}); k.shade(d,(u,v) => (v-.4)*.9) }
    anvil(k,-84,28,1.750); hammer(k,-52,-6,1.350,-1.050); m.bush(k,-318,26,1.900,'pine')
    k.at(6,24,1.500,() => { k.form('M-16 0V-20A16 5 0 0 1 16 -20V0A16 5 0 0 1 -16 0Z','wood',{line:1.400}); k.form(oval(0,-20,16,5),'water',{line:1.200}); k.line('M-16 -13A16 5 0 0 0 16 -13',2.200,'steel'); k.line('M-16 -5A16 5 0 0 0 16 -5',2.200,'steel'); sword(k,4,-24,.62,.3); sword(k,-6,-24,.62,-.25) })
  }},
  // The way in: beams, lanterns, the first cart
  {fill:'glow', draw(k, w, h) {
    props(k,-w+120,0,h-52,150); props(k,w-160,0,h-46,150); props(k,20,0,h-50,170); k.ground(() => { lantern(k,-130,-h+74,1.500); lantern(k,214,-h+82,1.500) })
    cart(k,-250,-8,1.900,'gold'); miner(k,-90,0,2.100); miner(k,250,0,2,true)
    for (const [x,y,s,fill] of [[-w+40,-20,1.500,'gold'],[320,-6,1.700,'stone'],[90,-2,1.300,'stone']]) m.rock(k,x,y,s,fill); pick(k,70,-4,1.700,.4)
  }},
  // Veins of crystal
  {fill:'violet', draw(k, w, h, roof) {
    for (const [x,s,fill] of [[-w+90,4.200,'violet'],[-w+170,2.700,'pink'],[-120,2.300,'ice'],[60,5,'violet'],[150,3,'ice'],[w-130,4.400,'pink'],[w-60,2.700,'violet']]) m.crystal(k,x,-2,s,fill)
    // What hangs from the roof belongs to the rock.
    k.ground(() => { for (const [x,s,fill] of [[-210,2.400,'pink'],[-20,2.800,'ice'],[230,2.500,'violet'],[330,1.900,'pink']]) k.at(x,roof(x)-4,1,() => m.crystal(k,0,0,s,fill),{turn:Math.PI}) })
    miner(k,-40,0,2.100,true); k.ground(() => k.strokes(['M-190 -96l8 8M-186 -98l0 12','M300 -130l9 9M309 -130l-9 9'],1.700,'cloud'))
  }},
  // A lake under the ground
  {fill:'water', wet:true, draw(k, w, h, roof) {
    k.ground(() => { k.form(`M${-w+120} 0Q${-w*.5} -10 0 -8T${w-120} 0Q${w-150} 34 ${w-200} 36H${-w+200}Q${-w+150} 34 ${-w+120} 0Z`,'water',{line:1.700}); k.strokes(['M-330 6Q-300 -1 -270 6T-210 6','M-150 9Q-120 2 -90 9T-30 9','M210 5Q240 -2 270 5T330 5','M-250 29Q-230 23 -210 29','M110 30Q130 24 150 30'],2,'cloud') })
    for (const [x,s,cap] of [[-w+90,3.300,'pink'],[-w+150,2.200,'violet'],[w-100,3,'green'],[w-160,1.900,'pink'],[-w+40,1.600,'green']]) m.mushroom(k,x,-2,s*1.100,cap)
    m.boat(k,64,2,3.100,{sail:'cloud'}); k.ground(() => lantern(k,-w*.42,-h+72,1.500))
    const drops = []; for (const [x,l] of [[-300,54],[-250,34],[-60,46],[-20,68],[30,40],[270,60],[330,36]]) drops.push(`M${x-13} ${roof(x-13)-5}L${x} ${roof(x)+l}L${x+13} ${roof(x+13)-5}Z`); k.ground(() => { for (const d of drops) { k.form(d,'rock',{line:1.400}); k.shade(d,u => (u-.4)*1.200) } })
  }},
  // Workshop with fire, bellows and swords
  {fill:'glow', draw(k, w, h) {
    k.form('M-300 0V-104Q-300 -150 -236 -150Q-172 -150 -172 -104V0Z','stone',{line:2}); k.dots('M-216 0V-150Q-172 -148 -172 -104V0Z',.4); k.strokes(['M-300 -36H-268','M-204 -36H-172','M-300 -76H-272','M-200 -76H-172','M-286 -112H-262','M-212 -112H-186'],1.300); k.form('M-270 0V-60A34 34 0 0 1 -202 -60V0Z','cave',{line:1.700}); fire(k,-236,-2,1.500); k.form(`M-262 -148L-252 ${-h+10}H-220L-210 -148Z`,'stone',{line:1.700}); k.dots(`M-236 -148V${-h+10}H-220L-210 -148Z`,.4)
    anvil(k,-70,0,2.350); hammer(k,-26,-72,1.800,-1.150); sword(k,-92,-76,1.500,1.450,'fire'); k.loose(() => k.strokes(['M-60 -88L-52 -106','M-44 -84L-30 -98','M-78 -88L-82 -108','M-36 -74L-18 -78'],2.400,'fire'))
    k.form('M70 -8V-20H360V-8Z','beam',{line:1.500}); k.form('M84 -8V-150H98V-8Z M332 -8V-150H346V-8Z','beam',{line:1.500}); k.form('M70 -150H360V-138H70Z','beam',{line:1.500})
    sword(k,130,-34,2,0); sword(k,168,-34,2,0,'ice'); sword(k,206,-34,2,0,'gold'); shield(k,252,-60,1.900,'red'); shield(k,304,-60,1.900,'leaf'); k.ground(() => lantern(k,30,-h+76,1.600))
  }},
  // Something old sleeps here
  {fill:'green', draw(k, w, h) {
    coins(k,-40,2,470,74); coins(k,260,2,200,44)
    k.at(-20,-34,1.350,() => {
      k.form('M150 22C120 34 70 26 40 14C10 30 -50 30 -84 8C-112 -10 -96 -42 -62 -42C-20 -44 10 -64 48 -52C92 -40 100 -8 130 -6C160 -6 178 12 196 -2C190 22 170 30 150 22Z','leaf',{line:2}); k.shade('M150 22C120 34 70 26 40 14C10 30 -50 30 -84 8C-112 -10 -96 -42 -62 -42C-20 -44 10 -64 48 -52C92 -40 100 -8 130 -6C160 -6 178 12 196 -2C190 22 170 30 150 22Z',(u,v) => (v-.42)*1.100)
      k.form('M-58 -12C-84 -26 -112 -20 -128 -4C-134 8 -124 18 -108 18C-90 18 -76 14 -62 8Z','leaf',{line:1.800}); k.strokes(['M-114 -2Q-108 2 -101 -1'],2); k.form('M-84 -20L-74 -40L-68 -18Z M-70 -16L-56 -34L-54 -12Z','wall',{line:1.300}); k.flat(oval(-124,4,1.800),'ink')
      for (let i=0; i<8; i++) { const u = i/7, x = -30+u*136, y = -48-Math.sin(u*Math.PI)*8+Math.max(0,u-.6)*90; k.form(`M${x-9} ${y+7}L${x+2} ${y-13}L${x+9} ${y+6}Z`,'red',{line:1.200}) }
      k.form('M6 -44C-4 -84 40 -112 84 -104C70 -96 72 -88 78 -80C62 -82 56 -74 60 -64C46 -66 38 -60 40 -48Z','pine',{line:1.700}); k.strokes(['M10 -46Q24 -82 82 -103','M20 -48Q40 -74 76 -81','M30 -48Q44 -62 60 -65'],1.300)
    })
    k.loose(() => { k.write('z',-226,-118,34,{tint:'cloud'}); k.write('z',-250,-146,26,{tint:'cloud'}); k.write('z',-268,-168,19,{tint:'cloud'}) }); chest(k,256,-30,2); k.ground(() => lantern(k,150,-h+72,1.500))
  }},
  // A hall that somebody built down here
  {fill:'gold', draw(k, w, h) {
    for (const x of [-300,-180,180,300]) { m.pillar(k,x,0,30,h-64,{fill:'stone'}) }
    k.form('M-70 0V-14H70V0Z M-52 -14V-28H52V-14Z','stone',{line:1.600}); k.form('M-34 -28V-112L-22 -132L0 -120L22 -132L34 -112V-28Z','red',{line:1.700}); k.form('M-34 -28V-56H-22V-46H22V-56H34V-28Z','gold',{line:1.400}); k.shade('M-34 -28V-112L-22 -132L0 -120L22 -132L34 -112V-28Z',u => (u-.5)); hammer(k,0,-52,1.300,0)
    k.ground(() => { for (const [x,fill] of [[-240,'leaf'],[240,'leaf'],[-120,'red'],[120,'red']]) k.form(`M${x-19} ${-h+20}H${x+19}V${-h+112}L${x} ${-h+94}L${x-19} ${-h+112}Z`,fill,{line:1.500}) }); chest(k,-112,-2,1.700); chest(k,116,-2,1.700)
  }},
  // Machines
  {fill:'glow', draw(k, w, h) {
    const gear = (x, y, r, fill, turn) => k.at(x,y,1,() => { for (let i=0; i<12; i++) k.at(0,0,1,() => k.form(box(-r*.12,-r*1.190,r*.24,r*.4),fill,{line:1.200}),{turn:i*TAU/12+turn}); k.form(oval(0,0,r),fill,{line:1.800}); k.shade(oval(0,0,r),(u,v) => (u+v-.9)*.8); k.form(oval(0,0,r*.62),'cave',{line:1.300}); for (let i=0; i<5; i++) k.at(0,0,1,() => k.form(box(-r*.07,-r*.68,r*.14,r*.68),fill,{line:1.100}),{turn:i*TAU/5+turn}); k.form(oval(0,0,r*.2),fill,{line:1.300}) })
    gear(-262,-90,74,'gold',0); gear(-128,-62,48,'steel',.12); gear(-146,-152,36,'red',.2); gear(300,-82,66,'steel',.1); gear(212,-158,34,'gold',.1)
    k.form('M10 0V-150H130V0Z','steel',{line:1.900}); k.dots('M80 0V-150H130V0Z',.42); k.form(oval(70,-104,27),'cloud',{line:1.600}); k.strokes(['M70 -104L84 -122'],3,'red'); k.form('M36 -10V-52H104V-10Z','glow',{line:1.500}); k.strokes(['M53 -52V-10','M70 -52V-10','M87 -52V-10'],2.400); k.form('M20 -150V-172H46V-150Z','steel',{line:1.500}); m.steam(k,33,-174,1.200); miner(k,176,0,2)
  }},
  // The deepest place so far: a light in the stone
  {fill:'ice', draw(k, w, h) {
    const rays = []; for (let i=0; i<30; i++) { const a = Math.PI+(i+.5)/30*Math.PI, far = i%2 ? 250 : 190; rays.push(`M${Math.cos(a)*88} ${-82+Math.sin(a)*88}L${Math.cos(a)*far} ${-82+Math.sin(a)*far*.6}`) } k.ground(() => { k.strokes(rays,3.400,'cloud'); k.flat(oval(0,-82,82),'ice',.5) })
    // The blade is stuck in the stone.
    sword(k,0,-116,2.300,Math.PI,'ice'); k.form('M-150 0L-96 -34H96L150 0Z','stone',{line:1.800}); k.dots('M20 0V-34H96L150 0Z',.42); k.form('M-46 -34V-52H46V-34Z','stone',{line:1.500}); k.dots('M10 -34V-52H46V-34Z',.42)
    for (const [x,s,fill] of [[-w+80,3.700,'ice'],[-w+150,2.300,'violet'],[w-90,4,'violet'],[w-160,2.300,'ice']]) m.crystal(k,x,-2,s,fill)
    for (const x of [-196,196]) { m.pillar(k,x,0,26,118,{fill:'stone',broken:x>0}) } miner(k,-250,0,2); miner(k,268,0,2,true)
  }}
]

// --- The sheet ------------------------------------------------------------------------------

export function plan(arcs) {
  const h = sky+foot+high*Math.max(1,arcs.length-1), places = arcs.map(({id},i) => ({id, floor:i, x:i ? wide/2+(i%2 ? -36 : 36) : wide/2, y:i ? sky+high*i-40 : sky-10, r:200}))
  // Along the gallery to the shaft at its end and down to the next one. The shafts are on the
  // right and on the left by turns.
  const way = list => list.map((p,i) => {
    if (!i) return [[left-70,sky+44],[left+90,sky+30],[p.x,p.y+34]]
    const q = list[i-1], side = shaftAt(i), from = q.y+(i>1 ? 21 : 34), to = p.y+21
    const sign = Math.sign(side-q.x)
    return flow([[q.x,from],[side-sign*105,from],[side-sign*18,from+13],[side,from+61],
      [side,to-61],[side-sign*18,to-13],[side-sign*105,to],[p.x,to]])
  })
  return {size:[wide,h], folds:[2,2], zoom:.76, tall:true, places, way}
}

export async function draw(k, {size:[w,h], places, tone, way, count, pause, t, words, arcs}) {
  const {roll} = k, seen = places.filter(p => tone(p.id)>0), last = seen.at(-1), all = seen.length===places.length, known = i => tone(places[i]?.id)>0
  // Where you are right now, things only just come out of the dark.
  const shown = id => tone(id)===.5 ? .74 : tone(id)
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  k.dots(box(0,0,w,h),.05,'rock')
  // The night above
  if (last) k.flat(box(0,0,w,sky+60),'sky')
  k.tone = last ? 1 : 0
  const stars = []; for (let i=0; i<70; i++) { const x = roll.of(60,w-60), y = roll.of(60,sky-60); stars.push(oval(x,y,roll.of(1.200,2.800))) } k.flat(stars.join(''),'moon')
  k.shade(box(0,0,w,sky+60),(u,v) => (v-.45)*.5,{tint:'pink'})
  k.form(oval(1130,250,150),'moon',{line:1.800}); k.shade(oval(1130,250,150),(u,v) => (u*.7+v*.5-.72)*.9)
  for (const [x,y,r] of [[1080,210,26],[1170,300,34],[1190,190,16],[1100,320,14],[1040,270,12]]) { k.dots(oval(x,y,r),.18); k.line(oval(x,y,r),1) }
  k.form(oval(1345,130,30),'moon',{line:1.500}); k.shade(oval(1345,130,30),(u,v) => (u+v-1)*.8)
  for (const [x,y,cw,ch] of [[1290,330,250,38],[930,390,260,36],[700,120,220,34],[1010,120,170,26]]) m.cloud(k,x,y,cw,ch,{dots:1})
  await pause()
  // Mountains far away, a castle and the hill
  k.seed(12)
  for (const [x,y,pw,ph] of [[720,600,330,210],[1420,612,340,230],[930,606,260,150],[1190,612,300,170]]) m.peak(k,x,y,pw,ph,{fill:'rock',snow:.22,side:.44})
  k.at(1060,566,1,() => { for (const [x,tw,th,top] of [[-86,26,74,'cone'],[-52,30,112,'cone'],[58,28,92,'cone'],[90,24,64,'cone'],[4,44,150,'cone']]) m.tower(k,x,0,tw,th,{wall:'wall',roof:'roof',top,windows:3,flag:x===4 ? 'red' : undefined}); k.form('M-100 0V-42H104V0Z','wall',{line:1.600}); k.dots('M30 0V-42H104V0Z',.38); k.flat('M-10 0V-22A10 10 0 0 1 10 -22V0Z','ink') })
  const hill = flow([[-30,560],[120,548],[300,588],[470,606],[660,618],[840,604],[1000,570],[1160,572],[1330,612],[w+30,584],[w+30,700],[-30,700]])
  k.form(hill,'grass',{line:2}); k.shade(hill,(u,v) => (v-.1)*.6)
  await pause()

  // The rock, cut open. It gets its colour as deep as you have been.
  const ground = sky+34, level = !last ? ground : all ? h+300 : last.floor ? last.y+150 : ground+150
  const line = flow([[-20,ground-6],[180,ground+16],[420,ground+2],[700,ground+18],[980,ground],[1250,ground+20],[w+20,ground-4]])
  const cut = Object.assign([...line,[w+20,h],[-20,h]],{closed:true})
  k.tone = 0
  k.form(cut,'paper',{line:2})
  k.tone = 1
  if (last) k.clip(cut,() => {
    k.flat(box(0,ground-20,w,Math.max(0,level-170-ground)),'earth')
    k.shade(box(0,ground-20,w,level-ground+20),(u,v,x,y) => y<level-190 ? 0 : (level-y)/190,{tint:'earth'})
    // Layers of stone. They have their own dice, because there are more of them the deeper you are.
    const own = roll.twin()
    for (let y=ground+70, i=0; y<Math.min(h,level-60); y+=own.of(80,130), i++) { const wave = flow(Array.from({length:9},(_,j) => [j*w/8,y+own.of(-18,18)])); k.shade([...wave,...wave.toReversed().map(([a,b]) => [a,b+own.of(24,30)])],() => .3,{tint:i%2 ? 'deep' : 'rock'}) }
  })
  k.tone = last ? 1 : 0
  k.line(open(line),4)
  // Stones and bones in the ground
  k.seed(91)
  for (let i=0; i<places.length*60; i++) {
    const x = roll.of(50,w-50), y = roll.of(ground+50,h-60)
    // Not in a gallery and not in a shaft
    if (places.some(p => p.floor && y>p.y-high+66 && y<p.y+62) && x>left-40 && x<right+40) continue
    k.tone = y<level-120 ? 1 : 0
    const s = roll.of(.6,1.500), what = roll()
    if (what<.5) k.strokes([`M${x-9*s} ${y}L${x} ${y-5*s}L${x+8*s} ${y-1}`,`M${x-3*s} ${y+6*s}L${x+7*s} ${y+4*s}`],1.300)
    else if (what<.86) m.rock(k,x,y,s*.75,k.tone ? 'rock' : 'paper')
    else if (what<.93) k.at(x,y,s*1.100,() => { k.form('M-14 -3Q-20 -8 -15 -10Q-13 -14 -9 -9L9 -2Q15 -6 16 -1Q19 4 12 4Q9 8 7 3Z','cloud',{line:1.200}) },{turn:roll.of(-.6,.6)})
    else m.crystal(k,x,y,s*.8,roll.pick(['ice','violet','pink']))
  }
  await pause()

  // Beds of rock, offset where the mountain broke.
  for (const p of places.slice(1)) {
    k.tone = shown(p.id)
    k.at(0,p.y,1,() => {
      for (let j=0;j<5;j++) {
        const y = 55+j*16
        const seam = [[30,y-66],[145,y+26],[290,y-9],[418,y],[607,y-12],[715,y],[774,y-33],[817,y+11],[972,y+23],[1144,y],[1314,y+11],[1474,y-87]]
        k.line(open(seam),j===2 ? 6 : 2,j===2 ? 'rock' : 'deep')
      }
      const x = p.floor%2 ? 1298 : 243
      k.at(x,72,1,() => {
        k.line('M-87 -11L-57 4L-24 -6L3 25L45 22L82 57M-24 -6L5 1L41 -9',5,p.floor%2 ? 'gold' : 'ice')
        for (const [a,b] of [[-60,4],[-31,-8],[40,20],[72,48]]) m.crystal(k,a,b,.56,'gold')
      })
    })
  }
  for (const side of [-1,1]) {
    const x = side<0 ? 56 : w-77
    for (let y=ground;y<h-350;y+=244) {
      k.tone = y<level-120 ? 1 : 0
      k.at(x,y,1,() => {
        k.form(box(-12,0,24,245),'beam')
        k.form('M0 94L95 0H120L0 122Z','wood')
        k.form(box(-16,0,147,21),'beam')
        for (let i=0;i<8;i++) k.line(oval(63,i*13+28,i%2 ? 7 : 3,10),3,'steel')
      },{flip:side>0})
    }
  }
  k.tone = shown(places[0].id)
  k.line('M164 590Q260 570 274 620T409 695L450 787',16,'water')
  for (const x of [211,267,854,984]) k.at(x,660,1,() => {
    k.line('M0 0L42 52L10 78L23 128M40 53L64 78L115 93',5,'beam')
  })
  await pause()


  // The galleries, the shafts between them and the rails
  const roofs = [], half = (right-left)/2, cave = i => {
    const y = places[i].y, r = k.roll, tall = high-86, list = []
    for (let j=0;j<=14;j++) {
      const u = j/14, crown = .59+.43*Math.sin(u*Math.PI)**.64
      const fault = Math.cos(3*i+u*(8+i%4))*.15+Math.sin(j*2.7)*.09
      list.push([left+u*(right-left),y-tall*Math.min(1.11,crown+fault)+r.of(-9,9)])
    }
    // How high the roof is above every spot of the floor
    roofs[i] = x => { const u = (x+places[i].x-left)/(right-left)*14, a = Math.max(0,Math.min(13,Math.floor(u))); return between(list[a][1],list[a+1][1],Math.max(0,Math.min(1,u-a)))-y-3 }
    return flow([...list,[right+4,y-50],[right,y+34],[(left+right)/2,y+42],[left,y+34],[left-4,y-50]],true)
  }
  for (let i=1; i<places.length; i++) {
    const p = places[i], x = shaftAt(i), from = i>1 ? places[i-1].y+14 : ground+8
    k.tone = known(i) ? 1 : 0
    const shaft = [[x-40,from-16],[x+40,from-16],[x+43,(from+p.y)/2],[x+40,p.y+12],[x-40,p.y+12],[x-44,(from+p.y)/2]]
    k.form(shaft,'cave',{line:2})
  }
  for (let i=1; i<places.length; i++) {
    const p = places[i], g = galleries[i<galleries.length ? i : 1+(i-1)%(galleries.length-1)], x = shaftAt(i), from = i>1 ? places[i-1].y+14 : ground-34
    k.tone = known(i) ? 1 : 0
    k.seed(p.id)
    const room = cave(i)
    k.form(room,'cave',{line:2.400})
    if (g.fill) k.shade(room,(u,v) => .74-Math.hypot((u-.5)*1.23,v-.71)*.84,{tint:g.fill})
    // The ladder in the shaft
    const steps = []; for (let y=from+8; y<p.y-8; y+=17) steps.push(open([[x-15,y],[x+15,y]]))
    k.strokes(steps,3.200,'beam'); k.line(open([[x-16,from],[x-16,p.y+6]]),4,'beam',true); k.line(open([[x+16,from],[x+16,p.y+6]]),4,'beam',true)
    k.clip(room,() => { const ground = flow([[left-30,p.y+3],[left+250,p.y-3],[p.x,p.y+2],[right-250,p.y-3],[right+30,p.y+3]]); k.form([...ground,[right+30,p.y+70],[left-30,p.y+70]],'rock',{line:1.900}); k.shade([...ground,[right+30,p.y+70],[left-30,p.y+70]],(u,v) => v*.8-.05); if (!g.wet) rails(k,left-20,right+20,p.y+21) })
    // Water finds the lake, then spills through the last chamber.
    if (i<=3 || i===places.length-1) {
      const a = i===1 ? 440 : i===2 ? 482 : i===3 ? 510 : 1060
      k.clip(room,() => {
        k.at(a,p.y,1,() => {
          k.form('M-11 -287Q12 -126 -18 -4H29Q9 -118 16 -287Z','water')
          k.line('M-4 -210Q6 -69 -7 -12',4,'ice')
          for (let j=0;j<5;j++) k.form(oval(j*11-17,-6,9,5+j%3*3),'ice',{line:1})
        })
      })
    }
    if (i===4) {
      k.form(box(x-36,p.y-217,72,85),'beam')
      k.form(box(x-28,p.y-209,56,60),'cave')
      for (let j=-2;j<=2;j++) k.line(open([[x+j*11,p.y-211],[x+j*11,p.y-143]]),3,'wood')
    }
    if (i===5) {
      k.form(box(1012,p.y-62,273,51),'wall')
      k.write(t('Bitte nicht wecken','Do not wake'),1148,p.y-27,24,{align:'center',most:240})
    }
    const a = i%2 ? 1024 : 446, tint = g.fill ?? 'gold'
    k.tone = shown(p.id)
    k.shade(oval(a,p.y-121,124),(u,v) => 1.18-2.4*Math.hypot(u-.5,v-.5),{tint})
    k.at(a,p.y,1,() => k.stand(p.id,() => {
      k.form(box(-6,-127,12,134),'wood')
      k.form('M-22 -140H22L17 -102H-17Z',tint)
      k.form('M-27 -140L0 -161L27 -140Z','steel')
      k.form(oval(0,-120,9,14),'moon')
      k.line('M-18 -103H18',5,'ink')
    }))

    k.boxes.set(p.id,[p.x-190,p.y-high+110,p.x+190,p.y+36])
    k.tone = shown(p.id)
    k.at(p.x,p.y+3,1,() => k.stand(p.id,() => g.draw(k,half-10,high-86,roofs[i]),{late:true}))
    k.at(0,p.y,1,() => k.stand(p.id,() => ledge(k,i),{late:true}))
    k.shade(room,(u,v) => (v<.2 ? .5-v*2.500 : 0)+(Math.abs(u-.5)>.44 ? (Math.abs(u-.5)-.44)*9 : 0))
    await pause()
  }
  k.tone = shown(places[0].id)
  k.seed(1)
  k.at(places[0].x,places[0].y,1,() => k.stand(places[0].id,() => galleries[0].draw(k)))
  k.boxes.set(places[0].id,[places[0].x-330,places[0].y-190,places[0].x+60,places[0].y+40])
  // The mouth of the shaft: a tower with a wheel
  k.tone = known(1) ? 1 : 0
  k.at(right-46,ground+4,1,() => { k.line(open([[-52,0],[-14,-150]]),8,'beam',true); k.line(open([[52,0],[14,-150]]),8,'beam',true); k.line(open([[-40,-46],[40,-46]]),6,'beam',true); k.line(open([[-28,-98],[28,-98]]),6,'beam',true); k.line(open([[-40,-46],[28,-98]]),4,'beam',true); k.form(oval(0,-154,30),'steel',{line:2}); k.form(oval(0,-154,21),'sky',{line:1.300}); k.strokes(Array.from({length:6},(_,i) => { const a = i*TAU/6; return `M0 -154L${Math.cos(a)*24} ${-154+Math.sin(a)*24}` }),2.600); k.form(oval(0,-154,5),'gold',{line:1.200}); k.line(open([[0,-124],[0,-20]]),1.800,'ink',true) })
  await pause()
  way.forEach((points,i) => { k.tone = i<count ? 1 : 0; trail(k,points,{done:i<count,width:5}) })
  // Below the last gallery it goes on.
  const end = places.at(-1), x = end.floor%2 ? left+46 : right-46
  k.tone = 0
  k.seed(5)
  if (places.length>1) {
    k.form([[x-40,end.y+36],[x+40,end.y+36],[x+34,end.y+122],[x+12,end.y+100],[x-8,end.y+130],[x-34,end.y+106]],'mist',{line:1.700})
    k.write('?',x,end.y+196,72,{align:'center',edge:'paper'}); pick(k,x+(x>w/2 ? -120 : 120),end.y+190,2.600,.5)
  }
  // How deep it is: the chapters on the left
  for (const p of places) { const mine = known(p.floor); k.tone = mine ? 1 : 0; const y = p.floor ? p.y-high/2+92 : sky-150; k.write(arcs[p.floor].range,p.floor ? 72 : 70,y,24,{tint:mine ? 'cloud' : 'ink',turn:p.floor ? -TAU/4 : 0,edge:mine ? (p.floor ? 'earth' : 'sky') : undefined}) }
  k.tone = 1
  title(k,360,168,430,'Overgeared',words,{size:58,fill:'red',tint:last ? 'cloud' : 'ink',above:t('Grubenriss','Plan of the mine')})
  frame(k,w,h)
}

function ledge(k,i) {
  for (const side of [-1,1]) {
    const high = 107+42*Math.sin(i+side)
    k.at(side>0 ? 1429 : 74,0,1,() => {
      const lip = [[0,42],[22,-high],[63,-high*.8],[91,-42],[129,-65],[146,-24],[195,-7],[215,39],[301,37],[336,57],[94,64]]
      k.form(lip,'earth')
      k.dots(lip,.42)
      k.flat([[22,-high],[63,-high*.8],[87,-9],[64,-33]],'rock')
      m.rock(k,157,7,2.1,'rock')
      if (i%2) m.crystal(k,143,-12,1.35,side>0 ? 'pink' : 'ice')
      else m.mushroom(k,112,-39,1.7,'violet')
      if (i%3===0 && side<0) {
        k.form(oval(202,23,21,13),'steel')
        k.form(oval(220,13,9),'stone')
        k.form('M198 16Q209 -7 225 12L234 18H196Z','gold')
        k.line('M183 22Q163 6 169 26',3)
      }
    },{flip:side>0})
  }
}

export function air({drift,here,places,tone}) {
  for (const p of places.slice(0,14)) {
    if (!tone(p.id) && p!==here) continue
    const a = p.floor%2 ? 1024 : 446
    drift('star',a,p.y-121,38,'#ffec92',3+p.floor%3,0,-6,36,.82)
    drift('ember',p.x-78,p.y-61,15,'#ffb341',4.6,17,-101,65)
    if (p.floor && p.floor<=3) drift('rain',431+p.floor*30,p.y-185,38,'#a8fbff',2.2,-4,115)
  }
  drift('cloud',1021,256,223,'#fce4e4',20,136,0,0,.53)
  drift('smoke',575,414,93,'#fff3cc',6,32,-82,28,.71)
  const lake = here.floor===3
  for (const side of [-1,1]) {
    const x = here.x+side*107
    drift('spark',x,here.y-74,36,lake ? '#9aefff' : '#fff5b4',3.8+side*.4,5,-29,54)
    if (lake) drift('crest',x,here.y+4,58,'#b1fdff',4.7,side*62,-6)
    for (let i=0;i<4;i++) {
      const color = lake ? '#aefbff' : i%2 ? '#ff811b' : '#ffd84e'
      drift('cinder',x+side*(i*23-35),here.y-16+i%2*12,18+i*2,color,3+i*.4,side*44,-155-i*12,48)
    }
  }
}
