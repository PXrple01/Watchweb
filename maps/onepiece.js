// A navigator's log. Positions are invented, distances follow the story.
// See the drawing brief in onepiece.md and the folding rules in AGENTS.md.
import { TAU, dice, oval, box, flow } from './kit.js'
import { ken, compass, frame, title, trail } from './paper.js'
import * as m from './motifs.js'

const size = [2800,1780]
export const fonts = {'IM Fell English SC':'fell.woff2'}
export const look = {
  face:'"IM Fell English SC", Georgia, serif',
  hand:{paper:'#fff4d8',ink:'#201924',wobble:.61},
  names:{paper:'#fff4d8',ink:'#201924',accent:'#db3928',pale:'#74624f',desk:'#1a1b22'},
  grain:.085
}
export const colors = {
  sea:'#8ccfc7', shallow:'#c3f1db', deep:'#277d89', leaf:'#9ec75a', pine:'#32826a', wood:'#ae6538', sand:'#ffdf9b', stone:'#b5a590',
  rock:'#cf6f50', cloud:'#fffdf3', red:'#e0452f', gold:'#f5bb3e', wall:'#ffebc4', straw:'#e9b65a', water:'#55c5df', ice:'#c1e9ed',
  pink:'#fb98a9', purple:'#8d72a1', orange:'#ef8740', navy:'#264c75', mist:'#e3e1ef', night:'#443862', silver:'#bbccd5',
  cliff:'#803e39', coral:'#ffab68', timber:'#583238', reef:'#389c9e', ocean:'#1f5f70', abyss:'#143e56', surf:'#85e0d9',
  foam:'#e1fbeb', swell:'#409da9', storm:'#36798a', indigo:'#254365', mistSea:'#85c2c7', trade:'#62bfc1', dusk:'#4993a2'
}
const {tree,pine,palm,cactus,bush,blossom,grass,rock,peak,volcano,dune,crystal,fall,cloud,house,hut,tower,banner,pagoda,dome,mill,tent,pillar,gate,boat,ship} = m
const trees = (k, list, draw = tree, options) => list.forEach(([x,y,s = .8]) => draw(k,x,y,s,options))
const roofs = (k, list) => list.toSorted((a,b) => a[1]-b[1]).forEach(([x,y,s,roof,more]) => house(k,x,y,s,{roof,...more}))

// The coordinates in draw() are local to the hinge. Smaller outports keep
// their old miniature buildings. All shorelines are printed separately.

