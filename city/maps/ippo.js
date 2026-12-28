// The running route of Hajime no Ippo: at dawn through the town, past eighteen halls and
// training grounds, from the river bank up to the harbour in the sun. The town is invented.
// Before you draw it anew: read AGENTS.md in this folder and the plan in ippo.md.
import { TAU, between, box, dice, flow, oval } from './kit.js'
import { frame, pieces, reach, title, wash } from './paper.js'
import * as m from './motifs.js'

const size = [2200,1420], horizon = 262
export const fonts = {'League Gothic':'../rewind/league-gothic.woff2'}
export const look = {face:'"League Gothic", "Barlow Condensed", sans-serif', names:{accent:'#cf3a26', paper:'#fbeed6'}, hand:{paper:'#fbeed6', ink:'#24141a'}}
export const colors = {
  dawn:'#f8b57e', high:'#7db4d3', glow:'#ffdc82', ground:'#eeb98c', lot:'#fae5be', track:'#c8482f', leaf:'#8fb25c', pine:'#47806a', grass:'#b3c96a', wood:'#9a6540', sand:'#f7d693', water:'#6db6cc', deep:'#2f7089', red:'#cf3a2c', orange:'#ee8d3f', gold:'#f7bf3f',
  slate:'#5a6a86', teal:'#519c94', stone:'#c9beb2', wall:'#fdf0d3', cloud:'#fffaf0', steel:'#97a8b8', rock:'#b98a72', pink:'#f7aebb', night:'#3b3560', blue:'#3f6fa3', violet:'#a48bbd', iron:'#6f7787', ember:'#ff9a3a', mist:'#efe2d2', skin:'#e9b98a'
}
const open = points => Object.assign(points,{closed:false})
const {block,gable,car,streetlamp,tree,pine,bush,puffs,blossom} = m

// A hall for fights: a wide house with a roof, doors with light and a sign
function hall(k, x, y, w, h, {wall = 'wall', roof = 'red', shape = 'curve', doors = 4, high = .3} = {}) {
  k.at(x,y,1,() => {
    const top = w*high, d = {curve:`M${-w/2-6} ${-h}Q0 ${-h-top*2} ${w/2+6} ${-h}Z`, tri:`M${-w/2-8} ${-h}L0 ${-h-top}L${w/2+8} ${-h}Z`, flat:`M${-w/2-6} ${-h}L${-w/2+6} ${-h-top*.6}H${w/2-6}L${w/2+6} ${-h}Z`}[shape]
    k.form(`M${-w/2} 0V${-h}H${w/2}V0Z`,wall,{line:1.700}); k.dots(`M${w*.2} 0V${-h}H${w/2}V0Z`,.34)
    k.form(d,roof,{line:1.800}); k.shade(d,(u,v) => (u-.38)*.95)
    const wide = w*.86/doors; let light = ''
    for (let i=0; i<doors; i++) light += `M${-w*.43+wide*(i+.14)} 0V${-h*.46}h${wide*.72}V0Z`
    k.form(light,'gold',{line:1.300}); k.strokes(Array.from({length:doors},(_,i) => `M${-w*.43+wide*(i+.5)} 0V${-h*.46}`),1.200)
    k.form(box(-w/2-3,-h*.56,w+6,h*.09),'red',{line:1.200})
  })
}
const plate = (k, x, y, w, h, text, fill = 'red', size = h*.8) => { k.form(box(x-w/2,y-h,w,h),fill,{line:1.600}); k.write(text,x,y-h*.2,size,{align:'center',tint:'cloud',most:w*.9}) }
// A pair of gloves on their strings
const gloves = (k, x, y, s, fill = 'red') => k.at(x,y,s,() => { for (const side of [-1,1]) k.at(side*9,0,1,() => { k.strokes([`M0 -13L-9 -27`],1.500); k.form('M-6 -12H6L7 -4C13 -2 14 10 6 15C-2 19 -11 15 -11 6C-11 1 -9 -2 -6 -4Z',fill,{line:1.500}); k.shade('M-6 -12H6L7 -4C13 -2 14 10 6 15C-2 19 -11 15 -11 6C-11 1 -9 -2 -6 -4Z',(u,v) => (u+v-1)*.9); k.form('M-6.500 -13H6.500V-7H-6.500Z','cloud',{line:1.200}); k.strokes(['M-9 6C-7 0 -2 1 -1 5'],1.200) },{flip:side>0,turn:side*.16}) })
const runner = (k, x, y, s, fill = 'blue', flip) => k.at(x,y,s,() => { k.form('M-3 -15L-9 -9L-15 -10L-15.500 -7L-8 -5L0 -10L5 -5L3 3L6 4L9 -6L3 -14Z','night',{line:1.200}); k.form('M-4 -14C-4 -22 -1 -27 4 -28L8 -26C8 -21 6 -16 4 -12Z',fill,{line:1.300}); k.line(open([[4,-25],[10,-20],[14,-23]]),3.600,'ink'); k.line(open([[4,-25],[10,-20],[14,-23]]),2,fill); k.line(open([[2,-25],[-5,-22],[-7,-17]]),3.600,'ink'); k.line(open([[2,-25],[-5,-22],[-7,-17]]),2,fill); k.form(oval(8,-32,4.300),'skin',{line:1.300}); k.form('M3 -32Q3 -38 9 -37Q12 -36 11 -33Q6 -35 5 -30Z','ink',{line:0}) },{flip})
function belt(k, x, y, s) { k.at(x,y,s,() => { k.form('M-52 -9Q0 5 52 -9V7Q0 21 -52 7Z','red',{line:1.600}); k.form('M-19 -13H19L23 3L19 20H-19L-23 3Z','gold',{line:1.700}); k.shade('M-19 -13H19L23 3L19 20H-19L-23 3Z',u => u-.4); k.form(oval(0,3,10),'cloud',{line:1.300}); k.form('M0 -5L2.400 .5L8 1L3.800 4.700L5 10L0 7L-5 10L-3.800 4.700L-8 1L-2.400 .5Z','red',{line:1}); for (const px of [-37,37]) k.form(oval(px,5,7),'gold',{line:1.300}) }) }
// A ring, seen from a corner
function ring(k, x, y, s, {floor = 'cloud', skirt = 'blue'} = {}) {
  k.at(x,y,s,() => {
    const p = [[0,-28],[56,0],[0,28],[-56,0]]
    k.form('M-56 0L0 28V46L-56 18Z',skirt,{line:1.600}); k.form('M56 0L0 28V46L56 18Z',skirt,{line:1.600,dots:.42}); k.form(p,floor,{line:1.600}); k.form(oval(0,0,20,10),'red',{line:1.200})
    const rope = (a, b) => { for (const [lift,tint] of [[9,'red'],[17,'cloud'],[25,'blue']]) { k.line(open([[a[0],a[1]-lift],[b[0],b[1]-lift]]),3.400,'ink',true); k.line(open([[a[0],a[1]-lift],[b[0],b[1]-lift]]),1.800,tint,true) } }, post = ([a,b], tint) => { k.form(box(a-3,b-31,6,32),tint,{line:1.300}) }
    rope(p[3],p[0]); rope(p[0],p[1]); post(p[0],'cloud'); post(p[1],'red'); post(p[3],'blue'); rope(p[3],p[2]); rope(p[2],p[1]); post(p[2],'cloud')
  })
}
const beams = (k, x, y, list) => { for (const [turn,long,wide] of list) k.at(x,y,1,() => k.shade([[0,0],[-wide,-long],[wide,-long]],(u,v) => .12+v*.5,{tint:'gold'}),{turn}) }
const bang = (k, x, y, r, fill) => { const rays = []; for (let i=0; i<14; i++) { const a = i*TAU/14+.2; rays.push(`M${x+Math.cos(a)*r*.32} ${y+Math.sin(a)*r*.32}L${x+Math.cos(a)*r} ${y+Math.sin(a)*r}`) } k.strokes(rays,3.800); k.strokes(rays,2.200,fill); k.form(oval(x,y,r*.13),fill,{line:1}) }
const crowd = (k, x, y, w, n) => { for (let i=0; i<n; i++) { const px = x-w/2+w*(i+.5)/n+k.roll.of(-2,2), py = y+(i%2)*4; k.form(`M${px-4} ${py}V${py-7}Q${px} ${py-12} ${px+4} ${py-7}V${py}Z`,k.roll.pick(['blue','red','gold','teal','slate','cloud']),{line:1}); k.form(oval(px,py-13,3),'skin',{line:1}) } }
// A bird of prey with open wings
const bird = (k, x, y, s, fill = 'wood', flip) => k.at(x,y,s,() => { k.form('M0 -6C-10 -20 -26 -26 -46 -24C-40 -20 -40 -17 -34 -15C-36 -11 -30 -10 -26 -8C-24 -3 -14 0 -8 0L-5 12L0 16L5 12L8 0C14 0 24 -3 26 -8C30 -10 36 -11 34 -15C40 -17 40 -20 46 -24C26 -26 10 -20 0 -6Z',fill,{line:1.500}); k.shade('M0 -6C-10 -20 -26 -26 -46 -24C-40 -20 -40 -17 -34 -15C-36 -11 -30 -10 -26 -8C-24 -3 -14 0 -8 0L-5 12L0 16L5 12L8 0C14 0 24 -3 26 -8C30 -10 36 -11 34 -15C40 -17 40 -20 46 -24C26 -26 10 -20 0 -6Z',(u,v) => v*.8-.3); k.form('M-4 -5C-5 -13 3 -15 6 -10L11 -7L5 -5Z','cloud',{line:1.300}); k.flat(oval(3,-9,1),'ink') },{flip})

