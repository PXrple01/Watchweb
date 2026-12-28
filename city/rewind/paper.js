// Edition 14, the paper theatre: scissors, glue and coloured paper. Pull the tab and the year
// runs back across the stage. Leaves rise from the ground to their trees, snow falls upwards.
import { souvenir } from './souvenirs.js'
import { tone, noise, bell, clack, sheet, play } from '../sound.js'

const tear = (out, t) => { for (let i=0; i<10; i++) noise(out,t+i*.042,.06,1500+i*260,2100+i*240,.05+(i*3%4)*.025,{q:.9}); noise(out,t,.46,1300,3800,.05,{q:.6,attack:.06}) }
const crease = (out, t, pitch = 1) => { sheet(out,t,.14,.16); clack(out,t+.05,.07,1.9*pitch) }
const wood = (out, t, pitch = 1) => { clack(out,t,.24,.8*pitch); clack(out,t+.07,.12,1.1*pitch) }
const leaf = (out, t) => { noise(out,t,.5,3200,1700,.05,{q:.5,attack:.12}); noise(out,t+.2,.6,2500,3600,.04,{q:.5,attack:.2}) }
const chime = (out, t) => [0,4,7,11].forEach((n,i) => { clack(out,t+i*.09,.08,2); bell(out,t+i*.09,880*2**(n/12),.8,.05) })

const ink = '#22304f', coral = '#ff6b57', sun = '#ffc23d', teal = '#1f9a94'

// --- Paper --------------------------------------------------------------------------------------
const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16))
// The colour at one point (0 to 1) of a row of colours
function through(colors, at) {
  const place = Math.min(.9999,Math.max(0,at))*(colors.length-1), i = Math.floor(place), from = rgb(colors[i]), to = rgb(colors[i+1])
  return `rgb(${from.map((v,n) => Math.round(v+(to[n]-v)*(place-i))).join(' ')})`
}
// The edge of a sheet that was cut by hand
const edge = (seed, high) => x => high*(Math.sin(x*.0047+seed*1.7)*.55+Math.sin(x*.0111+seed*3.1)*.3+Math.sin(x*.023+seed*5.3)*.15)
// Sheets one in front of the other, the last one is the nearest.
const layers = (colors, top, gap, high, seed) => `<svg class="layers" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">${colors.map((color,i) => { const at = edge(seed+i,high); return `<path fill="${color}" d="M-30 940${Array.from({length:64},(_,n) => `L${n*24-30} ${(top+i*gap+at(n*24)).toFixed(1)}`).join('')}V940z"/>` }).join('')}</svg>`
// Holes in sheets, every one smaller than the one before it
const tunnel = (colors, seed) => `<svg class="layers" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">${colors.map((color,i) => {
  const wide = 690-i*52, high = 432-i*36
  return `<path fill="${color}" fill-rule="evenodd" d="M-60-60H1500V960H-60z${Array.from({length:72},(_,n) => { const a = n/72*Math.PI*2, r = 1+.055*Math.sin(a*3+seed+i*.9)+.04*Math.sin(a*5+i*2.1)+.02*Math.sin(a*9+i*1.3); return `${n ? 'L' : 'M'}${(720+Math.cos(a)*wide*r).toFixed(1)} ${(440+Math.sin(a)*high*r).toFixed(1)}` }).join('')}z"/>` }).reverse().join('')}</svg>`
// The surface of paper: specks and a few fibres
function grain(kit) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), roll = kit.dice(9), side = canvas.width = canvas.height = 220
  for (let i=0; i<5200; i++) { pen.fillStyle = roll()<.5 ? `rgba(255,255,255,${roll()*.13})` : `rgba(28,20,40,${roll()*.1})`; pen.fillRect(roll()*side,roll()*side,1+roll(),1+roll()) }
  for (let i=0; i<46; i++) { const x = roll()*side, y = roll()*side; pen.strokeStyle = i%2 ? '#ffffff24' : '#1c142812'; pen.beginPath(); pen.moveTo(x,y); pen.quadraticCurveTo(x+roll()*20-10,y+roll()*20-10,x+roll()*34-17,y+roll()*34-17); pen.stroke() }
  return `url(${canvas.toDataURL()})`
}
// Lays a sheet down. The soft dark line around it is the shadow on the one behind.
function lay(pen, path, color, deep = 1) {
  pen.strokeStyle = '#141c3412'
  pen.lineJoin = 'round'
  for (const wide of [24,15,8]) { pen.lineWidth = wide*deep; pen.stroke(path) }
  pen.fillStyle = color
  pen.fill(path)
}
const blade = new Path2D('M0-1Q.62-.34.42.3.26.8 0 1-.26.8-.42.3-.62-.34 0-1z')
function leaves(pen, x, y, size, angle, color, shade = true) {
  pen.save()
  pen.translate(x,y)
  if (shade) { pen.save(); pen.translate(size*.16,size*.24); pen.rotate(angle); pen.scale(size,size); pen.fillStyle = '#141c342e'; pen.fill(blade); pen.restore() }
  pen.rotate(angle)
  pen.scale(size,size)
  pen.fillStyle = color
  pen.fill(blade)
  pen.restore()
}

// Heights to compare with, in metres. The number after that is width by height of the drawing.
const heights = t => [
  [10,t('Wohnhaus','House'),t('ein Wohnhaus','a house'),1.1,['#ffc23d','M8 100V46H92v54z','#ff6b57','M0 48L50 4l50 44z','#fff','M22 60h16v16H22zM62 60h16v16H62z']],
  [135,'London Eye',t('das London Eye','the London Eye'),1,['#fff','M47 50L28 100h7l15-42 15 42h7L53 50z','#ff9fb5','M50 0a48 48 0 1 0 0 96 48 48 0 0 0 0-96zm0 8a40 40 0 1 1 0 80 40 40 0 0 1 0-80zM48 8h4v80h-4zM10 46h80v4H10z']],
  [368,t('Berliner Fernsehturm','Berlin TV Tower'),t('der Berliner Fernsehturm','the Berlin TV Tower'),.3,['#e9eef7','M36 100L45 40 48 0h4l3 40 9 60z','#ff6b57','M50 30a24 9 0 1 0 0 18 24 9 0 0 0 0-18zM32 39a18 9 0 1 0 36 0 18 9 0 0 0-36 0z']],
  [1141,'Brocken',t('der Brocken im Harz','the Brocken in the Harz mountains'),2.4,['#4e9a6a','M0 100Q22 62 34 26 42 0 54 2 66 6 72 32 82 70 100 100z']],
  [2962,'Zugspitze',t('die Zugspitze','the Zugspitze'),1.7,['#6d83b8','M0 100L20 62 30 66 48 8 56 0 66 24 74 30 100 100z','#fff','M38 40L48 8 56 0 66 24 70 27 62 36 56 28 48 42z']],
  [4806,'Mont Blanc',t('der Mont Blanc','Mont Blanc'),1.8,['#5b6fae','M0 100L16 58 28 50 42 10 54 0 70 14 80 48 100 100z','#fff','M31 41L42 10 54 0 70 14 78 41 68 34 60 46 50 32 42 48z']],
  [8849,'Mount Everest',t('der Mount Everest','Mount Everest'),1.6,['#4a5a97','M0 100L22 52 32 48 52 0 66 22 76 40 100 100z','#fff','M38 34L52 0 66 22 74 37 64 32 56 44 48 30z']]
]

// --- The song of the year is a music box: a folded strip of paper runs through it. Every episode
// is a dot on it, and when it is its turn it is punched out. ---