const places = [
  {id:1, x:211, y:1485, scale:1.52, r:58, draw(k) {
    k.ground(()=>{
      k.flat('M-42 -6Q-18 25 25 13L9 38L-54 31L-68 5Z','sand')
      k.flat('M-66 16Q-41 27 -17 23L6 35L35 25L4 18Z','shallow')
      k.form('M4 8L10 30L15 30L11 7Z','wood')
      k.strokes(['M5 13L12 12M6 17L13 16M8 21L14 20M9 26L15 25'],1)
      boat(k,28,30,.83)
    })
    k.form('M-60 3Q-34 -43 -3 -20Q10 -15 32 1Q13 16 -60 3Z','leaf',{open:true})
    tree(k,-44,-1,1.1)
    mill(k,-18,-10,1.38,{roof:'rock'})
    trees(k,[[37,-4,1.2],[51,-1,.85],[46,7,.6]])
    roofs(k,[[1,-5,.92,'orange'],[23,5,.65,'rock'],[-5,12,.79,'straw']])
    bush(k,-28,8,.95)
    grass(k,-38,11)
  }},
  {id:4, x:412, y:1321, scale:1.24, r:56, draw(k) {
    tent(k,15,-18,1.46,'orange')
    roofs(k,[[-44,-6,.76,'navy',{tall:9}],[-21,-11,.68,'rock',{tall:5}],[-33,3,.83,'orange'],[36,3,.81,'orange'],[-7,6,.83,'orange'],[15,9,.59,'straw']])
    k.ground(()=>{
      k.form('M-47 8L-35 22L-16 29L-17 34L-40 28L-53 11Z','stone')
      boat(k,11,30,.69)
    })
    banner(k,-51,14,1.18,{fill:'orange'})
    tower(k,41,12,10,26,{roof:'navy'})
  }},
  {id:9, x:182, y:1173, scale:1.28, r:56, draw(k) {
    k.ground(()=>{
      k.strokes(['M5 4L-11 13L20 21L11 29L23 38L12 50'],4,'sand')
      k.strokes(['M-41 23L-41 39L-36 37M-34 25L-34 32M-7 26L-8 43M32 17L31 28M49 10L45 25L48 22'],1.65,'cliff')
      boat(k,-53,47,.75,{flip:true})
    })
    trees(k,[[-43,7,1],[-32,-11,1.15],[-25,-11,1.45],[39,-8,.98],[49,3,.8]],pine)
    m.gable(k,1,-1,44,31,{roof:'pine',beams:true})
    bush(k,23,9)
    tree(k,-22,13,.81)
    m.fence(k,-19,17,27,7)
  }},
  {id:19, x:367, y:1010, scale:1.43, r:50, shore:'raft', draw(k) {
    k.form('M-48 6A48 15 0 0 0 48 6V14A48 16 0 0 1 -48 14Z','wood',{dots:.3})
    k.form(oval(0,6,48,15),'wood')
    k.strokes(['M-40 2H40','M-46 7H46','M-40 13H40'],.8)
    k.form(box(-28,-16,56,22),'wall'); k.dots(box(8,-16,20,22),.3)
    k.flat('M-20 4V-8H-12V4Z M-4 5V-9A4 4 0 0 1 4 -9V5Z M12 4V-8H20V4Z','ink')
    for (let i=0; i<6; i++) k.form(`M${-32+i*10.700} -20H${-21.300+i*10.700}V-12Q${-26.700+i*10.700} -7 ${-32+i*10.700} -12Z`,i%2 ? 'cloud' : 'red',{line:1.1})
    k.form(box(-17,-38,34,18),'wall'); k.dots(box(5,-38,12,18),.3); k.flat(oval(-7,-29,3)+oval(5,-29,3),'ink')
    k.form('M-22 -38Q0 -60 22 -38Z','pine'); k.dots('M2 -49Q14 -46 22 -38H8Z',.4)
    k.strokes(['M-35 -8V-52','M35 -8V-52'],2.200)
    k.strokes(['M-40 -62V-54Q-40 -50 -35 -50Q-30 -50 -30 -54V-62','M-35 -62V-50'],1.800); k.form(oval(35,-57,4.500,7),'silver',{line:1.200})
    m.steam(k,2,-50,.8)
  }},
  {id:31, x:165, y:844, scale:1.36, r:60, top:'sand', draw(k) {
    k.ground(()=>{
      k.flat('M-65 4Q-4 -21 71 -5L52 9Q27 26 6 22L-43 19Z','sea')
      for (const x of [-43,28]) {
        k.form(`M${x} 12l10 -8l13 8Z`,'rock')
        k.line(`M${x-6} 14h37`,2,'foam')
      }
    })
    trees(k,[[-44,-4,1.02],[-31,-8,.75],[-52,8,.7]])
    k.flat(oval(-49,-21,2.1)+oval(-43,-14,2.5)+oval(-36,-20,2),'orange')
    pagoda(k,0,-1,1.54,{floors:5,roof:'navy',wall:'wall',wide:1.41})
    palm(k,38,-3,1.2)
    k.form('M-32 19V-1H32V19H11V5H-11V19Z','wall')
    k.form('M-38 -3L-30 -9H28L40 -3L27 1H-30Z','navy')
    k.form('M-15 20V-6L-2 -15L15 -6V20H9V5H-9V20Z','navy')
    k.line('M-16 -5L-2 -15L17 -5',2.4,'cloud')
    k.flat('M-9 13Q0 10 9 13V20H-9Z','water')
  }},
  {id:45, x:392, y:708, scale:1.4, r:62, top:'wall', draw(k) {
    cloud(k,10,-66,86,24,{fill:'mist',dots:1.150}); k.form('M18 -66L8 -48H15L6 -30L27 -53H19L27 -66Z','gold',{line:1.200})
    roofs(k,[[-50,-2,.75,'red'],[-30,-9,.8,'navy',{tall:4}],[22,-8,.8,'red',{tall:4}],[-44,14,.8,'gold'],[30,8,.85,'navy']])
    k.form('M-16 12V-2H14V12Z','wood'); k.strokes(['M-8 -2V12','M0 -2V12','M8 -2V12'],.9); k.strokes(['M-12 -2V-32','M10 -2V-32'],2.400); k.strokes(['M-15 -31L13 -31'],2.200); k.form('M-18 -2H16V-5H-18Z','wood')
    tower(k,46,0,12,34,{roof:'red'})
  }},
  {id:46, x:180, y:542, scale:1.23, r:42, top:'sand', draw(k) {
    palm(k,-26,0,.85); tent(k,2,6,1.050,'orange'); palm(k,26,2,.7,{flip:true}); k.form('M14 16L30 10L32 15L17 21Z','night',{line:1.200}); k.form(oval(18,20,4),'wood',{line:1.100})
  }},
  {id:54, side:true, x:373, y:479, scale:1.02, r:40, draw(k) {
    k.form('M-24 4L-20 -8L-4 -12L18 -10L26 2Z','rock',{open:true}); k.dots('M4 -11L18 -10L26 2H10Z',.4); k.strokes(['M-10 -8V-40','M12 -8V-34'],2.200); k.strokes(['M-18 -30H-2','M4 -26H20'],1.500)
    bush(k,-24,6,.8); bush(k,24,6,.7); banner(k,-10,-34,.6,{fill:'cloud'})
  }},
  {id:62, x:579, y:321, scale:1.08, r:64, shore:'none', draw(k) {
    ridge(k,-55,35,108,124,-.18,true)
    ridge(k,59,32,89,145,.19,true)
    ridge(k,9,47,146,197,-.03,true)
    k.form('M-28 39C-8 9 23 10 5 -19C-17 -49 -29 -55 -13 -88Q-3 -111 -1 -131L9 -134C15 -107 -14 -77 4 -53C27 -30 53 -14 28 20L5 46Z','water',{line:2})
    k.flat('M-8 30C36 7 11 -23 -6 -49Q-16 -66 -4 -97Q-12 -66 7 -44C42 -8 35 18 2 38Z','deep')
    k.strokes(['M-9 24Q22 6 13 -15','M9 -21Q-19 -53 -11 -74M-9 -78L-6 -86','M14 24Q41 1 19 -31','M0 -63Q-8 -75 3 -103'],2.4,'cloud')
    ship(k,1,-125,.57)
    cloud(k,-67,22,93,26)
    cloud(k,70,23,98,20)
    cloud(k,-15,49,78,20)
    cloud(k,-50,-65,56,11)
  }},
  {id:64, x:826, y:275, scale:1.24, r:60, top:'sand', draw(k) {
    for (const [x,y,w,h] of [[-32,-4,30,44],[30,-4,28,40],[0,2,36,62]]) k.at(x,y,1,() => {
      k.form(`M${-w/2} 0V${-h+w/2}A${w/2} ${w/2} 0 0 1 ${w/2} ${-h+w/2}V0Z`,'leaf',{open:true}); k.shade(`M${-w/2} 0V${-h+w/2}A${w/2} ${w/2} 0 0 1 ${w/2} ${-h+w/2}V0Z`,u => (u-.5)*1.050)
      const thorns = []; for (let i=0; i<h/7; i++) thorns.push(`M${-w*.32} ${-6-i*7}l-2 -2.500M${-w*.32} ${-6-i*7}l2 -2.500`,`M${w*.02} ${-9-i*7}l-2 -2.500M${w*.02} ${-9-i*7}l2 -2.500`); k.strokes(thorns.slice(0,-3),.9)
    })
    roofs(k,[[-34,14,.7,'red'],[-8,18,.75,'purple'],[18,15,.7,'gold']]); cactus(k,48,10,.75)
  }},
  {id:68, x:1010, y:167, scale:1.28, r:44, draw(k) {
    k.form(box(-24,-16,48,20),'cloud'); k.dots(box(6,-16,18,20),.32); k.form('M-28 -15L-20 -25H20L28 -15Z','navy'); k.dots('M4 -25H20L28 -15H8Z',.3)
    k.flat(box(-17,-10,5,6)+box(-8,-10,5,6)+box(8,-10,5,6)+box(16,-10,4,6)+'M-2.500 4V-7H3.500V4Z','ink'); tower(k,0,-22,10,14,{wall:'cloud',roof:'navy',windows:1}); banner(k,-34,6,1.200,{fill:'cloud'}); tree(k,34,6,.7); rock(k,-24,14,.6)
  }},
  {id:70, x:1150, y:347, scale:1.07, r:66, draw(k) {
    volcano(k,-29,-6,77,64,{smoke:.9})
    trees(k,[[-61,7,.89],[52,-6,1.08],[35,-8,.9],[3,-5,.9]],palm)
    k.form('M-18 17C-8 -20 17 -38 48 -32L56 -37L59 -32L52 -27L55 -20Q50 -17 45 -24Q10 -23 -9 18Z','wall')
    k.strokes(['M-9 2L-2 7M-2 -8L4 -2M7 -15L12 -9M17 -21L21 -15M28 -25L30 -20'],6,'wall')
    k.dots('M-10 15C0 -15 29 -33 46 -25Q12 -23 -9 19Z',.43)
    trees(k,[[-44,14,.91],[58,17,1.21],[3,12,.76],[27,14,1.05]],bush)
    palm(k,-31,17,.81)
    palm(k,49,21,.78)
  }},
  {id:78, x:1354, y:224, scale:1.22, r:70, top:'cloud', draw(k) {
    for (const [x,y,w,h] of [[-45,-7,22,48],[47,-4,19,65],[-24,-11,21,80],[21,0,20,47],[0,2,31,86]]) k.at(x,y,1,()=>{
      const rock = `M${-w*.6} 0Q${-w*.35} ${-h*.5} ${-w*.52} ${-h}h${w*1.04}Q${w*.41} ${-h*.4} ${w*.6} 0Z`
      k.form(rock,'silver',{open:true})
      k.shade(rock,u=>(u-.34)*.91)
      k.strokes([`M${-w*.36} ${-h+7}l2 21M${w*.22} -28l1 18`],1.3,'navy')
      k.at(0,-h,w/25,()=>k.form('M-16 6Q-18 -6 0 -5Q15 -4 15 6L8 4L5 10L0 4L-6 7L-10 3Z','cloud'))
    })
    for (const x of [-9,9,0]) tower(k,x,-86,10,x ? 14 : 23,{roof:'navy',windows:1})
    k.line('M-29 -84Q-43 -17 -63 6',1.45)
    k.form('M-51 -31H-41L-42 -23H-51Z','orange')
    trees(k,[[-59,11,.83],[58,9,.97],[-34,14,.58],[33,12,.75]],pine,{snow:true})
    house(k,-7,15,.9,{roof:'cloud'})
    k.ground(()=>{
      for (const [x,y] of [[-70,30],[-82,18],[42,43],[62,38]]) k.at(x,y,1,()=>k.form('M-8 -4L6 -6L11 -1L4 2L-7 0Z','cloud'))
    })
  }},
  {id:92, x:1596, y:332, scale:1.21, r:88, top:'sand', draw(k) {
    k.ground(()=>{
      dune(k,-48,-11,110,28)
      dune(k,64,1,77,21)
      k.form('M-25 -37C-69 -20 -10 -8 -34 9Q-53 23 -18 44L1 39C-57 11 15 -4 -36 -25L-20 -33Z','pine',{line:1})
      k.flat('M-24 -36C-65 -20 -5 -8 -31 10Q-49 23 -15 43L-4 40C-56 12 9 -5 -40 -25Z','water')
      k.strokes(['M-41 -22C-37 -11 -17 -7 -28 6','M-33 23L-13 37'],2,'cloud')
      for (let i=0;i<4;i++) k.at(9+14*i,35-i*i,1,()=>{
        k.flat('M-6 0L-5 -6Q-2 -10 1 -6L4 -5L5 -12H9V-10H7L5 -3H3L4 0H2L1 -3H-3L-4 0Z','ink')
        k.line('M-6 0L4 2L8 1',1.5,'wood')
      })
    })
    // The palace, the belfry and little houses set into the hill.
    tower(k,54,-7,14,55,{top:'dome',roof:'water'})
    tower(k,-15,-9,12,65,{top:'dome',roof:'water'})
    k.form('M-10 -4V-46H40V-4Z','wall')
    k.form('M-12 -46C-20 -72 8 -67 15 -91C23 -73 53 -68 43 -46Z','gold',{line:2})
    k.flat('M15 -89Q48 -56 21 -47H42Q50 -64 15 -89','orange')
    k.dots('M16 -87Q45 -61 29 -46H41Q48 -64 16 -87Z',.43)
    k.strokes(['M14 -81Q-9 -63 -6 -56','M-5 -53L-4 -51'],4,'cloud')
    k.line('M15 -85V-108',2.4)
    k.form(oval(15,-96,4),'gold')
    k.form('M-15 -47H45L42 -41H-12Z','straw')
    k.dots(box(22,-41,18,37),.31)
    for (let i=-1;i<4;i++) k.at(i*9+6,-27,1,()=>{
      k.flat('M-2 0V-8L0 -11L2 -8V0Z','ink')
    })
    k.form('M-30 6V-21L-10 -27H46L67 -18V6Z','wall')
    k.flat('M44 -27L67 -17V6H44Z','straw')
    k.strokes(['M-26 -17L-8 -22H45L65 -14','M-29 1L62 3'],2,'wood')
    for (const x of [-18,-8,2,28,38,48,58]) k.flat(`M${x-3} 2v-11a3 4 0 0 1 6 0V2Z`,'ink')
    k.form('M4 5V-19Q5 -27 15 -31Q26 -25 26 -18V5Z','water')
    k.flat('M9 5V-14L15 -20L21 -14V5Z','ink')
    k.form('M-57 4L-55 -53H-39L-36 4Z','wall')
    k.dots('M-46 -52H-39L-36 4H-45Z',.38)
    k.form('M-59 -52L-47 -78L-35 -52Z','navy')
    k.form(oval(-47,-43,9),'cloud')
    k.line('M-52 -46L-47 -43L-44 -49M-47 -50V-48M-47 -38V-36M-54 -43H-52M-42 -43H-40',1.9)
    k.form(box(-59,-33,24,4),'straw')
    pillar(k,-81,14,9,24)
    pillar(k,-67,17,9,17,{broken:true})
    palm(k,-43,11,.8)
    palm(k,-12,16,1.02)
    palm(k,73,9,1.03,{flip:true})
    roofs(k,[[34,8,.54,'orange'],[47,14,.63,'water'],[21,12,.48,'straw']])
  }},
  {id:131, side:true, x:1624, y:102, scale:1.13, r:30, top:'sand', draw(k) {
    palm(k,-14,0,.75); k.form('M2 -4Q2 6 9 6Q16 6 16 -4Z','night',{line:1.200}); k.strokes(['M-1 9L9 -14L20 9'],1.200); k.form('M3 9Q5 3 9 1Q14 4 15 9Z','orange',{line:.9}); m.steam(k,9,-8,.55)
  }},
  {id:136, side:true, x:1680, y:498, scale:1.07, r:34, draw(k) {
    hut(k,-12,-2,.8); for (const [x,y,flip] of [[8,2],[20,9,true],[-6,13]]) k.at(x,y,.8,() => { k.form('M-7 0V-6Q-9 -10 -4 -10H5L7 -14L10 -13L9 -9L6 -7V0H4V-4H-5V0Z','cloud',{line:1.100}); k.strokes(['M7 -14Q5 -18 2 -17'],1.200) },{flip}); grass(k,24,-2,.8)
  }},
  {id:139, side:true, x:1496, y:503, scale:1.06, r:36, draw(k) { m.rainbow(k,0,0,27); tower(k,0,3,10,30,{roof:'red'}); k.form(oval(0,-23,3.500),'cloud',{line:1}); house(k,-22,10,.55,{roof:'gold'}); house(k,12,11,.55,{roof:'navy'}) }},
  {id:144, x:1616, y:668, scale:1.23, r:66, draw(k) {
    k.form('M34 -26L70 -16L66 14L36 24Z','rock'); k.dots('M36 24L46 -20L70 -16L66 14Z',.4); trees(k,[[4,-12,.85],[20,-6,.9],[8,6,.85],[24,14,.8]],palm); trees(k,[[-6,-16,.7],[30,4,.7]])
    roofs(k,[[-52,-2,.8,'red'],[-34,-10,.8,'purple',{tall:4}],[-42,13,.8,'gold'],[-18,4,.8,'navy'],[-22,18,.7,'red']]); cloud(k,18,-52,66,20)
  }},
  {id:153, x:1304, y:613, scale:1.28, r:82, shore:'cloud', draw(k) {
    k.ground(()=>k.flat(oval(10,65,66,8),'deep',.36))
    cloud(k,0,22,181,57,{dots:.44})
    const vine = 'M-42 9C-65 -53 3 -51 -22 -121L-8 -124C21 -64 -46 -39 -16 7Z'
    k.form(vine,'pine',{line:2})
    k.shade(vine,u=>u*.5)
    k.form('M-45 0C-64 -33 2 -62 -17 -120C19 -84 -52 -19 -30 7Z','leaf')
    k.strokes(['M-35 -34C-21 -31 -20 -6 -30 2M-20 -77Q0 -62 12 -78T5 -93Q-4 -91 4 -86','M-12 -88Q-43 -80 -49 -94Q-54 -103 -41 -105Q-30 -103 -41 -97'],3,'pine')
    for (const [x,y,flip] of [[-22,-52,1],[-28,-38],[-12,-106,1],[-14,-119],[-10,-86,1],[-20,-67]]) k.at(x,y,1,()=>{
      k.form('M0 0Q4 -19 35 -10Q23 3 0 0Z','leaf')
      k.line('M0 0L27 -9',1.1)
    },{flip})
    k.form('M-6 14L-4 -9L52 -14L64 10Z','leaf')
    pillar(k,7,-4,10,42)
    pillar(k,49,-6,10,40)
    pillar(k,61,-5,9,24,{broken:true})
    k.form('M-3 -47L29 -61L59 -47V-41H-3Z','wall')
    k.dots('M25 -59L59 -47V-41H31Z',.3)
    k.line('M28 -46V-36',2.4)
    k.form(oval(28,-9,4),'wood')
    k.form('M13 -12L18 -22Q16 -37 28 -37Q40 -37 38 -21L43 -12Z','gold',{line:2})
    k.flat('M28 -36Q40 -37 38 -21L43 -12H31Z','orange')
    k.line('M16 -17H40',2)
    k.line('M22 -23V-29',2.5,'cloud')
    hut(k,-43,-20,.91)
    hut(k,-24,-65,.64)
    cloud(k,-47,34,89,33)
    cloud(k,28,30,125,34)
    cloud(k,-7,39,94,15)
    cloud(k,-43,-51,65,14)
    cloud(k,45,-66,46,13)
  }},
  {id:196, side:true, x:1129, y:505, scale:1.02, r:42, top:'stone', draw(k) {
    for (const [x,y,w,h] of [[-30,-4,26,30],[30,-4,26,28],[-12,-9,24,22],[14,-9,24,24]]) peak(k,x,y,w,h,{fill:'rock',snow:0}); tower(k,0,4,18,28,{wall:'cloud',top:'wall'}); banner(k,0,-26,.8,{fill:'cloud'}); k.form('M-28 14V4H-14V14Z M14 14V4H28V14Z','cloud'); k.flat(box(-24,8,3,3)+box(18,8,3,3),'ink')
  }},
  {id:207, x:1063, y:701, scale:1.03, r:72, draw(k) {
    for (const [x,y,h,flip] of [[-52,-2,58],[-30,-6,74,1],[-6,-4,64],[30,-6,80,1],[54,-2,62]]) k.at(x,y,1,() => {
      k.form(`M-2 0Q-3 ${-h*.5} 2 ${-h}L4.500 ${-h}Q0 ${-h*.5} 2.500 0Z`,'wood',{line:1.100}); const crown = m.puffs(3,-h-2,11,6,7,k.roll); k.form(crown,'leaf'); k.shade(crown,(u,v) => (u*.4+v*.8-.6)*.8)
    },{flip})
    k.form('M8 8L10 -4H26L29 -26L36 -28L37 -24L32 -22L31 -2L29 8H27L26 0H12L11 8Z','straw',{line:1.200}); k.strokes(['M10 -3Q5 0 6 5'],1.200); hut(k,-36,8,.6); grass(k,-14,8); grass(k,46,8)
  }},
  {id:220, side:true, x:994, y:403, scale:1.02, r:34, shore:'cloud', draw(k) {
    k.form('M8 -34A20 20 0 1 0 14 4A16 16 0 0 1 8 -34Z','gold',{line:1.500}); k.dots('M-6 6A20 20 0 0 0 14 4A16 16 0 0 1 2 -6Z',.32); k.strokes(['M-6 -14q2.500 2.500 5 0'],1.200)
    cloud(k,0,14,66,16); for (const [x,y,s] of [[24,-26,1],[30,-10,.7],[-26,-30,.7]]) k.at(x,y,s,() => k.form('M0 -5L1.300 -1.300L5 0L1.300 1.300L0 5L-1.300 1.300L-5 0L-1.300 -1.300Z','cloud',{line:.9}))
  }},
  {id:225, side:true, x:813, y:436, scale:1.1, r:30, draw(k) {
    k.strokes(['M-14 4V-28'],2); k.form('M-14 -28H8V-14H-14Z','cloud',{line:1.200}); k.flat(box(-14,-28,5.500,4.700)+box(-3,-28,5.500,4.700)+box(-8.500,-23.300,5.500,4.700)+box(2.500,-23.300,5.500,4.700)+box(-14,-18.600,5.500,4.600)+box(-3,-18.600,5.500,4.600),'ink'); k.form(oval(12,2,9,4),'red',{line:1.200}); k.form(oval(12,2,4.500,1.900),'leaf',{line:1}); bush(k,-18,10,.6)
  }},
  {id:227, x:826, y:723, scale:1.23, r:86, top:'wall', draw(k) {
    // Cascades from the aqueduct spill through a pair of houses at each level.
    const terrace = (y,w,n) => k.at(0,y,1,()=>{
      k.form(`M-${w} -16H${w}V0Q0 24 -${w} 0Z`,'stone')
      k.form(oval(0,-16,w,12),'water')
      k.line(`M-${w} -16Q0 7 ${w} -16`,2.4,'cloud')
      for (let i=-n;i<=n;i++) {
        const x = w*i/(n+.45), dy = 1-(x/w)**2
        if (!i) continue
        house(k,x-5,-14+dy*12,.62,{roof:k.roll.pick(['navy','orange','rock','rock']),tall:k.roll.of(2,12)})
        k.flat(`M${x-2} ${dy*11-10}v-6a2 2 0 0 1 4 0v6Z`,'ink')
      }
      fall(k,0,15,12,30)
    })
    m.crane(k,-65,-9,1.2,{flip:true,fill:'wood'})
    m.crane(k,69,-6,1.28,{fill:'wood'})
    terrace(-47,31,2)
    terrace(-18,50,3)
    terrace(10,78,5)
    tower(k,0,-66,15,28,{roof:'navy',windows:2})
    for (const flip of [true,false]) k.at(0,-107,1,()=>{
      k.form('M0 5C7 -18 34 -19 40 22C37 10 18 -15 7 11Z','water')
      k.line('M2 3Q19 -21 35 6',2,'cloud')
      k.form('M1 10Q12 -4 23 14Q32 26 23 39Q27 17 2 17Z','water')
      k.line('M7 10Q20 5 24 24',2,'cloud')
      k.form(oval(29,34,2,4),'water')
      cloud(k,38,24,24,9)
      tower(k,56,104,12,44,{roof:'rock'})
      k.line('M50 67Q41 81 27 68',1.35)
    },{flip})
    k.form('M-13 -98L-7 -91H8L13 -98Z','straw')
    cloud(k,0,-102,21,11)
    k.ground(()=>{
      k.flat('M-8 9Q6 16 -2 23L-15 33L17 39Q2 33 8 24L9 11Z','water')
      boat(k,-14,36,.7)
      boat(k,28,31,.46,{flip:true})
    })
    k.form('M-34 25Q0 -7 34 25L27 27L14 23Q0 8 -14 23L-28 27Z','rock')
    k.line('M-30 22Q1 -7 31 22',2,'wall')
  }},
  {id:264, x:1071, y:964, scale:1.23, r:84, shore:'hole', draw(k) {
    k.ground(()=>{
      k.form(oval(0,15,91,36),'abyss')
      k.shade(oval(0,15,89,35),(u,v)=>.7-v*.8)
      for (let i=0;i<42;i++) {
        const a = i*TAU/42, x=89*Math.cos(a), y=15+35*Math.sin(a)
        if (Math.sin(a)<.43) {
          const v = k.roll.of(11,21)
          k.line(`M${x} ${y}l${-x*.05} ${v}`,3.8,'water')
          k.line(`M${x} ${y}l${-x*.05} ${v*.75}`,1.9,'cloud')
        }
      }
      k.line(oval(0,15,92,36),3.7,'cloud')
      // The long drawbridge meets the land on the left.
      k.form('M-100 -15L-28 1V12L-100 -7Z','wood')
      k.strokes(['M-94 -11L-94 -28Q-79 -10 -60 -17L-60 1M-60 -17Q-45 -4 -30 -12M-78 -17L-78 -4'],1.6)
    })
    m.land(k,flow([[-62,1],[-45,-23],[5,-22],[46,-17],[60,0],[40,14],[10,12],[-2,19],[-31,16]],true),{top:'leaf',cliff:'stone',high:20,beach:null})
    for (const x of [-35,35]) {
      tower(k,x,2,17,68,{wall:'cloud',roof:'navy',windows:4})
      tower(k,x*1.39,5,11,37,{wall:'cloud',roof:'navy'})
    }
    tower(k,0,-29,24,58,{wall:'wall',roof:'navy',flag:'orange'})
    k.form(box(-27,-36,54,42),'cloud')
    k.form('M-37 -36L0 -57L37 -36Z','navy')
    k.form('M-24 -38L0 -52L24 -38Z','wall')
    k.form(oval(0,-44,4),'navy')
    k.dots(box(10,-36,17,42),.34)
    for (const x of [-22,-13,13,22]) pillar(k,x,6,6,35)
    k.flat('M-8 7V-11A8 9 0 0 1 8 -11V7Z','ink')
    k.form('M-7 6H8L15 21H-15Z','wall')
    k.strokes(['M-10 10H11M-11 13H12M-12 16H13'],1)
    trees(k,[[-50,6,.83],[-35,11,.62],[44,11,.61]])
  }},
  {id:291, side:true, x:1266, y:813, scale:1.06, r:32, draw(k) { pagoda(k,2,0,1.050,{floors:2,roof:'purple'}); blossom(k,-18,6,.7); k.strokes(['M20 8V-12H26'],1.500); k.form(oval(26,-7,3.500,4.500),'red',{line:1.100}) }},
  {id:313, x:1315, y:971, scale:1.22, r:58, top:'sand', draw(k) {
    k.strokes(['M-28 14V-8','M-10 16V-6','M10 16V-6','M28 14V-8'],2); k.form('M-36 -20Q-34 -14 -26 -13Q0 -9 24 -12L36 -21Q38 -14 33 -6Q28 3 20 5H-20Q-31 2 -36 -20Z','wood'); k.dots('M2 -10Q14 -10 24 -12L36 -21Q38 -14 33 -6Q28 3 20 5H2Z',.4); k.strokes(['M-30 -8Q0 -2 34 -10','M-26 -1Q0 4 28 -2'],1); k.strokes(['M-8 -11V-34','M14 -11V-28'],2.200)
    m.crane(k,-46,8,1.050); house(k,34,12,.8,{roof:'navy'}); k.form(box(-22,18,16,3)+box(-19,15,16,3),'wood',{line:.9}); palm(k,50,-2,.7)
  }},
  {id:326, side:true, x:1432, y:820, scale:1.03, r:36, top:'cloud', draw(k) { m.crystal(k,-14,2,.95,'ice'); k.form('M2 6A12 12 0 0 1 26 6Z','cloud',{line:1.300}); k.strokes(['M4 0H24','M10 -5V0','M18 -5V0','M14 0V6'],.8); k.flat('M10 6V2A3.500 3.500 0 0 1 17 2V6Z','ink'); banner(k,-24,8,.9,{fill:'purple'}) }},
  {id:337, x:1607, y:941, scale:1.16, r:82, top:'purple', draw(k) {
    k.form(oval(-28,-67,32),'straw')
    k.dots(oval(-28,-67,32),.14)
    k.line('M42 8V-129',4)
    k.form('M15 -119Q47 -112 77 -119C68 -93 85 -73 72 -50L60 -55L52 -47L35 -51L30 -58L13 -55Q23 -90 15 -119Z','mist')
    k.dots('M18 -115Q27 -77 18 -59L67 -55Q43 -75 33 -113Z',.24,'purple')
    k.line('M9 -119Q46 -114 81 -119M42 -128L-1 -45M42 -114L80 -27',2.4)
    cloud(k,-33,-51,88,17,{fill:'night'})
    const spire=(x,y,w,h,lean)=>k.at(x,y,1,()=>tower(k,0,0,w,h,{wall:'purple',roof:'night',windows:4}),{turn:lean})
    spire(-32,-2,18,53,-.19)
    spire(29,0,16,59,.18)
    spire(8,-18,17,69,-.11)
    k.form('M-25 8L-27 -25L-6 -54L20 -26L19 8Z','mist')
    k.dots('M-4 -46L20 -26L19 8H5Z',.41)
    k.form('M-35 -19L-7 -61L29 -18L14 -26L-6 -48L-25 -22Z','night')
    k.form(oval(-4,-25,7),'straw')
    k.line('M-4 -32V-18M-11 -25H3',1.8)
    k.flat('M-11 9V-6L-3 -14L5 -6V9Z','ink')
    for (const x of [-61,56]) m.bare(k,x,8,1.1,{flip:x>0})
    m.fence(k,-68,18,53,13)
    m.fence(k,14,18,54,13)
    for (const [x,y,s] of [[-60,-74,.98],[-74,-94,.62],[-19,-87,.75]]) k.at(x,y,s,()=>k.flat('M0 0Q-4 -6 -11 -3Q-8 0 -8 3Q-4 1 0 5Q4 1 8 3Q8 0 11 -3Q4 -6 0 0Z','ink'))
    cloud(k,-49,28,92,14,{fill:'mist'})
    cloud(k,38,31,104,17,{fill:'mist'})
  }},
  {id:382, side:true, x:1673, y:1070, scale:1, r:33, top:'sand', draw(k) {
    k.form(oval(-10,4,14,6),'water',{line:1.200}); k.form(oval(16,-2,10,4.500),'water',{line:1.200}); m.steam(k,-10,-2,.8); m.steam(k,16,-6,.55); k.strokes(['M4 14V-12'],1.600); k.form('M-8 -10Q4 -22 16 -10Q10 -12 4 -10Q-2 -12 -8 -10Z','pink',{line:1.200}); palm(k,-26,2,.6)
  }},
  {id:385, x:1603, y:1254, scale:1.23, r:80, shore:'roots', draw(k) {
    const mangrove = (x, y, s, fill = 'leaf') => k.at(x,y,s,() => {
      k.form('M-20 6Q-10 2 -7 -12L-6 -44H6L7 -12Q10 2 20 6Q12 5 9 2Q8 7 3 9Q2 3 0 1Q-3 3 -4 9Q-9 7 -9 2Q-13 5 -20 6Z','wood'); for (let i=0; i<4; i++) k.flat(`M-6.300 ${-16-i*7}Q0 ${-13-i*7} 6.300 ${-16-i*7}V${-13-i*7}Q0 ${-10-i*7} -6.300 ${-13-i*7}Z`,'cloud'); k.dots('M1 -2L2 -44H6L7 -12Q10 2 20 6Q12 5 9 2Z',.4)
      const crown = m.puffs(0,-54,25,14,10,k.roll); k.form(crown,fill); k.shade(crown,(u,v) => (u*.45+v*.75-.6)*.9)
    })
    mangrove(-44,-14,.8,'pine'); mangrove(36,-18,.85,'pine'); m.wheel(k,-4,2,17); mangrove(-24,12,.95); mangrove(56,10,.85); roofs(k,[[8,12,.6,'red'],[-62,8,.6,'navy']]); mangrove(20,26,.8)
    for (const [x,y,r] of [[-60,-40,6],[-8,-62,8],[12,-84,5],[66,-60,7],[-36,-76,4.500],[46,-86,4],[2,-20,4]]) m.bubble(k,x,y,r)
  }},
  {id:406, side:true, x:1435, y:1090, scale:1.06, r:30, draw(k) { pagoda(k,-4,2,.95,{floors:3,roof:'red'}); k.at(18,-26,1,() => { k.form('M0 -9L7 0L0 9L-7 0Z','gold',{line:1.200}); k.strokes(['M0 -9V9','M-7 0H7'],.8); k.strokes(['M0 9Q4 18 -2 30'],.9) }) }},
  {id:408, x:1391, y:1297, scale:1.26, r:62, draw(k) {
    peak(k,-32,-8,52,58,{fill:'leaf',snow:0}); peak(k,34,-8,50,52,{fill:'leaf',snow:0}); peak(k,2,-12,48,70,{fill:'leaf',snow:0}); fall(k,-32,0,7,34); pagoda(k,4,4,1.350,{floors:3,roof:'red',wall:'pink'}); trees(k,[[-52,8,.8],[-26,16,.75],[36,14,.8],[52,6,.75]]); trees(k,[[-40,2,.6],[24,0,.6]],palm)
  }},
  {id:418, x:1204, y:1249, scale:1.24, r:54, shore:'isles', draw(k) {
    const isles = [[-49,-11,'cloud'],[-14,-21,'stone'],[22,-23,'leaf'],[54,-6,'sand'],[-55,18,'sand'],[-20,13,'leaf'],[14,7,'stone'],[44,24,'cloud']]
    const views = [
      ()=>pine(k,0,0,.62,{snow:true}),
      ()=>m.mushroom(k,1,0,.87),
      ()=>hut(k,0,0,.71),
      ()=>palm(k,1,0,.6),
      ()=>cactus(k,0,0,.67),
      ()=>m.sign(k,0,0,.87,3),
      ()=>{ for (const n of [0,1,2]) k.form(box(-8+n,-n*5-4,15,4),['wood','orange','navy'][n]) },
      ()=>{k.form('M-9 0A9 10 0 0 1 9 0Z','ice');k.flat(box(-2,-4,4,4),'night')}
    ]
    isles.forEach(([x,y,top],i)=>k.at(x,y,1,()=>{
      m.land(k,m.coast(dice(71+i),15,7,{n:8}),{top,high:4,beach:null})
      views[i]()
    }))
  }},
  {id:422, x:1014, y:1189, scale:1.23, r:62, shore:'deep', draw(k) {
    for (let i=5; i>=0; i--) { const w = 74-i*7, y = 8+i*13; k.form(`M${-w/2} ${y}H${w/2}L${w/2-3} ${y+13}H${-w/2+3}Z`,['rock','red','orange','ice','purple','night'][i],{line:1.300}); k.dots(`M${w*.1} ${y}H${w/2}L${w/2-3} ${y+13}H${w*.1}Z`,.4); k.flat(Array.from({length:4},(_,n) => box(-w*.36+n*w*.21,y+4,w*.08,5.500)).join(''),'ink') }
    k.form('M-48 10L-44 -10H44L48 10Z','stone'); k.dots('M8 10V-10H44L48 10Z',.36); tower(k,-34,-6,14,34,{top:'wall',wall:'stone'}); tower(k,34,-6,14,34,{top:'wall',wall:'stone'}); tower(k,0,-8,26,52,{top:'wall',wall:'stone'}); k.flat('M-8 10V-6A8 8 0 0 1 8 -6V10Z','ink'); k.strokes(['M-4 10V-13','M0 10V-14','M4 10V-13'],1,'stone')
  }},
  {id:426, side:true, x:1199, y:1114, scale:1.03, r:30, draw(k) { mill(k,-8,1,.75); palm(k,14,4,.6); house(k,-2,10,.5,{roof:'orange'}) }},
  {id:457, side:true, x:805, y:942, scale:1.1, r:30, top:'sand', draw(k) { palm(k,-16,-2,.65); m.cassette(k,4,10,.8); grass(k,22,2,.7) }},
  {id:459, x:809, y:1216, scale:1.29, r:86, top:'stone', draw(k) {
    k.ground(()=>{
      k.line('M-60 38C-72 -5 68 -5 56 34',8,'stone')
      k.line('M-60 38C-72 -5 68 -5 56 34',1.6)
      ship(k,-21,43,.43,{flag:'navy'})
      ship(k,23,37,.36,{flag:'orange',flip:true})
    })
    // The keep rises behind a crescent of fortified quays.
    for (const side of [-1,1]) {
      tower(k,side*52,0,18,44,{wall:'cloud',roof:'navy',flag:'cloud'})
      tower(k,side*71,12,15,26,{wall:'stone',top:'wall'})
      k.line(`M${side*71} 8l${-side*12} -6`,5,'wall')
    }
    for (let i=0;i<3;i++) k.at(0,5-29*i,1-i*.19,()=>{
      k.form(box(-40,-31,80,31),'cloud')
      k.dots(box(13,-31,27,31),.31)
      for (let x=-32;x<=32;x+=8) k.flat(box(x-2,-21,4,9),'navy')
      k.form('M-48 -29L-29 -44H29L48 -29Q0 -24 -48 -29Z','navy')
      k.line('M-43 -30H40',1.6,'ice')
    })
    banner(k,0,-79,1.4,{fill:'navy'})
    k.form('M-13 6V-19H13V6Z','stone')
    k.flat('M-7 6V-7A7 7 0 0 1 7 -7V6Z','ink')
    k.line('M-16 -20H16',4)
  }},
  {id:490, x:815, y:1484, scale:1.27, r:56, draw(k) {
    m.sun(k,-4,-34,17,{fill:'orange'}); k.form('M-40 8C-24 -22 14 -26 40 8Z','leaf',{open:true}); k.shade('M-40 8C-24 -22 14 -26 40 8Z',(u,v) => (u-.5)*.8)
    k.at(-10,-10,1,() => { banner(k,0,2,1.300,{fill:'cloud',high:20}); k.form('M-6 3V-3A5 5 0 0 1 4 -3V3Z','stone',{line:1.100}) }); k.at(12,-8,1,() => { banner(k,0,2,1.050,{fill:'night',high:18}); k.form('M-6 3V-2A4.500 4.500 0 0 1 3 -2V3Z','stone',{line:1.100}) })
    k.ground(() => { const petals = []; for (let i=0; i<16; i++) petals.push(oval(k.roll.of(-40,40),k.roll.of(8,20),1.700)); k.form(petals.join(''),'pink',{line:.7}) }); tree(k,44,2,.7)
  }},
  {id:492, side:true, x:758, y:1632, scale:1.1, r:32, draw(k) { m.mushroom(k,-14,2,1.050,'orange'); k.at(10,4,1,() => { k.form('M-3 2L-1 -10H3L5 2Z','wall',{line:1.100}); k.form(oval(1,-16,12,9),'wood',{line:1.300}); k.shade(oval(1,-16,12,9),(u,v) => (u*.5+v*.6-.5)); k.strokes(['M-6 -19Q-3 -23 2 -23'],1.300,'cloud'); k.form(oval(-2,3,2.500)+oval(4,3,2.500),'wall',{line:1}) }) }},
  {id:517, x:1067, y:1489, scale:1.35, r:56, shore:'roots', draw(k) {
    k.form('M-60 8Q-45 0 -43 -21L-45 -65H-28L-29 -17Q-30 4 -8 12Q-28 11 -39 3L-36 17L-46 6Z','wood')
    k.strokes(['M-43 -51L-28 -49M-43 -35L-27 -34M-42 -19L-29 -18'],4,'wall')
    k.form(m.puffs(-37,-67,26,19,12,k.roll),'pine')
    k.form(m.puffs(-45,-76,20,13,9,k.roll),'leaf')
    k.line(oval(14,-14,47,46),2.6,'foam')
    ship(k,9,8,.85,{flag:'navy',sail:'wall'})
    k.line(oval(14,-14,48,47),1.2)
    k.line('M-26 -21Q-21 -48 8 -55M49 8L44 14',3,'cloud')
    for (const [x,y,r] of [[-11,-64,6],[59,-52,5],[64,-36,8]]) m.bubble(k,x,y,r)
  }},
  {id:523, x:1560, y:1519, scale:1.33, r:84, shore:'bubble', draw(k) {
    const bubble = oval(0,-12,80,74)
    k.ground(()=>{
      for (const [x,y,r] of [[-60,-88,7],[-48,-101,4],[73,-66,4],[62,-82,8],[42,-105,3]]) m.bubble(k,x,y,r)
    })
    k.form(bubble,'water',{line:2})
    k.shade(bubble,(u,v)=>.1+.77*v,{tint:'ocean'})
    k.flat('M-47 -71Q-32 -81 -26 -80L12 21H-14Z','foam',.42)
    k.form('M-69 24C-43 13 -25 24 -4 15Q29 5 69 25Q45 62 0 62Q-44 62 -69 24Z','sand')
    k.dots('M-10 45Q18 19 69 25Q51 56 10 60Z',.28,'wood')
    for (const [x,y,s] of [[-48,28,1.21],[44,23,1.06],[57,27,.56],[-31,36,.67],[33,37,.68]]) k.at(x,y,s,()=>{
      k.form('M-3 0L-4 -9L-13 -16V-29L-9 -30L-8 -20L-2 -16L-1 -34L4 -35L4 -19L9 -23L10 -31L14 -29V-19L5 -12L3 1Z','pink')
      k.line('M-2 -1L0 -19',1.8,'cloud')
    })
    for (const x of [-21,18]) tower(k,x,19,12,46,{roof:'pink',wall:'mist',top:'dome'})
    tower(k,0,9,20,51,{roof:'orange',top:'dome',wall:'cloud'})
    k.form('M-22 26Q-26 7 -16 -12Q-10 -25 0 -12Q17 -33 23 5L19 28Z','wall')
    k.line('M-10 20V4Q0 -13 10 4V20',5,'coral')
    k.flat('M-6 25V5Q0 -4 6 5V25Z','navy')
    k.strokes(['M-10 29H11M-14 33H15M-16 37H17'],2,'wood')
    for (const [x,y,s] of [[-40,-35,1],[-56,-22,.67],[38,-14,.85],[46,-26,.6],[24,-55,.64]]) k.at(x,y,s,()=>{
      k.form('M-9 0Q-1 -9 8 0L15 -6V5L8 0Q0 8 -9 0Z','orange')
      k.flat(oval(-4,-1,1.4),'ink')
    },{flip:x>0})
    k.line('M-68 -35Q-57 -63 -24 -74M-73 -14L-71 -26',4,'cloud')
    k.line(bubble,2)
  }},
  {id:542, side:true, x:1616, y:1684, scale:1, r:30, top:'sand', draw(k) { k.form(oval(0,4,20,6),'cloud',{line:1.300}); k.form('M-15 3A15 14 0 0 1 15 3Q0 8 -15 3Z','silver',{line:1.400}); k.shade('M-15 3A15 14 0 0 1 15 3Q0 8 -15 3Z',u => (u-.45)*.9); k.form(oval(0,-13,2.500),'gold',{line:1}); m.steam(k,0,-16,.5) }},
  {id:575, side:true, x:1996, y:1663, scale:0.92, r:36, top:'stone', draw(k) { volcano(k,-8,2,40,32,{smoke:.7}); m.crane(k,20,6,.75,{fill:'silver'}); k.form(box(4,4,14,8),'silver'); k.flat(box(7,7,3,3)+box(12,7,3,3),'ink') }},
  {id:579, x:2067, y:1450, scale:1.27, r:82, top:'cloud', draw(k) {
    k.ground(() => { k.clip([[0,-60],[100,-60],[100,60],[8,60],[-4,36],[6,14],[-6,-8],[4,-30]],() => { k.form(m.coast(dice(579),82,82*.46),'orange',{line:1.300}); k.shade(m.coast(dice(579),82,82*.46),(u,v) => (u-.5)*.5,{tint:'red'}) }); k.form(oval(0,10,17,7.500),'water',{line:1.300}) })
    m.crystal(k,-52,2,1.250,'ice'); peak(k,-30,-8,46,54,{fill:'ice',snow:.4}); volcano(k,38,-6,58,48,{fill:'rock'}); pine(k,-62,14,.55,{snow:true}); crystal(k,-34,18,.7)
    for (const [x,y,s] of [[62,10,1],[44,18,.8],[24,22,.7]]) k.at(x,y,s,() => { k.form('M-6 0Q-9 -8 -3 -13Q-3 -8 0 -7Q0 -14 5 -19Q4 -12 7 -8Q9 -4 6 0Z','red',{line:1.200}); k.form('M-2.500 0Q-3 -4 0 -6Q3 -4 2.500 0Z','gold',{line:.8}) })
    k.form(box(-12,-16,24,16),'silver'); k.dots(box(2,-16,10,16),.36); k.form('M-12 -16A12 9 0 0 1 12 -16Z','cloud',{line:1.300}); k.flat(box(-8,-10,4,4)+box(3,-10,4,4),'ink')
  }},
  {id:590, side:true, x:2225, y:1631, scale:1.03, r:32, draw(k) { m.arena(k,0,2,42,13,{arches:7,rows:1,floor:'leaf'}); banner(k,-18,-9,.7,{fill:'gold'}); banner(k,16,-9,.7,{fill:'red'}) }},
  {id:626, side:true, x:1975, y:1214, scale:1.1, r:32, shore:'none', draw(k) { for (const [x,y,w,h] of [[-10,-16,40,18],[12,-24,36,16]]) cloud(k,x,y,w,h,{fill:'purple',dots:1}); ship(k,2,16,.46,{sail:'mist',flag:'purple'}); m.ripples(k,-20,20,.7); m.ripples(k,28,18,.6) }},
  {id:629, x:2348, y:1381, scale:1.27, r:90, draw(k) {
    k.at(-42,-9,1,()=>{
      k.form('M-40 8L-26 -45L-16 -57H19L29 -38L37 7Q0 17 -40 8Z','rock')
      k.flat('M-40 8L-26 -45L-16 -57L-11 -50L-25 -14L-21 -31Z','coral')
      k.dots('M4 13L16 -54L29 -39L35 7Z',.53)
      k.strokes(['M-19 -13L-8 -36L-11 -21','M9 -29L6 -11M21 -45L26 -28'],1.3)
      k.form(oval(0,-55,24,7),'leaf')
      tower(k,-12,-57,10,26,{roof:'rock',windows:1})
      tower(k,12,-57,10,24,{roof:'rock',windows:1})
      tower(k,0,-53,14,39,{roof:'rock',top:'dome',flag:'orange'})
      k.line('M12 -67Q35 -64 69 -39',1.6)
    })
    m.arena(k,35,3,95,40,{arches:11,rows:2})
    banner(k,0,-33,1.12,{fill:'orange'})
    banner(k,64,-37,1.33,{fill:'straw'})
    mill(k,-79,14,1.01,{roof:'navy'})
    roofs(k,[[-52,15,.71,'rock'],[-30,20,.75,'orange'],[-8,25,.75,'navy'],[14,28,.62,'orange']])
    for (let i=0;i<17;i++) {
      const x=28+i%6*8+(i/6|0)*3, y=8+(i/6|0)*7-i%6
      k.line(`M${x} ${y}v6`,1.2,'pine')
      k.form(oval(x,y,3.8),'straw',{line:.7})
      k.flat(oval(x,y,1.8),'timber')
    }
  }},
  {id:747, side:true, x:2621, y:1522, scale:1.15, r:36, top:'stone', draw(k) { k.form('M-26 6Q-18 -22 2 -24Q20 -22 26 6Z','stone',{open:true}); k.dots('M4 -24Q20 -22 26 6H10Z',.4); k.flat('M-9 6V-5A8 8 0 0 1 7 -5V6Z','ink'); k.strokes(['M-10 6V-10H8V6'],2.600,'wood'); crystal(k,18,10,.55,'silver'); k.form('M-2 14L-4 7H10L8 14Z','silver',{line:1.200}); k.form(oval(0,15,2)+oval(6,15,2),'night',{line:.9}); crystal(k,-22,8,.45,'silver') }},
  {id:751, x:2604, y:1152, scale:1.37, r:78, shore:'steps', draw(k) {
    for (const [x,y,far] of [[-34,30,1],[26,30,1],[-46,42],[40,42]]) k.at(x,y,1,() => { k.form('M-10 0L-8 -58H8L10 0Q0 4 -10 0Z','stone'); k.shade('M-10 0L-8 -58H8L10 0Q0 4 -10 0Z',u => (u-.3)*(far ? 1.300 : 1)); k.strokes(['M-9 -8Q0 -5 9 -8','M-8.500 -20Q0 -17 8.500 -20'],1) })
    k.form('M-66 -14Q-70 -44 -30 -48H34Q70 -44 66 -12Q58 6 36 4H-40Q-60 4 -66 -14Z','stone'); k.shade('M-66 -14Q-70 -44 -30 -48H34Q70 -44 66 -12Q58 6 36 4H-40Q-60 4 -66 -14Z',(u,v) => v*.8-.16); k.strokes(['M-44 -8Q-30 -2 -14 -6','M8 -6Q26 -2 44 -10'],1.100)
    k.at(0,-46,1,() => { m.land(k,m.coast(dice(50),62,19,{rough:.07}),{top:'leaf',high:7,beach:null}); trees(k,[[-46,0,.75],[-32,-8,.8],[34,-8,.8],[48,0,.75]]); k.form('M-7 4Q-3 -14 -8 -30H8Q3 -14 7 4Z','wood'); const crown = m.puffs(0,-42,27,18,11,k.roll); k.form(crown,'pine'); k.shade(crown,(u,v) => (u*.45+v*.75-.58)); roofs(k,[[-30,8,.55,'orange'],[14,9,.55,'red']]); gate(k,-6,13,.6) })
    cloud(k,-44,52,66,12,{fill:'mist'}); cloud(k,36,54,76,12,{fill:'mist'})
  }},
  {id:780, side:true, x:2418, y:1040, scale:1.1, r:32, draw(k) { k.form(box(-16,-12,28,15),'cloud'); k.dots(box(0,-12,12,15),.32); k.form('M-19 -11L-13 -19H9L15 -11Z','navy'); k.flat(box(-11,-7,4,5)+box(-3,-7,4,5)+box(5,-7,4,5),'ink'); banner(k,-20,6,.8,{fill:'cloud'}); boat(k,22,18,.55,{hull:'navy'}) }},
  {id:783, x:2197, y:1108, scale:1.35, r:88, top:'pink', draw(k) {
    k.ground(()=>{
      k.flat('M-6 10Q-33 10 -24 22T-51 26L-34 31Q4 32 -6 21T23 14Z','rock')
      k.line('M-12 16Q-25 16 -18 23Q-13 30 -39 26',1.8,'wall')
    })
    for (const [x,y,s,fill] of [[-68,6,1.23,'rock'],[-51,13,.83,'purple'],[61,8,1.46,'water'],[76,12,.91,'rock']]) k.at(x,y,s,()=>{
      k.line('M0 5V-31',4,'timber')
      k.form(oval(0,-32,11),fill)
      k.line('M0 -32q1 -3 4 0q1 6 -6 5q-7 -1 -4 -9q4 -8 12 -2',2.3,'cloud')
    })
    for (let i=0;i<5;i++) {
      const w=48-8.3*i, y=4-21*i
      k.at(0,y,1,()=>{
        k.form(`M-${w} -21H${w}V1Q0 22 -${w} 1Z`,i%2 ? 'pink':'coral')
        k.dots(`M0 11Q${w*.62} 10 ${w} 1V-20H0Z`,.28,'timber')
        const d=[`M-${w} -21`], n=9-i
        for(let j=0;j<n;j++){
          const u=j/n*2-1,v=(j+1)/n*2-1,lift= -20+10*(1-v*v)
          d.push(`C${w*u} ${lift+12} ${w*v} ${lift+11} ${w*v} ${lift}`)
        }
        k.form(d.join('')+`Q0 -32 -${w} -21Z`,'cloud')
        for (const side of [-1,1]) {
          k.form(oval(side*(w-5),-22,4.7),'rock')
          k.line(`M${side*(w-5)} -26l${side*3} -6`,1.4,'pine')
        }
        k.flat(oval(0,0,3),'wall')
      })
    }
    k.form('M-3 -97V-114H3V-97Z','wall')
    k.form('M0 -114Q-8 -119 2 -129Q9 -118 0 -114Z','orange')
    m.gable(k,41,20,22,18,{wall:'wood',roof:'cloud',rows:1})
    m.gable(k,-49,14,18,14,{wall:'wood',roof:'cloud',rows:1})
  }},
  {id:878, x:1845, y:844, scale:1.15, r:64, shore:'none', draw(k) {
    k.at(0,14,1,() => { k.form('M-62 8Q-58 -8 -40 -10H40Q60 -8 62 8Q0 24 -62 8Z','cloud'); k.shade('M-62 8Q-58 -8 -40 -10H40Q60 -8 62 8Q0 24 -62 8Z',(u,v) => v*.7-.25)
      for (const [x,fill] of [[-50,'red'],[-38,'gold'],[38,'leaf'],[50,'purple']]) banner(k,x,4,1.150,{fill,high:18}); tower(k,-26,2,12,40,{wall:'cloud',roof:'water'}); tower(k,26,2,12,40,{wall:'cloud',roof:'water'}); k.at(0,4,1.450,() => dome(k,0,0,.95,)); k.form(oval(0,10,14,4),'wood',{line:1.200}) })
    cloud(k,-46,34,72,16); cloud(k,46,36,80,16)
  }},
  {id:890, x:2126, y:705, scale:1.25, r:96, draw(k) {
    k.ground(()=>{
      for (const [x,y,w,h] of [[-83,52,14,39],[-60,62,8,36],[-22,73,31,42],[15,71,11,38],[47,67,18,40],[76,60,8,39],[91,48,6,36]]) fall(k,x,y,w,h)
      k.flat('M-14 -2Q35 4 15 36L-40 38Q0 29 -14 -2','water')
    })
    k.form(oval(-36,-65,38),'coral')
    k.form('M-104 1C-73 -21 -65 -61 -55 -78L-41 -79C-30 -54 -14 -34 19 -15L36 0Z','navy')
    k.flat('M-105 1Q-61 -46 -54 -75L-45 -63L-73 -9L-54 -23L-68 -2Z','water')
    k.form('M-72 -44L-55 -78L-41 -79L-17 -44L-35 -53L-34 -43L-46 -55L-53 -38L-54 -56Z','cloud')
    k.strokes(['M-46 -52L-60 -16','M-34 -39L-21 -23','M-57 -72L-69 -50'],1.6,'ice')
    cloud(k,-65,-28,90,13)
    cloud(k,-10,-61,47,10)
    k.form('M8 11L17 -34H67L83 9Z','stone')
    k.dots('M55 -34H67L83 10H54Z',.48)
    k.strokes(['M13 -10H52L60 6','M17 -26L60 -25L66 -14L72 -15','M26 -25L24 -12M41 -23L40 -10M48 -8V0'],1.1)
    k.line('M42 -117V-143',2.8)
    k.form(oval(42,-132,4),'straw')
    for (let i=4;i>=0;i--) k.at(42,-30-i*18,1-i*.116,()=>{
      k.form(box(-22,-18,44,21),'wall')
      k.dots(box(7,-18,14,20),.31)
      k.flat(box(-22,-12,44,8),'timber')
      for (let u=-18;u<=18;u+=6) k.flat(box(u,-11,2,6),'straw')
      k.form('M-35 -21Q-17 -19 0 -33Q18 -18 35 -21Q20 -8 -35 -21Z','navy',{line:2})
      k.line('M-31 -20Q-11 -18 0 -29Q10 -17 29 -20',1.7,'ice')
      k.form('M-14 -14L0 -25L14 -14Z','rock')
    })
    pagoda(k,-9,9,1.14,{roof:'navy',floors:3})
    roofs(k,[[6,16,.68,'night'],[25,14,.67,'navy'],[50,17,.8,'rock'],[-15,25,.64,'navy']])
    trees(k,[[-82,10,1.37],[-20,0,.81],[79,-4,1.34],[64,17,.95],[37,25,.76],[-65,20,1.12]],blossom)
    gate(k,-44,27,1.46,{fill:'rock'})
    k.form('M-22 32Q0 8 24 29L21 33Q1 17 -18 36Z','rock')
  }},
  {id:895, side:true, x:2390, y:860, scale:1.15, r:30, draw(k) { tree(k,-14,2,.9); k.flat(oval(-18,-16,1.700)+oval(-11,-20,1.700)+oval(-9,-13,1.700),'red'); k.at(10,8,1,() => { k.form('M-7 0V-17Q-6 -21 -2.500 -23V-31H2.500V-23Q6 -21 7 -17V0Z','leaf',{line:1.300}); k.form('M-7 -4V-14H7V-4Z','cloud',{line:1}); k.form('M-3 -34H3V-31H-3Z','gold',{line:1}); k.dots('M2 0V-23Q6 -21 7 -17V0Z',.35) }) }},
  {id:907, side:true, x:1992, y:404, scale:1.16, r:30, draw(k) { k.at(0,6,1,() => { k.form('M-14 0V-10H14V0Q0 4 -14 0Z','pink'); k.form('M-14 -10Q0 -15 14 -10Q12 -5 9 -8Q7 -3 3 -7Q0 -2 -4 -7Q-7 -3 -10 -7Q-13 -5 -14 -10Z','cloud',{line:1.200}); for (const x of [-7,0,7]) { k.form(`M${x-1.300} -11V-20H${x+1.300}V-11Z`,'gold',{line:.9}); k.form(`M${x} -26Q${x+2.600} -21 ${x} -20Q${x-2.600} -21 ${x} -26Z`,'orange',{line:.8}) } }); banner(k,-21,8,.8,{fill:'red'}) }},
  {id:1029, side:true, x:2275, y:431, scale:1.21, r:34, top:'stone', draw(k) { k.form('M-24 6V-26H24V6H16V-16Q0 -24 -16 -16V6Z','red'); k.dots('M4 -26H24V6H16V-16Q10 -20 4 -21Z',.34); k.form('M-16 6V-2H16V6Z','wood',{line:1.200}); for (const [x,y,s] of [[-4,-28,1],[12,-34,.8],[-20,-36,.7]]) k.at(x,y,s,() => { k.form(oval(-2,0,3,2.300)+oval(7,-2,3,2.300),'ink',{line:0}); k.strokes(['M.7 0V-13','M9.700 -2V-15'],1.500); k.strokes(['M.7 -12L9.700 -14.500'],2.600) }); k.strokes(['M0 -2V-11'],1.200); k.form(oval(0,-12,1.700),'silver',{line:.9}) }},
  {id:1086, x:2550, y:676, scale:1.39, r:82, top:'cloud', draw(k) {
    k.ground(()=>{
      for (const s of [-1,1]) k.at(0,0,1,()=>{
        k.line('M6 17L17 25H39L48 16H67M26 6H68L80 -3',2,'navy')
        for (const x of [49,61,73]) k.form(oval(x,23-x%7,3),'water')
      },{flip:s<0})
    })
    cloud(k,-32,-53,93,26,{fill:'pink'})
    cloud(k,46,-45,72,17)
    k.form('M-42 -8C-41 -60 -19 -91 0 -92C25 -93 42 -48 42 -7Q0 28 -42 -8Z','ice')
    k.shade('M-40 -7C-40 -55 -21 -90 0 -91C25 -93 42 -48 42 -7Q0 26 -40 -7Z',u=>(u-.39)*.84,{tint:'navy'})
    k.line('M-32 -36Q-28 -64 -10 -78',4,'cloud')
    k.form('M-41 -20L-29 -26L-17 -12L-6 -23L6 -11L21 -25L30 -17L42 -25L40 7Q0 25 -40 7Z','cloud')
    k.flat('M-9 14V1Q0 -15 9 1V14Z','night')
    k.line('M0 -92V-120',2.6)
    k.form(oval(0,-121,5),'rock')
    for (const flip of [true,false]) k.at(0,0,1,()=>{
      k.strokes(['M11 -127Q17 -122 11 -114','M17 -133Q29 -121 17 -109'],2.1)
      k.form('M45 6V-25A13 13 0 0 1 71 -25V6Z','pink')
      k.dots('M58 -36Q72 -34 71 -25V6H58Z',.34)
      k.form(oval(56,-20,6),'navy')
      k.form('M70 -20H82V2H76V-14H70Z','silver')
      cloud(k,56,11,45,12)
    },{flip})
    k.at(1,-44,1,()=>{
      k.line(oval(0,0,63,12),2,'navy')
      k.form(oval(-49,8,5),'orange')
      k.form(oval(21,-11,6),'leaf')
    },{turn:-.26})
  }},
  {id:1156, x:2507, y:355, scale:1.23, r:98, top:'leaf', draw(k) {
    // The branch tips are the support for the second paper fold.
    k.form('M-66 20Q-11 0 -27 -59L-68 -96L-71 -121L-61 -120L-55 -103L-29 -89L-41 -141L-31 -144L-15 -113L5 -172L15 -171L9 -103L45 -130L66 -152L73 -141L47 -109L78 -110L85 -124L94 -118L81 -94L45 -86Q16 -67 17 -30Q20 5 65 21L29 16L32 27L9 16L1 26L-12 16L-34 25L-30 12Z','wood',{line:2.5})
    k.flat('M-10 20Q-27 -17 -14 -71L-30 -90L-10 -82L0 -120L2 -82L39 -116L15 -77L55 -93Q-7 -50 24 11L4 -2L-2 17Z','timber')
    k.strokes(['M-55 16Q-15 -1 -21 -33','M-16 -40Q-11 -73 -34 -80','M-8 -11Q-14 -36 2 -62','M-4 -36L0 -16','M10 -49Q3 -15 20 9'],2.3,'straw')
    k.line('M-60 -36Q-25 -12 45 -48M-60 -41Q-25 -17 45 -53',1.35)
    k.strokes(['M-48 -36V-30M-36 -32V-27M-24 -31V-26M-12 -32V-27M0 -34V-29M12 -38V-33M24 -43V-38M36 -48V-43'],1.2)
    for (const [x,y,s] of [[-61,-34,1.03],[49,-48,.91],[-49,12,1],[-68,21,.85],[38,16,1.07],[60,22,.86],[-26,26,.76]]) m.gable(k,x,y,18*s,10*s,{roof:'straw',wall:'timber',glass:'wall',rows:1})
    trees(k,[[-85,10,.88],[-73,3,.77],[65,3,.93],[83,10,1.14],[89,13,.83],[-12,12,.54]],pine,{snow:true})
    banner(k,3,31,.97,{fill:'orange'})
  },
  crown(k) {
    for (const [x,y,rx,ry,fill] of [[-40,-130,59,39,'pine'],[43,-141,67,44,'pine'],[3,-176,63,39,'leaf'],[-78,-109,40,26,'leaf'],[74,-122,37,29,'leaf'],[4,-140,63,32,'leaf']]) {
      const leaves = m.puffs(x,y,rx,ry,19,k.roll,.21)
      k.form(leaves,fill,{line:2})
      k.shade(leaves,(u,v)=>(u*.4+v*.75-.55)*1.3,{tint:'abyss'})
      for (let j=0;j<7;j++) {
        const a = k.roll.of(-.65,.42)*rx+x, b=k.roll.of(-.57,.14)*ry+y
        k.line(`M${a} ${b}q2 -5 5 0q1 -4 5 1`,1.7,j%2 ? 'pine' : 'wall')
      }
    }
    for (const [x,y] of [[-92,-106],[68,-120],[85,-100],[-47,-134],[24,-121]]) k.line(`M${x} ${y}q-6 21 5 34`,2.4,'pine')
  }}
]

