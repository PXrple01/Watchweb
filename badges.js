// Totals of all series together, and the special stickers that follow from them.
// Like the arc stickers they are not stored. They come from the watched episodes,
// so every device shows the same ones.
import { watchTime, tracker, moments, longestStreak } from './tracker.js'
import { completed, stats, highlight } from './ratings.js'

const dayOf = time => { const d = new Date(time); return [d.getFullYear(),d.getMonth(),d.getDate()].join('-') }

export function overview(shows, finds = 0, allFinds = Infinity) {
  const all = {shows:shows.length, started:0, finished:0, seconds:0, episodes:0, allEpisodes:0, films:0, allFilms:0, arcs:0, allArcs:0,
    fillers:0, ratings:0, average:null, tens:0, nineties:0, finds, allFinds, best:null, favourite:null}
  let sum = 0, liked = -1
  for (const show of shows) {
    const time = watchTime(show), {count,total,status} = tracker(show), summary = stats(show), {items,average} = summary.all
    all.seconds += time.watched
    all.episodes += count
    all.allEpisodes += total
    all.films += time.films
    all.allFilms += show.films.length
    all.arcs += show.arcs.filter(arc => completed(show,arc)).length
    all.allArcs += show.arcs.filter(arc => !arc.ongoing).length
    all.started += count>0
    all.finished += status==='done'
    for (const ep of show.episodes) if (show.seen[ep.n]) {
      all.fillers += ep.tag==='filler'
      all.nineties += !!ep.date && ep.date<'2000'
    }
    all.ratings += items.length
    all.tens += items.filter(item => item.score===10).length
    sum += items.reduce((total,item) => total+item.score,0)
    // A confirmed favourite wins against another episode with the same score.
    const {row,confirmed} = highlight(show,'episodes',summary)
    const points = row && row.score+confirmed*.01
    if (row && points>(all.best?.points ?? 0)) all.best = {show, episode:show.episodes[row.id-1], score:row.score, points}
    // Three ratings make a favourite series. Without them the watched time decides.
    const love = items.length>2 ? 1e9*average : time.watched
    if (count && love>liked) { liked = love; all.favourite = {show, average:items.length>2 ? average : null} }
  }
  if (all.ratings) all.average = sum/all.ratings
  const ticks = moments(shows), days = new Map()
  for (const {show,time} of ticks) {
    const day = days.get(dayOf(time)) ?? {count:0, shows:new Set()}
    day.count++
    day.shows.add(show)
    days.set(dayOf(time),day)
  }
  const hours = ticks.map(({time}) => new Date(time).getHours())
  const dates = ticks.map(({time}) => { const d = new Date(time); return [d.getMonth()+1,d.getDate()] })
  return {...all,
    first:Math.min(...shows.flatMap(show => [...Object.values(show.seen),...Object.values(show.filmSeen)])),
    streak:longestStreak(ticks.map(({time}) => time)),
    busiest:Math.max(0,...[...days.values()].map(day => day.count)),
    mixed:Math.max(0,...[...days.values()].map(day => day.shows.size)),
    late:hours.filter(hour => hour<4).length, early:hours.filter(hour => hour>=5 && hour<7).length,
    christmas:dates.filter(([month,day]) => month===12 && day>=24 && day<=26).length,
    newYear:dates.filter(([month,day]) => month===1 && day===1).length}
}

