// A football pitch between the city and the sea. See aoashi.md.
import { box, oval } from './kit.js'
import { compass, frame, terraces, title, trail } from './paper.js'
import * as m from './motifs.js'

export const look = {face:'"Barlow Condensed", sans-serif',names:{accent:'#bc3925',paper:'#fff8da'},hand:{paper:'#fff8da',ink:'#11293a'}}
export const colors = {
  dusk:'#ff9d59',sun:'#ffe680',water:'#68c6cb',deep:'#186482',pine:'#16685c',leaf:'#87bd59',pitch:'#55a571',
  wood:'#90503c',wall:'#fff0cd',stone:'#92abb0',cloud:'#fff9e8',gold:'#ffbc27',red:'#d63926',sand:'#ffce7e'
}
export function plan(arcs) {
  return terraces(arcs,[[259,511,197],[680,470,164],[1120,545],[1512,430],[1326,883],[852,916],[342,890,217]],
    {6:[[459,427]],11:[[885,553]],13:[[1334,424]],19:[[1651,715]],25:[[1075,818]],31:[[581,958]]})
}

function light(k,x,y,s) {
  k.at(x,y,s,() => {
    k.form('M-8 0L-3 -115H4L9 0Z','ink')
    k.form('M-23 -106L-29 -148H29L23 -106Z','deep',{line:3})
    for (let i=0;i<3;i++) for (let j=-2;j<3;j++) k.form(oval(j*9,-115-i*12,4.6),'sun',{line:1})
    k.line('M-2 -101L-4 -9',1.8,'wall')
  })
}

function ball(k,x,y,r) {
  k.at(x,y,r/31,() => {
    const round = oval(0,0,31)
    k.form(round,'wall',{line:2})
    for (let i=0;i<5;i++) k.at(0,0,1,() => {
      k.flat('M-9 -29L-5 -23H5L9 -29Q0 -32 -9 -29Z','ink')
      k.line('M0 -23V-8',1.6)
    },{turn:i*Math.PI*.4})
    k.flat('M0 -11L11 -3L7 9H-7L-11 -3Z','ink')
    k.shade(round,(u,v) => (u+v-1.11)*.72)
  })
}

function tactics(k) {
  for (const x of [-65,65]) k.form(box(x,-52,10,52),'wood')
  k.form(box(-105,-149,210,130),'pine',{line:5})
  k.line(box(-93,-136,186,105),3,'wall')
  k.strokes(['M0 -136V-31M-93 -112H-62V-56H-93M93 -112H62V-56H93',oval(0,-84,19)],2,'wall')
  k.strokes(['M-72 -44L-34 -107L24 -55L63 -110M43 -102L63 -110L66 -90'],4,'gold')
  for (const [x,y] of [[-72,-44],[-34,-107],[24,-55]]) k.form(oval(x,y,7),'red')
}

function bus(k) {
  k.form('M-124 -12V-89Q-123 -101 -111 -101H87L108 -94L124 -47V-9H-120Z','gold',{line:4})
  k.form('M-122 -28L95 -55L123 -49V-18L-122 -12Z','deep')
  for (let x=-111;x<79;x+=31) k.form(box(x,-89,26,34),'ink')
  k.form('M84 -89H103L115 -54H84Z','water')
  for (const x of [-78,74]) {
    k.form(oval(x,-12,21),'ink')
    k.form(oval(x,-12,12),'wall')
    k.flat(oval(x,-12,7),'stone')
  }
  k.form(box(106,-36,15,9),'sun')
  k.line('M-98 -71L-83 -85M-37 -72L-23 -85M85 -70L99 -84',2,'wall')
}

function ground(k,x,y,i) {
  k.at(x,y,1,() => {
    if (i===0) {
      m.land(k,m.coast(k.roll,157,49),{cliff:'wood',top:'sand'})
      m.ripples(k,-122,49,1.3)
    } else {
      k.form('M-114 -47H113L157 30H-160Z',i===5 ? 'stone' : 'pitch',{line:2})
      k.line('M-103 -40H103L141 23H-143Z',2,'wall')
      if (i!==5) k.strokes([oval(0,-9,34,14),'M0 -40V22M-119 -22H-85L-95 7H-133M119 -22H85L95 7H133'],2,'wall')
    }
    for (const side of [-1,1]) {
      if (i===0) m.palm(k,side*96,0,1.8,{flip:side<0})
      else m.tree(k,side*126,-11,1.3)
    }
  })
}

function landmark(k,i) {
  switch (i) {
    case 0:
      m.lighthouse(k,-24,0,4)
      m.house(k,32,-1,2.4)
      return m.boat(k,93,15,1.3)
    case 1:
      m.block(k,0,0,194,88,{cap:'deep',rows:3,cols:10})
      m.block(k,-47,0,56,131,{cap:'gold',cols:2,rows:5})
      k.form(oval(-47,-108,16),'cloud')
      k.line('M-47 -121V-108L-36 -102',3)
      return m.banner(k,47,-91,1.9)
    case 2:
      k.form('M-109 -8L-84 -111H82L112 -9Z','pitch')
      for (let j=0;j<=10;j++) k.line([[-84+j*16.8,-110],[-108+j*22,-9]],1.8,'wall')
      for (let j=0;j<7;j++) k.line([[-85-4*j,-106+j*15],[84+4*j,-106+j*15]],1.8,'wall')
      k.line('M-85 0V-110H84V0',14)
      k.line('M-85 0V-110H84V0',8,'wall')
      return ball(k,45,-28,36)
    case 3: return tactics(k)
    case 4:
      m.block(k,0,0,190,75,{wall:'deep',cols:12,rows:4,glass:'gold'})
      k.form('M-112 -75L-78 -114H80L112 -75Z','red',{line:3})
      for (const x of [-80,0,80]) m.banner(k,x,-105,1.6,{fill:x ? 'gold' : 'red'})
      return m.fence(k,-95,0,190,25)
    case 5: return bus(k)
    case 6:
      for (const side of [-1,1]) light(k,side*93,-29,1.16)
      m.arena(k,0,-34,251,73,{floor:'pitch',rows:3,arches:18})
      k.form(oval(0,-104,125,44),'gold',{line:3})
      k.form(oval(0,-101,98,30),'pine')
      k.strokes([box(-59,-115,118,29),'M0 -115V-86',oval(0,-101,12,7)],2,'wall')
      return
    default: return m.gable(k,0,0,150,84)
  }
}

