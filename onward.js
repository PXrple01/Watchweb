// The ticket after the last episode. You change here: from the coloured tape to the black and
// white book. It says with which chapter the story goes on, or that the anime has told all of
// it. The numbers are in data/guides.json under "manga", their sources in data/SOURCES.md.
import { $, escape, icon, label, locale, t } from './ui.js'
import { connection, isManga } from './tracker.js'
import { readable } from './colors.js'
import { coverColors } from './theme.js'
import { laySlip } from './slip.js'
import { buildRecorder } from './recorder.js'
import { glide, usesRecorder } from './motion.js'
import { play } from './sound.js'

const words = {
  change:() => ({name:t('Anschlusskarte','Connecting ticket'), note:t('Hier umsteigen in den Manga.','Change here for the manga.'), sign:t('WEITER','GO ON')}),
  epilogue:() => ({name:t('Anschlusskarte','Connecting ticket'), note:t('Ein Halt noch: der Epilog.','One more stop: the epilogue.'), sign:t('WEITER','GO ON')}),
  end:() => ({name:t('Endstation','End of the line'), note:t('Der ganze Manga ist erzählt.','The whole manga is told.'), sign:t('ENDE','THE END')})
}
// What the button in the picture says
export function invitation(show) {
  const {next,kind} = connection(show)
  return kind==='end' ? t('Endstation: alles erzählt','End of the line: the whole story is told') : t('Weiter im Manga ab Kapitel ','Go on in the manga with chapter ')+next
}

const round = n => Math.round(n*10)/10, paper = '#f8f0dd', ink = '#1f1b26', wide = 316, high = 196
// The hole has the shape of a hub in a cassette: a ring with six teeth.
const hole = (x, y) => {
  const at = (degrees, r) => { const a = degrees*Math.PI/180; return `${round(x+Math.sin(a)*r)} ${round(y-Math.cos(a)*r)}` }
  return Array.from({length:6},(_,i) => `${i ? 'L' : 'M'}${at(i*60+6.500,12)}A12 12 0 0 1 ${at(i*60+53.500,12)}L${at(i*60+51.500,8.800)}L${at(i*60+68.500,8.800)}`).join('')+'Z'
}
const cut = [276,158], corner = 9
const outline = `M${corner} 0H${wide-corner}Q${wide} 0 ${wide} ${corner}V${high-corner}Q${wide} ${high} ${wide-corner} ${high}H${corner}Q0 ${high} 0 ${high-corner}V${corner}Q0 0 ${corner} 0Z`
const mask = `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${high}"><path fill-rule="evenodd" d="${outline}${hole(...cut)}"/></svg>`)}')`

// The paper of a ticket is hard to copy: fine waves in the colour of the tape. To the right
// they turn into the dots of a printed manga. "from" is where that begins.
function ground(dye, from, seed) {
  const waves = Array.from({length:15},(_,i) => {
    const points = Array.from({length:41},(_,j) => {
      const x = j*8-2, a = x/(31+seed%7)+i*.21, y = 116+Math.sin(a)*(20+i*2.300)+Math.sin(x/19-i*.17)*9+(i-7)*3.400
      return `${x} ${round(y)}`
    })
    return 'M'+points.join('L')
  }).join('')
  let dots = ''
  for (let row=0; row<26; row++) for (let column=0; column<54; column++) {
    const x = column*6+(row%2)*3, y = 37+row*6.200, r = Math.min(2.500,(x-from)/52)
    if (r>.4) dots += `M${round(x-r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(2*r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2*r)} 0`
  }
  return `<svg class="pass-ground" viewBox="0 0 ${wide} ${high}" aria-hidden="true"><defs><linearGradient id="pass-fade">
      <stop offset="${round(from/wide*100)-22}%" stop-color="${dye}"/><stop offset="${Math.min(100,round(from/wide*100)+8)}%" stop-color="${dye}" stop-opacity="${from<wide ? 0 : 1}"/></linearGradient></defs>
    <path d="${waves}" fill="none" stroke="url(#pass-fade)" stroke-width=".7" opacity=".42"/><path d="${dots}" fill="${ink}" opacity=".1"/>
    <g fill="${paper}" transform="translate(${cut})"><circle r="19"/><circle r="17" fill="none" stroke="${from<wide ? ink : dye}" stroke-width="1.200" stroke-dasharray="3 2.340" opacity=".8"/></g>
    <path d="${hole(...cut)}" fill="none" stroke="${ink}" stroke-width="1.600" opacity=".5"/></svg>`
}

