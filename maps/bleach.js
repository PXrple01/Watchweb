// The night map of Bleach. Three worlds lie on top of each other: a white town on a rock in the
// sky, a town of today below it and a white desert at the bottom, and above them all the moon.
// Whatever you know is printed as a night with lights in it, the rest stays white paper.
// Before you draw it anew: read AGENTS.md in this folder and the plan in bleach.md.
import { TAU, between, box, dice, flow, oval } from './kit.js'
import { compass, frame, gap, ken, pieces, reach, trail, wash, way as ways } from './paper.js'
import * as m from './motifs.js'

const size = [1600,2490], moon = [1228,338,252]
export const fonts = {}
export const look = {face:'"Barlow Condensed", sans-serif', style:'800', names:{accent:'#f26a21', paper:'#f3f1e8', ink:'#10142e', lit:'#f4f8ff', dark:'#0d1638', desk:'#0b0f22', pale:'#737a92'}, hand:{paper:'#f3f1e8', ink:'#0d1130'}}
export const colors = {
  night:'#243f97', deep:'#182a68', plaza:'#ead7cc', court:'#f9eddf', town:'#21467f', road:'#7f9fdd', earth:'#4b5794', rock:'#6579bd', slate:'#3a4f94', tile:'#4d78cf', teal:'#3e9aa9', wall:'#fbf8ef', stone:'#b7c4e2', steel:'#8ea2cf',
  moon:'#fff3c9', crater:'#cfe0f5', sky:'#69bdff', gold:'#ffcd45', orange:'#ff7d2e', red:'#df4138', pink:'#ff94b8', sepia:'#dcb486', wood:'#94614a', leaf:'#4c9c86', pine:'#2f7480', violet:'#8167cf', ice:'#c3e9fb', cloud:'#ffffff', mist:'#e2e7f3', sand:'#e3f7fa', dune:'#74b8c5', water:'#59a6ee'
}
const open = points => Object.assign(points,{closed:false})
const home = (k, x, y, s, options) => m.house(k,x,y,s,{roof:k.roll.pick(['tile','slate','teal','tile','slate']),glass:k.roll()>.45 ? 'gold' : 'ink',...options})
const flame = (k, x, y, s, fill = 'orange') => k.at(x,y,s,() => { k.form('M0 0C-9 -2 -11 -11 -6 -18C-5 -14 -3 -13 -2 -15C-3 -21 1 -26 4 -30C4 -24 10 -20 9 -11C9 -5 6 -1 0 0Z',fill,{line:1.300}); k.form('M0 -1C-4 -3 -4 -8 -1 -12C0 -9 4 -9 4 -5C4 -2 2 -1 0 -1Z','gold',{line:0}) })
const blade = (k, x, y, s, {wrap = 'red', turn = 0, ribbon} = {}) => k.at(x,y,s,() => { k.form('M-1.900 0L-2.100 -27H2.100L1.900 0Z','cloud',{line:1.200}); k.dots('M.2 0V-27H2.100L1.900 0Z',.4); k.form('M-6.500 -27H6.500V-30.500H-6.500Z','gold',{line:1.100}); k.form('M-2 -30.500H2V-45H-2Z',wrap,{line:1.200}); k.strokes(['M-2 -34L2 -37.500','M-2 -39L2 -42.500'],.9,'cloud'); if (ribbon) k.form('M2 -43Q9 -49 14 -43T26 -44L24 -39Q17 -38 13 -40T2 -39Z',ribbon,{line:1.100}) },{turn})
// The trees of the desert are of stone.
const quartz = (k, x, y, s, flip) => k.at(x,y,s,() => { const lines = ['M0 1C1.500 -10 -2 -18 0 -30','M0 -13C-6 -19 -12 -21 -16 -32','M0 -19C7 -25 10 -31 18 -35','M0 -29C-3 -37 -8 -41 -9 -52','M0 -29C4 -37 5 -43 3 -55','M-10 -22C-15 -23 -20 -27 -25 -27','M11 -31C12 -37 10 -41 13 -48']; for (const [wide,tint] of [[5.200,'ink'],[2.900,'cloud']]) for (const d of lines) k.line(d,wide,tint,true) },{flip})
// Rock that hangs in the sky
const isle = (k, x, y, r, high, top = 'court') => k.at(x,y,1,() => { const d = `M${-r} 0L${-r*.74} ${high*.5}L${-r*.5} ${high*.42}L${-r*.2} ${high}L${r*.04} ${high*.62}L${r*.3} ${high*.86}L${r*.55} ${high*.36}L${r*.78} ${high*.48}L${r} 0Z`; k.form(d,'rock',{line:1.700}); k.shade(d,(u,v) => u*.6+v*.35-.28); k.strokes([`M${-r*.5} 4L${-r*.44} ${high*.3}`,`M${-r*.1} 6L${-r*.16} ${high*.6}`,`M${r*.3} 5L${r*.24} ${high*.5}`],1.100); k.form(oval(0,0,r,r*.27),top,{line:1.700}) })
const smoke = (k, x, y, s, n = 3, fill = 'steel') => { for (let i=0; i<n; i++) { const d = m.puffs(x+i*8*s,y-i*17*s,(13+i*4)*s,(9+i*2.500)*s,8,k.roll); k.form(d,fill,{line:1.200}); k.shade(d,(u,v) => v*.8-.1) } }
const petals = (k, w, h, n) => { let d = ''; for (let i=0; i<n; i++) d += oval(k.roll.of(-w,w),-k.roll.of(0,h),k.roll.of(1.500,2.700),1.500); k.form(d,'pink',{line:.7}) }