const places = [
  // The gym at the river
  {id:1, x:240, y:1116, top:'grass', draw(k, lot) {
    k.form('M-36 0V-84H92V0Z','wall',{line:1.800}); k.dots('M52 0V-84H92V0Z',.34); k.form('M-42 -84H98V-93H-42Z','slate',{line:1.500}); k.form('M-26 0V-44H34V0Z','gold',{line:1.500}); k.strokes(['M4 0V-44','M-26 -22H34'],1.500); k.strokes(['M-10 -44V-36','M20 -44V-36'],1.700); k.form('M-15 -36H-5V-14Q-10 -10 -15 -14Z M15 -36H25V-14Q20 -10 15 -14Z','red',{line:1.300})
    k.form(box(48,-40,26,40),'wood',{line:1.500}); k.flat(box(-24,-74,18,16)+box(2,-74,18,16)+box(52,-74,18,16),'ink'); plate(k,28,-96,92,26,'BOX-GYM'); k.strokes(['M-18 -116H-62'],3); gloves(k,-44,-88,1.050); blossom(k,-90,6,2.200); k.ground(() => k.clip(lot,() => { k.form('M-140 20C-90 10 -40 15 -10 24C30 33 70 28 140 16V70H-140Z','water',{line:1.600}); k.strokes(['M-84 27q7 -5 14 0t14 0','M44 36q7 -5 14 0t14 0','M-20 38q7 -5 14 0'],1.500,'cloud') }))
    k.form(box(-72,4,36,4),'wood',{line:1.200}); k.strokes(['M-68 8V14','M-40 8V14'],2); m.boat(k,72,34,1.150); runner(k,6,15,1)
  }},
  // A small hall with posters
  {id:9, x:566, y:1178, draw(k) {
    hall(k,0,2,150,56,{roof:'slate',shape:'flat',doors:4}); plate(k,0,-62,104,24,'HALL 1','blue'); for (const [x,fill] of [[-96,'gold'],[96,'orange']]) { k.form(box(x-14,-40,28,42),fill,{line:1.500}); k.form(oval(x,-26,6.500),'skin',{line:1.200}); k.form(`M${x-10} -4Q${x} -20 ${x+10} -4Z`,'red',{line:1.200}); k.strokes([`M${x-9} 2V10`,`M${x+9} 2V10`],2) } const lights = []; for (let i=0; i<13; i++) lights.push(oval(-72+i*12,-35,2.300)); k.form(lights.join(''),'cloud',{line:.8}); crowd(k,-6,24,120,12); streetlamp(k,-112,28,40); streetlamp(k,112,28,40,{flip:true})
  }},
  // The tournament hall
  {id:13, x:905, y:1112, draw(k) {
    hall(k,0,0,178,64,{roof:'teal',high:.22,doors:6}); k.form('M-52 -72H52V-124H-52Z','night',{line:1.700}); k.strokes(['M-42 -82H-26V-94H-42','M-42 -102H-26V-114H-42','M-26 -88H-12V-108H-26','M-12 -98H0','M42 -82H26V-94H42','M42 -102H26V-114H42','M26 -88H12V-108H26','M12 -98H0'],2.400,'gold'); k.form(oval(0,-98,5),'red',{line:1.300}); for (const x of [-98,-78,78,98]) { k.strokes([`M${x} 6V-58`],2.200); k.form(`M${x} -58H${x+15}V-20L${x+7.500} -26L${x} -20Z`,x%4 ? 'red' : 'gold',{line:1.300}) } crowd(k,0,22,150,14)
  }},
  // The final and its cup
  {id:29, x:1249, y:1156, draw(k) {
    beams(k,-60,-56,[[-.5,92,17]]); beams(k,60,-56,[[.5,92,17]]); hall(k,0,2,158,54,{roof:'red',shape:'flat',doors:5,high:.18}); k.at(0,-70,1,() => { k.form('M-16 0V-8H16V0Z M-5 -8V-20H5V-8Z','gold',{line:1.400}); for (const s of [-1,1]) k.line(open([[s*15,-54],[s*29,-52],[s*27,-36],[s*12,-30]]),4,'ink'); for (const s of [-1,1]) k.line(open([[s*15,-54],[s*29,-52],[s*27,-36],[s*12,-30]]),2.200,'gold'); k.form('M-19 -60H19C19 -36 13 -22 0 -20C-13 -22 -19 -36 -19 -60Z','gold',{line:1.700}); k.shade('M-19 -60H19C19 -36 13 -22 0 -20C-13 -22 -19 -36 -19 -60Z',u => u-.35) }); const bits = []; for (let i=0; i<26; i++) bits.push([k.roll.of(-100,100),k.roll.of(-142,-66),k.roll.pick(['red','blue','teal','orange','pink'])]); for (const [x,y,fill] of bits) k.form(`M${x} ${y}l5 2l-2 5l-5 -2Z`,fill,{line:.8}); crowd(k,0,24,140,13)
  }},
  // Training at the sea
  {id:35, x:1590, y:1113, top:'sand', draw(k, lot) {
    k.ground(() => k.clip(lot,() => { k.form('M-140 12C-70 25 -10 8 50 20C80 26 104 18 140 10V70H-140Z','water',{line:1.500}); k.strokes(['M-86 27q8 -6 16 0t16 0','M20 32q8 -6 16 0t16 0','M76 28q8 -6 16 0','M-30 36q8 -6 16 0'],1.600,'cloud') })); gable(k,-62,-4,64,42,{roof:'slate',beams:true,rows:2,cols:3,lit:[1,3]}); k.form('M-30 -4V-36H18V-4Z','wall',{line:1.500,dots:.2}); k.form('M-36 -34L-26 -48H14L24 -34Z','slate',{line:1.500}); k.form(box(-14,-26,18,22),'gold',{line:1.200}); for (const [x,y,s] of [[-108,0,1.600],[40,-6,1.500],[58,0,1.300]]) pine(k,x,y,s); m.palm(k,100,4,1.500)
    k.strokes(['M10 8L52 0'],1.500); for (const [x,y] of [[0,9],[-13,11]]) { k.form(oval(x,y,9,7),'ink',{line:0}); k.form(oval(x,y,3.800,3),'sand',{line:1}) } runner(k,60,8,1.050,'orange'); k.strokes(['M-84 14V-4'],2); k.form('M-102 0Q-84 -22 -66 0Z','red',{line:1.400}); k.form('M-93 0Q-90 -16 -84 -17Q-78 -16 -75 0Z','cloud',{line:1.100})
  }},
  // Many steps to class A
  {id:43, x:1942, y:1160, draw(k) {
    for (let i=0; i<5; i++) k.form(box(-104+i*9,16-i*8,208-i*18,9),i%2 ? 'stone' : 'wall',{line:1.400}); k.form('M-66 -16V-70H66V-16Z','wall',{line:1.700}); k.dots('M30 -16V-70H66V-16Z',.34); k.form('M-76 -70L0 -108L76 -70Z','orange',{line:1.800}); k.dots('M0 -108L76 -70H14Z',.4); k.form(oval(0,-84,12),'cloud',{line:1.400}); k.write('A',0,-76,22,{align:'center'}); k.flat('M-10 -16V-52H10V-16Z','ink'); for (const x of [-54,-34,-16,16,34,54]) m.pillar(k,x,-18,9,46,{fill:'cloud'}); for (const x of [-92,92]) { m.pillar(k,x,10,13,34,{fill:'stone'}); k.form(oval(x,-34,8),'gold',{line:1.400}) } runner(k,-34,14,.9,'red'); tree(k,-114,24,1.150); tree(k,114,24,1.150)
  }},
  // The arena with the belt
  {id:51, x:1938, y:792, draw(k) {
    beams(k,-70,-44,[[-.35,110,20]]); beams(k,70,-44,[[.35,110,20]]); m.arena(k,0,4,190,54,{wall:'wall',floor:'red',arches:11,rows:2}); k.strokes(['M-44 -70V-112','M44 -70V-112'],3); belt(k,0,-116,1.120); crowd(k,-70,38,44,4); crowd(k,72,38,44,4)
  }},
  // Back on your feet
  {id:59, x:1604, y:812, top:'grass', draw(k) {
    block(k,-22,0,120,74,{rows:3,cols:6,wall:'wall',cap:'teal',lit:[2,9,10]}); k.form(box(-42,-106,40,28),'cloud',{line:1.600}); k.form('M-26 -102H-18V-96H-12V-88H-18V-82H-26V-88H-32V-96H-26Z','teal',{line:1.200}); k.form('M-40 0V-26H-2V0Z','gold',{line:1.400}); k.strokes(['M-21 0V-26'],1.500); k.form('M-46 -26H4L-2 -34H-40Z','teal',{line:1.400}); tree(k,58,2,1.700); k.form(box(66,6,40,4),'wood',{line:1.200}); k.strokes(['M70 10V18','M102 10V18'],2)
    k.at(88,2,1.200,() => k.strokes(['M-8 5L-2 -34','M-13 -30L6 -35','M-7 -14L2 -16','M4 5L8 -34'],2.600,'wood')); runner(k,-56,28,1.200,'red',true); k.loose(() => k.strokes(['M-26 24h14','M-22 30h16','M-28 18h10'],1.500)); bush(k,-96,6,1.400); bush(k,-104,22,1.200)
  }},
  // Fireworks over the stadium
  {id:69, x:1244, y:764, draw(k) {
    k.at(0,-9,1,() => {
    bang(k,-66,-112,31,'gold'); bang(k,60,-122,36,'red'); bang(k,2,-150,24,'pink'); bang(k,-108,-74,18,'blue'); bang(k,110,-76,20,'orange'); const wall = 'M-112 -10C-112 -50 112 -50 112 -10V22C70 52 -70 52 -112 22Z'; k.form(wall,'violet',{line:1.800}); k.shade(wall,u => (u-.4)); k.form(oval(0,-10,112,32),'wall',{line:1.700}); k.form(oval(0,-8,84,22),'night',{line:1.400}); k.shade(oval(0,-8,84,22),(u,v) => .7-Math.hypot(u-.5,v-.5)*1.500,{tint:'gold'}); ring(k,0,-14,.52); const arches = []; for (let i=0; i<11; i++) { const a = (i+.5)/11*Math.PI, x = -Math.cos(a)*112, y = Math.sin(a)*30; arches.push(`M${x-5} ${y+18}V${y+4}A5 5 0 0 1 ${x+5} ${y+4}V${y+18}Z`) } k.form(arches.join(''),'gold',{line:1})
    })
  }},
  // Somebody comes home
  {id:76, x:916, y:798, top:'stone', draw(k) {
    k.form('M-112 2V-34Q-30 -58 52 -34V2Z','wall',{line:1.800}); k.form('M-104 -2V-27Q-30 -46 44 -27V-2Z','blue',{line:1.300}); k.strokes(['M-84 -2V-32','M-62 -2V-36','M-40 -2V-38','M-18 -2V-38','M4 -2V-36','M24 -2V-32'],1.500,'cloud'); k.form('M-120 -34Q-30 -68 60 -34L56 -28Q-30 -58 -116 -28Z','slate',{line:1.500}); k.form('M76 2L80 -84H94L98 2Z','wall',{line:1.700}); k.dots('M88 2V-84H94L98 2Z',.42); k.form('M66 -84L72 -106H102L108 -84Z','teal',{line:1.600}); k.form('M68 -106H106V-112H68Z','slate',{line:1.300}); k.strokes(['M87 -112V-128'],2)
    k.at(-34,-112,1.350,() => { k.form('M-58 6C-62 0 -56 -5 -46 -6L30 -8C46 -8 58 -4 62 2C56 7 44 8 32 8H-40Z','cloud',{line:1.700}); k.dots('M-52 4L60 3C54 7 44 8 32 8H-40Z',.4); k.form('M-56 -4L-66 -26H-54L-38 -6Z','red',{line:1.400}); k.form('M8 3L-22 28H-10L26 4Z','steel',{line:1.500}); k.form('M4 -7L-12 -22H-3L20 -8Z','steel',{line:1.300}); k.flat([-32,-22,-12,-2,8,18,28].map(x => oval(x,-2,1.900)).join('')+'M46 -5L55 -1H44Z','ink') },{turn:.1}); k.loose(() => k.strokes(['M-128 -132H-156','M-120 -118H-140'],1.600)); k.ground(() => { for (let i=0; i<6; i++) k.form(box(-100+i*36,20,20,4),'cloud',{line:1}) }); car(k,26,20,1,{fill:'gold'})
  }},
  // The ring is yours, now keep it
  {id:80, x:566, y:760, draw(k) {
    beams(k,-74,-84,[[2.560,104,24]]); beams(k,74,-84,[[-2.560,104,24]]); for (const x of [-88,88]) { k.strokes([`M${x} 18V-84`],3.600); k.form(box(x-12,-98,24,15),'iron',{line:1.500}); k.form(oval(x,-90,5),'glow',{line:1.200}) } k.line(open([[-88,-84],[88,-84]]),4,'ink',true); ring(k,0,-15,1.300); const shield = 'M-24 -128Q0 -138 24 -128V-104Q22 -84 0 -72Q-22 -84 -24 -104Z'; k.form(shield,'red',{line:1.800}); k.shade(shield,u => u-.4); k.form('M0 -124L5 -112L18 -111L8 -103L11 -90L0 -97L-11 -90L-8 -103L-18 -111L-5 -112Z','gold',{line:1.300})
  }},
  // The sports ground of the school
  {id:87, x:236, y:782, top:'grass', draw(k) {
    k.form('M-104 -14V-62H72V-14Z','wall',{line:1.700}); k.dots('M36 -14V-62H72V-14Z',.34); k.flat(Array.from({length:14},(_,i) => box(-98+(i%7)*24,-56+Math.floor(i/7)*21,16,12)).join(''),'ink'); k.form('M-30 -62V-92H-2V-62Z','wall',{line:1.500}); k.form('M-35 -92L-16 -107L3 -92Z','red',{line:1.500}); k.form(oval(-16,-78,9),'cloud',{line:1.400}); k.strokes(['M-16 -78V-84','M-16 -78H-11'],1.300); k.form('M-110 -62H78V-68H-110Z','slate',{line:1.300}); k.ground(() => { k.form(oval(-6,16,106,24),'track',{line:1.700}); k.line(oval(-6,16,94,19.500),1.300,'cloud'); k.form(oval(-6,16,80,15),'grass',{line:1.400}) }); k.strokes(['M30 -4V-32H62V-4','M30 -32L36 -26V-6'],2,'cloud'); runner(k,-60,30,1.050,'gold'); runner(k,-24,36,1.050,'blue'); blossom(k,98,-2,2); m.banner(k,94,40,1.500,{fill:'orange'})
  }},
  // A hawk over the dome
  {id:91, x:357, y:483, draw(k) {
    k.form(oval(6,-96,46),'glow',{line:1.600}); k.shade(oval(6,-96,46),(u,v) => v-.45,{tint:'orange'}); bird(k,6,-96,1.250,'night'); const dome = 'M-108 -8C-104 -66 104 -66 108 -8Z'; k.form('M-108 14V-10H108V14Z','wall',{line:1.700}); k.dots('M54 14V-10H108V14Z',.34); k.form(dome,'steel',{line:1.900}); k.shade(dome,(u,v) => u*.7-.24); k.strokes(['M-70 -8Q-60 -40 -30 -51','M-32 -8Q-28 -40 -10 -52','M70 -8Q60 -40 30 -51','M32 -8Q28 -40 10 -52','M0 -8V-52'],1.400); k.form(Array.from({length:11},(_,i) => box(-98+i*18.500,-4,11,18)).join(''),'gold',{line:1.100}); crowd(k,0,32,150,13)
  }},
  // Up to the mountain
  {id:102, x:724, y:451, top:'grass', draw(k) {
    m.peak(k,-34,4,170,132,{fill:'rock',snow:.24}); m.peak(k,66,6,120,88,{fill:'rock',snow:.16}); for (let i=0; i<8; i++) k.form(box(-22+i*2.200,26-i*8,44-i*4.400,8.500),i%2 ? 'stone' : 'wall',{line:1.200}); m.gate(k,0,-36,1.500); m.hut(k,58,6,2,{roof:'straw'}); for (const [x,y,s] of [[-100,12,1.500],[-80,22,1.700],[100,16,1.500],[-58,16,1.200]]) pine(k,x,y,s); runner(k,-44,30,1.050,'red'); m.rock(k,34,28,1.300); m.rock(k,-30,8,.9)
  }},
  // Noodles after the fight
  {id:105, x:1076, y:448, draw(k) {
    k.form('M-62 6V-34H62V6Z','wood',{line:1.700}); k.form('M-54 -34V-66H54V-34Z','gold',{line:1.400}); crowd(k,0,-30,56,3); k.form('M-74 -64L-60 -88H60L74 -64Z','red',{line:1.800}); k.dots('M20 -88H60L74 -64H28Z',.4); for (let i=0; i<6; i++) k.form(`M${-60+i*20} -64h20v18l-10 -5l-10 5Z`,i%2 ? 'cloud' : 'red',{line:1.200}); k.strokes(['M-62 -14H62'],1.500); for (const x of [-34,2,38]) { k.form(`M${x-10} -36H${x+10}Q${x+8} -24 ${x} -24Q${x-8} -24 ${x-10} -36Z`,'cloud',{line:1.300}); m.steam(k,x,-39,.75) }
    for (const x of [-86,86]) { k.strokes([`M${x} -68V-58`],1.500); k.form(oval(x,-44,12,15),'red',{line:1.500}); k.strokes([`M${x-10} -50H${x+10}`,`M${x-11} -42H${x+11}`,`M${x-9} -34H${x+9}`],1.100); k.form(box(x-5,-61,10,4),'ink',{line:0}); k.form(box(x-5,-31,10,4),'ink',{line:0}) }
    k.at(0,-90,1.300,() => { k.form('M-24 0C-30 -14 -20 -22 -12 -22C-12 -32 -2 -32 0 -24C2 -32 12 -32 12 -22C20 -22 30 -14 24 0Z','leaf',{line:1.600}); k.shade('M-24 0C-30 -14 -20 -22 -12 -22C-12 -32 -2 -32 0 -24C2 -32 12 -32 12 -22C20 -22 30 -14 24 0Z',(u,v) => v*.6-.12); for (const x of [-6.500,6.500]) { k.form(oval(x,-23,4),'cloud',{line:1.200}); k.flat(oval(x,-23,1.800),'ink') } k.strokes(['M-14 -10Q0 -4 14 -10'],1.700) }); for (const x of [-40,-8,26]) { k.form(oval(x,14,9,3.500),'red',{line:1.200}); k.strokes([`M${x} 17V28`],2.400) }
  }},
  // Round and round
  {id:109, x:1412, y:492, draw(k) {
    m.wheel(k,-72,10,40,'teal'); const loop = open(flow([[-30,20],[4,-10],[30,-66],[62,-102],[96,-80],[94,-40],[62,-22],[36,-44],[14,-86],[-14,-104],[-34,-84],[-24,-52],[6,-36],[52,-4],[116,18]])), posts = []; for (const [x,y] of [[-20,-56],[16,-86],[56,-104],[92,-66],[60,-20],[20,-46],[88,6]]) posts.push(`M${x} 24V${y}`,`M${x+9} 24L${x} ${between(24,y,.6)}`); k.strokes(posts,1.500,'iron'); k.line(loop,9,'ink',true); k.line(loop,6,'red',true); k.line(loop,1.600,'cloud',true); for (const [x,y,turn] of [[34,-46,1.050],[45,-28,.7],[60,-22,.1]]) k.at(x,y-6,1,() => { k.form('M-9 0H9V-9H5V-5H-6V-11H-9Z','gold',{line:1.300}) },{turn}); m.tent(k,26,30,1.500,'orange'); crowd(k,-60,32,60,5)
  }},
  // Two birds, two towers
  {id:116, x:1738, y:452, draw(k) {
    for (const [x,h,fill,own] of [[-54,104,'blue','wood'],[54,118,'red','cloud']]) { const d = `M${x-22} 10V${-h}H${x+22}V10Z`; k.form(d,fill,{line:1.800}); k.shade(d,u => (u-.42)*1.100); k.form(Array.from({length:18},(_,i) => box(x-15+(i%3)*11.500,-h+9+Math.floor(i/3)*15.500,7,8)).join(''),'glow',{line:.9}); k.form(box(x-26,-h-6,52,7),'stone',{line:1.500}); bird(k,x,-h-20,.92,own,x>0) } k.strokes(['M-14 -92L14 -72','M14 -92L-14 -72'],4.500); k.strokes(['M-14 -92L14 -72','M14 -92L-14 -72'],2.400,'gold'); hall(k,0,16,58,30,{roof:'gold',shape:'tri',doors:2}); crowd(k,0,34,120,10)
  }},
  // The iron fist at the harbour
  {id:123, x:2027, y:459, top:'stone', draw(k) {
    for (const [x,h] of [[-96,92],[-70,112]]) { const d = `M${x-9} 6L${x-6} ${-h}H${x+6}L${x+9} 6Z`; k.form(d,'rock',{line:1.600}); k.dots(`M${x+1} 6V${-h}H${x+6}L${x+9} 6Z`,.42); k.form(box(x-8,-h-4,16,6),'cloud',{line:1.200}); for (let i=0; i<3; i++) { const s = puffs(x+8+i*13,-h-14-i*15,12+i*4,8+i*2,7,k.roll); k.form(s,'cloud',{line:1.200}); k.shade(s,(u,v) => v*.6) } } hall(k,-72,10,76,42,{roof:'iron',shape:'flat',doors:3,wall:'rock'}); m.crane(k,92,10,2.300,{fill:'gold'}); k.form(box(56,14,30,12),'blue',{line:1.300}); k.form(box(66,2,30,12),'orange',{line:1.300}); k.form(box(88,14,28,12),'teal',{line:1.300})
    k.form('M-26 28V8H46V28Z','wall',{line:1.700}); k.form('M-18 8V-4H38V8Z','wall',{line:1.500}); k.form('M-6 -4V-44H28V-4Z','iron',{line:1.700}); k.shade('M-6 -4V-44H28V-4Z',u => u-.3); const fist = 'M-18 -44C-26 -62 -22 -86 -8 -92H32C42 -86 44 -62 34 -44Z'; k.form(fist,'steel',{line:2}); k.shade(fist,(u,v) => u*.7+v*.3-.35); for (let i=0; i<4; i++) k.form(`M${-14+i*13} -74V-90Q${-14+i*13} -97 ${-7.500+i*13} -97Q${-1+i*13} -97 ${-1+i*13} -90V-74Q${-7.500+i*13} -68 ${-14+i*13} -74Z`,'steel',{line:1.600}); k.form('M-22 -66C-16 -74 4 -72 16 -66C18 -56 8 -54 -4 -56C-14 -56 -22 -58 -22 -66Z','steel',{line:1.600}); k.form(box(-10,-50,42,9),'gold',{line:1.500})
  }}
]
const radius = 124, edge = 46
const streets = [
  [[420,650],[700,626],[1010,650],[1400,628],[1780,650],[2160,632]],[[430,950],[740,936],[1080,962],[1420,938],[1760,956]],[[600,1330],[900,1312],[1120,1336],[1320,1318]],
  [[398,650],[404,800],[420,960]],[[732,626],[742,800],[734,940],[730,1130],[748,1322]],[[1072,646],[1084,800],[1078,960],[1072,1130],[1086,1334]],[[1424,630],[1430,800],[1420,940],[1424,1080],[1412,1200]],[[1772,650],[1768,800],[1764,956]],[[560,626],[564,560]],[[906,640],[912,560]],[[1246,636],[1244,540]],[[1580,636],[1574,560]]
]
const river = [[-30,980],[90,1010],[190,985],[330,1000],[392,1080],[384,1200],[430,1300],[520,1380],[560,1470]], shore = [[1330,1450],[1370,1350],[1460,1290],[1560,1262],[1700,1262],[1820,1300],[1940,1322],[2080,1308],[2230,1270]]
export function plan(arcs) {
  const list = arcs.map(({id}) => places.find(p => p.id===id)).filter(Boolean).map(p => ({r:radius,foot:edge+22,...p}))
  const via = {51:[[2098,1190],[2110,1010]],91:[[112,800],[104,640]]}
  return {size, folds:[6,2], zoom:1, places:list, via}
}

