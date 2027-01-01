// How the shop and the choice of one out of three look. What can happen in there is in shop.js.
import { formOf, offers } from './awake.js'
import { bolts, boltsOf, bonds, tints } from './bolts.js'
import { chances, inside } from './combos.js'
import { play, stage } from './demo.js'
import { figure } from './figures.js'
import { ink } from './ink.js'
import { byId, items, val } from './items.js'
import { placeOf } from './places.js'
import { scaling } from './scales.js'
import { block, buy, canSwap, canUpgrade, canWake, choose, cost, drink, drunk, full, has, leave, again, openPrize, openShop, places, roll, rollPrice, sell, sellPrice, shardPrice, skip, swap, take, top, trying, undo, upgrade, upgradePrice, wake, wakePrice } from './shop.js'
import { think } from './tip.js'
import { image, picture, sheet, shot, speaker, symbol, yields } from './view.js'

// What an item has collected in this run
const collected = {
  riesenherz:(n, b) => ({hp:val(b)*n}),wurzelwerk:(n, b) => ({hp:val(b)*n}),jahresring:(n, b) => ({hp:val(b)*n,ap:val(b,1)*n}),ehrgeiz:(n, b) => ({ad:val(b)*n}),
  jagdguertel:(n, b) => ({hp:val(b)*n}),'weisse-weste':(n, b) => ({ap:val(b)*n}),tintenfass:(n, b) => ({ap:val(b)*n}),schneekugel:(n, b) => ({dmg:val(b)*n}),
  allesfresser:(n, b) => ({dmg:val(b)*n}),'krone-ohne-kratzer':(n, b) => ({all:val(b,1)*n}),zockerhand:n => ({pot:Math.round(n)})
}
const souls = {fire:['Feuer','fire'],wind:['Wind','wind'],rock:['Fels','rock'],water:['Wasser','water']}

// How far an item is that waits for something
export const standOf = (b, {t, number}) => { const [now,goal] = byId[b.id].count?.(b) ?? []; return goal ? `${t('Stand','So far')}: ${number(now)}\u00a0/\u00a0${number(goal)}` : '' }

const star = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4l3.7 7.9 8.6 1.1-6.3 6 1.6 8.6-7.6-4.2-7.6 4.2 1.6-8.6-6.3-6 8.6-1.1z" fill="#ffd36b" stroke="${ink}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/><path d="M16 4l3.7 7.9 8.6 1.1-6.3 6 1.6 8.6-7.6-4.2z" fill="#eda93a"/></svg>`

