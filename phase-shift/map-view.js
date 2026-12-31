// The map you choose your way on. What is on it comes from map.js.
import { figure } from './figures.js'
import { kinds } from './foes.js'
import { bossOf, choices, lanes, rows, sight, uninvited } from './map.js'
import { clamp } from './math.js'
import { placeOf } from './places.js'
import { image, symbol } from './view.js'
import { twistOf } from './twists.js'
import { wayOf } from './ways.js'

// What a room changes, in a few words
export function changes(m, t) {
  const out = [], pct = n => Math.round(Math.abs(n-1)*100)+t('\u00a0%','%')
  const both = (k, up, down) => { if (m[k] && m[k]!==1) out.push(`${pct(m[k])} ${m[k]>1 ? t(...up) : t(...down)}`) }
  both('pts',['mehr Punkte','more points'],['weniger Punkte','fewer points'])
  if (m.core>=2) out.push(`${m.core}× ${t('Kerne','cores')}`)
  else if (m.core>1) out.push(t('Mehr Kerne','More cores'))
  both('units',['mehr Gegner','more enemies'],['weniger Gegner','fewer enemies'])
  if (m.elite) out.push(m.elite>50 ? t('Nur Elite-Gegner','Only elite enemies') : t('Viele Elite-Gegner','Many elite enemies'))
  both('life',['mehr Gegner-Health','more enemy Health'],['weniger Gegner-Health','less enemy Health'])
  both('hit',['mehr Gegnerschaden','more enemy damage'],['weniger Gegnerschaden','less enemy damage'])
  both('speed',['schnellere Gegner','faster enemies'],['langsamere Gegner','slower enemies'])
  if (m.quick>1) out.push(t('Angriffe kommen später','Attacks come later'))
  return out
}
const tone = {rest:'warm',chest:'gold',trader:'gold',smith:'lilac',ask:'soft',wild:'mint',hunt:'red'}

