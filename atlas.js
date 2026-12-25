// The maps on the page itself: the folded map above the arcs and the way into the big one. The
// maps are drawn in maps/ and only load when somebody looks at the arcs.
import { $, t, icon, escape, titleOf, notify } from './ui.js'
import { tracker } from './tracker.js'
import { completed } from './ratings.js'
import { later } from './idle.js'

// The portable page brings the files along.
const load = () => import(window.kassettoAssets?.['maps/index.js'] ?? './maps/index.js')

// What the map is called and how it looks from outside: the paper, the lines, the letters and
// the sign with its main colour. A sign is a list of shapes between -50 and 50: colour, path and,
// if it is only a line, its width. Without a sign the map has a compass. How the map looks
// inside is written in the file of the same name in maps/.
const dark = '#1a1216'
export const sheets = {
  onepiece:{name:['Seekarte','Sea chart'],fill:'#8ccfc7',line:'#2b7f8d',star:'#e0452f',letters:'#fbf2dc'},
  naruto:{name:['Bildrolle','Picture scroll'],fill:'#2b5a57',line:'#e8b548',star:'#ef7c25',letters:'#f9eed6',rolled:true},
  bleach:{name:['Nachtplan','Map of the night'],fill:'#1c2f74',line:'#5f8fe6',star:'#ff7d2e',letters:'#f4f8ff',
    sign:[['letters','M14 -44A46 46 0 1 0 44 24A38 38 0 0 1 14 -44Z'],['star','M22 -26L27 -13L40 -8L27 -3L22 10L17 -3L4 -8L17 -13Z']]},
  ippo:{name:['Laufstrecke','Running route'],fill:'#c8482f',line:'#f3a477',star:'#ffdc82',letters:'#fbeed6',
    sign:[['star','M-7 -50H7V-34H-7Z M25 -38L36 -28L30 -21L19 -31Z'],['star','M-39 9A39 39 0 0 1 39 9A39 39 0 0 1 -39 9Z'],['letters','M-28 9A28 28 0 0 1 28 9A28 28 0 0 1 -28 9Z'],['dark','M0 9V-11 M0 9L11 15',6]]},
  monster:{name:['Streckennetz','Railway map'],fill:'#35597f',line:'#86b3c4',star:'#d33a3c',letters:'#f5ecd8',
    sign:[['letters','M-46 34H-18L22 -34H46',9],['star','M-44 -30H-14L14 26H46',11],['letters','M-10 2A9 9 0 0 1 8 2A9 9 0 0 1 -10 2Z M-51 -30A8 8 0 0 1 -35 -30A8 8 0 0 1 -51 -30Z M36 26A8 8 0 0 1 52 26A8 8 0 0 1 36 26Z']]},
  fmab:{name:['Transmutationskreis','Transmutation circle'],fill:'#22315e',line:'#6f9fdc',star:'#f0b83c',letters:'#fff3d6',
    sign:[['star','M-47 0A47 47 0 0 1 47 0A47 47 0 0 1 -47 0Z',5],['star','M0 -41L14 38.5L-26.400 -31.400L35.500 20.500L-40.400 -7.100L40.400 -7.100L-35.500 20.500L26.400 -31.400L-14 38.500Z',3],['letters','M-10 0A10 10 0 0 1 10 0A10 10 0 0 1 -10 0Z']]},
  bluelock:{name:['Turnierbaum','Tournament tree'],fill:'#1a2160',line:'#4a5bea',star:'#d9f43a',letters:'#f4f1e4',
    sign:[['star','M-42 46V22H-18V46 M18 46V22H42V46 M-30 22V-2H30V22 M0 -2V-18',7],['letters','M-17 -33A17 17 0 0 1 17 -33A17 17 0 0 1 -17 -33Z'],['dark','M0 -41L7.600 -35.500L4.700 -26.500H-4.700L-7.600 -35.500Z']]},
  pickmeup:{name:['Turmriss','Plan of the tower'],fill:'#8c1f36',line:'#d9695a',star:'#ffc533',letters:'#fdeccb',
    sign:[['letters','M-29 48L-25 22H25L29 48Z M-21 22L-18 -4H18L21 22Z M-14 -4L-12 -26H12L14 -4Z'],['star','M-18 -26L0 -52L18 -26Z'],['dark','M-6 48V36A6 6 0 0 1 6 36V48Z M-4 14V6A4 4 0 0 1 4 6V14Z M-3 -10V-17A3 3 0 0 1 3 -17V-10Z']]},
  overgeared:{name:['Grubenriss','Plan of the mine'],fill:'#4d2a7a',line:'#9a6fd0',star:'#f2a13a',letters:'#f7ead0',
    sign:[['letters','M-38 36L-32 42L28 -18L22 -24Z'],['star','M50 -18L38 -6L10 -34L22 -46Z'],['letters','M38 36L32 42L-28 -18L-22 -24Z'],['star','M-52 2Q-52 -28 -39 -39T2 -52Q-17 -38 -27 -27T-52 2Z']]}
}
export const hasMap = show => Object.hasOwn(sheets,show.kind) && show.arcs.length>0

