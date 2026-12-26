// The picture scroll of Naruto. It is read from right to left like an old one, one long land
// from the desert to the gate with the blossoms, through all kinds of weather and through the
// nights. Clouds of gold part the scenes. The towns and temples on it are invented.
// Before you draw it anew: read AGENTS.md in this folder and the plan in naruto.md.
import { TAU, between, box, dice, flow, oval } from './kit.js'
import { compass, ken, reach, wash } from './paper.js'
import * as m from './motifs.js'

const size = [4620,940], edgeHigh = 46, sky = 236
export const fonts = {'Kaisei Decol':'../rewind/kaisei-decol-700.woff2'}
export const look = {face:'"Kaisei Decol", Georgia, serif', names:{accent:'#cf4a22', paper:'#f9eed6', ink:'#22151c', desk:'#1b120d', pale:'#7d6c5a'}, hand:{paper:'#f8edd3', ink:'#20131b'}, grain:.08}
export const colors = {
  orange:'#ef7c25', red:'#c93b2c', gold:'#e8b548', leafgold:'#c78f28', noon:'#8fcbe0', sand:'#f0d093', rock:'#c98b5d', morning:'#bfe0d6', moss:'#93b76c', pine:'#3f7c60', leaf:'#7eae52', rainsky:'#8797ab', rain:'#a9bac9', slate:'#50658a', blue:'#86c6e4', grass:'#b0cd6e',
  winter:'#c6d6e4', snow:'#f2f6f8', frost:'#a9bfd6', sea:'#61b0d3', deep:'#2d6397', water:'#6bb4d8', fog:'#cfd8cf', marsh:'#a9bf9f', steel:'#94a5b8', ember:'#e2683f', ash:'#c69a83', brown:'#8a5a4a', evening:'#f3a868', stone:'#c3b7ab', dusk:'#d58d86', meadow:'#cdbf72', plum:'#7d5a94',
  heath:'#b79ac0', violet:'#8a6fb4', blood:'#8e2f45', wine:'#b5697a', midnight:'#26316f', night:'#46589f', bronze:'#d99a4e', ochre:'#e3c27a', dawnblue:'#9fc3dc', green:'#9cc27c', teal:'#4c9b95', dawn:'#f7b277', peach:'#f3cf9e', rose:'#f6c1bd', spring:'#c3d98e', pink:'#f3a2b6', haze:'#dbe6ef',
  wall:'#fcf1da', cloud:'#fffaf1', wood:'#8f5c3c', roof:'#b9462f', ice:'#d3ebf4', glow:'#ffe08a', moon:'#fff0c0', brocade:'#2b5a57', mist:'#ebe3d3'
}
const open = points => Object.assign(points,{closed:false})
const lantern = (k, x, y, s = 1, fill = 'red') => k.at(x,y,s,() => { k.strokes(['M0 -21V-13'],1.300); k.form(oval(0,-4,7.500,9.500),fill,{line:1.400}); k.strokes(['M-6 -9H6','M-7.500 -4H7.500','M-6 1H6'],.9); k.flat(box(-3.500,-15,7,2.800)+box(-3.500,4.300,7,2.800),'ink') })
const lamp = (k, x, y, s = 1, light = 'gold') => k.at(x,y,s,() => { k.form('M-6 0V-3.500H-2.600V-15H2.600V-3.500H6V0Z','stone',{line:1.200}); k.form(box(-6.500,-26,13,11),'stone',{line:1.300}); k.form(box(-3.200,-24,6.400,7.500),light,{line:1}); k.form('M-11 -25.500Q0 -36 11 -25.500Z','stone',{line:1.300}); k.form(oval(0,-33,2.200),'stone',{line:1}) })
const raven = (k, x, y, s, flip) => k.at(x,y,s,() => { k.form('M-23 8L-11 1C-13 -5 -19 -9 -27 -10L-20 -12L-28 -16L-19 -16L-24 -21C-13 -19 -5 -13 -1 -5C1 -13 7 -20 18 -23L15 -18L23 -18L16 -13L21 -12C14 -9 11 -6 10 -2C13 -4 17 -3 18 -1L25 1L17 3C12 7 3 8 -5 6L-15 12L-14 8Z','ink',{line:1.200,tint:'cloud'}); k.flat(oval(15.500,-.3,.9),'cloud') },{flip})
const blade = (k, x, y, s, {wrap = 'red', turn = 0, ribbon, wide = 1} = {}) => k.at(x,y,s,() => { const w = 2.200*wide; k.form(`M${-w} 0L${-w} -30L${w*.4} -34L${w} -30V0Z`,'cloud',{line:1.300}); k.dots(`M0 0V-33L${w} -30V0Z`,.4); k.form(box(-6.500,-34,13,3.600),'gold',{line:1.200}); k.form(box(-2.200,-49,4.400,15),wrap,{line:1.200}); k.strokes(['M-2 -38L2 -42','M-2 -43L2 -47'],.9,'cloud'); if (ribbon) k.form('M2 -47Q9 -53 14 -47T27 -48L25 -43Q17 -42 13 -44T2 -43Z',ribbon,{line:1.100}) },{turn})
const flame = (k, x, y, s, fill = 'orange') => k.at(x,y,s,() => { k.form('M0 0C-9 -2 -11 -11 -6 -18C-5 -14 -3 -13 -2 -15C-3 -21 1 -26 4 -30C4 -24 10 -20 9 -11C9 -5 6 -1 0 0Z',fill,{line:1.300}); k.form('M0 -1C-4 -3 -4 -8 -1 -12C0 -9 4 -9 4 -5C4 -2 2 -1 0 -1Z','glow',{line:0}) })
const fox = (k, x, y, s, turn, mark = 'red') => k.at(x,y,s,() => { k.strokes(['M-8 -11L-3 -26','M8 -11L3 -26'],1); k.form('M-10 -15L-5 -7H5L10 -15L11 0C10 8 4 15 0 17C-4 15 -10 8 -11 0Z','cloud',{line:1.500}); k.flat('M-9 -11L-6 -6L-9 -4Z M9 -11L6 -6L9 -4Z M-2 9H2L0 12Z',mark); k.strokes(['M-7 0Q-4 -3.500 -2 1','M7 0Q4 -3.500 2 1'],1.900); k.strokes(['M-9 6L-4 8','M9 6L4 8'],1.500,mark); k.form(oval(0,-4,1.700),mark,{line:0}) },{turn})
const smoke = (k, x, y, s, n = 3, fill = 'steel') => { for (let i=0; i<n; i++) { const d = m.puffs(x+i*7*s,y-i*17*s,(13+i*4)*s,(9+i*2.500)*s,8,k.roll); k.form(d,fill,{line:1.200}); k.shade(d,(u,v) => v*.75-.1) } }
const bolt = (k, d, fill = 'glow') => { k.line(d,7,'ink',true); k.line(d,4.200,fill,true); k.line(d,1.400,'cloud',true) }
const hall = (k, x, y, w, h, {wall = 'wall', roof = 'slate', light = 'gold', doors = 3} = {}) => k.at(x,y,1,() => { k.form(box(-w/2,-h,w,h),wall,{line:1.600}); k.dots(box(w*.16,-h,w*.34,h),.32); const wide = w*.8/doors; k.form(Array.from({length:doors},(_,i) => box(-w*.4+wide*(i+.12),-h*.74,wide*.76,h*.74)).join(''),light,{line:1.200}); k.strokes(Array.from({length:doors},(_,i) => `M${-w*.4+wide*(i+.5)} 0V${-h*.74}`),1); const d = `M${-w*.68} ${-h+1}Q${-w*.5} ${-h-2} ${-w*.38} ${-h-h*.62}Q0 ${-h-h*.78} ${w*.38} ${-h-h*.62}Q${w*.5} ${-h-2} ${w*.68} ${-h+1}Q0 ${-h+7} ${-w*.68} ${-h+1}Z`; k.form(d,roof,{line:1.700}); k.shade(d,u => (u-.45)*.9); k.strokes([-.24,-.08,.08,.24].map(u => `M${w*u} ${-h-h*.66}L${w*u*1.500} ${-h+2}`),1) })
const petals = (k, w, h, n, tint = 'pink') => { let d = ''; for (let i=0; i<n; i++) d += oval(k.roll.of(-w,w),-k.roll.of(0,h),k.roll.of(1.600,2.900),1.600); k.form(d,tint,{line:.7}) }
const steps = (k, y, n, w, grow, fill = 'stone') => { for (let i=n-1; i>=0; i--) k.form(box(-w/2-grow*(n-1-i),y-i*6,w+grow*2*(n-1-i),6.500),i%2 ? fill : 'wall',{line:1.200}) }