const glide = 'cubic-bezier(.6,0,.2,1)'
export function chart(root, g, {t, number, sound, done}) {
  let picked = -1, flight = null, close = null, mute = null, trip = null // the camera on its way, the room the hint is about, you on your way
  const {board} = g, open = choices(g), view = sight(board), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const ahead = new Set(open) // every room you can still reach before the next shop
  for (const i of ahead) if (board.nodes[i].row<view.to) for (const k of board.nodes[i].to) ahead.add(k)
  const strange = n => uninvited(g,n), hunted = n => !strange(n) && !!n.nemesis && !!g.nemesis // the boss that has defeated you once
  const of = n => strange(n) ? {icon:'ask',name:t('Unbekannt','Unknown')} : n.boss ? {icon:'skull',name:(hunted(n) ? t('Erzfeind: ','Nemesis: ') : 'Boss: ')+t(kinds[bossOf(g,n)].de,kinds[bossOf(g,n)].en)} : {icon:wayOf[n.kind].icon,name:t(wayOf[n.kind].de,wayOf[n.kind].en)}
  function facts(n) {
    if (strange(n)) return {list:[],text:t('Dieser Ort war vorher nicht da.','This place was not here before.')}
    if (hunted(n)) return {list:[],text:t('Stärker als beim letzten Mal. ','Stronger than last time. ')+(n.row===rows ? t('Der Sieg bringt 30 Kerne.','Victory brings 30 cores.') : t('Der Sieg bringt 12 Kerne und eins von drei prismatischen Items.','Victory brings 12 cores and one of three prismatic items.'))}
    const w = wayOf[n.kind], twist = twistOf[n.twist]
    return {twist,list:[...w ? changes(w.m,t) : [],...twist ? changes(twist.m,t) : []],text:twist ? t(twist.text.de,twist.text.en) : w ? t(w.text.de,w.text.en) : t('Danach kommt der Shop.','The shop comes next.')}
  }
  function detail() {
    const n = board.nodes[picked], {twist,list,text} = facts(n)
    return `<div><h3>${of(n).name}</h3>${text ? `<p>${twist ? `<b>${t(twist.de,twist.en)}.</b> ` : ''}${text}</p>` : ''}${list.length ? `<p class="phase-values">${list.join(', ')}</p>` : ''}</div>
      ${open.includes(picked) ? `<button data-do="enter" class="phase-start">${t('Betreten','Enter')} →</button>` : ''}`
  }
  const place = placeOf(board.act*rows)
  root.innerHTML = `<div class="phase-chart" style="--ground:${place.map}">
    <header><h2 id="phase-title" tabindex="-1">${t(place.de,place.en)} <small>${t('Karte','Map')} ${board.act} ${t('von','of')} 5</small></h2><span>${t('Health','Health')} <b>${number(g.hero.hp)}</b> / ${number(g.hero.max)}</span><span><b>${number(g.purse)}</b> ${t('Punkte','points')}</span><span class="phase-cores"><b>${number(g.cores)}</b> ${t('Kerne','cores')}</span></header>
    <div class="phase-road"><div class="phase-plan"></div><div class="phase-hint" aria-hidden="true"></div></div>
    <footer></footer></div>`
  const find = s => root.querySelector(s), road = find('.phase-road'), plan = find('.phase-plan'), hint = find('.phase-hint'), foot = find('footer')

  // --- The rooms. Their places are in pixels, so that the camera can move over them. ---
  let wide, across, along, cam, roof, low // room for the hint above the highest path, and for the answer below
  const at = n => wide ? [n.row*along,(n.lane+.5)*across] : [(n.lane+.5)*across,-n.row*along]
  const seen = n => n.row<=view.to && (n.row>=view.row || board.been.includes(board.nodes.indexOf(n)))
  // The camera shows these rooms as large as they fit. most: how far it may come closer
  function frame(list, most) {
    const w = road.clientWidth, h = road.clientHeight-low, spots = list.map(at), xs = spots.map(p => p[0]), ys = spots.map(p => p[1])
    const [l,r,o,u] = [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)], s = Math.min(most,(w-108)/Math.max(1,r-l),(h-roof-84)/Math.max(1,u-o),w/(r-l+88),(h-roof)/(u-o+88)) // 88: a large room fits in as well
    return {x:w/2-s*(l+r)/2,y:(h+roof)/2-s*(o+u)/2,s}
  }
  const here = board.nodes[board.at], path = [...ahead].map(i => board.nodes[i]).concat(here ?? [])
  const rest = () => frame(path,1.6)
  // The camera never looks past the ends of the paths, so no half of the screen stays empty
  function hold({x, y, s}) {
    const spots = path.map(at), xs = spots.map(p => p[0]*s), ys = spots.map(p => p[1]*s), edge = Math.max(54,44*s)
    const stop = (v, list, from, to) => { const least = to-Math.max(...list), most = from-Math.min(...list); return least<most ? clamp(v,least,most) : v }
    return {x:stop(x,xs,edge,road.clientWidth-edge),y:stop(y,ys,roof+edge,road.clientHeight-low-edge),s}
  }
  const css = c => `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px) scale(${c.s.toFixed(3)})`
  const stand = ([x,y]) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
  function build() {
    low = Math.max(road.clientHeight<430 ? 64 : 92,foot.childElementCount ? foot.offsetHeight+22 : 0)
    const w = road.clientWidth, h = road.clientHeight-low
    wide = w>h*1.1 && w>620
    roof = h>420 && matchMedia('(hover:hover)').matches ? 74 : 0
    // The paths fill the whole screen. On a large one the rooms are larger as well.
    const steps = clamp(view.to-Math.min(...[...ahead].map(i => board.nodes[i].row),here?.row ?? 99),4,5), large = clamp(Math.min(w/1280,h/640),1,1.6)
    const [long,side] = wide ? [w-108,h-roof-84] : [h-roof-84,w-108]
    along = long/steps/large
    across = Math.min(side/(lanes-1)/large,along*(wide ? .75 : 1.7))
    const shown = board.nodes.map((n, i) => [n,i]).filter(([n]) => seen(n))
    const lines = ink => shown.flatMap(([n,i]) => n.to.filter(k => seen(board.nodes[k])).map(k => {
      const [x,y] = at(n), [u,v] = at(board.nodes[k]), step = board.been.indexOf(i), been = step>=0 && board.been[step+1]===k
      return n.row<view.row && !been ? '' : `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" data-row="${n.row+1}" ${ink ? 'data-ink' : been ? 'data-been' : i===board.at ? 'data-next' : ahead.has(i) ? '' : 'data-off'}/>`
    })).join('')
    plan.innerHTML = `<svg width="1" height="1" aria-hidden="true">${lines(true)}${lines()}</svg>${shown.map(([n,i]) => {
      const [x,y] = at(n), {icon,name} = of(n), state = i===board.at ? 'here' : open.includes(i) ? 'open' : board.been.includes(i) ? 'been' : ahead.has(i) ? 'far' : 'off'
      return `<button data-do="room" data-at="${i}" data-row="${n.row}" data-state="${state}" ${n.row<view.row ? 'tabindex="-1"' : ''} class="${strange(n) ? 'boss strange' : n.boss ? hunted(n) ? 'boss foe' : 'boss' : (wayOf[n.kind].room ? 'stop ' : '')+(tone[n.kind] ?? '')}" style="left:${x}px;top:${y}px" aria-pressed="${i===picked}" aria-label="${name}, ${t('Welle','wave')} ${(board.act-1)*rows+n.row}${state==='open' ? t(', erreichbar',', reachable') : ''}">${n.boss && !strange(n) ? figure(hunted(n) ? 'scar:'+g.nemesis.id : n.boss) : symbol(icon)}</button>`
    }).join('')}<div class="phase-walker" ${here ? '' : 'hidden'}>${figure('hero:'+g.kit.id)}</div>`
    if (here) plan.lastChild.style.transform = stand(at(here))
    cam = rest()
    plan.style.transform = css(cam)
  }
  // A new part of the map: the camera starts close to where you are, swings over to the next bosses and
  // then shows the way there. After a single room it comes over from the room before.
  function fly() {
    if (still) return
    const fresh = view.row===view.from, before = board.nodes[board.been.at(-2)], bosses = board.nodes.filter(n => n.row===view.to)
    const stops = fresh ? [[hold(frame([here ?? {row:1.3,lane:(lanes-1)/2}],cam.s*1.45)),0],[hold(frame(bosses,cam.s*1.35)),.56],[cam,1]] : [[frame([before ?? here],cam.s),0],[cam,1]]
    flight = plan.animate(stops.map(([c,offset]) => ({transform:css(c),offset,easing:glide})),{duration:fresh ? 3800 : 1600,fill:'backwards'})
    root.firstChild.toggleAttribute('data-flight',fresh)
    if (fresh) for (const o of plan.querySelectorAll('[data-row]')) { // the rooms appear when the camera comes by
      const row = Number(o.dataset.row)
      if (row>view.from) o.animate([{opacity:0},{opacity:1}],{duration:520,delay:(here ? 150 : 0)+(row-view.from-1)*250+(o.tagName==='line' ? 260 : 0),easing:'ease-out',fill:'backwards'})
    }
    const over = () => { flight = null; root.firstChild?.removeAttribute('data-flight') }
    flight.finished.then(over,over)
  }
  function land() { // straight to the end, for everyone who is in a hurry
    for (const a of root.firstChild.getAnimations({subtree:true})) if (a.effect.getTiming().iterations===1) a.finish()
  }

  // --- What is this? A short answer above the room ---
  function tell(b) {
    const n = b && !flight && board.nodes[Number(b.dataset.at)]
    if (!n) mute = null
    if (close===(n || null) || n && n===mute) return
    close = n || null
    hint.toggleAttribute('data-on',!!n)
    if (!n) return
    const {list,text,twist} = facts(n), more = text || list.join(', ')
    hint.innerHTML = `<b>${twist ? t(twist.de,twist.en) : of(n).name}</b>${more ? `<span>${more}</span>` : ''}`
    const [x,y] = at(n), size = (n.boss ? 30 : 22)*cam.s+13, px = cam.x+x*cam.s, py = cam.y+y*cam.s, half = hint.offsetWidth/2+10
    const top = py-size-hint.offsetHeight, up = top>4
    hint.style.transform = `translate(${Math.round(Math.max(half,Math.min(road.clientWidth-half,px))-half+10)}px,${Math.round(up ? top : Math.min(py+size,road.clientHeight-hint.offsetHeight-4))}px)`
  }
  const room = e => e.target.closest?.('[data-do=room]')
  plan.onpointerover = e => { if (e.pointerType!=='touch') tell(room(e)) }
  plan.onpointerout = e => { if (e.pointerType!=='touch' && !plan.contains(e.relatedTarget)) tell(null) }
  plan.addEventListener('focusin',e => { if (e.target.matches(':focus-visible')) tell(room(e)) })
  plan.addEventListener('focusout',() => tell(null))
  road.onscroll = () => { road.scrollTop = road.scrollLeft = 0 } // only the camera moves

  function choose(i) {
    picked = i
    tell(null)
    mute = board.nodes[i] // the card below says more now
    for (const b of plan.querySelectorAll('button')) b.setAttribute('aria-pressed',Number(b.dataset.at)===i)
    const first = !foot.childElementCount
    foot.innerHTML = detail()
    if (first && !still) foot.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'})
    if (foot.offsetHeight+22<=low) return
    low = foot.offsetHeight+22
    const from = css(cam) // the card is high on a small screen: the camera makes room for it
    cam = rest()
    plan.style.transform = css(cam)
    if (!still) plan.animate([{transform:from},{transform:css(cam)}],{duration:420,easing:glide})
  }
  // You walk to the room, and the camera comes along until you are there. A tap ends it at once.
  function enter() {
    if (trip) return
    const to = board.nodes[picked], [x,y] = at(to), [u,v] = here ? at(here) : wide ? [x-along*.8,y] : [x,y+along*.8]
    const arrive = () => {
      if (!plan.isConnected) return
      if (root.inert) { // paused on the way: you stand where you were
        for (const a of moves) a.cancel()
        root.firstChild.removeAttribute('data-trip')
        walker.hidden = !here
        trip = null
        return
      }
      root.onclick = root.onpointerdown = null
      g.go(picked)
      done()
    }
    sound('skill')
    if (still) return arrive()
    tell(null)
    if (flight) land()
    const walker = plan.lastChild, s = Math.max(cam.s*1.5,1.7), w = road.clientWidth, h = road.clientHeight, time = 900
    const near = {x:w/2-x*s,y:h/2-y*s,s}, hop = 5
    walker.hidden = false
    root.firstChild.setAttribute('data-trip','')
    const moves = [walker.animate([{transform:stand([u,v])},{transform:stand([x,y])}],{duration:time,easing:'cubic-bezier(.4,.1,.5,1)',fill:'forwards'}),
      walker.firstChild.animate(Array.from({length:hop*2+1},(_, i) => ({transform:i%2 ? `translateY(-7px) rotate(${i%4>2 ? -5 : 5}deg)` : 'none'})),{duration:time,easing:'linear'}),
      foot.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px)'}],{duration:220,easing:'ease-in',fill:'forwards'}),
      trip = plan.animate([{transform:css(cam),opacity:1},{opacity:1,offset:.86},{transform:css(near),opacity:0}],{duration:time+240,easing:'cubic-bezier(.5,0,.3,1)',fill:'forwards'})]
    trip.finished.then(arrive,() => {})
  }
  let hurry = false
  root.onpointerdown = () => { if (trip) return trip.finish(); hurry = root.firstChild.hasAttribute('data-flight'); if (hurry) land() }
  root.onclick = e => {
    if (trip) return trip.finish()
    if (hurry) { hurry = false; return } // this tap only ended the long flight
    const b = e.target.closest('button')
    if (!b) return
    if (flight) land() // with the keyboard
    if (b.dataset.do==='enter') return enter()
    const i = Number(b.dataset.at)
    if (i===picked && open.includes(i)) return enter() // a second tap goes there
    choose(i)
  }
  build()
  find('h2').focus({preventScroll:true})
  fly()
  return () => { if (!plan.isConnected || trip) return; if (flight) land(); tell(null); build() } // after the window has changed
}