// Every title plays in front of its own scenery: sky, rays, three hills, trees and their shape
const worlds = [
  ['#ffd06b','#ffdc8f','#f0a24e','#e07b3f','#c95a35','#ffe7a3','round'],
  ['#8fd6f5','#a6e0f9','#7cc9b4','#4fb08c','#2f8a63','#9ddc6b','round'],
  ['#ffb8a6','#ffc8ba','#e58f8f','#c46a80','#8e4d7b','#ffc23d','round'],
  ['#b9e6c9','#caeed7','#86cfa6','#4fae86','#238069','#ff9fb5','round'],
  ['#c3cdf0','#d2daf6','#9aa9dd','#7385c6','#4b5ea6','#ffffff','fir']
]
function song(kit) {
  const {f,t,blend} = kit, gold = '#ffc23d', cream = '#fffaf0', dyes = [coral,teal,'#4a7fd6','#f0912b','#7a5cc0'], inks = f.song.map((_,i,all) => dyes[(all.length-1-i)%5]), look = {tape:cream, line:'#22304f22', note:coral, star:'#f0a500', inks, lanes:[coral,teal,'#f0912b','#4a7fd6']}
  const roll = kit.dice(f.year+3), lots = Array.from({length:499},() => roll()), show = v => v.show(16/9,.5)
  const star = (v, color, x, y, r, turn = 0) => v.shape(color,Array.from({length:10},(_,i) => { const far = i%2 ? r*.47 : r, angle = (i/5-.5)*Math.PI+turn; return [x+Math.cos(angle)*far,y+Math.sin(angle)*far] }))
  // Paper has a light and a dark half as soon as it was folded once.
  const dot = (v, color, x, d, r) => {
    const {pen} = v
    v.disc(x+.022,d-.03,r)
    pen.fillStyle = '#141c3438'
    pen.fill()
    const [X,Y,wide,tall] = v.disc(x,d,r)
    pen.fillStyle = color
    pen.fill()
    pen.beginPath()
    pen.ellipse(X,Y,wide,tall,0,-Math.PI/2,Math.PI/2)
    pen.fillStyle = '#141c3424'
    pen.fill()
    return [X,Y,wide,tall]
  }
  const strip = (v, color, x, half, from, to) => {
    v.fill('#141c3438',x-half+.022,x+half+.022,from-.03,to)
    v.fill(color,x-half,x+half,from,to)
    v.fill('#141c3424',x,x+half,from,to)
  }
  // The best ones stand on their dot, like the figures in a book that folds out.
  const upright = (v, x, d, r) => {
    const [X,Y,wide] = dot(v,ink,x,d,r), size = wide*1.3
    star(v,'#141c3440',X+size*.14,Y-size*.42,size)
    star(v,gold,X,Y-size*.55,size)
    v.shape('#ffffff59',[[X,Y-size*1.55],[X,Y-size*.55],[X-size*.28,Y-size*.93]])
    return [X,Y-size*.55,size]
  }
  // A tree on a hill
  const tree = (pen, x, foot, s, color, kind) => {
    const trunk = new Path2D(), crown = new Path2D()
    trunk.rect(x-s*.05,foot-s*.6,s*.1,s*.75)
    if (kind==='fir') for (let i=0; i<3; i++) { const low = foot-s*(.16+i*.27), half = s*(.36-i*.08); crown.moveTo(x-half,low); crown.lineTo(x,low-s*.46); crown.lineTo(x+half,low); crown.closePath() }
    else for (const [dx,dy,r] of [[0,-.82,.34],[-.24,-.6,.23],[.25,-.58,.24]]) { crown.moveTo(x+(dx+r)*s,foot+dy*s); crown.arc(x+dx*s,foot+dy*s,r*s,0,7) }
    lay(pen,trunk,'#6b4630',.3)
    lay(pen,crown,color,.35)
  }
  let old = 0
  return kit.tape({
    name:t('Deine Spieluhr','Your music box'), look, font:'900 100px "Londrina Solid"', settles:900, by:'x',
    html:`<h1>${t('Die Spieluhr deines Jahres','The music box of your year')}</h1><p class="text">${t('Jede Folge ist ein Punkt: je besser deine Bewertung, desto höher der Ton. Nummer eins spielt zuletzt.','Every episode is a dot: the better your rating, the higher the note. Number one plays last.')}</p>`,
    wide:[[.5,.44,.745,.3,.43,.5],[.4,.33,.83,.31,.46,.5]],
    tall:[[.53,.49,.785,.41,.43,.5],[.43,.39,.825,.43,.46,.5]],
    sign:({name,rank}) => kit.letters(name,{font:'900 150px "Londrina Solid"', fill:ink, rank:String(rank), rankFill:'#c93a27', lead:.98, most:16}),
    develop(title) { title.thing = kit.edge(title.thing,10) },
    turn(act, before) { old = before },
    spots(v) { const {u,spots} = show(v); return spots.map(([x],i) => i ? [x,v.cut-(i>2 ? 4.4 : 6.4)*u,20*u] : [x,v.cut-6.5*u,29*u]) },

    back(pen, v) {
      const {W,H,cut,tall,act} = v, {x,u,top,high,wide} = show(v), row = cut-top-high, [sky,ray,...hills] = worlds[(f.song.length-1-act)%5], [crown,kind] = hills.splice(3), middle = top+high*.6, far = Math.hypot(W,cut)
      v.box(sky,0,0,W,cut+2)
      for (let i=0; i<16; i++) { const a = i/8*Math.PI; v.shape(ray,[[x,middle],[x+Math.cos(a-.1)*far,middle+Math.sin(a-.1)*far],[x+Math.cos(a+.1)*far,middle+Math.sin(a+.1)*far]]) }
      // Clouds on strings, where no words are
      for (const [at,down,s] of tall ? [[.09,.5,4.4],[.92,.3,4.8]] : [[.76,.42,6],[.9,.3,7.4]]) {
        const left = at*W, y = tall ? top+high*down : cut*down, r = s*u*.62, path = new Path2D()
        for (const side of [-.8,.9]) v.box('#ffffffb0',left+side*r,0,1.5,y)
        for (const [dx,dy,k] of [[-1.1,.18,.55],[-.35,-.2,.8],[.55,-.02,.68],[1.2,.24,.46]]) { path.moveTo(left+(dx+k)*r,y+dy*r); path.arc(left+dx*r,y+dy*r,k*r,0,7) }
        path.rect(left-1.3*r,y+.1*r,2.7*r,.6*r)
        lay(pen,path,'#ffffff',.5)
      }
      hills.forEach((color,n) => {
        const up = row*[.82,.56,.3][n], at = edge(act*2.3+n*4+f.year%9,row*.13), path = new Path2D(), place = left => cut-up+at(left*1100/Math.max(W,700))
        path.moveTo(-40,cut+60)
        for (let left=-40; left<=W+60; left+=W/60) path.lineTo(left,place(left))
        path.lineTo(W+60,cut+60)
        path.closePath()
        lay(pen,path,color,.7)
        if (n<2) for (let i=0; i<(tall ? 3 : 6); i++) {
          const left = W*((i+lots[act*40+n*9+i]*.7+.1)/(tall ? 3 : 6)), s = row*(.34+n*.13)*(.8+lots[act*31+n*7+i]*.4)*(tall || left>W*.36 ? 1 : .7)
          // None of them stands behind the words.
          if (Math.abs(left-x)>wide*.36 && (tall || n && W<H*1.9 || left>W*.36)) tree(pen,left,place(left)+row*.05,s,n ? crown : blend(crown,color,.35),kind)
        }
      })
      // The table is corrugated cardboard.
      v.box('#d3a26e',0,cut,W,H-cut)
      const most = Math.ceil(W/2/v.at(0,v.far)[2]/.3)
      for (let i=-most; i<=most; i++) v.fill('#7a4f2326',i*.3,i*.3+.05,v.near,v.far)
      v.box('#141c3426',0,cut,W,1.1*u)
      pen.save()
      pen.beginPath()
      pen.rect(0,0,W,cut)
      pen.clip()
      curtain(pen,W,H,tall,.5)
      pen.restore()
    },
    // The picture hangs on two strings. The next one comes down as soon as the last one is up.
    behind(pen, v) {
      const {W,H,cut,tall,act,titles,since,beat} = v, {x,u,top,high,wide} = show(v), gone = Math.min(1,since/300), come = Math.min(1,Math.max(0,(since-240)/620)), rim = Math.max(5,1.5*u)
      const hang = (title, lift, turn) => {
        const up = lift*(top+high+12*u)
        pen.save()
        pen.translate(x,-up)
        pen.rotate(turn)
        for (const side of [-.36,.36]) v.box('#fffaf0',side*wide-1,-20,2,top+30)
        v.box('#141c3426',-wide/2-rim+.7*u,top-rim+1.6*u,wide+rim*2,high+rim*2)
        v.box('#ffffff',-wide/2-rim,top-rim,wide+rim*2,high+rim*2)
        pen.drawImage(title.picture,-wide/2,top,wide,high)
        // A rosette with the place, cut out with pinking shears
        const r = high*.17, X = -wide/2+r*.45, Y = top+r*.45, teeth = (far, color, dx = 0) => v.shape(color,Array.from({length:32},(_,i) => { const out = i%2 ? far : far*.88; return [X+dx+Math.cos(i*Math.PI/16)*out,Y+dx+Math.sin(i*Math.PI/16)*out] }))
        teeth(r,'#141c3440',r*.1)
        teeth(r,'#c93a27')
        v.ball('#ffffff',X,Y,r*.68)
        Object.assign(pen,{fillStyle:ink,font:`900 ${r*1.02}px "Londrina Solid"`,textAlign:'center',textBaseline:'middle'})
        pen.fillText(title.rank,X,Y+r*.04)
        pen.textAlign = 'left'
        pen.restore()
      }
      pen.save()
      pen.beginPath()
      pen.rect(0,H*(tall ? .062 : .1)*.4,W,cut)
      pen.clip()
      if (gone<1) hang(titles[old],gone*gone,0)
      if (since>240) hang(titles[act],(1-come)**3,(1-come)*Math.sin(come*9)*.03+(beat-.5)*.006)
      pen.restore()
    },
    // Puppets on sticks. Whoever holds them sits behind the table.
    member(pen, v, {title:{thing},i,x,y,size,on,tilt}) {
      const scale = size/Math.max(thing.width,thing.height), [w,h] = [thing.width*scale,thing.height*scale], u = show(v).u, pulse = i%2 ? v.beat : v.off, sway = on ? (v.beat-v.off)*.07*on : (pulse-.5)*.09
      pen.save()
      pen.beginPath()
      pen.rect(0,0,v.W,v.cut+.6*u)
      pen.clip()
      pen.translate(x,v.cut+20*u)
      pen.rotate(tilt*.5+sway*.5)
      pen.translate(0,y-v.cut-20*u)
      v.box('#141c3430',.3*u,-h*.4,.9*u,h*.4+26*u)
      v.box('#d9b382',-.45*u,-h*.4,.9*u,h*.4+26*u)
      pen.drawImage(thing,-w/2,-h,w,h)
      pen.restore()
    },
    tape(pen, v) {
      const {near,far,tracks} = v
      v.fill('#141c343d',-1.02,1.26,near,far)
      v.fill(cream,-1.13,1.13,near,far)
      // Folded like a fan: every second sheet lies in the shade.
      v.rows(3.1,(d,k) => {
        if (k&1) v.fill('#22304f12',-1.13,1.13,d,d+3.1)
        v.fill('#22304f30',-1.13,1.13,d-.014,d+.01)
        v.fill('#ffffff',-1.13,1.13,d+.01,d+.035)
      },near-3.1)
      if (tracks<1) {
        pen.globalAlpha = 1-tracks
        for (let i=0; i<8; i++) v.fill('#4a7fd659',-.755+i*.2143,-.745+i*.2143,near,far)
        pen.globalAlpha = 1
      }
      v.rows(.42,d => {
        for (const side of [-1.03,1.03]) {
          v.disc(side,d,.036)
          pen.fillStyle = '#8d6238'
          pen.fill()
        }
      },near-.1)
    },
    line(pen, v, {d,bar}) { v.fill(bar ? '#22304f59' : '#22304f1f',-.92,.92,d-.006,d+(bar ? .014 : .006)) },
    lay(pen, v, {image,wide,from,to}) {
      const half = (from+to)/2, flag = (dx, dd, color) => v.shape(color,[[-.99,from-.13],[.99,from-.13],[.87,half],[.99,to+.13],[-.99,to+.13],[-.87,half]].map(([x,d]) => v.at(x+dx,Math.min(v.far,Math.max(v.near,d+dd))).slice(0,2)))
      flag(.03,-.05,'#141c3433')
      flag(0,0,gold)
      v.print(image,-wide/2,wide/2,from,to)
    },
    note(pen, v, {x,from,to,ink:color,star:best,soft,gone,lit}) {
      const r = best ? .12 : soft ? .072 : .092, long = to-from>.3, start = lit ? Math.max(0,from) : from
      if (gone || lit) {
        const end = gone ? to : Math.min(0,to)
        if (long) {
          v.fill('#8d6238',x-r*.8,x+r*.8,from,end)
          v.fill('#d3a26e',x-r*.6,x+r*.8,from,end)
        }
        else {
          v.disc(x,from,r)
          pen.fillStyle = '#8d6238'
          pen.fill()
          v.disc(x+r*.12,from-r*.2,r*.86)
          pen.fillStyle = '#d3a26e'
          pen.fill()
        }
        if (gone) return
      }
      if (long) strip(v,color,x,r*.8,start,to)
      else if (!lit && !best) dot(v,color,x,from,r)
      if (best && (long || !lit)) upright(v,x,start,r)
    },
    tracks(pen, v) { for (let i=1; i<4; i++) v.fill('#22304f33',-.884+i*.44,-.876+i*.44,v.near,v.far) },
    press(pen, v, lane, color, much) {
      pen.globalAlpha *= much*.34
      v.fill(color,-.86+lane*.44,-.46+lane*.44,-.2,3.6)
    },
    pad(pen, v, {x,ink:color,much}) {
      dot(v,color,x,0,.2)
      v.disc(x,0,.15)
      pen.fillStyle = blend('#5b3d22',color,much*.9)
      pen.fill()
      v.disc(x+.012,-.022,.134)
      pen.fillStyle = blend('#b98a55',color,much*.9)
      pen.fill()
    },
    gem(pen, v, {x,d,ink:color,star:best,lost}) {
      if (lost) pen.globalAlpha *= .3
      if (best) return upright(v,x,d,.145)
      const [X,Y,wide,tall] = dot(v,color,x,d,.18)
      v.ball('#fffaf0',X,Y,wide*.34,tall*.34)
    },
    tail(pen, v, {x,from,to,ink:color,held,lost}) {
      if (lost) pen.globalAlpha *= .3
      strip(v,held ? blend(color,'#ffffff',.4) : color,x,.055,from,to)
    },
    // A stick and two wheels pull the paper through.
    head(pen, v) {
      const {run,tracks,beat,tall} = v
      v.fill('#141c3430',-1.2,1.24,-.07,-.03)
      v.fill('#a87b4d',-1.24,1.24,-.028,-.004,.02)
      v.fill('#e5c394',-1.24,1.24,-.008,.022,.03)
      // Beside a wide tape the points stand here during a round.
      if (!tall) pen.globalAlpha *= 1-tracks
      for (const side of [-1.24,1.24]) {
        const [place,Y,s] = v.at(side,0,.13), r = s*.125, X = Math.max(r*1.2,Math.min(v.W-r*1.2,place)), wheel = (color, dx) => v.shape(color,Array.from({length:40},(_,i) => { const far = i%4<2 ? r : r*.8, a = i*Math.PI/20+run*1.6*Math.sign(side); return [X+dx+Math.cos(a)*far,Y+dx+Math.sin(a)*far] }))
        wheel('#141c3447',r*.16)
        wheel('#c93a27',0)
        v.ball('#ffffff',X,Y,r*.5)
        v.ball(gold,X,Y,r*(.3+.1*beat))
      }
    },
    // The dot jumps out of its hole and turns over, with a few snippets around it.
    spark(pen, v, {x,age,size,star:best,ink:color,seed}) {
      const [X,Y,s] = v.at(x,0,.03), r = s*(best ? .13 : .1)*(size/.4)**.4, far = 1-(1-age)**2, lot = i => lots[Math.floor(seed*480+i*19)%499]
      if (best) {
        pen.globalAlpha = .75*(1-age)
        for (let i=0; i<12; i++) { const a = i*Math.PI/6+seed, out = s*(.2+.5*far), hub = Y-s*.2; v.shape(i%2 ? gold : '#ffffff',[[X+Math.cos(a-.09)*out,hub+Math.sin(a-.09)*out],[X+Math.cos(a)*s*.12*far,hub+Math.sin(a)*s*.12*far],[X+Math.cos(a+.09)*out,hub+Math.sin(a+.09)*out]]) }
      }
      pen.globalAlpha = Math.min(1,(1-age)*2.4)
      for (let i=0; i<(best ? 18 : 8); i++) {
        const a = -Math.PI*(.08+lot(i+9)*.84), out = far*s*(.2+lot(i+40)*.4)*(best ? 1.3 : 1)
        leaves(pen,X+Math.cos(a)*out,Y+Math.sin(a)*out+age*age*s*.34,s*(.026+lot(i+80)*.026),lot(i+120)*6+age*6,best ? [gold,coral,teal,'#4a7fd6','#ffffff'][i%5] : i%3 ? color : blend(color,'#ffffff',.45),false)
      }
      const up = Y-Math.sin(age*Math.PI*.62)*s*(best ? .5 : .36), lean = (lot(3)-.5)*s*.3*far, turn = Math.cos(age*9)
      if (best) star(v,gold,X+lean,up,r*1.5,Math.sin(age*6)*.4)
      else {
        v.ball(turn>0 ? color : blend(color,'#ffffff',.55),X+lean,up,r,r*Math.max(.12,Math.abs(turn)))
        v.ball('#ffffff33',X+lean-r*.3,up,r*.55,r*.7*Math.max(.12,Math.abs(turn)))
      }
    },
    // Grass in front, the strip and the sticks come out behind it.
    front(pen, v) {
      const {W,cut,beat} = v, {u} = show(v), near = worlds[(f.song.length-1-v.act)%5][4], step = 2.1*u
      for (const [color,low,high,lean] of [[blend(near,'#141c34',.28),-.2,3,-beat],[blend(near,'#9ddc6b',.3),1,2.6,beat]]) {
        pen.beginPath()
        pen.moveTo(-10,cut+2.2*u)
        for (let x=-step, i=0; x<W+step; x+=step, i++) {
          pen.lineTo(x,cut+low*u)
          pen.lineTo(x+step*(.5+.22*lean)+(i*7%5-2)*u*.2,cut+low*u-high*u*(.6+(i*5%7)*.09))
        }
        pen.lineTo(W+10,cut+2.2*u)
        pen.closePath()
        pen.fillStyle = color
        pen.fill()
      }
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head,many,upright} = kit, {best,list,times} = f, kind = kit.kind, {stage} = kit.player
  const quiz = kit.ask('opening','fillers','tens'), amount = part => part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))
  stage.style.setProperty('--grain',grain(kit))
  // A flip book with 24 sheets for every second. 500 sheets of copy paper are 5 cm high.
  const tall = f.seconds*24*.0001, all = heights(t), below = all.filter(([m]) => m<=tall), above = all.filter(([m]) => m>tall), beside = [...below.slice(-Math.max(1,3-above.length)),...above.slice(0,below.length ? 2 : 3)]
  const top = Math.max(tall,...beside.map(([m]) => m))
  const far = tall<10 ? `${point(tall,1)} ${t('Meter','metres')}` : `${whole(tall)} ${t('Meter','metres')}`
  const row = [...beside,[tall]].sort(([a],[b]) => a-b), spot = i => `left:${[[20,76],[15,46,80],[11,32,55,80]][row.length-2][i]}%;z-index:${9-i}`, mine = i => `<li class="mine" style="--high:${(tall/top).toFixed(4)};${spot(i)}"><p><b>${t('Dein Jahr','Your year')}</b>${far}</p><div></div></li>`
  const seasons = times && [['Winter',t('Winter','Winter'),[0,1,11]],['Frühling',t('Frühling','Spring'),[2,3,4]],['Sommer',t('Sommer','Summer'),[5,6,7]],['Herbst',t('Herbst','Autumn'),[8,9,10]]].map(([,name,months]) => ({name,count:months.reduce((sum,m) => sum+times.months[m].count,0)})), rich = seasons && seasons.reduce((a,b) => b.count>a.count ? b : a)

  return [{
    id:'start', name:t('Zurückziehen','Pull it back'),
    html:`<canvas class="scenery" aria-hidden="true"></canvas><canvas class="curtain" aria-hidden="true"></canvas><div class="sign"><p class="date"></p></div><div class="front"><h1>${t('Zieh dein Jahr zurück','Pull your year back')}</h1><div class="slot" aria-hidden="true"><div class="tab"><svg viewBox="0 0 60 40"><path d="M26 6v10h26v8H26v10L8 20z"/></svg></div></div><button class="key" autofocus>${t('Zurückziehen','Pull back')}</button></div>`,
    start(el) {
      const date = el.querySelector('.date'), button = el.querySelector('.key'), slot = el.querySelector('.slot'), tab = el.querySelector('.tab'), set = diorama(kit,el.querySelector('.scenery'),upright)
      kit.surface(el.querySelector('.curtain'),(pen,w,h) => curtain(pen,w,h,upright))
      const rewind = kit.rewinder({button,sound:crease,
        draw(at,now) { date.textContent = kit.day(now); tab.style.left = `${((1-at)*100).toFixed(2)}%`; tab.style.translate = `${(-(1-at)*100).toFixed(2)}% -50%`; set.show(1-at) },
        done() { kit.play(chime); button.textContent = t('Vorhang auf','Raise the curtain') }})
      kit.drag(slot,dx => { if (dx) rewind.push(-dx*1.15) })
      kit.frame(el,now => set.live(now))
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`${tunnel(['#22304f','#2b4a72','#2f6c8f','#3b93a6','#66b9b8','#a3d9c9','#d9f0dc'],2)}<h1><span class="digits" aria-hidden="true">${[...whole(head.value)].map((digit,i) => `<b class="${/\d/.test(digit) ? '' : 'dot'}" style="--dye:${[coral,teal,'#f0912b','#4a7fd6'][i%4]};--rope:${[34,42,30,38][i%4]}cqh"><i>${digit}</i></b>`).join('')}</span><span class="unseen">${whole(head.value)}</span><span class="unit">${head.unit}</span></h1><p class="text memo">${head.line} ${kit.aside}</p><ul>${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b> ${label}</li>`).join('')}</ul>`,
    start(el) {
      const hung = [...el.querySelectorAll('.digits b')].map((b,i) => ({b,angle:kit.still() ? 0 : 9-i*.8,speed:0,long:1+i*.05}))
      kit.play(crease)
      kit.row(hung.map(({b}) => b.firstChild),[{transform:'translateY(-90cqh)'},{transform:'none'}],{gap:120,duration:900,easing:'cubic-bezier(.2,1.2,.4,1)'})
      if (kit.still()) return
      for (const one of hung) for (const type of ['pointerenter','pointerdown']) one.b.addEventListener(type,e => { const box = one.b.getBoundingClientRect(); one.speed += (e.clientX<box.left+box.width/2 ? 1 : -1)*.022; kit.play(crease) })
      kit.frame(el,(now,step) => { for (const one of hung) { one.speed += (-one.angle*.0000165/one.long-one.speed*.00052)*step; one.angle += one.speed*step; one.b.style.rotate = one.angle.toFixed(2)+'deg' } })
    }
  },{
    id:'stack', name:t('Daumenkino','Flip book'),
    html:`<svg class="glow" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[430,330,235,150].map((r,i) => `<circle cx="960" cy="420" r="${r}" fill="${['#ffb38a','#ffc48f','#ffd696','#ffe7a3'][i]}"/>`).join('')}</svg>${layers(['#e07a6d'],690,0,60,4)}
      <ol class="peaks">${row.map(([m,name,,wide,shapes],i) => m===tall ? mine(i) : `<li style="--high:${(m/top).toFixed(4)};--wide:${wide};${spot(i)}"><p><b>${name}</b>${whole(m)}\u00a0m</p><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${shapes.map((part,i) => i%2 ? `<path fill="${shapes[i-1]}" d="${part}"/>` : '').join('')}</svg></li>`).join('')}</ol>${layers(['#22304f'],846,0,14,7)}
      <div class="words"><h1>${t(`Ein Daumenkino, ${far} hoch`,`A flip book, ${far} high`)}</h1><p class="text">${t(`So dick wäre dein Jahr bei 24 Blatt pro Sekunde, jedes so dünn wie Druckerpapier.`,`That is your year with 24 sheets a second, each as thin as printer paper.`)} ${above.length ? below.length ? t(`Höher als ${below.at(-1)[2]}.`,`Higher than ${below.at(-1)[2]}.`) : '' : t('Damit bist du über alle Berge.','No mountain on earth is higher.')}</p></div>`,
    start(el) {
      kit.play(leaf)
      kit.row(el.querySelectorAll('.peaks svg'),[{transform:'translateY(105%)'},{transform:'none'}],{gap:120,duration:700,easing:'cubic-bezier(.2,1.1,.4,1)'})
      kit.move(el.querySelector('.mine div'),[{transform:'scaleY(0)'},{transform:'none'}],{delay:550,duration:1500,easing:'cubic-bezier(.3,.7,.2,1)'})
      kit.move(el.querySelector('.mine p'),[{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:2100})
    }
  },{
    id:'puppets', name:t('Deine Serien','Your series'),
    html:`${layers(['#2fa79f','#4fbab0'],150,190,70,3)}<h1>${t('Die Besetzung','The cast')}</h1><ol style="--count:${Math.min(list.length,upright ? 4 : 5)}">${list.slice(0,upright ? 4 : 5).map((part,i) => `<li style="--high:${(.24+.76*Math.sqrt(part.seconds/list[0].seconds)).toFixed(3)}"><button aria-label="${escape(part.name)}">${kit.object(part)}<i></i></button><p><b>${escape(part.name)}</b>${amount(part)}</p></li>`).join('')}</ol>${grass()}`,
    start(el) {
      const buttons = [...el.querySelectorAll('li button')]
      buttons.forEach((button,i) => {
        kit.load(kit.thing(list[i])).then(img => { button.querySelector('img').replaceWith(kit.cutout(img,420,13)) },() => {})
        button.onclick = () => { kit.play(wood,1+i*.1); kit.move(button,[{transform:'none'},{transform:'translateY(-13%) rotate(-7deg)',offset:.3},{transform:'translateY(3%) rotate(5deg)',offset:.65},{transform:'none'}],{duration:620,easing:'ease-in-out'}) }
      })
      kit.row(buttons,[{transform:'translateY(110%)'},{transform:'translateY(-5%) rotate(3deg)',offset:.7},{transform:'none'}],{gap:170,delay:250,duration:640,easing:'ease-out'})
      if (!kit.still()) buttons.forEach((_,i) => kit.after(el,420+i*170,() => kit.play(wood,.8+i*.12)))
    }
  },seasons && {
    id:'seasons', name:t('Vier Jahreszeiten','Four seasons'),
    html:`${layers(['#2d4674','#365488'],560,110,46,5)}<div class="words"><h1>${t(`Am dichtesten: ${rich.name}`,`Fullest crown: ${rich.name.toLowerCase()}`)}</h1><p class="text">${f.chapters ? t('Jede Folge und jedes Kapitel ist ein Blatt.','Every episode and every chapter is a leaf.') : t('Jede Folge ist ein Blatt.','Every episode is a leaf.')} ${t('Streich mal drüber.','Go on, brush over them.')}</p></div><ol>${seasons.map(({name,count}) => `<li class="${name===rich.name ? 'rich' : ''}"><canvas></canvas><p><b>${name}</b>${many(count,t('Blatt','leaf'),t('Blätter','leaves'))}</p></li>`).join('')}</ol>`,
    start(el) { kit.play(leaf); el.querySelectorAll('canvas').forEach((canvas,i) => tree(kit,canvas,i,seasons[i].count,rich.count)) }
  },quiz && {
    id:'flaps', name:t('Rate mal','Take a guess'),
    html:`${layers(['#ffb02e','#ff9a2e'],520,150,60,8)}<h1>${quiz.ask}</h1><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option><span class="behind" aria-hidden="true">${weather}</span><span class="flap" aria-hidden="true" style="--dye:${[coral,teal,'#6d5bb5'][i]}"></span><b data-fit>${escape(text)}</b><em>${note || '&nbsp;'}</em></button></li>`).join('')}</ul><p class="text memo" role="status">${t('Hinter einer Klappe scheint die Sonne.','The sun is shining behind one of the flaps.')}</p>`,
    start(el) { kit.guess(el,quiz,right => kit.play(right ? chime : leaf)) }
  },best && {
    id:'popup', name:t('Beste Folge','Best episode'),
    html:`<div class="room"><div class="book"><i class="far"></i><i class="near"></i><div class="stand rays"><svg viewBox="-100 -100 200 100" aria-hidden="true"><g fill="${sun}">${Array.from({length:9},(_,i) => `<path d="M-9 0L0-100 9 0z" transform="rotate(${i*22.5-90})"/>`).join('')}</g></svg></div><div class="stand wall">${kit.photo(best,true)}</div><div class="stand side left">${bush('#1f7a6b','#2b9a80')}</div><div class="stand side right">${bush('#2b9a80','#1f7a6b')}</div><div class="stand prop">${kit.object(best)}</div><div class="stand turf">${grass()}</div></div></div>
      <div class="words"><strong>${point(best.score)}</strong><h1 data-fit>${escape(kit.title(best))}</h1><p class="text">${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}</p><button class="key open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) {
      const book = el.querySelector('.book')
      let look = 0, mine = -1e9
      kit.load(kit.thing(best)).then(img => el.querySelector('.prop img').replaceWith(kit.cutout(img,420,13)),() => {})
      const show = (open, side) => { book.style.setProperty('--open',open.toFixed(4)); book.style.setProperty('--look',side.toFixed(2)) }
      show(kit.still() ? 1 : 0,0)
      kit.drag(el.querySelector('.room'),dx => { look = Math.max(-38,Math.min(38,look+dx*70)); mine = performance.now(); if (kit.still()) show(1,look) })
      kit.after(el,250,() => kit.play(crease))
      kit.after(el,900,() => kit.play(wood))
      if (!kit.still()) kit.frame(el,(now,step) => { const k = Math.min(1,Math.max(0,(now-250)/1250)), open = k>=1 ? 1 : 1+1.9*(k-1)**3+.9*(k-1)**2; if (performance.now()-mine>2200) look += (Math.sin(now/1500)*13-look)*Math.min(1,step/500); show(Math.max(0,open),look) })
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'fate', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`${layers(['#ff9db0','#ffb3c1'],420,210,70,11)}<button class="toy" aria-label="${t('Noch einmal zählen','Count again')}"><canvas></canvas></button><div class="words"><p class="text">${t('Himmel oder Hölle hat entschieden:','The paper fortune teller has spoken:')}</p><h1 data-fit>${escape(kind.name)}</h1><p class="text">${kind.text}</p></div>`,
    start(el) {
      const toy = fortune(kit,el.querySelector('.toy canvas')), words = el.querySelectorAll('.words>:not(:first-child)')
      const again = first => { toy(); if (first) kit.row(words,[{opacity:0,transform:'scale(.6) rotate(-5deg)'},{opacity:1,transform:'none'}],{gap:120,delay:2250,duration:520,easing:'cubic-bezier(.2,1.6,.4,1)'}) }
      again(true)
      el.querySelector('.toy').onclick = () => again()
    }
  },song(kit),{
    id:'end', name:t('Deine Bühne','Your stage'),
    html:`${layers(['#a9e0f3','#c4ebf7','#def5fb'],330,170,60,14)}<div class="keep">${souvenir('paper',f)}</div><div class="words"><h1>${t('Deine kleine Bühne','Your little stage')}</h1><p class="text">${t('Jeder Hügel ist eine Serie. Je höher, desto länger lief sie hier.','Every hill is a series. The higher, the longer it was on.')}</p>${kit.ending}</div>`,
    start(el) { kit.play(chime); kit.move(el.querySelector('.keep'),[{transform:'translateY(-110cqh) rotate(9deg)'},{transform:'translateY(0) rotate(-5deg)',offset:.55},{transform:'rotate(3deg)',offset:.78},{transform:'none'}],{duration:1600,easing:'ease-out'}) }
  }]
}

// Behind the flaps: a sun and a cloud. The answer decides which of them is there.
const weather = `<svg class="fair" viewBox="-60 -60 120 120"><g fill="#ff6b57">${Array.from({length:12},(_,i) => `<path d="M-8-32L0-58 8-32z" transform="rotate(${i*30})"/>`).join('')}</g><circle r="34" fill="${sun}"/><circle cx="-11" cy="-5" r="4" fill="${ink}"/><circle cx="11" cy="-5" r="4" fill="${ink}"/><path d="M-13 7q13 14 26 0" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/></svg><svg class="foul" viewBox="-60 -60 120 120"><path d="M-38 10a19 19 0 0 1 5-37 25 25 0 0 1 47-6 21 21 0 0 1 27 27q3 16-14 16z" fill="#e9eef7"/><g stroke="#4a7fd6" stroke-width="6" stroke-linecap="round"><path d="M-24 24l-6 16M-2 24l-6 16M20 24l-6 16"/></g></svg>`
const grass = () => `<svg class="grass" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">${[['#2f7d4a',0,34],['#5fb85a',22,28]].map(([color,top,high],row) => `<path fill="${color}" d="M0 130V${top+high}${Array.from({length:60},(_,i) => `L${i*24+12+(i*7%5-2)*3} ${top+(i*5%7)*3}L${i*24+24} ${top+high+(i%3)*4}`).join('')}V130z"/>`).join('')}</svg>`
const bush = (dark, light) => `<svg viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true"><path fill="#7a5236" d="M44 200V90h12v110z"/><path fill="${dark}" d="M50 0L92 74H72l24 48H4l24-48H8z"/><path fill="${light}" d="M50 14L78 66H62l20 40H18l20-40H22z"/></svg>`

// The frame of the theatre. It is drawn once for every size of the window.
function curtain(pen, w, h, upright, share = 1) {
  const side = w*(upright ? .075 : .085)*share, high = h*(upright ? .062 : .1)*share, folds = 4
  const cloth = (path, color) => { pen.save(); pen.shadowColor = '#101830a0'; pen.shadowBlur = 26*pen.getTransform().a; pen.fillStyle = color; pen.fill(path); pen.restore() }
  for (const right of [0,1]) for (let i=folds-1; i>=0; i--) {
    const out = side*(.42+.58*(i+1)/folds), path = new Path2D(), x = v => right ? w-v : v
    path.moveTo(x(-30),-30)
    path.lineTo(x(out*1.28),-30)
    for (let y=0; y<=20; y++) path.lineTo(x(out*(1.28-.42*Math.sin(y/20*2.2)+.035*Math.sin(y*1.9+i*2))),h*y/20)
    path.lineTo(x(-30),h+30)
    cloth(path,['#a92f2b','#c43d36','#dc4f44',coral][i])
  }
  for (const [row,color] of [[1,'#ffc23d'],[0,'#dc4f44']]) {
    const n = upright ? 7 : 11, wide = w/n, path = new Path2D(), low = high*(row ? 1.16 : .92)
    path.moveTo(-30,-30)
    path.lineTo(-30,low*.62)
    for (let i=0; i<n; i++) path.quadraticCurveTo((i+.5)*wide,low*1.5,(i+1)*wide,low*.62)
    path.lineTo(w+30,-30)
    cloth(path,color)
  }
}

// The stage: sky, hills, trees and the puppets of your series, all depending on the time of year
// (0 is New Year, 1 is the last of December).
function diorama(kit, canvas, upright) {
  const {f} = kit, roll = kit.dice(f.year), clamp = k => Math.min(1,Math.max(0,k)), cast = []
  const trees = [[.2,1],[.53,.86],[.83,1.06]].map(([x,big]) => ({x,big,leaves:Array.from({length:62},() => { const a = roll()*6.28, r = Math.sqrt(roll()), low = roll(); return {x:Math.cos(a)*r*.42,y:-.78+Math.sin(a)*r*.36,size:.062+roll()*.03,turn:roll()*6.28,wake:.17+roll()*.12,tone:roll(),fall:.74+roll()*.12,land:roll()*.9-.45,low} })}))
  const flakes = Array.from({length:upright ? 80 : 110},() => ({x:roll(),y:roll(),size:3+roll()*6,sway:roll()*6})), clouds = Array.from({length:5},(_,i) => ({x:i/5+roll()*.1,y:.13+roll()*.17,size:.05+roll()*.035,fast:.35+roll()*.5}))
  let pen, size, year = 1, drawn = -1, tick = 0
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; drawn = -1; paint() })
  f.list.slice(0,5).forEach((part,i) => kit.load(kit.thing(part)).then(img => { cast[i] = kit.cutout(img,260,9); drawn = -1; paint() },() => {}))
  function hill(top, high, seed, slide) { const {w} = size, at = edge(seed,high), path = new Path2D(), place = x => top+at(x*1100/w+slide); path.moveTo(-40,size.h+40); for (let x=-40; x<=w+40; x+=w/70) path.lineTo(x,place(x)); path.lineTo(w+40,size.h+40); path.closePath(); return {path,place} }
  function paint() {
    if (!size || drawn===year+tick*10) return
    drawn = year+tick*10
    const {w,h} = size, y = year, unit = Math.min(w*(upright ? .9 : .6),h), shake = n => Math.sin(tick*1.7+n*2.3), cold = Math.max(clamp((.17-y)/.09),clamp((y-.9)/.05))
    // Sky, light and clouds
    pen.fillStyle = through(['#a9c3e6','#b5e3ee','#79cdf2','#f6bf8f','#7f95cf'],y)
    pen.fillRect(0,0,w,h)
    const sx = w*(.16+.68*y), sy = h*(.66-.46*Math.sin(Math.PI*(.1+.8*y))), r = unit*.085
    pen.fillStyle = '#ffffff30'
    for (const k of [5.4,3.9,2.6,1.7]) { pen.beginPath(); pen.arc(sx,sy,r*k,0,7); pen.fill() }
    pen.fillStyle = '#ffffffb0'
    pen.fillRect(sx-1,0,2,sy)
    pen.save()
    pen.translate(sx,sy)
    pen.rotate(y*7+shake(1)*.03)
    for (const [color,off] of [['#141c3426',4],[y>.93 || y<.05 ? '#fff' : coral,0]]) { pen.fillStyle = color; pen.beginPath(); for (let i=0; i<14; i++) { const a = i/14*Math.PI*2; pen.moveTo(off+Math.cos(a-.16)*r*1.06,off+Math.sin(a-.16)*r*1.06); pen.lineTo(off+Math.cos(a)*r*1.55,off+Math.sin(a)*r*1.55); pen.lineTo(off+Math.cos(a+.16)*r*1.06,off+Math.sin(a+.16)*r*1.06) } pen.fill() }
    const disc = new Path2D()
    disc.arc(0,0,r,0,7)
    lay(pen,disc,through(['#fff3c4','#ffd75e','#ffc23d','#ff9a4d','#fff3c4'],y),.5)
    pen.restore()
    for (const c of clouds) {
      const x = ((c.x+y*c.fast)%1.24-.12)*w, top = c.y*h+shake(c.x*9)*1.5, s = c.size*unit*1.5, path = new Path2D()
      pen.fillStyle = '#ffffffa0'
      pen.fillRect(x-s*.6,0,1.5,top)
      pen.fillRect(x+s*.7,0,1.5,top)
      for (const [dx,dy,k] of [[-1.1,.18,.55],[-.35,-.2,.8],[.55,-.02,.68],[1.2,.24,.46]]) { path.moveTo(x+(dx+k)*s,top+dy*s); path.arc(x+dx*s,top+dy*s,k*s,0,7) }
      path.rect(x-1.3*s,top+.1*s,2.7*s,.6*s)
      lay(pen,path,through(['#eef3fb','#ffffff','#ffffff','#ffe9d6','#cfd9f1'],y),.5)
    }
    // Hills from the back to the front. In winter there is snow on them.
    const rows = [[.5,.05,2,['#93abd6','#9ed6c4','#7cc9b4','#d8a07f','#8093c9']],[.58,.06,5,['#7e9bcf','#79c79a','#57b38a','#d98658','#6c83bf']],[.69,.045,9,['#6a8dc0','#5fb673','#3f9f63','#c76d3f','#5a74b0']],[.83,.03,13,['#567db0','#4a9d5a','#2f8450','#a9532f','#48629c']]]
    rows.forEach(([top,high,seed,colors],n) => {
      const {path,place} = hill(top*h,high*h,seed,y*(n+1)*70)
      lay(pen,path,through(colors,y))
      if (cold) { const snow = new Path2D(), deep = cold*unit*(.02+n*.008); snow.moveTo(-40,place(-40)-2); for (let x=-40; x<=w+40; x+=w/70) snow.lineTo(x,place(x)-2); for (let x=w+40; x>=-40; x-=w/70) snow.lineTo(x,place(x)+deep*(1+.5*Math.sin(x*.05+n))); pen.fillStyle = '#fff'; pen.fill(snow) }
      if (n===1) house(w*(upright ? .7 : .67),place(w*(upright ? .7 : .67)),unit*.11,y,cold)
      if (n===2) for (const one of trees) wood3(one,place)
      if (n===2) cast.forEach((puppet,i) => { const x = w*((upright ? .86 : .8)-i*(upright ? .19 : .145)-(1-y)*.62), s = unit*(upright ? .2 : .19), foot = place(x), hop = Math.abs(Math.sin(y*46+i*1.3))*unit*.022; if (x<-s) return; pen.save(); pen.translate(x,foot-unit*.09-hop); pen.rotate(Math.sin(y*46+i*1.3)*.09+shake(i)*.012); pen.fillStyle = '#d9b382'; pen.fillRect(-4,0,8,h); pen.fillStyle = '#141c3428'; pen.fillRect(1,0,3,h); pen.drawImage(puppet,-s/2,-s*.86,s,s); pen.restore() })
    })
    if (cold) { pen.fillStyle = '#fff'; for (const one of flakes) { const s = one.size*(upright ? 1.1 : 1), x = one.x*w+Math.sin(y*30+one.sway)*18+shake(one.sway)*2, down = ((one.y+y*5+1)%1)*h*.9; if (one.sway/6<cold) { pen.save(); pen.translate(x,down); pen.rotate(one.sway+y*9); pen.beginPath(); for (let i=0; i<6; i++) { const a = i*Math.PI/3; pen.lineTo(Math.cos(a)*s,Math.sin(a)*s); pen.lineTo(Math.cos(a+.52)*s*.42,Math.sin(a+.52)*s*.42) } pen.fill(); pen.restore() } } }

    function wood3({x,big,leaves:crown}, place) {
      const tall = unit*(upright ? .4 : .46)*big, foot = place(x*w)+unit*.03, left = x*w
      const bough = new Path2D(`M${left-tall*.045} ${foot}Q${left-tall*.02} ${foot-tall*.3} ${left-tall*.02} ${foot-tall*.52}L${left-tall*.24} ${foot-tall*.84}L${left-tall*.012} ${foot-tall*.66}L${left-tall*.03} ${foot-tall*1.04}L${left+tall*.026} ${foot-tall*.7}L${left+tall*.27} ${foot-tall*.9}L${left+tall*.026} ${foot-tall*.5}Q${left+tall*.024} ${foot-tall*.26} ${left+tall*.05} ${foot}z`)
      lay(pen,bough,'#6b4630',.45)
      for (const one of crown) {
        const grown = clamp((y-one.wake)/.05)*clamp((.985-y)/.05)
        if (!grown) continue
        const down = clamp((y-one.fall)/.08), soft = down*down, sway = Math.sin(down*9+one.turn)*down*(1-down)*tall*.4, px = left+one.x*tall*(1-soft)+one.land*tall*1.5*soft+sway, py = foot+one.y*tall*(1-soft)+unit*.012*(1+one.low*2)*soft
        const color = y<.44 ? through(['#ff9fb5','#ffc4d0','#8fd16a','#5fb85a'],clamp((y-.24-one.tone*.06)/.13)) : through(one.tone<.4 ? ['#5fb85a','#ffc23d','#ff8a3d'] : one.tone<.75 ? ['#46a354','#ff9a3d','#e2542f'] : ['#7cc75f','#ffd75e','#c9442f'],clamp((y-.6-one.tone*.08)/.14))
        leaves(pen,px,py,one.size*tall*grown,one.turn+down*5+shake(one.turn)*.05,color)
      }
    }
    function house(x, foot, s, at, snow) {
      const wall = new Path2D(`M${x-s*.6} ${foot+s*.4}V${foot-s*.62}H${x+s*.6}V${foot+s*.4}z`), roof = new Path2D(`M${x-s*.82} ${foot-s*.56}L${x} ${foot-s*1.3}L${x+s*.82} ${foot-s*.56}z`), chimney = new Path2D(`M${x+s*.3} ${foot-s*.8}V${foot-s*1.34}H${x+s*.52}V${foot-s*.8}z`)
      lay(pen,wall,'#fff3d9',.4)
      lay(pen,chimney,'#b8483a',.3)
      lay(pen,roof,coral,.4)
      if (snow) { pen.fillStyle = '#fff'; pen.beginPath(); pen.moveTo(x-s*.82,foot-s*.56); pen.lineTo(x,foot-s*1.32); pen.lineTo(x+s*.82,foot-s*.56); pen.lineTo(x+s*.66,foot-s*(.56+.1*snow)); pen.lineTo(x,foot-s*(1.3-.24*snow)); pen.lineTo(x-s*.66,foot-s*(.56+.1*snow)); pen.fill() }
      pen.fillStyle = through(['#ffd75e','#8fc9e6','#8fc9e6','#ffd75e','#ffd75e'],at)
      pen.fillRect(x-s*.38,foot-s*.4,s*.3,s*.34)
      pen.fillStyle = '#7a5236'
      pen.fillRect(x+s*.08,foot-s*.4,s*.3,s*.8)
    }
  }
  return {show(at) { year = at; paint() }, live(now) { if (kit.still()) return false; tick = Math.floor(now/140); paint() }}
}