// The cloud bank beyond the last harbour leaves room for future chapters.
const beyond = [[2131,199],[2060,266],[2000,129]]
const newland = k => { palm(k,-22,2,.8); rock(k,-6,-6,1.2); trees(k,[[18,-4,.8],[30,5,.7]]); banner(k,4,8,1.3,{fill:'straw'}) }
const via = {
  4:[[350,1464]], 9:[[313,1265]], 19:[[243,1135]], 31:[[292,973]], 45:[[305,840]], 46:[[309,639]],
  62:[[267,427],[440,356]],64:[[732,264]],68:[[904,206]],70:[[1106,238]],78:[[1283,308]],92:[[1470,230]],
  144:[[1707,393],[1733,554]],153:[[1464,681]],207:[[1162,696]],227:[[929,732]],264:[[890,864]],313:[[1201,984]],
  337:[[1462,993]],385:[[1584,1046],[1512,1157]],408:[[1496,1295]],418:[[1297,1329]],422:[[1112,1245]],
  459:[[920,1195]],490:[[713,1303],[718,1419]],517:[[922,1508]],523:[[1219,1467],[1376,1466]],
  579:[[1720,1510],[1850,1490],[1958,1453]],629:[[2214,1483]],751:[[2540,1325]],783:[[2484,1171],[2322,1167]],
  878:[[2027,1076],[1920,943]],890:[[1980,800]],1086:[[2352,747]],1156:[[2664,515]]
}

