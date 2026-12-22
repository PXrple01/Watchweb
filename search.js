// Finds series, arcs, episodes and movies by German or English title or by number.
// Accents, capital letters and punctuation do not matter: "gum gum" finds "Gum-Gum".
export const fold = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’‘`´]/g,'')
  .replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu,' ').trim()

// All names of one thing in a line. The bars mark where a name begins and ends.
const line = (...titles) => ' | '+titles.filter(Boolean).map(fold).join(' | ')+' | '
const initials = name => fold(name).split(' ').map(word=>word[0]).join('')

export const createIndex = shows => shows.map(show => ({
  show, name:line(show.name,show.id), short:initials(show.name),
  arcs:show.arcs.map(item=>({item,text:line(item.name,item.en)})),
  films:show.films.map(item=>({item,text:line(item.name,item.en)})),
  episodes:show.episodes.map(item=>({item,text:line(item.title,item.en)}))
}))

// Every word has to appear in the title. The name of the series may stand next to
// it, as in "naruto kakashi". The start of a word counts more than its middle, and
// a title that says exactly this comes first.
function score(text, words, series) {
  let points = 0, hits = 0
  for (const word of words) {
    if (text.includes(' '+word+' ')) points += 3
    else if (text.includes(' '+word)) points += 2
    else if (word.length>2 && text.includes(word)) points += 1
    else if (series(word)) continue
    else return 0
    hits++
  }
  const phrase = '| '+words.join(' ')
  return hits && points+(text.includes(phrase+' |') ? 8 : text.includes(phrase) ? 4 : 0)
}

export function search(index, query) {
  const words = fold(query).split(' ').filter(Boolean)
  const result = {series:[],arcs:[],films:[],episodes:[],words}
  if (!words.length) return {...result,series:index.map(({show})=>({show}))}
  // "one piece 312" and "312" mean the episode with this number.
  const number = words.filter(word=>/^\d+$/.test(word)).length===1 ? Number(words.find(word=>/^\d+$/.test(word))) : 0
  const others = words.filter(word=>Number(word)!==number)
  for (const {show,name,short,...lists} of index) {
    const series = word => name.includes(' '+word) || word===short
    if (words.every(word=>series(word) || word.length>2 && name.includes(word))) result.series.push({show})
    if (show.removed) continue
    const episode = number && others.every(series) && show.episodes[number-1]
    if (episode) result.episodes.push({show,item:episode,points:99})
    if (fold(query).length<2) continue
    for (const [group,rows] of Object.entries(lists)) for (const {item,text} of rows) {
      const points = item!==episode && score(text,words,series)
      if (points) result[group].push({show,item,points})
    }
  }
  for (const group of ['arcs','films','episodes']) result[group].sort((a,b)=>b.points-a.points)
  return result
}