const places = [
  // A house at the end of the road, with the light on
  {id:1, x:250, y:1595, r:106, ground:'road', draw(k) {
    k.shade('M-88 -52L-122 12H-46L-76 -52Z',(u,v) => .75-v*.55,{tint:'gold'}); for (const y of [0,9]) k.line(open([[-108,y-84],[-50,y-74],[20,y-78],[80,y-96]]),1.200)
    k.strokes(['M82 10V-108'],4); k.strokes(['M64 -100H100','M68 -88H96'],2.800); k.form(box(70,-80,10,15),'steel',{line:1.300}); m.gable(k,4,0,88,48,{wall:'wall',roof:'red',rows:2,cols:3,lit:[1,3,5]}); k.form('M48 0V-34H92V0Z','wall',{line:1.500}); k.dots('M74 0V-34H92V0Z',.36); k.form('M44 -34L50 -43H92L96 -34Z','slate',{line:1.400}); k.form(box(56,-25,11,13),'gold',{line:1.200}); k.form(box(74,-24,11,24),'wood',{line:1.300})
    k.form(box(-106,-15,60,19),'stone',{line:1.500}); k.form(box(-109,-19,66,5),'slate',{line:1.200}); k.flat('M-72 -19C-75 -26 -74 -32 -69 -33L-68 -39L-65 -35L-61 -39L-60 -32C-57 -28 -58 -23 -58 -19Z M-73 -20Q-84 -20 -83 -30Q-80 -24 -71 -25Z','ink'); k.flat(oval(-67,-31,1)+oval(-62.500,-31,1),'gold'); m.streetlamp(k,-92,5,60,{flip:false})
  }},
  // Through the gate, or straight through the sky
  {id:21, x:229, y:878, r:106, draw(k) {
    for (const [x,y,s] of [[-92,-48,1.250],[-58,-55,1.300],[46,-54,1.300],[78,-47,1.200]]) home(k,x,y,s)
    k.form('M-108 8V-44H108V8Z','wall',{line:1.800}); k.dots('M58 8V-44H108V8Z',.3); k.form('M-114 -44L-106 -55H106L114 -44Z','tile',{line:1.500}); k.strokes(Array.from({length:25},(_,i) => `M${-102+i*8.500} -45V-54`),1); k.strokes(['M-108 -30H-42','M42 -30H108','M-108 -12H-42','M42 -12H108'],.9)
    k.form('M-40 10V-64H40V10Z','wall',{line:1.800}); k.form('M-29 10V-46H29V10Z','red',{line:1.700}); k.strokes(['M0 10V-46'],1.900); k.flat([-22,-13,13,22].flatMap(x => [-36,-22,-8].map(y => oval(x,y,2))).join(''),'gold'); const roof = 'M-66 -60Q-44 -62 -34 -80Q0 -89 34 -80Q44 -62 66 -60Q34 -51 0 -52Q-34 -51 -66 -60Z'; k.form(roof,'slate',{line:1.900}); k.dots('M4 -86L34 -80Q44 -62 66 -60Q34 -51 6 -52Z',.42); k.form('M-36 -80Q0 -89 36 -80L34 -86Q0 -95 -34 -86Z','tile',{line:1.400})
    k.form('M40 -112L116 -164L62 -100Z','sky',{line:0}); k.form('M48 -108L108 -148L58 -101Z','cloud',{line:0}); k.strokes(['M40 -118L88 -152','M68 -96L112 -132','M34 -126L58 -144'],1.900,'sky'); k.form(oval(45,-101,12.500),'cloud',{line:1.800}); k.shade(oval(45,-101,12.500),(u,v) => u*.7+v*.7-.6,{tint:'sky'})
  }},
  // A tower for one prisoner
  {id:42, x:516, y:746, r:106, draw(k) {
    k.form(oval(24,-94,42),'orange',{line:1.700}); k.shade(oval(24,-94,42),(u,v) => .9-v*1.100,{tint:'gold'}); const hill = 'M-106 12C-84 -4 -66 -26 -42 -34C-10 -44 32 -42 52 -30C76 -16 88 4 106 12Z'; k.form(hill,'plaza',{line:1.800}); k.shade(hill,(u,v) => (u-.42)*.9)
    m.tower(k,24,-34,38,84,{wall:'wall',roof:'slate',windows:3}); m.tower(k,-36,-30,24,52,{wall:'wall',roof:'slate',windows:2}); k.form('M-26 -76H8V-68H-26Z','stone',{line:1.500}); k.strokes(['M-26 -81H8','M-20 -81V-76','M-9 -81V-76','M2 -81V-76'],1.200); for (let i=0; i<8; i++) k.form(box(-34+i*4.500,8-i*5.600,42-i*2.400,6),i%2 ? 'stone' : 'wall',{line:1.200}); for (const x of [-72,72]) { k.strokes([`M${x} 4V-22`],3); k.form(`M${x-7} -22H${x+7}L${x+4} -28H${x-4}Z`,'steel',{line:1.200}); flame(k,x,-27,.9) } m.blossom(k,-92,8,1.700); m.blossom(k,94,10,1.500)
  }},
  // A house in the wood where nobody grows old
  {id:64, x:401, y:1730, r:70, draw(k) {
    k.at(0,0,.86,() => { m.bare(k,-66,4,1.250); m.bare(k,68,6,1.100,{flip:true}); for (const x of [-32,32]) m.tower(k,x,2,18,54,{wall:'violet',roof:'deep',windows:1}); m.gable(k,0,4,58,44,{wall:'violet',roof:'deep',rows:2,cols:3,lit:[0,4]}); k.form(oval(0,-54,5.500),'gold',{line:1.200}); m.fence(k,0,14,120,14,{step:9}); for (const [x,y,s] of [[-44,-84,1],[8,-100,1.300],[50,-86,.9]]) k.at(x,y,s,() => k.form('M0 2C-2 -2 -4 -2 -6 1C-10 -4 -16 -5 -20 -2C-15 -1 -14 2 -13 5C-10 3 -7 4 -5 7L0 9L5 7C7 4 10 3 13 5C14 2 15 -1 20 -2C16 -5 10 -4 6 1C4 -2 2 -2 0 2Z','ink',{line:1,tint:'cloud'})) })
  }},
  // The town burns
  {id:92, x:461, y:973, r:70, draw(k) {
    smoke(k,-26,-54,.9); smoke(k,30,-62,.8); home(k,-44,-4,1.500,{glass:'orange'}); home(k,8,-10,1.600,{glass:'orange'}); home(k,-18,14,1.700,{glass:'orange'}); home(k,34,12,1.400,{glass:'orange'}); for (const [x,y,s] of [[-34,-22,1.150],[-2,-32,1.300],[22,-34,1],[40,-10,.9],[-8,-6,.8],[-58,2,.8]]) flame(k,x,y,s)
  }},
  // The sky tears open over the park
  {id:110, x:646, y:1540, r:106, ground:'leaf', draw(k) {
    const tear = 'M-100 -116C-60 -146 44 -152 104 -128C62 -102 -44 -92 -100 -116Z'; k.line('M-108 -118C-64 -154 50 -160 112 -130',2.200,'sky'); k.line('M-104 -108C-50 -80 60 -90 110 -120',2.200,'sky'); k.form(tear,'deep',{line:1.900}); k.shade(tear,(u,v) => .7-Math.hypot(u-.5,(v-.5)*.7)*1.700,{tint:'violet'}); const teeth = []; for (let i=0; i<9; i++) { const u = (i+.8)/9.600, x = between(-100,104,u), up = -116-Math.sin(u*Math.PI)*28-u*8, low = -114+Math.sin(u*Math.PI)*14-u*13; teeth.push(`M${x-8} ${up-1}L${x+1} ${up+14}L${x+9} ${up-1}Z`,`M${x-3} ${low+1}L${x+5} ${low-10}L${x+12} ${low}Z`) } k.clip(tear,() => k.form(teeth.join(''),'cloud',{line:1.200}))
    k.strokes(['M-30 -86L-38 -62','M4 -84V-54','M36 -88L46 -64'],2,'sky'); for (const [x,y,s] of [[-84,-6,1.500],[-58,-14,1.700],[84,-8,1.600],[58,-16,1.500]]) m.tree(k,x,y,s); k.form(oval(0,6,40,12),'stone',{line:1.600}); k.form(oval(0,4,33,8.500),'water',{line:1.200}); k.form('M-4 6L-3 -14H3L4 6Z','stone',{line:1.300}); k.form(oval(0,-15,14,4),'stone',{line:1.300}); k.strokes(['M0 -17Q-3 -32 -13 -22','M0 -17Q3 -32 13 -22','M0 -17V-33'],2,'cloud'); m.streetlamp(k,-34,14,38,{flip:true}); m.streetlamp(k,36,14,38); k.form(box(-76,14,30,4),'wood',{line:1.200}); k.strokes(['M-72 18V24','M-50 18V24'],2)
  }},
  // White sand under a thin moon
  {id:132, x:260, y:2204, r:110, ground:null, draw(k) {
    k.form('M34 -142A34 34 0 1 0 60 -84A27 27 0 1 1 34 -142Z','moon',{line:1.700}); for (const [x,y,s,flip] of [[-70,-14,1.700],[-24,-26,2.100,true],[72,-16,1.500]]) quartz(k,x,y,s,flip); for (const [x,y,w,h] of [[-58,6,130,34],[52,4,136,38],[-8,24,170,36]]) m.dune(k,x,y,w,h,'sand'); quartz(k,18,6,1.350); k.flat([[-46,20],[-34,16],[-20,17],[-8,13],[4,14]].map(([x,y]) => oval(x,y,2.600,1.400)).join(''),'ink'); m.rock(k,88,20,1.200,'stone')
  }},
  // A palace without a night
  {id:152, x:800, y:2280, r:114, ground:null, draw(k) {
    m.dune(k,-84,14,130,28,'sand'); m.dune(k,92,12,120,26,'sand'); for (const [x,w,h] of [[-88,16,88],[-52,14,116],[52,14,122],[88,16,92]]) { m.tower(k,x,6,w,h,{wall:'wall',roof:'tile',top:'dome',windows:3}) }
    k.form('M-76 10V-46H76V10Z','wall',{line:1.900}); k.dots('M36 10V-46H76V10Z',.34); const dome = 'M-58 -46C-60 -110 60 -110 58 -46Z'; k.form(dome,'cloud',{line:1.900}); k.shade(dome,(u,v) => u*.75-.24); k.strokes(['M-34 -46Q-32 -84 -12 -94','M34 -46Q32 -84 12 -94'],1.300); k.form(oval(0,-66,17),'deep',{line:1.900}); k.form(oval(0,-66,10.500),'red',{line:1.400}); k.form(oval(0,-66,4),'ink',{line:0}); k.form('M-84 -46H84V-54H-84Z','stone',{line:1.400}); k.form('M-17 12V-18A17 17 0 0 1 17 -18V12Z','deep',{line:1.700}); k.flat([-60,-40,40,60].map(x => `M${x-5} -8V-26A5 5 0 0 1 ${x+5} -26V-8Z`).join(''),'ink'); for (let i=0; i<3; i++) k.form(box(-26-i*8,10+i*5.500,52+i*16,6),i%2 ? 'stone' : 'wall',{line:1.200})
  }},
  // A new master in the yard
  {id:168, x:1070, y:989, r:70, draw(k) {
    k.at(0,-4,1,() => { m.pagoda(k,0,0,2.150,{floors:2,wide:1.500,roof:'teal'}); for (const x of [-56,56]) { k.strokes([`M${x} 12V-52`],2.200); k.form(`M${x} -52H${x+17}V-12L${x+8.500} -18L${x} -12Z`,'red',{line:1.400}); k.form(oval(x+8.500,-36,5),'cloud',{line:1}) } for (const x of [-26,26]) { k.form(oval(x,10,6,7.500),'orange',{line:1.300}); k.strokes([`M${x-5} 8H${x+5}`,`M${x-5} 13H${x+5}`],.9) } })
  }},
  // Two swords cross between broken columns
  {id:190, x:1310, y:2228, r:110, ground:null, draw(k) {
    for (const [x,y,h,broken] of [[-86,0,62,true],[-58,-10,86],[58,-10,92,true],[88,0,56,true]]) m.pillar(k,x,y,18,h,{fill:'wall',broken}); const arc = (d, tint) => { k.form(d,tint,{line:1.700}) }; arc('M-74 -128C-20 -120 44 -78 70 -14C34 -62 -18 -100 -74 -128Z','sky'); arc('M80 -134C30 -118 -34 -78 -66 -18C-28 -66 24 -104 80 -134Z','gold'); k.strokes([0,1,2,3,4,5,6,7].map(i => { const a = i*TAU/8+.2; return `M${3+Math.cos(a)*13} ${-79+Math.sin(a)*13}L${3+Math.cos(a)*29} ${-79+Math.sin(a)*29}` }),3,'cloud'); k.form(oval(3,-79,6.500),'cloud',{line:1.300})
    const dust = m.puffs(0,2,64,15,14,k.roll); k.form(dust,'mist',{line:1.500}); k.shade(dust,(u,v) => v*.8-.2); m.dune(k,-60,22,140,28,'sand'); m.dune(k,62,24,140,26,'sand'); for (const [x,y,s] of [[-20,24,1.300],[16,28,1.600],[96,18,1.200],[-98,16,1.100]]) m.rock(k,x,y,s,'stone')
  }},
  // The hand of the clock runs back
  {id:206, x:789, y:898, r:106, draw(k) {
    k.at(-70,4,1,() => { k.form('M-34 0V-32H32V0Z','sepia',{line:1.600}); k.dots('M10 0V-32H32V0Z',.34); k.form('M-42 -30Q-26 -34 -18 -48H18Q26 -34 42 -30Q0 -24 -42 -30Z','wood',{line:1.700}); k.form(box(-10,-22,20,22),'gold',{line:1.300}); k.strokes(['M0 0V-22','M-10 -11H10'],1.100) }); m.bare(k,78,6,1.600,{flip:true}); k.form([[62,-46],[90,-60],[100,-38],[70,-26],[86,-12]].map(([x,y]) => `M${x} ${y}q5 -5 9 0q-4 5 -9 0Z`).join(''),'orange',{line:.9})
    k.line('M56 -104A60 60 0 0 0 -44 -118',7.500,'ink',true); k.line('M56 -104A60 60 0 0 0 -44 -118',4.200,'orange',true); k.form('M-58 -104L-54 -130L-34 -113Z','orange',{line:1.500})
    k.form('M-34 12V4H34V12Z M-28 5V-86H28V5Z','wood',{line:1.900}); k.dots('M10 5V-86H28V5Z',.4); k.form('M-36 -84Q-20 -88 0 -112Q20 -88 36 -84Q0 -76 -36 -84Z','sepia',{line:1.700}); k.form(oval(0,-60,22),'cloud',{line:2}); const ticks = []; for (let i=0; i<12; i++) { const a = i*TAU/12; ticks.push(`M${Math.cos(a)*16.500} ${-60+Math.sin(a)*16.500}L${Math.cos(a)*20} ${-60+Math.sin(a)*20}`) } k.strokes(ticks,1.500); k.line('M0 -60L-9 -70',2.800); k.line('M0 -60L4 -76',2); k.form(oval(0,-60,2.400),'red',{line:1}); k.form(box(-16,-32,32,33),'deep',{line:1.600}); k.strokes(['M0 -32L9 -9'],2,'gold'); k.form(oval(9.500,-8,7),'gold',{line:1.500})
  }},
  // The whole town under glass
  {id:213, x:992, y:1650, r:110, ground:'road', draw(k) {
    for (const x of [-58,58]) { m.pillar(k,x,-34,12,58,{fill:'wall'}); k.form(oval(x,-103,6),'gold',{line:1.300}) } for (const [x,y,w,h,wall] of [[-34,-18,26,52,'stone'],[-4,-22,30,74,'tile'],[30,-18,26,46,'wall'],[-56,-6,24,34,'wall'],[56,-6,24,38,'stone']]) m.block(k,x,y,w,h,{wall,cap:'slate',rows:Math.round(h/12),cols:3,lit:Array.from({length:Math.round(h/5)},() => Math.floor(k.roll()*h/4))}); for (const [x,y] of [[-36,10],[-8,14],[22,10]]) home(k,x-6,y,1.350); const glass = 'M-88 6C-94 -122 94 -122 88 6'; k.shade(glass+'Z',(u,v) => .34-v*.3+Math.abs(u-.5)*.2,{tint:'sky'}); k.line(glass,2.600,'sky'); k.line('M-70 -40C-62 -74 -36 -92 -14 -96',3.400,'cloud'); for (const x of [-96,96]) { m.pillar(k,x,16,15,78,{fill:'wall'}); k.form(oval(x,-72,8),'gold',{line:1.500}) } k.line('M-88 8Q0 40 88 8',1.900,'sky')
  }},
  // Swords that do as they like
  {id:230, x:770, y:1242, r:72, ground:null, draw(k) {
    const cave = 'M-70 10C-76 -40 -52 -82 -16 -88C28 -96 66 -64 70 10C40 22 -40 22 -70 10Z'; k.form(cave,'ink',{line:2.400}); k.shade('M-14 -90L-50 14H46L12 -90Z',(u,v) => .62-v*.4,{tint:'sky'}); k.shade(oval(0,8,60,12),() => .7,{tint:'steel'}); for (const [x,y,s,wrap,turn,ribbon] of [[-44,8,1.050,'violet',-.16],[-22,4,1.250,'red',.06,'red'],[4,12,1.500,'tile',-.04,'sky'],[28,5,1.200,'orange',.12],[48,10,1,'teal',-.1]]) blade(k,x,y,s,{wrap,turn,ribbon}); m.rock(k,-56,16,1.100,'rock'); m.rock(k,60,17,1.200,'rock')
  }},
  // Somebody fell from the sky
  {id:266, x:1256, y:1502, r:108, ground:'road', draw(k) {
    const rays = []; for (let i=0; i<17; i++) { const a = Math.PI+(i+.5)/17*Math.PI, far = i%2 ? 104 : 132; rays.push(`M${Math.cos(a)*48} ${-18+Math.sin(a)*48}L${Math.cos(a)*far} ${-18+Math.sin(a)*far}`) } k.strokes(rays,5,'gold'); for (const [x,y,w,h,turn] of [[-82,2,26,58,-.14],[80,4,28,64,.13]]) k.at(x,y,1,() => m.block(k,0,0,w,h,{wall:'stone',cap:'slate',rows:4,cols:2,lit:[]}),{turn}); k.form(oval(0,0,76,25),'earth',{line:1.900}); k.form(oval(0,3,60,17),'ink',{line:0}); k.strokes(['M-76 0L-100 14L-94 20','M76 2L104 12','M-44 21L-56 34L-44 38','M40 22L48 36','M0 26L-4 38'],2.200); k.form(oval(0,-22,37),'cloud',{line:2.100}); k.shade(oval(0,-22,37),(u,v) => (u*.7+v*.6-.55)*.95); k.flat('M-4 -59L4 -44L-6 -34L8 -22L-2 -10L10 4L16 2L6 -10L17 -22L4 -34L14 -46L7 -58Z','ink'); k.shade('M-4 -59L4 -44L-6 -34L8 -22L-2 -10L10 4L16 2L6 -10L17 -22L4 -34L14 -46L7 -58Z',() => .75,{tint:'violet'}); for (const [x,y,s] of [[-46,14,1.700],[-22,20,1.300],[30,20,1.600],[54,12,1.400],[8,24,1.100]]) m.rock(k,x,y,s,'steel')
  }},
  // The same town twice
  {id:317, x:1380, y:704, r:68, draw(k) {
    home(k,-46,4,1.700,{roof:'tile',glass:'gold'}); home(k,-36,20,1.400,{roof:'red',glass:'gold'}); k.strokes(['M14 18L4 24','M46 18L58 24'],3); const glass = oval(30,-34,31,46); k.form(oval(30,-34,37,52),'gold',{line:1.900}); k.shade(oval(30,-34,37,52),(u,v) => u*.6+v*.4-.4); k.form(glass,'deep',{line:1.500}); k.clip(glass,() => { k.shade(glass,(u,v) => .6-v*.7,{tint:'violet'}); home(k,34,-6,1.650,{roof:'violet',wall:'steel',glass:'red',flip:true}); home(k,20,10,1.350,{roof:'teal',wall:'steel',glass:'red',flip:true}); k.strokes(['M8 -46L26 -74','M16 -42L40 -76'],2.800,'cloud') })
  }},
  // A tower of games and a house for dolls
  {id:343, x:1413, y:1720, r:106, ground:'road', draw(k) {
    m.block(k,-54,4,58,122,{wall:'slate',cap:'steel',rows:8,cols:4,lit:[1,4,6,9,10,15,17,20,23,26,28,31],wide:.55}); k.form(box(-92,-104,17,70),'red',{line:1.500}); 'GAME'.split('').forEach((c,i) => k.write(c,-83.500,-87+i*16,17,{align:'center',tint:'cloud'})); k.strokes(['M-75 -96H-83','M-75 -42H-83'],1.500); k.form(oval(-54,-134,9),'gold',{line:1.300}); k.strokes(['M-54 -126V-118'],2.200)
    k.form('M-10 10V-62H92V10Z','wall',{line:1.900}); k.form('M-20 -60L41 -106L102 -60Z','pink',{line:1.900}); k.dots('M41 -106L102 -60H52Z',.3); k.form(oval(41,-78,9),'gold',{line:1.400}); for (const [x,y,fill] of [[-4,-56,'pink'],[44,-56,'ice'],[-4,-23,'gold'],[44,-23,'teal']]) k.form(box(x,y,42,28),fill,{line:1.400}); k.form(box(4,-38,22,8),'red',{line:1.100}); k.form(box(4,-45,5,14),'wood',{line:1}); k.form(oval(68,-42,6),'orange',{line:1.100}); k.form(box(58,-33,20,4),'wood',{line:1}); k.form(box(6,-10,14,12),'violet',{line:1.100}); k.strokes(['M28 5V-14'],1.500); k.form('M22 -13H34L31 -20H25Z','cloud',{line:1}); m.house(k,62,4,.9,{roof:'red',glass:'gold'}); m.streetlamp(k,-14,18,42,{flip:true}); m.car(k,26,24,.9,{fill:'orange'})
  }},
  // Blue fire as high as the sky
  {id:367, x:1307, y:933, r:108, draw(k) {
    for (const [x,w,h] of [[-62,20,118],[60,22,130],[-4,32,156]]) { const d = `M${x-w*.62} 8L${x-w*.4} ${-h*.5}L${x-w*.46} ${-h}Q${x} ${-h-12} ${x+w*.46} ${-h}L${x+w*.4} ${-h*.5}L${x+w*.62} 8Z`; k.form(d,'sky',{line:1.700}); k.shade(d,(u,v) => .95-Math.abs(u-.5)*2.400,{tint:'cloud'}); k.strokes([`M${x-w*.95} -20V${-h*.62}`,`M${x+w*.95} -34V${-h*.7}`],2.200,'sky') } for (const [x,y,s] of [[-92,0,1.300],[84,0,1.300]]) home(k,x,y,s,{glass:'ink'}); k.form('M-104 14V-18L-94 -26L-88 -14L-76 -24L-70 -6L-58 -12L-54 14Z','wall',{line:1.700}); k.form('M46 14V-10L56 -22L64 -8L76 -26L86 -12L100 -20V14Z','wall',{line:1.700}); k.dots('M76 14V-26L86 -12L100 -20V14Z',.4); k.form('M-36 16L-30 -8L-18 4L-10 -14L2 2L14 -10L20 6L34 -4L38 16Z','stone',{line:1.600}); k.strokes(['M-16 20L-22 32L-8 36','M12 20L20 34'],2); for (const [x,y,s] of [[-46,22,1.300],[42,24,1.500],[0,24,1.100]]) m.rock(k,x,y,s,'stone')
  }},
  // A castle in the shadow, frozen over
  {id:380, x:1000, y:732, r:106, draw(k) {
    const cold = oval(0,-60,76); k.form(cold,'deep',{line:1.700}); k.shade(cold,(u,v) => .8-Math.hypot(u-.5,v-.45)*1.900,{tint:'violet'}); k.at(-44,-98,.9,() => k.strokes(['M0 -13V13','M-11.300 -6.500L11.300 6.500','M-11.300 6.500L11.300 -6.500','M-4 -11L0 -7L4 -11','M-4 11L0 7L4 11'],2,'ice')); for (const [x,w,h] of [[-54,18,52],[54,18,56],[-28,20,74],[28,20,78],[0,30,94]]) m.tower(k,x,0,w,h,{wall:'steel',roof:'tile',windows:2}); k.form('M-70 8V-28H70V8Z','steel',{line:1.800}); k.dots('M28 8V-28H70V8Z',.4); k.form(Array.from({length:9},(_,i) => box(-68+i*15.600,-35,9,8)).join(''),'steel',{line:1.300}); k.form('M-13 10V-10A13 13 0 0 1 13 -10V10Z','ink',{line:1.500}); k.strokes(['M-6 10V-20','M0 10V-22','M6 10V-20'],1.300,'ice'); let ice = 'M-74 6'; for (let i=0; i<14; i++) ice += `L${-69+i*10.600} ${14+(i*7)%13}L${-64+i*10.600} 6`; k.form(ice+'V0H-74Z','ice',{line:1.200}); m.crystal(k,-90,14,1.500); m.crystal(k,88,16,1.700); m.crystal(k,-50,24,1.100); m.crystal(k,44,26,1.200)
  }},
  // Gardens that hang on chains
  {id:393, x:652, y:434, r:112, ground:null, draw(k) {
    const chain = (a, b) => { const n = 11; for (let i=0; i<=n; i++) { const u = i/n; k.line(oval(between(a[0],b[0],u),between(a[1],b[1],u)+Math.sin(u*Math.PI)*13,4.200,3),1.900,'ink'); k.line(oval(between(a[0],b[0],u),between(a[1],b[1],u)+Math.sin(u*Math.PI)*13,4.200,3),.8,'gold') } }; chain([-60,-88],[14,-104]); chain([-60,-14],[14,2]); chain([64,-68],[34,-10]); isle(k,-68,-78,42,40); m.pagoda(k,-72,-78,1.650,{floors:2,roof:'red'}); m.pine(k,-44,-74,.9); isle(k,62,-92,40,36); m.dome(k,62,-90,1.050,{roof:'tile'}); isle(k,4,4,74,58); m.pagoda(k,-24,6,2.350,{floors:3,roof:'teal'}); const pool = oval(36,10,24,8); k.form(pool,'water',{line:1.500}); m.steam(k,34,2,.9); m.blossom(k,8,14,1.500); m.fall(k,58,58,11,44,{foam:false}); petals(k,96,100,16)
  }},
  // The empty chair in front of the moon
  {id:407, x:1228, y:452, r:112, ground:null, draw(k) {
    isle(k,0,2,92,72,'steel'); for (const [x,s] of [[-72,1.500],[-50,2],[50,2],[72,1.500]]) flame(k,x,8,s,'violet'); for (let i=0; i<5; i++) k.form(box(-48+i*6,12-i*7,96-i*12,8),i%2 ? 'steel' : 'slate',{line:1.400}); const back = 'M-30 -22V-96L-40 -124L-20 -112L0 -142L20 -112L40 -124L30 -96V-22Z'; k.form(back,'deep',{line:2.200}); k.shade(back,(u,v) => (u-.45)*.9); k.form('M-20 -28V-92Q0 -108 20 -92V-28Z','red',{line:1.700}); k.shade('M-20 -28V-92Q0 -108 20 -92V-28Z',(u,v) => u*.5+v*.3-.3); k.form('M-32 -22V-42H32V-22Z','red',{line:1.700}); for (const x of [-37,37]) { k.form(box(x-7,-58,14,38),'deep',{line:1.700}); k.form(oval(x,-61,8),'gold',{line:1.500}) } k.form(oval(0,-118,6),'gold',{line:1.400})
    for (const [x,y,s,turn] of [[-104,-96,1.500,.3],[-86,-134,1.100,-.4],[98,-102,1.600,-.3],[82,-142,1.200,.5],[-112,-46,1,.8],[112,-54,1.100,-.7]]) k.at(x,y,s,() => { k.form('M-7 6L-3 -10L8 -5L4 9Z','ice',{line:1.200}); k.strokes(['M-3 -10L4 9'],.9) },{turn})
  }}
]