export async function draw(k,{size:[w,h],places,tone,way,count,pause,t,words}) {
  k.seed(75)
  k.flat(box(0,0,w,h),'dusk')
  for (let i=0;i<7;i++) k.flat(box(0,80*i,w,80),'sun',i*.086)
  m.sun(k,275,202,105,{fill:'sun'})
  for (const [x,y] of [[102,179],[575,127],[1243,166],[1354,136],[1688,222]]) m.cloud(k,x,y,282,42)
  for (let i=0;i<58;i++) {
    const x = i*32, high = Math.min(Math.abs(x-890)<220 ? 41 : 181,24+k.roll()*115+(x>1230 && x<1430 ? 50 : 0))
    k.tone = .43+k.roll()*.32
    m.block(k,x,320,30+k.roll()*42,high,{wall:'deep',glass:'gold',cols:3,rows:Math.ceil(high/18)})
  }
  k.tone = 1
  k.form(box(-10,312,w+20,h),'water')
  for (let i=0;i<90;i++) m.ripples(k,k.roll()*w,325+k.roll()*(h-330),.8+k.roll(),i%3 ? 'wall' : 'deep')
  m.boat(k,113,407,1.8)
  m.boat(k,449,368,1.06,{flip:true})
  const coast = 'M-10 745Q268 739 448 598L504 375L830 361L967 390L1162 395L1357 325L1810 321V932L1467 1024L1185 995L925 1065L740 1020L338 1066L-10 989Z'
  k.at(0,19,1,() => k.form(coast,'wood',{line:3}))
  k.form(coast,'leaf',{line:4})
  for (const [x,y] of [[681,503],[1120,532],[858,856],[1354,864]]) {
    k.at(x,y,1,() => {
      for (let i=0;i<5;i++) k.flat(box(-190+i*76,-97,38,194),'pine',.12)
      k.strokes([box(-188,-97,376,193),'M0 -97V96',oval(0,0,45)],3,'wall')
    },{turn:-.045})
  }
  for (const [x,y] of [[1634,880],[1176,982],[622,978],[545,555],[975,614],[1102,414]]) {
    for (let i=0;i<5;i++) m.grass(k,x+k.roll()*65,y+k.roll()*25,1,'pine')
    m.bush(k,x,y,1.35,'pine')
  }
  const track = 'M-25 828Q395 681 778 694T1370 621Q1642 486 1822 520'
  k.line(track,51)
  k.line(track,45,'sand')
  k.line(track,17,'deep')
  k.line(track,8,'wall')
  for (const [x,y] of [[163,766],[503,698],[893,688],[1193,659],[1660,516]]) {
    for (let i=0;i<5;i++) m.tree(k,x-68+i*29,y-19+k.roll()*14,1.3+k.roll(),{leaf:i%2 ? 'leaf' : 'pine'})
    m.streetlamp(k,x+59,y+28,58)
  }
  m.car(k,686,704,1.5,{van:true})
  m.car(k,1053,685,1.2,{fill:'gold',flip:true})
  await pause()
  for (const {id,x,y,i} of places) {
    k.tone = tone(id)
    ground(k,x,y,i)
  }
  k.tone = 1
  way.forEach((path,i) => trail(k,path,{done:i<count,width:8}))
  for (const {id,x,y,i,high} of places) {
    k.tone = tone(id)
    k.at(x,y,1,() => {
      k.stand(id,() => landmark(k,i))
      k.stand(id,() => ball(k,-98,1,i===6 ? 34 : 19),{late:true})
    })
    k.boxes.set(id,[x-138,y-high,x+138,y+32])
    await pause()
  }
  k.tone = 1
  for (const side of [-1,1]) {
    light(k,900+side*811,h,2.55)
    for (let i=0;i<6;i++) m.tree(k,900+side*(600+i*62),h+32,2+i*.55,{leaf:'pine'})
  }
  m.boat(k,1095,h-55,1.3)
  m.boat(k,569,h-44,1.45,{flip:true})
  title(k,893,149,334,'Ao Ashi',words,{size:61,above:t('SPIELPLAN','MATCH PLAN'),fill:'pine'})
  compass(k,1651,155,81)
  frame(k,w,h)
}

export function air({drift,here}) {
  for (let i=0;i<8;i++) {
    drift('bird',86+i*203,202-i%3*47,36,'#102d41',9+i,162,-55,-10)
    drift('wave',287+i*154,1094+i%4*11,66,'#fffada',6+i*.25,84,5)
  }
  for (let i=0;i<14;i++) drift('confetti',here.x-184+i*21,here.y-216+i%5*24,16+i%3*5,['#f9b812','#116857','#e64027'][i%3],5+i*.12,87,152,276)
}
