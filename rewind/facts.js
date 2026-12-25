// The numbers of one year. They come from the check marks and ratings that are saved
// anyway, so the recap needs no list of its own and works for every year that is over.
//
// The result is plain data: names, numbers and times. The editions make pictures of it.
import { runtime, isManga, tracker, longestStreak } from '../tracker.js'
import { completed } from '../ratings.js'
import { sessions, watched } from '../marathon.js'

const yearOf = time => new Date(time).getFullYear()
const sum = (list, value) => list.reduce((total,item) => total+value(item),0)
const most = (list, value) => list.reduce((best,item) => best && value(best)>=value(item) ? best : item,null)
const mean = scores => scores.length ? sum(scores,score => Math.round(score*10))/scores.length/10 : null

// All check marks of a title. Marks with the same time were set together.
function marks(show) {
  const films = new Map((show.films ?? []).map(film => [String(film.id),film])), same = new Map()
  const list = [
    ...Object.entries(show.seen).filter(([n]) => show.episodes[n-1]).map(([n,time]) =>
      ({show, n:Number(n), time, seconds:runtime(show,show.episodes[n-1])})),
    ...Object.entries(show.filmSeen ?? {}).filter(([id]) => films.has(id)).map(([id,time]) =>
      ({show, film:films.get(id), time, seconds:films.get(id).minutes*60}))
  ]
  for (const {time} of list) same.set(time,(same.get(time) ?? 0)+1)
  return list.map(mark => ({...mark, together:same.get(mark.time)}))
}

// Whoever marks more than this in one go enters an old series. It was not watched this year.
const old = 60
const starts = shows => Math.min(...shows.flatMap(show => [...Object.values(show.seen),...Object.values(show.filmSeen ?? {})]))

// The recap opens in the quiet days between the years and needs a few check marks.
export const opens = year => new Date(year,11,27).getTime()
export function years(shows, now = Date.now()) {
  const first = yearOf(starts(shows)), list = []
  if (!Number.isFinite(first)) return list
  for (let year=first; year<=yearOf(now); year++) {
    if (now>=opens(year) && sum(shows,show => marksOf(show,year,first).length)>=10) list.push(year)
  }
  return list
}
// In the first year everything counts that you brought along.
const marksOf = (show, year, first) => marks(show).filter(({time,together}) => yearOf(time)===year && (year===first || together<=old))

// Some episodes are only called by their number: those of a series you added yourself, and new
// ones whose title is not known yet. A number alone says nothing, so the series lends its name.
const numbered = /^(Folge|Episode|Kapitel|Chapter) [\d.]+$/
const self = show => ({id:show.id, name:show.name, kind:show.kind, design:[...(show.design ?? [0,0,0])], manga:isManga(show)})
const point = ({show, n, film, time}) => {
  const {title,en,no = n,arc,stills,untitled} = film ? {title:film.name,en:film.en} : show.episodes[n-1]
  return {...self(show), n, no, film:!!film, title, en, time, untitled:!!untitled || numbered.test(title),
    ...(arc && !show.staged && {arc:{name:arc.name,en:arc.en}}), ...(stills && {stills})}
}

function partOf(show, list) {
  const episodes = list.filter(mark => mark.n), scores = episodes.map(({n}) => show.ratings?.episodes[n]).filter(Boolean)
  const all = marks(show).map(({time}) => time), times = list.map(({time}) => time)
  return {
    ...self(show), count:episodes.length, films:list.length-episodes.length, seconds:sum(list,mark => mark.seconds),
    rated:scores.length, average:mean(scores), total:show.episodes.length, seen:Object.keys(show.seen).length,
    began:Math.min(...all)===Math.min(...times), finished:tracker(show).status==='done' && Math.max(...all)===Math.max(...times)
  }
}

