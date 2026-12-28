// The route climbs through a sea of clouds. See shangrila.md.
import { box, oval } from './kit.js'
import { compass, frame, terraces, title, trail } from './paper.js'
import * as m from './motifs.js'

export const look = {face:'"Barlow Condensed", sans-serif',names:{accent:'#bc3925',paper:'#fff4d6'},hand:{paper:'#fff4d6',ink:'#11253d'}}
export const colors = {
  sky:'#70c8e8', deep:'#205990', water:'#42c9db', ice:'#85efee', stone:'#b0967f', wood:'#87503c',
  wall:'#fff1d2', sand:'#eed18c', cloud:'#fffcf0', pine:'#217361', leaf:'#9acc54', pink:'#ff93a3',
  red:'#df3b28', gold:'#ffbd2b', dusk:'#685892', blue:'#2572b5'
}
export function plan(arcs) {
  return terraces(arcs,[[300,342],[870,406,178],[1430,293],[1370,646,184],[810,704,220],[277,647],[381,1008],[940,1010,181],[1490,993,195]],
    {4:[[580,310]],9:[[1190,404]],15:[[1650,445]],19:[[1094,605]],26:[[543,614]],29:[[146,814]],34:[[663,978]],41:[[1180,1028]]})
}

// Stone keels hang below the turf, with loose pieces still floating nearby.
function island(k,i) {
  const rim = 'M-167 -4L-112 -27L-66 -22L-4 -46L75 -28L120 -34L171 -2L116 23L61 21L19 37L-45 26L-96 31Z'
  k.form('M-163 -4L-130 56L-94 67L-79 84L-39 81L-5 138L29 90L72 85L97 59L125 57L165 -3Z','stone',{line:3})
  k.flat('M-5 138L6 47L45 18L121 1L165 -3L125 57L97 59L72 85L29 90Z','ink',.33)
  k.strokes(['M-92 22L-79 84M-125 24L-116 45M-57 43L-39 81L-32 44M99 18L88 49M54 31L43 62'],2)
  k.form(rim,'leaf',{line:3})
  k.dots('M-165 -3L-93 5L-28 -11L31 -20L124 0L171 -2L116 23L61 21L19 37L-45 26L-96 31Z',.19)
  for (const x of [-124,-98,99,124]) {
    m.grass(k,x,8,1.1)
    if (i!==8) m.pine(k,x,-8,1+k.roll())
  }
  for (const [x,y] of [[-124,87],[57,112],[85,89]]) m.rock(k,x,y,.5+k.roll()*.6)
  if (i%2===0) {
    m.fall(k,-104,139,23,113)
    m.cloud(k,-101,144,108,22)
  }
  if (i===8) m.ripples(k,86,2,2)
}

function town(k) {
  for (const side of [-1,1]) {
    m.tower(k,side*52,0,45,87,{bands:2,flag:'gold',roof:'blue'})
    m.house(k,side*81,8,1.8)
  }
  k.form('M-39 0V-78H39V0H21V-29A21 23 0 0 0 -21 -29V0Z','wall',{line:3})
  k.form('M-45 -74L-18 -99H21L45 -74Z','red')
  k.form(oval(0,-64,10),'gold')
}

function forge(k) {
  m.gable(k,28,2,114,64,{beams:true})
  m.tower(k,-15,-44,27,84,{top:'flat',wall:'stone',bands:3})
  m.steam(k,-15,-145,1.25)
  k.form('M-111 -64H4V-46C-20 -44 -38 -24 -15 -10L-6 2H-87L-79 -10Q-53 -32 -66 -41Q-90 -41 -111 -64Z','deep',{line:4})
  k.line('M-91 -57H-3',4,'ice')
  m.wheel(k,60,-14,29,'wood')
}

function wings(k) {
  k.form(oval(0,-83,67),'gold',{line:3})
  for (const flip of [true,false]) k.at(0,0,1,() => {
    k.form('M0 -46Q30 -114 120 -140L98 -107L125 -115L82 -79L101 -82L65 -56L73 -56L28 -33Z','red',{line:3})
    k.flat('M12 -49L96 -118L60 -73L77 -83L38 -52L58 -60L28 -42Z','gold')
  },{flip})
  k.form('M0 -124L24 -55L0 0L-24 -55Z','cloud',{line:3})
  k.form('M0 -110L15 -55L0 -18Z','gold')
}

