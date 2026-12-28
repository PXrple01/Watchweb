// Terraces of the moonlit city. See shadow.md.
import { box, oval, TAU } from './kit.js'
import { compass, frame, terraces, title, trail } from './paper.js'
import * as m from './motifs.js'

export const look = {face:'"Barlow Condensed", sans-serif',names:{accent:'#a42e53',paper:'#fff0df'},hand:{paper:'#fff0df',ink:'#160e2c'}}
export const colors = {
  ribbon:'#9e1337',night:'#332251',violet:'#7953a0',haze:'#c9a7df',stone:'#827194',wall:'#e9d8e6',cloud:'#f8e5cb',
  wood:'#723d58',gold:'#ffd36a',red:'#da234b',leaf:'#44607d',pine:'#253651',water:'#74d3da',sand:'#e8baa7'
}
export function plan(arcs) {
  return terraces(arcs,[[337,344],[856,379,189],[1375,343,213],[1471,693,187],[910,695,169],[316,682,220],[422,1005],[929,947,105],[1421,1020,204]],
    {3:[[590,352]],6:[[1193,421]],10:[[1658,538]],15:[[1203,643]],21:[[628,602]],24:[[151,860]],29:[[762,1091],[1112,1092]]})
}

function rose(k,x,y,r) {
  k.at(x,y,r/30,() => {
    k.form(oval(0,0,31),'ink')
    for (let i=0;i<8;i++) k.at(0,0,1,() => {
      k.form('M0 0Q-16 -23 0 -29Q16 -23 0 0Z',i%2 ? 'red' : 'gold',{line:1.6})
    },{turn:i*TAU/8})
    k.form(oval(0,0,8),'wall')
  })
}

function spire(k,x,y,h,wall = 'stone') {
  k.at(x,y,h/160,() => {
    k.form('M-16 0V-91H16V0Z',wall,{line:2})
    k.form('M-23 -87Q-6 -109 0 -157Q7 -109 23 -87Z','night',{line:3})
    k.dots('M4 0V-87H17V0Z',.43)
    k.form(oval(0,-153,4),'gold')
    for (const py of [-78,-39]) k.at(0,py,1,() => k.form('M-6 28V8L0 0L6 8V28Z','gold'))
  })
}

function church(k) {
  k.form('M-90 0V-97L0 -179L90 -97V0Z','wall',{line:3})
  k.form('M-80 -79L0 -161L80 -79Z','night')
  for (const x of [-77,-44,44,77]) spire(k,x,0,Math.abs(x)>60 ? 195 : 98)
  rose(k,0,-103,37)
  k.form('M-20 1V-37Q-20 -51 0 -61Q20 -51 20 -37V1Z','night')
  k.line('M0 -47V-1',4,'gold')
}

function garden(k) {
  k.form('M-88 0V-63Q0 -211 88 -63V0H71V-59Q0 -181 -71 -59V0Z','night',{line:3})
  for (let i=0;i<9;i++) {
    const x = (i-4)*19
    k.line([[x,0],[x,-109+x*x*.009]],3)
    k.form(oval(x,-109+x*x*.009,4),'gold')
  }
  k.line('M-83 -29H83M-83 -9H83',4)
  for (const x of [-89,89]) {
    m.pillar(k,x,0,26,99,{fill:'stone'})
    m.bush(k,x,4,2.1,'pine')
    rose(k,x,-96,17)
  }
  rose(k,0,-131,28)
}

function landmark(k,i) {
  switch (i) {
    case 0: return garden(k)
    case 1:
      spire(k,37,0,181,'wall')
      m.gable(k,-18,0,122,82,{roof:'night',beams:true,lit:[1,3]})
      k.form('M-57 -23V-68A23 23 0 0 1 -11 -68V-23Z','gold')
      k.line('M-34 -88V-28M-56 -64H-12',3)
      return m.fence(k,-68,-13,68,31,{step:10})
    case 2: return church(k)
    case 3:
      k.form(oval(0,-91,83),'night',{line:4})
      k.line(oval(0,-91,69),3,'gold')
      k.form('M0 -153L33 -91L0 -24L-33 -91Z','violet',{line:3})
      k.flat('M0 -139L23 -91L0 -42Z','gold')
      for (const x of [-96,-58,58,96]) m.pillar(k,x,0,20,Math.abs(x)+18,{broken:Math.abs(x)>70})
      return m.crystal(k,0,3,1.56,'water')
    case 4:
      for (const x of [-74,-38,0,38,74]) m.banner(k,x,-103,1.9,{high:x ? 21 : 30,fill:x ? 'red' : 'gold'})
      return m.arena(k,0,-30,211,67,{floor:'red',rows:3,arches:15})
    case 5:
      k.form(oval(18,-114,88),'red',{line:4})
      for (const [x,h] of [[-44,138],[62,123],[-8,213],[23,94]]) spire(k,x,0,h,'night')
      for (const x of [-70,73]) m.bare(k,x,0,2,{flip:x<0})
      return rose(k,-10,-59,15)
    case 6:
      m.block(k,0,0,181,70,{wall:'stone',cap:'gold',cols:8})
      for (const x of [-78,-26,26,78]) m.pillar(k,x,0,16,85)
      k.form('M-110 -81L0 -147L110 -81Z','night',{line:3})
      k.line('M-85 -89L0 -137L85 -89Z',2,'gold')
      k.form(oval(0,-110,16),'gold')
      return k.line('M0 -121L7 -110L0 -99L-7 -110Z',3)
    case 7:
      m.steam(k,0,-62,1.8)
      k.form('M-70 -32Q-70 3 0 3Q70 3 70 -32Z','gold')
      k.form(oval(0,-32,70,19),'water')
      return m.ripples(k,0,-31,1.66,'wall')
    case 8:
      for (const x of [-97,-55,55,97]) m.tower(k,x,0,29,Math.abs(x)>62 ? 76 : 111,{roof:'gold',top:'dome',bands:3,flag:'red'})
      m.dome(k,0,1,5.3,{roof:'red'})
      return rose(k,0,-89,22)
    default: return spire(k,0,0,147)
  }
}

