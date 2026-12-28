// Edition 12, the elevator: a building from the twenties, brass on green. December is on the
// twelfth floor, so rewinding means going down. After that every page is one floor higher.
import { souvenir } from './souvenirs.js'
import { tone, noise, bell, clack } from '../sound.js'

const ding = (out, t, pitch = 1) => { bell(out,t,1320*pitch,1.5,.1); bell(out,t+.02,1980*pitch,.9,.03) }
const doors = (out, t) => { noise(out,t,.4,240,420,.13,{q:.7,attack:.2}); clack(out,t+.38,.2,.6); noise(out,t+.56,.45,420,240,.11,{q:.7,attack:.1}); ding(out,t+.5) }
const gate = (out, t) => { for (let i=0; i<12; i++) clack(out,t+i*.045,.13-.006*i,1.5+(i%3)*.3); clack(out,t+.6,.3,.7) }
const keys = (out, t) => [0,.07,.16,.24,.4].forEach((at,i) => tone(out,t+at,.22,2600+i*330,2560+i*330,.035,{type:'triangle'}))
const lights = (out, t) => { for (let i=0; i<9; i++) clack(out,t+i*.12+(i%2)*.03,.07,2.2) }

const walls = ['#1d5a4b','#7d2b2b','#20406b','#a06a24','#4d2b58','#0f646c','#8a4326','#35602d','#6d2442','#2b4f7d','#7f631f','#3b3b6b']
const brass = '#e0b25a', dark = '#0a2a23'

// The buildings with the most famous stairs. Their height here is the number of steps.
const towers = t => [
  [285,t('Siegessäule','Victory Column'),t('die Berliner Siegessäule','the Berlin Victory Column'),'M30 300V256H38V74H31V62H44V42L50 8 56 42V62H69V74H62V256H70V300z'],
  [334,'Big Ben',t('den Big Ben','Big Ben'),'M26 300V64H21V54H29L34 40 50 4 66 40 71 54H79V64H74V300z'],
  [533,t('Kölner Dom','Cologne Cathedral'),t('den Kölner Dom','Cologne Cathedral'),'M12 300V124L25 18 38 124V156H62V124L75 18 88 124V300z'],
  [768,t('Ulmer Münster','Ulm Minster'),t('das Ulmer Münster','Ulm Minster'),'M18 300V196H33V112L50 4 67 112V196H82V300z'],
  [1576,'Empire State Building',t('das Empire State Building','the Empire State Building'),'M8 300V256H17V122H25V84H33V60H42V38H48V4H52V38H58V60H67V84H75V122H83V256H92V300z'],
  [2909,'Burj Khalifa',t('den Burj Khalifa','the Burj Khalifa'),'M14 300V244H22V194H29V146H35V100H41V58H47V4H53V42H59V82H65V128H71V174H78V224H86V300z'],
  [11674,'Niesen',t('den Niesen in der Schweiz','Mount Niesen in Switzerland'),'M0 300L36 72 50 36 63 78 100 300z']
]
const crown = 'M12 300V118H20V92Q22 54 44 38L49 2H51L56 38Q78 54 80 92V118H88V300z'

// --- The song of the year: elevator music, for once a good one. Every episode is a cabin. ---

