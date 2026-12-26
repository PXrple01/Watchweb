// The railway map of Monster. The story travels through Germany and Bohemia, so its places lie
// roughly where they are on a real map, and the way runs on rails. The houses are invented.
// Before you draw it anew: read AGENTS.md in this folder and the plan in monster.md.
import { TAU, between, box, dice, flow, oval } from './kit.js'
import { frame, reach, track, wash } from './paper.js'
import * as m from './motifs.js'

const size = [1800,1800]
export const fonts = {Jost:'../rewind/jost-600.woff2'}
export const look = {face:'Jost, Manrope, sans-serif', names:{accent:'#b3272d'}, hand:{paper:'#f5ecd8', ink:'#1b1a22'}}
export const colors = {
  land:'#c1bea1', leaf:'#8f9b7c', pine:'#435f5a', field:'#c49f67', earth:'#b98d5f', water:'#8bb7c6', deep:'#437487', sea:'#a9cbd2', red:'#b3272d', rock:'#c0704f', stone:'#c2beb2', wall:'#f3e6c9', roof:'#7b5050', slate:'#5c6a80', steel:'#93a3b2',
  blue:'#35597f', gold:'#f4c348', wood:'#8a6040', cloud:'#fffaf0', night:'#23253a', copper:'#79a894', rose:'#d0304a', paving:'#cfc8b8', rain:'#6f8597'
}
const open = points => Object.assign(points,{closed:false})
const {block,gable,car,bare,fence,streetlamp,pine,tree,bush,tower,puffs} = m