const day = 86400
// The number says how far you are, the goal when the sticker is yours.
const list = [
  {id:'first', motif:'footprints', name:['Erste Folge','First episode'], how:['Hake eine Folge ab','Check off an episode'], now:o=>o.episodes, goal:1},
  {id:'hundred', motif:'medal', name:['100 Folgen','100 episodes'], how:['Schau 100 Folgen','Watch 100 episodes'], now:o=>o.episodes, goal:100},
  {id:'fivehundred', motif:'trophy', name:['500 Folgen','500 episodes'], how:['Schau 500 Folgen','Watch 500 episodes'], now:o=>o.episodes, goal:500},
  {id:'thousand', motif:'crown', name:['1000 Folgen','1000 episodes'], how:['Schau 1000 Folgen','Watch 1000 episodes'], now:o=>o.episodes, goal:1000},
  {id:'day', motif:'watch', name:['Rund um die Uhr','Around the clock'], how:['Schau insgesamt 24 Stunden','Watch 24 hours in total'], now:o=>Math.floor(o.seconds/3600), goal:24},
  {id:'week', motif:'hourglass', name:['Ganze Woche','A whole week'], how:['Schau insgesamt 7 Tage','Watch 7 days in total'], now:o=>Math.floor(o.seconds/day), goal:7},
  {id:'ten', motif:'star', name:['Perfekt','Perfect'], how:['Vergib eine 10,0','Give a 10.0'], now:o=>o.tens, goal:1},
  {id:'critic', motif:'feather', name:['Kritiker','Critic'], how:['Gib 25 Bewertungen ab','Give 25 ratings'], now:o=>o.ratings, goal:25},
  {id:'arcs', motif:'award', name:['Sammler','Collector'], how:['Schließe 10 Arcs ab','Complete 10 arcs'], now:o=>o.arcs, goal:10},
  {id:'finished', motif:'flag', name:['Abspann','Credits'], how:['Schau eine Serie zu Ende','Finish a series'], now:o=>o.finished, goal:1},
  {id:'cinema', motif:'venetian-mask', name:['Kinogänger','Moviegoer'], how:['Schau 5 Filme','Watch 5 movies'], now:o=>o.films, goal:5},
  {id:'filler', motif:'shield', name:['Filler-Held','Filler hero'], how:['Halte 50 Filler-Folgen durch','Survive 50 filler episodes'], now:o=>o.fillers, goal:50},
  {id:'explorer', motif:'compass', name:['Entdecker','Explorer'], how:['Beginne jede Serie','Start every series'], now:o=>o.started, goal:o=>Math.max(2,o.shows)},
  {id:'nineties', motif:'rainbow', name:['Neunziger','Nineties'], how:['Schau eine Folge aus dem Jahr 1999','Watch an episode from 1999'], now:o=>o.nineties, goal:1},
  {id:'owl', motif:'moon-star', name:['Nachteule','Night owl'], how:['Hake zwischen 0 und 4 Uhr ab','Check one off between 0 and 4 am'], now:o=>o.late, goal:1},
  {id:'early', motif:'sunrise', name:['Frühaufsteher','Early bird'], how:['Hake zwischen 5 und 7 Uhr ab','Check one off between 5 and 7 am'], now:o=>o.early, goal:1},
  {id:'marathon', motif:'flame', name:['Doppel-Marathon','Double marathon'], how:['Schau 10 Folgen an einem Tag','Watch 10 episodes in a day'], now:o=>o.busiest, goal:10},
  {id:'trio', motif:'orbit', name:['Dreierpack','Three-pack'], how:['Schau 3 Serien an einem Tag','Watch 3 series in a day'], now:o=>o.mixed, goal:3},
  {id:'streak', motif:'sun', name:['Dranbleiber','Keeping at it'], how:['Schau 7 Tage in Folge','Watch 7 days in a row'], now:o=>o.streak, goal:7},
  {id:'month', motif:'infinity', name:['Unaufhaltsam','Unstoppable'], how:['Schau 30 Tage in Folge','Watch 30 days in a row'], now:o=>o.streak, goal:30},
  {id:'christmas', motif:'snowflake', name:['Weihnachtsfolge','Christmas episode'], how:['Schau eine Folge vom 24. bis 26. Dezember','Watch an episode from December 24 to 26'], now:o=>o.christmas, goal:1},
  {id:'newyear', motif:'sparkles', name:['Guter Vorsatz','New year’s resolution'], how:['Schau eine Folge am 1. Januar','Watch an episode on January 1'], now:o=>o.newYear, goal:1},
  {id:'detective', motif:'eye', name:['Detektiv','Detective'], how:['Finde 10 Easter Eggs','Find 10 Easter eggs'], now:o=>o.finds, goal:10},
  {id:'master', motif:'key-round', name:['Meisterdetektiv','Master detective'], how:['Finde alle Easter Eggs','Find all Easter eggs'], now:o=>o.finds, goal:o=>o.allFinds}
]

export const badges = totals => list.map((badge,index) => {
  const goal = typeof badge.goal==='function' ? badge.goal(totals) : badge.goal
  const now = Math.min(goal,badge.now(totals))
  return {...badge, index, goal, now, earned:now>=goal}
})