const places = [
  // A town of clay between two walls of rock
  {id:1, x:4128, y:610, top:'sand', draw(k) {
    k.form(oval(-8,-74,40),'glow',{line:1.600}); k.shade(oval(-8,-74,40),(u,v) => v*.9-.1,{tint:'orange'}); for (const flip of [false,true]) k.at(0,0,1,() => { const d = 'M-108 8L-104 -40L-92 -58L-76 -54L-66 -70L-52 -62L-46 -30L-40 10Z'; k.form(d,'rock',{line:1.800}); k.shade(d,(u,v) => (flip ? 1-u : u)*.7-.1); k.strokes(['M-100 -20L-60 -26','M-96 -40L-64 -44','M-98 -4L-52 -8'],1.100) },{flip})
    m.tower(k,-24,0,26,42,{wall:'sand',roof:'orange',top:'dome',windows:2}); m.tower(k,26,-2,24,38,{wall:'sand',roof:'orange',top:'dome',windows:2}); m.tower(k,2,-4,32,66,{wall:'wall',roof:'red',top:'dome',windows:3}); k.form('M-46 14V-4A20 18 0 0 1 -6 -4V14Z','sand',{line:1.600}); k.form('M8 16V0A19 17 0 0 1 46 0V16Z','wall',{line:1.600}); k.flat('M-32 14V2A6 6 0 0 1 -20 2V14Z M21 16V5A6 6 0 0 1 33 5V16Z','ink'); k.flat(oval(-38,0,2.300)+oval(-14,0,2.300)+oval(15,3,2.300)+oval(39,3,2.300),'ink'); m.palm(k,-72,22,1.250); m.cactus(k,68,24,1.150); k.strokes(['M-60 -104Q-40 -116 -24 -106T4 -110','M30 -96Q52 -108 70 -96','M-88 -84Q-74 -92 -62 -84'],1.900,'rock')
  }},
  // A long bridge over a deep gorge
  {id:33, x:3890, y:722, top:'moss', draw(k) {
    k.form('M-46 30L-34 -20H36L48 30Z','deep',{line:0}); k.form('M-26 32C-20 14 -8 4 -10 -16H10C14 4 22 16 24 32Z','water',{line:1.300}); k.strokes(['M-12 24q6 -4 12 0','M-2 6q6 -4 11 0'],1.400,'cloud'); for (const flip of [false,true]) k.at(0,0,1,() => { const d = 'M-106 10L-100 -40L-84 -48H-38L-30 -30L-38 -8L-32 12L-44 32L-70 28Z'; k.form(d,'rock',{line:1.800}); k.shade(d,(u,v) => (flip ? 1-u : u)*.5+v*.4-.2); k.form('M-102 -38L-84 -50H-38L-34 -42L-60 -38L-80 -40Z','leaf',{line:1.400}) },{flip})
    m.pine(k,-86,-46,1.500); m.pine(k,-64,-46,1.200); m.pine(k,84,-46,1.600); const sag = u => -48+Math.sin(u*Math.PI)*15, planks = []; for (let i=0; i<=15; i++) { const u = i/15, x = between(-44,44,u); if (i!==9 && i!==10) planks.push(`M${x} ${sag(u)-1}V${sag(u)+7}`) } for (const lift of [0,-17]) k.line(open(Array.from({length:21},(_,i) => [between(-44,44,i/20),sag(i/20)+lift])),2.400); k.strokes(planks,4.500); k.strokes(planks,2.600,'orange'); k.strokes([2,5,8,11,14].map(i => `M${between(-44,44,i/15)} ${sag(i/15)}V${sag(i/15)-17}`),1.200); for (const x of [-46,46]) { k.form(box(x-3.500,-76,7,30),'red',{line:1.500}); k.form(box(x-5,-79,10,4),'gold',{line:1.200}) }
  }},
  // Twelve lights in front of an old temple
  {id:54, x:3700, y:812, r:68, top:'moss', draw(k) {
    k.at(0,-10,.92,() => { hall(k,0,0,74,28,{roof:'pine',doors:3}); k.form('M-9 -46L0 -62L9 -46Z','gold',{line:1.300}); for (let i=0; i<6; i++) for (const row of [0,1]) lamp(k,-55+i*22,16+row*15,.72) })
  }},
  // The holy tree that never dies
  {id:72, x:3716, y:452, top:'moss', draw(k) {
    const crown = m.puffs(-18,-92,72,38,13,k.roll); k.form('M-34 8C-26 -20 -32 -44 -46 -66L-32 -70L-22 -52L-12 -78H2L0 -48L14 -68L26 -62C10 -44 8 -20 20 8L6 4L-4 10L-16 4Z','wood',{line:1.900}); k.dots('M-4 10L-2 -40L14 -68L26 -62C10 -44 8 -20 20 8L6 4Z',.42); k.form(crown,'pine',{line:1.900}); k.shade(crown,(u,v) => u*.4+v*.75-.5); k.strokes(['M-66 -98q8 -8 18 -8','M-30 -112q9 -7 19 -5','M8 -96q8 -5 16 -2','M-44 -82q8 5 17 3','M-8 -86q9 5 18 2'],1.500)
    k.form('M-31 -30Q-8 -20 13 -30L12 -21Q-8 -11 -29 -21Z','gold',{line:1.500}); k.strokes(Array.from({length:7},(_,i) => `M${-26+i*6} -27L${-23+i*6} -19`),1); for (const x of [-20,-6,7]) k.form(`M${x-3} -17H${x+3}L${x+1} -10H${x+5}L${x} 0L${x+1} -7H${x-3}Z`,'cloud',{line:1}); hall(k,64,8,62,24,{roof:'red',doors:2}); for (const x of [-68,-50]) { k.strokes([`M${x} 12V-6`],3); k.form(`M${x-8} -6H${x+8}L${x+4} 0H${x-4}Z`,'steel',{line:1.300}); flame(k,x,-6,.85) } m.rock(k,30,20,1.100,'stone')
  }},
  // Crystals on a lake in the mist
  {id:89, x:3500, y:352, r:68, top:'water', draw(k) {
    k.strokes(['M-52 6q7 -5 14 0t14 0','M22 12q7 -5 14 0t14 0'],1.400,'cloud'); m.crystal(k,-30,2,1.700,'pink'); m.crystal(k,24,-4,2.200,'pink'); m.crystal(k,-2,6,1.200,'ice'); m.boat(k,2,22,.8); m.cloud(k,-40,-10,62,14,{fill:'mist'}); m.cloud(k,46,4,56,13,{fill:'mist'})
  }},
  // It always rains between the iron towers
  {id:113, x:3458, y:702, top:'rain', draw(k) {
    for (const [x,y,w,h,wall] of [[-74,2,30,70,'slate'],[-40,-6,34,104,'steel'],[4,-8,40,126,'slate'],[46,-4,32,92,'steel'],[80,4,26,62,'slate']]) { m.block(k,x,y,w,h,{wall,cap:null,rows:Math.round(h/13),cols:3,lit:Array.from({length:6},() => Math.floor(k.roll()*h/5)),tall:.42}); k.form(`M${x-w/2-3} ${y-h}Q${x} ${y-h-20} ${x+w/2+3} ${y-h}Z`,'rain',{line:1.500}); k.strokes([`M${x} ${y-h-10}V${y-h-24}`],2) }
    for (const [d,tint] of [['M-58 -40H-26V-66H-4','bronze'],['M22 -70H40V-34H66','teal'],['M-92 -22H-60V-10','bronze'],['M62 -60H88V-30','bronze']]) { k.line(d,9,'ink'); k.line(d,5.500,tint) } k.form(box(-96,2,192,10),'steel',{line:1.500}); k.flat(Array.from({length:8},(_,i) => `M${-88+i*24} 12V7a5 5 0 0 1 10 0V12Z`).join(''),'ink'); const rain = []; for (let i=0; i<34; i++) { const x = k.roll.of(-108,104), y = k.roll.of(-146,-10); rain.push(`M${x} ${y}l-5 16`) } k.loose(() => k.strokes(rain,1.600,'cloud')); k.at(74,-116,1.250,() => { k.form('M0 0L-20 -12L-4 -5L4 -22L6 -4L22 -6L8 3L4 10Z','cloud',{line:1.400}); k.dots('M4 -22L6 -4L22 -6L8 3Z',.3); k.strokes(['M0 0L6 -4','M4 10L6 -4'],1) })
  }},
  // Soap bubbles at the waterfall
  {id:144, x:3258, y:356, r:68, top:'grass', draw(k) {
    const d = 'M-66 6V-52L-52 -64H-22L-14 -48V6Z'; k.form(d,'rock',{line:1.700}); k.shade(d,u => u*.7-.2); m.fall(k,-38,8,22,68); k.form('M-64 14C-50 6 -20 6 -4 16C-20 26 -52 26 -64 14Z','water',{line:1.300}); m.hut(k,32,10,2,{roof:'ochre'}); m.tree(k,56,6,1); for (const [x,y,r] of [[-2,-34,9],[14,-58,12],[40,-52,7],[-6,-74,6],[34,-80,10],[58,-66,5],[2,-14,5]]) { k.form(oval(x,y,r),'ice',{line:1.300}); k.line(`M${x-r*.55} ${y-r*.1}Q${x-r*.5} ${y-r*.6} ${x} ${y-r*.65}`,1.600,'cloud') }
  }},
  // The village around a deep hole
  {id:152, x:3153, y:553, r:108, top:'grass', draw(k) {
    for (const [x,y,s,roof] of [[-82,-18,1.500,'red'],[-46,-30,1.500,'teal'],[-6,-34,1.600,'orange'],[34,-30,1.500,'red'],[70,-18,1.500,'slate']]) m.house(k,x,y,s,{roof})
    k.ground(() => { k.form(oval(0,2,84,30),'rock',{line:2}); k.shade(oval(0,2,84,30),(u,v) => .7-v*.7); k.form(oval(0,6,62,20),'brown',{line:1.600}); k.shade(oval(0,6,62,20),(u,v) => .95-v*.8); k.form(oval(0,9,34,9.500),'ink',{line:0}); k.strokes(['M-84 2L-104 10','M84 2L106 12','M-56 24L-66 36','M54 25L62 36','M0 32L-4 40','M-30 -26L-36 -38','M30 -26L38 -36'],2.200) }); for (const [x,y,s] of [[-58,2,1.200],[52,4,1.300],[-24,22,1],[28,23,1.200]]) m.rock(k,x,y,s,'stone'); smoke(k,-8,-8,1.050,4,'mist'); k.at(66,20,1.100,() => k.form('M-13 0L-10 -22L-6 -22L-8 0Z M-13 -20L3 -26L4 -22L-12 -16Z','red',{line:1.300}),{turn:.12})
  }},
  // An evening under the lanterns
  {id:176, x:3040, y:392, r:68, top:'sand', draw(k) {
    k.at(0,0,.95,() => { m.gable(k,-44,2,46,40,{roof:'teal',rows:2,lit:[0,1]}); m.gable(k,46,2,44,46,{roof:'red',rows:2,lit:[0,3]}); k.form('M-66 -12H-22V-20L-66 -20Z','orange',{line:1.300}); for (let i=0; i<4; i++) k.form(`M${-64+i*11} -12h9v13l-4.500 -3l-4.500 3Z`,i%2 ? 'cloud' : 'red',{line:1.100}); k.line('M-30 -58Q0 -40 34 -62',1.400); for (const [x,y,fill] of [[-18,-28,'red'],[0,-25,'gold'],[18,-28,'orange']]) lantern(k,x,y,.86,fill); k.form('M-14 12H14Q12 26 0 26Q-12 26 -14 12Z','red',{line:1.500}); k.form(oval(0,12,14,4),'glow',{line:1.200}); k.strokes(['M4 11L18 0','M7 12L20 3'],1.700); m.steam(k,-3,8,.8) })
  }},
  // Five flags over the castle in the snow
  {id:197, x:2860, y:512, top:'snow', draw(k) {
    k.form('M-66 8L-52 -28H52L66 8Z','stone',{line:1.900}); k.dots('M20 8V-28H52L66 8Z',.4); k.strokes(['M-60 -4H60','M-56 -16H56','M-30 8V-4','M4 8V-4','M34 8V-4','M-14 -4V-16','M20 -4V-16','M-36 -16V-28','M4 -16V-28'],1); for (const [y,w,h] of [[-28,84,24],[-64,60,22],[-97,38,20]]) { hall(k,0,y,w,h,{roof:'slate',doors:w>60 ? 4 : w>40 ? 3 : 2,light:'gold'}); k.form(`M${-w*.38} ${y-h-h*.62}Q0 ${y-h-h*.78} ${w*.38} ${y-h-h*.62}L${w*.44} ${y-h-h*.3}L${w*.2} ${y-h-h*.42}L0 ${y-h-h*.28}L${-w*.2} ${y-h-h*.42}L${-w*.44} ${y-h-h*.3}Z`,'cloud',{line:1.200}) }
    k.strokes(['M0 -132V-146'],2.200,'ink'); for (const [x,fill] of [[-88,'red'],[-66,'blue'],[66,'gold'],[88,'leaf'],[0,'violet']]) x ? k.at(x,14,1.150,() => { k.strokes(['M0 0V-62'],2); k.form('M0 -62H14V-24L7 -30L0 -24Z',fill,{line:1.300}) }) : k.at(0,-130,1.200,() => m.banner(k,0,0,1,{fill})); m.pine(k,-104,20,1.150,{snow:true}); m.pine(k,106,20,1.200,{snow:true}); m.pine(k,-46,24,1,{snow:true}); m.pine(k,46,24,1,{snow:true})
  }},
  // Holidays on board
  {id:222, x:2672, y:356, r:70, top:'sea', draw(k) {
    k.form('M22 10C28 -2 46 -8 64 0C70 6 68 12 60 14C44 18 28 17 22 10Z','sand',{line:1.400}); m.palm(k,42,2,1.450); m.palm(k,54,6,1.150,{flip:true}); m.ship(k,-16,6,.98,{hull:'wood',flag:'orange'}); k.strokes(['M-54 18q7 -5 14 0t14 0','M0 22q7 -5 14 0t14 0'],1.500,'cloud')
  }},
  // Behind the waterfall burns a light
  {id:243, x:2612, y:742, top:'moss', draw(k) {
    const d = 'M-104 4L-98 -62L-80 -96L-52 -88L-36 -112L0 -104L34 -116L56 -92L84 -98L100 -60L106 4Z'; k.form(d,'rock',{line:1.900}); k.shade(d,(u,v) => u*.75-.24); k.form('M-104 4L-98 -62L-80 -96L-52 -88L-36 -112L0 -104L34 -116L56 -92L84 -98L100 -60L92 -56L74 -84L52 -76L30 -100L0 -90L-34 -98L-50 -74L-76 -82L-90 -56Z','leaf',{line:1.300}); m.fall(k,-62,6,24,80); m.fall(k,64,6,24,82); const glow = oval(0,-44,36,46); k.form(glow,'orange',{line:1.900}); k.shade(glow,(u,v) => .95-Math.hypot(u-.5,v-.55)*1.700,{tint:'glow'}); m.fall(k,0,8,32,98); k.ground(() => { k.form('M-88 14C-50 -2 50 -2 90 14C70 34 -70 34 -88 14Z','water',{line:1.500}); k.strokes(['M-60 18q7 -5 14 0t14 0','M36 20q7 -5 14 0t14 0'],1.500,'cloud') }); m.gate(k,0,24,1.900); steps(k,30,2,34,8)
  }},
  // Seven swords in the fog
  {id:276, x:2395, y:457, top:'marsh', draw(k) {
    k.form('M-100 14C-70 -12 -34 -22 0 -24C38 -22 72 -10 100 14Z','stone',{line:1.700}); k.shade('M-100 14C-70 -12 -34 -22 0 -24C38 -22 72 -10 100 14Z',(u,v) => (u-.4)*.8); for (const [x,y,s,wrap,turn,ribbon,wide] of [[-78,2,1.300,'violet',-.2,null,1],[-54,-8,1.700,'teal',-.1,null,1.700],[-28,-16,1.500,'red',.06,'red',1],[2,-20,2.150,'slate',-.02,'orange',1.500],[30,-17,1.600,'gold',.1,null,1],[56,-9,1.750,'roof',-.07,'sea',1.300],[80,2,1.300,'pine',.17,null,1]]) blade(k,x,y,s,{wrap,turn,ribbon,wide}); m.cloud(k,-58,10,90,18,{fill:'mist'}); m.cloud(k,52,14,100,20,{fill:'mist'}); m.cloud(k,0,24,70,14,{fill:'cloud'})
  }},
  // The fort in the burnt valley
  {id:290, x:2236, y:816, r:68, top:'ash', draw(k) {
    k.at(0,2,.94,() => { m.tower(k,0,0,40,72,{wall:'brown',roof:'slate',top:'wall',windows:3}); m.tower(k,-34,4,22,44,{wall:'brown',roof:'slate',top:'wall',windows:1}); m.tower(k,34,4,22,48,{wall:'brown',roof:'slate',top:'wall',windows:1}); k.form('M-9 4V-10A9 9 0 0 1 9 -10V4Z','ink',{line:1.300}); bolt(k,'M34 -118L20 -98L30 -96L14 -76'); m.bare(k,-58,8,.9); m.bare(k,60,8,.8,{flip:true}); flame(k,-22,14,.7); flame(k,24,14,.8) })
  }},
  // The camp of the great army
  {id:296, x:2158, y:595, top:'ash', draw(k) {
    for (const [x,y,s,fill] of [[-66,-10,2.100,'red'],[62,-12,2.200,'slate'],[-4,-18,2.900,'orange']]) m.tent(k,x,y,s,fill); for (const [x,h,fill] of [[-100,76,'gold'],[-34,90,'red'],[34,92,'blue'],[100,78,'gold']]) k.at(x,12,1,() => { k.strokes([`M0 0V${-h}`],2.200); k.form(`M0 ${-h}H15V${-h+40}L7.500 ${-h+34}L0 ${-h+40}Z`,fill,{line:1.300}); k.form(oval(7.500,-h+14,4),'cloud',{line:1}) }); k.at(-44,22,1,() => { k.form(oval(0,-13,17),'red',{line:1.700}); k.form(oval(0,-13,12),'wall',{line:1.300}); k.strokes(['M-12 0L-17 8','M12 0L17 8'],3) }); for (const [x,y,s,turn] of [[6,20,1,.06],[28,24,1.150,-.08],[50,20,1,.1],[72,18,.9,-.12]]) k.at(x,y,s,() => { k.form('M-7 0V-15A7 7 0 0 1 7 -15V0Z','stone',{line:1.400}); k.dots('M1 0V-22A7 7 0 0 1 7 -15V0Z',.4); k.strokes(['M-3 -13H3','M-3 -9H3'],1) },{turn})
  }},
  // Ravens over the cave
  {id:321, x:1968, y:744, top:'stone', draw(k) {
    const d = 'M-104 10L-96 -40L-70 -72L-42 -84L-12 -110L26 -98L54 -74L84 -58L102 -20L106 10Z'; k.form(d,'violet',{line:2}); k.shade(d,(u,v) => u*.8-.2); k.strokes(['M-70 -72L-60 -44','M-12 -110L-16 -86','M54 -74L48 -48','M84 -58L74 -34','M-90 -24L-70 -20'],1.400); const cave = 'M-46 14C-50 -26 -30 -60 2 -62C34 -58 52 -26 46 14Z'; k.form(cave,'ink',{line:2}); k.shade(cave,(u,v) => .95-Math.hypot(u-.5,v-.8)*1.500,{tint:'red'}); k.at(0,8,1,() => { k.form('M-20 2V-26H20V2Z','stone',{line:1.400}); k.form('M-27 -26L0 -42L27 -26Z','stone',{line:1.400}); k.flat('M-7 2V-14A7 7 0 0 1 7 -14V2Z','ink') }); raven(k,-62,-100,1.050); raven(k,40,-118,1.350,true); raven(k,84,-84,.9); raven(k,-18,-132,.8); m.rock(k,-70,20,1.500,'stone'); m.rock(k,72,22,1.700,'stone')
  }},
  // Masks in the tree, at night
  {id:349, x:1958, y:372, r:68, top:'stone', draw(k) {
    k.form(oval(18,-64,30),'moon',{line:1.500}); k.shade(oval(18,-64,30),(u,v) => u*.5+v*.5-.4); m.bare(k,-8,6,2); fox(k,-40,-34,.86,-.08,'red'); fox(k,-10,-52,.95,.05,'slate'); fox(k,26,-32,.9,.1,'violet'); m.grass(k,-34,8,1.300); m.grass(k,30,10,1.300); m.rock(k,46,12,1.200,'stone')
  }},
  // Three flags in one tree trunk
  {id:362, x:1770, y:486, top:'meadow', draw(k) {
    const d = 'M-62 12C-50 2 -48 -16 -46 -34H44C46 -16 50 2 64 12L40 8L26 18L4 8L-18 18L-34 8Z'; k.form(d,'wood',{line:2}); k.shade(d,(u,v) => (u-.42)*1.100); k.strokes(['M-30 -28V2','M-12 -26V6','M10 -26V4','M28 -28V2'],1.300); k.form(oval(-1,-34,45,14),'ochre',{line:1.800}); for (const r of [34,23,12]) k.line(oval(-1,-34,r,r*.31),1.100); for (const [x,y,h,fill,mark] of [[-24,-32,82,'slate','M0 -7L6 5H-6Z'],[24,-32,84,'pink',oval(0,0,6)],[0,-28,104,'orange','M-6 0L0 -7L6 0L0 7Z']]) k.at(x,y,1,() => { k.strokes([`M0 0V${-h}`],2.600); k.form(`M0 ${-h}Q12 ${-h-6} 22 ${-h+1}T44 ${-h}L40 ${-h+13}L45 ${-h+27}Q33 ${-h+32} 22 ${-h+27}T0 ${-h+27}Z`,fill,{line:1.600}); k.at(20,-h+13,1,() => k.form(mark,'cloud',{line:1.200})) }); m.tree(k,-88,16,1.300); m.tree(k,92,16,1.400); m.bush(k,-70,24,1.200); m.rock(k,72,26,1.200)
  }},
  // The tree that is as high as a mountain
  {id:373, x:1570, y:736, r:108, top:'heath', draw(k) {
    const trunk = 'M-70 14C-46 2 -34 -20 -30 -48C-28 -66 -44 -78 -66 -84L-62 -92C-40 -90 -26 -82 -20 -74C-22 -90 -30 -104 -44 -116L-36 -122C-20 -112 -10 -98 -8 -86L-6 -118H8L10 -88C16 -102 28 -112 44 -118L50 -110C34 -102 24 -88 22 -74C32 -84 48 -90 68 -90L70 -82C48 -78 34 -66 32 -48C34 -20 48 2 74 14L46 10L30 22L4 10L-24 22L-42 10Z'; k.form(trunk,'brown',{line:2}); k.shade(trunk,(u,v) => (u-.42)*1.050); k.strokes(['M-14 2C-6 -20 -12 -44 -4 -72','M8 4C14 -20 6 -40 12 -66','M-40 8C-26 -8 -22 -26 -20 -44','M44 8C30 -8 26 -24 26 -44'],1.500); for (const [x,y,rx,ry] of [[-70,-90,22,13],[-46,-122,22,14],[52,-118,23,14],[76,-88,22,13]]) { const d = m.puffs(x,y,rx,ry,9,k.roll); k.form(d,'plum',{line:1.500}); k.shade(d,(u,v) => v*.8-.25) }
    k.at(1,-116,1.100,() => { for (const side of [-1,1]) k.at(0,0,1,() => k.form('M0 0C-22 -4 -30 -20 -26 -36C-16 -34 -4 -24 0 -8Z','pink',{line:1.600}),{flip:side>0}); k.form('M0 2C-16 -8 -16 -32 0 -46C16 -32 16 -8 0 2Z','red',{line:1.700}); k.shade('M0 2C-16 -8 -16 -32 0 -46C16 -32 16 -8 0 2Z',u => (u-.4)*.9); k.strokes(['M0 -6V-34'],1.300) }); k.strokes(['M-98 20C-88 8 -80 6 -68 12','M98 22C90 10 82 8 72 13'],5); k.strokes(['M-98 20C-88 8 -80 6 -68 12','M98 22C90 10 82 8 72 13'],2.600,'brown')
  }},
  // Footprints lead to the ring of the exams
  {id:394, x:1602, y:360, r:68, top:'meadow', draw(k) {
    m.arena(k,8,-10,92,30,{wall:'wall',floor:'sand',arches:9,rows:1}); m.pine(k,-52,4,1.300); m.pine(k,-40,12,1); m.pine(k,60,10,1.200); m.banner(k,-20,-40,1,{fill:'orange'}); m.banner(k,34,-42,1,{fill:'blue'}); k.flat([[-48,22],[-38,17],[-28,22],[-18,17],[-8,22],[2,18]].map(([x,y]) => oval(x,y,3.400,2)+oval(x+4,y-1.300,1.100)).join(''),'ink')
  }},
  // Everybody sleeps under the red moon
  {id:414, x:1370, y:528, top:'wine', draw(k) {
    k.form(oval(0,-82,58),'red',{line:2.200}); k.shade(oval(0,-82,58),(u,v) => u*.55+v*.6-.52); for (const [x,y,r] of [[-24,-100,10],[14,-112,7],[22,-76,12],[-8,-66,6],[-34,-72,5],[4,-94,5]]) { k.flat(oval(x,y,r),'blood',.7); k.line(oval(x,y,r),1.100,'blood') } m.cloud(k,-44,-62,96,18,{fill:'plum'}); m.cloud(k,50,-92,84,16,{fill:'plum'}); for (const [x,y,s,roof] of [[-74,10,1.700,'slate'],[-26,4,1.900,'plum'],[26,10,1.800,'slate'],[70,16,1.500,'plum']]) m.house(k,x,y,s,{roof,glass:'ink'}); k.at(-10,-28,1,() => { for (const [x,y,s] of [[0,0,13],[13,-11,17],[29,-24,22]]) k.write('Z',x,y,s,{tint:'cloud',edge:'ink'}) }); for (const x of [-46,52]) m.bare(k,x,22,.8,{flip:x>0})
  }},
  // A desk, a brush and a frog of stone
  {id:432, x:1182, y:366, r:68, top:'night', draw(k) {
    k.form('M-52 4V-12H44V4H36V-4H-44V4Z','wood',{line:1.600}); k.form('M-58 -12H50V-19H-58Z','wood',{line:1.600}); k.form('M-34 -20L-28 -30H12L10 -20Z','cloud',{line:1.300}); k.strokes(['M-24 -27H4','M-26 -24H2'],1); for (const x of [-34,12]) k.form(oval(x,-23,3.500,5.500),'red',{line:1.200}); k.form('M20 -19V-26H32V-19Z','ink',{line:1.200}); k.line('M27 -26L38 -50',4); k.line('M27 -26L38 -50',2,'gold'); k.form(box(-51,-34,8,15),'cloud',{line:1.200}); flame(k,-47,-34,.5); k.at(38,16,1.400,() => { k.form('M-19 0C-24 -9 -17 -18 -11 -18C-11 -26 -3 -26 -1 -20H1C3 -26 11 -26 11 -18C17 -18 24 -9 19 0Z','stone',{line:1.500}); k.shade('M-19 0C-24 -9 -17 -18 -11 -18C-11 -26 -3 -26 -1 -20H1C3 -26 11 -26 11 -18C17 -18 24 -9 19 0Z',(u,v) => u*.5+v*.3-.3); k.flat(oval(-6,-20,1.700)+oval(6,-20,1.700),'ink'); k.strokes(['M-11 -9Q0 -4 11 -9'],1.500) }); for (const [x,y] of [[-40,12],[-30,16],[-22,11]]) { k.form(box(x-10,y-4,20,7),'ochre',{line:1.200}); k.form(oval(x+10,y-.5,2,3.500),'cloud',{line:1}) }
  }},
  // A quiet quarter, one light is left
  {id:451, x:1160, y:728, top:'night', draw(k) {
    k.form('M66 -132A30 30 0 1 0 88 -82A24 24 0 1 1 66 -132Z','moon',{line:1.600}); hall(k,-58,-8,72,32,{roof:'midnight',wall:'steel',light:'ink',doors:3}); hall(k,46,-10,80,34,{roof:'midnight',wall:'steel',light:'ink',doors:3}); k.form(box(36,-34,18,24),'gold',{line:1.300}); k.strokes(['M45 -10V-34'],1); hall(k,-6,-34,56,26,{roof:'slate',wall:'steel',light:'ink',doors:2}); k.form('M-106 14V-8H-24V14Z M24 14V-8H106V14Z','wall',{line:1.600}); k.form('M-110 -8L-104 -16H-26L-20 -8Z M20 -8L26 -16H104L110 -8Z','slate',{line:1.400}); k.strokes(['M-106 4H-24','M24 4H106'],1); k.form(box(-22,-24,5,40),'wood',{line:1.400}); k.form(box(17,-24,5,40),'wood',{line:1.400}); k.form('M-30 -24Q0 -32 30 -24L27 -18H-27Z','wood',{line:1.500}); lantern(k,0,2,.95,'gold'); k.strokes(['M-86 14V-84'],3); raven(k,-84,-92,1.200); raven(k,18,-104,.9,true)
  }},
  // The temple of the sun and the temple of the moon
  {id:459, x:964, y:486, top:'ochre', draw(k) {
    const rays = []; for (let i=0; i<14; i++) { const a = i*TAU/14; rays.push(`M${-54+Math.cos(a)*27} ${-92+Math.sin(a)*27}L${-54+Math.cos(a)*40} ${-92+Math.sin(a)*40}`) } k.strokes(rays,4,'orange'); k.form(oval(-54,-92,23),'gold',{line:1.700}); k.shade(oval(-54,-92,23),(u,v) => u+v-1); k.form(oval(54,-92,25),'midnight',{line:1.700}); k.form('M60 -114A22 22 0 1 0 72 -78A17 17 0 1 1 60 -114Z','moon',{line:1.300}); for (const [x,roof] of [[-54,'red'],[54,'slate']]) k.at(x,0,1,() => { for (const px of [-30,-15,15,30]) m.pillar(k,px,0,9,38,{fill:'wall'}); k.flat('M-7 0V-24A7 7 0 0 1 7 -24V0Z','ink'); k.form('M-42 -41H42V-48H-42Z','wall',{line:1.500}); k.form('M-46 -48L0 -68L46 -48Z',roof,{line:1.700}); k.dots('M0 -68L46 -48H8Z',.4); k.form(box(-44,2,88,7),'stone',{line:1.400}); k.form(box(-50,9,100,7),'wall',{line:1.400}) }); k.at(0,26,1,() => { k.form('M-12 0L-8 -14H8L12 0Z','stone',{line:1.500}); k.form('M-16 -14H16V-19H-16Z','stone',{line:1.400}); flame(k,0,-18,1.250,'violet') })
  }},
  // Two rocks and a waterfall between them
  {id:470, x:766, y:746, r:108, top:'green', draw(k) {
    k.form('M-30 8V-94Q0 -104 32 -94V8Z','water',{line:0}); m.fall(k,0,10,58,104); for (const [flip,fill] of [[false,'rock'],[true,'stone']]) k.at(0,0,1,() => { const d = 'M-108 12L-104 -58L-92 -100L-74 -128L-50 -122L-34 -96L-38 -60L-24 -30L-28 12Z'; k.form(d,fill,{line:2}); k.shade(d,(u,v) => (flip ? 1-u : u)*.8-.22); k.strokes(['M-88 -96L-80 -60L-90 -30','M-56 -118L-54 -84L-62 -56','M-46 -50L-52 -16'],1.400); k.form('M-96 -92L-74 -130L-50 -124L-40 -106L-56 -112L-72 -118L-86 -96Z','leaf',{line:1.300}) },{flip}); bolt(k,'M-44 -132L-18 -98L-28 -92L4 -62','sea'); bolt(k,'M48 -134L24 -100L34 -94L4 -62','orange'); k.strokes(Array.from({length:10},(_,i) => { const a = i*TAU/10; return `M${4+Math.cos(a)*11} ${-62+Math.sin(a)*11}L${4+Math.cos(a)*22} ${-62+Math.sin(a)*22}` }),3,'cloud'); k.form(oval(4,-62,6.500),'cloud',{line:1.400}); k.ground(() => k.form('M-72 20C-40 4 40 4 74 20C50 38 -50 38 -72 20Z','water',{line:1.500})); const foam = m.puffs(0,12,42,8,11,k.roll); k.form(foam,'cloud',{line:1.300}); m.pine(k,-88,24,1.200); m.pine(k,92,24,1.300)
  }},
  // School days
  {id:480, x:770, y:362, r:68, top:'green', draw(k) {
    k.at(-10,0,.92,() => { m.gable(k,-14,2,54,38,{wall:'wall',roof:'orange',rows:2,cols:3,lit:[1]}); hall(k,26,4,56,24,{roof:'orange',doors:3,light:'ice'}); k.form(oval(-14,-52,6.500),'cloud',{line:1.300}); k.strokes(['M-14 -52V-56','M-14 -52H-10.500'],1.200); m.tree(k,76,8,3); k.strokes(['M64 -34V0','M74 -34V0'],1.400); k.form(box(61,0,16,3.500),'wood',{line:1.200}); m.fence(k,-22,18,80,10,{step:8}); k.form(oval(24,18,4.500),'red',{line:1.200}) })
  }},
  // A path over the mountains, into the sun
  {id:484, x:566, y:488, top:'peach', draw(k) {
    k.form(oval(16,-76,42),'orange',{line:1.800}); k.shade(oval(16,-76,42),(u,v) => .95-v*1.150,{tint:'glow'}); m.peak(k,-58,6,104,92,{fill:'plum',snow:.24}); m.peak(k,66,6,96,78,{fill:'plum',snow:.2}); k.form('M-100 14C-60 -10 -20 -22 10 -22C46 -20 76 -4 104 14C60 30 -60 30 -100 14Z','moss',{line:1.600}); k.form('M-52 26C-10 24 36 14 14 4C-6 -6 -14 -12 6 -22L14 -21C0 -10 18 -4 34 4C54 16 10 28 -22 30Z','sand',{line:1.500}); k.at(-34,16,1.500,() => { k.form('M-8 0C-9 -12 -6 -21 0 -22C6 -21 9 -12 8 0Z','slate',{line:1.400}); k.shade('M-8 0C-9 -12 -6 -21 0 -22C6 -21 9 -12 8 0Z',u => u-.4); k.form('M-12 -20Q0 -34 12 -20Q0 -16 -12 -20Z','ochre',{line:1.400}); k.strokes(['M11 1L13 -30'],2) }); m.pine(k,-88,18,1.300); m.pine(k,90,18,1.400); m.pine(k,70,26,1.100); raven(k,56,-104,.7)
  }},
  // A castle on a bed of clouds
  {id:489, x:380, y:734, top:null, draw(k) {
    m.cloud(k,-58,-22,110,26,{fill:'haze'}); m.cloud(k,62,-26,104,24,{fill:'haze'}); m.pagoda(k,0,-14,4,{floors:4,wide:1.050,roof:'teal'}); m.pagoda(k,-62,-10,2,{floors:2,roof:'orange'}); m.pagoda(k,62,-12,2,{floors:2,roof:'orange'}); m.cloud(k,-46,6,130,34,{fill:'cloud'}); m.cloud(k,52,10,126,32,{fill:'cloud'}); m.cloud(k,0,28,170,34,{fill:'cloud'}); k.strokes(['M-92 -92q6 -7 12 0q6 -7 12 0','M72 -100q6 -7 12 0q6 -7 12 0','M88 -78q5 -6 10 0q5 -6 10 0'],2)
  }},
  // The gate stands open, and it rains blossoms
  {id:494, x:182, y:478, r:106, top:'spring', draw(k) {
    m.blossom(k,-82,4,2.700); m.blossom(k,84,4,2.800); m.gate(k,0,10,4.300); k.form('M-24 12L-14 -8H14L24 12L36 34H-36Z','red',{line:1.500}); k.shade('M-24 12L-14 -8H14L24 12L36 34H-36Z',(u,v) => u*.4-.1); k.line('M-46 -66Q0 -48 46 -66',1.500); for (const [x,y,fill] of [[-28,-36,'gold'],[0,-31,'red'],[28,-36,'gold']]) lantern(k,x,y,1,fill); for (const x of [-52,52]) lamp(k,x,24,1.200); k.at(66,28,1.200,() => { k.strokes(['M0 0L-7 -24'],2); k.form('M-26 -15Q-18 -34 -3 -34Q12 -32 14 -10Q4 -16 -4 -16Q-14 -18 -26 -15Z','red',{line:1.500}); k.strokes(['M-3 -34L-4 -16','M-3 -34Q-14 -26 -16 -17','M-3 -34Q8 -26 6 -14'],1.100) }); petals(k,104,130,30)
  }}
]