// Every place stands on its own plate, like the parts of a model railway. 0, 0 is the middle of
// the plate, the station lies at its front edge.
const places = [
  // A hospital on the Rhine
  {id:1, x:255, y:812, draw(k) {
    k.form('M-93 -4L-89 -140H-84L-80 -4Z','stone',{line:1.500}); k.dots('M-86 -4V-140H-84L-80 -4Z',.42); k.form('M-101 -138L-97 -153H-76L-72 -138L-79 -129H-94Z','slate',{line:1.500}); k.strokes(['M-98 -142H-75'],2,'gold'); k.strokes(['M-86.500 -153V-184'],2.200)
    block(k,80,8,62,58,{rows:3,cols:4,lit:[1,6]}); block(k,-4,2,124,92,{rows:4,cols:7,lit:[3,8,12,20,26],cap:'slate'})
    k.form(box(8,-126,48,30),'wall',{line:1.500}); k.dots(box(40,-126,16,30),.34); k.form(box(14,-121,30,20),'gold',{line:1.300}); k.strokes(['M29 -121V-114','M20 -111H38'],2.200); k.flat('M20 -111Q29 -118 38 -111Z','ink')
    k.form(box(-62,-125,30,29),'blue',{line:1.500}); k.write('H',-47,-103,25,{align:'center',tint:'cloud'})
    k.form('M-30 2V-17H18V2Z','gold',{line:1.300}); k.form('M-38 -17L-33 -25H21L26 -17Z','slate',{line:1.300}); k.strokes(['M-14 2V-17','M2 2V-17'],1.500)
    car(k,-62,20,1.350,{fill:'cloud',van:true}); k.form(box(-74,-3,14,4),'red',{line:.9}); k.form(box(-60,-11,6,4),'blue',{line:.9}); tree(k,98,20,1.150); tree(k,52,22,.95); streetlamp(k,24,24,30)
  }},
  // The castle above the old bridge
  {id:5, x:405, y:1262, draw(k) {
    const hill = 'M-112 0C-104 -44 -72 -72 -26 -78C30 -84 82 -60 110 0Z'; k.form(hill,'pine',{open:true,line:1.700}); k.shade(hill,(u,v) => (u*.6+v*.3-.42)*.9)
    k.form('M-66 -62V-112L-60 -121L-53 -113L-48 -126L-40 -116V-66Z','rock',{line:1.500}); k.dots('M-51 -64V-118L-48 -126L-40 -116V-66Z',.42); k.form('M-42 -68V-108H-30L-24 -120L-18 -108H-6L0 -120L6 -108H34V-68Z','rock',{line:1.500}); k.dots('M8 -68V-108H34V-68Z',.4)
    k.form('M30 -64V-124H56V-60Z','rock',{line:1.500}); k.dots('M44 -62V-124H56V-60Z',.42); k.form('M26 -122L43 -148L60 -122Z','slate',{line:1.500})
    k.flat('M-34 -82V-96A4 4 0 0 1 -26 -96V-82Z M-16 -82V-96A4 4 0 0 1 -8 -96V-82Z M4 -82V-96A4 4 0 0 1 12 -96V-82Z M18 -82V-96A4 4 0 0 1 26 -96V-82Z M39 -104V-112A4 4 0 0 1 47 -112V-104Z M-58 -92V-100A3.500 3.500 0 0 1 -51 -100V-92Z','ink')
    for (const [x,y,s] of [[-92,-20,1.050],[-76,-36,1],[-54,-44,.95],[62,-46,1],[80,-32,1.100],[96,-12,1],[-30,-48,.9],[34,-46,.95]]) pine(k,x,y,s)
    for (const [x,y,w,h,roof] of [[-6,-12,26,22,'roof'],[22,-14,24,24,'roof'],[48,-10,26,22,'slate']]) gable(k,x,y,w,h,{roof,rows:2,lit:[1]})
    k.form('M-114 2Q0 -10 114 2L108 26Q0 36 -108 26Z','water',{line:1.300}); k.strokes(['M-100 12q8 -5 16 0t16 0','M78 20q8 -5 16 0'],1.300,'deep')
    k.form('M-64 25V-6Q20 -16 108 -6V24H98A13 15 0 0 0 72 24H64A13 15 0 0 0 38 25H30A13 15 0 0 0 4 25H-4A13 15 0 0 0 -30 25H-38A12 15 0 0 0 -58 25Z','rock',{line:1.600}); k.shade('M-64 25V-6Q20 -16 108 -6V24H98A13 15 0 0 0 72 24H64A13 15 0 0 0 38 25H30A13 15 0 0 0 4 25H-4A13 15 0 0 0 -30 25H-38A12 15 0 0 0 -58 25Z',(u,v) => (v-.35)*.8); k.strokes(['M-62 -2Q20 -12 106 -2'],1.200)
    for (const x of [-92,-66]) tower(k,x,20,16,46,{wall:'cloud',roof:'slate',top:'dome',windows:1}); k.form('M-88 20V-18H-70V20Z','cloud',{line:1.300}); k.flat('M-84 20V-2A5 5 0 0 1 -74 -2V20Z','ink')
  }},
  // An empty house behind the wall
  {id:9, x:1130, y:620, top:'paving', draw(k) {
    k.form('M67 -20L72 -128H76L81 -20Z','stone',{line:1.500}); k.dots('M74 -20V-128H76L81 -20Z',.44); k.form(oval(74,-114,13),'steel',{line:1.500}); k.shade(oval(74,-114,13),(u,v) => (u*.7+v*.6-.6)); k.strokes(['M62 -114H86'],1.500); k.strokes(['M74 -127V-160'],2.400); k.strokes(['M74 -134V-141','M74 -148V-153'],3,'red')
    block(k,-16,-2,150,84,{rows:4,cols:9,wall:'stone',cap:'slate',lit:[14]}); k.form('M-46 -84L-16 -112L14 -84Z','stone',{line:1.500}); k.dots('M-8 -105L14 -84H-8Z',.4); k.form(oval(-16,-94,8),'cloud',{line:1.400}); k.strokes(['M-16 -94V-100','M-16 -94L-12 -92'],1.300); k.flat('M-24 -2V-20A8 8 0 0 1 -8 -20V-2Z','ink')
    bare(k,-104,10,1.450); bare(k,96,2,1.250,{flip:true}); fence(k,-44,18,120,19); k.form('M-24 20V-8H-19V20Z M4 20V-8H9V20Z','stone',{line:1.200})
    k.form('M34 24V-6H112V20Z','wall',{line:1.500}); k.dots('M80 23V-6H112V20Z',.36); k.form('M30 -5V-11Q74 -15 116 -11V-5Q74 -9 30 -5Z','stone',{line:1.300}); k.strokes(['M53 23V-6','M72 22V-6','M92 21V-6'],1.100); k.strokes(['M40 14L46 4L50 12L57 2'],2.400,'red'); streetlamp(k,-92,26,38)
    k.strokes(['M-82 22V2','M-64 22V2','M-85 2H-61','M-78 2V15','M-68 2V15'],1.500); k.form(box(-80,14,14,3.500),'wood',{line:1})
  }},
  // Towers of glass and old gables
  {id:14, x:609, y:944, top:'paving', draw(k) {
    const high = (x, w, h, fill, roof) => { k.form(`M${x-w/2} 0V${-h}${roof ?? 'h'+w}V0Z`,fill,{line:1.500}); k.dots(`M${x+w*.12} 0V${-h}H${x+w/2}V0Z`,.38); const rows = []; for (let y=h-8; y>30; y-=9) rows.push(`M${x-w/2+4} ${-y}H${x+w/2-4}`); k.strokes(rows,2,fill==='slate' ? 'steel' : 'slate'); const lights = []; for (let i=0; i<h/22; i++) lights.push(box(x-w/2+4+k.roll()*(w-14),-30-k.roll()*(h-44),5,5)); k.form(lights.join(''),'gold',{line:.7}) }
    high(-78,28,112,'slate','l14 -26l14 26'); high(-44,26,84,'steel'); high(1,34,152,'steel','v-12h8v-12h18v12h8v12'); high(34,24,128,'slate','q12 -24 24 0'); high(65,28,98,'steel','l28 -24v24'); high(94,20,70,'slate')
    k.strokes(['M1 -176V-198'],2); for (const [x,w,h,options] of [[-88,30,34,{roof:'roof',beams:true,lit:[1]}],[-46,34,36,{step:true,wall:'wall',lit:[2]}],[-11,37,42,{step:true,wall:'rock',lit:[0]}],[26,34,36,{step:true,wall:'wall',lit:[3]}],[64,30,34,{roof:'slate',beams:true,lit:[0]}],[95,26,30,{roof:'roof',beams:true}]]) gable(k,x,6,w,h,options)
    tree(k,-106,16,1); tree(k,108,16,.95); k.form(oval(12,20,20,6),'stone',{line:1.300}); k.form(oval(12,18,15,4),'water',{line:1.100}); k.line(open([[12,18],[12,2]]),2,'ink',true); k.strokes(['M12 3Q6 0 4 14','M12 3Q18 0 20 14'],1.500,'deep'); streetlamp(k,-62,24,28); streetlamp(k,74,24,28,{flip:true})
  }},
  // Somewhere on a country road
  {id:18, x:838, y:1148, top:'field', draw(k) {
    const back = 'M-112 -2C-92 -40 -52 -46 -20 -32C10 -56 66 -58 110 -4Z'; k.form(back,'leaf',{open:true,line:1.500}); k.shade(back,(u,v) => (v*.6+u*.4-.45)*.9); for (const [x,y,s] of [[66,-36,.9],[78,-30,1],[90,-22,.95],[56,-42,.85]]) pine(k,x,y,s)
    k.form('M10 -44C2 -34 34 -26 10 -14C-22 0 -30 10 -14 28L22 26C10 12 24 4 44 -10C62 -24 24 -34 18 -45Z','slate',{line:1.500}); k.strokes(['M14 -42Q12 -34 24 -28','M28 -20Q14 -8 4 -4','M-4 2Q-8 10 0 24'],1.900,'cloud')
    gable(k,-74,2,50,40,{roof:'roof',beams:true,rows:2,cols:3,lit:[0,2,4]}); k.form('M-49 2V-36L-12 -40V-4Z','wall',{line:1.300,dots:.32}); k.form('M-74 -70L-45 -38L-10 -42L-38 -72Z','roof',{line:1.400}); k.dots('M-60 -71L-38 -72L-10 -42L-30 -40Z',.22); k.flat('M-42 -10V-24l8 -1v14Z M-28 -11V-25l8 -1v14Z','ink'); k.strokes(['M-100 -30V-42H-112'],1.700); k.form(box(-116,-40,14,15),'gold',{line:1.200})
    car(k,34,12,1.150,{fill:'red',flip:true,light:'gold'}); k.strokes(['M100 22V-10'],2.200); k.form('M88 -22H108L114 -15L108 -8H88Z','gold',{line:1.300}); for (const [x,h] of [[-20,60],[62,52]]) { k.strokes([`M${x} -18V${-18-h}`,`M${x-9} ${-12-h}H${x+9}`],1.700) } k.strokes(['M-29 -72Q12 -58 53 -64','M-11 -72Q34 -56 71 -64'],.9)
    const sky = puffs(28,-116,60,15,12,k.roll,.2); k.form(sky,'rain',{line:1.500}); k.shade(sky,(u,v) => v*.7); const drops = []; for (let i=0; i<15; i++) { const x = -20+k.roll()*98, y = -98+k.roll()*30; drops.push(`M${x} ${y}l-5 12`) } k.loose(() => k.strokes(drops,1.400,'deep'))
  }},
  // Two towers and a library
  {id:25, x:880, y:1512, top:'paving', draw(k) {
    const church = (x, h) => { k.form(`M${x-14} 0V${-h}H${x+14}V0Z`,'rock',{line:1.500}); k.dots(`M${x+3} 0V${-h}H${x+14}V0Z`,.42); k.form(`M${x-16} ${-h}V${-h-6}H${x+16}V${-h}Z`,'rock',{line:1.200}); k.form(`M${x-13} ${-h-6}C${x-19} ${-h-24} ${x-8} ${-h-27} ${x-4} ${-h-36}H${x+4}C${x+8} ${-h-27} ${x+19} ${-h-24} ${x+13} ${-h-6}Z`,'copper',{line:1.500}); k.dots(`M${x+2} ${-h-6}V${-h-36}H${x+4}C${x+8} ${-h-27} ${x+19} ${-h-24} ${x+13} ${-h-6}Z`,.4); k.strokes([`M${x} ${-h-36}V${-h-48}`],1.800); k.form(oval(x,-h+16,7),'cloud',{line:1.200}); k.strokes([`M${x} ${-h+16}V${-h+11}`,`M${x} ${-h+16}h4`],1); k.flat(`M${x-3} ${-h+46}V${-h+34}a3 3 0 0 1 6 0V${-h+46}Z M${x-3} ${-h+72}V${-h+60}a3 3 0 0 1 6 0V${-h+72}Z`,'ink') }
    k.form('M-52 0V-62L-26 -92L18 -62V0Z','rock',{line:1.500}); k.dots('M-14 0V-83L18 -62V0Z',.4); k.form('M-56 -60L-26 -98L24 -60L18 -58L-26 -88L-50 -58Z','roof',{line:1.400}); church(-82,112); church(-46,112)
    k.form('M-16 0V-52H100V0Z','wall',{line:1.600}); k.dots('M66 0V-52H100V0Z',.36); k.form('M-24 -52L42 -86L108 -52Z','wall',{line:1.600}); k.form('M-6 -57L42 -80L90 -57Z','blue',{line:1.300}); k.form('M28 -61V-72Q36 -75 42 -71Q48 -75 56 -72V-61Q48 -64 42 -60Q36 -64 28 -61Z','cloud',{line:1.200}); k.strokes(['M42 -71V-60'],1.200)
    k.flat('M34 0V-36H50V0Z','ink'); for (const x of [-10,10,28,56,74,94]) m.pillar(k,x,-2,9,44,{fill:'cloud'}); k.form('M-26 10L-20 0H104L110 10Z M-32 18L-26 10H110L116 18Z','wall',{line:1.300}); tree(k,-108,16,1.200); tree(k,-64,22,.9); bush(k,-30,24,1); car(k,-88,30,.9,{fill:'blue'}); streetlamp(k,-14,28,32)
  }},
  // The bridge with the statues
  {id:40, x:1467, y:980, top:'leaf', draw(k) {
    const hill = 'M0 0C6 -46 46 -66 78 -58C104 -50 112 -24 114 0Z'; k.form(hill,'pine',{open:true}); k.shade(hill,(u,v) => (u*.6+v*.3-.42)*.9)
    k.form('M18 -46V-66H112V-44Z','wall',{line:1.400}); k.dots('M80 -46V-66H112V-44Z',.36); k.flat([26,38,86,98].map(x => box(x,-60,5,7)).join(''),'ink'); k.form('M14 -66L20 -76H108L116 -66Z','roof',{line:1.300})
    k.form('M44 -72V-104H86V-72Z','stone',{line:1.400}); k.dots('M70 -72V-104H86V-72Z',.4); for (const [x,h] of [[46,132],[84,132],[65,158]]) { k.form(`M${x-7} -76V${-h+30}L${x} ${-h}L${x+7} ${-h+30}V-76Z`,'slate',{line:1.400}); k.dots(`M${x+1} -76V${-h}L${x+7} ${-h+30}V-76Z`,.44); k.flat(`M${x-2} ${-h+52}v-9a2 2 0 0 1 4 0v9Z`,'gold') }
    for (const [x,w,h,roof] of [[4,24,26,'roof'],[30,26,30,'roof'],[58,24,26,'slate'],[86,26,30,'roof']]) gable(k,x,-8,w,h,{roof,rows:2,lit:[k.roll()>.5 ? 1 : 2]})
    k.form('M-114 4Q0 -8 114 4L108 26Q0 36 -108 26Z','water',{line:1.300}); k.strokes(['M-104 14q7 -5 14 0t14 0','M86 22q7 -5 14 0'],1.300,'deep')
    const spire = (x, h, w = 24) => { k.form(`M${x-w/2} 14V${-h}H${x+w/2}V14Z`,'stone',{line:1.500}); k.dots(`M${x+w*.14} 14V${-h}H${x+w/2}V14Z`,.44); k.form(`M${x-w*.62} ${-h}L${x} ${-h-w*1.900}L${x+w*.62} ${-h}Z`,'slate',{line:1.500}); k.dots(`M${x} ${-h-w*1.900}L${x+w*.62} ${-h}H${x+w*.12}Z`,.44); for (const side of [-1,1]) k.form(`M${x+side*w*.58-3.500} ${-h+2}V${-h-6}L${x+side*w*.58} ${-h-20}L${x+side*w*.58+3.500} ${-h-6}V${-h+2}Z`,'slate',{line:1.100}); k.flat(`M${x-3.500} ${-h+26}v-11a3.500 3.500 0 0 1 7 0v11Z M${x-3.500} ${-h+52}v-11a3.500 3.500 0 0 1 7 0v11Z`,'ink') }
    spire(-90,74); const deck = 'M-78 24V-8H112V24H100A11 14 0 0 0 78 24H68A11 14 0 0 0 46 25H36A11 14 0 0 0 14 26H4A11 14 0 0 0 -18 26H-28A11 14 0 0 0 -50 26H-60A8 12 0 0 0 -76 24Z'; k.form(deck,'wall',{line:1.600}); k.shade(deck,(u,v) => (v-.3)*.85); k.strokes(['M-76 -3H112'],1.200)
    for (const x of [-34,-2,30,62,94]) k.form(`M${x-4} -8V-13H${x-2}L${x-3} -22Q${x-3} -25 ${x-1} -26A2.600 2.600 0 1 1 ${x+1.500} -26Q${x+3.500} -25 ${x+3} -22L${x+2} -13H${x+4}V-8Z`,'copper',{line:1})
    k.form(box(-52,-34,17,40),'stone',{line:1.400}); k.form('M-55 -34L-43.500 -56L-32 -34Z','slate',{line:1.400}); k.flat('M-48 6V-9A4.500 4.500 0 0 1 -39 -9V6Z','ink')
  }},
  // High walls and one open window
  {id:52, x:1157, y:1100, top:'paving', draw(k) {
    block(k,-4,-10,150,82,{rows:3,cols:8,wall:'rock',cap:'slate',lit:[5],wide:.42}); const bars = []; for (let i=0; i<24; i++) { const x = -79+150/8.300*(i%8+.65), y = -92+82/3.240*(Math.floor(i/8)+.62); bars.push(`M${x} ${y-7}V${y+7}`) } k.strokes(bars,1.200,'steel')
    k.strokes(['M23 -72Q29 -60 24 -48T27 -24'],4.800); k.strokes(['M23 -72Q29 -60 24 -48T27 -24'],3,'cloud'); k.strokes(['M22 -60l6 -1','M23 -47l5 1','M23 -35l5 0'],1.300)
    k.form('M-108 26V-24H108V26Z','stone',{line:1.700}); k.shade('M-108 26V-24H108V26Z',(u,v) => u*.4+v*.24-.16); k.form('M-112 -24V-30H112V-24Z','wall',{line:1.300}); const wire = []; for (let i=0; i<19; i++) wire.push(`M${-108+i*12} -30a6 7 0 1 1 7 2`); k.strokes(wire,1.300); k.strokes(['M-60 26V-24','M-20 26V-24','M60 26V-24','M-108 2H-60','M-20 4H60','M60 0H108'],.9)
    k.form('M-54 26V-12H-26V26Z','blue',{line:1.500}); k.strokes(['M-40 26V-12','M-54 6H-26'],1.200); k.shade('M96 -96L-34 -172L-64 -122Z',u => .08+u*.62,{tint:'gold'})
    k.form('M84 26L89 -84H109L114 26Z','stone',{line:1.600}); k.dots('M100 26V-84H109L114 26Z',.44); k.form('M80 -84V-106H118V-84Z','cloud',{line:1.400}); k.flat(box(85,-102,28,11),'ink'); k.form('M76 -106L99 -122L122 -106Z','slate',{line:1.500}); k.form('M76 -92L88 -98V-86Z','gold',{line:1.300}); car(k,24,34,1.150,{fill:'copper'}); k.form(box(18,8,12,5),'blue',{line:1})
  }},
  // A house among roses
  {id:58, x:1533, y:1371, top:'leaf', draw(k) {
    for (const [x,s] of [[-98,1.500],[-80,1.250],[84,1.350],[102,1.600]]) pine(k,x,-8,s); const wall = 'M-66 0V-58H66V0Z'; k.form(wall,'wall',{line:1.600}); k.dots('M30 0V-58H66V0Z',.34); k.form('M-74 -56L-60 -92H60L74 -56Z','slate',{line:1.600}); k.shade('M-74 -56L-60 -92H60L74 -56Z',u => (u-.45)*1.050)
    for (const x of [-46,-28,46]) k.form(box(x-5,-108,10,20),'rock',{line:1.300}); for (const x of [-44,0,44]) { k.form(`M${x-11} -58V-76L${x} -88L${x+11} -76V-58Z`,'wall',{line:1.300}); k.form(box(x-5,-74,10,14),x ? 'ink' : 'gold',{line:1}) }
    k.flat([-54,-34,24,44].flatMap(x => [box(x,-48,11,16),box(x,-22,11,16)]).join(''),'ink'); k.form(box(24,-22,11,16),'gold',{line:1}); k.form('M-20 0V-30H20V0Z','wall',{line:1.400}); k.form('M-26 -30L0 -44L26 -30Z','slate',{line:1.400}); k.flat('M-7 0V-18A7 7 0 0 1 7 -18V0Z','ink'); for (const x of [-15,15]) m.pillar(k,x,-1,5,26,{fill:'cloud'})
    k.form('M-9 2H9L18 30H-18Z','field',{line:1.200}); for (const [x,y,s] of [[-92,8,1.600],[-66,8,1.500],[-42,10,1.500],[42,10,1.500],[66,8,1.600],[92,8,1.500],[-78,24,1.600],[-50,26,1.500],[50,26,1.600],[78,24,1.500]]) { bush(k,x,y,s,'pine'); k.at(x,y,s,() => { for (const [a,b] of [[-4.500,-4],[0,-6.500],[4.500,-3.500],[1,-2]]) { k.form(oval(a,b,1.900),'rose',{line:.8}) } }) }
    for (const x of [-26,26]) k.form(`M${x-5} 32V4H${x+5}V32Z M${x-7} 4L${x} -4L${x+7} 4Z`,'stone',{line:1.300}); k.strokes(['M-30 26L-52 24','M-20 30V10Q0 0 20 10V30','M-13 30V7','M-6 30V5','M6 30V5','M13 30V7','M-20 20H20'],1.400)
  }},
  // A quiet village below the mountains
  {id:68, x:505, y:1573, top:'leaf', draw(k) {
    m.peak(k,-56,-16,120,126,{fill:'stone',snow:.36}); m.peak(k,58,-14,124,146,{fill:'stone',snow:.36}); m.peak(k,6,-10,96,92,{fill:'stone',snow:.26}); for (const [x,y,s] of [[-104,-6,1.100],[-90,-12,1],[104,-8,1.150],[88,-14,1],[30,-18,.9],[-26,-16,.9]]) pine(k,x,y,s)
    k.form('M-8 0V-44H12V0Z','cloud',{line:1.400}); k.dots('M4 0V-44H12V0Z',.36); k.form('M-11 -43L2 -84L15 -43Z','slate',{line:1.500}); k.dots('M2 -84L15 -43H5Z',.42); k.strokes(['M2 -84V-94','M-1.500 -90H5.500'],1.500); k.form(oval(2,-33,4.500),'cloud',{line:1})
    for (const [x,y,w,h,roof,lit] of [[-80,6,40,30,'roof',[1]],[-40,2,36,28,'slate',[2]],[46,2,38,30,'roof',[0]],[86,6,36,28,'slate',[3]]]) gable(k,x,y,w,h,{roof,beams:true,rows:2,cols:2,lit}); gable(k,-14,20,40,30,{roof:'roof',beams:true,rows:2,cols:3,lit:[0,4]}); gable(k,64,24,38,28,{roof:'roof',beams:true,lit:[1]})
    k.form('M16 -2C30 8 14 16 28 30L42 29C28 18 40 8 24 -3Z','water',{line:1.200}); k.form('M16 12Q29 4 42 11V16Q29 9 16 17Z','stone',{line:1.200}); tree(k,-60,26,.95); tree(k,102,22,.95); streetlamp(k,-94,26,26)
    const sky = puffs(-26,-142,58,13,12,k.roll,.2); k.form(sky,'rain',{line:1.500}); k.shade(sky,(u,v) => v*.7); const drops = []; for (let i=0; i<13; i++) { const x = -72+k.roll()*92, y = -126+k.roll()*24; drops.push(`M${x} ${y}l-5 12`) } k.loose(() => k.strokes(drops,1.400,'deep'))
  }}
]
const radius = 124, edge = 44
// The corners of the rails between two places
const corners = {
  5:[[255,1164]],9:[[530,1314],[1130,714]],14:[[908,672],[609,929]],
  18:[[743,1130],[743,1200]],25:[[838,1398]],40:[[1040,1564],[1467,1137]],
  52:[[1277,1032]],58:[[1157,1298],[1282,1423]],68:[[1533,1540],[1418,1655],[632,1655]]
}
// Other lines and other stations
const net = [[[255,856],[255,760],[392,622],[690,622]],[[690,622],[690,830],[648,872]],[[720,398],[720,592],[690,622]],[[520,506],[636,622],[690,622]],[[720,398],[800,398],[996,594],[1255,594]],[[960,452],[1102,594]],[[1255,596],[1310,651],[1310,960],[1452,1096]],[[1255,596],[1060,820],[1060,960],[1150,1050],[1150,1226]],[[1060,830],[1310,876]],[[1060,900],[880,1080],[880,1236]],[[405,1306],[405,1346],[630,1392],[772,1534],[794,1556],[880,1556]],[[880,1556],[1010,1590],[1190,1590],[1270,1510],[1500,1510],[1562,1446]],[[1452,1096],[1452,1200],[1562,1310],[1562,1446]],[[1562,1446],[1690,1530]],[[1310,651],[1430,651],[1560,781],[1764,781]]]
const towns = [['Bremen',520,506],['Hamburg',720,398],['Rostock',960,452],['Hannover',690,622,1],['Leipzig',1060,830],['Dresden',1310,876,0],['Stuttgart',630,1392,0],['Salzburg',1190,1590,1],['Wien',1690,1530,0,'Vienna']]
const rivers = [
  {name:'Rhein', en:'Rhine', at:[398,934], wide:15, d:[[330,1800],[322,1700],[296,1590],[312,1470],[300,1370],[372,1250],[470,1130],[500,1070],[420,1010],[336,964],[298,900],[170,812],[128,720],[64,664],[20,650]]},
  {name:'Main', at:[566,1108], wide:9, d:[[980,1010],[900,1050],[850,1112],[770,1084],[700,1090],[600,1076],[500,1070]]},
  {name:'Elbe', at:[1056,712], wide:12, d:[[1700,900],[1560,930],[1400,948],[1300,914],[1200,860],[1120,760],[960,700],[900,590],[800,470],[700,430],[600,380],[540,330]]},
  {name:'Moldau', en:'Vltava', at:[1438,1272], wide:9, d:[[1330,1420],[1392,1300],[1352,1180],[1450,1086],[1420,1010],[1400,948]]},
  {name:'Donau', en:'Danube', at:[1420,1590], wide:14, d:[[420,1520],[560,1470],[700,1450],[860,1360],[1040,1350],[1180,1430],[1330,1566],[1500,1580],[1650,1556],[1820,1590]]}
]
const shore = [[-20,610],[60,640],[110,590],[190,560],[250,500],[330,470],[430,452],[486,404],[560,360],[590,300],[560,210],[580,100],[560,-20]], coast = [[720,-20],[700,120],[730,230],[700,300],[780,330],[860,372],[960,392],[1050,376],[1120,410],[1230,400],[1340,430],[1460,400],[1600,430],[1700,396],[1830,420]]