export function plan(arcs) {
  let more = 0
  return {size, folds:[6,2], zoom:1.17, via, places:arcs.map(({id,extra}) => {
    const place = places.find(p => p.id===id)
    if (place) return place
    const i = more++, [x,y] = beyond[i] ?? [1932+i*71%355,112+i*53%212]
    return {id,side:extra,x,y,scale:extra || i>=beyond.length ? .8 : 1.15,r:43,draw:newland}
  })}
}

// An unprinted sheet has faint soundings. Colour spreads in rings of
// halftone along the travelled route. The two still channels have no waves.
const channels = [506,1924]
const seas = [
  ['sea','M0 0H620V1780H0Z'],
  ['trade','M610 0H1840V1780H610Z'],
  ['mistSea','M610 479C972 534 1224 291 1840 465V1250H610Z'],
  ['swell','M610 702C1132 883 1356 575 1840 807V1780H610Z'],
  ['trade','M610 1180C954 960 1357 1255 1840 1000V1780H610Z'],
  ['dusk','M610 1454C875 1262 1434 1481 1840 1274V1780H610Z'],
  ['ocean','M1830 0H2800V1780H1830Z'],
  ['deep','M1830 523C2100 309 2500 677 2800 302V1000C2520 1337 2180 902 1830 1130Z'],
  ['ocean','M1830 0H1870V1780H1830Z']
]
function water(k, {places,tone,way,count}) {
  const {pen} = k, [w,h] = size, charted = places.filter(p=>tone(p.id)>0)
  k.flat(box(0,0,w,h),'paper')
  if (!charted.length) return
  const path = new Path2D()
  for (const p of charted) {
    const r = p.r*p.scale
    path.moveTo(p.x+r,p.y)
    path.arc(p.x,p.y,r,0,TAU)
  }
  for (const route of way.slice(0,count)) route.forEach(([x,y],i) => path[i?'lineTo':'moveTo'](x,y))
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  for (const [tint,d] of seas) {
    if (charted.length===places.length) k.flat(d,tint)
    else k.clip(d,()=>{
      for (const [width,part] of [[443,.12],[391,.31],[347,.55],[305,.75],[265,1]]) {
        pen.strokeStyle = part<1 ? k.screen(part,tint) : k.color(tint)
        pen.lineWidth = width
        pen.stroke(path)
      }
    })
  }
  pen.restore()
}

