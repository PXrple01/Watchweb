// The freeze-frame quiz. An instant photo lies under your member card. You pull it out, and a
// picture from an episode you have seen slowly becomes sharp. Which one was it? The rules are
// here, the dark room with the photo is in quiz/.
import { notify, t } from './ui.js'
import { isManga } from './tracker.js'

// Only what you have seen, so nothing is given away. Chapters of a manga have no pictures.
export const known = shows => shows.filter(show => !isManga(show))
  .map(show => ({show,episodes:show.episodes.filter(ep => show.seen[ep.n] && ep.stills?.length)}))
  .filter(({episodes}) => episodes.length)
// Four answers need four episodes. Before that no photo lies under the card.
export const enough = shows => known(shows).reduce((sum,{episodes}) => sum+episodes.length,0)>=4

function shuffled(list, random) {
  const cards = [...list]
  for (let i = cards.length-1; i>0; i--) {
    const other = Math.floor(random()*(i+1))
    ;[cards[i],cards[other]] = [cards[other],cards[i]]
  }
  return cards
}

// "asked" remembers the episodes you already had. A long series is asked more often than a short
// one, but not all the time. The wrong answers come from the same series and, if there are
// enough, from other arcs. So the picture decides and not the look of a series.
export function question(shows, asked = new Set(), random = Math.random) {
  if (!enough(shows)) return
  const lists = known(shows), name = (show, ep) => show.id+' '+ep.n
  const fresh = () => lists.map(({show,episodes}) => ({show,episodes:episodes.filter(ep => !asked.has(name(show,ep)))})).filter(({episodes}) => episodes.length)
  let open = fresh()
  if (!open.length) {
    asked.clear()
    open = fresh()
  }
  const weight = ({episodes}) => Math.sqrt(episodes.length)
  let dice = random()*open.reduce((sum,list) => sum+weight(list),0)
  const {show,episodes} = open.find(list => (dice -= weight(list))<0) ?? open.at(-1)
  const episode = episodes[Math.floor(random()*episodes.length)]
  asked.add(name(show,episode))
  const others = shuffled(lists.find(list => list.show===show).episodes.filter(ep => ep!==episode),random), arcs = new Set([episode.arc])
  const apart = others.filter(ep => !arcs.has(ep.arc) && arcs.add(ep.arc))
  const wrong = [...new Set([...apart,...others])].map(episode => ({show,episode}))
  if (wrong.length<3) wrong.push(...shuffled(lists.filter(list => list.show!==show).flatMap(({show,episodes}) => episodes.map(episode => ({show,episode}))),random))
  return {show,episode,choices:shuffled([{show,episode},...wrong.slice(0,3)],random)}
}

export const riddle = () => t('Welche Folge war das?','Which episode was it?')
// The photo under the card and the one in the room look the same.
export const instant = words => `<span class="instant-view"></span><b>${words}</b>`
export const instantUnder = shows => enough(shows) ? `<button class="instant" aria-label="${t('Standbild-Quiz','Freeze-frame quiz')} · ${riddle()}">${instant(riddle())}</button>` : ''

const load = () => import(window.kassettoAssets?.['quiz/index.js'] ?? './quiz/index.js')
export const prepareQuiz = () => load().then(({prepare}) => prepare())
// "visit" opens an episode on the page of its series.
export async function openQuiz(shows, visit) {
  try {
    const {show} = await load()
    await show(shows,visit)
  } catch (error) {
    console.error(error)
    notify(t('Das klappt gerade nicht. Mit Internet geht es wieder.','This is not available right now. It will work again once you are online.'))
  }
}