// The discs with the numbers lie on the lower rim of the places, in front of the figures.
const foot = p => [p.x,p.y+edge+8]
export function plan(arcs) {
  const list = arcs.map(({id}) => places.find(p => p.id===id)).filter(Boolean).map(p => ({r:radius,...p}))
  return {size, folds:[4,2], zoom:1, places:list, way:stops => stops.map((p,i) => i ? track([foot(stops[i-1]),...(corners[p.id] ?? []),foot(p)]) : [foot(p)])}
}

export async function draw(k, sheet) {
  const {places:list, tone, way, count, pause, t, words, arcs} = sheet, {pen, roll} = k, [w,h] = size
  const any = list.some(p => tone(p.id)>0), known = reach(sheet,125), here = (x, y, more) => any && known(x,y,more) ? 1 : 0
  const plate = p => m.shifted(m.coast(dice(p.id+500),radius,edge*.8,{n:11,rough:.045}),p.x,p.y+8)
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  wash(k,sheet,'land',{shape:plate})
  // The sea in the north
  k.tone = any ? 1 : 0
  const ocean = [...flow(shore),[720,-40],...flow(coast),[1840,-40],[-40,-40]]
  k.form(ocean,'sea',{line:0})
  for (const line of [flow(shore),flow(coast)]) {
    pen.lineJoin = 'round'
    const path = k.path([open([...line])])
    k.clip(ocean,() => { for (const [far,width,fill] of [[34,1.200,'sea'],[21,1.400,'sea'],[10,1.600,'cloud']]) { pen.strokeStyle = k.color('deep'); pen.lineWidth = far*2+width; pen.stroke(path); pen.strokeStyle = k.color(fill); pen.lineWidth = far*2-width; pen.stroke(path) } })
    k.line(open(line),3)
  }
  for (const [x,y,s] of [[1000,340,.9],[80,520,1],[210,470,.9],[330,420,1],[1640,384,.8],[860,320,.8]]) m.ripples(k,x,y,s,any ? 'deep' : 'ink')
  await pause()

  // Contour lines and short hachures follow the folds in the hills.
  for (const [x,y,s,a] of [[466,794,1,-.4],[227,1110,.75,.3],[950,865,.69,-.74],[1496,602,1.28,-.38],[735,1340,.77,.3],[1184,1460,1.25,-.29],[141,1525,.62,.49]]) {
    k.tone = here(x,y,60)
    k.at(x,y,s,() => {
      for (let j=0;j<5;j++) {
        const hill = m.coast(k.roll,183-j*26,84-j*12,{n:28,rough:.12})
        k.form(hill,j===4 ? 'field' : 'land',{line:1,tint:'wood'})
        k.shade(hill,(u,v)=>.44*v+.15*u-.19,{tint:'pine'})
      }
      for (let j=0;j<29;j++) {
        const b = Math.cos(j*.21), c = Math.sin(j*.21)
        k.line(open([[73*b,33*c],[106*b,54*c]]),1,'wood')
      }
    },{turn:a})
  }
  for (const [x,y] of [[407,738],[822,817],[1436,608],[149,1376],[1284,819],[1032,1436]]) {
    k.tone = here(x,y,68)
    for (let j=0;j<12;j++) pine(k,x+29*(j%4),y+22*Math.floor(j/4)+Math.sin(j)*12,.9+j%4*.24)
  }
  await pause()


  // Rivers. They are blue where you have been.
  for (const r of rivers) {
    const line = flow(r.d), runs = []
    line.forEach((p,i) => { const on = here(p[0],p[1],20); if (!i || runs.at(-1).on!==on) runs.push({on,points:i ? [line[i-1]] : []}); runs.at(-1).points.push(p) })
    k.tone = 0
    k.line(open(line),r.wide+3.400,'ink')
    k.line(open(line),r.wide,'paper')
    for (const {on,points} of runs) if (on && points.length>2) { k.tone = 1; k.line(open(points),r.wide+3.400,'ink',true); k.line(open(points),r.wide,'water',true) }
    k.tone = here(...r.at,30)
    k.write(t(r.name,r.en ?? r.name),...r.at,21,{align:'center',tint:k.tone ? 'deep' : 'ink',edge:k.tone ? 'land' : 'paper'})
  }
  await pause()

  // Rails nobody in the story takes
  const near = []
  for (const points of net.map(line => track(line,60))) for (let i=0; i<points.length-1; i+=6) {
    const part = open(points.slice(i,i+7)), [x,y] = part[0]
    k.tone = here(x,y,-10)
    if (i%12===0) near.push([x,y,18])
    k.line(part,k.tone ? 5.500 : 4,k.tone ? 'slate' : 'ink',true)
    if (i%12===0) k.line(part,k.tone ? 2.800 : 2,k.tone ? 'cloud' : 'paper',true)
  }

  // Woods, fields and villages fill the country.
  const busy = [...near,...list.map(p => [p.x,p.y-34,radius+42]),...list.map(p => [p.x,p.y+74,96]),[1440,215,330],[1200,215,280],[1660,215,220],...towns.map(([,x,y]) => [x+34,y,62])]
  for (const r of rivers) flow(r.d).forEach((p,i) => { if (i%14===0) busy.push([...p,30]) })
  for (const points of way) points.forEach((p,i) => { if (i%3===0) busy.push([...p,28]) })
  const top = x => { const line = x<650 ? shore : coast; let y = 0; for (const [a,b] of line) if (Math.abs(a-x)<90) y = Math.max(y,b); return y+58 }
  const free = (x, y, r) => y>top(x) && !busy.some(([a,b,c]) => Math.hypot(a-x,b-y)<c+r), found = []
  k.seed(68)
  for (let i=0; i<5200 && found.length<63; i++) {
    const x = roll.of(70,w-70), y = roll.of(420,h-160), r = roll.of(24,54)
    if (!free(x,y,r)) continue
    busy.push([x,y,r+8])
    found.push({x,y,r,kind:roll()})
  }
  for (const {x,y,r,kind} of found.toSorted((a,b) => a.y-b.y)) {
    k.tone = here(x,y,-14)
    k.seed(Math.round(x*7+y))
    if (kind<.5) {
      const wood = Array.from({length:Math.round(r/7)},() => { const a = k.roll()*TAU, far = Math.sqrt(k.roll())*r*.8; return [x+Math.cos(a)*far,y+Math.sin(a)*far*.6+12] }).toSorted((a,b) => a[1]-b[1])
      for (const [a,b] of wood) k.roll()<.76 ? pine(k,a,b,k.roll.of(.8,1.100)) : tree(k,a,b,k.roll.of(.8,1))
    } else if (kind<.8) {
      k.at(x,y,1,() => {
        const a = r*.92, b = r*.46, fill = k.roll.pick(['field','leaf','earth','field']), shape = [[-a,b*.3],[-a*.2,-b],[a,-b*.4],[a*.3,b]], rows = []
        k.form(shape,fill,{line:1.300})
        for (let j=1; j<7; j++) { const u = j/7; rows.push(open([[between(-a,-a*.2,u),between(b*.3,-b,u)],[between(a*.3,a,u),between(b,-b*.4,u)]])) }
        k.strokes(rows,1.200)
      })
    } else {
      k.at(x,y,1,() => { m.house(k,-r*.5,4,1,{roof:'roof'}); m.house(k,r*.1,0,.95,{roof:'slate',tall:3}); m.house(k,-r*.16,14,1.050,{roof:'roof'}); tower(k,r*.72,6,9,24,{wall:'cloud',roof:'slate',windows:1}); bush(k,-r*.7,12,.8,'leaf') })
    }
  }
  await pause()
  // The high passes are dark below and white above.
  k.seed(31)
  for (const [x,y,a,b] of [[255,1746,419,157],[513,1784,374,130],[754,1784,376,126],[1082,1776,410,171],[1373,1770,436,153],[1690,1782,388,222]]) {
    k.tone = here(x,y-125,35)
    m.peak(k,x,y,a,b,{fill:'steel',snow:.45,side:.42})
    m.peak(k,x-102,y,a*.7,b*.72,{fill:'slate',snow:.22})
    for (let j=0;j<7;j++) pine(k,x+j*21-117,1774-j%3*13,1.26+j%4*.32,{snow:'cloud'})
  }
  // Other towns
  for (const [name,x,y,below,en] of towns) {
    k.tone = here(x,y)
    k.form(oval(x,y,8),'cloud',{line:2.400})
    k.flat(oval(x,y,3),'ink')
    k.write(t(name,en ?? name),below ? x : x+17,below ? y+31 : y+7,20,{align:below ? 'center' : 'left',edge:k.tone ? 'land' : 'paper'})
  }
  await pause()

  // A train on its way to the coast
  k.tone = here(500,622)
  k.at(520,617,1,() => { for (const [x,wide] of [[-104,46],[-54,46]]) { k.form(box(x,-19,wide,16),'copper',{line:1.300}); k.dots(box(x,-9,wide,6),.36); k.flat(Array.from({length:5},(_,i) => box(x+4+i*8.300,-15.500,5,5)).join(''),'ink'); for (const px of [x+9,x+wide-9]) k.form(oval(px,-2.500,3.600),'ink',{line:0}) } k.form('M-4 -3V-19H30L42 -10V-3Z','red',{line:1.400}); k.dots('M-4 -3V-9H42V-3Z',.36); k.flat('M26 -16H30L37 -10H26Z M1 -15.500h5v5h-5Z M10 -15.500h5v5h-5Z','ink'); k.strokes(['M6 -19L12 -25L18 -19'],1.400); for (const px of [6,31]) k.form(oval(px,-2.500,3.600),'ink',{line:0}) })
  // The rails of the story
  const lay = (points, on) => {
    const d = new Path2D(); points.forEach(([x,y],i) => d[i ? 'lineTo' : 'moveTo'](x,y))
    pen.save()
    pen.lineJoin = 'round'
    for (const [size,tint,dash,cap] of on ? [[19,'cloud',,'round'],[14,'ink',,'round'],[9.500,'red',,'round'],[4,'cloud',[15,13],'butt']] : [[12,'paper',,'round'],[7,'ink',,'round'],[4.600,'paper',,'round'],[4.600,'ink',[9,13],'butt']]) { pen.lineCap = cap; pen.setLineDash(dash ?? []); pen.strokeStyle = k.color(tint); pen.lineWidth = size; pen.stroke(d) }
    pen.restore()
  }
  way.forEach((points,i) => { if (points.length>1 && i>=count) { k.tone = 0; lay(points,false) } })
  way.forEach((points,i) => { if (points.length>1 && i<count) { k.tone = 1; lay(points,true) } })
  await pause()

  for (const p of list.toSorted((a,b) => a.y-b.y)) {
    k.tone = tone(p.id)
    k.seed(p.id)
    const big = [9,25,40,68].includes(p.id)
    k.boxes.set(p.id,k.bounds(() => k.at(p.x,p.y+4,1,() => {
      k.stand(p.id,() => skyline(k,p.id,big))
      const plot = [[-131,3],[-80,-25],[73,-35],[116,-13],[134,17],[40,31],[-76,24]]
      k.flat(plot,p.top ?? 'paving')
      k.dots(plot,.28)
      k.at(0,-6,big ? 1.16 : .91,() => k.stand(p.id,() => p.draw(k),{late:true}))
    })))
    await pause()
  }
  // The stations of the story
  for (const [i,p] of list.entries()) {
    k.tone = tone(p.id)>0 ? 1 : 0
    const [x,y] = foot(p)
    k.form(oval(x,y,18),k.tone ? 'red' : 'paper',{line:2.600})
    k.write(String(i+1),x,y+7.500,21,{align:'center',tint:k.tone ? 'cloud' : 'ink'})
  }
  // The board of departures
  k.tone = 1
  k.at(1108,64,1,() => {
    const rows = list.length, wide = 640, line = 25, high = 50+rows*line+10
    k.strokes(['M60 0V-40','M580 0V-40'],7); k.form(box(0,0,wide,high),'night',{line:3}); k.dots(box(0,0,wide,high),.16); k.form(box(0,0,wide,40),'blue',{line:2})
    k.write(t('Folge','Episode'),20,28,20,{tint:'cloud'}); k.write(t('Nächster Halt','Calling at'),150,28,20,{tint:'cloud'}); k.write(t('Gleis','Platform'),wide-20,28,20,{tint:'cloud',align:'right'})
    list.forEach((p,i) => {
      const arc = arcs.find(({id}) => id===p.id), y = 50+i*line, on = tone(p.id), name = t(arc.name,arc.en ?? arc.name)
      k.tone = 1
      for (const [x,span] of [[14,118],[144,410],[566,60]]) { k.flat(box(x,y,span,line-4),'ink'); k.strokes([`M${x} ${y+(line-4)/2}h${span}`],.8,'night') }
      const tint = sheet.state.here===p.id ? 'gold' : on ? 'cloud' : 'steel'
      k.write(arc.range,22,y+16.500,18,{tint}); k.write(name,152,y+16.500,18,{tint,most:392}); k.write(String(i+1),596,y+16.500,18,{tint,align:'center'})
    })
  })
  // The sign of the station
  k.at(328,214,1,() => {
    for (const x of [-190,190]) { k.line(open([[x,-60],[x,126]]),11,'ink',true); k.line(open([[x,-60],[x,124]]),6,'steel',true) }
    k.form(box(-236,-86,472,136),'ink',{line:2}); k.form(box(-228,-78,456,120),'blue',{line:1.500}); k.form(box(-219,-69,438,102),'blue',{line:2,tint:'cloud'})
    k.write('Monster',0,4,64,{align:'center',tint:'cloud'}); k.write(t('Streckennetz','Railway map').toUpperCase(),0,-50,16,{align:'center',tint:'cloud',space:5}); k.write(words[0],0,26,17,{align:'center',tint:'cloud'})
  })
  // A station clock stopped at four minutes past four.
  k.at(1671,1661,1,() => {
    k.form(box(-8,72,16,63),'night')
    k.form(oval(0,0,96),'night')
    k.form(oval(0,0,83),'wall')
    for (let i=0;i<60;i++) k.at(0,0,1,() => k.line(open([[0,-78],[0,i%5 ? -73 : -64]]),i%5 ? 1.2 : 4),{turn:i*TAU/60})
    for (const [tick,r,size] of [[4,60,4],[20.33,46,8]]) k.at(0,0,1,() => k.line(open([[0,7],[0,-r]]),size),{turn:tick*TAU/60})
    k.flat(oval(0,0,8),'night')
  })
  k.at(139,1710,1,() => {
    k.form(box(-24,-66,48,30),'wood')
    k.form(box(-77,-51,154,96),'night')
    for (const x of [-47,37]) k.form(box(x,-52,10,98),'wood')
    k.at(5,-23,1,() => {
      k.form(box(-33,-17,66,34),'wall')
      for (const x of [-19,0,19]) k.flat(oval(x,0,5),'night')
    },{turn:-.32})
  })

  frame(k,w,h)
}

