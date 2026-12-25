// Looks for the printed volumes of every manga in the catalog: which chapters are in them, which
// number their cover has at Google Books, and on which day the next one comes out. GitHub runs
// this after chapters.js, see
// .github/workflows/chapters.yml. It adds what it finds to the same file, and the page reads
// it from there, see chapters.js. A new manga in the catalog needs nothing else.
//   node robot/volumes.js old.json new.json
//   node robot/volumes.js "Name of a manga" JP     only shows what it would find, KR for Korea
//
// No site has a list for all manga, so this one asks at two places. Wikipedia has a table of
// the volumes of most manga, often with their chapters. The publisher Yen Press has a page for
// each of its series, and many of them are from Korea. Both tell the ISBN of a volume and its day,
// and with this number Google Books knows the book. Pictures are never saved, only their numbers.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { lastNumber, picture, readBooks, readChapters, together } from '../chapters.js'
import { pause, plain } from './chapters.js'

// --- A table of volumes at Wikipedia ---------------------------------------------------------

const attributes = /([\w-]+)=("[^"]*"|'[^']*'|[^\s"'>]+)/g
// Leaves only the tags with the few attributes that tell something. In a second table on the
// same page the mark of a volume has another name.
const slim = html => html.replace(/<!--[^]*?-->/g,'')
  .replace(/<(\/?[a-z]\w*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi,(all,tag,rest) => '<'+tag.toLowerCase()+
    [...rest.matchAll(attributes)].filter(([,name]) => /^(?:id|data-x-id|href|start|value)$/.test(name)).map(([one]) => ' '+one).join('')+'>')
  .replace(/<(style|script|sup)\b[^]*?<\/\1>/g,'')
const words = html => plain(html.replaceAll('<',' <'))

// Chapters are counted by the list itself, or their number stands in front of the title:
// "5. “A title”", "Chapter 005: A title" or "Mission: 5–9". The word before the number tells
// the chapters from extras such as "Short Mission: 2".
const numbered = /^([^\d"“”„«»()[\]]{0,24}?)(\d+)(?:\.\d+)?(?:\s*[–—-]\s*(\d+)(?:\.\d+)?)?(?=[\s.:,)"“]|$)/
function numbersIn(html) {
  const lists = [], found = []
  for (const [,end,tag,more,text] of html.matchAll(/<(\/?)(ol|ul|li)\b([^>]*)>([^<]*(?:<(?!\/?(?:ol|ul|li)\b)[^<]*)*)/g)) {
    if (tag!=='li') {
      if (end) lists.pop()
      else lists.push(tag==='ol' ? Number(/start="(\d+)"/.exec(more)?.[1] ?? 1) : NaN)
    } else if (!end && lists.length) {
      const place = Number(/value="(\d+)"/.exec(more)?.[1] ?? lists.at(-1))
      lists[lists.length-1] = place+1
      const [,label,from,to = from] = place>=0 ? [,'',place] : numbered.exec(words(text)) ?? []
      if (from!==undefined && to-from<100) found.push({label:label.toLowerCase().replace(/[\s.:#=]|s\W*$/g,''),from:Number(from),to:Number(to)})
    }
  }
  return found
}

export const country = isbn => /^(?:978)?4/.test(isbn) ? 'JP' : /^(?:97911|97889|89)/.test(isbn) ? 'KR' : /^(?:9798|978[01]|[01])/.test(isbn) ? 'EN' : ''
const day = text => new Date(text+' UTC').toISOString().slice(0,10)

// All tables of a page. Each one is a list of {no, isbn, date, numbers} with the headings that
// stand above it.
export function tablesOn(html) {
  const tables = [], path = []
  for (const part of slim(html).split(/(?=<h[2-5][ >]|<th [^>]*id="vol)/)) {
    const [,level,title] = /^<h([2-5])[^>]*>([^]*?)<\/h\1>/.exec(part) ?? []
    if (level) path.splice(level-2,9,plain(title))
    const [head,text] = /^<th [^>]*id="vol[^>]*>([^]*?)<\/th>/.exec(part) ?? [], no = /^\d+$/.test(plain(text ?? '')) && Number(plain(text))
    if (!no) continue
    // Behind the end of the table follows something else, for example the newest chapters.
    let depth = 0
    const end = [...part.matchAll(/<(\/?)table\b/g)].find(([,close]) => (depth += close ? -1 : 1)<0)
    const row = part.slice(head.length,end?.index), cells = row.split(/<[ou]l\b/)[0]
    const dates = words(cells).match(/[A-Z][a-z]+ \d{1,2}, \d{4}|\d{1,2} [A-Z][a-z]+ \d{4}/g) ?? []
    if (tables.at(-1)?.volumes.at(-1).no!==no-1) tables.push({path:path.join(' / '),volumes:[]})
    tables.at(-1).volumes.push({no, isbn:[...new Set([...cells.matchAll(/BookSources\/([\dX-]{10,17})/gi)].map(([,isbn]) => isbn.replaceAll('-','').toUpperCase()))],
      date:dates.filter(date => !isNaN(new Date(date))).map(day).sort()[0], numbers:numbersIn(row)})
  }
  return tables
}

// A page can also list the novel, a spin-off or another edition.
const other = /novel|guide|fan ?book|art ?book|antholog|omnibus|in-1|deluxe|edition|spin-?off|side stor/i, drawn = /manga|manhwa|manhua|webtoon|comic/i
export function mainTable(tables) {
  const own = tables.filter(({path}) => !other.test(path))
  return (own.find(({path}) => drawn.test(path)) ?? own[0])?.volumes ?? []
}

// Which chapters are in which volume? One volume goes on where the one before it ends. If a
// volume does not say so, its neighbours can tell. Otherwise the list stops there, because
// nothing here is guessed.
export function chaptersIn(volumes, first, last) {
  const own = volumes.flatMap(({numbers}) => numbers)[0]?.label
  const sets = volumes.map(({numbers}) => new Set(numbers.filter(({label}) => label===own).flatMap(({from,to}) => Array.from({length:to-from+1},(_,i) => from+i))))
  const list = []
  let next = first
  for (const [i,set] of sets.entries()) {
    const after = Math.min(...[...sets[i+1] ?? []].filter(no => no>next))
    // The first chapter can have the number 0 at one place and 1 at the other.
    let to = set.has(next) ? next : !i && set.has(next+1) ? next+1 : after<next+40 ? after-1 : -1
    if (to<next) break
    while (set.has(to+1)) to++
    list.push(next+'-'+to)
    next = to+1
  }
  // More chapters than there are? Then this list counts in another way.
  return next-1>last ? [] : list
}

// Long lists are spread over several pages, which all have the name of the first one. An article
// can have such links too, but they lead to a film or to a season of the anime.
export const partsOf = (html, title) => !title.startsWith('List of ') ? [] : [...new Set([...slim(html).matchAll(/href="[^"]*?\/wiki\/([^"#?]+)(?:#[^"]*)?"/g)]
  .map(([,name]) => decodeURIComponent(name).replaceAll('_',' ')).filter(name => name.startsWith(title+' (')))].slice(0,9)

// --- A series at Yen Press -------------------------------------------------------------------

export const slugOf = name => name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
export function volumesAt(html, slug) {
  const found = new Map([...html.matchAll(/href="(\/titles\/(\d{13})-([a-z0-9-]+)-vol-(\d+)(?:-(?:manga|comic))?)"/g)]
    .filter(([,,,name]) => name===slug).map(([,page,isbn,,no]) => [Number(no),{isbn:[isbn],page:'https://yenpress.com'+page}]))
  // Without a gap, or the numbers would not be true
  const volumes = []
  while (found.has(volumes.length+1)) volumes.push({no:volumes.length+1, ...found.get(volumes.length+1), numbers:[]})
  return volumes
}
// The day stands on the page of the volume itself.
export const releaseOn = html => {
  const [,date] = /Release Date ([A-Z][a-z]{2,8} \d{1,2}, \d{4})/.exec(words(html)) ?? []
  return date && day(date)
}

// --- The cover at Google Books ---------------------------------------------------------------

export function bookOn(html) {
  const id = /rel="canonical" href="[^"]*[?&]id=([\w-]{12})"/.exec(html)?.[1], [,date] = /, ([A-Z][a-z]{2} \d{1,2}, \d{4}) - /.exec(words(html)) ?? []
  return id ? {id, cover:/\/content\?[^>]*id="?summary-frontcover/.test(html), ...(date && {date:day(date)})} : null
}

// Width and height stand at the beginning of a JPEG file.
export function sizeOf(bytes) {
  const two = at => bytes[at]*256+bytes[at+1]
  for (let i = 2; bytes[i]===255; i += 2+two(i+2)) if ([192,193,194].includes(bytes[i+1])) return {width:two(i+7),height:two(i+5)}
  return {width:0,height:1}
}

async function ask(address, patience = 2) {
  const response = await fetch(address,{headers:{'User-Agent':'volume-bot/1.0'},signal:AbortSignal.timeout(30000)})
  if (response.ok || response.status===404) return response
  if (!patience || ![429,500,502,503].includes(response.status)) throw new Error(new URL(address).host+' says '+response.status)
  await pause(Math.min(60,Number(response.headers.get('retry-after')) || 20))
  return ask(address,patience-1)
}
const read = async address => {
  const response = await ask(address)
  return response.ok ? response.text() : ''
}

// Some old books have only a blank sheet or a page with the title there. Such a picture has
// far less in it than a cover. "id" and "width" are for the page: a cover is so wide if it is
// one high.
async function coverOf(isbn, today) {
  await pause(1)
  const book = bookOn(await read('https://books.google.com/books?vid=ISBN'+isbn))
  if (!book?.cover || book.date>today) return null
  await pause(1)
  const bytes = new Uint8Array(await (await ask(picture(book.id))).arrayBuffer()), {width,height} = sizeOf(bytes), shape = Math.round(width/height*1000)/1000
  return width>=200 && bytes.length>1e4 && shape>=.6 && shape<=.8 ? {id:book.id,width:shape} : null
}

// --- One manga -------------------------------------------------------------------------------

// If its page has an unusual name, this name can stand in the catalog as "wiki".
const titles = ({name,origin,wiki}) => wiki ? [wiki] : [`List of ${name} chapters`,name,...(origin==='KR' ? ['manhwa','webtoon'] : ['manga']).map(kind => name+` (${kind})`)]
const article = title => 'https://en.wikipedia.org/wiki/'+encodeURIComponent(title.replaceAll(' ','_'))

export async function findVolumes(entry, today, get = read, rest = () => pause(4)) {
  // Another work can have the same name. Then most of its books come from the wrong country.
  const foreign = ({isbn}) => isbn.some(one => !['','EN',entry.origin].includes(country(one)))
  let found = null
  for (const title of titles(entry)) {
    const html = await get(article(title)), all = new Map()
    await rest()
    if (!html) continue
    // The first page of a long list knows the days, the others know the chapters.
    const add = volumes => volumes.forEach(volume => {
      const old = all.get(volume.no) ?? volume
      all.set(volume.no,{no:volume.no, date:old.date ?? volume.date, isbn:old.isbn.length ? old.isbn : volume.isbn, numbers:old.numbers.length ? old.numbers : volume.numbers})
    })
    add(mainTable(tablesOn(html)))
    for (const part of partsOf(html,title)) {
      add(mainTable(tablesOn(await get(article(part)))))
      await rest()
    }
    const volumes = []
    while (all.has(volumes.length+1)) volumes.push(all.get(volumes.length+1))
    if (!volumes.length || volumes.filter(foreign).length*2>volumes.length) continue
    found = {source:article(title),volumes}
    break
  }
  // The publisher is asked if there is no table, or if a manga from Korea lacks English books there.
  if (found && (entry.origin!=='KR' || found.volumes.every(({isbn}) => isbn.some(one => country(one)==='EN')))) return found
  const slug = slugOf(entry.name), source = 'https://yenpress.com/series/'+slug, books = volumesAt(await get(source),slug)
  if (!found) {
    // Some of these are announced and not out yet. The last ones tell it.
    for (const book of [...books].reverse()) {
      await rest()
      book.date = releaseOn(await get(book.page))
      if (!(book.date>today)) break
    }
    return books.length ? {source,volumes:books} : null
  }
  for (const {no,isbn} of found.volumes) if (!isbn.some(one => country(one)==='EN')) isbn.push(...books[no-1]?.isbn ?? [])
  return found
}

const days = (from, to) => (new Date(to)-new Date(from ?? 0))/864e5
// A book without a cover is asked for again after so many days.
const patience = 6

// Every second day is enough. If somebody corrected the name it is looked for at once, and so
// is a manga from the time when this robot did not look for the next volume yet.
const nameOf = ({name,wiki}) => wiki ?? name
export const due = (entry, memory, today) => !(days(memory?.day,today)<2) || memory.name!==nameOf(entry) || memory.next===undefined

// Continues what is known. "memory" is what this robot wrote the last time, "last" the newest
// chapter, and "purse" says how many books may still be looked up today.
export async function renew(entry, memory, last, today, purse, {find = findVolumes, cover = coverOf} = {}) {
  const found = await find(entry,today), name = nameOf(entry)
  if (!found) return {...memory, next:memory?.next ?? null, name, day:today}
  const own = readBooks(entry.volumes), before = readBooks(memory), volumes = found.volumes.filter(({date}) => !(date>today))
  // A longer list wins. Someone can have broken the page just now.
  const list = chaptersIn(volumes,Math.floor(parseFloat(entry.chapters)),last), old = before?.chapters ?? []
  const {chapters, covers} = together(own,{covers:before?.covers ?? [],chapters:list.length>=old.length ? list : old})
  const tally = structuredClone(memory?.tally ?? {}), asked = {}, pictures = [...covers]
  let open = false
  for (const {no,isbn} of volumes) {
    if (pictures[no-1]) continue
    pictures[no-1] = ''
    const since = memory?.asked?.[no]
    if (days(since,today)<patience) asked[no] = since
    else if (purse.left<1) open = true
    else {
      // The books of its own country come first. Korean ones have hardly any covers at Google.
      for (const nation of entry.origin==='KR' ? ['EN','KR'] : ['JP','EN']) {
        const number = isbn.find(one => country(one)===nation), hit = number && purse.left-- && await cover(number,today)
        if (!hit) continue
        pictures[no-1] = hit.id
        tally[nation] ??= {width:hit.width,covers:0}
        tally[nation].covers++
        break
      }
      if (!pictures[no-1]) asked[no] = today
    }
  }
  // The edition with the most covers gives its name and its shape. Without any it is the one of
  // the country of the manga.
  const [nation = entry.origin] = Object.keys(tally).sort((a,b) => tally[b].covers-tally[a].covers), {width} = tally[nation] ?? {}, edition = own?.edition ?? nation
  // The next volume. Its day is the one of the first edition. If the page shows a translation,
  // the original would only tell the wrong day.
  const coming = found.volumes.find(({date}) => date>today), fits = coming && (edition===entry.origin || !coming.isbn.some(one => country(one)===entry.origin))
  return {edition, ...(width && {width}), chapters:chapters.join(), covers:Array.from(pictures,id => id ?? '').join().replace(/,+$/,''),
    next:fits ? {no:coming.no,date:coming.date} : null, source:found.source, tally, asked, name, ...(!open && {day:today})}
}

// Before a manga gets into the catalog: does the robot find it with this name? A few covers are
// enough to see it.
async function attempt(name, origin = 'JP') {
  const today = new Date().toISOString().slice(0,10), next = await renew({name,origin,chapters:'1-9999'},undefined,9999,today,{left:8}), books = readBooks(next)
  if (!next.source) return console.log(name+': nothing found. Does it have another name at Wikipedia?')
  console.log(`${name}: ${next.source}\n  chapters of ${books?.chapters.length ?? 0} volumes: ${books?.chapters.join(', ') || 'unknown'}`)
  for (const [i,id] of (books?.covers ?? []).entries()) if (id) console.log(`  cover ${i+1}: https://books.google.com/books?id=${id}`)
  if (!books?.covers.length) console.log('  no covers')
  if (books?.next) console.log(`  volume ${books.next.no} comes out on ${books.next.date}`)
}

async function main([before, after]) {
  if (!/\.json$/.test(before)) return attempt(before,after)
  // chapters.js may have written the new file already. Then this one goes on with it.
  const file = [after,before].find(name => name && existsSync(name)), data = file ? JSON.parse(readFileSync(file,'utf8')) : {}
  const catalog = JSON.parse(readFileSync(new URL('../data/manga.json',import.meta.url),'utf8')), lists = readChapters(data)
  const today = new Date().toISOString().slice(0,10), end = Date.now()+7*6e4, purse = {left:60}, volumes = {...data.volumes}
  for (const [id,entry] of Object.entries(catalog)) {
    // What does not fit into this run waits for the next one.
    if (!due(entry,volumes[id],today) || Date.now()>end) continue
    try {
      const old = together(readBooks(entry.volumes),readBooks(volumes[id])), next = await renew(entry,volumes[id],lists[id]?.at(-1)?.no ?? lastNumber(entry),today,purse)
      const now = together(readBooks(entry.volumes),readBooks(next)), added = (now?.covers ?? []).flatMap((cover,i) => cover && !old?.covers[i] ? i+1 : [])
      volumes[id] = next
      console.log(`${entry.name}: ${now?.chapters.length ?? 0} volumes with chapters, ${now?.covers.filter(Boolean).length ?? 0} covers`+(added.length ? ', new '+added.join(', ') : '')+
        (now?.next?.date>today ? `, volume ${now.next.no} on ${now.next.date}` : ''))
      if (after) writeFileSync(after,JSON.stringify({...data,volumes},null,1)+'\n')
    } catch (error) { console.error(entry.name+': '+error.message) }
  }
}
if (import.meta.url===pathToFileURL(process.argv[1] ?? '').href) await main(process.argv.slice(2))