// A tree with exactly as many leaves as you had entries in that season
function tree(kit, canvas, season, count, most) {
  const roll = kit.dice(season*7+3), colors = [['#ffffff','#dfe9fa','#bcd0ee'],['#ff9fb5','#ffc4d0','#ff7d98'],['#6cc04a','#a5dc62','#3f9a4b'],['#ff8a3d','#ffc23d','#e2542f']][season]
  let pen, size, crown = [], finger = null, stir = 0
  kit.surface(canvas,(on,w,h) => {
    pen = on
    size = {w,h}
    const most2 = Math.min(w*.47,h*.36), one = most2*Math.sqrt(Math.max(.12,count/most)), leaf = Math.max(3.4,Math.min(26,most2*1.42/Math.sqrt(most))), old = crown
    // Like the seeds of a sunflower, every leaf turns a bit further than the one before it.
    crown = Array.from({length:count},(_,i) => { const far = Math.sqrt((i+.5)/count)*one, a = i*2.39996; return {x:w/2+Math.cos(a)*far+(roll()-.5)*leaf*.6,y:h*.4+Math.sin(a)*far*.94+(roll()-.5)*leaf*.6,size:leaf*(.85+roll()*.4),turn:roll()*6.28,color:colors[Math.floor(roll()*3)],late:300+far/most2*900+roll()*300,push:old[i]?.push ?? 0} })
    paint(kit.still() ? 1e9 : 0)
  })
  function paint(now) {
    const {w,h} = size, tall = h*.96, x = w/2, trunk = new Path2D(`M${x-h*.03} ${tall}Q${x-h*.012} ${h*.7} ${x-h*.014} ${h*.52}L${x-h*.12} ${h*.36}L${x-h*.006} ${h*.44}L${x-h*.004} ${h*.2}L${x+h*.014} ${h*.43}L${x+h*.13} ${h*.32}L${x+h*.018} ${h*.54}Q${x+h*.014} ${h*.7} ${x+h*.034} ${tall}z`)
    pen.clearRect(0,0,w,h)
    lay(pen,trunk,'#7a5236',.4)
    for (const {x,y,size:big,turn,color,late,push} of crown) { const grown = Math.min(1,Math.max(0,(now-late)/320)); if (grown) leaves(pen,x+push*big*.5,y,big*grown,turn+push,color,big>5) }
  }
  if (!kit.still()) kit.frame(canvas,(now,step) => {
    stir *= .92**(step/16)
    if (finger) for (const one of crown) { const far = Math.hypot(one.x-finger[0],one.y-finger[1]); if (far<size.w*.16) one.push = Math.sin(now*.02+one.turn)*Math.min(1,stir)*(1-far/(size.w*.16)) }
    if (now<1700 || stir>.02) paint(now)
  })
  canvas.addEventListener('pointermove',e => { if (stir<.1) kit.play(leaf); finger = kit.spot(canvas,e); stir = Math.min(2.2,stir+.35) })
}