// The scenes from right to left: where each one ends, its sky, the light in it, its ground and
// the hills behind it
const scenes = [
  [3992,'noon','glow','sand','rock'],[3594,'morning','cloud','moss','pine'],[3322,'rainsky','steel','rain','slate'],[2972,'blue','cloud','grass','leaf'],[2752,'winter','cloud','snow','frost'],[2492,'blue','cloud','sea','violet'],[2292,'fog','cloud','marsh','steel'],[2064,'ember','glow','ash','brown'],[1870,'evening','glow','stone','violet'],
  [1672,'dusk','glow','meadow','plum'],[1470,'plum','dusk','heath','violet'],[1272,'blood','red','wine','plum'],[1064,'midnight','night','night','midnight'],[870,'bronze','glow','ochre','rock'],[664,'dawnblue','cloud','green','teal'],[472,'dawn','glow','peach','orange'],[292,'blue','cloud','haze','frost'],[0,'rose','cloud','spring','pink']
]
const channel = x => 580+Math.sin(x/244)*49+Math.sin(x/81)*28+Math.sin(x/39)*8
const border = (x, y) => x+Math.sin(y/92)*85+Math.sin(y/46+x)*18+Math.sin(y/17+x)*5
const via = {33:[[4058,693],[3973,686]],72:[[3796,640]],113:[[3580,560]],152:[[3350,724],[3258,632]],197:[[3068,626],[2963,590]],243:[[2740,690]],276:[[2500,640]],296:[[2320,545],[2230,544]],321:[[2080,660]],362:[[1880,690],[1850,578]],373:[[1680,640]],414:[[1470,660]],451:[[1310,624],[1216,655]],459:[[1070,620]],470:[[860,640]],484:[[664,640]],489:[[470,640]],494:[[303,681],[278,566]]}