// The white town: a round rock with a wall at its front
const cx = 800, cy = 848, rx = 744, ry = 250
const rim = (u, lift = 0) => { const a = Math.PI*(1-u); return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry+lift] }
const below = [[1540,884],[1500,1000],[1462,1046],[1440,1030],[1380,1128],[1326,1108],[1270,1186],[1206,1160],[1130,1250],[1064,1212],[1000,1290],[930,1268],[850,1342],[780,1318],[716,1344],[650,1286],[586,1302],[520,1220],[452,1244],[392,1152],[330,1172],[262,1070],[206,1084],[150,984],[110,996],[60,884]]
// The town of today, and how the sheet cuts through its ground
const back = x => 1424+((x-800)/800)**2*26, front = x => 1806+Math.sin(x/90)*7+Math.sin(x/37)*3
const river = [[852,1396],[826,1480],[838,1560],[824,1680],[812,1812]]
const doors = {out:[1492,2052], in:[912,990]}
const via = {21:[[118,1450],[90,1230],[126,1040]],42:[[380,858]],110:[[640,880],[652,1040],[612,1260],[640,1430]],132:[[588,1700],[560,1860],[452,2040]],152:[[540,2284]],190:[[1060,2290]],213:[[806,1010],[868,1130],[922,1290],[936,1470]],266:[[1104,1612]],367:[[1522,1580],[1530,1370],[1484,1180],[1376,1040]],393:[[906,640],[790,566]],407:[[868,520],[1050,540]]}