function landmark(k,i) {
  switch (i) {
    case 0: return town(k)
    case 1:
      for (const turn of [-.24,.24]) k.at(0,-91,1,() => {
        k.form(oval(0,-35,12,46),'wall',{line:3})
        k.flat(oval(0,-40,6,30),'pink')
      },{turn})
      m.mill(k,0,0,3.8)
      m.hut(k,-72,9,1.7,{roof:'gold'})
      return m.hut(k,74,7,1.55,{roof:'gold'})
    case 2: return forge(k)
    case 3:
      k.form(oval(-15,-85,86),'gold')
      m.blossom(k,14,-4,4.2)
      m.blossom(k,-55,0,2.4)
      k.form('M-35 5L-31 -57L-12 -65L1 -52L7 5Z','stone',{line:3})
      return k.strokes(['M-27 -39H-10M-27 -30H-15M-27 -21H-20'],3)
    case 4:
      m.tower(k,8,-14,46,135,{roof:'blue',bands:2,flag:'gold',windows:4})
      m.tower(k,-41,0,37,96,{bands:1})
      m.tower(k,52,0,34,81,{bands:2})
      return m.gable(k,0,3,68,56,{roof:'blue',beams:true})
    case 5:
      for (const side of [-1,1]) m.pillar(k,side*64,0,33,90,{fill:'stone'})
      k.form('M-98 -94L-70 -115L0 -138L71 -115L97 -94L72 -76H-74Z','stone',{line:4})
      k.form('M-31 -103L-11 -138L28 -124L36 -90L0 -72Z','deep')
      k.form(oval(2,-102,11),'ice')
      return m.crystal(k,0,3,2)
    case 6: return wings(k)
    case 7:
      k.form(oval(-4,-95,78),'dusk',{line:3})
      k.flat('M12 -156A57 57 0 1 0 48 -68A59 59 0 0 1 12 -156Z','wall')
      for (const [x,s] of [[-79,2.7],[-46,1.9],[56,3.9],[17,2.2]]) m.pine(k,x,0,s,{leaf:'deep'})
      return m.crystal(k,-16,3,1.6)
    case 8: return m.ship(k,0,4,2.7,{sail:'wall',flag:'red'})
    default: return m.lighthouse(k,0,0,3)
  }
}

export async function draw(k,{size:[w,h],places,tone,way,count,pause,t,words}) {
  k.seed(101)
  k.flat(box(0,0,w,h),'sky')
  k.flat('M0 0H1800V422Q1110 155 0 282Z','deep',.24)
  m.sun(k,271,124,69)
  for (let i=0;i<36;i++) {
    const x = k.roll()*w, y = 93+k.roll()*(h-93)
    m.cloud(k,x,y,93+k.roll()*239,17+k.roll()*43,{line:1,dots:.91})
  }
  for (const [x,y] of [[585,485],[1595,750],[677,865],[1143,210],[134,538]]) {
    k.at(x,y,.27,() => island(k,3))
    m.tower(k,x,y,15,37,{flag:'red'})
  }
  await pause()
  for (const {id,x,y,i} of places) {
    k.tone = tone(id)
    k.at(x,y,1,() => island(k,i))
  }
  k.tone = 1
  way.forEach((path,i) => trail(k,path,{done:i<count,width:7}))
  for (const {id,x,y,i,high} of places) {
    k.tone = tone(id)
    k.at(x,y,1,() => {
      k.stand(id,() => landmark(k,i))
      k.stand(id,() => m.crystal(k,93,15,1.25,i%3 ? 'gold' : 'ice'),{late:true})
    })
    k.boxes.set(id,[x-140,y-high,x+140,y+31])
    await pause()
  }
  k.tone = 1
  for (const x of [0,210,405,795,1060,1265,1550,1780]) m.cloud(k,x,h,505,88)
  for (const x of [0,1780]) {
    m.peak(k,x,h,374,284,{fill:'deep'})
    m.pine(k,x===0 ? 93 : 1720,h,6)
    m.crystal(k,x===0 ? 146 : 1650,h,3.4)
  }
  m.ship(k,558,196,1.15,{sail:'gold'})
  title(k,903,135,472,'Shangri-La Frontier',words,{size:49,fill:'deep',above:t('HIMMELSINSELN','SKY ISLANDS')})
  compass(k,1653,150,78)
  frame(k,w,h)
}

export function air({drift,here}) {
  for (let i=0;i<9;i++) {
    drift('wisp',130+i*196,430+i%4*170,142,'#fffdfa',10+i,150,-23,0,.7)
    drift('star',here.x-156+i*39,here.y-29-i%4*33,23,'#ffd53e',4+i*.22,29,-91,98)
  }
  for (let i=0;i<4;i++) drift('gull',here.x-211+i*53,here.y-155-i%2*30,37,'#153257',6+i*.6,192,-48,-12)
}
