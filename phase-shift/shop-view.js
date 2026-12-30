// How the shop and the choice of one out of three look. What can happen in there is in shop.js.
import { figure } from './figures.js'
import { byId, items } from './items.js'
import { block, buy, choose, cost, drink, drunk, has, leave, again, openPrize, openShop, roll, rollPrice, sell, sellPrice, shardPrice, skip, slots, swap, take, undo } from './shop.js'

export const picture = id => new URL('items/'+id+'.webp',import.meta.url).href
const image = (id, name = '') => `<img src="${picture(id)}" width="224" height="224" alt="${name}" decoding="sync" draggable="false">`

// Name of a value and what stands behind its number
const names = {
  ad:['Angriffsschaden','attack damage'],as:['Angriffstempo','attack speed','%'],cr:['Krit-Chance','crit chance','%'],ls:['Lebensraub','lifesteal','%'],
  ap:['Fähigkeitsstärke','ability power'],ha:['Fähigkeitstempo','ability haste'],hp:['Leben','life'],ar:['Rüstung','armour'],
  rg:['Leben pro Sekunde','life per second'],ms:['Lauftempo','walking speed','%'],dmg:['Schaden','damage','%'],all:['alle Werte','all values','%'],pot:['Punkte im Topf','points in the pot']
}
// What an item has collected in this run
const collected = {
  riesenherz:n => ({hp:12*n}),jahresring:n => ({hp:15*n,ap:4*n}),ehrgeiz:n => ({ad:15*n}),jagdguertel:n => ({hp:25*n}),'weisse-weste':n => ({ap:2*n}),
  allesfresser:n => ({dmg:n}),'krone-ohne-kratzer':n => ({all:2*n}),zockerhand:n => ({pot:Math.round(n)})
}
const souls = {fire:['Feuer','fire'],wind:['Wind','wind'],rock:['Fels','rock'],water:['Wasser','water']}