// What the song of the year is made of: every episode of a title from this year, the arcs they
// belong to and your ratings. The song itself is written in soundtrack/year.js.
function tuneOf(show, list) {
  const arcs = [], places = new Map(), ratings = show.ratings ?? {episodes:{},arcs:{}}
  const episodes = list.filter(mark => mark.n).sort((a,b) => a.n-b.n).map(({n}) => {
    const {title,en,no = n,arc,tag,untitled} = show.episodes[n-1], score = ratings.episodes[n]
    if (arc && !places.has(arc)) {
      places.set(arc,arcs.length)
      arcs.push({...(!show.staged && {name:arc.name,en:arc.en}), score:ratings.arcs[arc.id] ?? null})
    }
    // Only what you rated can become a favourite that is called by its title.
    return {n, no, ...(arc && {arc:places.get(arc)}), ...(tag && {tag}), ...(score && {score, title, en, untitled:!!untitled || numbered.test(title)})}
  })
  return {...self(show), scores:Object.values(ratings.episodes).filter(Boolean), arcs, episodes}
}

// What only real times can tell. A few days in December are not a year yet.
function clock(alone) {
  const months = Array.from({length:12},() => ({count:0,seconds:0})), daily = months.map((_,i) => Array(new Date(new Date(alone[0]?.time ?? 0).getFullYear(),i+1,0).getDate()).fill(0)), days = new Map(), weekdays = Array(7).fill(0), hours = Array(24).fill(0)
  for (const {time,seconds} of alone) {
    const date = new Date(time), month = months[date.getMonth()], day = new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime()
    month.count++
    daily[date.getMonth()][date.getDate()-1]++
    month.seconds += seconds
    days.set(day,(days.get(day) ?? 0)+1)
    weekdays[date.getDay()]++
    hours[date.getHours()]++
  }
  if (months.filter(({count}) => count).length<3) return null
  const inOrder = [...alone].sort((a,b) => a.time-b.time)
  const nights = sessions(inOrder.filter(mark => mark.n && !isManga(mark.show))).map(list => watched(list,mark => mark.seconds))
  const night = most(nights,list => list.length), [day,count] = most([...days],([,count]) => count)
  const late = inOrder.filter(({time}) => new Date(time).getHours()<5)
  const minutes = ({time}) => new Date(time).getHours()*60+new Date(time).getMinutes()
  const share = (from, to) => sum(hours.slice(from,to),n => n)/alone.length
  return {
    months, daily, strongest:months.indexOf(most(months,month => month.seconds)), days:days.size, weekdays, hours,
    streak:longestStreak(alone.map(({time}) => time)), busiest:{time:day,count},
    owl:share(0,5)+share(23,24), early:share(5,10),
    first:point(inOrder[0]), latest:late.length ? point(most(late,minutes)) : null,
    night:night?.length>2 ? {
      start:night[0].time-night[0].seconds*1000, end:night.at(-1).time, count:night.length, seconds:sum(night,mark => mark.seconds),
      names:[...new Set(night.map(({show}) => show.name))], from:point(night[0]), to:point(night.at(-1))
    } : null
  }
}

// Which kind of viewer you were. Every kind has a goal, and the one that you beat by far wins.
// The kinds of the last two years only return if there is no other.
const kinds = {
  distance:f => sum(f.series.filter(({total}) => total>300),part => part.count)/f.episodes/.7,
  owl:f => f.times && f.times.owl/.25,
  early:f => f.times && f.times.early/.25,
  marathon:f => f.times && f.times.busiest.count/10,
  zapper:f => f.series.filter(({count}) => count>4).length/4*(f.series[0]?.share<.5),
  reader:f => f.chapters/(f.episodes+f.chapters)/.55,
  judge:f => f.ratings>=25 && f.ratings/(f.episodes+f.chapters)/.35,
  finisher:f => f.list.filter(({finished}) => finished).length/2,
  steady:f => f.times && f.times.streak/14,
  gourmet:f => f.ratings>=10 && (f.average-6.5)/1.9
}
function kindOf(facts, recent) {
  const all = Object.entries(kinds).map(([id,points]) => ({id,points:points(facts) || 0})).sort((a,b) => b.points-a.points)
  return (all.find(({id,points}) => points>=1 && !recent.includes(id)) ?? all.find(({points}) => points>=1) ?? {id:'gourmet'}).id
}

