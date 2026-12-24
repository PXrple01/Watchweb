// Rückspulen on the page itself: the slip between the years, the board with the souvenirs in
// the history and the way into the recap. The recap lives in rewind/ and only loads when
// somebody needs it.
import { $, $$, t, icon, locale, notify } from './ui.js'
import { still, glide } from './motion.js'
import { receipts } from './marathon.js'
import { showSlip } from './news.js'

// The portable page brings the files along.
const load = name => import(window.kassettoAssets?.[`rewind/${name}.js`] ?? `./rewind/${name}.js`)

// The editions you chose yourself, and on which days the slip already came. Only this device
// needs to know that.
const key = 'kassetto-rewind'
const remembered = () => { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }
const remember = change => { try { localStorage.setItem(key,JSON.stringify({...remembered(),...change})) } catch {} }

const numbersOf = async (shows, year, known) => (await load('facts')).yearFacts(shows,year,{receipts:receipts(),known})
const editionFor = async year => remembered().editions?.[year] ?? (await load('editions')).editionOf(year).id
// A number stays in one line with its word.
const count = (n, one, more) => n.toLocaleString(locale())+'\u00a0'+(n===1 ? one : more)
const spent = ({seconds, hours}) => hours ? count(hours,t('Stunde','hour'),t('Stunden','hours')) : count(Math.round(seconds/60),t('Minute','minute'),t('Minuten','minutes'))

// A series you added yourself brings no pictures along. The one of the best episode is looked up
// here, as it is on the page of the series, but nobody has to wait long for it.
async function withPicture(numbers, shows, pictures) {
  const {best} = numbers, show = best && !best.stills && shows.find(({id,userAdded}) => userAdded && id===best.id)
  if (!show) return numbers
  await Promise.race([pictures(show),new Promise(done => setTimeout(done,1500))])
  const {stills} = show.episodes[best.n-1]
  return stills ? {...numbers,best:{...best,stills}} : numbers
}

// "visit" opens the place of an episode, "pictures" looks for the pictures of a series, and
// "changed" is called when the board has to be drawn again.
export async function openYear(year, shows, {visit, changed, pictures}) {
  try {
    const [{openRewind},numbers] = await Promise.all([load('index'),numbersOf(shows,year).then(numbers => withPicture(numbers,shows,pictures))])
    await openRewind(numbers,{edition:await editionFor(year),visit,keep(year, edition) {
      remember({editions:{...remembered().editions,[year]:edition}})
      landing = year
      if (location.hash==='#verlauf') changed()
      else location.hash = 'verlauf'
    }})
    remember({told:{year,done:true}})
  } catch {
    // Offline before the first use
    notify(t('Zum Rückspulen brauchst du beim ersten Mal Internet.','You need to be online to rewind for the first time.'))
  }
}

// --- The slip ---

// It comes between 27 December and the end of January, on three days at most. Once you have
// opened it or put it away, it does not come back.
export async function unwatchedYear(shows, now = Date.now()) {
  const date = new Date(now), month = date.getMonth(), year = date.getFullYear()-(month===0)
  const {told} = remembered(), known = told?.year===year && (told.done || told.days.length>2 || told.days.includes(date.toDateString()))
  if (month!==11 && month!==0 || known) return
  return (await load('facts')).years(shows,now).includes(year) ? year : undefined
}

export async function showYear(year, shows, options) {
  const [{souvenir},numbers,edition] = await Promise.all([load('souvenirs'),numbersOf(shows,year),editionFor(year)])
  const {told} = remembered(), picture = document.createElement('span'), {episodes,chapters} = numbers
  picture.className = 'news-cover news-souvenir'
  picture.innerHTML = souvenir(edition,numbers)
  remember({told:{year,days:[...(told?.year===year ? told.days : []),new Date().toDateString()]}})
  showSlip(t('Rückspulen','Rewind'),[{picture,name:t(`Dein Jahr ${year}`,`Your year ${year}`),
    line:spent(numbers)+' · '+(episodes ? count(episodes,t('Folge','episode'),t('Folgen','episodes')) : count(chapters,t('Kapitel','chapter'),t('Kapitel','chapters'))),
    go:t('Abspielen','Play'),act:() => openYear(year,shows,options)}],{settled:() => remember({told:{year,done:true}})})
}

// --- The board in the history ---

// The souvenir you have just put there. It lands when the board is drawn.
let landing

export async function renderYears(box, shows, options) {
  box.innerHTML = `<h2>${t('Rückspulen','Rewind')}</h2><p>${t('Ab dem 27. Dezember kannst du dein Jahr zurückspulen. Jedes Jahr kommt eine neue Ausgabe, und ein Andenken bleibt hier stehen.',
    'From 27 December on, you can rewind your year. Every year brings a new edition, and a souvenir stays here.')}</p><ol class="years-row"></ol>`
  const row = $('ol',box), now = Date.now(), thisYear = new Date(now).getFullYear()
  try {
    const [{years,opens},{souvenir}] = await Promise.all([load('facts'),load('souvenirs')]), known = new Map()
    const made = await Promise.all(years(shows,now).map(async year => ({year,numbers:await numbersOf(shows,year,known),edition:await editionFor(year)})))
    const next = now<opens(thisYear) ? thisYear : thisYear+1, days = Math.ceil((opens(next)-now)/864e5)
    row.innerHTML = made.map(({year,numbers,edition}) => `<li><button class="year" data-year="${year}" aria-label="${t('Dein Jahr','Your year')} ${year}, ${spent(numbers)}: ${t('Abspielen','Play')}">
        ${souvenir(edition,numbers)}<span><b>${year}</b><small>${spent(numbers)}</small></span></button></li>`).join('')+
      `<li class="year-next"><i>${icon('rotate-ccw')}</i><span><b>${next}</b><small>${days>31 ? t('ab 27. Dezember','from 27 December') : days<2 ? t('ab morgen','from tomorrow') : t(`noch ${days} Tage`,`${days} days to go`)}</small></span></li>`
  } catch {
    row.innerHTML = `<li class="years-offline">${t('Die Andenken siehst du, sobald du wieder online bist.','You will see the souvenirs as soon as you are back online.')}</li>`
  }
  // The newest one stands at the end.
  row.scrollLeft = row.scrollWidth
  for (const button of $$('.year',row)) button.onclick = () => openYear(+button.dataset.year,shows,options)
  const fresh = landing && $(`[data-year="${landing}"]`,row)
  landing = undefined
  if (!fresh) return
  box.scrollIntoView({block:'center'})
  fresh.focus({preventScroll:true})
  if (!still()) $('svg',fresh).animate([{transform:'translateY(-90px) rotate(-7deg)',opacity:0},{transform:'rotate(2deg)',opacity:1,offset:.55},{transform:'translateY(-9px) rotate(-1deg)',offset:.75},{transform:'none'}],{duration:820,easing:glide})
}
