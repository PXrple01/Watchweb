// The sea chart of One Piece. Every arc is an island: its number is the first episode of the
// arc. The islands stand in the order of the story, where they lie is invented, and so is
// everything that stands on them.
// Before you draw it anew: read AGENTS.md in this folder and the plan in onepiece.md.
import { TAU, dice, oval, box } from './kit.js'
import { compass, frame, mist, title, trail } from './paper.js'
import * as m from './motifs.js'

const size = [2400,1500]
export const fonts = {'IM Fell English SC':'fell.woff2'}
export const look = {face:'"IM Fell English SC", Georgia, serif'}
export const colors = {
  sea:'#8ccfc7', shallow:'#c4e9dc', deep:'#2b7f8d', leaf:'#86b95b', pine:'#3f8c67', wood:'#b1713f', sand:'#f5d897', stone:'#cfbca6',
  rock:'#cf6f50', cloud:'#fffaf0', red:'#e0452f', gold:'#f5bb3e', wall:'#fbe9c8', straw:'#e8bb5c', water:'#5fbbd2', ice:'#bfe8ef',
  pink:'#f6a5b2', purple:'#9273b5', orange:'#f08a3c', navy:'#40609c', mist:'#e9e3ee', night:'#4a4470', silver:'#c9d3da'
}

const {tree,pine,palm,cactus,bush,blossom,grass,rock,peak,volcano,dune,crystal,fall,cloud,house,hut,tower,banner,pagoda,dome,mill,tent,pillar,gate,boat,ship} = m
const trees = (k, list, draw = tree, options) => list.forEach(([x,y,s = .8]) => draw(k,x,y,s,options))
const roofs = (k, list) => list.toSorted((a,b) => a[1]-b[1]).forEach(([x,y,s,roof,more]) => house(k,x,y,s,{roof,...more}))
const lane = (k, d, fill = 'sand') => k.ground(() => k.strokes([d],3.500,fill))

