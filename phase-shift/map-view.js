// The map you choose your way on. What is on it comes from map.js.
import { figure } from './figures.js'
import { kinds } from './foes.js'
import { choices, lanes, rows } from './map.js'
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

export function chart(root, g, {t, number, sound, done}) {
  let picked = -1
  const {board} = g, open = choices(g)
  const of = n => n.boss ? {icon:'skull',name:t('Boss: ','Boss: ')+t(kinds[n.boss].de,kinds[n.boss].en)} : {icon:wayOf[n.kind].icon,name:t(wayOf[n.kind].de,wayOf[n.kind].en)}
  function detail() {
    const n = board.nodes[picked]
    if (!n) return `<p>${t('Tippe auf einen leuchtenden Raum.','Tap a glowing room.')}</p>`
    const w = wayOf[n.kind], twist = twistOf[n.twist], list = [...w ? changes(w.m,t) : [],...twist ? changes(twist.m,t) : []]
    const text = twist ? `<b>${t(twist.de,twist.en)}.</b> ${t(twist.text.de,twist.text.en)}` : w ? t(w.text.de,w.text.en) : t('Danach kommt der Shop.','The shop comes next.')
    return `<div><h3>${of(n).name}</h3>${text ? `<p>${text}</p>` : ''}${list.length ? `<p class="phase-values">${list.join(', ')}</p>` : ''}</div>
      ${open.includes(picked) ? `<button data-do="enter" class="phase-start">${t('Betreten','Enter')} →</button>` : ''}`
  }
  function show(focus) {
    const wide = root.clientWidth>root.clientHeight*1.1 && root.clientWidth>620
    const at = n => { const along = (n.row-.5)/rows*100, across = (n.lane+.5)/lanes*100; return wide ? [along,across] : [across,100-along] }
    const path = board.nodes.flatMap((n, i) => n.to.map(k => { const [x,y] = at(n), [u,v] = at(board.nodes[k]), step = board.been.indexOf(i); return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" ${step>=0 && board.been[step+1]===k ? 'data-been' : i===board.at || board.at<0 ? 'data-next' : ''}/>` })).join('')
    const old = root.querySelector('.phase-road'), kept = old && [old.scrollLeft,old.scrollTop]
    root.innerHTML = `<div class="phase-chart" ${wide ? 'data-wide' : ''}>
      <header><h2 id="phase-title" tabindex="-1">${t('Karte','Map')} ${board.act} ${t('von','of')} 5</h2><span>${t('Health','Health')} <b>${number(g.hero.hp)}</b> / ${number(g.hero.max)}</span><span><b>${number(g.purse)}</b> ${t('Punkte','points')}</span><span class="phase-cores"><b>${number(g.cores)}</b> ${t('Kerne','cores')}</span></header>
      <div class="phase-road"><div class="phase-plan"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${path}</svg>
        ${board.nodes.map((n, i) => { const [x,y] = at(n), {icon,name} = of(n), state = i===board.at ? 'here' : open.includes(i) ? 'open' : board.been.includes(i) ? 'been' : n.row<=(board.nodes[board.at]?.row ?? 0) ? 'past' : 'far'
          return `<button data-do="room" data-at="${i}" data-state="${state}" class="${n.boss ? 'boss' : (wayOf[n.kind].room ? 'stop ' : '')+(tone[n.kind] ?? '')}" style="left:${x}%;top:${y}%" aria-pressed="${i===picked}" aria-label="${name}, ${t('Welle','wave')} ${(board.act-1)*rows+n.row}${state==='open' ? t(', erreichbar',', reachable') : ''}">${n.boss ? figure(n.boss) : symbol(icon)}</button>` }).join('')}
      </div></div>
      <footer>${detail()}</footer></div>`
    const road = root.querySelector('.phase-road')
    if (kept) { road.scrollLeft = kept[0]; road.scrollTop = kept[1] }
    else {
      const o = root.querySelector('[data-state=open]')
      road.scrollLeft = o.offsetLeft-road.clientWidth*.3
      road.scrollTop = o.offsetTop-road.clientHeight*.7
    }
    ;(focus>=0 ? root.querySelector(`[data-at="${focus}"]`) : root.querySelector('h2')).focus({preventScroll:true})
  }
  function enter() {
    root.onclick = null
    sound('skill')
    g.go(picked)
    done()
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.do==='enter') return enter()
    const i = Number(b.dataset.at)
    if (i===picked && open.includes(i)) return enter() // a second tap goes there
    picked = i
    show(i)
  }
  show()
  return () => { if (root.querySelector('.phase-chart')) show(picked) } // after the window has changed
}

// --- A stop -----------------------------------------------------------------------------------------------

export function parlour(root, g, {t, sound, done, talk, rooms}) {
  const r = rooms.roomOf(g.room.id), {options,pick,leaveRoom} = rooms
  function show() {
    const {said} = g.room
    root.innerHTML = `<div class="phase-room"><div class="phase-sign">${symbol(g.way?.icon)}</div>
      <h2 id="phase-title" tabindex="-1">${t(r.de,r.en)}</h2>
      <p role="status">${said ? talk.say(t(...said)) : t(r.text.de,r.text.en)}</p>
      <div class="phase-choices">${said ? `<button data-do="leave" class="phase-start">${t('Weiter','Continue')} →</button>`
        : options(g).map((o, at) => `<button data-do="choose" data-at="${at}" ${o.off ? 'disabled' : ''}>${o.item ? image(o.item) : ''}<span>${talk.say(t(o.de,o.en))}</span></button>`).join('')}</div></div>`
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
