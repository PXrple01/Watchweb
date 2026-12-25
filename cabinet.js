// The glass cabinet with your figures, on the page of the member card. The rules are in
// figures.js. The room in which you look at one of them is in cabinet/.
import { $, $$, asset, escape, locale, notify, t } from './ui.js'
import { propChoices } from './props/choices.js'
import { bring, collection, dateOf, dayOf, due, editions, everything, figureOf, figures, marks, welcome } from './figures.js'
import { numberOf } from './tracker.js'
import { coverColors } from './theme.js'
import { later } from './idle.js'

export const editionName = edition => ({colour:t('In Farbe','In colour'),print:t('Schwarz-Weiß-Druck','Black-and-white print'),gold:'Gold'})[edition]
export const pictureOf = ({key,edition = 'colour'}) => asset(`cabinet/${key}${edition==='colour' ? '' : '-'+edition}.webp`)
const objectName = key => { const {kind,variant} = figureOf(key), {name,english} = propChoices[kind][variant]; return t(name,english) }
// All editions of one object that you have, the rarest one first
const owned = (pile, key) => Object.entries(pile).filter(([,one]) => one.key===key).map(([day,one]) => ({day,...one}))
  .sort((a,b) => editions.indexOf(b.edition)-editions.indexOf(a.edition))

// A thin rod on a stand in the colour of the series holds the figure.
export const stand = '<i class="figurine-rod"></i><svg class="figurine-foot" viewBox="0 0 120 46" aria-hidden="true"><path class="side" d="M8 17v9c0 9 23 16 52 16s52-7 52-16v-9z"/><ellipse class="top" cx="60" cy="17" rx="52" ry="14"/><ellipse class="ring" cx="60" cy="17" rx="43" ry="10.500"/><path class="glint" d="M17 33.500q13 5.500 31 6.500"/></svg>'

// The days whose figure you have not looked at yet. They keep a small sign until then.
const fresh = new Set()
function place({key}, pile) {
  const list = owned(pile,key), [best] = list, isNew = list.some(({day}) => fresh.has(day))
  if (!best) return `<span class="figurine missing" role="img" aria-label="${t('Noch leer','Still empty')}" style="--shape:url('${pictureOf({key})}')"><i class="figurine-shape"></i>${stand}</span>`
  const name = [objectName(key),...(best.edition==='colour' ? [] : [editionName(best.edition)]),...(isNew ? [t('Neu','New')] : [])].join(' · ')
  return `<button class="figurine ${best.edition}" data-key="${key}" aria-label="${escape(name)}">${stand}<img src="${pictureOf(best)}" alt="" draggable="false" decoding="async">${
    list.length>1 ? `<span class="also">${editions.map(edition => `<i class="${edition}${list.some(one => one.edition===edition) ? ' got' : ''}"></i>`).join('')}</span>` : ''}${
    isNew ? `<b class="new">${t('Neu','New')}</b>` : ''}</button>`
}

// How many figures come as soon as you look into the cabinet. The card on the shelf shows it.
export function waiting(shows) {
  const pile = collection()
  return Math.min(everything-Object.keys(pile).length,due(shows,pile).length)
}

const dyeOf = kind => coverColors({kind,design:[0]})
// The signs in the cabinet are small: "Pick Me Up" instead of "Pick Me Up, Infinite Gacha"
const shortName = show => (show?.name ?? '').split(/[:,]/)[0]

// --- What is written next to a figure ---------------------------------------------------------------

const longDay = day => dateOf(day).toLocaleDateString(locale(),{day:'numeric',month:'long',year:'numeric'})
// What you checked off on that day, such as "One Piece 12–15, Blue Lock 212"
function watched(shows, day) {
  const list = marks(shows).filter(({time}) => dayOf(time)===day)
  return [...new Set(list.map(({show}) => show))].map(show => {
    const numbers = list.filter(mark => mark.show===show && mark.type==='seen').map(({id}) => numberOf(show,+id)).sort((a,b) => a-b)
    if (!numbers.length) return `${show.name} (${t('Film','movie')})`
    const [first] = numbers, last = numbers.at(-1), row = numbers.length>1 && last-first===numbers.length-1
    return show.name+' '+(numbers.length===1 ? first : row ? `${first}–${last}` : `${numbers.slice(0,3).join(', ')}${numbers.length>3 ? ' …' : ''}`)
  }).join(', ')
}
function describe(shows, {day,key}) {
  const pile = collection(), {kind} = figureOf(key), show = shows.find(one => one.kind===kind)
  const list = Object.entries(pile).sort(([,a],[,b]) => a.time-b.time), count = list.findIndex(([one]) => one===day)+1
  const first = day===welcome, until = first ? pile[day]?.time ?? Date.now() : dateOf(day).setHours(24)
  const reached = Object.entries(show?.seen ?? {}).filter(([,time]) => time<until).reduce((most,[n]) => Math.max(most,+n),1)
  return {
    name:objectName(key), series:show?.name ?? '', count:t(`Figur ${count} von ${everything}`,`Figure ${count} of ${everything}`),
    when:longDay(first ? dayOf(until) : day), what:first ? t('Zur Begrüßung','A welcome gift') : watched(shows,day),
    number:show ? numberOf(show,reached) : 1, paint:dyeOf(kind)[1]
  }
}

// --- Life ----------------------------------------------------------------------------------------------

const load = () => import(window.kassettoAssets?.['cabinet/index.js'] ?? './cabinet/index.js')
// Fills the section on the page of the card. New figures move in now, and "changed" says so.
export function openCabinet(section, shows, changed) {
  const added = bring(shows), pile = collection(), count = Object.keys(pile).length
  for (const day of added) fresh.add(day)
  if (added.length) changed()
  const tiers = Object.keys(propChoices).filter(kind => kind!=='custom').map(kind => {
    const own = figures.filter(figure => figure.kind===kind), lit = own.some(({key}) => owned(pile,key).length), [back,dye] = dyeOf(kind)
    return `<div class="tier${lit ? ' lit' : ''}" style="--back:${back};--paint:${dye}"><i class="tier-light"></i><div class="figurines">${own.map(figure => place(figure,pile)).join('')}</div>
      <span class="tier-name"><b>${escape(shortName(shows.find(show => show.kind===kind)))}</b></span></div>`
  }).join('')
  section.innerHTML = `<h2>${t('Vitrine','Cabinet')} <span>${count} / ${everything}</span></h2>
    <p>${count<everything ? t('Jeder Tag mit einem Haken bringt eine neue Figur. Keine kommt doppelt.','Every day with a check mark brings a new figure. None comes twice.') :
      t('Alle Figuren stehen in deiner Vitrine.','All figures are in your cabinet.')}</p>
    <div class="showcase"><div class="tiers">${tiers}</div></div>`
  for (const button of $$('[data-key]',section)) button.onclick = async () => {
    const {key} = button.dataset, all = owned(collection(),key)
    for (const {day} of all) fresh.delete(day)
    $('.new',button)?.remove()
    try {
      const {show} = await load()
      await show(key,all,one => describe(shows,one))
    } catch (error) {
      console.error(error)
      notify(t('Das klappt gerade nicht. Mit Internet geht es wieder.','This is not available right now. It will work again once you are online.'))
    }
  }
  later('cabinet',[() => { load().then(({prepare}) => prepare()).catch(() => {}) }])
}