// What stands on every island. The middle of its ground is 0, 0 and "r" is half of its width.
// "side" names the small islands next to the route: stories that only the anime tells.
const places = [
  {id:1, x:205, y:1285, r:58, draw(k) {
    tree(k,-44,2,.75); mill(k,-18,-4,1.150); house(k,6,-6,.85,{roof:'red'}); tree(k,44,-3,.85); house(k,-6,14,.8,{roof:'gold'}); bush(k,30,14,.9); grass(k,-34,16)
    k.form('M8 24L12 40L18 39L15 23Z','wood',{line:1.1}); k.strokes(['M9.500 29l6 -1','M11 34l6 -1'],.8); boat(k,38,44,.85)
  }},
  {id:4, x:385, y:1160, r:56, draw(k) {
    roofs(k,[[-40,0,.8,'orange'],[-14,-8,.85,'orange',{tall:5}],[12,-3,.85,'orange'],[-28,14,.8,'orange'],[-2,16,.75,'orange']]); tent(k,36,14,1,'red'); banner(k,-46,14,.8,{fill:'red'})
  }},
  {id:9, x:180, y:1035, r:56, draw(k) {
    trees(k,[[-46,2,.7],[-36,-9,.8],[40,-8,.85],[48,4,.7]],pine); house(k,-10,2,1.350,{roof:'pine',tall:6}); lane(k,'M2 6Q10 14 0 22'); trees(k,[[-28,14,.6],[26,15,.7]]); bush(k,-14,17,.7); boat(k,-52,36,.7,{flip:true})
  }},
  {id:19, x:385, y:900, r:50, shore:'raft', draw(k) {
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
  {id:31, x:190, y:770, r:60, top:'sand', draw(k) {
    trees(k,[[-46,2,.8],[-36,-8,.75],[-52,10,.7]]); k.flat(oval(-48,-14,1.700)+oval(-42,-11,1.700)+oval(-38,-19,1.600)+oval(-32,-16,1.600)+oval(-54,-1,1.600),'orange')
    pagoda(k,2,0,1.500,{floors:4,roof:'navy',wall:'wall'}); palm(k,40,0,.95); k.form('M-30 14V4H-12V14Z M16 14V4H34V14Z','stone'); k.dots('M24 4H34V14H24Z',.4)
    k.form('M-12 16V-2L-9 -5H11L14 -2V16H9V3H-7V16Z','navy'); k.flat('M-7 16V3H9V16Z','water')
  }},
  {id:45, x:395, y:655, r:62, top:'wall', draw(k) {
    cloud(k,10,-66,86,24,{fill:'mist',dots:1.150}); k.form('M18 -66L8 -48H15L6 -30L27 -53H19L27 -66Z','gold',{line:1.200})
    roofs(k,[[-50,-2,.75,'red'],[-30,-9,.8,'navy',{tall:4}],[22,-8,.8,'red',{tall:4}],[-44,14,.8,'gold'],[30,8,.85,'navy']])
    k.form('M-16 12V-2H14V12Z','wood'); k.strokes(['M-8 -2V12','M0 -2V12','M8 -2V12'],.9); k.strokes(['M-12 -2V-32','M10 -2V-32'],2.400); k.strokes(['M-15 -31L13 -31'],2.200); k.form('M-18 -2H16V-5H-18Z','wood')
    tower(k,46,0,12,34,{roof:'red'})
  }},
  {id:46, x:215, y:520, r:42, top:'sand', draw(k) {
    palm(k,-26,0,.85); tent(k,2,6,1.050,'orange'); palm(k,26,2,.7,{flip:true}); k.form('M14 16L30 10L32 15L17 21Z','night',{line:1.200}); k.form(oval(18,20,4),'wood',{line:1.100})
  }},
  {id:54, side:true, x:372, y:490, r:40, cliff:'rock', high:20, draw(k) {
    k.form('M-24 4L-20 -8L-4 -12L18 -10L26 2Z','rock',{open:true}); k.dots('M4 -11L18 -10L26 2H10Z',.4); k.strokes(['M-10 -8V-40','M12 -8V-34'],2.200); k.strokes(['M-18 -30H-2','M4 -26H20'],1.500)
    bush(k,-24,6,.8); bush(k,24,6,.7); banner(k,-10,-34,.6,{fill:'cloud'})
  }},
  {id:62, x:560, y:325, r:64, shore:'none', lift:-20, draw(k) {
    k.at(0,40,1,() => {
      peak(k,-52,-6,90,104,{fill:'rock',snow:.24}); peak(k,54,-4,86,96,{fill:'rock',snow:.22}); peak(k,0,10,130,150,{fill:'rock',snow:.18})
      k.form('M-24 16C-10 2 26 -8 14 -28C6 -44 -22 -48 -8 -74C-2 -88 6 -98 0 -116L7 -118C14 -100 10 -88 6 -72C0 -52 28 -46 34 -26C40 0 6 8 4 18Z','water',{line:1.400})
      k.strokes(['M-8 8Q22 -4 24 -18','M22 -28Q14 -44 0 -54','M0 -66Q2 -84 5 -96'],1.500,'cloud')
      const spray = m.puffs(-10,17,20,7,8,k.roll); k.form(spray,'cloud',{line:1.200})
      ship(k,4,-114,.42); cloud(k,-70,9,84,21); cloud(k,76,10,74,20); cloud(k,44,27,50,12)
    })
  }},
  {id:64, x:735, y:262, r:60, top:'sand', draw(k) {
    for (const [x,y,w,h] of [[-32,-4,30,44],[30,-4,28,40],[0,2,36,62]]) k.at(x,y,1,() => {
      k.form(`M${-w/2} 0V${-h+w/2}A${w/2} ${w/2} 0 0 1 ${w/2} ${-h+w/2}V0Z`,'leaf',{open:true}); k.shade(`M${-w/2} 0V${-h+w/2}A${w/2} ${w/2} 0 0 1 ${w/2} ${-h+w/2}V0Z`,u => (u-.5)*1.050)
      const thorns = []; for (let i=0; i<h/7; i++) thorns.push(`M${-w*.32} ${-6-i*7}l-2 -2.500M${-w*.32} ${-6-i*7}l2 -2.500`,`M${w*.02} ${-9-i*7}l-2 -2.500M${w*.02} ${-9-i*7}l2 -2.500`); k.strokes(thorns.slice(0,-3),.9)
    })
    roofs(k,[[-34,14,.7,'red'],[-8,18,.75,'purple'],[18,15,.7,'gold']]); cactus(k,48,10,.75)
  }},
  {id:68, x:893, y:175, r:44, draw(k) {
    k.form(box(-24,-16,48,20),'cloud'); k.dots(box(6,-16,18,20),.32); k.form('M-28 -15L-20 -25H20L28 -15Z','navy'); k.dots('M4 -25H20L28 -15H8Z',.3)
    k.flat(box(-17,-10,5,6)+box(-8,-10,5,6)+box(8,-10,5,6)+box(16,-10,4,6)+'M-2.500 4V-7H3.500V4Z','ink'); tower(k,0,-22,10,14,{wall:'cloud',roof:'navy',windows:1}); banner(k,-34,6,1.200,{fill:'cloud'}); tree(k,34,6,.7); rock(k,-24,14,.6)
  }},
  {id:70, x:1035, y:290, r:66, draw(k) {
    volcano(k,-22,-4,62,50); palm(k,-56,4,.9); palm(k,52,-6,1.050,{flip:true}); trees(k,[[34,-10,.8],[8,-8,.7]])
    k.at(18,10,1,() => {
      k.form('M-26 4C-22 -10 -8 -16 2 -14C6 -14 8 -20 10 -32C11 -40 16 -44 23 -42C28 -41 29 -37 24 -35.500C19 -35 18 -31 17 -22C16 -10 18 -4 14 4L9 4V-3H-4V5H-9V-2C-14 -2 -18 0 -26 4Z','pine',{line:1.500})
      k.dots('M-20 -4C-10 -4 4 -4 14 -10C16 -4 16 -2 14 4H9V-3H-4V5H-9V-2C-14 -2 -18 0 -26 4Z',.4); k.flat(oval(20,-39,1),'ink')
    })
    palm(k,-30,18,.7); bush(k,-8,20,.8); bush(k,46,14,.9)
  }},
  {id:78, x:1210, y:200, r:70, top:'cloud', cliff:'ice', high:12, draw(k) {
    for (const [x,y,w,h] of [[-46,-6,22,46],[46,-6,22,50],[-24,-2,22,62],[24,-2,22,58],[0,4,30,86]]) k.at(x,y,1,() => {
      k.form(`M${-w/2-2} 0Q${-w/2} ${-h*.5} ${-w/2+1} ${-h}H${w/2-1}Q${w/2} ${-h*.5} ${w/2+2} 0Z`,'stone',{open:true}); k.shade(`M${-w/2-2} 0Q${-w/2} ${-h*.5} ${-w/2+1} ${-h}H${w/2-1}Q${w/2} ${-h*.5} ${w/2+2} 0Z`,u => (u-.42)*1.050)
      k.form(`M${-w/2-2} ${-h+5}Q${-w/2-3} ${-h-5} 0 ${-h-5}Q${w/2+3} ${-h-5} ${w/2+2} ${-h+5}L${w*.25} ${-h+2}L${w*.05} ${-h+9}L${-w*.2} ${-h+3}Z`,'cloud',{line:1.200})
    })
    tower(k,-7,-84,7,14,{roof:'navy',windows:1}); tower(k,8,-84,7,12,{roof:'navy',windows:1}); tower(k,0,-83,10,22,{roof:'navy',windows:1})
    trees(k,[[-58,10,.65],[58,10,.65],[-34,16,.6],[36,16,.6]],pine,{snow:true}); house(k,-6,18,.7,{roof:'cloud'})
  }},
  {id:92, x:1395, y:290, r:88, flat:.5, top:'sand', draw(k) {
    k.ground(() => { dune(k,-52,-10,60,20); dune(k,52,-14,56,18); k.form('M-26 40C-16 24 -44 14 -30 0C-18 -10 -34 -20 -28 -34L-22 -35C-26 -22 -8 -10 -20 2C-32 14 -4 24 -14 41Z','water',{line:1.200}) })
    k.at(22,4,1.500,() => dome(k,0,0,1)); pillar(k,-60,14,8,26); pillar(k,-48,18,8,18,{broken:true}); pillar(k,-68,20,7,14,{broken:true}); palm(k,-6,10,.8); palm(k,-40,-2,.65,{flip:true}); cactus(k,66,8,.8); trees(k,[[42,22,.6],[56,20,.5]],palm)
    roofs(k,[[-2,26,.65,'straw'],[18,28,.65,'red']])
  }},
  {id:131, side:true, x:1470, y:150, r:30, top:'sand', draw(k) {
    palm(k,-14,0,.75); k.form('M2 -4Q2 6 9 6Q16 6 16 -4Z','night',{line:1.200}); k.strokes(['M-1 9L9 -14L20 9'],1.200); k.form('M3 9Q5 3 9 1Q14 4 15 9Z','orange',{line:.9}); m.steam(k,9,-8,.55)
  }},
  {id:136, side:true, x:1444, y:462, r:34, draw(k) {
    hut(k,-12,-2,.8); for (const [x,y,flip] of [[8,2],[20,9,true],[-6,13]]) k.at(x,y,.8,() => { k.form('M-7 0V-6Q-9 -10 -4 -10H5L7 -14L10 -13L9 -9L6 -7V0H4V-4H-5V0Z','cloud',{line:1.100}); k.strokes(['M7 -14Q5 -18 2 -17'],1.200) },{flip}); grass(k,24,-2,.8)
  }},
  {id:139, side:true, x:1300, y:440, r:36, draw(k) { m.rainbow(k,0,0,27); tower(k,0,3,10,30,{roof:'red'}); k.form(oval(0,-23,3.500),'cloud',{line:1}); house(k,-22,10,.55,{roof:'gold'}); house(k,12,11,.55,{roof:'navy'}) }},
  {id:144, x:1405, y:585, r:66, draw(k) {
    k.form('M34 -26L70 -16L66 14L36 24Z','rock'); k.dots('M36 24L46 -20L70 -16L66 14Z',.4); trees(k,[[4,-12,.85],[20,-6,.9],[8,6,.85],[24,14,.8]],palm); trees(k,[[-6,-16,.7],[30,4,.7]])
    roofs(k,[[-52,-2,.8,'red'],[-34,-10,.8,'purple',{tall:4}],[-42,13,.8,'gold'],[-18,4,.8,'navy'],[-22,18,.7,'red']]); cloud(k,18,-52,66,20)
  }},
  {id:153, x:1190, y:560, r:82, shore:'cloud', draw(k) {
    cloud(k,-34,34,110,30); cloud(k,42,36,96,28)
    k.at(0,-4,1,() => {
      m.land(k,m.coast(dice(19),62,26),{top:'leaf',cliff:'rock',high:14,beach:null})
      k.form('M-34 0C-38 -24 -20 -34 -28 -56C-32 -70 -20 -84 -24 -100L-19 -101C-12 -84 -24 -70 -18 -56C-12 -36 -28 -24 -24 0Z','pine'); k.strokes(['M-33 -10Q-28 -12 -25 -8','M-30 -30Q-25 -32 -22 -28','M-26 -52Q-22 -54 -18 -50','M-26 -72Q-23 -74 -19 -70'],1)
      for (const [x,y,flip] of [[-24,-40,1],[-22,-62],[-23,-84,1],[-26,-22]]) k.at(x,y,1,() => k.form('M0 0Q8 -10 18 -6Q12 4 0 0Z','leaf',{line:1.100}),{flip})
      pillar(k,14,2,8,30); pillar(k,42,4,8,30); k.form('M6 -28H50V-35H6Z','wall'); k.dots('M30 -28H50V-35H30Z',.35)
      k.form('M20 -8Q22 -12 22 -18A6.500 7 0 0 1 35 -18Q35 -12 37 -8Z','gold',{line:1.400}); k.dots('M29 -25Q35 -24 35 -18Q35 -12 37 -8H30Z',.4); k.form(oval(28.500,-6.500,2.200),'gold',{line:1}); k.strokes(['M28.500 -25V-29'],1.500)
      trees(k,[[-46,4,.7],[52,8,.6],[-8,10,.65]]); hut(k,-6,-6,.7)
    })
    cloud(k,-6,40,104,24); cloud(k,-58,-40,40,13); cloud(k,54,-64,46,14)
  }},
  {id:196, side:true, x:1040, y:480, r:42, top:'stone', draw(k) {
    for (const [x,y,w,h] of [[-30,-4,26,30],[30,-4,26,28],[-12,-9,24,22],[14,-9,24,24]]) peak(k,x,y,w,h,{fill:'rock',snow:0}); tower(k,0,4,18,28,{wall:'cloud',top:'wall'}); banner(k,0,-26,.8,{fill:'cloud'}); k.form('M-28 14V4H-14V14Z M14 14V4H28V14Z','cloud'); k.flat(box(-24,8,3,3)+box(18,8,3,3),'ink')
  }},
  {id:207, x:905, y:560, r:72, flat:.3, draw(k) {
    for (const [x,y,h,flip] of [[-52,-2,58],[-30,-6,74,1],[-6,-4,64],[30,-6,80,1],[54,-2,62]]) k.at(x,y,1,() => {
      k.form(`M-2 0Q-3 ${-h*.5} 2 ${-h}L4.500 ${-h}Q0 ${-h*.5} 2.500 0Z`,'wood',{line:1.100}); const crown = m.puffs(3,-h-2,11,6,7,k.roll); k.form(crown,'leaf'); k.shade(crown,(u,v) => (u*.4+v*.8-.6)*.8)
    },{flip})
    k.form('M8 8L10 -4H26L29 -26L36 -28L37 -24L32 -22L31 -2L29 8H27L26 0H12L11 8Z','straw',{line:1.200}); k.strokes(['M10 -3Q5 0 6 5'],1.200); hut(k,-36,8,.6); grass(k,-14,8); grass(k,46,8)
  }},
  {id:220, side:true, x:865, y:415, r:34, shore:'cloud', draw(k) {
    k.form('M8 -34A20 20 0 1 0 14 4A16 16 0 0 1 8 -34Z','gold',{line:1.500}); k.dots('M-6 6A20 20 0 0 0 14 4A16 16 0 0 1 2 -6Z',.32); k.strokes(['M-6 -14q2.500 2.500 5 0'],1.200)
    cloud(k,0,14,66,16); for (const [x,y,s] of [[24,-26,1],[30,-10,.7],[-26,-30,.7]]) k.at(x,y,s,() => k.form('M0 -5L1.300 -1.300L5 0L1.300 1.300L0 5L-1.300 1.300L-5 0L-1.300 -1.300Z','cloud',{line:.9}))
  }},
  {id:225, side:true, x:735, y:452, r:30, draw(k) {
    k.strokes(['M-14 4V-28'],2); k.form('M-14 -28H8V-14H-14Z','cloud',{line:1.200}); k.flat(box(-14,-28,5.500,4.700)+box(-3,-28,5.500,4.700)+box(-8.500,-23.300,5.500,4.700)+box(2.500,-23.300,5.500,4.700)+box(-14,-18.600,5.500,4.600)+box(-3,-18.600,5.500,4.600),'ink'); k.form(oval(12,2,9,4),'red',{line:1.200}); k.form(oval(12,2,4.500,1.900),'leaf',{line:1}); bush(k,-18,10,.6)
  }},
  {id:227, x:745, y:645, r:86, flat:.44, top:'wall', high:12, draw(k) {
    const homes = (y, w, n, s) => roofs(k,Array.from({length:n},(_,i) => { const u = (i+.5)/n*2-1; return [u*w-7,y+Math.sqrt(1-u*u)*w*.3,s*k.roll.of(.9,1.1),k.roll.pick(['red','orange','navy','red']),{tall:k.roll.of(0,5)}] }))
    homes(6,72,10,.72)
    m.land(k,m.coast(dice(4),48,17,{rough:.05}).map(([x,y]) => [x,y-16]),{top:'wall',cliff:'stone',high:14,beach:null}); k.form('M-6 14L-5 -2H7L9 14Z','water',{line:1.100})
    homes(-14,38,7,.68)
    m.land(k,m.coast(dice(9),23,8,{rough:.05}).map(([x,y]) => [x,y-38]),{top:'wall',cliff:'stone',high:13,beach:null}); fall(k,0,-22,8,13,{foam:false})
    tower(k,0,-36,13,26,{roof:'water',windows:1})
    for (const side of [-1,1]) k.at(0,-78,1,() => { k.form('M0 0C8 -12 20 -8 22 14L18 15C16 0 8 -4 0 5Z','water',{line:1.100}); k.strokes(['M2 0C9 -8 17 -5 19 9'],1.200,'cloud') },{flip:side<0})
    k.form(m.puffs(0,-82,7,5,7,k.roll),'cloud',{line:1.100}); m.crane(k,-68,16,.85); m.crane(k,68,14,.8,{flip:true}); boat(k,6,42,.6)
  }},
  {id:264, x:935, y:790, r:84, shore:'hole', draw(k) {
    k.ground(() => { k.form(oval(0,16,82,30),'deep'); const lines = []; for (let i=0; i<44; i++) { const a = i*TAU/44, x = Math.cos(a)*82, y = 16+Math.sin(a)*30; if (Math.sin(a)<.35) lines.push(`M${x*.98} ${y}L${x*.93} ${y+k.roll.of(8,18)}`) } k.strokes(lines,1.700,'cloud'); k.shade(oval(0,16,80,29),(u,v) => .55-v*.5) })
    m.land(k,m.coast(dice(25),52,20,{rough:.07}),{top:'leaf',cliff:'stone',high:26,beach:null})
    k.form('M-86 8L-44 2V9L-84 17Z','wood'); k.strokes(['M-76 8L-75 14','M-66 6L-65 12.500','M-56 5L-55 11'],.9)
    tower(k,-24,0,15,44,{wall:'cloud',roof:'navy'}); tower(k,26,0,15,44,{wall:'cloud',roof:'navy'}); k.form(box(-19,-28,40,34),'cloud'); k.dots(box(6,-28,15,34),.34); k.form('M-22 -27L1 -42L24 -27Z','navy'); k.flat('M-6 6V-10A7 7 0 0 1 8 -10V6Z'+box(-14,-20,5,7)+box(11,-20,5,7),'ink')
    tower(k,1,-36,11,30,{wall:'cloud',roof:'navy',flag:'red'}); trees(k,[[-42,6,.55],[44,6,.55],[36,12,.5]])
  }},
  {id:291, side:true, x:1080, y:705, r:32, draw(k) { pagoda(k,2,0,1.050,{floors:2,roof:'purple'}); blossom(k,-18,6,.7); k.strokes(['M20 8V-12H26'],1.500); k.form(oval(26,-7,3.500,4.500),'red',{line:1.100}) }},
  {id:313, x:1120, y:850, r:58, top:'sand', draw(k) {
    k.strokes(['M-28 14V-8','M-10 16V-6','M10 16V-6','M28 14V-8'],2); k.form('M-36 -20Q-34 -14 -26 -13Q0 -9 24 -12L36 -21Q38 -14 33 -6Q28 3 20 5H-20Q-31 2 -36 -20Z','wood'); k.dots('M2 -10Q14 -10 24 -12L36 -21Q38 -14 33 -6Q28 3 20 5H2Z',.4); k.strokes(['M-30 -8Q0 -2 34 -10','M-26 -1Q0 4 28 -2'],1); k.strokes(['M-8 -11V-34','M14 -11V-28'],2.200)
    m.crane(k,-46,8,1.050); house(k,34,12,.8,{roof:'navy'}); k.form(box(-22,18,16,3)+box(-19,15,16,3),'wood',{line:.9}); palm(k,50,-2,.7)
  }},
  {id:326, side:true, x:1222, y:748, r:36, top:'cloud', cliff:'ice', high:13, beach:null, draw(k) { m.crystal(k,-14,2,.95,'ice'); k.form('M2 6A12 12 0 0 1 26 6Z','cloud',{line:1.300}); k.strokes(['M4 0H24','M10 -5V0','M18 -5V0','M14 0V6'],.8); k.flat('M10 6V2A3.500 3.500 0 0 1 17 2V6Z','ink'); banner(k,-24,8,.9,{fill:'purple'}) }},
  {id:337, x:1375, y:790, r:82, top:'purple', cliff:'night', high:12, beach:null, draw(k) {
    k.form(oval(-24,-60,24),'gold'); k.dots(oval(-24,-60,24),.12); k.strokes(['M40 4V-96'],3.500); k.form('M12 -92H70Q76 -72 68 -52H14Q22 -72 12 -92Z','cloud'); k.shade('M12 -92H70Q76 -72 68 -52H14Q22 -72 12 -92Z',(u,v) => (u*.5+v*.6-.45)*.9)
    const crooked = (x, y, w, h, lean) => k.at(x,y,1,() => tower(k,0,0,w,h,{wall:'mist',roof:'night'}),{turn:lean})
    crooked(-26,-2,13,38,-.1); crooked(22,-2,13,42,.09); k.form('M-20 2V-24L0 -40L20 -24V2Z','mist'); k.dots('M4 2V-37L20 -24V2Z',.42); k.form('M-25 -21L0 -44L25 -21L19 -23L0 -38L-19 -23Z','night'); k.flat('M-5 2V-8A5 5 0 0 1 5 -8V2Z'+oval(0,-22,4),'ink'); k.flat(box(-14,-14,5,7)+box(9,-14,5,7),'gold')
    for (const [x,y,s,flip] of [[-54,6,1],[56,8,1.050,true],[-40,16,.7]]) k.at(x,y,s,() => k.strokes(['M0 0Q-1 -10 1 -16','M0 -10Q-6 -13 -8 -20','M1 -14Q6 -18 6 -25','M-5 -14Q-10 -15 -13 -14','M0 -16Q-3 -20 -2 -26'],2),{flip})
    for (const [x,y,s] of [[-58,-40,1],[-66,-54,.7],[-2,-72,.8]]) k.at(x,y,s,() => k.flat('M0 0Q-4 -6 -11 -3Q-8 0 -8 3Q-4 1 0 5Q4 1 8 3Q8 0 11 -3Q4 -6 0 0Z','ink'))
    cloud(k,-46,32,70,13,{fill:'mist'}); cloud(k,40,34,84,13,{fill:'mist'})
  }},
  {id:382, side:true, x:1484, y:897, r:33, top:'sand', draw(k) {
    k.form(oval(-10,4,14,6),'water',{line:1.200}); k.form(oval(16,-2,10,4.500),'water',{line:1.200}); m.steam(k,-10,-2,.8); m.steam(k,16,-6,.55); k.strokes(['M4 14V-12'],1.600); k.form('M-8 -10Q4 -22 16 -10Q10 -12 4 -10Q-2 -12 -8 -10Z','pink',{line:1.200}); palm(k,-26,2,.6)
  }},
  {id:385, x:1398, y:1030, r:80, shore:'roots', draw(k) {
    const mangrove = (x, y, s, fill = 'leaf') => k.at(x,y,s,() => {
      k.form('M-20 6Q-10 2 -7 -12L-6 -44H6L7 -12Q10 2 20 6Q12 5 9 2Q8 7 3 9Q2 3 0 1Q-3 3 -4 9Q-9 7 -9 2Q-13 5 -20 6Z','wood'); for (let i=0; i<4; i++) k.flat(`M-6.300 ${-16-i*7}Q0 ${-13-i*7} 6.300 ${-16-i*7}V${-13-i*7}Q0 ${-10-i*7} -6.300 ${-13-i*7}Z`,'cloud'); k.dots('M1 -2L2 -44H6L7 -12Q10 2 20 6Q12 5 9 2Z',.4)
      const crown = m.puffs(0,-54,25,14,10,k.roll); k.form(crown,fill); k.shade(crown,(u,v) => (u*.45+v*.75-.6)*.9)
    })
    mangrove(-44,-14,.8,'pine'); mangrove(36,-18,.85,'pine'); m.wheel(k,-4,2,17); mangrove(-24,12,.95); mangrove(56,10,.85); roofs(k,[[8,12,.6,'red'],[-62,8,.6,'navy']]); mangrove(20,26,.8)
    for (const [x,y,r] of [[-60,-40,6],[-8,-62,8],[12,-84,5],[66,-60,7],[-36,-76,4.500],[46,-86,4],[2,-20,4]]) m.bubble(k,x,y,r)
  }},
  {id:406, side:true, x:1262, y:905, r:30, draw(k) { pagoda(k,-4,2,.95,{floors:3,roof:'red'}); k.at(18,-26,1,() => { k.form('M0 -9L7 0L0 9L-7 0Z','gold',{line:1.200}); k.strokes(['M0 -9V9','M-7 0H7'],.8); k.strokes(['M0 9Q4 18 -2 30'],.9) }) }},
  {id:408, x:1236, y:1062, r:62, draw(k) {
    peak(k,-32,-8,52,58,{fill:'leaf',snow:0}); peak(k,34,-8,50,52,{fill:'leaf',snow:0}); peak(k,2,-12,48,70,{fill:'leaf',snow:0}); fall(k,-32,0,7,34); pagoda(k,4,4,1.350,{floors:3,roof:'red',wall:'pink'}); trees(k,[[-52,8,.8],[-26,16,.75],[36,14,.8],[52,6,.75]]); trees(k,[[-40,2,.6],[24,0,.6]],palm)
  }},
  {id:418, x:1085, y:1010, r:54, shore:'isles', draw(k) {
    const isle = (x, y, r, top, draw) => k.at(x,y,1,() => { m.land(k,m.coast(dice(x+90),r,r*.45,{n:9}),{top,high:6}); draw() })
    isle(-34,-18,17,'cloud',() => { pine(k,-4,0,.6,{snow:true}); pine(k,7,2,.5,{snow:true}) }); isle(30,-20,18,'leaf',() => { m.mushroom(k,-3,1,.95); m.mushroom(k,9,4,.6,'purple') }); isle(-38,20,17,'sand',() => cactus(k,0,3,.8)); isle(36,20,17,'leaf',() => hut(k,0,3,.75)); isle(0,4,15,'sand',() => m.sign(k,0,2,1.250,4))
  }},
  {id:422, x:925, y:1010, r:62, shore:'deep', draw(k) {
    for (let i=5; i>=0; i--) { const w = 74-i*7, y = 8+i*13; k.form(`M${-w/2} ${y}H${w/2}L${w/2-3} ${y+13}H${-w/2+3}Z`,['rock','red','orange','ice','purple','night'][i],{line:1.300}); k.dots(`M${w*.1} ${y}H${w/2}L${w/2-3} ${y+13}H${w*.1}Z`,.4); k.flat(Array.from({length:4},(_,n) => box(-w*.36+n*w*.21,y+4,w*.08,5.500)).join(''),'ink') }
    k.form('M-48 10L-44 -10H44L48 10Z','stone'); k.dots('M8 10V-10H44L48 10Z',.36); tower(k,-34,-6,14,34,{top:'wall',wall:'stone'}); tower(k,34,-6,14,34,{top:'wall',wall:'stone'}); tower(k,0,-8,26,52,{top:'wall',wall:'stone'}); k.flat('M-8 10V-6A8 8 0 0 1 8 -6V10Z','ink'); k.strokes(['M-4 10V-13','M0 10V-14','M4 10V-13'],1,'stone')
  }},
  {id:426, side:true, x:1008, y:915, r:30, draw(k) { mill(k,-8,1,.75); palm(k,14,4,.6); house(k,-2,10,.5,{roof:'orange'}) }},
  {id:457, side:true, x:812, y:930, r:30, top:'sand', draw(k) { palm(k,-16,-2,.65); m.cassette(k,4,10,.8); grass(k,22,2,.7) }},
  {id:459, x:745, y:1050, r:86, flat:.5, top:'stone', high:12, draw(k) {
    k.ground(() => { k.form('M-46 46C-52 18 -26 6 2 6C30 6 52 18 46 46Q0 56 -46 46Z','ice',{line:1.400}); k.strokes(['M-26 32L-12 26L-6 34','M12 24L22 30L34 26','M-8 42L4 38'],1) })
    k.form(box(-34,-26,68,30),'cloud'); k.dots(box(8,-26,26,30),.32); k.flat(box(-28,-18,4,6)+box(-20,-18,4,6)+box(-12,-18,4,6)+box(12,-18,4,6)+box(20,-18,4,6)+box(28,-18,4,6),'ink'); k.form('M-40 -24L-30 -38H30L40 -24Z','navy'); k.form(box(-22,-54,44,18),'cloud'); k.dots(box(4,-54,18,18),.32); k.form('M-28 -52L-18 -66H18L28 -52Z','navy'); tower(k,0,-62,13,20,{wall:'cloud',roof:'navy',windows:1,flag:'cloud'})
    k.flat('M-7 4V-8A7 7 0 0 1 7 -8V4Z','ink'); for (const side of [-1,1]) { tower(k,side*52,0,14,30,{wall:'cloud',top:'wall',windows:1}); tower(k,side*70,14,13,24,{wall:'cloud',top:'wall',windows:1}) }
    ship(k,-14,44,.36,{sail:'cloud',flag:'gold'}); ship(k,20,38,.3,{flag:'navy',flip:true})
  }},
  {id:490, x:745, y:1245, r:56, draw(k) {
    m.sun(k,-4,-34,17,{fill:'orange'}); k.form('M-40 8C-24 -22 14 -26 40 8Z','leaf',{open:true}); k.shade('M-40 8C-24 -22 14 -26 40 8Z',(u,v) => (u-.5)*.8)
    k.at(-10,-10,1,() => { banner(k,0,2,1.300,{fill:'cloud',high:20}); k.form('M-6 3V-3A5 5 0 0 1 4 -3V3Z','stone',{line:1.100}) }); k.at(12,-8,1,() => { banner(k,0,2,1.050,{fill:'night',high:18}); k.form('M-6 3V-2A4.500 4.500 0 0 1 3 -2V3Z','stone',{line:1.100}) })
    k.ground(() => { const petals = []; for (let i=0; i<16; i++) petals.push(oval(k.roll.of(-40,40),k.roll.of(8,20),1.700)); k.form(petals.join(''),'pink',{line:.7}) }); tree(k,44,2,.7)
  }},
  {id:492, side:true, x:640, y:1165, r:32, draw(k) { m.mushroom(k,-14,2,1.050,'orange'); k.at(10,4,1,() => { k.form('M-3 2L-1 -10H3L5 2Z','wall',{line:1.100}); k.form(oval(1,-16,12,9),'wood',{line:1.300}); k.shade(oval(1,-16,12,9),(u,v) => (u*.5+v*.6-.5)); k.strokes(['M-6 -19Q-3 -23 2 -23'],1.300,'cloud'); k.form(oval(-2,3,2.500)+oval(4,3,2.500),'wall',{line:1}) }) }},
  {id:517, x:910, y:1255, r:56, shore:'roots', draw(k) {
    k.at(-34,2,.78,() => { k.form('M-20 6Q-10 2 -7 -12L-6 -44H6L7 -12Q10 2 20 6Q12 5 9 2Q8 7 3 9Q2 3 0 1Q-3 3 -4 9Q-9 7 -9 2Q-13 5 -20 6Z','wood'); for (let i=0; i<4; i++) k.flat(`M-6.300 ${-16-i*7}Q0 ${-13-i*7} 6.300 ${-16-i*7}V${-13-i*7}Q0 ${-10-i*7} -6.300 ${-13-i*7}Z`,'cloud'); const crown = m.puffs(0,-54,25,14,10,k.roll); k.form(crown,'leaf'); k.shade(crown,(u,v) => (u*.45+v*.75-.6)*.9) })
    ship(k,20,14,.66); m.bubble(k,20,-6,40); for (const [x,y,r] of [[-14,-50,5],[-52,-54,4],[64,-36,5]]) m.bubble(k,x,y,r)
  }},
  {id:523, x:1430, y:1255, r:84, shore:'bubble', draw(k) {
    k.form(oval(0,0,76,62),'water'); k.shade(oval(0,0,76,62),(u,v) => .5-v*.62)
    k.form('M-70 24Q-40 14 0 18Q40 12 70 24A76 62 0 0 1 -70 24Z','sand'); k.dots('M10 18Q40 12 70 24A76 62 0 0 1 20 60Z',.24)
    const coral = (x, y, s, fill) => k.at(x,y,s,() => { k.form('M-2 0V-9L-8 -14V-20H-5V-16L-1 -13V-24H2V-14L6 -17V-23H9V-16L2.500 -10V0Z',fill,{line:1.200}) }); coral(-50,28,.95,'pink'); coral(-36,34,.7,'orange'); coral(48,28,1,'red'); coral(34,36,.7,'purple')
    tower(k,-22,22,11,32,{roof:'pink',top:'dome',wall:'cloud'}); tower(k,22,22,11,32,{roof:'pink',top:'dome',wall:'cloud'}); k.form('M-17 26V2H17V26Z','cloud'); k.dots('M4 26V2H17V26Z',.32); tower(k,0,6,14,34,{roof:'gold',top:'dome',wall:'cloud'}); k.flat('M-5 26V16A5 5 0 0 1 5 16V26Z','ink')
    for (const [x,y,s,flip,fill] of [[-44,-8,1,0,'orange'],[42,-16,.9,1,'gold'],[-30,-30,.7,0,'red'],[46,8,.7,1,'pink']]) k.at(x,y,s,() => { k.form('M-8 0Q0 -7 8 0L13 -4V4L8 0Q0 7 -8 0Z',fill,{line:1.100}); k.flat(oval(-4,-1,.9),'ink') },{flip}); m.bubble(k,-10,-46,4); m.bubble(k,-4,-54,2.500); m.bubble(k,58,-6,3)
    k.line(oval(0,0,76,62),2.600); k.strokes(['M-62 -20Q-52 -44 -26 -52','M-66 -6Q-65 -11 -64 -15'],3,'cloud')
  }},
  {id:542, side:true, x:1300, y:1372, r:30, top:'sand', draw(k) { k.form(oval(0,4,20,6),'cloud',{line:1.300}); k.form('M-15 3A15 14 0 0 1 15 3Q0 8 -15 3Z','silver',{line:1.400}); k.shade('M-15 3A15 14 0 0 1 15 3Q0 8 -15 3Z',u => (u-.45)*.9); k.form(oval(0,-13,2.500),'gold',{line:1}); m.steam(k,0,-16,.5) }},
  {id:575, side:true, x:1705, y:1385, r:36, top:'stone', draw(k) { volcano(k,-8,2,40,32,{smoke:.7}); m.crane(k,20,6,.75,{fill:'silver'}); k.form(box(4,4,14,8),'silver'); k.flat(box(7,7,3,3)+box(12,7,3,3),'ink') }},
  {id:579, x:1790, y:1235, r:82, top:'cloud', draw(k) {
    k.ground(() => { k.clip([[0,-60],[100,-60],[100,60],[8,60],[-4,36],[6,14],[-6,-8],[4,-30]],() => { k.form(m.coast(dice(579),82,82*.46),'orange',{line:1.300}); k.shade(m.coast(dice(579),82,82*.46),(u,v) => (u-.5)*.5,{tint:'red'}) }); k.form(oval(0,10,17,7.500),'water',{line:1.300}) })
    m.crystal(k,-52,2,1.250,'ice'); peak(k,-30,-8,46,54,{fill:'ice',snow:.4}); volcano(k,38,-6,58,48,{fill:'rock'}); pine(k,-62,14,.55,{snow:true}); crystal(k,-34,18,.7)
    for (const [x,y,s] of [[62,10,1],[44,18,.8],[24,22,.7]]) k.at(x,y,s,() => { k.form('M-6 0Q-9 -8 -3 -13Q-3 -8 0 -7Q0 -14 5 -19Q4 -12 7 -8Q9 -4 6 0Z','red',{line:1.200}); k.form('M-2.500 0Q-3 -4 0 -6Q3 -4 2.500 0Z','gold',{line:.8}) })
    k.form(box(-12,-16,24,16),'silver'); k.dots(box(2,-16,10,16),.36); k.form('M-12 -16A12 9 0 0 1 12 -16Z','cloud',{line:1.300}); k.flat(box(-8,-10,4,4)+box(3,-10,4,4),'ink')
  }},
  {id:590, side:true, x:1930, y:1365, r:32, draw(k) { m.arena(k,0,2,42,13,{arches:7,rows:1,floor:'leaf'}); banner(k,-18,-9,.7,{fill:'gold'}); banner(k,16,-9,.7,{fill:'red'}) }},
  {id:626, side:true, x:1705, y:1110, r:32, shore:'none', draw(k) { for (const [x,y,w,h] of [[-10,-16,40,18],[12,-24,36,16]]) cloud(k,x,y,w,h,{fill:'purple',dots:1}); ship(k,2,16,.46,{sail:'mist',flag:'purple'}); m.ripples(k,-20,20,.7); m.ripples(k,28,18,.6) }},
  {id:629, x:2010, y:1170, r:90, flat:.48, draw(k) {
    k.at(-34,-12,1,() => { k.form('M-24 6L-19 -36H19L24 6Q0 14 -24 6Z','rock'); k.shade('M-24 6L-19 -36H19L24 6Q0 14 -24 6Z',u => (u-.4)); k.form(oval(0,-36,20,7),'leaf',{line:1.300}); k.flat(oval(-12,-36,1.500)+oval(-6,-33,1.500)+oval(6,-33,1.500)+oval(13,-35,1.500),'pink'); tower(k,-9,-37,8,20,{roof:'red',windows:1}); tower(k,9,-37,8,20,{roof:'red',windows:1}); tower(k,0,-35,12,27,{roof:'red',top:'dome'}) })
    m.arena(k,34,2,66,26,{arches:11}); banner(k,8,-22,.7,{fill:'red'}); banner(k,58,-24,.7,{fill:'gold'}); mill(k,-68,10,.85); roofs(k,[[-52,20,.7,'orange'],[-30,24,.7,'red'],[-8,27,.65,'gold'],[14,30,.65,'orange']])
    k.ground(() => { const petals = []; for (let i=0; i<14; i++) petals.push(oval(k.roll.of(34,74),k.roll.of(16,28),1.900)); k.form(petals.join(''),'gold',{line:.8}) })
  }},
  {id:747, side:true, x:2235, y:1255, r:36, top:'stone', draw(k) { k.form('M-26 6Q-18 -22 2 -24Q20 -22 26 6Z','stone',{open:true}); k.dots('M4 -24Q20 -22 26 6H10Z',.4); k.flat('M-9 6V-5A8 8 0 0 1 7 -5V6Z','ink'); k.strokes(['M-10 6V-10H8V6'],2.600,'wood'); crystal(k,18,10,.55,'silver'); k.form('M-2 14L-4 7H10L8 14Z','silver',{line:1.200}); k.form(oval(0,15,2)+oval(6,15,2),'night',{line:.9}); crystal(k,-22,8,.45,'silver') }},
  {id:751, x:2230, y:1035, r:78, shore:'steps', lift:-22, draw(k) {
    for (const [x,y,far] of [[-34,30,1],[26,30,1],[-46,42],[40,42]]) k.at(x,y,1,() => { k.form('M-10 0L-8 -58H8L10 0Q0 4 -10 0Z','stone'); k.shade('M-10 0L-8 -58H8L10 0Q0 4 -10 0Z',u => (u-.3)*(far ? 1.300 : 1)); k.strokes(['M-9 -8Q0 -5 9 -8','M-8.500 -20Q0 -17 8.500 -20'],1) })
    k.form('M-66 -14Q-70 -44 -30 -48H34Q70 -44 66 -12Q58 6 36 4H-40Q-60 4 -66 -14Z','stone'); k.shade('M-66 -14Q-70 -44 -30 -48H34Q70 -44 66 -12Q58 6 36 4H-40Q-60 4 -66 -14Z',(u,v) => v*.8-.16); k.strokes(['M-44 -8Q-30 -2 -14 -6','M8 -6Q26 -2 44 -10'],1.100)
    k.at(0,-46,1,() => { m.land(k,m.coast(dice(50),62,19,{rough:.07}),{top:'leaf',high:7,beach:null}); trees(k,[[-46,0,.75],[-32,-8,.8],[34,-8,.8],[48,0,.75]]); k.form('M-7 4Q-3 -14 -8 -30H8Q3 -14 7 4Z','wood'); const crown = m.puffs(0,-42,27,18,11,k.roll); k.form(crown,'pine'); k.shade(crown,(u,v) => (u*.45+v*.75-.58)); roofs(k,[[-30,8,.55,'orange'],[14,9,.55,'red']]); gate(k,-6,13,.6) })
    cloud(k,-44,52,66,12,{fill:'mist'}); cloud(k,36,54,76,12,{fill:'mist'})
  }},
  {id:780, side:true, x:2095, y:985, r:32, draw(k) { k.form(box(-16,-12,28,15),'cloud'); k.dots(box(0,-12,12,15),.32); k.form('M-19 -11L-13 -19H9L15 -11Z','navy'); k.flat(box(-11,-7,4,5)+box(-3,-7,4,5)+box(5,-7,4,5),'ink'); banner(k,-20,6,.8,{fill:'cloud'}); boat(k,22,18,.55,{hull:'navy'}) }},
  {id:783, x:1925, y:965, r:88, flat:.46, top:'pink', cliff:'wood', beach:'cloud', draw(k) {
    const layer = (y, w, h, fill) => { const rx = w/2, ry = rx*.3; k.form(`M${-rx} ${y-h}V${y}A${rx} ${ry} 0 0 0 ${rx} ${y}V${y-h}Z`,fill); k.shade(`M${-rx} ${y-h}V${y}A${rx} ${ry} 0 0 0 ${rx} ${y}V${y-h}Z`,u => (u-.5)); let d = `M${-rx} ${y-h}`; const n = Math.round(w/9); for (let i=0; i<n; i++) { const a = i/n*Math.PI, b = (i+1)/n*Math.PI, x0 = -Math.cos(a)*rx, x1 = -Math.cos(b)*rx, y0 = y-h+Math.sin(a)*ry, y1 = y-h+Math.sin(b)*ry; d += `C${x0} ${y0+h*.55} ${x1} ${y1+h*.55} ${x1} ${y1}` } d += `A${rx} ${ry} 0 0 0 ${-rx} ${y-h}Z`; k.form(d,'cloud',{line:1.300}) }
    layer(4,84,17,'orange'); layer(-16,60,16,'red'); layer(-35,38,15,'orange'); tower(k,0,-49,12,18,{roof:'red',wall:'cloud',windows:1}); for (const [x,y] of [[-22,-34],[22,-34],[-34,-14],[34,-14]]) { k.form(`M${x-1.700} ${y}V${y-11}H${x+1.700}V${y}Z`,'cloud',{line:1}); k.form(`M${x} ${y-18}Q${x+3.500} ${y-12} ${x} ${y-11}Q${x-3.500} ${y-12} ${x} ${y-18}Z`,'gold',{line:.9}) }
    for (const [x,y,s,fill] of [[-68,10,1,'red'],[-56,20,.8,'purple'],[62,8,1,'water'],[72,17,.75,'red']]) k.at(x,y,s,() => { k.strokes(['M0 0V-20'],2,'ink'); k.form(oval(0,-25,8),fill,{line:1.300}); k.strokes(['M0 -25q3 -2 4 1q0 5 -5 4.500q-6 -1.500 -4.500 -7q3 -5 9 -2.500'],1.500,'cloud') }); trees(k,[[44,22,.6],[-34,24,.6]],bush,'leaf')
  }},
  {id:878, x:1585, y:745, r:64, shore:'none', lift:-26, draw(k) {
    k.at(0,14,1,() => { k.form('M-62 8Q-58 -8 -40 -10H40Q60 -8 62 8Q0 24 -62 8Z','cloud'); k.shade('M-62 8Q-58 -8 -40 -10H40Q60 -8 62 8Q0 24 -62 8Z',(u,v) => v*.7-.25)
      for (const [x,fill] of [[-50,'red'],[-38,'gold'],[38,'leaf'],[50,'purple']]) banner(k,x,4,1.150,{fill,high:18}); tower(k,-26,2,12,40,{wall:'cloud',roof:'water'}); tower(k,26,2,12,40,{wall:'cloud',roof:'water'}); k.at(0,4,1.450,() => dome(k,0,0,.95,)); k.form(oval(0,10,14,4),'wood',{line:1.200}) })
    cloud(k,-46,34,72,16); cloud(k,46,36,80,16)
  }},
  {id:890, x:1815, y:640, r:96, flat:.48, high:26, cliff:'rock', draw(k) {
    k.ground(() => { for (const [x,y] of [[-70,40],[-34,52],[4,56],[44,50],[76,36]]) fall(k,x,y,13,24) })
    peak(k,-44,-14,72,66,{fill:'navy',snow:.42}); k.form('M22 -4L26 -30L42 -36L62 -30L68 -2Z','stone',{open:true}); k.dots('M46 -34L62 -30L68 -2H48Z',.4); pagoda(k,44,-30,1.500,{floors:4,roof:'navy'}); trees(k,[[-74,4,.8],[-14,-8,.85],[14,2,.9]],blossom); gate(k,-30,14,1); trees(k,[[74,6,.7],[-58,16,.6]],pine); roofs(k,[[-10,20,.65,'night'],[10,24,.65,'night'],[32,18,.7,'red']]); blossom(k,58,22,.8); blossom(k,-46,28,.7)
  }},
  {id:895, side:true, x:1960, y:785, r:30, draw(k) { tree(k,-14,2,.9); k.flat(oval(-18,-16,1.700)+oval(-11,-20,1.700)+oval(-9,-13,1.700),'red'); k.at(10,8,1,() => { k.form('M-7 0V-17Q-6 -21 -2.500 -23V-31H2.500V-23Q6 -21 7 -17V0Z','leaf',{line:1.300}); k.form('M-7 -4V-14H7V-4Z','cloud',{line:1}); k.form('M-3 -34H3V-31H-3Z','gold',{line:1}); k.dots('M2 0V-23Q6 -21 7 -17V0Z',.35) }) }},
  {id:907, side:true, x:1690, y:475, r:30, draw(k) { k.at(0,6,1,() => { k.form('M-14 0V-10H14V0Q0 4 -14 0Z','pink'); k.form('M-14 -10Q0 -15 14 -10Q12 -5 9 -8Q7 -3 3 -7Q0 -2 -4 -7Q-7 -3 -10 -7Q-13 -5 -14 -10Z','cloud',{line:1.200}); for (const x of [-7,0,7]) { k.form(`M${x-1.300} -11V-20H${x+1.300}V-11Z`,'gold',{line:.9}); k.form(`M${x} -26Q${x+2.600} -21 ${x} -20Q${x-2.600} -21 ${x} -26Z`,'orange',{line:.8}) } }); banner(k,-21,8,.8,{fill:'red'}) }},
  {id:1029, side:true, x:1985, y:470, r:34, top:'stone', draw(k) { k.form('M-24 6V-26H24V6H16V-16Q0 -24 -16 -16V6Z','red'); k.dots('M4 -26H24V6H16V-16Q10 -20 4 -21Z',.34); k.form('M-16 6V-2H16V6Z','wood',{line:1.200}); for (const [x,y,s] of [[-4,-28,1],[12,-34,.8],[-20,-36,.7]]) k.at(x,y,s,() => { k.form(oval(-2,0,3,2.300)+oval(7,-2,3,2.300),'ink',{line:0}); k.strokes(['M.7 0V-13','M9.700 -2V-15'],1.500); k.strokes(['M.7 -12L9.700 -14.500'],2.600) }); k.strokes(['M0 -2V-11'],1.200); k.form(oval(0,-12,1.700),'silver',{line:.9}) }},
  {id:1086, x:2160, y:640, r:82, top:'cloud', cliff:'silver', draw(k) {
    k.form('M-34 6C-38 -34 -20 -66 2 -66C24 -66 40 -34 36 6Q0 16 -34 6Z','ice'); k.shade('M-34 6C-38 -34 -20 -66 2 -66C24 -66 40 -34 36 6Q0 16 -34 6Z',(u,v) => (u-.42)*.95); k.form('M-36 -14L-26 -20L-16 -11L-5 -19L6 -11L17 -19L27 -12L37 -18Q38 -6 36 6Q0 16 -34 6Q-36 -4 -36 -14Z','cloud'); k.shade('M-36 -14L-26 -20L-16 -11L-5 -19L6 -11L17 -19L27 -12L37 -18Q38 -6 36 6Q0 16 -34 6Q-36 -4 -36 -14Z',(u,v) => (u-.5)*.9); k.strokes(['M-24 -30Q-20 -50 -6 -58'],3,'cloud')
    k.flat('M-7 10V-1A7 7 0 0 1 9 -1V10Z','ink'); k.strokes(['M2 -66V-84'],2); k.form(oval(2,-87,4),'red',{line:1.200}); for (const r of [9,15]) k.strokes([`M${2-r} ${-87+r*.5}A${r} ${r} 0 0 1 ${2-r} ${-87-r*.5}`,`M${2+r} ${-87+r*.5}A${r} ${r} 0 0 0 ${2+r} ${-87-r*.5}`],1.400)
    for (const [x,y,s,flip] of [[-56,8,1],[58,6,1,1]]) k.at(x,y,s,() => { k.form('M-10 0V-14A10 10 0 0 1 10 -14V0Z','pink'); k.dots('M2 0V-23A10 10 0 0 1 10 -14V0Z',.36); k.form(oval(-1,-12,4),'ice',{line:1.200}); k.strokes(['M-10 -4H-16V4','M10 -4H16V4'],2) },{flip}); cloud(k,-40,30,56,14,{fill:'pink'}); cloud(k,46,32,64,15,{fill:'pink'}); cloud(k,60,-46,44,13,{fill:'pink'})
  }},
  {id:1156, x:2120, y:335, r:98, flat:.46, top:'leaf', high:12, draw(k) {
    k.form('M-26 14Q-14 6 -13 -16Q-12 -52 -26 -66L-20 -70Q-8 -62 -4 -52L-2 -84H8L7 -50Q12 -60 24 -68L29 -64Q15 -50 15 -16Q15 6 32 14Q18 14 11 8Q8 16 2 18Q0 10 -4 9Q-8 16 -14 17Q-15 11 -26 14Z','wood',{line:1.700}); k.shade('M-26 14Q-14 6 -13 -16Q-12 -52 -26 -66L-20 -70Q-8 -62 -4 -52L-2 -84H8L7 -50Q12 -60 24 -68L29 -64Q15 -50 15 -16Q15 6 32 14Q18 14 11 8Q8 16 2 18Z',u => (u-.45)*1.100)
    for (const [x,y,rx,ry,fill] of [[-44,-76,36,20,'pine'],[46,-78,36,20,'pine'],[2,-102,46,26,'leaf'],[-22,-86,30,17,'leaf'],[28,-84,30,17,'leaf']]) { const crown = m.puffs(x,y,rx,ry,11,k.roll); k.form(crown,fill,{line:1.600}); k.shade(crown,(u,v) => (u*.45+v*.75-.56)) }
    const hall = (x, y, s, flip) => k.at(x,y,s,() => { k.form('M-18 0V-8H18V0Z','wood',{line:1.200}); k.form('M-23 -6Q-14 -24 0 -25Q14 -24 23 -6Q0 -12 -23 -6Z','straw'); k.dots('M2 -25Q14 -24 23 -6Q12 -9.500 3 -10Z',.38); k.strokes(['M-23 -6L-27 -13','M23 -6L27 -13'],2); k.flat('M-4 0V-6H4V0Z','ink') },{flip}); hall(-60,12,1); hall(62,12,1); hall(-34,26,.8); hall(38,27,.8); trees(k,[[-80,6,.65],[82,6,.65]],pine,{snow:true}); peak(k,-84,-6,30,30,{snow:.5}); banner(k,0,32,1,{fill:'red'})
  }}
]

// --- The sheet ---------------------------------------------------------------------------

// Places that nobody knows yet. New arcs of the story move in here one after the other.
const beyond = [[1890,235],[1735,310],[1745,165]]
const newland = k => { palm(k,-22,2,.8); rock(k,-6,-6,1.200); trees(k,[[18,-4,.8],[30,5,.7]]); banner(k,4,8,1.300,{fill:'gold'}) }
// Turns of the way between two islands
const via = {
  62:[[330,400],[470,300]], 64:[[650,240]], 68:[[815,205]], 70:[[965,215]], 78:[[1120,300]], 144:[[1494,372],[1506,500]], 207:[[1050,610]], 227:[[815,600]],
  264:[[840,745]], 337:[[1240,860]], 385:[[1462,850],[1440,945]], 408:[[1320,1080]], 418:[[1165,1065]], 459:[[835,1060]], 490:[[665,1090],[655,1200]], 517:[[830,1280]],
  523:[[1040,1236],[1190,1246]], 579:[[1540,1290],[1640,1275]], 629:[[1900,1240]], 751:[[2130,1165]], 783:[[2110,1010]], 878:[[1790,930],[1700,830]], 890:[[1690,690]], 1086:[[1980,720]], 1156:[[2230,500]]
}
const grow = p => p.side ? 1.120 : 1.160
const outline = p => {
  if (p.shore) return {raft:[oval(0,10,51,18)],hole:[oval(0,17,85,33)],roots:[oval(0,12,p.r*.98,p.r*.36)],deep:[oval(0,10,60,17)],isles:[[-34,-16],[30,-18],[-38,22],[36,22],[0,6]].map(([x,y]) => oval(x,y,20,9)),
    steps:[[-34,30],[26,30],[-46,42],[40,42]].map(([x,y]) => oval(x,y,14,5))}[p.shore] ?? []
  return [m.shifted(coastOf(p),0,(p.high ?? 9)+1,1.100)]
}
const coastOf = p => m.coast(dice(p.id),p.r,p.r*(p.flat ?? .46))

export function plan(arcs) {
  let more = 0
  // When the free places are used up, small islands move in between them.
  const free = i => beyond[i] ?? [1700+i*71%270,120+i*53%220]
  return {size, folds:[6,2], via, places:arcs.map(({id, extra}) => {
    const place = places.find(p => p.id===id)
    if (place) return place
    const [x,y] = free(more++)
    return {id,side:extra,x,y,r:extra || more>beyond.length ? 34 : 56,draw:newland}
  })}
}

export async function draw(k, {places, tone, way, count, pause, t, words}) {
  const {pen, roll} = k, [w,h] = size, seen = places.filter(p => tone(p.id)>0)
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  k.tone = .5
  k.dots(box(0,0,w,h),.05,'sea')
  k.tone = 1
  // The sea gets its colour wherever you have been.
  if (seen.length===places.length) k.flat(box(0,0,w,h),'sea')
  else if (seen.length) {
    const known = k.path(seen.map(p => m.shifted(m.coast(dice(p.id+500),p.r*1.250,p.r,{n:9,rough:.09}),p.x,p.y)))
    way.slice(0,count).forEach(points => points.forEach(([x,y],i) => known[i ? 'lineTo' : 'moveTo'](x,y)))
    pen.lineCap = pen.lineJoin = 'round'
    for (const [far,part] of [[156,.1],[131,.24],[109,.42],[89,.66],[70,1]]) {
      pen.strokeStyle = part<1 ? k.screen(part,'sea') : k.color('sea')
      pen.lineWidth = far*2
      pen.stroke(known)
    }
  }
  // Lines from the compass over the whole sea
  const [cx,cy] = [1146,1372], rays = []
  for (let i=0; i<32; i++) { const a = i*TAU/32; rays.push(`M${cx+Math.cos(a)*90} ${cy+Math.sin(a)*90}L${cx+Math.cos(a)*2700} ${cy+Math.sin(a)*2700}`) }
  pen.globalAlpha = .3
  pen.strokeStyle = k.color('deep')
  pen.lineWidth = .8
  for (const d of rays) pen.stroke(new Path2D(d))
  pen.globalAlpha = 1

  // Lines around every shore, all at once, so that they run together between two islands.
  for (const known of [false,true]) {
    const path = new Path2D()
    for (const p of places) if (tone(p.id)>0===known) k.at(p.x,p.y,grow(p),() => path.addPath(k.path(outline(p))))
    pen.lineJoin = 'round'
    k.tone = known ? 1 : 0
    const line = known ? k.color('deep') : k.color('ink')
    for (const [far,width,fill,alpha] of [[31,1,'sea',.45],[20,1.300,'sea',.75],[10,1.600,'shallow',1]]) {
      pen.strokeStyle = line
      pen.lineWidth = far*2+width
      pen.globalAlpha = 1
      if (!known) pen.globalAlpha = alpha*.7
      pen.stroke(path)
      pen.globalAlpha = 1
      pen.strokeStyle = k.color(fill)
      pen.lineWidth = far*2-width
      pen.stroke(path)
    }
  }
  await pause()
  // Waves where there is room for them
  const busy = [...places.map(p => [p.x,p.y+p.r*.2,p.r*1.150+44]),[cx,cy-20,150],[285,215,215],[585,300,120]]
  for (let i=0, put=0; i<900 && put<95; i++) {
    const x = roll.of(80,w-80), y = roll.of(80,h-80)
    if (busy.some(([a,b,r]) => Math.hypot(x-a,(y-b)*1.250)<r) || Math.abs(x-560)<95 || Math.abs(x-1585)<95) continue
    busy.push([x,y,52])
    put++
    k.tone = seen.some(p => Math.hypot(p.x-x,p.y-y)<p.r+95) ? 1 : 0
    m.ripples(k,x,y,roll.of(.7,1.050),k.tone ? 'deep' : 'ink')
  }
  const passed = id => tone(id)>0 ? 1 : 0
  k.tone = passed(62)
  k.seed(62)
  m.range(k,560,-30,h+30,{gaps:[[212,372]]})
  await pause()
  k.tone = passed(523)
  k.seed(523)
  m.range(k,1585,-30,h+30,{gaps:[[712,792],[1226,1330]]})
  k.at(1585,1318,1,() => { k.form('M-62 0C-58 -50 -40 -92 -6 -96C34 -94 54 -56 64 0Z','rock',{open:true}); k.dots('M4 -96C34 -94 54 -56 64 0H34Q34 -46 4 -60Z',.42); k.flat('M-34 0Q-32 -52 0 -54Q32 -52 34 0Z','ink'); k.form('M-34 0Q-30 -14 0 -13Q30 -14 34 0Z','water',{line:1}) })
  // The way lies on the water, below the islands.
  way.forEach((points,i) => { if (points.length>1) { k.tone = i<count ? 1 : 0; trail(k,points,{done:i<count}) } })
  await pause()

  for (const p of places.toSorted((a,b) => a.y-b.y)) {
    k.tone = tone(p.id)
    k.seed(p.id)
    if (p.shore==='cloud') k.dots(oval(p.x,p.y+(p.r>50 ? 90 : 38),p.r*1.050,p.r*.230),.4,'deep')
    k.boxes.set(p.id,k.bounds(() => k.at(p.x,p.y,grow(p),() => {
      if (!p.shore) m.land(k,coastOf(p),p)
      k.stand(p.id,() => p.draw(k))
    })))
    await pause()
  }
  // What lives out there
  k.seed(5)
  k.tone = passed(490)
  k.at(735,1392,.9,() => { for (const [x,y,s,flip] of [[-34,0,1],[34,2,1,1],[-12,-6,1.250],[14,-4,1.150,1]]) k.at(x,y,s,() => { k.form('M-6 0C-10 -18 -22 -22 -18 -38C-15 -48 -4 -46 -5 -38C-6 -33 -11 -35 -10 -38C-14 -30 0 -22 6 0Z','red'); k.strokes(['M-9 -14l4 -1.500','M-13 -22l4.500 -2','M-14 -30l4 -.5'],1.200,'cloud') },{flip}); k.form(m.puffs(0,2,58,8,15,roll),'cloud',{line:1.200}) })
  k.tone = passed(1086)
  k.at(2270,1385,.95,() => { k.form('M-52 6C-46 -34 -8 -34 -6 6Z M14 6C18 -24 46 -24 48 6Z','leaf',{open:true}); k.dots('M-26 -23C-12 -22 -7 -8 -6 6H-20Q-20 -14 -26 -23Z M34 -16C44 -12 47 -2 48 6H38Q38 -8 34 -16Z',.4); k.form('M-74 6C-80 -26 -78 -46 -92 -50C-104 -52 -110 -44 -104 -40L-96 -39C-90 -34 -94 -14 -92 6Z','leaf'); k.flat(oval(-96,-45,1.500),'ink'); k.strokes(['M-80 -30L-73 -34','M-77 -18L-70 -21','M-40 -21L-42 -30','M-26 -23L-23 -32'],2); k.form(m.puffs(-20,7,84,7,17,roll),'cloud',{line:1.100}) })
  k.tone = 0
  mist(k,1785,235,330,250,8)
  for (const [x,y] of beyond) if (!places.some(p => p.x===x && p.y===y)) k.write('?',x,y+16,46,{align:'center',edge:'paper'})
  k.tone = 1
  compass(k,cx,cy,82,{north:t('N','N')})
  title(k,268,205,270,'One Piece',words,{size:46,above:t('Seekarte','Sea chart')})
  frame(k,w,h)
}