// The folded game that every child knows. It opens sideways, upwards, sideways …
function fortune(kit, canvas) {
  const colors = [coral,sun,teal,'#4a7fd6']
  let pen, size, open = 0, began = null
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; paint() })
  function paint() {
    const {w,h} = size, s = Math.min(w,h)*.4, g = Math.abs(open), wide = open>=0, m = s*(1-.36*g), tip = s*.74*g
    pen.clearRect(0,0,w,h)
    pen.save()
    pen.translate(w/2,h/2)
    pen.rotate(-.1+(wide ? 0 : Math.PI/2))
    // What is inside: four corners that meet in the middle
    if (g>.04) [[-tip,0,0,-m],[0,-m,tip,0],[tip,0,0,m],[0,m,-tip,0]].forEach(([x,y,u,v],i) => {
      pen.fillStyle = ['#fff','#e6ecf8','#fff','#e6ecf8'][i]
      pen.beginPath()
      pen.moveTo(0,0)
      pen.lineTo(x,y)
      pen.lineTo(u,v)
      pen.fill()
      pen.save()
      pen.translate((x+u)*.36,(y+v)*.36)
      if (!wide) pen.rotate(-Math.PI/2)
      pen.fillStyle = ink
      pen.font = `900 ${s*.24*g}px "Londrina Solid"`
      pen.textAlign = 'center'
      pen.textBaseline = 'middle'
      pen.fillText([1,2,3,4][(i+(wide ? 0 : 1))%4]*2-(wide ? 1 : 0),0,0)
      pen.restore()
    })
    ;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i) => {
      const corner = [a*s*(1-.03*g),b*s*(1-.17*g)], mid = [0,b*m], point = [a*tip,0], side = [a*s*(1+.07*g),0], whole = new Path2D(`M${corner}L${mid}L${point}L${side}z`), half = new Path2D(`M${corner}L${point}L${side}z`)
      lay(pen,whole,colors[(i+(wide ? 0 : 1))%4],.5)
      pen.fillStyle = '#141c341c'
      pen.fill(half)
      pen.strokeStyle = '#ffffff70'
      pen.lineWidth = 2
      pen.stroke(new Path2D(`M${corner}L${point}`))
      pen.fillStyle = '#ffffffe6'
      pen.beginPath()
      pen.ellipse((corner[0]+point[0])/2,(corner[1]+point[1])/2,s*.13,s*.13*(1-.1*g),0,0,7)
      pen.fill()
    })
    pen.restore()
  }
  return () => {
    if (kit.still()) { open = 1; if (size) paint(); return }
    const mine = began = {}
    let last = 0
    kit.frame(canvas,now => {
      const part = now/330, turn = Math.floor(part)
      if (mine!==began) return false
      if (turn>last && turn<8) { last = turn; if (turn%2) kit.play(crease,.8+turn*.05) }
      // Four times open and shut, the last time it stays open.
      open = part>=7 ? Math.min(1,(part-7)*1.1)**.6 : Math.sin(part*Math.PI/2)**2*(Math.floor(part/2)%2 ? -.92 : .92)
      if (part>=7) open = Math.min(1,Math.max(0,1-(1-Math.min(1,(part-7)/1.4))**3))
      paint()
      return part<9
    })
  }
}

