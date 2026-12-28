// Edition 6, the record: seventies all the way. Whoever wants to go back has to scratch.
import { souvenir } from './souvenirs.js'
import { tone, noise, clack } from '../sound.js'

const scratch = (out, t, pitch = 1) => { noise(out,t,.09,700*pitch,3400*pitch,.2,{q:2.2,attack:.02}); noise(out,t+.09,.13,3200*pitch,500*pitch,.2,{q:2.2,attack:.02}); tone(out,t,.1,160,420,.06,{type:'sawtooth'}); tone(out,t+.1,.12,400,120,.06,{type:'sawtooth'}) }
const crackle = (out, t) => { for (let i=0; i<26; i++) noise(out,t+Math.random()*1.7,.012,2600+Math.random()*2600,1900,.05+Math.random()*.08,{q:2}); noise(out,t,1.8,900,900,.012,{q:.5,attack:.2}) }
const needle = (out, t) => { clack(out,t,.24,.8); noise(out,t+.03,.12,400,160,.14,{type:'lowpass'}); crackle(out,t+.12) }
const bass = (out, t) => [[0,98],[.22,98],[.44,147],[.6,131],[.82,98]].forEach(([at,pitch]) => tone(out,t+at,.2,pitch,pitch,.16,{type:'triangle',attack:.01}))

const grooves = (count, from, to) => Array.from({length:count},(_,i) => `<circle r="${(from+(to-from)*i/(count-1)).toFixed(1)}"/>`).join('')
// Light on vinyl stands still while the record turns below it.
const shine = '<g class="shine" fill="#fff" opacity=".1"><path d="M0 0L-70-290A298 298 0 0 1 60-292z"/><path d="M0 0L70 290A298 298 0 0 1-60 292z"/></g>'
const vinyl = (label, className = '') => `<svg class="vinyl ${className}" viewBox="-300 -300 600 600" aria-hidden="true"><g class="spin"><circle r="298" fill="#17100d"/><g fill="none" stroke="#3b2c26" stroke-width="1.400">${grooves(34,126,290)}</g><g fill="none" stroke="#17100d" stroke-width="5"><circle r="236"/><circle r="182"/></g>${label}</g>${shine}<circle r="8" fill="#fdecc9"/></svg>`

// --- The song of the year: it runs around in the groove until it meets the needle. ---