// root: the empty element for it · leave: called when the next wave is about to start
export function shelves(root, g, {t, number, sound, done}) {
  let picked = -1, note = '', wanted = ''
  const tall = [] // a sold card keeps its height, so nothing below it moves
  const name = id => t(byId[id].de,byId[id].en)
  const percent = t('\u00a0%','%')
  const say = text => text.replaceAll(' %','\u00a0%').replaceAll('-mal','\u2011mal')
  const plus = values => Object.entries(values).filter(([,n]) => n).map(([k,n]) => `+${number(n)}${names[k][2] ? percent : ''} ${t(names[k][0],names[k][1])}`.replaceAll(' ','\u00a0').replaceAll('-','\u2011')).join(', ')
  const keyLine = i => i.key ? `<em>${i.key==='r' ? t('Taste R','Key R') : t('Taste W oder E','Key W or E')}, ${t(`alle ${i.cd} Sekunden`,`every ${i.cd} seconds`)}</em>` : ''
  const about = i => `${keyLine(i)}${say(t(i.text.de,i.text.en))}`
  const button = (what, at, inner, {off = false, more = ''} = {}) => `<button data-do="${what}" ${at===undefined ? '' : `data-at="${at}"`} ${off ? 'disabled' : ''} ${more}>${inner}</button>`
  const points = n => `${number(n)} ${t('Punkte','points')}`

  // --- One of three -------------------------------------------------------------------------------------

  function prize() {
    const full = g.bag.length>=slots, chosen = g.prize[picked]
    return `<div class="phase-prize">
      <h2 id="phase-title" tabindex="-1">${t('Wähle eins','Choose one')}</h2>
      <div class="phase-goods">${g.prize.map((id, at) => { const i = byId[id]
        return `<article class="prisma" ${at===picked ? 'data-on' : ''}>${image(id)}<div><h3>${name(id)}</h3><p class="phase-values">${plus(i.s)}</p></div><p>${about(i)}</p>${button('take',at,t('Nehmen','Take'),{more:`aria-label="${name(id)}: ${t('Nehmen','Take')}" aria-pressed="${at===picked}"`})}</article>` }).join('')}</div>
      ${full && chosen ? `<div class="phase-give"><p>${t('Alle Plätze sind voll. Welches Item gibst du dafür ab?','All places are taken. Which item do you give away for it?')}</p>
        <div class="phase-slots">${g.bag.map((b, at) => button('give',at,`${image(b.id)}<small>+${number(sellPrice(b))}</small>`,{more:`class="${byId[b.id].k}" aria-label="${name(b.id)}, ${points(sellPrice(b))}"`})).join('')}</div>${button('skip',undefined,t('Alles behalten','Keep everything'))}</div>` : ''}
    </div>`
  }

  // --- Shop ---------------------------------------------------------------------------------------------

  const why = {boot:t('Du trägst schon Schuhe','You already wear boots'),r:t('R ist belegt','R is taken'),we:t('W und E sind belegt','W and E are taken'),full:t('Kein Platz frei','No free place')}
  function card(c, at) {
    if (c.sold) return `<article class="sold" style="min-height:${tall[at] ?? 0}px"><p>${t('Gekauft','Bought')}</p></article>`
    const i = byId[c.id], {price,use} = cost(g,c.id), no = block(g,c.id), own = use.map(n => g.bag[n].id)
    const parts = i.b.map(id => { const n = own.indexOf(id); if (n>=0) own.splice(n,1); return `<img src="${picture(id)}" width="224" height="224" decoding="sync" alt="${name(id)}${n>=0 ? t(', hast du schon',', you own it') : ''}" title="${name(id)}" ${n>=0 ? 'data-on' : ''}>` }).join('')
    const text = about(i) || (i.k==='teil' ? t('Teil für größere Items.','Part of bigger items.') : '')
    return `<article class="${i.k}">${image(c.id)}<div><h3>${name(c.id)}</h3><p class="phase-values">${plus(i.s)}</p></div>
      <p>${text}</p>
      <footer>${parts}${no && no!=='poor' ? `<span>${why[no]}</span>` : price<i.p ? `<s>${number(i.p)}</s>` : ''}${button('buy',at,number(price),{off:!!no,more:`class="phase-price" aria-label="${name(c.id)}, ${points(price)}: ${t('Kaufen','Buy')}"`})}</footer></article>`
  }
  function juice(i) {
    const over = drunk(g,i.id), price = i.id==='wertesplitter' ? shardPrice(g) : i.p
    return button('drink',i.id,`${image(i.id)}<span><b>${name(i.id)}</b> <em>${over ? t('gekauft','bought') : number(price)}</em><small>${say(t(i.text.de,i.text.en))}</small></span>`,{off:over || price>g.purse})
  }
  // The right side: your values, or the item you have tapped
  function detail() {
    const b = g.bag[picked]
    if (!b) return `<aside><div class="phase-hero">${figure('hero')}</div><dl>${sheet()}</dl></aside>`
    const i = byId[b.id], sum = b.s ? plus(b.s) : b.souls ? b.souls.map(s => t(...souls[s])).join(', ') : b.n && collected[b.id] ? plus(collected[b.id](b.n)) : ''
    const free = has(g,'tauschmuenze') && !g.shop.swapped && b.id!=='tauschmuenze' && i.k!=='prisma'
    return `<aside class="phase-goods"><article class="${i.k}">${image(b.id)}<div><h3>${name(b.id)}</h3><p class="phase-values">${plus(i.s)}</p></div>
      <p>${about(i)}${sum ? `<em>${t('Bisher:','So far:')} ${sum}</em>` : ''}</p>
      <div class="phase-acts">${b.id==='wundertuete' && !b.rolled ? button('again',picked,t('Werte neu würfeln','Reroll its values')) : ''}${free ? button('swap',picked,t('Gegen ein anderes tauschen','Swap for another one')) : ''}${button('sell',picked,`${t('Verkaufen für','Sell for')} ${number(sellPrice(b))}`)}</div></article></aside>`
  }
  function sheet() {
    const {v} = g, one = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:1})
    const rows = [['Leben','Life',number(v.hp),v.hp>600],['Rüstung','Armour',number(v.ar),v.ar>0],['Heilung pro Sekunde','Healing per second',one(v.rg),v.rg>0],
      ['Angriffsschaden','Attack damage',number(v.ad),v.ad>60],['Angriffe pro Sekunde','Attacks per second',one(v.rate),v.rate>2.4],['Krit-Chance','Crit chance',number(v.cr)+percent,v.cr>10],
      ['Lebensraub','Lifesteal',number(v.ls)+percent,v.ls>0],['Fähigkeitsstärke','Ability power',number(v.ap),v.ap>0],['Fähigkeitstempo','Ability haste',number(v.ha),v.ha>0],['Lauftempo','Walking speed',number(100+v.ms)+percent,v.ms>0]]
    return rows.map(([de,en,n,up]) => `<div ${up ? 'data-on' : ''}><dt>${t(de,en)}</dt><dd>${n}</dd></div>`).join('')
  }
  function shop() {
    return `<div class="phase-store">
      <header><h2 id="phase-title" tabindex="-1">${t('Shop nach Welle','Shop after wave')} ${g.wave}</h2><strong>${points(g.purse)}</strong>
        ${button('undo',undefined,t('Zurücknehmen','Undo'),{off:!g.shop.past.length})}${button('roll',undefined,`${t('Neu würfeln','Reroll')} <b>${number(rollPrice(g))}</b>`,{off:rollPrice(g)>g.purse})}</header>
      <div class="phase-goods">${g.shop.cards.map(card).join('')}</div>
      <div class="phase-own">
        <div class="phase-slots">${Array.from({length:slots},(_, at) => { const b = g.bag[at]; return b ? button('pick',at,`${image(b.id)}${b.key ? `<kbd>${b.key.toUpperCase()}</kbd>` : ''}`,{more:`class="${byId[b.id].k}" aria-label="${name(b.id)}" aria-pressed="${at===picked}"`}) : '<span></span>' }).join('')}</div>
        <p role="status" ${note ? 'data-on' : ''}>${note || (g.bag.length ? t('Tippe auf ein Item, um es zu verkaufen.','Tap an item to sell it.') : '')}</p>
      </div>
      <div class="phase-side">
        ${detail()}
        ${g.shop.shard ? `<div class="phase-shard"><p>${t('Wähle einen Bonus für den ganzen Lauf:','Choose a bonus for the whole run:')}</p>${g.shop.shard.map((s, at) => button('choose',at,plus({[s.k]:s.n}))).join('')}</div>`
          : `<div class="phase-juices">${items.filter(i => i.k==='saft').map(juice).join('')}</div>`}
      </div>
      <footer class="phase-next">${button('next',undefined,`${t('Welle','Wave')} ${g.wave+1} →`,{more:'class="phase-start"'})}</footer>
    </div>`
  }

  function show(focus) {
    const top = root.scrollTop
    root.innerHTML = g.state==='prize' ? prize() : shop()
    const hero = root.querySelector('.phase-hero svg')
    if (hero) hero.style.transform = `scale(${Math.min(1.9,Math.max(.55,g.v.size))})`
    root.scrollTop = focus==='start' ? 0 : top
    // The button that was pressed is new now. Stay on it if it still works.
    const same = wanted && root.querySelector(wanted)
    ;(focus!=='start' && same && !same.disabled ? same : root.querySelector('h2')).focus({preventScroll:true})
  }

  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    const what = b.dataset.do, id = b.dataset.at, at = Number(id)
    wanted = `[data-do="${what}"]`+(id===undefined ? '' : `[data-at="${id}"]`)
    const before = g.bag.map(x => x.id)
    if (what==='take' || what==='give') {
      if (what==='take') picked = at
      const id = g.prize[picked]
      if (what==='take' && g.bag.length>=slots) { sound('roll'); return show() }
      if (!take(g,id,what==='give' ? at : -1)) return
      note = t(`${name(id)} gehört dir.`,`${name(id)} is yours.`)
      picked = -1
      sound('prize')
      return show('start')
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
      const used = [...new Set(before.filter(x => byId[id].b.includes(x) && !g.bag.some(y => y.id===x)))]
      note = t(`${name(id)} gekauft.`,`${name(id)} bought.`)
      if (used.length) note += ' '+t(`${used.map(name).join(' und ')} ${used.length>1 ? 'stecken' : 'steckt'} jetzt darin.`,`${used.map(name).join(' and ')} ${used.length>1 ? 'are' : 'is'} part of it now.`)
      picked = -1
      sound('buy')
    } else if (what==='sell') {
      const {id} = g.bag[at]
      if (!sell(g,at)) return
      note = t(`${name(id)} verkauft.`,`${name(id)} sold.`)
      picked = -1
      sound('sell')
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
      root.onclick = null
      leave(g)
      return done()
    }
    show()
    if (what==='pick' && picked>=0) root.querySelector('aside').scrollIntoView({block:'nearest'})
  }

  if (g.state==='prize') { if (!g.prize) openPrize(g) }
  else if (!g.shop) openShop(g)
  show('start')
}
