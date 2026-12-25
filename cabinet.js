// The glass cabinet with your figures and the capsule machine next to it, on the page of the
// member card. The rules are in figures.js. The machine itself is in capsules/, it is only
// loaded when you see it.
import { $, $$, asset, escape, locale, notify, t } from './ui.js'
import { propChoices } from './props/choices.js'
import { collection, dateOf, dayOf, draw, editions, everything, figureOf, figures, marks, take, tokens, welcome } from './figures.js'
import { numberOf } from './tracker.js'
import { coverColors } from './theme.js'

// --- The cabinet ---------------------------------------------------------------------------------

export const editionName = edition => ({colour:t('In Farbe','In colour'),print:t('Schwarz-Weiß-Druck','Black-and-white print'),gold:'Gold'})[edition]
export const pictureOf = ({key,edition = 'colour'}) => asset(`capsules/${key}${edition==='colour' ? '' : '-'+edition}.webp`)
const objectName = key => { const {kind,variant} = figureOf(key), {name,english} = propChoices[kind][variant]; return t(name,english) }
// All editions of one object that you have, the rarest one first
const owned = (pile, key) => Object.entries(pile).filter(([,one]) => one.key===key).map(([day,one]) => ({day,...one}))
  .sort((a,b) => editions.indexOf(b.edition)-editions.indexOf(a.edition))

// A thin rod on a stand in the colour of the series holds the figure.
export const stand = '<i class="figurine-rod"></i><svg class="figurine-foot" viewBox="0 0 120 46" aria-hidden="true"><path class="side" d="M8 17v9c0 9 23 16 52 16s52-7 52-16v-9z"/><ellipse class="top" cx="60" cy="17" rx="52" ry="14"/><ellipse class="ring" cx="60" cy="17" rx="43" ry="10.500"/><path class="glint" d="M17 33.500q13 5.500 31 6.500"/></svg>'
export const coin = '<svg class="coin" viewBox="-16 -16 32 32"><circle r="15"/><circle class="edge" r="12.300"/><path d="M-2.200-7.500 0-7.500 2.200-7.500 2.300-5 4-4 6.400-5.600 8.200-2.400 5.500-1.200V1.200L8.200 2.400 6.400 5.600 4 4 2.300 5 2.200 7.500H-2.200L-2.300 5-4 4-6.400 5.600-8.200 2.400-5.500 1.200V-1.200L-8.200-2.400-6.400-5.600-4-4-2.300-5z"/></svg>'

function place({key}, pile) {
  const list = owned(pile,key), [best] = list
  if (!best) return `<span class="figurine missing" role="img" aria-label="${t('Noch leer','Still empty')}" style="--shape:url('${pictureOf({key})}')"><i class="figurine-shape"></i>${stand}</span>`
  const name = [objectName(key),...(best.edition==='colour' ? [] : [editionName(best.edition)])].join(' · ')
  return `<button class="figurine ${best.edition}" data-key="${key}" aria-label="${escape(name)}">${stand}<img src="${pictureOf(best)}" alt="" draggable="false" decoding="async">${
    list.length>1 ? `<span class="also">${editions.map(edition => `<i class="${edition}${list.some(one => one.edition===edition) ? ' got' : ''}"></i>`).join('')}</span>` : ''}</button>`
}

// What the machine has to say today
function state(shows, pile, now = Date.now()) {
  if (Object.keys(pile).length>=everything) return {count:0,text:t('Ausverkauft. Alle Figuren stehen in deiner Vitrine.','Sold out. All figures are in your cabinet.')}
  const count = tokens(shows,pile,now).length
  if (count) return {count,text:count===1 ? t('Du hast eine Marke.','You have one token.') : t(`Du hast ${count} Marken.`,`You have ${count} tokens.`)}
  return {count,text:pile[dayOf(now)] ? t('Die Marke von heute ist eingelöst. Morgen gibt es die nächste.','Today’s token is used. There is a new one tomorrow.') :
    t('Hake heute eine Folge oder ein Kapitel ab, dann bekommst du eine Marke.','Check off an episode or a chapter today to get a token.')}
}
// How many tokens are waiting for you. The navigation shows that with a dot.
export const waiting = shows => state(shows,collection()).count