// The line map: every story arc is a stop. Behind the ring the line is black and white.
function line(show, kind, dye) {
  const stops = show.arcs.filter(arc => !arc.extra).length || 1, end = kind==='end' ? 268 : kind==='epilogue' ? 212 : 170, y = 13
  const gap = (end-16)/stops, size = Math.min(2.600,Math.max(1.100,gap*.3))
  const dots = Array.from({length:stops},(_,i) => `<circle cx="${round(12+gap*(i+.45))}" cy="${y}" r="${size}"/>`).join('')
  const terminus = `<path d="M276 4V22" stroke="${ink}" stroke-width="5"/>`
  const rest = kind==='end' ? terminus : `<path d="M${end+6} ${y}H${kind==='epilogue' ? 276 : 264}" stroke="${ink}" stroke-width="8"/><path d="M${end+12} ${y}H${kind==='epilogue' ? 272 : 262}" stroke="${paper}" stroke-width="4" stroke-dasharray="7 7"/>
    ${kind==='epilogue' ? terminus : `<path d="M262 3L279 13L262 23Z" fill="${ink}"/>`}<circle cx="${end}" cy="${y}" r="8.500" fill="${paper}" stroke="${ink}" stroke-width="4"/>`
  return `<svg class="pass-line" viewBox="0 0 284 26" aria-hidden="true"><path d="M8 ${y}H${end}" stroke="${dye}" stroke-width="8" stroke-linecap="round"/><g fill="${paper}">${dots}</g>${rest}</svg>`
}

export function ticket(show) {
  const {next,last,kind} = connection(show), {name,note} = words[kind](), total = show.episodes.length
  const page = show.onward.page
  const start = page ? t(`Weiter ab Seite ${page}.`,`Continue on page ${page}.`) : note
  const [dark,bright,glint] = coverColors(show), dye = readable(bright,[paper],6.200)
  const day = new Date(Math.max(...Object.values(show.seen))).toLocaleDateString(locale(),{day:'2-digit',month:'2-digit',year:'numeric'})
  const ends = kind==='end' ? [t('Folge','Episode'),`1–${total}`,t('Kapitel','Chapter'),`1–${last}`] : [t('Folge','Episode'),total,t('Kapitel','Chapter'),next]
  const seed = [...show.kind].reduce((sum,sign) => sum+sign.codePointAt(0),0)
  return `<div class="pass ${kind}" style="--dye:${dye};--dark:${dark};--glint:${glint};--cut:${mask}">
    ${ground(dye,{change:180,epilogue:232,end:wide+80}[kind],seed)}
    <div class="pass-top"><strong>${name}</strong><i></i></div>
    <div class="pass-ends"><div><small>Anime</small><span>${ends[0]} <b>${ends[1]}</b></span></div><div><small>Manga</small><span>${ends[2]} <b>${ends[3]}</b></span></div></div>
    ${line(show,kind,dye)}
    <div class="pass-foot"><b>${escape(show.name)}</b><span>${start}</span><small>${t('Angekommen am ','Arrived on ')}${day}</small></div>
  </div><svg class="pass-dot" viewBox="${cut[0]-13} ${cut[1]-13} 26 26" aria-hidden="true"><path fill="${paper}" d="${hole(...cut)}"/></svg>`
}