function song(kit) {
  const {t} = kit, middle = 2.46, rim = 3.74, far = 11, look = {tape:'#17100d', line:'#fdecc91c', note:'#f7b22f', star:'#fff6dd', shade:'#00000052',
    inks:['#f7b22f','#f0701e','#5fb8a8','#f3a19a','#b9c44a'], lanes:['#f0701e','#f7b22f','#5fb8a8','#f3a19a']}
  // The record lies on a table. All lengths on it are half as wide as the part with the tune, and
  // what is behind its middle looks smaller.
  const plate = ({W,H,tall,tilt}) => {
    const unit = tall ? W*(W<560 ? .18 : .152) : Math.min(W*.112,H*.178)*(1+tilt*.05), flat = (tall ? .74 : .62)+tilt*.07
    return {unit, flat, x:tall ? W*.97-3.46*unit : W*.42, y:H*(tall ? .61 : .535)}
  }
  const on = ({unit,flat,x,y}, across, deep) => { const s = unit*far/(far+deep); return [x+across*s,y+flat*far*(s-unit),s] }
  // A circle around the middle looks like an ellipse from here.
  const ring = (p, r) => { const [top,low] = [on(p,0,r)[1],on(p,0,-r)[1]]; return [p.x,(top+low)/2,r*p.unit/Math.sqrt(1-(r/far)**2),(low-top)/2,0,0,7] }
  const star = (v, x, d, r, ink) => {
    const [X,Y,s] = v.at(x,d,.03)
    v.shape(ink,Array.from({length:10},(_,i) => { const size = (i%2 ? .46 : 1)*r*s, angle = i*Math.PI/5-Math.PI/2; return [X+Math.cos(angle)*size,Y+Math.sin(angle)*size*.8] }))
  }
  return kit.tape({
    name:t('Die Single des Jahres','The single of the year'), look, font:'400 100px Shrikhand',
    wide:[[.69,.44,.745,.31,.44,.5],[.47,.33,.83,.31,.46,.5]], tall:[[.73,.42,.74,.43,.44,.5],[.5,.36,.82,.43,.46,.5]],
    html:`<h2>${t('Die Single des Jahres','The single of the year')}</h2><p class="text">${t('Jede Folge ist ein Ton in der Rille: je besser deine Bewertung, desto höher. Jeder Titel hat seine eigene Band, und zum Schluss dreht sich deine Nummer eins.','Every episode is a note in the groove: the better your rating, the higher. Every title has its own band, and your number one spins last.')}</p>`,
    // The groove ends at the needle on the right, the notes come from the far side.
    lie:{
      flat:.7,
      ends(v) {
        this.flat = plate(v).flat
        return {near:-1.3*middle, far:2.1*middle, back:1.45*middle, front:0}
      },
      at:(v, x, d) => on(plate(v),(middle+x)*Math.cos(d/middle),(middle+x)*Math.sin(d/middle))
    },
    // The title that plays stands on the label, the others wait behind the record.
    spots(v) {
      const p = plate(v), [,,s] = on(p,0,rim)
      return [[p.x,on(p,0,-.92)[1],p.unit*.98],...(v.tall ? [-.3,1.2,-1.8,2.7] : [.5,1.5,-.5,2.5]).map(at => { const [X,Y] = on(p,at,Math.sqrt(rim*rim-at*at)); return [X,Y+2,s*(v.tall ? 1.12 : .84)] })]
    },
    back(pen, v) {
      const {W,H,tall} = v, p = plate(v), draw = (color, r, wide) => {
        pen.beginPath()
        pen.ellipse(...ring(p,r))
        if (wide) Object.assign(pen,{strokeStyle:color,lineWidth:wide})
        else pen.fillStyle = color
        pen[wide ? 'stroke' : 'fill']()
      }
      v.box('#0e6e66',0,0,W,H)
      // The stripes of the seventies turn around the corner.
      const wide = tall ? W*.036 : W*.026
      for (const [i,ink] of ['#fdecc9','#f7b22f','#f0701e','#b5371a'].entries()) {
        const r = (i+(tall ? .5 : 1.6))*wide
        Object.assign(pen,{strokeStyle:ink,lineWidth:wide+.6})
        pen.beginPath()
        pen.moveTo(W-r-(tall ? 0 : wide*.5),-9)
        pen.arc(W-(tall ? 0 : wide*.5),H*(tall ? .7 : .46),r,Math.PI,Math.PI/2,true)
        pen.lineTo(W+9,H*(tall ? .7 : .46)+r)
        pen.stroke()
      }
      pen.save()
      pen.translate(p.unit*.07,p.unit*.13)
      draw('#05211e80',rim)
      pen.restore()
      draw('#0b0705',rim)
      draw('#17100d',rim-.03)
      // Real grooves, and light that stands still while the record turns below it
      for (let r=middle-1.05; r<middle+1.12; r+=.075) draw('#33251f',r,Math.max(.8,p.unit*.008))
      for (const from of [.95,.95+Math.PI]) {
        pen.beginPath()
        for (let i=0; i<=14; i++) pen.lineTo(...on(p,Math.cos(from+i*.032)*rim*.99,Math.sin(from+i*.032)*rim*.99).slice(0,2))
        for (let i=14; i>=0; i--) pen.lineTo(...on(p,Math.cos(from+i*.032)*1.35,Math.sin(from+i*.032)*1.35).slice(0,2))
        pen.fillStyle = '#ffffff14'
        pen.fill()
      }
    },
    // The label turns with the music.
    behind(pen, v) {
      const p = plate(v), {picture} = v.titles[v.act], turn = v.run/middle, r = 1.24*p.unit
      pen.save()
      pen.translate(p.x,ring(p,1.24)[1])
      pen.scale(1,p.flat)
      v.ball('#fdecc9',0,0,r*1.07)
      pen.rotate(turn)
      pen.beginPath()
      pen.arc(0,0,r,0,7)
      pen.clip()
      pen.drawImage(picture,(picture.width-picture.height)/2,0,picture.height,picture.height,-r,-r,r*2,r*2)
      pen.restore()
    },
    tape() {},
    line(pen, v, {d,bar}) {
      const [a,b] = [v.at(-1.04,d),v.at(1.08,d)]
      Object.assign(pen,{strokeStyle:bar ? '#fdecc945' : '#fdecc91f',lineWidth:bar ? 2 : 1.2})
      pen.beginPath()
      pen.moveTo(a[0],a[1])
      pen.lineTo(b[0],b[1])
      pen.stroke()
    },
    note(pen, v, {x,from,to,ink,star:gold,lit,hot,gone,soft}) {
      const face = gone ? kit.blend(ink,look.tape,Math.min(.92,.6-to*.12)) : lit ? kit.blend(ink,'#ffffff',.25+hot*.6) : soft ? kit.blend(ink,look.tape,.35) : ink, r = gold ? .085 : .075, [start,end] = [Math.max(v.near,from),Math.min(v.far,to)]
      if (hot>.05) {
        pen.globalAlpha *= hot*.5
        v.disc(x,start,r*4)
        pen.fillStyle = ink
        pen.fill()
        pen.globalAlpha /= hot*.5
      }
      v.fill(face,x-r,x+r,start,end)
      for (const d of [start,end]) {
        v.disc(x,d,r)
        pen.fillStyle = face
        pen.fill()
      }
      if (gold && from>v.near) star(v,x,from,.2*(1+hot*.4),face)
    },
    tracks(pen, v) { for (let i=0; i<5; i++) v.fill('#fdecc938',-.888+i*.44,-.872+i*.44,v.near*.4,v.far) },
    press(pen, v, lane, ink, much) {
      pen.globalAlpha *= much*.4
      v.fill(ink,-.87+lane*.44,-.45+lane*.44,-.2,2.6)
    },
    // Little singles in every colour
    gem(pen, v, {x,d,ink,star:gold,lost}) {
      const face = lost ? kit.blend(ink,look.tape,.7) : ink
      for (const [r,up,color] of [[.18,0,kit.blend(face,'#000000',.5)],[.18,.06,face],[.12,.06,kit.blend(face,'#000000',.16)],[.075,.06,lost ? '#3a2c22' : '#fdecc9'],[.02,.06,'#17100d']]) {
        v.disc(x,d,r,up)
        pen.fillStyle = color
        pen.fill()
      }
      if (gold && !lost) star(v,x,d,.15,'#f0701e')
    },
    tail(pen, v, {x,from,to,ink,held,lost}) { v.fill(kit.blend(ink,look.tape,lost ? .8 : held ? .1 : .45),x-.05,x+.05,from,to) },
    head(pen, v) { v.shape('#fdecc9',[v.at(-1.06,-.014-v.beat*.012),v.at(1.14,-.014-v.beat*.012),v.at(1.14,.014),v.at(-1.06,.014)]) },
    // The arm with the needle
    front(pen, v) {
      const p = plate(v), {W,H,tall} = v, [X,Y,s] = on(p,middle+1.22,0), [a,b] = tall ? [W*.9,H*.335] : [Math.min(W*.93,X+s*1.35),H*.2], lift = v.beat*2, u = s*.01
      Object.assign(pen,{lineCap:'round',lineJoin:'round'})
      for (const [color,wide,dx,dy] of [['#05211e59',9,10,14],['#a8947a',11,0,0],['#f4ead7',7,0,0]]) {
        Object.assign(pen,{strokeStyle:color,lineWidth:wide*u})
        pen.beginPath()
        pen.moveTo(a+dx*u,b+dy*u)
        pen.lineTo(X+(a-X)*.3+30*u*(tall ? .3 : 1)+dx*u,Y-62*u+dy*u-lift)
        pen.lineTo(X+dx*u,Y-14*u+dy*u-lift)
        pen.stroke()
      }
      v.ball('#05211e59',a+8*u,b+10*u,36*u)
      v.ball('#a8947a',a,b,34*u)
      v.ball('#f4ead7',a,b,25*u)
      v.ball('#a8947a',a,b,10*u)
      pen.save()
      pen.translate(X,Y-8*u-lift)
      pen.rotate(.24)
      v.box('#fdecc9',-11*u,-30*u,22*u,44*u,5*u)
      v.box('#b5371a',-11*u,2*u,22*u,12*u,[0,0,5*u,5*u])
      pen.restore()
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,top,times} = f, kind = kit.kind
  const quiz = kit.ask('worst','arcs','month')
  const turns = f.seconds/60*100/3, lps = Math.max(1,Math.round(f.seconds/2880)), groove = f.seconds/3600*1.29
  const long = seconds => kit.hours(Math.max(1,Math.round(seconds/3600)))
  const most = list[0].seconds, wide = part => Math.max(.36,Math.sqrt(part.seconds/most))
  // Every day of the year is a ray, as long as the number of episodes on it.
  const rays = times && times.daily.flatMap((month,i) => month.map((n,day) => ({n,i,day})))
  const loudest = times && Math.max(...rays.map(({n}) => n))
  const seasons = ['#f7b22f','#f3a19a','#f0701e','#5fb8a8']
  const wave = times && [0,1,2,3].map(part => { const d = rays.map(({n,i},at) => { if (!n || Math.floor(i/3)!==part) return ''; const a = at/rays.length*Math.PI*2, far = 150+(n/loudest)**.72*138; return `M${(Math.sin(a)*150).toFixed(1)} ${(-Math.cos(a)*150).toFixed(1)}L${(Math.sin(a)*far).toFixed(1)} ${(-Math.cos(a)*far).toFixed(1)}` }).join(''); return `<path d="${d}" stroke="${seasons[part]}"/>` }).join('')

  return [{
    id:'start', name:t('Zurückdrehen','Spin it back'),
    html:`<div class="deck"><div class="platter">${vinyl(`<circle r="112" fill="#f0701e"/><circle r="112" fill="none" stroke="#fdecc9" stroke-width="5"/><text class="funk" y="-30" text-anchor="middle" font-size="68" fill="#fdecc9">${f.year}</text><text class="funk" y="68" text-anchor="middle" font-size="34" fill="#3a1a10">${t('Seite B','Side B')}</text>`)}</div>
        <svg class="arm" viewBox="0 0 200 600" aria-hidden="true"><circle cx="140" cy="70" r="54" fill="#d9c9ad"/><circle cx="140" cy="70" r="38" fill="#a8947a"/><path d="M134 20h12v330L92 500l-14-7 50-148z" fill="#f4ead7" stroke="#a8947a" stroke-width="2"/><path d="M96 476l-18 58-26-9 20-57z" fill="#3a1a10"/></svg></div>
      <div class="low"><h1>${t('Dreh dein Jahr zurück','Spin your year back')}</h1><p class="date"></p><div class="line"><button class="key wide" autofocus>${t('Zurückdrehen','Spin it back')}</button><p class="text">${t('Scratch die Platte gegen den Uhrzeiger, oder halte die Taste.','Scratch the record counterclockwise, or hold the button.')}</p></div></div>`,
    start(el) {
      const find = selector => el.querySelector(selector), spin = find('.platter .spin')
      const rewind = kit.rewinder({button:find('.key'),sound:scratch,
        draw(at,date) { spin.setAttribute('transform',`rotate(${(-at*4300).toFixed(1)})`); find('.date').textContent = kit.day(date) },
        done() { kit.play(needle); find('.key').textContent = t('Nadel auflegen','Drop the needle'); find('.text').textContent = t('Seite A. Von vorn bitte, und laut.','Side A. From the top, please, and loud.') }})
      kit.turn(find('.platter'),degrees => { if (degrees<0) rewind.push(-degrees/1300) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<i class="arcs"></i><div class="words"><strong class="huge" style="--long:${whole(head.value).length}">${whole(head.value)}</strong><h2>${head.unit}</h2><p class="text">${head.line} ${kit.aside}</p></div>
      <ul class="dots">${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul>`,
    start(el) { kit.count(el.querySelector('.huge'),head.value); kit.play(bass); kit.row(el.querySelectorAll('.dots li'),[{transform:'scale(0)'},{transform:'scale(1.12)',offset:.7},{transform:'none'}],{gap:90,delay:600,duration:460}) }
  },{
    id:'turns', name:t('Umdrehungen','Revolutions'),
    html:`<svg class="swirl" viewBox="-300 -300 600 600" aria-hidden="true"><circle r="299" fill="#fdecc9"/><g class="spinning">${Array.from({length:9},(_,i) => `<path transform="rotate(${i*40})" d="M0 0Q90-60 60-160T170-250A302 302 0 0 1 286-98Q200-150 150-90T0 0Z" fill="${['#b5371a','#f0701e','#f7b22f'][i%3]}"/>`).join('')}<circle r="58" fill="#3a1a10"/></g><circle r="9" fill="#fdecc9"/></svg>
      <div class="words"><strong class="huge" style="--long:${whole(turns).length}">${whole(turns)}</strong><h2>${t('Umdrehungen','revolutions')}</h2><p class="text">${t(`Auf Vinyl wäre dein Jahr ${kit.many(lps,'Langspielplatte','Langspielplatten')} lang, und die Nadel wäre durch ${groove<20 ? point(groove) : whole(groove)} Kilometer Rille gelaufen.`,`On vinyl your year would fill ${kit.many(lps,'LP','LPs')}, and the needle would have travelled through ${groove<20 ? point(groove) : whole(groove)} kilometres of groove.`)}</p><p class="text quiet">${t('Diese Scheibe dreht sich im richtigen Tempo: 33⅓ Runden pro Minute.','This disc spins at the right speed: 33⅓ rounds per minute.')}</p></div>`,
    start(el) { kit.count(el.querySelector('.huge'),turns,{time:2600}); if (!kit.still()) el.classList.add('plays'); kit.play(crackle) }
  },{
    id:'hits', name:t('Deine Hitparade','Your charts'),
    html:`<h2>${t('Deine Hitparade','Your charts')}</h2><ol style="--sum:${list.slice(0,5).reduce((sum,part) => sum+wide(part),0).toFixed(2)}">${list.slice(0,5).map((part,i) => `<li style="--part:${wide(part).toFixed(3)}"><div class="single">${vinyl(`<circle r="122" fill="${['#f7b22f','#0e6e66','#b5371a','#f3a19a','#fdecc9'][i]}"/>`,'small')}<span class="label">${kit.art(part)}</span><b>${i+1}</b></div><p><strong data-fit>${escape(part.name)}</strong>${part.manga ? kit.chapters(part.count) : long(part.seconds)}</p></li>`).join('')}</ol><p class="text">${t('Je größer die Platte, desto länger lief sie.','The bigger the record, the longer it played.')}</p>`,
    start(el) { kit.row(el.querySelectorAll('.single'),[{transform:'translateX(100cqw) rotate(540deg)'},{transform:'none'}],{gap:140,duration:1000}); kit.play(bass) }
  },times && {
    id:'wave', name:t('Die Tonspur deines Jahres','The soundtrack of your year'),
    html:`<svg class="year" viewBox="-300 -300 600 600" role="img" aria-label="${escape(times.months.map(({count},i) => kit.month(i)+': '+count).join(', '))}"><circle r="298" fill="#17100d"/><g class="rays" fill="none" stroke-width="3.400" stroke-linecap="round">${wave}</g><circle r="142" fill="#3a1a10"/>${times.months.map((_,i) => { const a = (i+.5)/12*Math.PI*2; return `<text x="${(Math.sin(a)*122).toFixed(1)}" y="${(7-Math.cos(a)*122).toFixed(1)}" text-anchor="middle" font-size="19" class="${i===times.strongest ? 'loud' : ''}">${kit.month(i,'narrow')}</text>` }).join('')}<circle r="98" fill="#fdecc9"/><text class="funk" y="16" text-anchor="middle" font-size="58" fill="#b5371a">${f.year}</text></svg>
      <div class="words"><h2>${t(`Am lautesten im ${kit.month(times.strongest)}`,`Loudest in ${kit.month(times.strongest)}`)}</h2><p class="text">${t('Jeder Strahl ist ein Tag. Je länger er ist, desto mehr lief.','Every ray is a day. The longer it is, the more you watched.')} ${times.night ? t(`Die längste Session: ${kit.episodes(times.night.count)} am ${kit.day(times.night.start)}.`,`The longest session: ${kit.episodes(times.night.count)} on ${kit.day(times.night.start)}.`) : ''}</p></div>`,
    start(el) { if (!kit.still()) el.classList.add('plays'); kit.play(crackle) }
  },quiz && {
    // The fixed space of this typeface is three times as wide as the normal one.
    id:'box', name:t('Rate mal','Take a guess'),
    html:`<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = '',right}) => `<li><button data-option><span class="disc">${vinyl('<circle r="120" fill="#fdecc9"/>','small')}<em>${note || (right ? 'Hit' : 'Flop')}</em></span><span class="sleeve"><b data-fit style="--size:${Math.min(20,92/Math.max(...text.split(/[\s-]/).map(word => word.length)),60/Math.sqrt(text.length)).toFixed(1)}cqw">${escape(text.replace('\u00a0',' '))}</b></span></button></li>`).join('')}</ul><p class="text" role="status">${t('Zieh die richtige Platte aus der Hülle.','Pull the right record out of its sleeve.')}</p>`,
    start(el) { kit.guess(el,quiz,() => kit.play(scratch)) }
  },best && {
    id:'album', name:t('Beste Folge','Best episode'),
    html:`<div class="cover">${vinyl('<circle r="112" fill="#0e6e66"/>','behind')}<div class="front">${kit.photo(best,true)}<strong>${point(best.score)}</strong><span class="seal">${t('Nummer','Number')}<b>1</b></span></div></div>
      <div class="words"><h2 data-fit>${escape(kit.title(best))}</h2><p class="text">${best.manga ? t('Das Album des Jahres. Dein bestes Kapitel:','Album of the year. Your best chapter:') : t('Das Album des Jahres. Deine beste Folge:','Album of the year. Your best episode:')} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}.</p><button class="key wide open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) { el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'poster', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<svg viewBox="0 0 1000 470" role="img" aria-label="${escape(kind.name)}"><defs><path id="wave" d="M-60 330C160 130 330 160 500 270S840 400 1060 190"/></defs>${[[118,'#b5371a'],[88,'#f0701e'],[58,'#f7b22f'],[29,'#fdecc9'],[0,'#3a1a10']].map(([wide,color],i) => `<text class="funk" font-size="${Math.min(230,1520/kind.name.length)}" fill="${color}" stroke="${color}" stroke-width="${wide}" stroke-linejoin="round" style="--i:${i}"><textPath href="#wave" startOffset="50%" text-anchor="middle">${escape(kind.name)}</textPath></text>`).join('')}</svg>
      <div class="words"><h2>${t(`Auf Tour durch ${f.year}`,`On tour through ${f.year}`)}</h2><p class="text">${kind.text}</p></div>`,
    start() { kit.play(bass) }
  },song(kit),{
    id:'end', name:t('Deine Single','Your single'),
    html:`<div class="keep">${souvenir('record',f)}</div><div class="words"><h2>${t('Dein Jahr auf einer Single','Your year on a single')}</h2><p class="text">${t(`Jeder farbige Ring ist eine Serie, so breit wie deine Zeit mit ihr. Ganz außen: ${escape(top.name)}.`,`Every coloured ring is a series, as wide as your time with it. The outermost: ${escape(top.name)}.`)}</p>${kit.ending}</div>`,
    start(el) {
      const single = el.querySelector('.keep')
      let angle = 0, speed = kit.still() ? 0 : .2
      kit.turn(single,degrees => { angle += degrees; speed = degrees/16; single.style.rotate = angle+'deg' })
      kit.frame(el,(time,step) => { angle += speed*step; speed += ((kit.still() ? 0 : .2)-speed)*step/900; single.style.rotate = angle+'deg' })
      kit.play(needle)
    }
  }]
}

// Pages change like records: they turn around a point far below.
function travel({from, to, ahead}) {
  const way = ahead ? 1 : -1, timing = {duration:680,easing:'cubic-bezier(.6,0,.2,1)',fill:'both'}
  for (const el of [from,to]) el.style.transformOrigin = '50% 190%'
  return [from.animate([{transform:'none'},{transform:`rotate(${-52*way}deg)`}],timing),to.animate([{transform:`rotate(${52*way}deg)`},{transform:'none'}],timing)]
}

export default {fonts:{'Shrikhand':'shrikhand.woff2'}, scenes, travel}