// Contour lines follow the bays, not the box of the painting.
function soundings(k, p) {
  const {pen} = k, wild = p.x>1880, outline = shore(p)
  if (!outline) return
  const path = k.path([outline])
  pen.save()
  pen.lineJoin = 'round'
  for (const [width,shade] of [[46,.16],[32,.38],[17,.6],[8,.94]]) {
    pen.globalAlpha = k.tone ? shade : .38
    pen.strokeStyle = k.color(k.tone ? wild ? 'surf' : 'shallow' : 'ink')
    pen.lineWidth = width+1.6
    pen.stroke(path)
    pen.strokeStyle = k.color(k.tone ? wild ? 'reef' : 'sea' : 'paper')
    pen.globalAlpha = k.tone ? .78 : 1
    pen.lineWidth = width
    pen.stroke(path)
  }
  pen.restore()
}

// Traced clockwise, so the seaward edge can be extruded into a cliff.
const coasts = {
  1:[[-69,2],[-39,-22],[0,-30],[43,-17],[53,-10],[69,-3],[45,3],[16,8],[-5,18],[-38,15],[-27,24],[9,32],[44,29],[12,42],[-41,37],[-59,24]],
  4:[[-65,-8],[-33,-21],[6,-24],[54,-14],[63,6],[41,22],[22,21],[32,9],[-6,6],[-25,12],[-22,25],[-7,32],[-35,30],[-60,20]],
  9:[[-62,14],[-54,-5],[-25,-28],[12,-24],[46,-17],[59,6],[45,9],[22,21],[-9,24],[-20,18],[-48,22]],
  31:[[-72,3],[-38,-19],[27,-26],[58,-14],[64,-1],[51,5],[59,14],[32,20],[-5,12],[-34,28],[-49,16]],
  45:[[-69,-1],[-48,-21],[0,-28],[48,-21],[69,-1],[59,13],[25,24],[-31,23],[-57,14]],
  46:[[-65,14],[-32,-11],[13,-16],[27,-8],[60,-12],[44,5],[7,19],[-21,9]],
  54:[[-50,-8],[-24,-4],[16,-6],[46,-14],[35,9],[-30,12]],
  64:[[-71,-4],[-34,-26],[0,-15],[35,-26],[63,-8],[46,12],[56,28],[22,18],[0,30],[-37,26],[-44,15],[-64,13]],
  68:[[-50,6],[-34,-18],[44,-15],[49,8],[6,22],[-43,17]],
  70:[[-74,-6],[-37,-31],[31,-28],[61,-9],[75,7],[64,14],[59,28],[22,29],[-12,14],[-41,26],[-65,15]],
  78:[[-79,9],[-47,-25],[-18,-20],[-2,-34],[30,-28],[62,-12],[74,13],[51,25],[27,22],[14,32],[-14,21],[-30,27],[-50,17]],
  92:[[-104,16],[-87,-13],[-44,-39],[-5,-32],[24,-38],[76,-19],[103,4],[80,11],[57,31],[15,34],[-9,45],[-46,30],[-75,32]],
  144:[[-78,0],[-45,-21],[-9,-16],[26,-26],[61,-19],[57,2],[60,19],[38,27],[9,21],[-31,33],[-51,19]],
  196:[[-49,-5],[-32,-21],[9,-19],[33,-15],[47,0],[32,19],[11,20],[0,10],[-5,22],[-33,14]],
  207:[[-90,0],[-54,-11],[-16,-8],[24,-15],[62,-10],[89,-1],[70,10],[34,14],[-2,11],[-61,14]],
  227:[[-89,7],[-59,-12],[0,-28],[47,-20],[91,4],[75,16],[47,24],[0,31],[-42,25]],
  313:[[-74,6],[-43,-20],[-6,-15],[33,-22],[58,-9],[70,14],[22,26],[-9,23],[-48,32]],
  337:[[-87,19],[-66,-17],[-31,-13],[22,-26],[76,-17],[84,11],[61,24],[13,21],[-8,28],[-42,19]],
  408:[[-67,0],[-21,-27],[33,-20],[69,0],[52,19],[12,25],[4,21],[-22,28],[-62,17]],
  459:[[-91,8],[-76,-20],[-14,-37],[46,-30],[83,-12],[87,20],[58,39],[35,39],[44,24],[28,14],[-7,10],[-43,17],[-53,36],[-36,44],[-65,44]],
  490:[[-65,10],[-28,-18],[34,-10],[55,14],[22,26],[-26,18]],
  579:[[-84,-2],[-49,-23],[-19,-19],[14,-26],[58,-19],[85,4],[62,29],[33,27],[4,36],[-17,22],[-56,26]],
  629:[[-103,14],[-79,-8],[-54,-28],[-6,-14],[20,-26],[72,-19],[84,-3],[97,11],[53,25],[12,38],[-25,35],[-65,27]],
  783:[[-93,4],[-72,-17],[-46,-12],[-9,-28],[45,-21],[86,-13],[97,7],[60,17],[42,30],[17,24],[-5,34],[-61,27],[-64,17]],
  890:[[-106,-3],[-76,-27],[-32,-31],[14,-23],[65,-27],[100,-8],[95,13],[73,27],[37,32],[1,40],[-54,30],[-78,18]],
  1086:[[-85,10],[-72,-20],[-28,-29],[6,-24],[48,-31],[88,-6],[72,10],[78,20],[49,30],[17,26],[4,34],[-41,28]],
  1156:[[-113,2],[-68,-24],[-37,-20],[10,-28],[65,-17],[98,-6],[115,14],[64,25],[36,37],[-11,33],[-50,38],[-65,23]]
}
const heights = {1:3,4:7,9:30,31:2,45:5,46:1,54:21,64:5,68:13,70:6,78:10,92:3,144:20,196:13,207:4,227:9,313:4,337:11,408:19,459:8,490:2,579:8,629:14,783:8,890:35,1086:6,1156:17}
function coast(p) {
  const points = coasts[p.id]
  if (points) return [54,68,144,890,1086].includes(p.id) ? points : flow(points,true)
  return m.coast(dice(p.id),p.r*1.14,p.r*.48,{n:10,rough:.27})
}
function shore(p) {
  if (p.shore) return {raft:oval(0,16,50,16),hole:oval(0,18,89,32),roots:oval(0,10,p.r*.97,26),deep:oval(0,6,56,18),bubble:oval(0,34,64,28)}[p.shore]
  return m.shifted(coast(p),0,heights[p.id] ?? 6)
}
function beach(k,p) {
  if (!p.shore) {
    const high = heights[p.id] ?? 6
    const cliff = ({9:'rock',54:'cliff',78:'ice',144:'rock',337:'night',408:'rock',783:'wood',890:'cliff',1086:'silver',1156:'rock'})[p.id]
    m.land(k,coast(p),{top:p.top,high,cliff,beach:high<6 && p.id!==31 ? 'sand' : null})
  }
}