const dyeOf = kind => coverColors({kind,design:[0]})
// The signs in the cabinet are small: "Pick Me Up" instead of "Pick Me Up, Infinite Gacha"
const shortName = show => (show?.name ?? '').split(/[:,]/)[0]
// Six capsules lie in the reel. The third one falls next and has the colour of its series.
function reelColours(count, next) {
  const paints = Object.keys(propChoices).filter(kind => kind!=='custom').map(kind => dyeOf(kind)[1])
  const list = Array.from({length:6},(_,i) => paints[(count*5+i*2)%paints.length])
  if (next) list[2] = dyeOf(figureOf(next.key).kind)[1]
  return list
}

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
function describe(shows, {day,key,edition}) {
  const pile = collection(), {kind} = figureOf(key), show = shows.find(one => one.kind===kind)
  const list = Object.entries(pile).sort(([,a],[,b]) => a.time-b.time), count = list.findIndex(([one]) => one===day)+1
  const first = day===welcome, until = first ? pile[day]?.time ?? Date.now() : dateOf(day).setHours(24)
  const reached = Object.entries(show?.seen ?? {}).filter(([,time]) => time<until).reduce((most,[n]) => Math.max(most,+n),1)
  return {
    name:objectName(key), series:show?.name ?? '', count:t(`Figur ${count} von ${everything}`,`Figure ${count} of ${everything}`),
    when:longDay(first ? dayOf(until) : day), what:first ? t('Deine erste Marke','Your first token') : watched(shows,day),
    token:first ? t('Deine erste Marke','Your first token') : day===dayOf(Date.now()) ? t('Marke von heute','Token of today') : t('Marke vom ','Token of ')+longDay(day),
    number:show ? numberOf(show,reached) : 1, paint:dyeOf(kind)[1], tints:reelColours(count-1,{key,edition})
  }
}

// --- Life ----------------------------------------------------------------------------------------------

const load = () => import(window.kassettoAssets?.['capsules/index.js'] ?? './capsules/index.js')
// Fills the section on the page of the card. "changed" is called when a token was used.
export function openCabinet(section, shows, changed) {
  let shop
  function paint() {
    const pile = collection(), {count,text} = state(shows,pile)
    const tiers = Object.keys(propChoices).filter(kind => kind!=='custom').map(kind => {
      const own = figures.filter(figure => figure.kind===kind), lit = own.some(({key}) => owned(pile,key).length), [back,dye] = dyeOf(kind)
      return `<div class="tier${lit ? ' lit' : ''}" style="--back:${back};--paint:${dye}"><i class="tier-light"></i><div class="figurines">${own.map(figure => place(figure,pile)).join('')}</div>
        <span class="tier-name"><b>${escape(shortName(shows.find(show => show.kind===kind)))}</b></span></div>`
    }).join('')
    section.innerHTML = `<h2>${t('Vitrine','Cabinet')} <span>${Object.keys(pile).length} / ${everything}</span></h2>
      <div class="shop"><div class="vendor"><button class="vend" aria-label="${escape(t('Kapselautomat','Capsule machine')+': '+text)}"${count ? '' : ' disabled'}></button>
        <div class="vendor-words">${count ? `<span class="tokens" aria-hidden="true">${coin.repeat(Math.min(5,count))}</span>` : ''}<p role="status">${text}</p>
          ${count ? `<button class="btn primary insert">${t('Marke einwerfen','Insert a token')}</button>` : ''}
          <small>${t('Jeder Tag mit einem Haken gibt eine Marke. Keine Figur kommt doppelt.','Every day with a check mark gives you a token. No figure comes twice.')}</small></div></div>
      <div class="showcase"><div class="tiers">${tiers}</div></div></div>`
    for (const button of $$('.figurine[data-key]',section)) button.onclick = () => look(button)
    for (const button of $$('.vend,.insert',section)) button.onclick = insert
    shop?.install($('.vend',section),reelColours(Object.keys(pile).length,next(pile)))
  }
  const next = pile => { const [day] = tokens(shows,pile); return day && draw(day,shows,pile) }
  // Both need the files of the machine.
  async function enter(options) {
    try {
      shop ??= await load()
      await shop.enter({label:one => describe(shows,one),...options})
    } catch (error) {
      console.error(error)
      notify(t('Der Automat ist gerade nicht erreichbar. Mit Internet klappt es wieder.','The machine is not available right now. It will work again once you are online.'))
      paint()
    }
  }
  const insert = () => enter({
    take() {
      const one = take(shows)
      if (one) changed()
      return one
    },
    left:() => tokens(shows,collection()).length*(Object.keys(collection()).length<everything),
    // The new figure stands in the cabinet, and its lamp is still off if it is the first one.
    home({key}) {
      paint()
      const spot = $(`[data-key="${key}"]`,section), tier = spot.closest('.tier')
      if ($$('.figurine[data-key]',tier).length===1 && Object.values(collection()).filter(one => one.key===key).length===1) tier.classList.remove('lit')
      spot.scrollIntoView({block:'center'})
      return spot
    }
  })
  const look = button => {
    const all = owned(collection(),button.dataset.key)
    enter({from:button,find:all[0],others:() => all,home:() => button})
  }
  paint()
  load().then(files => {
    shop = files
    if (section.isConnected) shop.install($('.vend',section),reelColours(Object.keys(collection()).length,next(collection())))
  }).catch(() => {})
}