// A place is white until you have been there. While you are there it is half printed.
export function survey(show) {
  const {next} = tracker(show), tones = {}
  for (const arc of show.arcs) {
    const seen = arc.members.some(n => show.seen[n])
    tones[arc.id] = !seen ? 0 : completed(show,arc) ? 1 : .5
  }
  const here = show.arcs.find(arc => arc.members.includes(next)) ?? show.arcs.at(-1)
  return {tones,here:here.id}
}

// A small picture of the folded sheet
const cover = sign => `<path class="fold" d="M52 5l8 3v75l-8 2zM44 4l8 2v76l-8 2z"/><path class="front" d="M3 3h46v82H3z"/>
      <path class="coast" d="M26 24c9-1 15 5 14 13s-4 15-13 15-16-6-15-15 6-12 14-13ZM26 17c14-1 22 9 21 20s-7 22-20 22S6 49 7 37s8-19 19-20ZM25 10c18-1 24 10 24 19M3 25c4-9 11-14 22-15M3 55c5 8 13 12 24 12s18-4 22-12"/>
      <path class="edge" d="M6.500 6.500h39v75h-39z"/>
      ${sign ? `<g class="sign" transform="translate(26 38) scale(.35)">${sign.map(([tint,d,wide]) => `<path style="${wide ? `fill:none;stroke-width:${wide};stroke` : 'fill'}:${tint==='dark' ? dark : `var(--${tint})`}" d="${d}"/>`).join('')}</g>` :
        '<path class="star" d="m26 21 3.500 13.500L43 38l-13.500 3.500L26 55l-3.500-13.500L9 38l13.500-3.500z"/><circle cx="26" cy="38" r="5.500"/><circle class="hub" cx="26" cy="38" r="1.800"/>'}
      <path class="words" d="M14 70h24M18 75.500h16"/>`
// and of a picture scroll with its two rollers
const rolls = () => `<path class="fold" d="M27 15h12v58H27z"/>${[24.500,41.500].map((x,i) => `<g class="roll" style="--way:${i ? 1 : -1}"><path class="rod" d="M${x-2} 7h4v75h-4z"/>
      <path class="knob" d="M${x-4.500} 9q-1.500-7 4.500-7t4.500 7zM${x-4.500} 80q-1.500 7 4.500 7t4.500-7z"/><path class="front" d="M${x-8} 12h16v65h-16z"/>
      <path class="coast" d="${[0,1,2,3,4,5].map(n => `M${x-8} ${24+n*8}a4 4 0 0 1 8 0a4 4 0 0 1 8 0`).join('')}"/><path class="shade" d="M${x+3} 12h5v65h-5z"/><path class="band" d="M${x-8} 12h16v4h-16zM${x-8} 73h16v4h-16z"/>
      ${i ? '' : `<path class="slip" d="M${x-3.500} 21h7v30h-7z"/><path class="writing" d="M${x} 25v4M${x-1.500} 33h3M${x} 37v4M${x-1.500} 45h3"/>`}</g>`).join('')}`

export function folded(show) {
  const {name,fill,line,star,letters,sign,rolled} = sheets[show.kind], {tones,here} = survey(show), all = show.arcs.length
  const been = Object.values(tones).filter(tone => tone===1).length, arc = show.arcs.find(({id}) => id===here)
  return `<span class="map-picture" style="--fill:${fill};--line:${line};--star:${star};--letters:${letters}"><svg viewBox="0 0 66 88" aria-hidden="true">
      ${rolled ? rolls() : cover(sign)}</svg></span>
    <span class="map-text"><small>${t(...name)}</small><b>${rolled ? t('Rolle aufrollen','Unroll the scroll') : t('Karte auffalten','Unfold the map')}</b>
      <span>${been===all ? t(`Alle ${all} Orte bereist`,`All ${all} places visited`) : !been && !tones[here] ? t('Noch ganz weiß. Jeder Ort bekommt Farbe, wenn du dort warst.','Still white. Every place gets its colour once you have been there.') :
        t('Du bist hier: ','You are here: ')+escape(titleOf(arc))+' · '+t(`${been} von ${all} Orten bereist`,`${been} of ${all} places visited`)}</span></span>
    ${icon('expand')}`
}

// While you look at the arcs the map can already be fetched. Without a connection it is no loss.
export const prepareMap = show => later('map',[() => { load().then(({fetchMap}) => fetchMap(show)).catch(() => {}) }])

let opening = false
export async function unfold(show, from, options) {
  if (opening) return
  opening = true
  try {
    const {openMap} = await load()
    await openMap(show,sheets[show.kind],{from,...options})
  } catch {
    // Offline before the first use
    $('.map-view')?.remove()
    notify(t('Für die Karte brauchst du beim ersten Mal Internet.','You need to be online to open the map for the first time.'))
  }
  opening = false
}