// Two red spines divide the chart. Eight to ten ridges on folded strips
// share hinges, so the number of canvases stays small even late in the trip.
function ridge(k,x,y,w,h,lean,snow) {
  k.at(x,y,h/100,()=>{
    const shape = 'M-48 0L-37 -29L-28 -35L-25 -53L-16 -57L-5 -92L3 -100L12 -78L19 -74L23 -57L35 -34L34 -24L48 0L21 -4L10 3L-11 -5L-29 1Z'
    k.form(shape,'rock',{line:2})
    k.flat('M-42 -9L-28 -34L-24 -49L-12 -55L0 -92L-3 -64L-18 -26L-16 -42Z','coral')
    k.flat('M4 -98L12 -77L18 -73L22 -55L34 -34L33 -24L46 -1L21 -5L11 2L5 -25L10 -19L4 -57L3 -40L-5 -34L1 -68L-5 -57Z','cliff')
    k.dots('M4 -95L13 -69L17 -70L24 -42L34 -28L44 -2L21 -6L11 1L12 -19L7 -46L15 -40Z',.43)
    k.strokes(['M-28 -29L-19 -47L-21 -31L-30 -15','M-18 -13L-8 -35L-12 -18L-6 -25','M8 -77L19 -43L21 -36L18 -32L26 -13','M1 -39L3 -20L-2 -13','M29 -22L36 -7'],1.6)
    if (snow) {
      k.form('M-16 -57L-5 -92L3 -100L12 -78L19 -74L23 -57L15 -65L10 -59L4 -71L-5 -66L-7 -74Z','cloud',{line:1.55})
      k.flat('M3 -98L11 -77L18 -73L21 -61L15 -66L11 -61L4 -73L1 -72Z','ice')
    }
  },{wide:w/h,turn:lean})
}
// Each range has a fixed, jagged shoreline and a few raised ridges.
// A stack of peaks shares a single hinge like the scenery in a toy theatre.
function divide(k,x,y,end,peaks,id,folds = false) {
  const rand = dice(end), n = Math.round((end-y)/23), east = [], west = []
  for (let i=0;i<=n;i++) {
    const t = i/n, cy = y+(end-y)*t, mid = Math.sin(cy*.018)*12, half = rand.of(39,70)*Math.min(1,.34+Math.sin(t*Math.PI)*3.2)
    east.push([mid+half,cy])
    west.push([mid-half,cy])
  }
  const bank = [...east,...west.reverse()]
  k.at(x,0,1,()=>{
    k.line(bank,22,'shallow')
    k.line(bank,15,'deep')
    k.line(bank,13,'foam')
    k.form(bank,'rock')
    k.clip(bank,()=>{
      k.flat(flow(east.map(([a,b],i)=>[a*.39-14*Math.cos(i),b])).concat([[110,end],[110,y]]),'cliff')
      k.dots(bank,.17)
      for (let i=0;i<west.length-1;i++) {
        const [a,b] = west[i]
        k.flat([[a,b],[a+22,b-34],[a+6,b+1],[a+12,b-3],[a+6,b+8]],'coral')
      }
    })
    for (const [px,py] of east.filter((_,i)=>i%4===2)) rock(k,px+10,py,.67,'rock')
    const draw = ()=>{
      peaks.forEach(([a,b,w,h,lean,snow,drift],i)=>{
        ridge(k,a,b,w,h,lean,snow)
        if (drift) cloud(k,drift,b-h*.31,w*.9,16,{dots:.4})
      })
    }
    if (folds) k.stand(id,draw)
    else draw()
  })
}

