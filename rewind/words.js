// What the recap says in both languages: the kinds of viewers and the questions to guess.
import { t, locale, titleOf } from '../ui.js'

export const whole = n => Math.round(n).toLocaleString(locale())
export const point = (n, digits = 1) => n==null ? '–' : n.toLocaleString(locale(),{minimumFractionDigits:digits,maximumFractionDigits:digits})
export const many = (n, one, more) => whole(n)+' '+(Math.round(n)===1 ? one : more)
export const episodes = n => many(n,t('Folge','episode'),t('Folgen','episodes'))
export const chapters = n => many(n,t('Kapitel','chapter'),t('Kapitel','chapters'))
export const hours = n => many(n,t('Stunde','hour'),t('Stunden','hours'))
export const amount = part => part.manga ? chapters(part.count) : episodes(part.count)
// For everything that counts both
const entries = (f, n) => f.chapters ? many(n,t('Eintrag','entry'),t('Einträge','entries')) : episodes(n)
export const month = (i, form = 'long') => new Date(2026,i,15).toLocaleDateString(locale(),{month:form})
export const weekday = (i, form = 'long') => new Date(2026,1,1+i).toLocaleDateString(locale(),{weekday:form})
export const day = (time, form = {day:'numeric',month:'long'}) => new Date(time).toLocaleDateString(locale(),form)
export const clock = time => new Date(time).toLocaleTimeString(locale(),{hour:t('2-digit','numeric'),minute:'2-digit'})
// "Folge 35" or "Kapitel 58.5", and for a movie nothing at all. The number stays with its word.
export const place = item => item.film ? t('Film','Movie') : (item.manga ? t('Kapitel','Chapter') : t('Folge','Episode'))+'\u00a0'+item.no
export const title = item => item.untitled ? item.name : titleOf(item)
// Chapters without a title need their number, otherwise nobody knows which one is meant.
const label = item => item.untitled ? `${item.name}, ${place(item)}` : title(item)
export const list = names => new Intl.ListFormat(locale()).format(names)

// --- The kinds of viewers, see facts.js -----------------------------------------------

const percent = value => Math.round(value*100)
export const kinds = {
  distance:f => {
    const far = percent(share(f,part => part.total>300))
    return {name:t('Langstrecke','Long haul'), text:t(
      `${far<100 ? `${far} von 100 deiner Folgen kommen` : 'Alle deine Folgen kommen'} aus Serien mit mehr als 300 Folgen. Wo andere aussteigen, läufst du dich gerade warm.`,
      `${far<100 ? `${far} out of 100 of your episodes come` : 'All of your episodes come'} from series with more than 300. Where others get off, you are just warming up.`)}
  },
  owl:f => ({name:t('Nachteule','Night owl'), text:t(
    `${percent(f.times.owl)} von 100 Folgen hast du nach 23 Uhr abgehakt. Der Morgen musste warten.`,
    `You checked off ${percent(f.times.owl)} out of 100 episodes after 11 pm. The morning had to wait.`)}),
  early:f => ({name:t('Frühschicht','Early shift'), text:t(
    `${percent(f.times.early)} von 100 Folgen waren vor 10 Uhr morgens fertig. Kaffee, Decke, Vorspann.`,
    `${percent(f.times.early)} out of 100 episodes were done before 10 am. Coffee, blanket, opening.`)}),
  marathon:f => ({name:t('Dauerläufer','Marathoner'), text:t(
    `${entries(f,f.times.busiest.count)} an einem einzigen Tag. „Nur noch eine“ war bei dir nie nur eine.`,
    `${entries(f,f.times.busiest.count)} in a single day. “Just one more” was never just one.`)}),
  zapper:f => ({name:t('Zapper','Channel hopper'), text:t(
    `${f.series.filter(({count}) => count>4).length} Serien nebeneinander, und keine kam zu kurz. Deine Fernbedienung braucht neue Batterien.`,
    `${f.series.filter(({count}) => count>4).length} series side by side, and none was left out. Your remote needs new batteries.`)}),
  reader:f => ({name:t('Leseratte','Bookworm'), text:t(
    `${chapters(f.chapters)} gelesen, ${episodes(f.episodes)} geschaut. Du blätterst lieber, als dass du zusiehst.`,
    `${chapters(f.chapters)} read, ${episodes(f.episodes)} watched. You would rather turn pages than look on.`)}),
  judge:f => ({name:t('Punktrichter','Judge'), text:t(
    `${whole(f.ratings)} Bewertungen in einem Jahr. An dir kommt keine Folge ohne Note vorbei.`,
    `${whole(f.ratings)} ratings in one year. No episode gets past you without a score.`)}),
  finisher:f => ({name:t('Zielgerade','Finisher'), text:t(
    `${f.list.filter(({finished}) => finished).length} Serien zu Ende gebracht. Du gehst erst, wenn der Abspann durch ist.`,
    `${f.list.filter(({finished}) => finished).length} series brought to an end. You only leave when the credits are over.`)}),
  steady:f => ({name:t('Dranbleiber','Regular'), text:t(
    `${f.times.streak} Tage hintereinander geschaut. Auf dich kann sich jede Serie verlassen.`,
    `You watched on ${f.times.streak} days in a row. Every series can rely on you.`)}),
  gourmet:f => ({name:t('Genießer','Gourmet'), text:f.ratings>=10 ? t(
    `Deine Noten liegen im Schnitt bei ${point(f.average)}. Du schaust nicht alles, aber was du schaust, sitzt.`,
    `Your average score is ${point(f.average)}. You do not watch everything, but what you watch is right.`) : t(
    'Du hast dir Zeit gelassen. Eine gute Folge muss man nicht hetzen.','You took your time. A good episode must not be rushed.')})
}
const share = (f, fits) => f.series.filter(fits).reduce((sum,part) => sum+part.count,0)/f.episodes
export const kindOf = facts => kinds[facts.type](facts)