// --- A stop -----------------------------------------------------------------------------------------------

export function parlour(root, g, {t, sound, done, talk, rooms}) {
  const r = rooms.roomOf(g.room.id), {options,pick,leaveRoom} = rooms
  function show() {
    const {said,did} = g.room
    root.innerHTML = `<div class="phase-room"><div class="phase-sign">${symbol(g.way?.icon)}</div>
      <h2 id="phase-title" tabindex="-1">${t(r.de,r.en)}</h2>
      <p role="status">${said ? talk.say(t(...said)) : t(r.text.de,r.text.en)}</p>
      <div class="phase-choices">${said && !did ? '' : options(g).map((o, at) => `<button data-do="choose" data-at="${at}" ${o.off ? 'disabled' : ''}>${o.item ? image(o.item) : ''}<span>${talk.say(t(o.de,o.en))}</span></button>`).join('')}${said ? `<button data-do="leave" class="phase-start">${t('Weiter','Continue')} →</button>` : ''}</div></div>`
    root.querySelector('h2').focus({preventScroll:true})
    root.scrollTop = 0
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    if (b.dataset.do==='leave') { root.onclick = null; leaveRoom(g); return done() }
    if (!pick(g,Number(b.dataset.at))) return
    sound('prize')
    show()
  }
  show()
}