// root: the empty element for it · leave: called when the next wave is about to start
export function shelves(root, g, {t, number, sound, done}) {
  let waking = false, picked = -1, note = '', wanted = '', fresh = [], shown = -1, high = 0 // shown: the card whose values are compared
  const narrow = matchMedia('(max-width:999px)')
  const tall = [] // a sold card keeps its height, so nothing below it moves
  const {name,say,plus,pieces,about,title,tale} = speaker(t,number)
  const button = (what, at, inner, {off = false, more = ''} = {}) => `<button data-do="${what}" ${at===undefined ? '' : `data-at="${at}"`} ${off ? 'disabled' : ''} ${more}>${inner}</button>`
  const points = n => `${number(n)} ${t('Punkte','points')}`

  // --- One of three -------------------------------------------------------------------------------------

  function prize() {
    match(g.prize)
    const chosen = g.prize[picked]
    return `<div class="phase-scene phase-prize">
      <header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t('Wähle eins','Choose one')}${g.wave ? '' : `<small>${t('Zum Start geschenkt','A gift to start with')}</small>`}</h2></header>
      <div class="phase-deck">${g.prize.map((id, at) => { const i = byId[id]
        return `<article class="${i.k}" ${at===picked ? 'data-on' : ''}><span class="phase-shot">${image(id)}${bolts(g,id,luck(id).full)}</span><div><h3>${name(id)}</h3><p class="phase-values">${pieces(i.s)}</p></div><p>${about(i)}</p>${fits(id)}${button('take',at,t('Nehmen','Take'),{more:`class="phase-go" aria-label="${name(id)}: ${t('Nehmen','Take')}" aria-pressed="${at===picked}"`})}</article>` }).join('')}</div>
      <footer class="phase-lower"><dl class="phase-change" aria-live="polite"></dl>
      ${chosen && full(g,chosen) ? `<div class="phase-give"><p>${t('Alle Plätze sind voll. Welches Item gibst du dafür ab?','All places are taken. Which item do you give away for it?')}</p>
        <div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${g.bag.map((b, at) => button('give',at,`${shot(b)}${boltsOf(g,b)}<small>+${number(sellPrice(b,g))}</small>`,{more:`class="${byId[b.id].k}" aria-label="${title(b)}, ${points(sellPrice(b,g))}"`})).join('')}</div>${button('skip',undefined,t('Alles behalten','Keep everything'),{more:'class="phase-edge"'})}</div>` : ''}</footer>
    </div>`
  }

  // --- Shop ---------------------------------------------------------------------------------------------

  // Shows that a card belongs to something you carry. Your item gets a frame in the same colour.
  let tint = () => '', ties = new Map()
  const luck = id => { const {use} = cost(g,id); return chances(g.bag.filter((_, n) => !use.includes(n)),id) } // parts it is made of are gone then
  function match(cards) {
    const all = [...new Set(cards.flatMap(id => luck(id).full))]
    tint = tints(g,all)
    ties = new Map()
    for (const c of all) for (const id of c.need) if (!ties.has(id)) ties.set(id,tint(c))
  }
  function fits(id) {
    const {full,part} = luck(id), list = full.length ? full.slice(0,2) : part.slice(0,1)
    return list.map(c => { const own = c.need.filter(n => n!==id && has(g,n))
      return `<p class="phase-fits" ${full.length ? `style="--tie:${tint(c)}"` : ''}><b>${full.length ? t('Kombo mit','Combo with') : t('Kombo, 2 von 3:','Combo, 2 of 3:')}</b> ${own.map(n => `<img src="${picture(n)}" width="224" height="224" decoding="sync" alt="${name(n)}" title="${name(n)}">`).join('')}</p>` }).join('')
  }

  const why = {boot:t('Du trägst schon Schuhe','You already wear boots'),keys:t('Alle fünf Tasten sind belegt','All five keys are taken'),full:t('Kein Platz frei','No free place')}
  const below = (id, own) => byId[id].b.map(x => { const n = own.indexOf(x); if (n<0) return below(x,own); own.splice(n,1); return `<img src="${picture(x)}" width="224" height="224" decoding="sync" alt="${name(x)}${t(', hast du schon',', you own it')}" title="${name(x)}" data-on>` }).join('')
  function card(c, at) {
    if (c.sold) return `<article class="sold" style="min-height:${tall[at] ?? 0}px"><p>${t('Gekauft','Bought')}</p></article>`
    const i = byId[c.id], {price,use} = cost(g,c.id,c.free), no = block(g,c.id,c.free), own = use.map(n => g.bag[n].id), gift = {id:c.id,up:c.up || 0}
    // What it is made of, a gift needs nothing. Of a part that you do not have yet, the pieces for it that you do have come right after it.
    const parts = c.free ? '' : i.b.map(id => { const n = own.indexOf(id); if (n>=0) own.splice(n,1); return `<img src="${picture(id)}" width="224" height="224" decoding="sync" alt="${name(id)}${n>=0 ? t(', hast du schon',', you own it') : ''}" title="${name(id)}" ${n>=0 ? 'data-on' : ''}>`+(n>=0 ? '' : below(id,own)) }).join('')
    const text = about(i,gift) || (i.k==='teil' ? t('Teil für größere Items.','Part of bigger items.') : '')
    return `<article class="${i.k}"><span class="phase-shot">${image(c.id)}${bolts(g,c.id,luck(c.id).full)}</span><div><h3>${name(c.id)}${c.up ? ` +${c.up}` : ''}</h3><p class="phase-values">${pieces(yields(gift,gift.up))}</p></div>
      <p>${text}</p>${fits(c.id)}
      <footer>${parts}${no && no!=='poor' ? `<span>${why[no]}</span>` : price<i.p ? `<s>${number(i.p)}</s>` : ''}${button('buy',at,c.free ? t('Geschenk','Gift') : number(price),{off:!!no,more:`class="phase-price" aria-label="${name(c.id)}, ${points(price)}: ${t('Kaufen','Buy')}"`})}</footer></article>`
  }
  function juice(i) {
    const over = drunk(g,i.id), price = i.id==='wertesplitter' ? g.shop.perk?.shard ? 0 : shardPrice(g) : i.p
    return button('drink',i.id,`${image(i.id)}<span><b>${name(i.id)}</b> <em>${over ? t('gekauft','bought') : number(price)}</em><small>${say(t(i.text.de,i.text.en))}</small></span>`,{off:over || price>g.purse})
  }
  // The right side: your values, or the item you have tapped
  function detail() {
    const b = g.bag[picked]
    if (!b) return `<aside><div class="phase-hero">${figure('hero:'+g.kit.id)}</div><dl>${sheet(g,t,number)}</dl></aside>`
    const i = byId[b.id], count = b => b.s ? plus(Object.fromEntries(Object.entries(b.s).map(([k,n]) => [k,n*(1+.1*(b.up || 0))]))) : b.souls ? b.souls.map(s => t(...souls[s])).join(', ') : b.n && collected[b.id] ? plus(collected[b.id](b.n,b)) : ''
    const both = inside([b]), sum = both.map(count).filter(Boolean).join(', '), stand = both.map(b => standOf(b,{t,number})).filter(Boolean).join(', ')
    const free = canSwap(g,picked), more = canUpgrade(g,picked), up = b.up || 0
    return `<aside class="phase-goods"><article class="${i.k}"><span class="phase-shot">${shot(b)}</span><div><h3>${title(b)}${b.up ? ` +${b.up}` : ''}</h3><p class="phase-values">${pieces(yields(b,up),more ? yields(b,up+1) : undefined)}</p></div>
      <div class="phase-tale"><p>${tale(b,more)}${sum ? `<em>${t('Bisher:','So far:')} ${sum}</em>` : ''}${stand ? `<em>${stand}</em>` : ''}</p>${bonds(g,b,{t,say})}</div>
      <div class="phase-acts">${canUpgrade(g,picked) ? button('upgrade',picked,`${t('Verbessern','Upgrade')} <b>${upgradePrice(g,b)} ◆</b>`,{off:upgradePrice(g,b)>g.cores,more:`aria-label="${t('Verbessern für','Upgrade for')} ${upgradePrice(g,b)} ${t('Kerne','cores')}"`}) : canWake(g,picked) ? button('rouse',undefined,t('Erwecken','Awaken')) : b.up===top ? `<small>${b.live ? t('Erwacht','Awake') : t('Höchste Stufe','Highest step')}</small>` : ''}${both.some(b => b.id==='wundertuete' && !b.rolled) ? button('again',picked,t('Werte neu würfeln','Reroll its values')) : ''}${free ? button('swap',picked,t('Gegen ein anderes tauschen','Swap for another one')) : ''}${button('sell',picked,`${t('Verkaufen für','Sell for')} ${number(sellPrice(b,g))}`)}</div></article></aside>`
  }
  // An item wakes up: three things it could do from then on, each in a small fight
  function rouse() {
    const b = g.bag[picked], place = placeOf(g.wave)
    return `<div class="phase-scene phase-prize phase-learn" style="--glow:${place.glow};--edge:${place.edge}">
      <header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t(`${title(b)} erwacht`,`${title(b)} wakes up`)}<small>${t('Einmal im Lauf','Once in a run')}${g.wide ? '' : t(', dazu ein achter Platz',', with an eighth place')}</small></h2></header>
      <div class="phase-deck">${offers(b).map(id => { const f = formOf[id]
        return `<article>${f.still ? `<span class="phase-twin">${image(b.id)}${image(b.id)}</span>` : `<canvas data-form="${id}" aria-hidden="true"></canvas>`}<h3>${t(f.de,f.en)}</h3><p>${say(t(f.text.de,f.text.en))}</p>
          ${button('wake',id,`${t('Erwecken','Awaken')} <b>${wakePrice} ◆</b>`,{off:g.cores<wakePrice,more:`class="phase-go" aria-label="${t(f.de,f.en)}: ${t(`Erwecken für ${wakePrice} Kerne`,`Awaken for ${wakePrice} cores`)}"`})}</article>` }).join('')}</div>
      <footer class="phase-lower">${button('sleep',undefined,`${symbol('undo')}${t('Zurück','Back')}`,{more:'class="phase-word"'})}</footer></div>`
  }
  // What an item would change, before you buy it. Wide: in the column with your values. Narrow: in its card.
  // On the page with one of three it has a line of its own.
  function compare(at) {
    const prize = g.state==='prize', c = prize ? undefined : g.shop.cards[at], id = prize ? g.prize[at] : c?.sold ? undefined : c?.id
    if (shown===(id ? at : -1)) return
    shown = id ? at : -1
    const next = id ? trying(g,id,prize ? [] : cost(g,id,c.free).use,c?.up) : null
    if (prize) return void (root.querySelector('.phase-change').innerHTML = next ? sheet(g,t,number,true,next) : '')
    if (narrow.matches) {
      const old = root.querySelector('.phase-change')
      if (old) old.remove()
      if (!next) return
      const list = sheet(g,t,number,true,next) || `<div><dt>${t('Ändert keine Stats','Changes no stats')}</dt></div>`
      root.querySelectorAll('.phase-store>.phase-goods>article')[at].querySelector('footer').insertAdjacentHTML('beforebegin',`<dl class="phase-change">${list}</dl>`)
      return
    }
    root.querySelector('aside').outerHTML = next ? `<aside data-try><h3>${image(id)}<span>${name(id)}</span></h3><dl>${sheet(g,t,number,false,next)}</dl></aside>` : detail()
    steady()
    grown()
    root.querySelector('.phase-grow').innerHTML = scaling(g,t,number,next)
  }
  // The box on the right only ever grows, so the page does not jump while you look at your items
  function steady() {
    const o = root.querySelector('aside')
    if (!o || narrow.matches) return
    if (high) o.style.minHeight = high+'px'
    high = o.offsetHeight
  }
  // Your figure in the shop is as big as in the fight
  function grown() {
    const hero = root.querySelector('.phase-hero svg')
    if (hero) hero.style.transform = `scale(${Math.min(1.9,Math.max(.55,g.v.size))})`
  }
  // Tells about combos that have just come together
  function news() {
    const list = g.found.splice(0)
    if (list.length) { sound('prize'); fresh = list.flatMap(c => c.need) }
    return list.map(c => ` ${t('Neue Kombo','New combo')}: ${t(c.de,c.en)}. ${say(t(c.text.de,c.text.en))}`).join('')
  }
  function shop() {
    match(g.shop.cards.filter(c => !c.sold).map(c => c.id))
    return `<div class="phase-store">
      <header><h2 id="phase-title" tabindex="-1">Shop <span>${t('nach Welle','after wave')} ${g.wave}</span></h2><strong>${points(g.purse)}</strong><span class="phase-cores"><b>${number(g.cores)}</b> ${t('Kerne','cores')}</span>
        ${button('undo',undefined,t('Zurücknehmen','Undo'),{off:!g.shop.past.length})}${button('roll',undefined,`${t('Neu würfeln','Reroll')} <b>${number(rollPrice(g))}</b>`,{off:rollPrice(g)>g.purse})}</header>
      <div class="phase-goods">${g.shop.cards.map(card).join('')}</div>
      <div class="phase-own">
        <div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${Array.from({length:places(g)},(_, at) => { const b = g.bag[at]; return b ? button('pick',at,`${shot(b)}${boltsOf(g,b)}${[b.id,b.mate?.id].filter(id => ties.has(id)).slice(0,1).map(id => `<i class="phase-tie" style="--tie:${ties.get(id)}"></i>`).join('')}${inside([b]).some(b => b.key) ? `<kbd>${inside([b]).map(b => b.key).filter(Boolean).join(' ').toUpperCase()}</kbd>` : ''}${b.up ? `<small>+${b.up}</small>` : ''}`,{more:`class="${byId[b.id].k}" aria-label="${title(b)}${b.up ? ` +${b.up}` : ''}" aria-pressed="${at===picked}"`}) : '<span></span>' }).join('')}</div>
        <p role="status" ${note ? 'data-on' : ''}>${note || (g.bag.length ? t('Tippe auf ein Item, um es zu verbessern oder zu verkaufen.','Tap an item to upgrade or sell it.') : '')}</p>
      </div>
      <div class="phase-side">
        ${detail()}
        ${g.shop.shard ? `<div class="phase-shard"><p>${t('Wähle einen Bonus für den ganzen Lauf:','Choose a bonus for the whole run:')}</p>${g.shop.shard.map((s, at) => button('choose',at,plus({[s.k]:s.n}))).join('')}</div>`
          : `<div class="phase-juices">${items.filter(i => i.k==='saft').map(juice).join('')}</div>`}
      </div>
      <section class="phase-grow" aria-label="${t('Womit deine Fähigkeiten stärker werden','What makes your abilities stronger')}">${scaling(g,t,number)}</section>
      <footer class="phase-next">${button('next',undefined,`${t('Weiter','Continue')} →`,{more:'class="phase-start"'})}</footer>
    </div>`
  }

  // A star on the card that would make you strongest right now, see tip.js. It is worked out card by card,
  // so the page never stands still. Afterwards it stays until you have bought or changed something.
  let best = -1, asked = '', turn = 0
  function advise() {
    const now = JSON.stringify([g.purse,g.bag,g.shop.cards,g.shop.sale,g.juice,g.extra])
    if (now===asked) return pin()
    const run = think(g), mine = ++turn
    asked = now
    best = -1
    setTimeout(function next() {
      if (mine!==turn || g.state!=='shop') return
      const {done,value} = run.next()
      if (!done) return void setTimeout(next,12)
      best = value
      pin(true)
    },80)
  }
  function pin(soft) {
    const card = root.querySelectorAll('.phase-store>.phase-goods>article')[best]
    if (!card) return
    const tip = t('Bringt dir gerade am meisten','Helps you most right now')
    card.insertAdjacentHTML('afterbegin',`<i class="phase-star" role="img" aria-label="${tip}" title="${tip}">${star}</i>`)
    if (soft && !g.calm) card.firstChild.animate([{opacity:0,transform:'scale(.5) rotate(-40deg)'},{opacity:1,transform:'none'}],{duration:600,easing:'cubic-bezier(.2,.8,.2,1)'})
  }

  function show(focus) {
    note = (note+news()).trim()
    const more = g.state==='shop' && g.wide===1
    if (more) { g.wide = 2; note = (note+' '+(g.woken ? t('Du bekommst einen achten Platz.','You get an eighth place.') : t('Alles auf +5: Du bekommst einen achten Platz.','Everything at +5: you get an eighth place.'))).trim() }
    const top = root.scrollTop
    root.innerHTML = g.state==='prize' ? prize() : waking ? rouse() : shop()
    shown = -1
    if (waking) {
      const still = g.calm || matchMedia('(prefers-reduced-motion:reduce)').matches
      play(root,[...root.querySelectorAll('canvas[data-form]')].map(o => stage(o,{hero:g.kit.id,wave:g.wave,awake:[g.bag[picked].id,o.dataset.form],calm:still})),still)
      root.scrollTop = 0
      return root.querySelector('h2').focus({preventScroll:true})
    }
    steady()
    grown()
    root.scrollTop = focus==='start' ? 0 : top
    if (g.state==='shop') advise()
    // The new place and new lightning come softly
    if (more && !g.calm) root.querySelector('.phase-own .phase-slots>:last-child').animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:1100,easing:'cubic-bezier(.2,.8,.2,1)'})
    if (!g.calm) g.bag.forEach((b, at) => { if (inside([b]).some(b => fresh.includes(b.id))) root.querySelectorAll('.phase-own .phase-bolts,.phase-give .phase-bolts').forEach(o => { if (o.parentElement.dataset.at===String(at)) o.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'}) }) })
    fresh = []
    // The button that was pressed is new now. Stay on it if it still works.
    const same = wanted && root.querySelector(wanted)
    ;(focus!=='start' && same && !same.disabled ? same : root.querySelector('h2')).focus({preventScroll:true})
  }

  function close() {
    turn++
    root.onclick = root.onpointerover = root.onpointerleave = root.onfocusin = null
    done()
  }
  const cardOf = e => [...root.querySelectorAll(':is(.phase-store>.phase-goods,.phase-prize>.phase-deck)>article')].indexOf(e.target.closest?.('article'))
  const hovers = () => g.state==='prize' || g.state==='shop' && !narrow.matches
  root.onpointerover = e => { if (e.pointerType==='mouse' && hovers()) compare(cardOf(e)) }
  root.onpointerleave = e => { if (e.pointerType==='mouse' && hovers()) compare(-1) }
  root.onfocusin = e => { if (e.target.matches(':focus-visible') && hovers()) compare(cardOf(e)) }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b) { // a tap on a card shows what it would change
      const at = cardOf(e)
      if (at>=0) compare(shown===at && narrow.matches ? -1 : at)
      return
    }
    if (b.disabled) return
    const what = b.dataset.do, id = b.dataset.at, at = Number(id)
    wanted = `[data-do="${what}"]`+(id===undefined ? '' : `[data-at="${id}"]`)
    const before = g.bag.map(x => x.id), called = g.bag[at] && title(g.bag[at])
    if (what==='take' || what==='give') {
      if (what==='take') picked = at
      const id = g.prize[picked]
      if (what==='take' && full(g,id)) { sound('roll'); return show() }
      if (!take(g,id,what==='give' ? at : -1)) return
      note = t(`${name(id)} gehört dir.`,`${name(id)} is yours.`)
      picked = -1
      sound('prize')
      return g.state==='shop' ? show('start') : close()
    }
    if (what==='skip') {
      skip(g)
      picked = -1
      return show('start')
    }
    if (what==='buy') {
      const {id} = g.shop.cards[at]
      tall[at] = b.closest('article').offsetHeight
      if (!buy(g,at)) return
      const used = [...new Set(before.filter(x => !g.bag.some(y => y.id===x)))]
      note = t(`${name(id)} gekauft.`,`${name(id)} bought.`)
      if (used.length) note += ' '+t(`${used.map(name).join(' und ')} ${used.length>1 ? 'stecken' : 'steckt'} jetzt darin.`,`${used.map(name).join(' and ')} ${used.length>1 ? 'are' : 'is'} part of it now.`)
      picked = -1
      sound('buy')
    } else if (what==='sell') {
      if (!sell(g,at)) return
      note = t(`${called} verkauft.`,`${called} sold.`)
      picked = -1
      sound('sell')
    } else if (what==='upgrade') {
      if (!upgrade(g,at)) return
      note = g.wide===1 ? '' : t(`${called} ist jetzt +${g.bag[at].up}`,`${called} is now +${g.bag[at].up}`)+(canWake(g,at) ? t(' und kann erwachen.',' and can wake up.') : '.')
      sound('prize')
    } else if (what==='rouse' || what==='sleep') {
      waking = what==='rouse'
      note = ''
      wanted = '[data-do=rouse]'
      sound('roll')
    } else if (what==='wake') {
      if (!wake(g,picked,id)) return
      waking = false
      note = t(`${title(g.bag[picked])} ist erwacht.`,`${title(g.bag[picked])} has woken up.`)
      sound('prize')
    } else if (what==='pick') picked = picked===at ? -1 : at
    else if (what==='drink') {
      if (!drink(g,id)) return
      if (id!=='wertesplitter') note = t(`${name(id)} getrunken.`,`${name(id)} used.`)
      sound('buy')
    } else if (what==='choose') {
      const s = g.shop.shard[at]
      if (!choose(g,at)) return
      note = plus({[s.k]:s.n})+'.'
      sound('buy')
    } else if (what==='roll') {
      if (!roll(g)) return
      note = ''
      sound('roll')
    } else if (what==='undo') {
      if (!undo(g)) return
      note = ''
      picked = -1
      sound('sell')
    } else if (what==='swap') {
      const next = swap(g,at)
      if (!next) { note = t('Dafür gibt es gerade nichts Gleichwertiges.','There is nothing of the same price right now.'); return show() }
      note = t(`${name(before[at])} gegen ${name(next)} getauscht.`,`Swapped ${name(before[at])} for ${name(next)}.`)
      sound('roll')
    } else if (what==='again') {
      if (!again(g,at)) return
      sound('roll')
    } else if (what==='next') {
      leave(g)
      return close()
    }
    show()
    if (what==='pick' && picked>=0) root.querySelector('aside').scrollIntoView({block:'nearest'})
  }

  if (g.state==='prize') { if (!g.prize) openPrize(g) }
  else if (!g.shop) openShop(g)
  if (g.shop?.news?.length) note = g.shop.news.splice(0).map(n => t(n.de,n.en)).join(' ')
  if (g.shop?.anvil) { note = t(`Amboss: ${name(g.shop.anvil)} ist besser geworden.`,`Anvil: ${name(g.shop.anvil)} got better.`); g.shop.anvil = '' }
  show('start')
}