// --- Rate mal ---------------------------------------------------------------------------

// The same year always asks the same way, on every device.
export function dice(seed) {
  let state = seed*7919%2147483647
  const roll = () => (state = state*16807%2147483647)/2147483647
  roll()
  return roll
}
export function shuffled(items, seed) {
  const roll = dice(seed), result = [...items]
  for (let i=result.length-1; i>0; i--) {
    const j = Math.floor(roll()*(i+1))
    ;[result[i],result[j]] = [result[j],result[i]]
  }
  return result
}
// Two numbers that could be right as well
function near(value, seed) {
  const roll = dice(seed+value), step = Math.max(2,value*(.2+roll()*.16)), side = roll()
  const round = n => value>200 ? Math.round(n/2)*2+value%2 : Math.round(n)
  const others = side<.34 ? [value-step,value+step] : side<.67 && value-2*step>0 ? [value-2*step,value-step] : [value+step,value+2*step]
  return others.map(n => Math.max(0,round(n)))
}
const numbers = (value, seed, text) => [value,...near(value,seed)].map((n,i) => ({n,text:text(n),right:!i})).sort((a,b) => a.n-b.n)
const top = (list, value) => [...list].sort((a,b) => value(b)-value(a))

// Every question has three answers, one of them is right. "note" appears after the choice.
const questions = {
  score(f) {
    const list = top(f.list.filter(({rated}) => rated>2),part => part.average).slice(0,3)
    return list.length>2 && list[0].average.toFixed(1)!==list[1].average.toFixed(1) && {ask:t('Welche Serie hat von dir die besten Noten?','Which series got the best scores from you?'),
      options:list.map((item,i) => ({text:item.name,item,right:!i,note:'Ø '+point(item.average),bar:item.average/10})),
      yes:t(`Richtig! ${list[0].name} liegt vorn. Du kennst dich.`,`Right! ${list[0].name} is ahead. You know yourself.`),
      no:t(`Knapp daneben. Deine Noten sagen: ${list[0].name}.`,`Close, but your scores say ${list[0].name}.`)}
  },
  most(f) {
    const list = f.list.slice(0,3), close = list[1]?.seconds>list[0]?.seconds*.75
    return list.length>2 && {ask:f.series.length ? t('Welche Serie lief bei dir am längsten?','Which series did you watch the longest?') : t('Welchen Manga hast du am meisten gelesen?','Which manga did you read the most?'),
      options:list.map((item,i) => ({text:item.name,item,right:!i,note:item.manga ? chapters(item.count) : hours(item.seconds/3600),bar:item.seconds/list[0].seconds})),
      yes:close ? t('Richtig! Dabei war es ganz schön knapp.','Right! And it was a close call.') : t('Richtig! Das war auch kaum zu übersehen.','Right! That was hard to miss.'),
      no:close ? t(`Knapp daneben, es war ${list[0].name}.`,`Close, but it was ${list[0].name}.`) : t(`Nein, es war ${list[0].name}. Und zwar deutlich.`,`No, it was ${list[0].name}. By far.`)}
  },
  amount:f => f.episodes>9 && {ask:t('Wie viele Folgen waren es dieses Jahr?','How many episodes were there this year?'), options:numbers(f.episodes,f.year,whole),
    yes:t('Richtig! Hast du etwa mitgezählt?','Right! Did you keep count?'), no:t(`Es waren ${whole(f.episodes)}. Verschätzt sich jeder.`,`There were ${whole(f.episodes)}. Everybody gets that wrong.`)},
  month(f) {
    if (!f.times) return
    const {months,strongest} = f.times, others = shuffled(months.map((_,i) => i).filter(i => i!==strongest && months[i].count),f.year).slice(0,2)
    return {ask:t('Welcher Monat war dein stärkster?','Which month was your strongest?'),
      options:[strongest,...others].sort((a,b) => a-b).map(i => ({text:month(i),right:i===strongest,note:hours(months[i].seconds/3600),bar:months[i].seconds/months[strongest].seconds})),
      yes:t('Richtig! Der Monat hatte es in sich.','Right! That was quite a month.'), no:t(`Es war der ${month(strongest)}.`,`It was ${month(strongest)}.`)}
  },
  latest(f) {
    const last = f.times?.latest
    if (!last) return
    const roll = dice(f.year), step = (35+Math.round(roll()*40))*6e4
    const times = [last.time,last.time-step,roll()<.5 ? last.time+step : last.time-2*step].sort((a,b) => a-b)
    return {ask:last.manga ? t('Wie spät war es bei deinem spätesten Kapitel?','What time was it at your latest chapter?') : t('Wie spät war es bei deiner spätesten Folge?','What time was it at your latest episode?'), options:times.map(time => ({text:clock(time),right:time===last.time})),
      yes:t(`Richtig! Am ${day(last.time)}. Du warst dabei.`,`Right! On ${day(last.time)}. You were there.`),
      no:t(`Es war ${clock(last.time)} Uhr, am ${day(last.time)}.`,`It was ${clock(last.time)} on ${day(last.time)}.`)}
  },
  weekday(f) {
    if (!f.times) return
    const {weekdays} = f.times, best = weekdays.indexOf(Math.max(...weekdays)), others = shuffled([0,1,2,3,4,5,6].filter(i => i!==best),f.year).slice(0,2)
    return {ask:t('An welchem Wochentag lief am meisten?','On which day of the week did you watch the most?'),
      options:[best,...others].sort((a,b) => (a+6)%7-(b+6)%7).map(i => ({text:weekday(i),right:i===best,note:whole(weekdays[i])+'×',bar:weekdays[i]/weekdays[best]})),
      yes:t(`Richtig! Der ${weekday(best)} gehört dir.`,`Right! ${weekday(best)} is yours.`), no:t(`Es war der ${weekday(best)}.`,`It was ${weekday(best)}.`)}
  },
  average:f => f.ratings>9 && {ask:t('Welche Note gibst du im Schnitt?','What is your average score?'),
    options:[0,...(f.average>8.6 ? [-.7,-1.5] : f.year%2 ? [.7,-.8] : [.7,1.3])].map((more,i) => ({n:f.average+more,text:point(f.average+more),right:!i})).sort((a,b) => a.n-b.n),
    yes:t('Richtig! Du bist erstaunlich gerecht.','Right! You are surprisingly fair.'), no:t(`Es sind ${point(f.average)}. ${f.average>8 ? 'Du bist netter, als du denkst.' : 'Du bist strenger, als du denkst.'}`,
      `It is ${point(f.average)}. ${f.average>8 ? 'You are kinder than you think.' : 'You are stricter than you think.'}`)},
  arcs:f => f.arcs.length>3 && {ask:t('Wie viele Arcs hast du abgeschlossen?','How many arcs did you complete?'), options:numbers(f.arcs.length,f.year,whole),
    yes:t('Richtig! Für jeden gab es einen Sticker.','Right! Each of them brought a sticker.'), no:t(`Es waren ${f.arcs.length}, und jeder brachte einen Sticker.`,`There were ${f.arcs.length}, and each brought a sticker.`)},
  worst:f => f.worst && f.worst.score<f.middle.score && f.middle.score<f.best.score && {ask:t('Was hat dir am wenigsten gefallen?','What did you like least?'),
    options:shuffled([f.worst,f.middle,f.best].map((item,i) => ({text:label(item),item,right:!i,note:point(item.score),bar:item.score/10})),f.year),
    yes:t('Richtig! So etwas vergisst man nicht.','Right! You do not forget something like that.'), no:t(`Es war „${label(f.worst)}“ mit ${point(f.worst.score)}.`,`It was “${label(f.worst)}” with ${point(f.worst.score)}.`)},
  opening(f) {
    const first = f.times?.first, others = f.list.filter(({id}) => id!==first?.id).slice(0,2)
    return first && others.length>1 && {ask:t('Womit hat dein Jahr angefangen?','What did your year begin with?'),
      options:shuffled([first,...others].map((item,i) => ({text:item.name,item,right:!i,...(!i && {note:day(first.time)})})),f.year),
      yes:t(`Richtig! Mit ${place(first)} am ${day(first.time)}.`,`Right! With ${place(first).toLowerCase()} on ${day(first.time)}.`),
      no:t(`Es war ${first.name}, ${place(first)}, am ${day(first.time)}.`,`It was ${first.name}, ${place(first).toLowerCase()}, on ${day(first.time)}.`)}
  },
  streak:f => f.times?.streak>2 && {ask:t('Wie viele Tage am Stück hast du geschaut?','How many days in a row did you watch?'), options:numbers(f.times.streak,f.year,n => many(n,t('Tag','day'),t('Tage','days'))),
    yes:t('Richtig! Ohne einen einzigen Aussetzer.','Right! Without missing a single one.'), no:t(`Es waren ${f.times.streak}. Ohne einen einzigen Aussetzer.`,`There were ${f.times.streak}. Without missing a single one.`)},
  oldest(f) {
    if (!f.oldest) return
    const others = [f.oldest-4,f.oldest+3,f.oldest+6].slice(f.year%2,f.year%2+2)
    return {ask:t('Aus welchem Jahr stammt deine älteste Folge?','From which year is your oldest episode?'), options:[f.oldest,...others].sort((a,b) => a-b).map(n => ({text:String(n),right:n===f.oldest})),
      yes:t(`Richtig! Damals ${f.oldest<2003 ? 'lief so etwas noch auf Röhre' : 'gab es noch Videotheken'}.`,`Right! Back then ${f.oldest<2003 ? 'televisions still had tubes' : 'there were still video stores'}.`),
      no:t(`Sie ist von ${f.oldest}.`,`It is from ${f.oldest}.`)}
  },
  fillers:f => f.fillers>4 && {ask:t('Wie viele Filler hast du durchgehalten?','How many fillers did you survive?'), options:numbers(f.fillers,f.year,whole),
    yes:t('Richtig! Tapfer.','Right! Brave.'), no:t(`Es waren ${whole(f.fillers)}. Tapfer.`,`There were ${whole(f.fillers)}. Brave.`)},
  tens:f => f.tens>0 && {ask:t('Wie oft hast du die 10,0 vergeben?','How often did you give a 10.0?'), options:numbers(f.tens,f.year,n => n+'×'),
    yes:t('Richtig! Die muss man sich verdienen.','Right! That has to be earned.'), no:f.tens===1 ? t('Genau einmal. Die muss man sich verdienen.','Exactly once. That has to be earned.') : t(`Es waren ${f.tens}. Die muss man sich verdienen.`,`It was ${f.tens} times. That has to be earned.`)},
  sprint:f => f.times?.busiest.count>4 && {ask:f.chapters ? t('Wie viele Einträge waren dein Rekord an einem Tag?','How many entries were your record in one day?') : t('Wie viele Folgen waren dein Rekord an einem Tag?','How many episodes were your record in one day?'), options:numbers(f.times.busiest.count,f.year,whole),
    yes:t(`Richtig! Am ${day(f.times.busiest.time)}.`,`Right! On ${day(f.times.busiest.time)}.`), no:t(`Es waren ${f.times.busiest.count}, am ${day(f.times.busiest.time)}.`,`There were ${f.times.busiest.count}, on ${day(f.times.busiest.time)}.`)}
}
export const topics = Object.keys(questions)

// Not every year can answer every question. Then the next one takes its place. A draw is no
// question either: two answers with the same number next to them would both be right.
export function question(facts, ...wanted) {
  for (const id of [...wanted,'score','amount','most','average','arcs','oldest']) {
    const found = questions[id](facts)
    if (!found || new Set(found.options.map(({text}) => text)).size<3) continue
    const {note} = found.options.find(({right}) => right)
    if (!note || found.options.every(option => option.right || option.note!==note)) return {id,...found}
  }
  return null
}