// The kind depends on the years before. "known" keeps them, so nobody counts them twice.
export function yearFacts(shows, year, {now = Date.now(), receipts = {}, known = new Map()} = {}) {
  if (known.has(year)) return known.get(year)
  const first = yearOf(starts(shows)), whole = year===first
  const lists = shows.map(show => ({show, list:marksOf(show,year,first)})).filter(({list}) => list.length)
  const all = lists.flatMap(({list}) => list)
  const parts = lists.map(({show,list}) => partOf(show,list)).sort((a,b) => b.seconds-a.seconds)
  const series = parts.filter(({manga}) => !manga), books = parts.filter(({manga}) => manga), list = series.length ? series : books
  // Hours belong to the series, as on the member card. Without any, the time of reading counts.
  const seconds = sum(list,part => part.seconds), hours = Math.round(seconds/3600)
  for (const part of parts) part.share = part.seconds/sum(part.manga ? books : series,other => other.seconds)

  const episodes = all.filter(mark => mark.n)
  const scored = episodes.flatMap(mark => {
    const score = mark.show.ratings?.episodes[mark.n]
    // A favourite that you confirmed yourself wins against the same score.
    return score ? [{mark, score, points:score+(mark.show.picks?.episodes===mark.n)*.01}] : []
  }).sort((a,b) => b.points-a.points || a.mark.time-b.mark.time || a.mark.n-b.mark.n)
  const rating = ({mark,score}) => ({...point(mark),score})
  const arcs = lists.flatMap(({show,list}) => (show.arcs ?? []).filter(arc => {
    const last = Math.max(...arc.members.map(n => show.seen[n] ?? 0))
    return completed(show,arc) && list.some(mark => mark.n && mark.time===last && arc.members.includes(mark.n))
  }).map(arc => ({...self(show), arc:{name:arc.name,en:arc.en}, length:arc.members.length, staged:!!show.staged, score:show.ratings?.arcs[arc.id] ?? null})))
  // The title with the most hours comes last. Three episodes are no verse yet.
  const heard = parts.filter(({count}) => count), verses = heard.some(({count}) => count>3) ? heard.filter(({count}) => count>3) : heard
  const song = verses.sort((a,b) => (b===list[0])-(a===list[0]) || b.seconds-a.seconds).slice(0,5).reverse()
    .map(({id}) => lists.find(({show}) => show.id===id)).map(({show,list}) => tuneOf(show,list))
  const dated = episodes.filter(({show,n}) => !isManga(show) && show.episodes[n-1].date)
  const marathons = Object.values(receipts).filter(({start}) => yearOf(start)===year)

  const facts = {
    year, whole, from:new Date(year,0,1).getTime(), until:Math.min(now,new Date(year,11,31,12).getTime()),
    seconds, hours, days:Math.floor(hours/24), rest:hours%24,
    episodes:sum(series,part => part.count), films:sum(series,part => part.films), chapters:sum(books,part => part.count),
    ratings:scored.length, average:mean(scored.map(({score}) => score)), tens:scored.filter(({score}) => score===10).length,
    series, books, list, top:list[0], song, arcs, arc:most(arcs.filter(({score,staged}) => score && !staged),arc => arc.score),
    best:scored.length ? rating(scored[0]) : null,
    ...(scored.length>4 && {middle:rating(scored[scored.length>>1]), worst:rating(scored.at(-1))}),
    fillers:dated.filter(({show,n}) => show.episodes[n-1].tag==='filler').length,
    oldest:dated.length ? Math.min(...dated.map(({show,n}) => Number(show.episodes[n-1].date.slice(0,4)))) : null,
    // Old series that were only entered this year
    added:whole ? 0 : sum(shows,show => marks(show).filter(({time,together}) => yearOf(time)===year && together>old).length),
    marathons:{count:marathons.length, longest:Math.max(0,...marathons.map(bon => sum(bon.shows,part => part.episodes.length)))},
    times:clock(all.filter(({together}) => together===1)), before:null
  }
  const last = year>first && years(shows,new Date(year-1,11,31).getTime()).includes(year-1) && yearFacts(shows,year-1,{now,receipts,known})
  if (last) facts.before = {seconds:last.seconds, hours:last.hours, episodes:last.episodes, chapters:last.chapters, type:last.type, earlier:last.before?.type}
  facts.type = kindOf(facts,[facts.before?.type,facts.before?.earlier])
  known.set(year,facts)
  return facts
}