export function plan(arcs) {
  const list = arcs.map(({id}) => places.find(p => p.id===id)).filter(Boolean).map(p => ({...p,foot:-16}))
  // Between the desert and the old days the way goes through a door in the air.
  const way = stops => {
    const cut = stops.findIndex(({id}) => id===206)
    if (cut<1) return ways(stops,via)
    const first = ways([...stops.slice(0,cut),{id:'out',x:doors.out[0],y:doors.out[1],foot:0}],via), then = ways([{id:'in',x:doors.in[0],y:doors.in[1],foot:0},...stops.slice(cut)],via)
    return [...first.slice(0,-1),[...first.at(-1),...then[1]],...then.slice(2)]
  }
  return {size, folds:[2,2], zoom:1.04, places:list, way}
}

export async function draw(k, sheet) {
  const {places:list, tone, way, count, pause, t, words} = sheet, {pen, roll} = k, [w,h] = size
  const any = list.some(p => tone(p.id)>0), known = reach(sheet,150), here = (x, y, more = 0) => any && known(x,y,more) ? 1 : 0, near = any ? ken(sheet,125) : () => 0
  const spot = p => oval(p.x,p.y-34,p.r*1.050,p.r*.96), print = tint => wash(k,sheet,tint,{shape:spot,far:1.080})
  const lay = (shape, tint) => { k.tone = 1; k.flat(shape,'paper'); k.clip(shape,() => print(tint)) }
  const edge = (points, wide) => { for (const {on,points:part} of pieces(points,here)) { k.tone = on ? 1 : 0; k.line(open(part),wide,'ink',true) } }
  const dusk = (shape, amount, options) => { k.tone = 1; if (any) k.shade(shape,(u,v,x,y) => amount(u,v,x,y)*near(x,y),options) }
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  print('night')
  dusk(box(0,0,w,1420),(u,v) => .3-v*.5,{tint:'deep'})
  k.clip(box(0,1840,w,h),() => print('deep'))
  // The moon stands there from the first evening on.
  const [mx,my,mr] = moon
  k.tone = any ? 1 : 0
  if (any) k.shade(oval(mx,my,mr*1.640),(u,v,x,y) => { const far = Math.hypot(x-mx,y-my)/mr; return far<.97 || near(x,y)>.94 ? 0 : (1.640-far)*1.900 },{tint:'night'})
  k.seed(5)
  for (let i=0; i<330; i++) {
    // All dice fall for every star, or the night would look different on the next print.
    const x = roll.of(50,w-50), y = roll()<.62 ? roll.of(50,1410) : roll.of(1890,2190), s = roll.of(1.100,2.700), far = Math.hypot(x-mx,y-my), cross = roll()<.12, warm = roll()<.3
    if (far<mr+14) continue
    const on = here(x,y,-14) || any && far<mr*1.420
    k.tone = on ? 1 : 0
    if (on) cross ? k.flat(`M${x} ${y-s*3.400}L${x+s*.8} ${y-s*.8}L${x+s*3.400} ${y}L${x+s*.8} ${y+s*.8}L${x} ${y+s*3.400}L${x-s*.8} ${y+s*.8}L${x-s*3.400} ${y}L${x-s*.8} ${y-s*.8}Z`,'moon') : k.flat(oval(x,y,s),warm ? 'gold' : 'cloud')
    else if (i%3===0) k.line(oval(x,y,s),.8)
  }
  k.tone = any ? 1 : 0
  for (const [far,wide] of [[24,1.600],[12,3]]) k.line(oval(mx,my,mr+far),wide,'sky')
  k.form(oval(mx,my,mr),'moon',{line:2.600})
  k.clip(oval(mx,my,mr),() => {
    k.seed(31)
    for (const [x,y,a,b] of [[-120,-120,84,52],[20,-170,58,30],[110,-90,72,56],[-170,20,50,64],[-40,-20,66,42],[150,60,48,66],[-110,140,82,46],[60,150,74,40],[60,30,30,22]]) { const d = m.shifted(m.coast(k.roll,a,b,{n:13,rough:.24}),mx+x,my+y); k.flat(d,'crater'); k.shade(d,(u,v) => .34-(u+v)*.12,{tint:'sky'}) }
    for (const [x,y,r] of [[-60,-86,15],[84,-26,12],[-20,96,18],[170,-20,10],[-150,90,12],[20,-110,9],[118,130,13]]) { k.line(oval(mx+x,my+y,r),1.300,'sky'); k.shade(oval(mx+x,my+y,r),(u,v) => .7-(u+v)*.5,{tint:'sky'}) }
    k.shade(oval(mx,my,mr),(u,v) => (Math.hypot(u-.36,v-.34)-.42)*1.500,{tint:'sky'})
  })
  for (const [x,y] of [[-80,-166],[-120,-101],[-41,-101]]) {
    k.form(oval(mx+x,my+y,21),'crater',{line:1,tint:'sky'})
    k.dots(oval(mx+x,my+y,20),.31,'sky')
  }
  k.seed(8)
  for (const [x,y,cw,ch,fill] of [[1010,560,250,44,'mist'],[1462,520,190,36,'mist'],[1452,196,150,26,'cloud'],[470,330,190,34,'mist'],[250,470,240,42,'mist'],[880,250,130,24,'cloud'],[150,612,150,28,'mist'],[1520,1320,170,32,'mist'],[290,1300,210,36,'mist'],[1130,1370,170,28,'mist'],[1180,2010,170,26,'steel'],[160,1990,180,28,'steel']]) { k.tone = here(x,y,20) || any && Math.hypot(x-mx,y-my)<mr*1.300 ? 1 : 0; m.cloud(k,x,y,cw,ch,{fill}) }
  await pause()

  // --- The rock of the white town ---
  const arc = Array.from({length:97},(_,i) => rim(i/96)), base = arc.map(([x,y]) => [x,y+34]), cliff = [...base,...below], top = oval(cx,cy,rx,ry)
  lay(cliff,'rock')
  dusk(cliff,(u,v,x) => u*.5+Math.abs(Math.sin(x/47))*.3+v*.25-.3)
  edge(below,2.400)
  k.seed(12)
  for (let i=0; i<below.length-1; i++) { const [x,y] = below[i], up = rim((x-cx+rx)/rx/2*.94+.03,40)[1], far = Math.min(y-up,120)*k.roll.of(.5,.9); k.tone = here(x,y-30); if (far>20) k.strokes([`M${x} ${y-4}L${x+k.roll.of(-12,12)} ${y-far*.5}L${x+k.roll.of(-9,9)} ${y-far}`],1.700) }
  for (const [x,y,s,fill] of [[452,1234,1.500,'ice'],[1000,1284,1.700,'ice'],[1270,1178,1.300,'violet'],[262,1066,1.200,'violet']]) { k.tone = here(x,y); k.at(x,y,-s,() => m.crystal(k,0,0,1,fill)) }
  lay(top,'plaza')
  dusk(top,(u,v) => (v-.55)*.5+(u-.6)*.24)
  edge(Array.from({length:121},(_,i) => { const a = Math.PI+i/120*Math.PI; return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry] }),2)
  // Lanes run like rings and rays through the town.
  for (const part of [.46,.76]) for (const {on,points} of pieces(Array.from({length:161},(_,i) => { const a = i/160*TAU; return [cx+Math.cos(a)*rx*part,cy+Math.sin(a)*ry*part] }),here)) { k.tone = on ? 1 : 0; k.line(open(points),11,'ink',true); k.line(open(points),8.500,on ? 'court' : 'paper',true) }
  await pause()

  // Terraces follow the bends of the two ring roads.
  const cat = (x,y) => k.at(x,y,1,() => {
    k.form('M-10 0Q-12 -11 -6 -15L-8 -27L0 -22L7 -27L6 -16Q12 -11 9 0Z','ink')
    k.line('M6 -2Q25 -1 19 -16',4)
    k.flat('M-5 -18h3v2h-3ZM1 -18h3v2h-3Z','gold')
  })
  for (const [x,y,len,slope] of [[273,751,5,-.31],[540,855,4,-.17],[671,691,6,-.06],[667,955,4,.09],[808,633,4,.12],[1058,830,5,.1],[1170,704,4,.27],[495,1051,5,.1],[862,1055,4,-.09],[1370,841,3,.18]]) {
    k.tone = here(x,y)
    k.at(x,y,1,() => {
      for (const off of [-39,0]) {
        k.form(box(0,off-24,len*27,28),'wall')
        for (let i=0;i<len;i++) {
          k.form(box(i*27+6,off-15,13,16),'wood',{line:1})
          k.flat(box(i*27+8,off-13,9,7),'moon')
        }
        k.form([[-6,off-19],[6,off-33],[len*27-3,off-33],[len*27+9,off-19]],off ? 'slate' : 'teal')
      }
      m.blossom(k,-4,9,1.6)
      m.blossom(k,len*27+4,-32,1.1)
    },{turn:slope})
  }
  for (const [x,y] of [[177,799],[608,951],[793,680],[1195,942],[1152,799]]) {
    k.tone = here(x,y)
    for (let i=4;i>0;i--) k.line(oval(x,y,10*i,4*i),1.2,'wood')
    m.rock(k,x,y,1.6,'stone')
    m.blossom(k,x+25,y,1.8)
  }
  k.tone = here(604,937)
  k.form(box(581,911,18,32),'tile')
  k.form(box(583,914,14,9),'moon',{line:1})
  cat(626,954)
  // A scalloped front wall comes off the cliff in a single cut.
  k.tone = tone(21)
  k.stand(21,() => {
    for (let i=12;i<84;i++) {
      const [x,y] = arc[i], [a,b] = arc[i+1], high = i%2 ? 0 : 7
      k.form([[x,y-8-high],[a,b-8-high],[a,b+38],[x,y+38]],'wall',{line:1.3})
      k.flat([[x,y+24],[a,b+24],[a,b+37],[x,y+37]],'steel')
    }
    for (const i of [15,34,48,62,81]) {
      const [x,y] = arc[i]
      m.pagoda(k,x,y+34,i===48 ? 1.7 : 1.1,{roof:'slate',floors:2})
    }
  })
  await pause()


  // --- The town of today ---
  const land = Array.from({length:81},(_,i) => { const x = 20+i*19.500; return [x,back(x)] }), lip = Array.from({length:81},(_,i) => { const x = 20+i*19.500; return [x,front(x)] }), roots = Array.from({length:53},(_,i) => { const x = 20+i*30; return [x,front(x)+72+(i%2 ? 24 : 0)+Math.sin(i*1.700)*12] })
  k.seed(33)
  for (let x=64; x<1544; x+=k.roll.of(25,37)) { const wide = k.roll.of(21,33), high = k.roll.of(26,82), rows = Math.round(high/10); if ([104,628,932,1526,846].some(a => Math.abs(a-x)<27)) continue; k.tone = here(x,1410); m.block(k,x,back(x)+5,wide,high,{wall:k.roll.pick(['slate','steel','tile','slate']),cap:'deep',rows,cols:3,lit:Array.from({length:rows},() => Math.floor(k.roll()*rows*3)),wide:.55}) }
  const cut = [...lip,...roots.toReversed()], ground = [...land,...lip.toReversed()]
  lay(cut,'earth')
  dusk(cut,(u,v) => v*.75-.1)
  edge(roots,2.400)
  for (const far of [22,46]) for (const {on,points} of pieces(lip.map(([x,y]) => [x,y+far+Math.sin(x/53)*6]),here)) { k.tone = on ? 1 : 0; k.line(open(points),1.200) }
  k.seed(35)
  for (let i=0; i<46; i++) { const x = k.roll.of(60,1540), y = front(x)+k.roll.of(14,66); k.tone = here(x,y); k.form(oval(x,y,k.roll.of(3,8),k.roll.of(2.500,5)),k.roll.pick(['rock','steel','stone']),{line:1}) }
  k.tone = here(1210,1840)
  k.form('M1072 1861V1838Q1074 1826 1088 1826H1352Q1366 1826 1368 1838V1861Z','ink',{line:1.700})
  for (const x of [1116,1194,1272]) { k.form(`M${x-36} 1857V1840Q${x-36} 1833 ${x-28} 1833H${x+36}V1857Z`,'orange',{line:1.400}); k.form([-22,-6,10,25].map(a => box(x+a-5,1838,10,9)).join(''),'gold',{line:1}) }
  lay(ground,'town')
  dusk(ground,(u,v) => (v-.62)*.7)
  edge(land,1.700)
  edge(lip,2.200)
  // Streets, and the river that falls off the edge
  const streets = [[[60,1500],[420,1480],[700,1452],[1100,1462],[1540,1494]],[[60,1702],[330,1690],[600,1660],[820,1700],[1120,1722],[1340,1770]],[[420,1480],[356,1620],[330,1790]],[[560,1466],[566,1600],[556,1796]],[[1088,1462],[1120,1600],[1118,1796]],[[1350,1474],[1332,1600],[1320,1790]]].map(points => flow(points)), parts = streets.flatMap(points => pieces(points,here))
  for (const step of [0,1]) for (const {on,points} of parts) { k.tone = on ? 1 : 0; k.line(open(points),step ? 13 : 16,step ? on ? 'road' : 'paper' : 'ink',true) }
  const stream = flow(river)
  k.clip(ground,() => { for (const step of [0,1]) for (const {on,points} of pieces(stream,here)) { k.tone = on ? 1 : 0; k.line(open(points),step ? 38 : 42,step ? on ? 'water' : 'paper' : 'ink',true) } })
  k.tone = here(812,1840)
  m.fall(k,812,1968,42,160,{foam:false})
  smoke(k,796,1974,1,2,'mist')
  smoke(k,826,1980,.9,2,'mist')
  for (const y of [1500,1590,1740]) { k.tone = here(830,y); m.ripples(k,y===1590 ? 837 : 826,y,.6,k.tone ? 'cloud' : 'ink') }
  for (const [x,y] of [[838,1462],[822,1702]]) { k.tone = here(x,y); k.form(`M${x-30} ${y+8}Q${x} ${y-16} ${x+30} ${y+8}V${y-4}Q${x} ${y-28} ${x-30} ${y-4}Z`,'red',{line:1.500}); k.strokes([`M${x-18} ${y-12}V${y-3}`,`M${x} ${y-16}V${y-7}`,`M${x+18} ${y-12}V${y-3}`],1.300) }
  // Shop fronts and a row of yellow reflections on the wet road.
  for (const [x,y,n] of [[130,1744,3],[390,1544,3],[583,1794,4],[920,1798,4],[1162,1655,4],[1380,1565,2]]) {
    k.tone = here(x,y)
    k.at(x,y,1,() => {
      for (let i=0;i<n;i++) {
        const a = i*43, high = i%2 ? 58 : 78
        m.block(k,a,0,41,high,{wall:i%2 ? 'tile' : 'slate',cap:'ink',rows:4,cols:3,lit:[1,4,5,7,9,11]})
        k.form(box(a-20,-23,41,9),i%2 ? 'moon' : 'gold')
        for (let j=0;j<7;j++) k.flat(box(a-17+Math.sin(j)*7,5+j*3,27-j*3,1.6),'gold',.75-j*.072)
      }
      m.streetlamp(k,-23,0,51)
    })
  }
  k.tone = tone(1)
  k.stand(1,() => {
    for (const x of [65,245,467,675]) {
      k.form(box(x,1770,8,122),'ink')
      k.line(open([[x-12,1786],[x+21,1786]]),5)
      if (x!==675) {
        const to = x===65 ? 245 : x===245 ? 467 : 675
        k.loose(() => k.at(x,1786,1,() => {
          for (const y of [0,8,19]) k.line(`M0 ${y}Q100 ${y+45} ${to-x} ${y}`,2)
        }))
      }
    }
    for (const x of [80,158,236,319,396,579]) m.gable(k,x,1898,73,43,{roof:'ink',wall:'deep',rows:1})
    k.flat(box(138,1870,10,16),'ice')
    cat(200,1844)
    k.form('M483 1856Q517 1802 550 1856Z','gold')
    k.line('M517 1856V1892q0 12 10 3',3)
  })
  await pause()

  // White desert. Broken arches are buried at different depths.
  for (const [x,y,s] of [[67,2172,.94],[512,2176,1.23],[1091,2143,.77],[1532,2215,1.44],[379,2365,1.15]]) {
    k.tone = here(x,y)
    k.at(x,y,s,() => {
      k.form('M-42 2V-93Q-42 -159 50 -155L31 -142L44 -128Q-9 -125 -9 -88V2Z','dune')
      k.dots('M-29 1V-89Q-29 -140 39 -144L29 -132Q-11 -120 -9 -90V0Z',.49)
      for (let j=0;j<6;j++) k.form(box(-8-j*9,-j*8,56,9),'ice')
    },{turn:x>900 ? .18 : -.16})
  }
  for (const [i,d] of ['M26 2110Q210 2063 462 2154Q707 2013 980 2128Q1319 2042 1574 2100','M26 2167Q175 2108 526 2247Q915 2076 1347 2220L1574 2145','M26 2324Q364 2190 768 2347Q1221 2191 1574 2296'].entries()) {
    const sand = d+'V2460H26Z'
    lay(sand,i===0 ? 'dune' : 'sand')
    dusk(sand,(u,v) => .8-v*2.7,{tint:'teal'})
    k.tone = here(820,2250)
    k.line(d,2,'teal')
  }
  for (let i=0;i<13;i++) {
    k.tone = here(1156,2300)
    k.flat(oval(1100+i*9+Math.sin(i/2)*15,2412-i*10+(i%2)*7,3,6),'teal')
  }
  k.tone = tone(132)
  k.stand(132,() => {
    const ridge = 'M36 2385Q175 2282 330 2365Q485 2435 649 2395L587 2441H36Z'
    k.form(ridge,'sand')
    k.shade(ridge,(u,v)=>v-.19,{tint:'teal'})
    quartz(k,80,2370,2.4)
    quartz(k,353,2381,1.9,true)
    cat(230,2338)
  })
  await pause()


  // --- The way, a thread of light ---
  const lines = ways => { const path = new Path2D(); for (const points of ways) points.forEach(([x,y],i) => path[i && Math.hypot(x-points[i-1][0],y-points[i-1][1])<gap ? 'lineTo' : 'moveTo'](x,y)); return path }
  k.tone = 0
  way.forEach((points,i) => { if (i>=count) trail(k,points,{width:5}) })
  k.tone = 1
  const light = lines(way.slice(0,count))
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  if (count>1) {
    for (const [wide,part] of [[62,.12],[44,.28],[28,.5]]) { pen.strokeStyle = k.screen(part,'sky'); pen.lineWidth = wide; pen.stroke(light) }
    for (const [wide,tint] of [[15,'ink'],[11,'orange'],[3.400,'cloud']]) { pen.strokeStyle = k.color(tint); pen.lineWidth = wide; pen.stroke(light) }
  }
  pen.restore()
  const arrived = i => tone(i)>0
  for (const [x,y] of Object.values(doors)) {
    k.tone = arrived(206) ? 1 : 0
    k.form(oval(x,y,27),'orange',{line:2.200}); k.form(oval(x,y,20.500),'ink',{line:0})
    k.at(x,y,1,() => { for (let i=0; i<3; i++) k.at(0,0,1,() => k.line('M0 0C6 -2 11 -8 10 -17',2.400,'cloud'),{turn:i*TAU/3}) })
  }
  await pause()

  // The door to the sky, and the teeth of the tear in the street.
  k.tone = tone(21)
  k.at(90,1230,1,() => {
    for (const x of [-35,9]) {
      k.form(box(x,-44,27,79),'wall')
      for (let i=0;i<5;i++) k.line(box(x+4,-40+i*14,19,14),1)
    }
    k.form('M-51 -42L-41 -56H42L52 -42Z','teal')
  })
  k.tone = tone(132)
  k.at(544,1910,1,() => {
    for (let i=0;i<7;i++) k.form(box(i%2 ? -27 : 8,i*10-35,17,7),'ice')
  },{turn:.46})
  for (const p of list.toSorted((a,b) => a.y-b.y)) {
    const own = tone(p.id)
    k.tone = own===.5 ? .8 : own
    k.seed(p.id+3)
    k.boxes.set(p.id,k.bounds(() => k.at(p.x,p.y,1,() => {
      if (p.ground!==null) {
        const r = p.r
        k.form([[-r,-9],[-r*.72,-30],[r*.85,-28],[r+9,4],[r*.73,23],[-r+10,25]],p.ground ?? 'court',{line:1.4})
        k.dots([[-r+10,25],[r*.73,23],[r+9,4],[r*.82,33],[-r+19,36]],.31)
      }
      const scale = ({42:1.35,152:1.44,393:1.35,407:1.24,21:1.14,132:1.23,213:1.17,343:1.1,380:1.16})[p.id] ?? 1
      k.at(0,0,scale,() => k.stand(p.id,() => p.draw(k),{late:[1,21,132].includes(p.id)}))
    })))
    await pause()
  }
  // The name, written with a wide brush
  k.tone = 1
  k.at(322,168,1,() => {
    k.flat('M-262 -44C-200 -62 -60 -54 60 -60C140 -64 214 -58 256 -66L238 -52L268 -48L236 -38L262 -30L230 -20L258 -8L226 0L250 14L216 20L236 34C160 44 40 36 -70 46C-140 52 -214 44 -246 52L-232 40L-268 34L-238 24L-264 10L-240 0L-270 -14L-242 -24Z','ink')
    k.strokes(['M-256 60C-120 50 60 54 214 42','M-226 -66C-80 -74 90 -66 210 -76'],3.200)
    k.write('BLEACH',0,32,96,{align:'center',tint:'paper',space:9,most:440})
    // On a printed night the small letters are light.
    const night = near(322,96)>.5
    for (const [text,y,s,space] of [[t('Nachtplan','Map of the night').toUpperCase(),-78,17,5],[words[0],82,18,.5]]) k.write(text,0,y,s,{align:'center',space,tint:night ? 'paper' : 'ink',edge:night ? 'night' : 'paper'})
  })
  compass(k,1470,2380,60,{star:'orange',disc:'paper',north:t('N','N')})
  frame(k,w,h)
}