export async function draw(k, sheet) {
  const {places:list, tone, way, count, pause, t, words} = sheet, {pen, roll} = k, [w,h] = size
  const any = list.some(p => tone(p.id)>0), known = reach(sheet,135), here = (x, y, more) => any && known(x,y,more) ? 1 : 0
  const lot = p => m.coast(dice(p.id+500),radius,edge,{n:12,rough:.05})
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  k.clip(box(0,horizon-40,w,h),() => wash(k,sheet,'ground',{shape:p => m.shifted(lot(p),p.x,p.y+8)}))
  // Three times of day along the same road. Keep the unvisited blocks on paper.
  for (const [region,fill] of [
    ['M0 1420V887Q534 899 951 1420Z','high'],
    ['M0 185H2200V602Q1672 695 1227 579Q414 435 0 266Z','violet'],
    ['M903 208H2200V597Q1712 652 903 208Z','night']
  ]) k.clip(region,() => wash(k,sheet,fill,{shape:p => m.shifted(lot(p),p.x,p.y+8)}))
  // The sky at dawn
  k.tone = any ? 1 : 0
  const sky = [...flow([[-10,horizon+13],[560,horizon+12],[1300,horizon+13],[2210,horizon+12]]),[2210,-10],[-10,-10]]
  k.form(sky,'dawn',{line:0})
  k.shade(sky,(u,v) => .95-v*1.900,{tint:'high'})
  k.shade(sky,(u,v,x) => (v-.45)*1.300+(Math.abs(x-1960)<520 ? .3-Math.abs(x-1960)/1700 : 0),{tint:'glow'})
  k.clip(sky,() => { const rays = []; for (let i=0; i<30; i++) { const a = Math.PI+i/29*Math.PI; rays.push(`M${1960+Math.cos(a)*132} ${horizon+Math.sin(a)*132}L${1960+Math.cos(a)*(i%2 ? 250 : 330)} ${horizon+Math.sin(a)*(i%2 ? 250 : 330)}`) } k.strokes(rays,7,'gold') })
  k.clip(sky,() => { k.form(oval(1960,horizon+10,118),'cloud',{line:2}); k.shade(oval(1960,horizon+10,118),(u,v) => v*1.300-.1,{tint:'orange'}) })
  k.line(open([[-10,horizon+13],[2210,horizon+13]]),1.800)
  k.seed(4)
  for (const [x,y,cw,ch] of [[700,96,190,40],[1430,120,210,42],[1010,74,130,26],[1680,72,150,30],[2120,96,120,26]]) m.cloud(k,x,y,cw,ch)
  m.peak(k,1140,horizon+12,560,190,{fill:'violet',snow:.36})
  for (const [x,pw,ph] of [[60,230,40],[250,190,24],[430,200,34],[610,250,88],[800,220,66],[1450,260,84],[1660,220,58]]) m.peak(k,x,horizon+14,pw,ph,{fill:'violet',snow:0,side:.34})
  await pause()

  k.tone = tone(123)
  k.shade(sky,(u,v) => Math.max(0,u*1.6-v*.5-.38),{tint:'night'})
  for (let j=0;j<39;j++) {
    const x = 58+j*55
    k.tone = here(x,357,70)
    const light = x>1160
    block(k,x,300+j%2*13,54,34+(j*71)%64,{
      wall:light ? 'night' : 'slate',cap:'iron',rows:4,cols:5,light:'gold',lit:light ? [2,3,7,10,16,18] : []
    })
    if (j%4===0) {
      k.form(box(x-10,248-(j*71)%64,23,21),'stone')
      k.form(oval(x+1,248-(j*71)%64,12,4),'steel')
    }
  }
  await pause()


  // The river and the sea
  const line = flow(river), roads = streets.map(points => flow(points))
  // Bands over the land: known parts have their colour, the others are white paper.
  const bands = (lines, wide, edge, fill) => {
    const parts = lines.flatMap(points => pieces(points,(x,y) => here(x,y,20)))
    for (const step of [0,1]) for (const {on,points} of parts) { k.tone = on ? 1 : 0; k.line(open(points),step ? wide : wide+edge*2,step ? on ? fill : 'paper' : 'ink',true) }
  }
  bands(roads,13,1.200,'lot')
  bands([line],51,2,'water')
  k.seed(9)
  for (let i=10; i<line.length; i+=13) { const [x,y] = line[i]; k.tone = here(x,y,20); m.ripples(k,x+roll.of(-11,11),y,.6,k.tone ? 'cloud' : 'ink') }
  const beach = flow(shore), sea = [...beach,[2230,1500],[1300,1500]]
  k.tone = here(1590,1200,40)
  k.form([...beach.map(([x,y]) => [x,y-26]),[2230,1500],[1280,1500]],'sand',{line:1.600})
  k.form(sea,'water',{line:2})
  k.clip(sea,() => { for (const far of [11,24]) k.line(open(beach.map(([x,y]) => [x+4,y+far])),1.600,'cloud') })
  for (const [x,y,s] of [[1470,1350,1.300],[1640,1330,1.200],[1760,1366,1.300],[2110,1352,1.100],[1560,1376,1.100]]) m.ripples(k,x,y,s,k.tone ? 'cloud' : 'ink')
  m.ship(k,1905,1382,.62,{hull:'blue',flag:'red'})
  await pause()

  // Blocks with houses fill the town.
  const busy = [...list.map(p => [p.x,p.y-26,radius+14]),...list.map(p => [p.x,p.y+82,70])]
  line.forEach((p,i) => { if (i%8===0) busy.push([...p,36]) })
  for (const points of roads) points.forEach((p,i) => { if (i%2===0) busy.push([...p,11]) })
  busy.push([way[0][0][0]-128,way[0][0][1]+78,44])
  for (const points of way) points.forEach((p,i) => { if (i%4===0) busy.push([...p,24]) })
  const free = (x, y, r) => y-r*.7>horizon+16 && !busy.some(([a,b,c]) => Math.hypot(a-x,(b-y)*1.150)<c+r) && !(x>1290 && y+r>1236), found = []
  k.seed(18)
  for (let i=0; i<3100 && found.length<64; i++) {
    const x = roll.of(66,w-66), y = roll.of(horizon+40,h-62), r = roll.of(26,62)
    if (!free(x,y,r)) continue
    busy.push([x,y,r-4])
    found.push([x,y,r,roll()])
  }
  const roofs = ['red','slate','teal','orange','slate','red']
  for (const [x,y,r,kind] of found.toSorted((a,b) => a[1]-b[1])) {
    k.tone = here(x,y,-22)
    k.seed(Math.round(x*3+y*5))
    if (kind<.72) {
      k.form([[x-r,y-r*.42],[x+r*.86,y-r*.5],[x+r,y+r*.44],[x-r*.9,y+r*.5]],'lot',{line:1.200})
      const list = []
      for (let row=0; row<(r>40 ? 2 : 1); row++) for (let px=-r*.66; px<r*.6; px+=k.roll.of(21,28)) list.push([x+px+(row ? 4 : 0),y-r*.12+row*r*.42])
      for (const [a,b] of list) {
        const what = k.roll()
        if (what<.56) m.house(k,a-7,b+7,k.roll.of(.86,1.050),{roof:k.roll.pick(roofs),tall:k.roll()>.6 ? 5 : 0})
        else if (what<.8) block(k,a,b+7,21,k.roll.of(24,44),{rows:3,cols:2,wall:k.roll.pick(['wall','stone','cloud','pink']),cap:'slate',lit:[Math.floor(k.roll()*6)]})
        else if (what<.92) tree(k,a,b+7,k.roll.of(1,1.250))
        else gable(k,a,b+7,21,17,{roof:k.roll.pick(roofs),rows:1,cols:2,lit:[0]})
      }
      if (r>46 && k.roll()>.4) k.strokes([`M${x-r*.96} ${y+r*.46}V${y+r*.46-34}`,`M${x-r*.96-7} ${y+r*.46-29}h14`],1.600)
    } else if (kind<.9) {
      k.form(m.shifted(m.coast(k.roll,r*.96,r*.52,{n:10,rough:.07}),x,y),'grass',{line:1.200})
      for (const [a,b,s] of Array.from({length:Math.round(r/9)},() => [k.roll.of(-.62,.62),k.roll.of(-.6,.55),k.roll.of(1,1.350)]).toSorted((a,b) => a[1]-b[1])) k.roll()<.7 ? tree(k,x+a*r,y+b*r*.5+5,s) : k.roll()<.5 ? blossom(k,x+a*r,y+b*r*.5+5,s*.9) : bush(k,x+a*r,y+b*r*.5+4,s)
    } else {
      k.form([[x-r,y-r*.42],[x+r*.86,y-r*.5],[x+r,y+r*.44],[x-r*.9,y+r*.5]],'stone',{line:1.200})
      for (let i=0; i<Math.round(r/13); i++) car(k,x-r*.55+(i%3)*r*.55,y-r*.05+Math.floor(i/3)*r*.34,.72,{fill:k.roll.pick(['red','blue','cloud','gold','teal']),flip:k.roll()>.5})
    }
  }
  await pause()

  for (const [x,y,fill,flip] of [[560,633,'blue'],[836,637,'red',true],[1190,638,'gold'],[1660,642,'teal'],[2010,642,'cloud',true],[584,942,'gold',true],[930,950,'cloud'],[1250,950,'red'],[1590,946,'blue',true],[1010,1325,'teal'],[806,1318,'red',true]]) { k.tone = here(x,y,0); car(k,x,y+5,.8,{fill,flip}) }

  // Side streets, terraced shops, the railway cutting through their backyards.
  for (const [x,y,n] of [[420,825,1],[453,1123,1],[713,1118,1],[1071,1130,1],[1424,1074,1],[1776,782,1],[84,428,3],[409,973,11],[1112,969,10],[1634,990,6],[885,467,2],[1565,448,1],[1221,437,1]]) {
    for (let j=0;j<n;j++) {
      const px = x+j*54
      k.tone = here(px,y)
      k.at(px,y,1,() => {
        const night = y<590, wall = night ? 'night' : j%3 ? 'wall' : 'stone'
        const high = n>3 ? 36+j%3*7 : 67+j*11
        k.flat([[0,0],[34,-3],[72,27],[45,31]],'slate',.44)
        block(k,0,0,46,high,{wall,cap:night ? 'slate' : 'teal',rows:3,cols:4,lit:night ? [0,2,6,9,10] : []})
        if (j%3===0) {
          k.form(box(-24,-21,48,14),'red')
          for (let a=-19;a<24;a+=12) k.flat(box(a,-20,5,12),'wall')
        }
        if (j===4 || n===1) streetlamp(k,-27,5,54)
      })
    }
  }
  for (let x=380;x<2150;x+=88) {
    k.tone = here(x,629,12)
    k.at(x,650,1,() => {
      k.form('M0 0V-56H88V0H77Q54 -77 11 0Z','slate')
      k.form(box(0,-58,88,10),'iron')
      k.strokes(['M5 -57V-70M43 -57V-70M0 -68H88'],2)
    })
  }
  for (let i=0;i<4;i++) {
    const x = 1373+i*119
    k.tone = here(x,622)
    k.at(x,596,1,() => {
      k.form('M0 0V-18Q0 -32 14 -32H98Q115 -32 115 -15V0Z','wall')
      k.flat(box(0,-8,115,6),'teal')
      for (let a=9;a<108;a+=16) k.form(box(a,-26,11,14),'gold',{line:1.2})
    })
  }
  await pause()


  // The route is a running track with its lanes.
  const lay = (points, on) => {
    const d = new Path2D(); points.forEach(([x,y],i) => d[i ? 'lineTo' : 'moveTo'](x,y))
    pen.save()
    pen.lineCap = pen.lineJoin = 'round'
    for (const [wide,tint,dash] of on ? [[39,'cloud'],[35,'ink'],[31,'track'],[19.500,'cloud'],[16.500,'track'],[2.200,'cloud']] : [[34,'paper'],[30,'ink'],[27.500,'paper'],[15,'ink'],[13.200,'paper'],[1.200,'ink',[7,9]]]) { pen.setLineDash(dash ?? []); pen.strokeStyle = k.color(tint); pen.lineWidth = wide; pen.stroke(d) }
    pen.restore()
  }
  const [sx,sy] = way[0][0], all = way.map((points,i) => i ? points : [[sx-150,sy+58],[sx-70,sy+34],[sx,sy]])
  k.tone = 0
  all.forEach((points,i) => { if (i>=count) lay(points,false) })
  k.tone = 1
  const run = all.slice(0,count).flat()
  if (run.length) lay(run,true)
  // The start
  k.tone = any ? 1 : 0
  k.at(sx-104,sy+45,1,() => { for (let i=0; i<6; i++) for (let j=0; j<2; j++) k.flat(box(-6+j*6,-16+i*5.400,6,5.400),(i+j)%2 ? 'ink' : 'cloud') },{turn:-.3})
  k.write(t('Start','Start'),sx-132,sy+94,26,{tint:'ink',edge:any ? 'ground' : 'paper'})
  await pause()

  for (const p of list.toSorted((a,b) => a.y-b.y)) {
    k.tone = tone(p.id)
    k.seed(p.id+3)
    const big = [1,29,51,69,91,116].includes(p.id)
    const ground = lot(p), [left,top,right] = k.bounds(() => k.at(p.x,p.y+5,1,() => {
      const block = [[-131,2],[-107,-32],[76,-41],[130,-6],[109,39],[-82,34]]
      k.flat(block,p.top ?? 'lot')
      k.line(open(block.slice(2)),2,'stone')
      k.dots([[-86,6],[90,-12],[131,30],[7,32]],.42)
      k.at(0,-4,big ? 1.15 : .88,() => k.stand(p.id,() => p.draw(k,m.shifted(ground,0,4))))
    }))
    const km = list.indexOf(p)+1, side = km%2 ? -1 : 1
    k.at(p.x,p.y+48,1,() => k.stand(p.id,() => spectators(k,km,side),{late:true}))
    // The names begin below the signs with the kilometres.
    k.boxes.set(p.id,[left,top,right,p.y+edge+22+18])
    await pause()
  }
  // How many kilometres it has been
  for (const [i,p] of list.entries()) {
    const [x,y] = way[i].at(-1), on = tone(p.id)>0
    k.tone = on ? 1 : 0
    k.form(`M${x-29} ${y-15}H${x+29}V${y+15}H${x-29}Z`,on ? 'cloud' : 'paper',{line:2.200})
    k.write(`km ${i+1}`,x,y+9.500,27,{align:'center',tint:on ? 'red' : 'ink'})
  }
  k.tone = 1
  k.tone = tone(1)
  bridge(k)
  k.tone = 1
  title(k,322,142,350,'Hajime no Ippo',words,{size:58,fill:'red',above:t('Laufstrecke','Running route')})
  frame(k,w,h)
}