function song(kit) {
  const {t} = kit, font = '400 120px Federo', shine = '#f3d58a', look = {tape:'#071f1a', line:'#e0b25a30', note:brass, star:'#fff1c4', shade:'#04161266',
    inks:['#ff6a4d','#4fb7a2','#7fa8ea','#c987dd','#f0a04b'], lanes:['#ff6a4d','#f3d58a','#4fb7a2','#7fa8ea']}
  // Above the shaft there is the dial that shows the floor. Inside it is the picture of the title.
  const dial = v => { const all = v.show(2.05,.6); return {...all,r:all.wide/2.44,ground:all.top+all.high} }, column = x => Math.round((x+.75)/1.5*8)/8*1.5-.75
  const metal = (pen, x0, x1) => {
    const light = pen.createLinearGradient(x0,0,x1,0)
    for (const [at,ink] of [[0,'#c8923a'],[.22,'#f7dea0'],[.46,'#d9a441'],[.72,'#9a6a22'],[1,'#e8c270']]) light.addColorStop(at,ink)
    return light
  }
  // A cabin with two doors. "open" says how far they have gone apart.
  const cabin = (v, x, y, wide, tall, ink, open, frame) => {
    const {pen} = v, edge = Math.max(2,wide*.07), inside = wide-edge, high = tall-edge*2, gap = inside*.86*open
    v.box(frame,x-wide,y-tall,wide*2,tall,edge)
    v.box(open ? '#ffe7a3' : '#04120f',x-inside,y-tall+edge,inside*2,high)
    for (const side of [-1,1]) {
      const from = side<0 ? x-inside : x+gap, long = inside-gap
      v.box(ink,from,y-tall+edge,long-(side<0 ? edge*.2 : -edge*.2),high)
      if (long>inside*.5 && high>16) v.box(kit.blend(ink,'#ffffff',.42),from+long*.34,y-tall+edge+high*.18,long*.32,high*.32,1)
    }
  }
  let before
  return kit.tape({
    name:t('Fahrstuhlmusik','Elevator music'), look, font, short:.44, settles:760,
    wide:[[.4,.4,.77,.385,.64,.5],[.31,.3,.83,.3,.5,.5]], tall:[[.5,.5,.8,.455,.6,.5],[.42,.4,.83,.455,.6,.5]],
    long:v => v.half/v.drop,
    html:`<h2>${t('Fahrstuhlmusik','Elevator music')}</h2><p class="text">${t('Endlich mal gute: Jede Folge ist eine Kabine. Je besser deine Bewertung, desto höher der Ton, und zuletzt kommt deine Nummer eins.','For once it is good: every episode is a cabin. The better your rating, the higher the note, and your number one comes last.')}</p>`,
    // Seen from the front, everything goes straight down.
    lie:{
      flat:1,
      ends(v) { const drop = (v.low-v.cut)/4.8; return {near:(v.low-v.H)/drop-.6, far:(v.low-v.cut)/drop+.6, front:0, drop} },
      at:(v, x, d) => [v.middle+x*v.half,v.low-d*v.drop,v.half]
    },
    within(pen, v) { pen.rect(v.middle-v.half,v.cut,v.half*2,v.H) },
    // A plate with the name goes down between the cabins.
    sign({name, rank}) {
      const text = kit.letters(name,{font, fill:'#0a2a23', rank:String(rank), rankFill:'#7d5116', most:18}), [canvas,pen] = kit.paper(text.width+110,text.height+50)
      pen.fillStyle = '#7d5116'
      pen.fillRect(0,0,canvas.width,canvas.height)
      pen.fillStyle = metal(pen,0,canvas.width)
      pen.fillRect(7,7,canvas.width-14,canvas.height-14)
      pen.drawImage(text,55,25)
      return canvas
    },
    spots:v => dial(v).spots,
    turn(act, old) { before = old },
    back(pen, v) {
      const {W,H,cut,half,middle:x} = v, {u,r,ground} = dial(v), reach = W+H
      v.box('#0f463a',0,0,W,H)
      // Rays of brass and green, like above every entrance in those days
      for (let i=0; i<18; i++) {
        const [a,b] = [Math.PI+i*Math.PI/18,Math.PI+(i+.5)*Math.PI/18]
        v.shape('#134f42',[[x,ground],[x+Math.cos(a)*reach,ground+Math.sin(a)*reach],[x+Math.cos(b)*reach,ground+Math.sin(b)*reach]])
      }
      const deep = pen.createLinearGradient(0,cut,0,H)
      deep.addColorStop(0,'#0c3a30')
      deep.addColorStop(1,'#0a2a23')
      pen.fillStyle = deep
      pen.fillRect(0,cut,W,H-cut)
      Object.assign(pen,{strokeStyle:'#e0b25a40',lineWidth:Math.max(1.5,u*.35)})
      for (const side of [-1,1]) for (let i=0; i<4; i++) {
        const at = x+side*(half+(7+i*4)*u)
        pen.beginPath()
        pen.moveTo(at,H)
        pen.lineTo(at,cut+(16+i*7)*u)
        pen.lineTo(x+side*(W/2+9),cut+(16+i*7)*u)
        pen.stroke()
      }
      // The dial, its rim is as wide as the numbers need it.
      pen.fillStyle = metal(pen,x-r*1.22,x+r*1.22)
      pen.beginPath()
      pen.arc(x,ground,r*1.19,Math.PI,0)
      pen.fill()
      pen.fillStyle = '#0a2a23'
      pen.beginPath()
      pen.arc(x,ground,r*1.16,Math.PI,0)
      pen.arc(x,ground,r*1.025,0,Math.PI,true)
      pen.fill()
      v.box(metal(pen,x-r*1.22,x+r*1.22),x-r*1.22,ground-.4*u,r*2.44,2.2*u)
      // The ledge on which the titles stand, and the frame of the shaft
      v.box(metal(pen,0,W),0,cut-3*u,W,3*u)
      v.box('#7d5116',0,cut-.6*u,W,1.4*u)
      v.box(metal(pen,x-half,x+half),x-half-1.6*u,cut,half*2+3.2*u,H-cut)
      v.box('#04120f',x-half,cut,half*2,H-cut)
    },
    behind(pen, v) {
      const {x,u,r,ground} = dial(v), {picture} = v.titles[v.act], many = v.titles.length, place = i => Math.PI*(1+(i+.5)/many)
      pen.save()
      pen.beginPath()
      pen.arc(x,ground,r,Math.PI,0)
      pen.closePath()
      pen.clip()
      const tall = picture.width/2.06
      pen.drawImage(picture,0,(picture.height-tall)*.3,picture.width,tall,x-r,ground-r,r*2,r)
      pen.restore()
      Object.assign(pen,{textAlign:'center',textBaseline:'middle',font:`400 ${(r*.115).toFixed(1)}px Federo`})
      v.titles.forEach(({rank},i) => {
        pen.fillStyle = i===v.act ? '#ff6a4d' : shine
        pen.fillText(rank,x+Math.cos(place(i))*r*1.093,ground+Math.sin(place(i))*r*1.093)
      })
      pen.textAlign = 'start'
      // The hand swings a little too far, then it comes back.
      const part = Math.min(1,v.since/720), k = part<1 ? 1-Math.exp(-part*6)*Math.cos(part*11) : 1, from = place(before ?? v.act), angle = from+(place(v.act)-from)*k, at = (far, turn) => [x+Math.cos(angle+turn)*far,ground+Math.sin(angle+turn)*far]
      v.shape('#ff6a4d',[at(r*1.035,0),at(r*.9,-.045),at(r*.9,.045)])
      v.box('#04120f59',x-r,ground-1.6*u,r*2,1.2*u)
    },
    tape(pen, v) {
      const {middle:x,half,cut,H} = v, calm = .25+.75*v.words, listen = 1-v.tracks
      v.box(look.tape,x-half,cut,half*2,H-cut)
      // Every column of the shaft has its own cable.
      if (listen>.01) for (let i=0; i<9; i++) v.box(kit.blend(look.tape,brass,.3*calm*listen),x+(i/8*1.5-.75)*half-.8,cut,1.6,H-cut)
      const dark = pen.createLinearGradient(0,cut,0,cut+(v.low-cut)*.3)
      dark.addColorStop(0,'#020b09d0')
      dark.addColorStop(1,'#020b0900')
      pen.fillStyle = dark
      pen.fillRect(x-half,cut,half*2,(v.low-cut)*.3)
    },
    // One floor after the other
    line(pen, v, {d,bar}) {
      const {middle:x,half} = v, y = v.at(0,d)[1]
      pen.globalAlpha *= .25+.75*v.words
      v.box(bar ? '#e0b25a8c' : '#e0b25a26',x-half,y-(bar ? 1.5 : .7),half*2,bar ? 3 : 1.4)
    },
    note(pen, v, {x:across,from,to,ink,star,lit,hot,gone,soft}) {
      const [X,Y,s] = v.at(column(across),from), face = gone ? kit.blend(ink,look.tape,.72) : soft && !lit ? kit.blend(ink,look.tape,.3) : ink, high = Math.min(s*.1,v.drop*.46)
      if (to-from>.5) v.box(kit.blend(face,look.tape,lit ? .25 : gone ? .5 : .66),X-s*.03,v.at(0,to)[1],s*.06,(to-from)*v.drop-high*.5,s*.03)
      cabin(v,X,Y,s*.07*(1+hot*.12),high*(1+hot*.12),face,gone ? 0 : lit ? Math.max(.35,hot) : 0,gone ? '#4a3a1c' : star ? '#fff1c4' : brass)
    },
    // Four wide shafts
    tracks(pen, v) {
      const {middle:x,half,cut,H} = v
      for (let i=0; i<5; i++) v.box('#e0b25a70',x+(-.88+i*.44)*half-1.5,cut,3,H-cut)
      for (let i=0; i<4; i++) v.box('#e0b25a2e',x+(-.66+i*.44)*half-1,cut,2,H-cut)
    },
    press(pen, v, lane, ink, much) {
      const {middle:x,half,cut,low} = v, light = pen.createLinearGradient(0,cut,0,low)
      light.addColorStop(0,ink+'00')
      light.addColorStop(1,ink+'80')
      pen.globalAlpha *= much
      v.box(light,x+(-.87+lane*.44)*half,cut,.42*half,low-cut+half*.02)
    },
    pad(pen, v, {x,ink,much}) {
      const [X,Y,s] = v.at(x,0), high = s*.2
      v.box(kit.blend('#04120f',ink,.1+much*.55),X-s*.185,Y-high,s*.37,high,s*.012)
      Object.assign(pen,{strokeStyle:ink,lineWidth:Math.max(2.5,s*.012)})
      pen.stroke()
    },
    gem(pen, v, {x,d,ink,star,lost}) {
      const [X,Y,s] = v.at(x,d)
      cabin(v,X,Y,s*.165,s*.17,lost ? kit.blend(ink,look.tape,.75) : ink,0,lost ? '#4a3a1c' : star ? '#fff1c4' : brass)
      if (star && !lost) v.shape('#7d5116',Array.from({length:10},(_,i) => { const r = s*(i%2 ? .022 : .05), angle = i*Math.PI/5-Math.PI/2; return [X+Math.cos(angle)*r,Y-s*.085+Math.sin(angle)*r] }))
    },
    tail(pen, v, {x,from,to,ink,held,lost}) {
      const [X,Y,s] = v.at(x,from), top = v.at(x,to)[1]
      v.box(kit.blend(ink,look.tape,lost ? .8 : held ? .1 : .5),X-s*.045,top,s*.09,Y-top,s*.045)
    },
    head(pen, v) {
      const {middle:x,half,low} = v
      v.box(shine,x-half,low,half*2,3+v.beat*3)
      v.box('#7d5116',x-half,low+3+v.beat*3,half*2,2)
    },
    // Ding! The light of the open doors shines out like a fan.
    spark(pen, v, {x:across,note,age,size,ink,star}) {
      const [X,Y,s] = v.at(note ? column(across) : across,0), far = 1-(1-age)**3, many = star ? 11 : 7, r = size*s
      pen.globalAlpha *= 1-age**2
      for (let i=0; i<many; i++) {
        const angle = Math.PI*(1+(i+.5)/many), [a,b] = [r*(.32+far*.5),r*(.62+far*.85)], w = .035
        v.shape(i%2 ? shine : ink,[[X+Math.cos(angle-w)*a,Y-s*.05+Math.sin(angle-w)*a],[X+Math.cos(angle-w*1.4)*b,Y-s*.05+Math.sin(angle-w*1.4)*b],[X+Math.cos(angle+w*1.4)*b,Y-s*.05+Math.sin(angle+w*1.4)*b],[X+Math.cos(angle+w)*a,Y-s*.05+Math.sin(angle+w)*a]])
      }
      if (!note) cabin(v,X,Y,s*.165,s*.17,ink,Math.min(1,.2+far),shine)
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head,upright} = kit, {best,list,top,times} = f, kind = kit.kind
  const quiz = kit.ask('oldest','opening','most'), amount = part => part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))
  let level = 0
  const plate = name => `<p class="plate"><b>${++level}</b>${name}</p>`

  // One step for every episode
  const steps = f.episodes+f.films || f.chapters, all = towers(t), below = all.filter(([count]) => count<=steps), above = all.filter(([count]) => count>steps)
  const row = [...below.slice(-Math.max(2,4-above.length)),...above.slice(0,Math.max(2,4-below.length))].map(([count,name,,shape]) => ({count,name,shape})), high = Math.max(steps,...row.map(({count}) => count))
  row.push({count:steps,name:t('Dein Jahr','Your year'),shape:crown,mine:true})
  row.sort((a,b) => a.count-b.count)

  return [{
    id:'start', name:t('Abwärts','Down'),
    html:`<canvas class="shaft" aria-hidden="true"></canvas><div class="dial" aria-hidden="true"><svg viewBox="0 0 440 236"><defs><linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fbe6ae"/><stop offset=".5" stop-color="#d9a441"/><stop offset="1" stop-color="#7d5116"/></linearGradient></defs><path d="M6 226a214 214 0 0 1 428 0z" fill="url(#brass)"/><path d="M22 226a198 198 0 0 1 396 0z" fill="${dark}"/><path d="M86 226a134 134 0 0 1 268 0z" fill="url(#brass)"/>
      ${Array.from({length:12},(_,i) => { const angle = Math.PI+(i+.5)/12*Math.PI; return `<path d="M220 226L${(220+Math.cos(angle)*126).toFixed(1)} ${(226+Math.sin(angle)*126).toFixed(1)}" stroke="#7d5116" stroke-width="1.500"/><text x="${(220+Math.cos(angle)*166).toFixed(1)}" y="${(226+Math.sin(angle)*166+12).toFixed(1)}" text-anchor="middle">${i+1}</text>` }).join('')}<g class="hand"><path d="M213 226L220 62 227 226z" fill="#e8482f"/><circle cx="220" cy="226" r="26" fill="url(#brass)"/></g></svg></div>
      <div class="panel"><h1>${t('Abwärts bis zum Januar','Going down to January')}</h1><p class="date"></p><button class="key call" autofocus><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 12h28L20 34z"/></svg>${t('Abwärts','Down')}</button></div>`,
    start(el) {
      const date = el.querySelector('.date'), hand = el.querySelector('.hand'), button = el.querySelector('.key'), cabin = shaft(kit,el.querySelector('.shaft'),upright)
      const rewind = kit.rewinder({button,sound:(out,t,pitch) => ding(out,t,pitch*.8),
        draw(at,now,speed) {
          date.textContent = kit.day(now)
          hand.setAttribute('transform',`rotate(${(82.5-at*165).toFixed(2)} 220 226)`)
          cabin.show(at,speed)
        },
        done() { kit.play(gate); cabin.open(); button.lastChild.textContent = t('Aussteigen','Step out') }})
      kit.drag(el.querySelector('.shaft'),(dx,dy) => { if (dy) rewind.push(-dy*.16) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`${sunburst()}${plate(t('Halle','Hall'))}<div class="words"><h1><b>${whole(head.value)}</b><span>${head.unit}</span></h1><p class="text">${head.line} ${kit.aside}</p></div><ul>${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul>`,
    start(el) { kit.play(lights) }
  },{
    id:'stairs', name:t('Treppenhaus','Staircase'),
    html:`${plate(t('Treppenhaus','Staircase'))}<div class="words"><h1>${kit.many(steps,t('Stufe','step'),t('Stufen','steps'))}</h1><p class="text">${t(`Der Fahrstuhl hat Pause, also eine Stufe für jede ${f.episodes ? 'Folge' : 'Seite'}.`.replace('jede Seite','jedes Kapitel'),`The elevator takes a break, so one step for every ${f.episodes ? 'episode' : 'chapter'}.`)} ${below.length ? t(`Das reicht bis über ${below.at(-1)[2]} hinaus.`,`That takes you higher than ${below.at(-1)[2]}.`) : t(`Für ${all[0][2]} fehlen noch ${whole(all[0][0]-steps)}.`,`${all[0][2][0].toUpperCase()+all[0][2].slice(1)} is still ${whole(all[0][0]-steps)} steps away.`)}</p></div>
      <ol class="skyline">${row.map(({count,name,shape,mine}) => `<li class="${mine ? 'mine' : ''}" style="--high:${Math.max(.1,count/high).toFixed(4)}"><div><svg viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><path d="${shape}"/></svg></div><b>${whole(count)}</b><span>${name}</span></li>`).join('')}</ol>`,
    start(el) { kit.play(lights); kit.row(el.querySelectorAll('.skyline svg'),[{transform:'scaleY(0)'},{transform:'none'}],{gap:140,delay:500,duration:1100,easing:'cubic-bezier(.2,.8,.2,1)'}) }
  },{
    id:'board', name:t('Wegweiser','Directory'),
    html:`${plate(t('Wegweiser','Directory'))}<div class="frame"><h1>${t('Wer hier wohnt','Who lives here')}</h1><ol style="--rows:${Math.min(list.length,upright ? 7 : 6)}">${list.slice(0,upright ? 7 : 6).map((part,i,{length}) => `<li><i>${length-i}</i><b data-fit>${escape(part.name)}</b><span>${amount(part)}</span><u style="--long:${(part.seconds/list[0].seconds).toFixed(4)}"></u></li>`).join('')}</ol></div><figure>${kit.object(top)}<figcaption>${t('Oberste Etage','Top floor')}<b>${escape(top.name)}</b></figcaption></figure>`,
    start(el) { kit.play(ding); kit.row([...el.querySelectorAll('.frame li')].reverse(),[{opacity:.12},{opacity:1}],{gap:130,delay:500,duration:260}); kit.row([...el.querySelectorAll('u')].reverse(),[{transform:'scaleX(0)'},{transform:'none'}],{gap:130,delay:600,duration:700}) }
  },times && {
    id:'facade', name:t('Licht im Haus','Lights in the building'),
    html:`<div class="night" aria-hidden="true"><i></i><i></i></div>${plate(t('Fassade','Facade'))}<div class="words"><h1>${t(`An ${kit.many(times.days,'Tag','Tagen')} brannte Licht`,`The lights were on for ${kit.many(times.days,'day','days')}`)}</h1><p class="text">${t('Jede Etage ist ein Monat, jedes Fenster ein Tag. Je heller, desto mehr hast du geschaut.','Every floor is a month and every window a day. The brighter, the more you watched.')}</p><p class="day" role="status">${t(`Am hellsten: ${kit.day(times.busiest.time)} mit ${kit.many(times.busiest.count,'Eintrag','Einträgen')}`,`Brightest: ${kit.day(times.busiest.time)} with ${kit.many(times.busiest.count,'entry','entries')}`)}</p></div><div class="house"><canvas></canvas></div>`,
    start(el) { kit.play(lights); facade(kit,el) }
  },quiz && {
    id:'calls', name:t('Rate mal','Take a guess'),
    html:`${plate(t('Empfang','Reception'))}<h1>${quiz.ask}</h1><ul>${quiz.options.map(({text,note = ''}) => `<li><button data-option><span><b data-fit>${escape(text)}</b><em>${note}</em></span></button></li>`).join('')}</ul><p class="text" role="status">${t('Bitte den richtigen Knopf drücken.','Please press the right button.')}</p>`,
    start(el) { kit.guess(el,quiz,right => kit.play(right ? ding : gate)) }
  },best && {
    id:'view', name:t('Beste Folge','Best episode'),
    html:`<div class="window">${kit.photo(best,true)}<svg viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#7d5116" stroke-width="13" vector-effect="non-scaling-stroke"><path d="M250 0v600M750 0v600"/></g><g fill="none" stroke="${brass}" stroke-width="7"><path d="M250 0v600M750 0v600"/></g></svg><div class="leaf"></div><div class="leaf"></div></div>
      ${plate(t('Aussichtsterrasse','Observation deck'))}<div class="words"><strong>${point(best.score)}</strong><div><h1 data-fit>${escape(kit.title(best))}</h1><p class="text">${t('Die beste Aussicht des Jahres:','The best view of the year:')} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}.</p></div><button class="key call open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) {
      const [left,right] = el.querySelectorAll('.leaf')
      let open = kit.still() ? 1 : 0, held = false
      const show = () => { left.style.transform = `translateX(${-open*97}%)`; right.style.transform = `translateX(${open*97}%)` }
      show()
      kit.drag(el.querySelector('.window'),dx => { held = true; open = Math.min(1,Math.max(0,open+Math.abs(dx)*2*(dx && 1))); show() },() => { held = false })
      kit.after(el,900,() => kit.play(gate))
      kit.frame(el,(now,step) => { if (now<900 || held) return; open += (1-open)*Math.min(1,step/330); if (open>.998) open = 1; show(); return open<1 })
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'room', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`${plate(t(`Zimmer ${f.year}`,`Room ${f.year}`))}<button class="tag" title="${t('Schlüssel anstoßen','Swing the key')}"><svg viewBox="0 0 200 330" aria-hidden="true"><g fill="none" stroke="#7d5116" stroke-width="12"><circle cx="100" cy="300" r="22"/></g><g fill="none" stroke="#f3d58a" stroke-width="6"><circle cx="100" cy="300" r="22"/></g><circle cx="100" cy="18" r="11" fill="#7d5116"/><circle cx="97" cy="15" r="9" fill="#f3d58a"/><path d="M100 24v32" stroke="#d9a441" stroke-width="5"/><g transform="translate(100 104)"><path fill="#7d5116" d="M4-44a40 40 0 1 1 0 80 40 40 0 0 1 0-80zm0 22a18 18 0 1 0 0 36 18 18 0 0 0 0-36zM-4 34h16v122H-4zM12 118h28v14H12zM12 138h20v14H12z"/><path fill="#d9a441" d="M0-48a40 40 0 1 1 0 80 40 40 0 0 1 0-80zm0 22a18 18 0 1 0 0 36 18 18 0 0 0 0-36zM-8 30H8v122H-8zM8 114h28v14H8zM8 134h20v14H8z"/></g></svg><span><i>${f.year}</i><b data-fit>${escape(kind.name)}</b><i>Kassetto</i></span></button>
      <div class="words"><h1>${escape(kind.name)}</h1><p class="text">${kind.text}</p><p class="text">${t('Den Schlüssel bitte nicht abgeben.','Please do not return the key.')}</p></div>`,
    start(el) {
      const tag = el.querySelector('.tag')
      let angle = kit.still() ? 0 : 13, speed = 0
      kit.play(keys)
      const push = way => { speed += way; kit.play(keys) }
      tag.onclick = () => push(speed<0 ? -.03 : .03)
      if (!kit.still()) kit.frame(el,(now,step) => { speed += -angle*step*.0000105-speed*step*.00042; angle += speed*step; tag.style.rotate = angle.toFixed(3)+'deg' })
    }
  },song(kit),{
    id:'end', name:t('Dein Türschild','Your door plate'),
    html:`${sunburst()}${plate(t('Ausgang','Exit'))}<div class="keep">${souvenir('elevator',f)}</div><div class="words"><h1>${t('Dein Türschild','Your door plate')}</h1><p class="text">${t('Jeder Strahl ist eine Serie. Je breiter, desto länger hat sie hier gewohnt.','Every ray is a series. The wider, the longer it lived here.')}</p>${kit.ending}</div>`,
    start(el) { kit.play(ding); kit.move(el.querySelector('.keep'),[{transform:'rotate(-14deg)'},{transform:'rotate(7deg)',offset:.4},{transform:'rotate(-3deg)',offset:.7},{transform:'none'}],{duration:1500,delay:600}) }
  }]
}

// Rays and stepped arches like on the roofs of old skyscrapers
const sunburst = () => `<svg class="burst" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#16503f">${Array.from({length:13},(_,i) => { const a = Math.PI+(i+.12)/13*Math.PI, b = Math.PI+(i+.62)/13*Math.PI; return `<path d="M720 940L${(720+Math.cos(a)*1500).toFixed(0)} ${(940+Math.sin(a)*1500).toFixed(0)}L${(720+Math.cos(b)*1500).toFixed(0)} ${(940+Math.sin(b)*1500).toFixed(0)}z"/>` }).join('')}</g>
  ${[[620,.0],[500,.25],[380,.5],[260,.75]].map(([r,late],n) => `<path d="M${720-r} 940v-${r*.22}a${r} ${r*1.12} 0 0 1 ${2*r} 0v${r*.22}z" fill="${n%2 ? '#0c3a30' : '#0f463a'}" stroke="${brass}" stroke-width="4"/><g class="lit" style="--late:${late}s">${Array.from({length:9},(_,i) => { const a = Math.PI+(i+.5)/9*Math.PI, x = 720+Math.cos(a)*(r-20), y = 940-r*.22+Math.sin(a)*(r*1.12-22), turn = a*180/Math.PI+90; return `<path d="M-15 44L0 0 15 44z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})"/>` }).join('')}</g>`).join('')}</svg>`

// The view through the gate: floor after floor, each with a thing from one of your series
function shaft(kit, canvas, upright) {
  // Every floor has the shape of the window, so nothing on it is cut off at the sides.
  const {f} = kit, {clientWidth,clientHeight} = kit.player.stage, h = upright ? 1000 : 750, w = Math.round(h*Math.min(1.6,clientWidth/clientHeight)), floors = []
  let pen, size, at = 0, fast = 0, opened = 0
  const floor = (n, img) => {
    const el = document.createElement('canvas'), on = el.getContext('2d'), wall = walls[n-1]
    el.width = w
    el.height = h
    on.fillStyle = wall
    on.fillRect(0,0,w,h)
    // Wallpaper with fans
    on.strokeStyle = '#ffffff1c'
    on.lineWidth = 3
    for (let row=0; row<h/38+2; row++) for (let x=row%2*50; x<w+100; x+=100) for (const r of [48,33,18]) { on.beginPath(); on.arc(x,row*38+20,r,Math.PI,0); on.stroke() }
    for (const x of upright ? [w*.12,w*.88] : [w*.04,w*.96]) { const glow = on.createRadialGradient(x,h*.3,0,x,h*.3,w*.3); glow.addColorStop(0,'#ffe2a0c0'); glow.addColorStop(1,'#ffe2a000'); on.fillStyle = glow; on.fillRect(0,0,w,h); on.fillStyle = '#fff1cc'; on.beginPath(); on.moveTo(x-22,h*.24); on.lineTo(x+22,h*.24); on.lineTo(x+9,h*.36); on.lineTo(x-9,h*.36); on.fill() }
    on.fillStyle = dark
    on.fillRect(0,h*.86,w,h*.14)
    on.fillStyle = brass
    on.fillRect(0,h*.86,w,9)
    on.fillRect(0,h*.86+18,w,3)
    on.fillStyle = '#fff3d6'
    on.textAlign = 'center'
    const left = upright ? w*.3 : Math.max(w*.2,h*.22)
    on.font = `${upright ? Math.min(h*.28,w*.4) : Math.min(h*.46,w*.34)}px Federo`
    on.fillText(n,left,h*.5)
    on.font = `${upright ? Math.min(h*.058,w*.1) : Math.min(h*.085,w*.07)}px Federo`
    on.fillText(kit.month(n-1),left,h*(upright ? .57 : .62))
    if (img) {
      const big = upright ? Math.min(h*.34,w*.5) : Math.min(h*.5,w*.42), x = w*(upright ? .7 : .78)
      on.fillStyle = '#0a2a23'
      on.fillRect(x-big*.36,h*.7,big*.72,h*.16)
      on.fillStyle = brass
      on.fillRect(x-big*.4,h*.69,big*.8,10)
      on.drawImage(img,x-big/2,h*.71-big,big,big)
    }
    return {sharp:el,soft:kit.smear(el,.42)}
  }
  function draw() {
    const {w:wide,h:high} = size, place = 12-at*11, tall = high, rush = Math.min(1,fast*3600)
    pen.clearRect(0,0,wide,high)
    for (const n of [Math.floor(place),Math.ceil(place)]) {
      const {sharp,soft} = floors[Math.min(12,Math.max(1,n))-1], y = (place-n)*tall, scale = Math.max(wide/w,tall/h), box = [(wide-w*scale)/2,y+(tall-h*scale)/2,w*scale,h*scale]
      pen.save()
      pen.beginPath()
      pen.rect(0,y,wide,tall+1)
      pen.clip()
      pen.drawImage(sharp,...box)
      if (rush>.02) { pen.globalAlpha = rush; pen.drawImage(soft,...box); pen.globalAlpha = 1 }
      pen.fillStyle = '#04140f'
      pen.fillRect(0,y,wide,tall*.035)
      pen.restore()
    }
    // The folding gate. Opened, its bars stand close together on the left.
    const bars = upright ? 9 : 15, gap = wide/bars*(1-opened*.93)
    pen.lineCap = 'round'
    for (const [color,thick,off] of [['#04140f88',11,5],['#7d5116',9,0],['#f3d58a',3.5,-1.5]]) {
      pen.strokeStyle = color
      pen.lineWidth = thick
      pen.beginPath()
      for (let i=0; i<=bars; i++) {
        const x = i*gap+off
        pen.moveTo(x,0)
        pen.lineTo(x,high)
        if (i<bars) for (let row=0; row<(upright ? 7 : 5); row++) { const y = row*high/(upright ? 7 : 5), next = high/(upright ? 7 : 5); pen.moveTo(x,y+off); pen.lineTo(x+gap,y+next+off); pen.moveTo(x+gap,y+off); pen.lineTo(x,y+next+off) }
      }
      pen.stroke()
    }
  }
  for (let n=1; n<=12; n++) floors.push(floor(n))
  Promise.all(f.list.slice(0,6).map(part => kit.load(kit.thing(part)).catch(() => null))).then(images => { for (let n=1; n<=12; n++) floors[n-1] = floor(n,images[(12-n)%images.length]); if (size) draw() })
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; draw() })
  return {show(part, speed) { at = part; fast = speed; if (size) draw() }, open() { fast = 0; if (kit.still()) { opened = 1; draw() } else kit.frame(canvas,now => { opened = Math.min(1,now/650)**2*(3-2*Math.min(1,now/650)); draw(); return now<650 }) }}
}

// Twelve floors with a window for every day of the year. They light up one after the other.
function facade(kit, el) {
  const {f,t} = kit, {daily} = f.times, canvas = el.querySelector('canvas'), status = el.querySelector('.day'), roll = kit.dice(f.year), order = daily.map((days,m) => days.map(() => m*120+roll()*900))
  const colors = ['#17473b','#b0812f','#dba645','#f6cf77','#fff0bd'], level = n => n<1 ? 0 : n<2 ? 1 : n<4 ? 2 : n<7 ? 3 : 4
  let pen, size, chosen = null, now = kit.still() ? 1e9 : 0
  const place = (m, d) => { const left = size.w*.13, wide = (size.w*.985-left)/31, high = size.h/12; return [left+d*wide,(11-m)*high,wide,high] }
  function draw() {
    pen.clearRect(0,0,size.w,size.h)
    pen.textBaseline = 'middle'
    daily.forEach((days,m) => {
      const [,y,,high] = place(m,0)
      pen.fillStyle = brass
      pen.fillRect(0,y+high-2,size.w,2)
      pen.fillStyle = '#f6ecd6'
      pen.font = `${Math.min(24,high*.46)}px Federo`
      pen.fillText(kit.month(m,'short').replace('.',''),size.w*.02,y+high*.48)
      days.forEach((count,d) => {
        const [x,,wide] = place(m,d), on = now>order[m][d], tone = on ? level(count) : 0
        pen.fillStyle = colors[tone]
        pen.fillRect(x+wide*.14,y+high*.16,wide*.72,high*.62)
        if (tone) { pen.fillStyle = '#7d511680'; pen.fillRect(x+wide*.47,y+high*.16,Math.max(1,wide*.06),high*.62) }
        if (chosen?.[0]===m && chosen[1]===d) { pen.strokeStyle = '#ff6a4d'; pen.lineWidth = 3; pen.strokeRect(x+wide*.06,y+high*.1,wide*.88,high*.74) }
      })
    })
  }
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; draw() })
  if (!now) kit.frame(el,time => { now = time; draw(); return time<2500 })
  // A finger or the mouse on a window tells what happened that day.
  const tell = e => {
    const [x,y] = kit.spot(canvas,e), m = 11-Math.floor(y/size.h*12), [left,,wide] = place(0,0), d = Math.floor((x-left)/wide), count = daily[m]?.[d]
    if (count===undefined || chosen?.[0]===m && chosen[1]===d) return
    chosen = [m,d]
    status.textContent = `${kit.day(new Date(f.year,m,d+1))}: ${count ? kit.many(count,t('Eintrag','entry'),t('Einträge','entries')) : t('dunkel','dark')}`
    draw()
  }
  canvas.addEventListener('pointermove',tell)
  canvas.addEventListener('pointerdown',tell)
}

// The doors close, the elevator moves, the doors open again.
function travel({from, to, stage}) {
  const el = document.createElement('div'), timing = {duration:1050,fill:'both'}
  el.className = 'doors'
  el.innerHTML = '<i></i><i></i>'
  stage.append(el)
  const slide = side => [{transform:`translateX(${side*101}%)`,easing:'cubic-bezier(.5,0,.5,1)'},{transform:'none',offset:.38},{transform:'none',offset:.54,easing:'cubic-bezier(.4,0,.3,1)'},{transform:`translateX(${side*101}%)`}]
  const cut = (a, b) => [{opacity:a},{opacity:a,offset:.44},{opacity:b,offset:.45},{opacity:b}]
  const moves = [el.firstChild.animate(slide(-1),timing),el.lastChild.animate(slide(1),timing),from.animate(cut(1,0),timing),to.animate(cut(0,1),timing)], gone = () => el.remove()
  moves[0].finished.then(gone,gone)
  return moves
}

export default {fonts:{Federo:'federo.woff2','Jost/400':'jost-400.woff2','Jost/600':'jost-600.woff2'}, axis:'y', scenes, travel}
