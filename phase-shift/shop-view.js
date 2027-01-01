// How the shop and the choice of one out of three look. What can happen in there is in shop.js.
import { formOf, offers } from './awake.js'
import { bolts, boltsOf, bonds, tints } from './bolts.js'
import { chances, inside } from './combos.js'
import { play, stage } from './demo.js'
import { figure } from './figures.js'
import { ink } from './ink.js'
import { byId, items, val } from './items.js'
import { placeOf } from './places.js'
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

// What stays the way you like it: the explanations, and whether the potions lie open
const drawer = 'phase-shift.shop'
const habits = () => { const h = {tips:true,sips:false}; try { Object.assign(h,JSON.parse(window.localStorage.getItem(drawer))) } catch {} return h }
const keep = h => { try { window.localStorage.setItem(drawer,JSON.stringify(h)) } catch {} }

// root: the empty element for it · leave: called when the next wave is about to start
export function shelves(root, g, {t, number, sound, done}) {
  let waking = false, picked = -1, look = -1, note = '', wanted = '', fresh = [], shown = -1, tapped = 0 // look: the stand you have chosen · shown: the card of three whose values are compared
  const habit = habits()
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
  const below = (id, own) => byId[id].b.map(x => { const n = own.indexOf(x); if (n<0) return below(x,own); own.splice(n,1); return part(x,true) }).join('')
  const part = (id, on) => `<img src="${picture(id)}" width="224" height="224" decoding="sync" alt="${name(id)}${on ? t(', hast du schon',', you own it') : ''}" title="${name(id)}" ${on ? 'data-on' : ''}>`
  const open = at => g.shop.cards[at] && !g.shop.cards[at].sold
  const first = () => g.shop.cards.findIndex(c => !c.sold)

  // One item on its stand. What it does is told in the bar below as soon as you choose it.
  function ware(c, at) {
    if (c.sold) return `<article class="sold"><i class="phase-block"></i><b>${t('Gekauft','Bought')}</b></article>`
    const i = byId[c.id], {price} = cost(g,c.id,c.free), {full,part:half} = luck(c.id), on = at===look
    const mates = (full[0] ?? half[0])?.need.filter(n => n!==c.id && has(g,n)) ?? [], tied = mates.length && (full.length ? t('Kombo','Combo') : t('2 von 3','2 of 3'))
    return `<article ${on ? 'data-on' : ''}>${on ? '<i class="phase-beam"></i>' : ''}${button('look',at,`${mates.length ? `<span class="phase-mate" ${full.length ? `style="--tie:${tint(full[0])}"` : ''}>${mates.map(n => image(n)).join('')}${tied}</span>` : ''}
      <span class="phase-shot">${image(c.id)}${bolts(g,c.id,full)}</span><i class="phase-block"></i><b>${name(c.id)}${c.up ? ` +${c.up}` : ''}</b><span class="phase-cost">${c.free ? t('Geschenk','Gift') : `${price<i.p ? `<s>${number(i.p)}</s> ` : ''}${number(price)}`}</span>`,
      {more:`class="phase-ware ${i.k}" aria-pressed="${on}" aria-label="${name(c.id)}, ${c.free ? t('Geschenk','Gift') : points(price)}${mates.length ? `, ${full.length ? t('Kombo mit','Combo with') : t('Kombo, 2 von 3:','Combo, 2 of 3:')} ${mates.map(name).join(', ')}` : ''}"`})}</article>`
  }
  // At most two words for each potion
  const brief = {heiltrank:t('heilt 40 %','heals 40%'),kraftsaft:t('+15 % für 5','+15% for 5'),lebenssaft:t('+25 % für 5','+25% for 5'),temposaft:t('+Tempo für 5','+speed for 5'),wertesplitter:t('+1 Bonus','+1 bonus')}
  function juice(i) {
    const shard = i.id==='wertesplitter', over = drunk(g,i.id), price = shard ? g.shop.perk?.shard ? 0 : shardPrice(g) : i.p
    return button('drink',i.id,`${image(i.id)}<span><b>${shard ? t('Splitter','Shard') : name(i.id)}</b> <em>${over ? t('gekauft','bought') : number(price)}</em><small>${brief[i.id]}</small></span>`,{off:over || price>g.purse || shard && !!g.shop.shard,more:'class="phase-sip"'})
  }
  // The words in the bar below: what you have chosen, like the subtitle of a film
  function caption() {
    if (g.shop.shard) return `<h3>${t('Wähle einen Bonus für den ganzen Lauf','Choose a bonus for the whole run')}</h3><div class="phase-shard">${g.shop.shard.map((s, at) => button('choose',at,plus({[s.k]:s.n}),{more:'class="phase-edge"'})).join('')}</div>`
    const said = note ? `<p class="phase-said">${note}</p>` : '', b = g.bag[picked], c = open(look) ? g.shop.cards[look] : null
    if (b) {
      const count = b => b.s ? plus(Object.fromEntries(Object.entries(b.s).map(([k,n]) => [k,n*(1+.1*(b.up || 0))]))) : b.souls ? b.souls.map(s => t(...souls[s])).join(', ') : b.n && collected[b.id] ? plus(collected[b.id](b.n,b)) : ''
      const both = inside([b]), sum = both.map(count).filter(Boolean).join(', '), stand = both.map(b => standOf(b,{t,number})).filter(Boolean).join(', ')
      const more = canUpgrade(g,picked), up = b.up || 0
      return `${said}<h3>${title(b)}${b.up ? ` +${b.up}` : ''}</h3><p class="phase-values">${pieces(yields(b,up),more ? yields(b,up+1) : undefined)}</p>${habit.tips ? `<p>${tale(b,more)}</p>` : ''}${sum ? `<em>${t('Bisher:','So far:')} ${sum}</em>` : ''}${stand ? `<em>${stand}</em>` : ''}${bonds(g,b,{t,say:habit.tips ? say : () => ''})}`
    }
    if (!c) return said
    const i = byId[c.id], {use} = cost(g,c.id,c.free), own = use.map(n => g.bag[n].id), gift = {id:c.id,up:c.up || 0}
    // What it is made of, a gift needs nothing. Of a part that you do not have yet, the pieces for it that you do have come right after it.
    const parts = c.free ? '' : i.b.map(id => { const n = own.indexOf(id); if (n>=0) own.splice(n,1); return part(id,n>=0)+(n>=0 ? '' : below(id,own)) }).join('')
    const change = sheet(g,t,number,true,trying(g,c.id,use,c.up)), text = about(i,gift) || (i.k==='teil' ? t('Teil für größere Items.','Part of bigger items.') : '')
    return `${said}<h3>${name(c.id)}${c.up ? ` +${c.up}` : ''}${parts ? `<span class="phase-parts">${parts}</span>` : ''}</h3>${change ? `<dl class="phase-change">${change}</dl>` : `<p class="phase-values">${pieces(yields(gift,gift.up))}</p>`}${habit.tips && text ? `<p>${text}</p>` : ''}`
  }
  // The buttons beside it: for an item on a stand, or for one of your own
  function acts() {
    const b = g.bag[picked], c = open(look) ? g.shop.cards[look] : null, cores = n => `${n} ${n===1 ? t('Kern','core') : t('Kerne','cores')}`
    if (b) {
      const both = inside([b]), price = canUpgrade(g,picked) && upgradePrice(g,b)
      return `${price ? button('upgrade',picked,`${t('Verbessern','Upgrade')}, ${cores(price)}`,{off:price>g.cores,more:'class="phase-go"'}) : canWake(g,picked) ? button('rouse',undefined,t('Erwecken','Awaken'),{more:'class="phase-go"'}) : b.up===top ? `<small>${b.live ? t('Erwacht','Awake') : t('Höchste Stufe','Highest step')}</small>` : ''}
        ${button('sell',picked,`${t('Verkaufen','Sell')}, +${number(sellPrice(b,g))}`,{more:'class="phase-edge"'})}${canSwap(g,picked) ? button('swap',picked,t('Tauschen','Swap'),{more:`class="phase-edge" aria-label="${t('Gegen ein anderes tauschen','Swap for another one')}"`}) : ''}${both.some(b => b.id==='wundertuete' && !b.rolled) ? button('again',picked,t('Werte neu würfeln','Reroll its values'),{more:'class="phase-edge"'}) : ''}`
    }
    if (!c) return ''
    const {price} = cost(g,c.id,c.free), no = block(g,c.id,c.free)
    return button('buy',look,no && no!=='poor' ? why[no] : c.free ? t('Geschenk nehmen','Take the gift') : `${t('Kaufen','Buy')}, ${number(price)}`,{off:!!no,more:`class="phase-go" aria-label="${name(c.id)}, ${points(price)}: ${no && no!=='poor' ? why[no] : t('Kaufen','Buy')}"`})
  }
  function shop() {
    match(g.shop.cards.filter(c => !c.sold).map(c => c.id))
    const many = g.shop.cards.length, drinks = items.filter(i => i.k==='saft'), place = placeOf(g.wave)
    return `<div class="phase-scene phase-shelf" style="--glow:${place.glow};--edge:${place.edge}">
      <header class="phase-upper"><h2 id="phase-title" tabindex="-1">Shop<small>${t('nach Welle','after wave')} ${g.wave}</small></h2><div><strong class="phase-cores">${number(g.cores)} ${g.cores===1 ? t('Kern','core') : t('Kerne','cores')}</strong>${button('undo',undefined,`${symbol('undo')}<span>${t('Rückgängig','Undo')}</span>`,{off:!g.shop.past.length,more:'class="phase-word"'})}</div></header>
      <section class="phase-floor">
        <div class="phase-self"><p class="phase-purse" ${g.purse>=1e6 ? 'data-long' : ''}><strong>${number(g.purse)}</strong><span>${t('Punkte','points')}</span></p>
          <div class="phase-body" data-hero="${g.kit.id}" data-size="${Math.min(1.35,Math.max(.7,g.v.size))}">${figure('hero:'+g.kit.id)}</div>
          ${button('roll',undefined,`${symbol('dice')}${t('Neu würfeln','Reroll')}, ${number(rollPrice(g))}`,{off:rollPrice(g)>g.purse,more:'class="phase-edge"'})}</div>
        <div class="phase-stands" ${many>6 ? `data-many style="--n:${Math.ceil(many/2)}"` : ''} ${habit.sips ? 'data-sips' : ''}>${g.shop.cards.map(ware).join('')}</div>
        <div class="phase-sips">${button('sips',undefined,`Potions${symbol('down')}`,{more:`class="phase-edge" aria-expanded="${habit.sips}"`})}${habit.sips ? `<div class="phase-juices">${drinks.filter(i => i.id!=='wertesplitter').map(juice).join('')}</div>` : ''}${drinks.filter(i => i.id==='wertesplitter').map(juice).join('')}</div>
      </section>
      <footer class="phase-lower">
        <div class="phase-own"><p>${t('Deine Items','Your items')}</p><div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${Array.from({length:places(g)},(_, at) => { const b = g.bag[at]; return b ? button('pick',at,`${shot(b)}${boltsOf(g,b)}${[b.id,b.mate?.id].filter(id => ties.has(id)).slice(0,1).map(id => `<i class="phase-tie" style="--tie:${ties.get(id)}"></i>`).join('')}${inside([b]).some(b => b.key) ? `<kbd>${inside([b]).map(b => b.key).filter(Boolean).join(' ').toUpperCase()}</kbd>` : ''}${b.up ? `<small>+${b.up}</small>` : ''}`,{more:`class="${byId[b.id].k}" aria-label="${title(b)}${b.up ? ` +${b.up}` : ''}" aria-pressed="${at===picked}"`}) : '<span></span>' }).join('')}</div></div>
        <div class="phase-caption" aria-live="polite">${caption()}</div>
        <div class="phase-deal"><div class="phase-acts">${acts()}</div>
          ${button('tips',undefined,`<i><u></u></i><span>${t('Erklärung','Explanation')}</span>`,{more:`class="phase-word phase-flip" aria-pressed="${habit.tips}"`})}${button('next',undefined,`${t('Weiter','Continue')}${symbol('play')}`,{more:'class="phase-word phase-on"'})}</div>
      </footer>
    </div>`
  }
  // The points run down softly to what is left
  let told = g.purse, counting = 0
  function count() {
    const o = root.querySelector('.phase-purse strong'), from = told, to = told = g.purse
    if (!o || from===to || g.calm || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const mine = ++counting, start = performance.now()
    ;(function step() {
      if (mine!==counting || !o.isConnected) return
      const k = Math.min(1,(performance.now()-start)/700)
      o.textContent = number(Math.round(to+(from-to)*(1-k)**3))
      if (k<1) setTimeout(step,40)
    })()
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
  // One of three: what an item would change, in the bar below
  function compare(at) {
    const id = g.prize[at]
    if (shown===(id ? at : -1)) return
    shown = id ? at : -1
    root.querySelector('.phase-change').innerHTML = id ? sheet(g,t,number,true,trying(g,id,[])) : ''
  }
  // Tells about combos that have just come together
  function news() {
    const list = g.found.splice(0)
    if (list.length) { sound('prize'); fresh = list.flatMap(c => c.need) }
    return list.map(c => ` ${t('Neue Kombo','New combo')}: ${t(c.de,c.en)}. ${say(t(c.text.de,c.text.en))}`).join('')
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
    const card = root.querySelectorAll('.phase-stands>article')[best]?.querySelector('.phase-shot')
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
    root.scrollTop = focus==='start' ? 0 : top
    if (g.state==='shop') { advise(); count() }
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
  const cardOf = e => [...root.querySelectorAll('.phase-prize>.phase-deck>article')].indexOf(e.target.closest?.('article'))
  const hovers = () => g.state==='prize'
  root.onpointerover = e => { if (e.pointerType==='mouse' && hovers()) compare(cardOf(e)) }
  root.onpointerleave = e => { if (e.pointerType==='mouse' && hovers()) compare(-1) }
  root.onfocusin = e => { if (e.target.matches(':focus-visible') && hovers()) compare(cardOf(e)) }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b) { // a tap on a card shows what it would change
      const at = hovers() ? cardOf(e) : -1
      if (at>=0) compare(at)
      return
    }
    if (b.disabled) return
    const id = b.dataset.at, at = Number(id), now = performance.now()
    let what = b.dataset.do
    if (what==='look') { // the second click right after the first one buys it, as in League
      if (at===look && now-tapped<450 && !block(g,g.shop.cards[at].id,g.shop.cards[at].free)) what = 'buy'
      tapped = now
    }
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
      if (!buy(g,at)) return
      const used = [...new Set(before.filter(x => !g.bag.some(y => y.id===x)))]
      note = t(`${name(id)} gekauft.`,`${name(id)} bought.`)
      if (used.length) note += ' '+t(`${used.map(name).join(' und ')} ${used.length>1 ? 'stecken' : 'steckt'} jetzt darin.`,`${used.map(name).join(' and ')} ${used.length>1 ? 'are' : 'is'} part of it now.`)
      picked = look = -1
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
    } else if (what==='look') { look = at; picked = -1; note = '' }
    else if (what==='pick') { picked = picked===at ? -1 : at; look = picked<0 ? first() : -1; note = '' }
    else if (what==='tips' || what==='sips') { habit[what] = !habit[what]; keep(habit) }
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
      picked = -1
      look = first()
      sound('roll')
    } else if (what==='undo') {
      if (!undo(g)) return
      note = ''
      picked = -1
      look = first()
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
  }

  if (g.state==='prize') { if (!g.prize) openPrize(g) }
  else if (!g.shop) openShop(g)
  if (g.shop) look = first()
  if (g.shop?.news?.length) note = g.shop.news.splice(0).map(n => t(n.de,n.en)).join(' ')
  if (g.shop?.anvil) { note = t(`Amboss: ${name(g.shop.anvil)} ist besser geworden.`,`Anvil: ${name(g.shop.anvil)} got better.`); g.shop.anvil = '' }
  show('start')
}