function spectators(k,n,side) {
  const count = n+1
  for (let j=0;j<count;j++) {
    const x = side*(35+j%8*13), y = j<8 ? 0 : j<16 ? -24 : -46
    k.at(x,y,1,() => {
      const color = ['blue','cloud','red','gold','teal'][(j+n)%5]
      k.form('M-6 0L-5 -14L-12 -22L-7 -26L0 -16L9 -28L12 -24L5 -12L7 0Z',color,{line:1.6})
      k.form(oval(0,-21,5),'skin',{line:1.4})
      k.flat('M-6 -21A6 6 0 0 1 6 -21Z','ink')
    })
  }
  if (n%4===1) k.at(-side*89,0,1,() => {
    k.form('M-23 -17L-16 -12H13L16 -23L24 -15L34 -10L16 -4L13 5H8L5 -4H-7L-11 5H-16L-14 -7Z','wood')
  })
}

function bridge(k) {
  k.at(41,1371,1,() => {
    k.form(box(0,-12,560,31),'ink')
    k.form(box(0,-71,560,9),'night')
    for (let j=0;j<15;j++) k.form(box(j*39,-66,6,56),'night')
    for (const x of [256,346]) {
      k.line(oval(x,-47,35),8,'ink')
      k.line(oval(x,-47,30),2,'cloud')
      for (let n=0;n<6;n++) k.at(x,-47,1,() => k.line('M0 -30V30',1.8),{turn:n*.5236})
    }
    const tubes = 'M256 -47L283 -85L300 -46H256M299 -46L331 -96L347 -47M331 -96L283 -85L275 -107M331 -96L327 -123H349'
    k.line(tubes,10,'ink')
    k.line(tubes,5,'red')
    k.form(box(259,-113,36,9),'ink')
    k.line('M81 -69C65 13 145 6 134 -68T174 -62',4,'glow')
  })
}

export function air({drift,here}) {
  for (let i=0;i<7;i++) {
    drift('bird',165+i*275,172,26,'#2d2340',11+i,97,-52,8)
    drift('star',1287+i*127,243+i%2*45,26,'#ffd57c',3+i%3,2,-5,48)
    drift('wave',1415+i*114,1348+i%2*16,51,'#fffae7',5+i%3,57,1)
  }
  for (const x of [744,1176,1915]) drift('smoke',x,909,61,'#fff0d6',7,18,-64,-26,.65)
  const papers = ['#ea3b23','#ffd44a','#317498']
  for (let i=0;i<10;i++) drift('confetti',here.x-176+i*34,here.y-227+i%4*31,14+i%3*2,papers[i%3],5+i*.25,56,182,302)
}