// The old page is torn in two.
function travel({from, to, ahead, stage}) {
  const line = Array.from({length:31},(_,i) => [50+Math.sin(i*.9+performance.now()%7)*1.6+(Math.random()-.5)*2.2,i/30*100]), drawn = from.querySelectorAll('canvas')
  play(tear)
  const halves = [-1,1].map(side => {
    const half = document.createElement('div'), twin = from.cloneNode(true), cut = more => `polygon(${side<0 ? '0 0' : '100% 0'},${line.map(([x,y],i) => `${(x-side*more*(1+.5*Math.sin(i*2.4))).toFixed(2)}% ${y.toFixed(1)}%`).join(',')},${side<0 ? '0 100%' : '100% 100%'})`
    twin.querySelectorAll('canvas').forEach((copy,i) => { if (drawn[i].width) copy.getContext('2d').drawImage(drawn[i],0,0) })
    half.className = 'half'
    half.innerHTML = '<div></div>'
    half.firstChild.style.clipPath = cut(.9)
    twin.style.clipPath = cut(0)
    half.append(twin)
    stage.append(half)
    half.style.transformOrigin = ahead ? '50% 100%' : '50% 0'
    return half.animate([{transform:'none',easing:'cubic-bezier(.3,0,.6,1)'},{transform:`rotate(${side*(ahead ? 3.4 : -3.4)}deg)`,offset:.42,easing:'cubic-bezier(.5,0,.8,.5)'},{transform:`translateX(${side*72}%) rotate(${side*(ahead ? 13 : -13)}deg)`}],{duration:820,fill:'both'})
  })
  from.style.visibility = 'hidden'
  const gone = () => halves.forEach(({effect}) => effect.target.remove())
  halves[0].finished.then(gone,gone)
  return halves
}

export default {fonts:{'Londrina Solid/300':'londrina-solid-300.woff2','Londrina Solid/400':'londrina-solid-400.woff2','Londrina Solid/900':'londrina-solid-900.woff2'}, scenes, travel}