// The recorder comes up from the edge and pushes the ticket out. The ticket rises, and at the
// end the punch bites a hole into it.
export function pushTicket(show) {
  const {kind} = connection(show), {name,sign} = words[kind]()
  const lying = laySlip(ticket(show),{name, kind:'of-pass', said:name+': '+invitation(show)}), {slip,sheet,height,gap,calm} = lying
  if (calm) return
  const em = usesRecorder() ? Math.min(slip.clientWidth-24,400)/92 : 0, room = slip.clientHeight
  const out = em ? 500 : 0, free = em ? 1240 : 0, stands = free+840, bite = stands+170, end = bite+620
  // Where the slot is, seen from the resting place of the ticket
  const x = -15*em, y = height+gap-11.200*em, small = em ? 50*em/sheet.offsetWidth : .9
  const at = (x, y, pitch, roll, scale) => `translate(${x}px,${y}px) perspective(760px) rotateX(${pitch}deg) rotateZ(${roll}deg) scale(${scale})`
  if (em) {
    const machine = document.createElement('div'), gate = document.createElement('div'), twin = sheet.cloneNode(true)
    machine.className = 'slip-machine'
    gate.className = 'slip-gate'
    slip.append(machine,gate)
    const {flap,key} = buildRecorder(machine,{x:slip.clientWidth/2,y:room-em*14},em*50,sign), away = {transform:`translateY(${em*42}px)`}, up = {transform:'none'}, whole = 1900
    machine.animate([{...away,easing:glide},{...up,offset:380/whole},{...up,offset:1540/whole,easing:'ease-in'},away],{duration:whole}).finished.then(()=>machine.remove(),()=>{})
    key('eject').animate([{transform:'translateY(4px)'},{transform:'translateY(4px)'}],{duration:140,delay:330})
    for (const [frames,delay] of [[[0,-88],420],[[-88,0],free+60]]) flap.animate(frames.map(turn => ({transform:`rotateX(${turn}deg)`})),{duration:120,delay,fill:'forwards'})
    // While it is still half inside, the ticket ends at the slot.
    gate.style.top = room-11.200*em+'px'
    twin.style.cssText = 'top:0;bottom:auto'
    gate.append(twin)
    twin.animate([{transform:at(x,0,76,0,small)+' translateY(-103%)'},{transform:at(x,0,76,0,small)+' translateY(0)'}],{duration:free-out,delay:out,easing:'cubic-bezier(.35,0,.35,1)',fill:'both'})
      .finished.then(()=>gate.remove(),()=>{})
    sheet.animate([{opacity:0},{opacity:0}],{duration:free})
  }
  sheet.animate(em ? [{transform:at(x,y,76,0,small)},{transform:at(x*.35,y*.3,30,-4,.97),offset:.58},{transform:at(0,0,0,-1.200,1)}] :
    [{transform:at(0,height+gap+40,34,-7,small)},{transform:at(0,0,0,-1.200,1)}],{duration:stands-free,delay:free,easing:'cubic-bezier(.45,0,.2,1)',fill:'backwards'})
  // The little piece of paper drops out of the hole.
  sheet.animate([{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],{duration:220,delay:bite,easing:'ease-out'})
  $('.pass-dot',sheet).animate([{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:bite/end,easing:'cubic-bezier(.5,0,.9,.6)'},{opacity:1,transform:'translate(5px,46px) rotate(95deg)',offset:1-150/end},
    {opacity:0,transform:'translate(7px,74px) rotate(140deg)'}],{duration:end}).finished.then(()=>{ lying.busy = false },()=>{})
  $('.slip-close',slip).animate([{opacity:0},{opacity:0,offset:.94},{opacity:1}],{duration:end})
  play('pass',{out:em ? out : -1,free,bite})
}

// The button for it, as soon as you have arrived
export const passButton = show => isManga(show) ? '' : `<button class="onward glass" hidden>${icon('ticket')}</button>`
export function updatePass(button, show) {
  if (!button) return
  button.hidden = !connection(show)
  if (button.hidden) return
  button.title = invitation(show)
  button.setAttribute('aria-label',label(show,show.episodes.length)+' · '+button.title)
}