function divides(k,tone) {
  k.seed(62)
  k.tone = tone(62)
  divide(k,599,45,115,[[27,100,70,53,.13],[-12,116,77,65,-.14,true,-42]])
  divide(k,599,416,1070,[
    [18,533,86,100,.18],[0,591,113,123,-.21,true,28],[-22,658,77,92,-.16],
    [20,743,93,164,.09,true],[-20,769,76,88,-.08],[-7,925,97,186,-.12,true,-36],
    [32,944,72,93,.12],[2,1028,123,128,.07,false,25]
  ],62,true)
  divide(k,599,1058,1738,[
    [15,1195,110,137,-.09,true],[-26,1250,92,117,-.18,false,-40],[21,1390,75,170,.11,true],
    [-16,1431,79,118,.09],[15,1480,100,84,-.09,false,22],[-13,1597,109,174,-.11,true],
    [14,1710,103,159,.14,true,-40]
  ],62,true)
  k.seed(523)
  k.tone = tone(523)
  divide(k,1825,43,755,[
    [-7,168,103,115,.14,true],[24,270,77,145,-.12,true,-28],[-11,323,125,124,-.18],
    [11,431,114,169,.06,true,43],[-19,504,79,128,.19],[-5,689,96,189,-.16,true,28],
    [34,707,84,108,.13]
  ],523,true)
  divide(k,1825,943,1440,[
    [-7,1101,104,144,-.07,true,31],[34,1120,66,79,.1],
    [1,1214,96,159,.14,true],[-18,1283,94,104,-.26,false,-36],
    [13,1408,113,175,.07,true,38]
  ],523,true)
  divide(k,1825,1527,1735,[[0,1695,117,166,.14,true],[-29,1704,84,87,-.22,false,-46]])
  k.at(1825,1497,1,()=>{
    k.form('M-80 17L-59 -62L-27 -104L23 -113L48 -82L74 7L42 25L32 10Q-3 -86 -39 7L-46 28Z','rock')
    k.flat('M-45 19Q-2 -138 47 20L34 23Q0 -62 -40 19Z','cliff')
    k.flat('M-40 12Q-10 -81 37 2L5 9Z','abyss')
    for (let i=0;i<5;i++) rock(k,48+i*6,7-i*4,.58,'rock')
    k.line('M-81 19Q-54 9 -41 22M37 18Q63 6 79 17',3,'foam')
  })
}

// The last ocean. Whitewater, rolling breakers and an eye of calm.
function breaker(k,x,y,s,flip) {
  k.at(x,y,s,()=>{
    k.form('M-97 17Q-49 14 -33 -30Q-18 -77 28 -69Q56 -65 56 -39Q41 -58 23 -41C-2 -15 31 16 81 20L47 24L61 30L15 25L6 32L-44 20L-40 29Z','ocean',{tint:'abyss',line:1.9})
    k.flat('M-88 17Q-37 14 -27 -36Q-5 -81 46 -54C0 -65 9 2 -57 16Q-24 13 -2 -12Q4 14 51 20L-11 13L2 22L-43 14Z','swell')
    k.strokes(['M-58 11Q-29 1 -18 -29Q-4 -64 31 -55','M-37 9Q-19 2 -5 -19','M-44 17L-8 22M8 -19Q9 11 47 16','M-87 13Q-53 11 -45 -8'],2.4,'surf')
    k.form('M-46 -14Q-39 -28 -32 -28Q-33 -42 -25 -44Q-22 -63 -10 -60Q-7 -74 10 -71Q23 -81 35 -66Q45 -69 51 -60Q66 -56 59 -38Q59 -52 48 -50Q51 -39 44 -36Q46 -46 36 -46Q28 -40 24 -34Q25 -43 34 -50Q24 -54 16 -45L16 -54Q7 -54 -1 -43Q-2 -50 2 -54Q-12 -51 -18 -33L-20 -39Q-31 -26 -30 -15L-36 -21Z','foam',{tint:'deep'})
    k.strokes(['M-20 -49Q-9 -63 1 -62M6 -66Q21 -70 30 -62M41 -61L49 -55'],2,'surf')
    for (const [a,b,r] of [[74,-44,3],[61,-26,2],[36,-22,4],[33,-15,2],[17,-80,2],[-39,-54,4],[-28,-67,2],[-47,-24,2],[48,5,4],[57,8,2],[-6,-84,3]]) k.flat(oval(a,b,r),'foam')
  },{flip})
}
function weather(k,chart) {
  const {tone,t} = chart
  k.seed(37)
  k.tone = tone(1086)
  for (const [x,y,s,flip] of [[2685,908,.86],[2548,957,.52,true],[2460,849,.27],[2673,524,.52],[2075,176,.44,true]]) breaker(k,x,y,s,flip)
  k.tone = tone(890)
  breaker(k,2004,541,.61)
  breaker(k,2275,595,.42,true)
  k.tone = tone(629)
  breaker(k,2610,1695,1.35,true)
  breaker(k,2422,1624,.69,true)
  breaker(k,2712,1401,.48)
  k.tone = tone(579)
  breaker(k,1898,1365,.41)
  k.tone = tone(783)
  breaker(k,2260,1290,.34,true)
  for (const [x,y,r] of [[2071,915,87],[2435,466,64],[2450,1207,42]]) {
    k.at(x,y,r/100,()=>{
      k.flat(oval(0,0,66,21),'abyss',.66)
      for (let i=0;i<5;i++) k.at(0,0,1-i*.174,()=>{
        k.line('M-100 -5C-56 -57 126 -33 84 1Q46 25 -45 15',3.3,'surf')
        k.line('M98 9C33 51 -119 23 -74 -7Q-49 -22 -12 -15',2.4,'foam')
      },{flip:i%2})
    },{turn:-.17})
  }
  k.tone = tone(153)
  for (const [x,y,w,h] of [[1215,425,126,21],[1141,451,87,18],[1391,437,77,13],[946,524,134,29],[900,554,75,13],[1467,587,64,16]]) {
    k.flat(oval(x+27,y+21,w*.48,h*.27),'deep',.36)
    cloud(k,x,y,w,h,{dots:.47,line:1.1})
  }
  k.tone = tone(337)
  for (const [x,y,s] of [[1394,704,.68],[1029,811,.41],[1502,1065,.57]]) k.at(x,y,s,()=>{
    k.form('M0 -4L-19 22L-1 19L-13 45L23 10L7 12L18 -5Z','wall')
    cloud(k,0,0,112,37,{fill:'night'})
    cloud(k,-51,4,50,16,{fill:'mist'})
    k.strokes(['M-29 12L-48 38M-33 10L-49 33M30 7L21 23M45 6L23 40'],1.5,'indigo')
  })
  k.tone = tone(385)
  for (const [x,y,r] of [[1332,1127,14],[1367,1102,6],[1335,1090,4],[1492,1188,13],[1712,1280,12],[1698,1241,6],[1533,1138,9],[1344,1416,18],[1373,1399,8]]) m.bubble(k,x,y,r)
  k.tone = tone(1086)
  // The uncharted waters are kept pale even when the last stop is known.
  for (const [x,y,w,h] of [[2049,194,225,53],[2167,236,206,64],[2098,261,175,41],[2233,164,203,44],[2052,304,258,58]]) {
    cloud(k,x,y,w,h,{fill:'mist',dots:.56})
  }
  k.at(2233,249,.95,()=>{
    k.form('M-16 5C-38 -19 -31 -40 -18 -58C-11 -76 3 -90 -19 -95L-9 -101Q-14 -115 -37 -106Q-20 -132 5 -118L24 -134L19 -114Q35 -92 23 -75Q5 -45 16 -13L35 2Z','pine')
    k.form('M-11 -99L-30 -97Q-46 -98 -42 -112Q-38 -120 -24 -114Q-11 -129 8 -109L-1 -102Z','leaf')
    k.flat(oval(-13,-112,2.4),'ink')
    k.strokes(['M-38 -108H-32M-37 -102Q-29 -100 -23 -105M-20 -42L-5 -39M-21 -31L-8 -27M-18 -18L-6 -15'],2)
    cloud(k,4,14,137,37)
  })
  k.tone = 1
  for (const [x,y] of beyond) if (!chart.places.some(p=>p.x===x && p.y===y)) k.write('?',x,y,36,{align:'center',edge:'paper'})
  k.write(t('Nie wieder!','Never again!'),2522,835,19,{align:'center',turn:-.11,edge:'paper'})
}