export function air({drift,here,tone}) {
  for (const [x,y] of [[977,224],[1305,459],[617,544]]) drift('cloud',x,y,187,'#fff9e9',21,118,-6,0,.49)
  for (let i=0;i<8;i++) {
    drift('rain',180+i*187,1320+i%3*89,62,'#d7eaff',2.4+i%3*.38,-62,216,0,.62)
    drift('petal',265+i*131,666+i%3*155,15,'#ed85a4',7+i%4,69,106,210)
    drift('light',118+i*185,2200+i%3*78,57,'#72c6cd',8+i%4,112,-13,0,.67)
  }
  const {x,y,id} = here
  if (y<1350) {
    for (let i=0;i<7;i++) drift('petal',x-115+i*46,y-232+i%3*57,23+i%3*3,i%2 ? '#ee76a4' : '#ffc2cc',6+i*.34,-90,193,236)
  } else if (y<2020) {
    for (let i=0;i<12;i++) drift('rain',x-126+i*28,y-272+i%4*72,52,tone(id) ? '#cceafa' : '#294287',1.8+i%3*.28,-71,249,0,.71)
  } else {
    for (let i=0;i<4;i++) drift('light',x-178+i%2*104,y+68-i*51,86,'#37899a',6+i*.65,183,-26)
  }
  for (const a of [-1,1]) drift('spark',x+a*115,y-56,35,y>2020 ? '#99fcff' : '#ffc251',3.6+a*.5,4,-54,47)
}
