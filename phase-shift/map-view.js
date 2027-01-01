// The map you choose your way on. What is on it comes from map.js.
import { board } from './board.js'
import { figure } from './figures.js'
import { kinds } from './foes.js'
import { bossOf, choices, lanes, rows, sight, uninvited } from './map.js'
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

const glide = 'cubic-bezier(.6,0,.2,1)', base = 60 // the walker is drawn for so many pixels in one unit of the board
const css = ([x,y,s]) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`
export function chart(root, g, {t, number, sound, done}) {
  let picked = -1, told = null, flight = null, trip = null // the room the bar is about, the camera on its way, you on your way
  const all = g.board, nodes = all.nodes, open = choices(g), view = sight(all), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const ahead = new Set(open) // every room you can still reach before the next shop
  for (const i of ahead) if (nodes[i].row<view.to) for (const k of nodes[i].to) ahead.add(k)
  const strange = n => uninvited(g,n), hunted = n => !strange(n) && !!n.nemesis && !!g.nemesis // the boss that has defeated you once
  const of = n => strange(n) ? {icon:'ask',name:t('Unbekannt','Unknown')} : n.boss ? {icon:'skull',name:(hunted(n) ? t('Erzfeind: ','Nemesis: ') : 'Boss: ')+t(kinds[bossOf(g,n)].de,kinds[bossOf(g,n)].en)} : {icon:wayOf[n.kind].icon,name:t(wayOf[n.kind].de,wayOf[n.kind].en)}
  function facts(n) {
    if (strange(n)) return {list:[],text:t('Dieser Ort war vorher nicht da.','This place was not here before.')}
    if (hunted(n)) return {list:[],text:t('Stärker als beim letzten Mal. ','Stronger than last time. ')+(n.row===rows ? t('Der Sieg bringt 30 Kerne.','Victory brings 30 cores.') : t('Der Sieg bringt 12 Kerne und eins von drei prismatischen Items.','Victory brings 12 cores and one of three prismatic items.'))}
    const w = wayOf[n.kind], twist = twistOf[n.twist]
    return {twist,list:[...w ? changes(w.m,t) : [],...twist ? changes(twist.m,t) : []],text:twist ? t(twist.text.de,twist.text.en) : w ? t(w.text.de,w.text.en) : t('Danach kommt der Shop.','The shop comes next.')}
  }
  const place = placeOf(all.act*rows)
  root.innerHTML = `<div class="phase-scene phase-chart" style="--glow:${place.glow};--edge:${place.edge}">
    <header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t(place.de,place.en)}<small>${t('Karte','Map')} ${all.act} ${t('von','of')} 5</small></h2><div class="phase-have"><span><b>${number(g.hero.hp)}</b> ${t('von','of')} ${number(g.hero.max)} Health</span><b>${number(g.purse)} ${t('Punkte','points')}</b><b class="phase-cores">${number(g.cores)} ${t('Kerne','cores')}</b></div></header>
    <div class="phase-road"><div class="phase-plan"></div><div class="phase-dark"></div></div>
    <footer class="phase-lower"><section class="phase-answer" role="status"></section><button data-do="enter" class="phase-go" hidden>${t('Betreten','Enter')}</button></footer></div>`
  const find = s => root.querySelector(s), road = find('.phase-road'), plan = find('.phase-plan'), words = find('.phase-answer'), go = find('.phase-go')
  const here = nodes[all.at], start = here ?? {row:view.from,lane:(lanes-1)/2,first:true} // the first way begins in the middle
  const seen = n => n.row>=view.from && n.row<=view.to

  // --- The board. Everything on it is in pixels, so that the camera can move over it. ---
  let table, wide, high
  const ground = n => table.place(n.row-view.from,n.lane), spot = (n, y = 0) => { const [x,z] = ground(n); return table.spot(x,y,z) }
  const stand = ([x,y,k]) => css([x,y,k/base]), big = n => n.boss || n.first
  // The camera comes closer to a room, but never looks past the edge of the picture
  const near = (n, s) => { const [x,y] = spot(n); return [Math.min(0,Math.max(wide*(1-s),wide/2-x*s)),Math.min(0,Math.max(high*(1-s),high/2-y*s)),s] }
  // The ground, the ways and the plates as a drawing. In the 3D version real ones stand there, it only reads where.
  function draw(list) {
    const point = (x, z) => table.spot(x,0,z).slice(0,2).map(v => v.toFixed(1)).join(' '), [a,b] = table.half
    const flat = (q, r) => `M${point(-q,-r)}L${point(q,-r)}L${point(q,r)}L${point(-q,r)}z`, lines = []
    for (let x = 2-a; x<a; x += 2) lines.push(`M${point(x,-b)}L${point(x,b)}`)
    for (let z = 2-b; z<b; z += 2) lines.push(`M${point(-a,z)}L${point(a,z)}`)
    const ways = list.flatMap(([n,i]) => (n.first ? nodes.flatMap((o, k) => o.row===n.row+1 ? [k] : []) : n.to).filter(k => seen(nodes[k])).map(k => {
      const o = nodes[k], step = n.first ? -1 : all.been.indexOf(i), been = n.first ? all.been[0]===k : step>=0 && all.been[step+1]===k, from = n.first ? -1 : i
      if (n.row<view.row && !been) return '' // a way you did not take
      const [x,z] = ground(n), [u,w] = ground(o), long = Math.hypot(u-x,w-z), e = (u-x)/long, f = (w-z)/long, p = big(n) ? 1.4 : 1.15, q = long-(big(o) ? 1.4 : 1.15)
      const ends = [x+e*p,z+f*p,x+e*q,z+f*q], [x1,y1,k1] = table.spot(ends[0],0,ends[1]), [x2,y2,k2] = table.spot(ends[2],0,ends[3]), thick = (k1+k2)/2
      const look = been ? 'been' : from===all.at ? 'next' : ahead.has(i) ? 'far' : 'off', same = `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" data-row="${o.row}"`
      return `<line ${same} data-ink stroke-width="${(thick*.34).toFixed(1)}"/><line ${same} data-road="${ends.map(v => v.toFixed(2)).join()}" data-look="${look}" data-to="${k}" stroke-width="${(thick*.18).toFixed(1)}"/>`
    })).join('')
    const plates = list.map(([n,i]) => { const [x,y,k] = spot(n), r = (big(n) ? 1.08 : .84)*k, ring = (q, c) => `<ellipse cx="${x.toFixed(1)}" cy="${(y-.14*k).toFixed(1)}" rx="${(r*q).toFixed(1)}" ry="${(r*q*.68).toFixed(1)}" class="${c}"/>`
      return `<g data-row="${n.row}" data-look="${lookOf(n,i)}" ${n.boss ? 'data-boss' : ''} ${strange(n) ? 'data-strange' : ''}><ellipse cx="${x.toFixed(1)}" cy="${(y+.08*k).toFixed(1)}" rx="${(r*1.1).toFixed(1)}" ry="${(r*.78).toFixed(1)}"/>${ring(1,'a')}${ring(.86,'b')}${ring(.68,'c')}</g>` }).join('')
    return `<svg width="1" height="1" aria-hidden="true"><path d="${flat(a+.3,b+.3)}" class="rim"/><path d="${flat(a,b)}" class="floor"/><path d="${lines.join('')}" class="tiles"/>${ways}${plates}</svg>`
  }
  const lookOf = (n, i) => n===start ? 'here' : open.includes(i) ? 'open' : n.first || all.been.includes(i) ? 'been' : ahead.has(i) ? 'far' : 'off'
  function build() {
    wide = road.clientWidth
    high = road.clientHeight
    table = board(wide,high,root.clientHeight>root.clientWidth)
    const list = nodes.map((n, i) => [n,i]).filter(([n]) => seen(n))
    if (!view.from) list.unshift([here ? {row:0,lane:(lanes-1)/2,first:true} : start,-1])
    plan.innerHTML = draw(list)+list.map(([n,i]) => {
      const [x,y,k] = spot(n,.25), {icon,name} = n.first ? {} : of(n), look = lookOf(n,i), size = (big(n) ? 2.1 : 1.7)*k, where = ground(n).map(v => v.toFixed(2)).join()
      const who = n.boss && !strange(n) && n!==start ? hunted(n) ? 'scar:'+g.nemesis.id : bossOf(g,n) : ''
      const kind = n.first ? '' : strange(n) ? 'boss strange' : n.boss ? hunted(n) ? 'boss foe' : 'boss' : tone[n.kind] ?? ''
      const more = `data-spot="${where}" data-row="${n.row}" data-look="${look}" ${big(n) ? 'data-big' : ''} ${who ? `data-who="${who}"` : icon && n!==start ? `data-icon="${icon}"` : ''} class="${kind}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${size.toFixed(1)}px;height:${(size*.8).toFixed(1)}px;margin:${(-size*.4).toFixed(1)}px ${(-size/2).toFixed(1)}px"`
      return n.first ? `<i ${more}></i>` : `<button data-do="room" data-at="${i}" ${more} aria-pressed="${i===picked}" aria-label="${name}, ${t('Welle','wave')} ${(all.act-1)*rows+n.row}${look==='open' ? t(', erreichbar',', reachable') : ''}">${n===start ? '' : who ? figure(who) : symbol(icon)}</button>`
    }).join('')+`<div class="phase-walker" data-hero="${g.kit.id}">${figure('hero:'+g.kit.id)}</div>`
    plan.lastChild.style.transform = stand(spot(start))
    plan.style.transform = css([0,0,1])
    mark()
  }
  // A new part of the map: the camera starts close to you, swings over to the next bosses and then shows the whole way.
  // After a single room it only steps back a little.
  function fly() {
    if (still) return
    const fresh = view.row===view.from, bosses = nodes.filter(n => n.row===view.to), last = bosses[bosses.length>>1]
    const stops = fresh ? [[near(start,1.55),0],[near(last,1.45),.56],[[0,0,1],1]] : [[near(start,1.25),0],[[0,0,1],1]]
    flight = plan.animate(stops.map(([c,offset]) => ({transform:css(c),offset,easing:glide})),{duration:fresh ? 3800 : 1600,fill:'backwards'})
    root.firstChild.toggleAttribute('data-flight',fresh)
    if (fresh) for (const o of plan.querySelectorAll('[data-row]')) { // the rooms appear when the camera comes by
      const row = Number(o.dataset.row)
      if (row>view.from) o.animate([{opacity:0},{opacity:1}],{duration:520,delay:150+(row-view.from-1)*250+(o.tagName==='line' ? 0 : 260),easing:'ease-out',fill:'backwards'})
    }
    const over = () => { flight = null; root.firstChild?.removeAttribute('data-flight') }
    flight.finished.then(over,over)
  }
  function land() { // straight to the end, for everyone who is in a hurry
    for (const a of root.firstChild.getAnimations({subtree:true})) if (a.effect.getTiming().iterations===1) a.finish()
  }

  // --- What is this? The answer stands in the bar below: the room under the mouse, or else the one you have chosen ---
  function tell(i) {
    if (told===i) return
    told = i
    for (const b of plan.querySelectorAll('button')) b.toggleAttribute('data-told',Number(b.dataset.at)===i)
    const n = nodes[i]
    if (!n) words.innerHTML = `<p>${t('Wähle deinen nächsten Raum','Choose your next room')}</p>`
    else {
      const {twist,list,text} = facts(n)
      words.innerHTML = `<h3>${of(n).name}</h3>${text ? `<p>${twist ? `<b>${t(twist.de,twist.en)}.</b> ` : ''}${text}</p>` : ''}${list.length ? `<p class="phase-values">${list.join(', ')}</p>` : ''}`
    }
    if (!trip && !flight && Math.abs(road.clientHeight-high)>1) build() // on a small screen a long answer needs more room
  }
  function mark() {
    for (const b of plan.querySelectorAll('button')) b.setAttribute('aria-pressed',Number(b.dataset.at)===picked)
    for (const l of plan.querySelectorAll('[data-look=next]')) l.toggleAttribute('data-on',Number(l.dataset.to)===picked)
  }
  const room = e => { const b = e.target.closest?.('[data-do=room]'); return b ? Number(b.dataset.at) : picked }
  plan.onpointerover = e => { if (e.pointerType!=='touch' && !trip) tell(room(e)) }
  plan.onpointerout = e => { if (e.pointerType!=='touch' && !trip && !plan.contains(e.relatedTarget)) tell(picked) }
  plan.addEventListener('focusin',e => { if (e.target.matches(':focus-visible')) tell(room(e)) })
  plan.addEventListener('focusout',() => { if (plan.isConnected) tell(picked) })
  road.onscroll = () => { road.scrollTop = road.scrollLeft = 0 } // only the camera moves

  function choose(i) {
    picked = i
    go.hidden = !open.includes(i)
    mark()
    tell(i)
  }
  // You walk to the room, the camera comes along, and then it gets dark. A tap ends it at once.
  function enter() {
    if (trip) return
    const to = nodes[picked], from = spot(start), end = spot(to)
    const arrive = () => {
      if (!plan.isConnected) return
      if (root.inert) { // paused on the way: you stand where you were
        for (const a of moves) a.cancel()
        root.firstChild.removeAttribute('data-trip')
        trip = null
        return
      }
      root.onclick = root.onpointerdown = null
      g.go(picked)
      done()
    }
    sound('skill')
    if (still) return arrive()
    if (flight) land()
    tell(picked)
    const walker = plan.lastChild, time = 1100, hop = 5
    root.firstChild.setAttribute('data-trip','')
    const moves = [walker.animate([{transform:stand(from)},{transform:stand(end)}],{duration:time,easing:'cubic-bezier(.4,.1,.5,1)',fill:'forwards'}),
      walker.firstChild.animate(Array.from({length:hop*2+1},(_, i) => ({transform:i%2 ? `translateY(-7px) rotate(${i%4>2 ? -5 : 5}deg)` : 'none'})),{duration:time,easing:'linear'}),
      find('.phase-dark').animate([{opacity:0},{opacity:0,offset:.7},{opacity:1}],{duration:time+240,easing:'linear',fill:'forwards'}),
      trip = plan.animate([{transform:css([0,0,1])},{transform:css(near(to,1.7))}],{duration:time+240,easing:'cubic-bezier(.5,0,.3,1)',fill:'forwards'})]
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
  tell(-1)
  build()
  find('h2').focus({preventScroll:true})
  fly()
  return () => { if (!plan.isConnected || trip) return; if (flight) land(); build() } // after the window has changed
}

// --- A stop -----------------------------------------------------------------------------------------------

export function parlour(root, g, {t, sound, done, talk, rooms}) {
  const r = rooms.roomOf(g.room.id), place = placeOf(g.wave), {options,pick,leaveRoom} = rooms
  function show() {
    const {said,did} = g.room
    root.innerHTML = `<div class="phase-scene phase-halted" style="--glow:${place.glow};--edge:${place.edge}">
      <header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t(r.de,r.en)}</h2></header>
      <div class="phase-stop"><p role="status">${said ? talk.say(t(...said)) : t(r.text.de,r.text.en)}</p>
        ${said && !did ? '' : `<div class="phase-choices">${options(g).map((o, at) => `<button data-do="choose" data-at="${at}" ${o.off ? 'disabled' : ''}>${o.item ? image(o.item) : ''}<span>${talk.say(t(o.de,o.en))}</span></button>`).join('')}</div>`}</div>
      <footer class="phase-lower">${said ? `<button data-do="leave" class="phase-go">${t('Weiter','Continue')}</button>` : ''}</footer></div>`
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