// Bits of the navigator's log that reward a closer look.
function notes(k,{t,tone}) {
  k.tone = 1
  k.seed(1101)
  k.at(940,1620,1,()=>{
    k.line(oval(0,0,83,74),6,'#cd9954')
    k.line(oval(-4,1,85,76),2,'#ac8253')
    k.dots(oval(0,0,81,73),.16,'wood')
    for (let i=0;i<13;i++) k.flat(oval(k.roll.of(-48,72),k.roll.of(70,87),k.roll.of(1,5)),'wood',.66)
  })
  k.at(1017,1650,1,()=>{
    k.strokes(['M-6 -8L24 25M25 -9L-4 22'],4,'rock')
    k.line('M-51 -41Q-90 -64 -108 -15Q-110 8 -55 0L-14 3',1.8)
    k.flat(m.puffs(-50,-37,17,14,9,k.roll,.62),'ink')
    for (let i=0;i<24;i++) k.flat(oval(k.roll.of(-82,-13),k.roll.of(-72,-10),k.roll.of(.8,2.8)),'ink')
  })
  k.write(t('Hier hat es gehagelt','Hailstones here'),1079,1634,17,{align:'center',edge:'paper',turn:-.17})
  k.tone = tone(19)
  k.at(480,1123,.81,()=>{
    k.form('M-6 7Q-6 -16 -37 -25Q-57 -33 -55 -58Q-45 -63 -16 -43L0 -29Q16 -54 48 -56Q53 -28 30 -20Q10 -15 8 6Z','navy')
    k.strokes(['M-49 -51L-28 -29M-37 -44L-15 -28M39 -50L14 -23M31 -47L9 -28'],2,'water')
    cloud(k,1,12,70,19)
  })
  k.tone = tone(31)
  k.at(183,1002,1,()=>{
    for (let i=0;i<24;i++) k.flat(oval(17+i*3.1,-i*3.8+Math.sin(i*.18)*13,1.5),'navy')
    k.form('M-9 13V-5L-4 -10V-19H4V-10L9 -5V13Q4 19 -9 13Z','pine')
    k.form(box(-4,-24,9,6),'wood')
    k.form(box(-6,-4,12,14),'wall')
    k.strokes(['M-4 -1H3M-4 3H4M-4 7H1'],.9)
  },{turn:.54})
  k.tone = tone(517)
  k.at(1175,1398,.85,()=>{
    k.form('M-34 -11L-13 -6L1 -28L17 -6L34 -10L19 6H-15Z','paper')
    k.line('M-32 -11L-2 0L32 -10M-13 -6L-1 -2L17 -6M2 -26L0 0',1.3)
    k.line('M-22 -4L5 3L22 -3',2,'rock')
    m.ripples(k,2,12)
  })
  k.tone = tone(1)
  ship(k,84,1354,.94,{flag:'navy'})
  for (const [x,y,s] of [[200,932,.6],[212,941,.46],[261,625,.73],[302,616,.52],[1069,265,.54],[1601,181,.74],[2229,1470,.92],[2366,413,1],[2360,399,.66]]) {
    k.tone = tone(x>1800 ? 1086 : x>620 ? 92 : 1)
    k.at(x,y,s,()=>k.line('M-17 -6Q-4 -8 0 0Q5 -10 17 -8',2,'ink'))
  }
}
// A corner of the deck, the chart heading and the measuring marks are
// printed even on the first day of the voyage.
function deck(k) {
  k.at(38,1742,1,()=>{
    k.form('M0 -128Q160 -96 452 -3L454 0H0Z','timber',{line:3})
    k.flat('M0 -106L400 0H264L0 -72Z','ink')
    k.form('M0 -138Q128 -118 475 0H404Q130 -82 0 -99Z','wood',{line:3})
    k.dots('M0 -119Q170 -81 440 0H405Q144 -76 0 -99Z',.43)
    k.strokes(['M8 -133Q115 -113 204 -84M121 -99L224 -71M253 -64L401 -17','M9 -48L142 -19M44 -62L78 -54M253 -37L291 -23'],2.3,'coral')
    for (let i=0;i<5;i++) k.at(225+i*14,-61+i*4,1,()=>{
      k.form('M-16 29Q-8 -22 13 -15L22 -8Q7 -9 -2 32Z','sand',{line:2})
      k.strokes(['M-10 5L-1 16M-6 -4L4 6M2 -12L12 -4'],1.6)
    })
    k.form('M8 -211H60L66 -19L14 -23Z','timber',{line:3})
    k.flat('M12 -205H25L32 -24H15Z','wood')
    k.form(box(5,-213,61,17),'ink')
    k.line('M53 -198L88 -198Q113 -202 113 -168',8)
    k.form(oval(112,-157,11,14),null,{line:4})
    k.form('M65 -118L92 -143H131L157 -118Z','navy',{line:3})
    k.flat('M70 -118L94 -141H107L94 -118Z','ice')
    k.form('M71 -116H150L139 -42L84 -43Z','orange',{line:4})
    k.flat('M89 -112L125 -111L115 -54H84Z','straw')
    k.flat('M94 -50C78 -78 108 -84 102 -102Q133 -73 118 -50Z','cloud')
    k.line('M77 -112L137 -45M144 -113L84 -45',3)
    k.form('M84 -49H140L147 -35H75Z','ink')
    k.line('M83 -42H123',2.4,'coral')
    for (const [x,y] of [[15,-173],[44,-152],[23,-91],[177,-79],[308,-43]]) k.form(oval(x,y,5),'stone')
  })
}

function legend(k,t,words) {
  k.at(276,224,1,()=>{
    const disc = oval(0,0,131)
    k.form(disc,'paper',{line:2.4})
    k.line(oval(0,0,122),1.3)
    k.line(oval(0,0,115),3)
    for (let i=0;i<60;i++) k.at(0,0,1,()=>k.line(i%5 ? 'M0 -123V-129' : 'M0 -116V-129',1.8),{turn:TAU*i/60})
    for (const flip of [true,false]) k.at(0,0,1,()=>{
      k.strokes(['M86 -74Q126 -123 190 -90Q154 -95 119 -76Q148 -90 177 -66Q137 -79 100 -55','M86 78Q120 97 158 77Q142 98 102 96M125 -55L144 -61'],2.8)
      k.flat('M100 -86Q136 -109 171 -96Q129 -99 100 -76M91 87L130 99L85 95Z','navy')
    },{flip})
    k.form(oval(0,-95,15),'navy')
    for (const [x,y] of [[0,-102],[-6,-91],[6,-91]]) k.form(oval(x,y,4.2),'paper')
    k.line('M0 101V76M-23 88Q0 113 23 88M-12 81H12',3.3)
    k.flat('M-27 83L-17 87L-25 95ZM27 83L17 87L25 95Z','ink')
  })
  title(k,276,224,332,'One Piece',[],{size:52,above:t('Seekarte','Sea chart')})
  k.write(words[0],276,290,18,{align:'center',most:178})
  compass(k,1295,1617,101)
  for(const [letter,x,y] of [[t('W','W'),1180,1625],[t('O','E'),1410,1625],[t('S','S'),1295,1738]]) k.write(letter,x,y,18,{align:'center',edge:'paper'})
  deck(k)
  const [w,h] = size
  frame(k,w,h,{gap:24,step:52,tint:'ink'})
  for (let i=0;i<12;i++) {
    const x = 138+i*229, degree = Math.abs(i-6)*15+'°'
    for (const y of [19,h-5]) k.write(degree,x,y,17,{align:'center'})
  }
  for(const [x,y] of [[32,32],[w-32,32],[32,h-32],[w-32,h-32]]) {
    k.form(oval(x,y,19),'wall',{line:2})
    k.form(oval(x,y,13),'navy')
    for (const [a,b] of [[0,-6],[-5,3],[5,3]]) k.flat(oval(x+a,y+b,3.8),'paper')
  }
}

// Strokes follow eddies around the islands. Leave the two narrow lanes
// beside the mountains almost still, with a glimpse below the surface.
function currents(k,chart) {
  const known = ken(chart,215), random = dice(721), {pen} = k
  const glint = 'M-7 0Q-1 0 0 -10Q0 0 7 0Q0 0 0 9Q0 0 -7 0Z'
  for (const [left,right,tint] of [[44,478,'deep'],[685,1750,'deep'],[1958,2758,'surf']]) {
    const wild = left>1900, isles = chart.places.filter(p=>p.x>left && p.x<right)
    k.clip(box(left,39,right-left,1700),()=>{
      for (let i=0;i<Math.floor((right-left)*.49);i++) {
        const x = random.of(left,right), y = random.of(46,1735)
        const r = random.of(7,38), a = Math.sin(x*.022+y*.014)*.19, knownSea = known(x,y)
        k.tone = knownSea
        if (i%4===0) {
          const angles = isles.map(p=>{
            const u=(x-p.x)/p.r, v=(y-p.y)/p.r
            return u*v*Math.exp(-.3*(u*u+v*v))*.82
          })
          const turn = Math.max(-.57,Math.min(.57,a-angles.reduce((s,n)=>s+n,0)))
          k.at(x,y,r/22,()=>{
            const lines = ['M-64 4C-20 1 -12 -15 45 -6','M-43 5C-3 -1 9 -10 78 -1','M-12 5Q15 -4 48 -2']
            if (knownSea) k.strokes(lines,1.35,tint)
            if (knownSea) k.line('M-34 7Q0 4 22 3',1.8,'foam')
          },{turn})
        } else if (i%17===0) {
          k.at(x,y,r*.033,()=>k.flat(glint,'cloud'))
        } else {
          const d = `M${x-r} ${y}q${r} -4 ${r*1.6} 0l${-r*.4} 2Z`
          k.flat(d,i%3 ? 'foam' : tint,wild ? .45 : .54)
        }
      }
    })
  }
  k.tone = 1
  const rays = []
  for (const [x,y,n] of [[1295,1617,48],[270,219,24],[2273,1218,24]]) {
    for(let i=0;i<n;i++) rays.push(`M${x} ${y}l${3500*Math.cos(i*TAU/n)} ${3500*Math.sin(i*TAU/n)}`)
  }
  pen.save()
  pen.globalAlpha = .23
  pen.strokeStyle = k.color('deep')
  pen.lineWidth = 1.15
  pen.stroke(new Path2D(rays.join('')))
  pen.restore()
  // The deep lanes have no whitecaps.
  for (const x of channels) {
    for (const y of [265,688,1200,1512]) {
      k.tone = known(x,y)
      k.at(x,y,1,()=>{
        k.flat('M0 -77C31 -70 12 -14 5 -4L14 12L4 6L2 36L14 53L3 49L-11 60L-3 36L-7 3L-23 15L-11 -7Q-26 -45 0 -77Z','abyss',.23)
        k.line('M-16 -57Q-14 -73 0 -77',1.8,'shallow')
      },{turn:Math.sin(y)*.05})
    }
  }
}

export async function draw(k,chart) {
  const {places,tone,way,count,pause,t,words} = chart

  k.tone = 1
  water(k,chart)
  currents(k,chart)
  await pause()
  weather(k,chart)
  notes(k,chart)
  await pause()
  for (const p of places) {
    k.tone = tone(p.id)
    k.at(p.x,p.y,p.scale,()=>soundings(k,p))
  }
  divides(k,tone)
  await pause()
  way.forEach((route,i)=>{
    k.tone = i<count ? 1 : 0
    if (route.length>1) trail(k,route,{done:i<count,width:5})
  })
  for (const p of places.toSorted((a,b)=>a.y-b.y)) {
    k.tone = tone(p.id)
    k.seed(p.id)
    if (p.id===523) k.at(p.x,p.y,p.scale,()=>k.flat('M-97 -146L-91 -146L-25 16L-46 -5Z M-62 -141L-37 -137L19 5L-24 4Z','foam',.32))
    k.boxes.set(p.id,k.bounds(()=>k.at(p.x,p.y,p.scale,()=>{
      beach(k,p)
      k.stand(p.id,()=>p.draw(k))
      if (p.crown) k.stand(p.id,()=>p.crown(k),{late:true})
    })))
    await pause()
  }
  k.tone = 1
  legend(k,t,words)
}

export function air({drift,here,places,tone}) {
  // Keep the flock and the breakers within a phone's view of the current island.
  const {x,y,id} = here, sea = tone(id) ? '#fffbe3' : '#276574'
  for (const [dx,dy,size] of [[-142,-125,40],[-147,-171,31],[-129,-148,26]]) {
    drift('gull',x+dx,Math.max(84,y+dy),size,'#172739',9,258,-34,-10,1)
  }
  for (const side of [-1,1]) {
    // Leave the lantern at the first port and nearby beaches clear.
    const clear = (id!==1 || side>0) && !places.some(p => p!==here && Math.abs(p.x-x-side*96)<p.r+30 && p.y>y+24 && p.y<y+136+p.r)
    if (clear) {
      drift('crest',x+side*76,y+73,50,sea,4.6,side*46,-10,0,1)
      drift('crest',x+side*66,y+96,31,sea,4.6,side*30,-8)
    }
    drift('star',x+side*119,y+21,24,sea,3.3+side*.4,side*8,-11,48)
  }
  for (const [i,p] of places.filter(p => p!==here && tone(p.id)>0 && p.r>=75).entries()) {
    drift('wave',p.x+70,p.y+58,38,'#fff9db',4.2+i%4,26,-4,0,.78)
    if (i%2===0) drift('star',p.x-85,p.y+39,15,'#fffce2',3.3+i%3,6,-5,42)
  }
  for (const [a,b] of [[337,802],[1072,1040],[2170,875],[2354,410]]) {
    if (Math.abs(x-a)<230 && Math.abs(y-b)<220) continue
    drift('gull',a,b,28,'#18273b',11,172,-30,-12)
    drift('gull',a-22,b+17,22,'#18273b',12,152,-35,7)
  }
}
