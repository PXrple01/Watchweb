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
  },{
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