function skyline(k,id,big) {
  const scale = big ? 1 : .79
  k.at(0,0,scale,() => {
    if ([5,18,40,68].includes(id)) {
      m.peak(k,-49,-36,236,138,{fill:'steel',snow:id===68 ? .49 : .12})
      m.peak(k,39,-27,250,184,{fill:'rain',snow:.25})
      for (const x of [-112,-94,106,119]) pine(k,x,-18,1.63,{leaf:'slate'})
    } else {
      for (let j=0;j<10;j++) {
        const x = j*31-140, height = 80+(j*id*11+23)%97
        k.form(box(x-14,-height,31,height-26),j%3 ? 'steel' : 'rain',{line:1.2})
        if (j%3===0) k.form([[x-17,-height],[x,-height-30],[x+19,-height]],'slate')
        for (let i=0;i<4;i++) k.line(open([[x-6,-height+13*i+7],[x+5,-height+13*i+7]]),3,'rain')
        if (j===8) k.flat(box(x-8,-height+8,7,12),'gold')
      }
    }
  })
}

export function air({drift,here}) {
  for (const [x,y] of [[349,911],[541,1148],[1023,842],[1260,1424],[here.x-94,here.y-123]]) {
    drift('cloud',x,y,199,'#f8f6e8',22,109,-17,0,.42)
    drift('cloud',x+55,y+34,137,'#f7f3e7',18,98,-4,0,.31)
  }
  for (let j=0;j<8;j++) {
    drift('rain',1304+j*53,518+j%3*158,51,'#32445b',2.9+j%2,-42,155,0,.55)
    drift('M50 0L60 42L99 52L57 62L50 99L41 58L0 48L42 42Z',392+138*j,1406+j%2*92,12,'#fffffe',9+j%4,29,116,132)
  }
  for (const x of [214,361,955]) drift('bird',x,290,25,'#23253a',16,-85,-25,9)
  // Low cloud below the station and dark birds riding the wind above it.
  for (let i=0;i<3;i++) {
    drift('gull',here.x+140,here.y-191+i*26,36-i*4,'#23253a',10.8,-272,-34,8)
    drift('cloud',here.x-203+i*120,here.y+59+i*28,157-i*11,'#eaf0f4',9+i,138,-8,0,.65)
  }
  drift('light',here.x+26,here.y-67,22,'#ffde84',7,0,0,0,.8)
}