export function plan(arcs) {
  return {size, scroll:true, zoom:.91, via, places:arcs.map(({id}) => places.find(p => p.id===id)).filter(Boolean).map(p => ({r:104,foot:22,...p}))}
}

// A cloud of gold leaf: long fingers with round ends
function haze(k, x, y, rows, fill = 'gold') {
  const finger = ([dx,dy,w,h], less = 0) => { const r = h/2-less; return `M${x+dx-w/2+h/2} ${y+dy-r}H${x+dx+w/2-h/2}A${r} ${r} 0 0 1 ${x+dx+w/2-h/2} ${y+dy+r}H${x+dx-w/2+h/2}A${r} ${r} 0 0 1 ${x+dx-w/2+h/2} ${y+dy-r}Z` }
  k.form(rows.map(row => finger(row)).join(''),'paper',{line:4.200})
  k.flat(rows.map(row => finger(row,.4)).join(''),fill)
  if (k.tone) for (const row of rows) k.shade(finger(row,.5),(u,v) => (v-.45)*.5,{tint:'leafgold'})
}

export async function draw(k, sheet) {
  const {places:list, tone, way, count, pause, t, words} = sheet, {pen} = k, [w,h] = size
  const any = list.some(p => tone(p.id)>0), known = reach(sheet,150), here = (x, y, more = 0) => any && known(x,y,more) ? 1 : 0, near = any ? ken(sheet,125) : () => 0
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  // Sky and ground of every scene
  const ridge = x => sky+Math.sin(x/170)*9+Math.sin(x/61)*4, spot = p => oval(p.x,p.y-30,p.r*1.100,p.r)
  const strip = (i, from, to) => { const right = i ? scenes[i-1][0] : 4310, left = scenes[i][0], list = []; for (let y=from; y<=to; y+=15) list.push([i ? border(right,y) : right,y]); for (let y=to; y>=from; y-=15) list.push([left ? border(left,y) : 0,y]); return list }
  for (const [i,[left,above,light,ground]] of scenes.entries()) {
    const right = i ? scenes[i-1][0] : 4310
    if (!list.some(p => tone(p.id)>0 && p.x>left-420 && p.x<right+420)) continue
    k.clip(strip(i,30,h-30),() => {
      wash(k,sheet,ground,{shape:spot,far:1.250})
      const air = [[left-128,0],[right+128,0],...Array.from({length:18},(_,j) => { const x = right+128-(right-left+256)*j/17; return [x,ridge(x)] })]
      k.clip(air,() => { k.flat(air,'paper'); wash(k,sheet,above,{shape:spot,far:1.250}); k.shade(air,(u,v,x,y) => Math.min(1,near(x,y+90)*1.500)*(v*1.150-.3),{tint:light}) })
      k.shade(box(left-30,sky-10,right-left+60,h-sky),(u,v,x,y) => near(x,y)*(.26-v*.8+Math.sin(x/97+y/41)*.1),{tint:'cloud'})
    })
    if (i%4===3) await pause()
  }
  // A stippled edge lets one season spill into the next.
  for (const [i,[x,,,fill]] of scenes.slice(0,-1).entries()) {
    k.tone = 1
    for (const sign of [-1,1]) {
      k.shade(box(x-169,sky,338,h-sky),(u,v,X,Y) => {
        const d = sign*(X-border(x,Y))
        return d>0 ? Math.max(0,.62-d/98)*near(X,Y) : 0
      },{tint:sign<0 ? fill : scenes[i+1][3]})
    }
  }
  await pause()
  // Hills along the whole scroll
  for (let row=0;row<2;row++) {
    for (let x=4240;x>-10;x-=147-row*28) {
      k.tone = here(x,326,27)*(.26+row*.34)
      m.peak(k,x,sky-row*16,285-row*43,82+Math.sin(x*.045)*47,{fill:row ? 'steel' : 'ice',snow:.17})
    }
  }
  k.seed(6)
  for (let x=4290; x>-20; x-=k.roll.of(84,127)) {
    const scene = scenes.find(([left]) => x>left) ?? scenes.at(-1), wide = k.roll.of(120,210), high = k.roll.of(25,75)
    k.tone = here(x,300,30)
    m.peak(k,x,ridge(x)+7,wide,high,{fill:scene[4],snow:['snow','haze','stone'].includes(scene[3]) ? .34 : high>80 ? .2 : 0,side:.32})
  }
  k.seed(14)
  const above = (x, y, draw) => { k.tone = here(x,300,40); draw(x,y) }
  above(4226,120,(x,y) => m.sun(k,x,y,27,{fill:'glow'}))
  for (const [x,y,cw,ch,fill] of [[3860,108,140,28],[3650,142,110,22],[3520,100,210,46,'steel'],[3386,136,170,40,'steel'],[3440,86,150,30,'rain'],[3130,112,150,30],[2990,86,120,24],[2700,100,150,30],[2560,132,120,24],[2420,110,170,30,'mist'],[2330,150,130,24,'mist'],[1800,96,140,26,'evening'],[1540,96,150,28,'heath'],[1420,150,120,22,'wine'],[910,96,150,28,'ochre'],[700,116,120,24],[420,92,140,28],[330,138,120,24],[130,110,130,26]]) above(x,y,() => m.cloud(k,x,y,cw,ch,{fill}))
  for (const [x,y] of [[3790,150],[3110,150],[3080,162],[2650,152],[2620,140],[2632,164],[720,160],[560,130],[380,166]]) above(x,y,() => k.strokes([`M${x-10} ${y}q5 -6 10 0q5 -6 10 0`],2))
  k.seed(15)
  for (let i=0; i<54; i++) { const x = k.roll.of(1074,1262), y = k.roll.of(58,212), size = k.roll.of(1.200,2.500), gold = k.roll()<.3; above(x,y,() => k.tone ? k.flat(oval(x,y,size),gold ? 'glow' : 'cloud') : i%3 || k.line(oval(x,y,1.800),.8)) }
  for (let i=0; i<130; i++) { const x = k.roll.of(2768,2960), y = k.roll.of(60,900); k.tone = here(x,y); k.form(oval(x,y,k.roll.of(1.500,3)),'cloud',{line:.8}) }
  for (let i=0; i<120; i++) { const x = k.roll.of(3334,3588), y = k.roll.of(120,880); k.tone = here(x,y); if (k.tone || i%3===0) k.strokes([`M${x} ${y}l-6 18`],1.500,k.tone ? 'cloud' : 'ink') }
  await pause()

  // A single ink wash follows the banks, widening towards the left.
  for (let x=4300;x>=0;x-=20) {
    const frost = x>=2752 && x<=2972
    const bank = X => (4310-X)/145+13
    const a = channel(x), b = channel(x-20), r = bank(x), s = bank(x-20)
    k.tone = here(x,a)
    for (const [extra,fill] of [[8,'wall'],[3,'deep'],[0,frost ? 'ice' : x<1450 && x>1080 ? 'plum' : 'water']]) {
      k.flat([[x+1,a-r-extra],[x-21,b-s-extra],[x-21,b+s+extra],[x+1,a+r+extra]],fill)
    }
    for (const sign of [-1,1]) k.line(open([[x,a+sign*(r+8)],[x-20,b+sign*(s+8)]]),1.3)
    if (x%80===0) m.ripples(k,x,a+9,.87,'cloud')
    if (x%100===0) k.line(open([[x,a-r/2],[x-18,b-s/2]]),2,'cloud')
  }
  for (const [x,y] of [[347,337],[924,797],[1400,806],[1856,343],[2600,459],[3183,811],[3818,354]]) {
    k.tone = here(x,y)
    for (let i=0;i<10;i++) {
      const px = x+i%5*38-80, py = y+Math.floor(i/5)*43+Math.cos(i)*8
      if (x===3183 || x===3818) m.house(k,px,py,1.4,{roof:i%3 ? 'slate' : 'roof'})
      else m.pine(k,px,py,1.6+i%3*.34,{leaf:x<800 ? 'teal' : 'pine'})
    }
  }
  await pause()


  // What grows and stands in every scene
  const busy = [...list.map(p => [p.x,p.y-26,p.r+4]),...list.map(p => [p.x,p.y+p.r*.42+18,p.r*.74])]
  for (const points of way) points.forEach((p,i) => { if (i%4===0) busy.push([...p,20]) })
  const free = (x, y, r) => !busy.some(([a,b,c]) => Math.hypot(a-x,(b-y)*1.150)<c+r)
  const some = (...makers) => (x, y, r) => makers[Math.floor(k.roll()*makers.length)](x,y,r)
  const grove = (one, more = {}) => (x, y, r) => { for (let i=0, n = Math.round(r/9); i<n; i++) one(k,x+(i-(n-1)/2)*k.roll.of(15,20),y+6+(i%2)*7,k.roll.of(.95,1.400)*(more.size ?? 1),one===m.blossom ? 'pink' : more) }, town = (roofs, glass = 'ink') => (x, y, r) => { for (let i=0, n = r>26 ? 3 : r>20 ? 2 : 1; i<n; i++) m.house(k,x-7+(i-(n-1)/2)*25,y+7+(i%2)*7,k.roll.of(.95,1.200),{roof:k.roll.pick(roofs),glass:k.roll()<.6 ? glass : 'ink',tall:k.roll()>.7 ? 5 : 0}) }
  const stones = fill => (x, y, r) => { m.rock(k,x,y+4,r/17,fill); m.rock(k,x+r*.7,y+9,r/30,fill) }, waves = (x, y) => m.ripples(k,x,y,1.100,k.tone ? 'cloud' : 'ink'), dead = (x, y, r) => m.bare(k,x,y+8,r/26,{flip:k.roll()>.5}), grass = (x, y) => { for (const dx of [-12,2,15]) m.grass(k,x+dx,y+(dx%3)*2,1.400) }
  const life = [
    some((x,y,r) => m.dune(k,x,y+6,r*2.800,r*.8,'sand'),(x,y,r) => m.cactus(k,x,y+8,r/18),stones('rock'),(x,y,r) => m.dune(k,x,y+6,r*2.600,r*.7,'sand')), some(grove(m.pine),grove(m.tree),grove(m.pine),stones('stone')), some(town(['slate','rain','slate'],'gold'),waves,grove(m.pine,{leaf:'slate'})), some(town(['red','orange','teal','red'],'gold'),grove(m.tree),town(['red','orange','teal']),grove(m.tree)),
    some(grove(m.pine,{snow:true}),grove(m.pine,{snow:true}),stones('frost')), some(waves,waves,waves,(x,y,r) => { m.rock(k,x,y+3,r/15,'stone'); waves(x+r,y+12) },(x,y) => m.boat(k,x,y+8,1)), some(grass,dead,(x,y,r) => m.cloud(k,x,y+4,r*3,r*.6,{fill:'mist'}),grass), some(dead,stones('brown'),(x,y,r) => flame(k,x,y+6,r/30),dead), some(stones('stone'),grove(m.pine),stones('violet')),
    some(grove(m.tree,{leaf:'pine'}),grass,(x,y,r) => { for (const dx of [-14,4,20]) m.banner(k,x+dx,y+9+(dx%4),1.200,{fill:k.roll.pick(['red','blue','orange'])}) }), some((x,y,r) => m.mushroom(k,x,y+8,r/20,'plum'),dead,stones('violet'),(x,y,r) => m.crystal(k,x,y+7,r/20,'pink')), some(dead,town(['plum','slate']),grass), some(town(['midnight','slate','midnight'],'gold'),grove(m.pine,{leaf:'midnight'}),town(['midnight','slate'],'gold')),
    some((x,y,r) => { m.pillar(k,x-9,y+7,9,r*1.200,{broken:true}); m.pillar(k,x+9,y+9,9,r*1.500,{broken:k.roll()>.5}) },grove(m.palm,{size:.85}),stones('rock')), some(grove(m.tree),grove(m.pine),grove(m.blossom,{size:.8})), some(grove(m.pine),stones('rock'),grove(m.tree,{leaf:'orange'})), some((x,y,r) => m.cloud(k,x,y+4,r*3.200,r*.8,{fill:'cloud'}),(x,y,r) => m.cloud(k,x,y+4,r*2.600,r*.7,{fill:'cloud'})), some(grove(m.blossom),grove(m.blossom),grove(m.tree),town(['red','teal'],'gold'))
  ]
  k.seed(22)
  const found = []
  for (let i=0; i<1850; i++) { const x = k.roll.of(40,4270), y = k.roll.of(sky+42,h-86), r = k.roll.of(17,33); if (!free(x,y,r) || Math.abs(y-channel(x))<57 || Math.sin(x/90+y/63)<-.42) continue; const scene = scenes.findIndex(([left]) => x>left), right = scene ? scenes[scene-1][0] : 4300; if (x-scenes[scene][0]<r || right-x<r) continue; busy.push([x,y,r]); found.push([x,y,r,scene]) }
  for (const [x,y,r,scene] of found.toSorted((a,b) => a[1]-b[1])) { k.tone = here(x,y,-14); k.seed(Math.round(x*3+y*7)); life[scene](x,y,r) }
  await pause()

  // The clouds of gold: over every border between two scenes, and along both edges
  k.seed(44)
  const covered = (x, y, wide) => list.some(p => Math.abs(p.x-x)<wide*.5+p.r*.86 && y>p.y-p.r*1.250 && y<p.y+p.r*.62)
  for (const [left] of scenes.slice(0,-1)) for (let y=k.roll.of(286,330); y<h-90; y+=k.roll.of(117,181)) {
    const wide = k.roll.of(110,180), x = border(left,y)+k.roll.of(-14,14)
    if (covered(x,y,wide*1.100) || Math.abs(y-channel(x))<62) continue
    k.tone = here(x,y,-6)
    const side = k.roll()>.5 ? 1 : -1
    haze(k,x,y,[[0,0,wide,22],[side*wide*.24,-17,wide*.62,18],[-side*wide*.2,17,wide*.56,17]])
  }
  for (const [base,sign] of [[edgeHigh,1],[h-edgeHigh,-1]]) for (let x=70; x<4290; x+=k.roll.of(150,250)) {
    const wide = k.roll.of(170,280)
    k.tone = here(x,sign>0 ? 300 : h-150,20)
    haze(k,x,base,[[0,sign*4,wide,30],[k.roll.of(-40,40),sign*23,wide*.66,22],[k.roll.of(-60,60),sign*40,wide*.34,16]])
  }
  await pause()

  // The road
  const track = ways => { const path = new Path2D(); for (const points of ways) points.forEach(([x,y],i) => path[i ? 'lineTo' : 'moveTo'](x,y)); return path }
  const road = (ways, list) => { if (!ways.length) return; const path = track(ways); pen.save(); pen.lineCap = pen.lineJoin = 'round'; for (const [wide,tint,dash] of list) { pen.setLineDash(dash ?? []); pen.strokeStyle = k.color(tint); pen.lineWidth = wide; pen.stroke(path) } pen.restore() }
  const [sx,sy] = way[0][0], all = way.map((points,i) => i ? points : flow([[sx+176,sy+66],[sx+96,sy+58],[sx,sy]]))
  k.tone = 0
  road(all.slice(count),[[14,'ink'],[11.500,'paper'],[2.600,'ink',[.1,13]]])
  k.tone = 1
  road(all.slice(0,count),[[20,'cloud'],[16,'ink'],[13,'orange'],[4.600,'cloud',[.1,13]]])
  await pause()

  // The path determines the exact angle of each crossing.
  for (const [i,n] of [2,3,5,7,10,18].entries()) {
    const path = way[n]
    const distance = ([x,y]) => Math.abs(y-channel(x))
    const [x,y] = path.reduce((a,b) => distance(a)<distance(b) ? a : b)
    const [a,b] = path[0], [c,d] = path.at(-1)
    k.tone = here(x,y)
    k.at(x,y,1,() => {
      if (i===0) {
        for (let j=-3;j<=3;j++) k.form(oval(j*11,j%2*4,7,10),'stone')
      } else {
        for (let j=-6;j<=6;j++) k.form(box(j*10,-15,10,30),['','wood','wood','ice','stone','roof'][i],{line:1.2})
        for (const s of [-1,1]) {
          k.line(open([[ -66,s*15],[74,s*15]]),3,'ink')
          for (const u of [-61,65]) k.form(oval(u,s*15,4),'gold')
        }
      }
    },{turn:Math.atan2(d-b,c-a)})
    k.at(x-78,channel(x-78),.92,() => {
      k.form('M-21 -10L0 -3L21 -10L12 3H-12Z','wall')
      k.form('M-12 -7L2 -18L9 -6L0 -3Z','cloud')
    })
    lantern(k,x+67,y-32,1.35)
  }


  for (const p of list.toSorted((a,b) => a.y-b.y)) {
    k.tone = tone(p.id)
    k.seed(p.id+3)
    k.boxes.set(p.id,k.bounds(() => k.at(p.x,p.y,1,() => {
      if (p.top!==null) {
        const r = p.r
        const base = m.coast(dice(201+p.id),r,r*.28,{n:17,rough:.27})
        k.flat(base,p.top)
        k.dots(base,.13)
        for (const [x,y] of [[-r*.83,12],[r*.71,16]]) {
          m.rock(k,x,y,1,'stone')
          if (p.r>80) m.grass(k,x-16,y+1,1.3,'pine')
        }
      }
      k.at(0,0,[1,72,113,152,197,373,414,470,494].includes(p.id) ? 1.106 : 1,() => k.stand(p.id,() => p.draw(k)))
    })))
    await pause()
  }

  // The foreground is cut from a second piece of the scroll.
  for (const [i,p] of list.filter(p => p.r>80).entries()) {
    k.tone = tone(p.id)
    k.at(p.x,899,1,() => k.stand(p.id,() => {
      if (i%3===0) {
        k.form('M-99 0L-83 -36L-49 -27L-36 -76L8 -13L53 -33L99 0Z','brocade')
        k.flat('M-36 -76L-28 -29L6 -7Z','steel')
        if (i%6===0) fox(k,52,-32,1.1,-.09)
      } else if (i%3===1) {
        k.form('M-91 0L-33 -54H18L90 0Z','slate')
        for (let j=0;j<8;j++) k.line(open([[-32+j*7,-51],[-83+j*23,0]]),3,'brocade')
        k.form(oval(-5,-52,14),'gold')
        for (const angle of [0,2.1,4.2]) k.flat(oval(-5+7*Math.cos(angle),-52+7*Math.sin(angle),3),'ink')
      } else {
        k.form('M-95 0Q-73 -55 18 -59Q-55 -41 -60 0Z','ink')
        for (const [x,y] of [[-80,-42],[-41,-62],[11,-59],[44,-67]]) m.bush(k,x,y,1.3,i>12 ? 'pink' : 'brocade')
      }
    }))
  }

  // The beginning of the scroll with its name, and the silk along both edges
  k.tone = 1
  k.form(box(4304,30,340,h-60),'orange',{line:2.200})
  k.dots(box(4304,30,340,h-60),.1,'red')
  k.form(box(4344,edgeHigh+46,236,h-edgeHigh*2-92),'paper',{line:2})
  k.line(box(4352,edgeHigh+54,220,h-edgeHigh*2-108),1.200)
  k.write('NARUTO',4462,h*.27,60,{align:'center',most:198})
  k.write('SHIPPUDEN',4462,h*.27+44,34,{align:'center',most:198,tint:'red',space:2})
  compass(k,4462,h*.5,68,{star:'red',disc:'wall',north:t('N','N')})
  k.write(t('Bildrolle','Picture scroll'),4462,h*.7,34,{align:'center',most:196})
  k.write(words[0],4462,h*.7+32,19,{align:'center',most:196})
  k.form(`M4376 ${h*.7+78}L4398 ${h*.7+66}V${h*.7+73}H4548V${h*.7+83}H4398V${h*.7+90}Z`,'red',{line:1.700})
  for (const y of [0,h-edgeHigh]) {
    k.form(box(-6,y,w+12,edgeHigh),'brocade',{line:0})
    k.clip(box(0,y+5,w,edgeHigh-10),() => { const rows = []; for (let j=0; j<4; j++) for (let x=-20; x<w+40; x+=36) for (const r of [17,11.500,6]) rows.push(`M${x+(j%2)*18-r} ${y+16+j*10}A${r} ${r} 0 0 1 ${x+(j%2)*18+r} ${y+16+j*10}`); k.strokes(rows,1.300,'gold') })
    const line = y ? y : y+edgeHigh
    k.form(box(-6,line-3.500,w+12,7),'gold',{line:1.600})
  }
}

export function air({drift,here}) {
  for (let i=0;i<18;i++) {
    const x = 170+i*231
    drift('wave',x,channel(x),33,'#fff6d2',5+i%3,-33,-2,0,.8)
    if (i%2===0) drift('cloud',x,152,116,'#fff1c8',16,-90,1,0,.51)
  }
  for (let i=0;i<9;i++) {
    drift('rain',3404+i*21,210+i%4*106,47,'#d7eaff',2.4+i%3*.38,-49,173)
    drift('petal',131+i*35,297+i%3*125,14,'#de6480',7+i%4,-75,113,214)
  }
  const autumn = here.x>1260 && here.x<2810
  for (let i=0;i<8;i++) {
    const ink = autumn ? ['#d54920','#efa830'] : ['#508439','#e49421']
    drift(here.x<500 ? 'petal' : 'leaf',here.x+208-i*43,here.y-265+i%3*54,32+i%3*4,here.x<500 ? '#fc819a' : ink[i%2],6+i*.3,-156,210,-194)
  }
}