// The same masonry carries each district on a different level.
function arcade(k,y) {
  k.at(0,y,1,() => {
    k.form(box(-4,0,1808,244),'stone',{line:4})
    for (let i=0;i<12;i++) k.at(75+i*150,0,1,() => {
      k.form('M-57 218V104Q-57 65 0 37Q57 65 57 104V218Z','night',{line:4})
      k.line('M-49 199V105Q-49 66 0 44Q49 66 49 105',3,'violet')
      k.form('M-11 20L0 47L11 20Z','gold')
      k.dots(box(53,34,27,172),.31)
    })
    k.form(box(-5,0,1810,17),'haze',{line:4})
    k.form(box(-5,-28,1810,29),'wall',{line:2})
    k.dots(box(-5,7,1810,31),.39)
  })
}

export async function draw(k,{size:[w,h],places,tone,way,count,pause,t,words}) {
  k.seed(212)
  k.flat(box(0,0,w,h),'night')
  for (let i=0;i<8;i++) k.flat(box(0,60*i,w,60),'violet',.113*i)
  for (let i=0;i<183;i++) k.flat(oval(k.roll()*w,k.roll()*349,1+k.roll()*2.2),'gold')
  k.form(oval(277,196,150),'cloud',{line:4})
  k.flat('M176 93A143 143 0 0 0 392 279A137 137 0 0 1 176 93Z','sand')
  for (const [x,y,r] of [[204,202,32],[265,110,21],[301,123,7],[156,176,12],[198,133,16]]) k.dots(oval(x,y,r),.28)
  for (const [x,y] of [[182,238],[496,140],[1196,204],[1637,233]]) m.cloud(k,x,y,318,37,{fill:'haze'})
  for (let row=0;row<3;row++) {
    const y = 357+row*331
    for (let i=0;i<38;i++) {
      const x = i*49
      const high = 30+k.roll()*(row===0 ? 59 : 79)
      k.tone = .61+row*.16
      if (i%6===0) spire(k,x,y-22,high*1.52)
      m.gable(k,x,y,53,high,{roof:'night',wall:'violet',lit:[1,2],high:.66})
    }
    k.tone = 1
    k.form(box(-8,y-6,w+16,107),'stone',{line:2})
    arcade(k,y+79)
    for (const x of [105,567,1172,1667]) m.streetlamp(k,x,y+12,76)
    await pause()
  }
  way.forEach((path,i) => trail(k,path,{done:i<count,width:7}))
  for (const {id,x,y,i,extra,high} of places) {
    const r = extra ? 83 : 126
    k.tone = tone(id)
    k.at(x,y,1,() => {
      k.form(box(-r,-6,r*2,22),'wall')
      k.stand(id,() => landmark(k,i))
      if (!extra) k.stand(id,() => {
        m.bush(k,-89,15,2,'pine')
        rose(k,-92,-4,12)
        rose(k,-72,8,7)
      },{late:true})
    })
    k.boxes.set(id,[x-r,y-high,x+r,y+25])
    await pause()
  }
  k.tone = 1
  for (const side of [-1,1]) {
    for (let i=0;i<6;i++) spire(k,900+side*(835-i*58),h,295/(i+1)+65,'night')
    for (let i=0;i<9;i++) m.bush(k,900+side*(810-42*i),h+9,4,'night')
    for (let i=0;i<6;i++) rose(k,900+side*(838-64*i),h-48-i%2*13,33-i*3)
  }
  title(k,903,133,557,'The Eminence in Shadow',words,{size:52,above:t('MONDATLAS','MOON ATLAS'),tint:'cloud',fill:'ribbon'})
  compass(k,1655,156,77)
  frame(k,w,h)
}

export function air({drift,here}) {
  for (let i=0;i<11;i++) {
    drift('star',120+i*157,116+i%4*39,24,'#ffe997',5+i%3,6,-9,92)
    drift('petal',here.x-219+i*33,here.y-216+i%5*21,24,'#ec2959',5+i*.32,106,183,187)
    drift('ember',here.x-138+i*31,here.y+10-i%3*24,16,'#ffb841',5+i*.19,-18,-120,23)
  }
}
