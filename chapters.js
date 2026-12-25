// New manga chapters and volumes. The catalog in data/ ends at some point, and a page may not
// ask MangaKatana itself. A small robot on GitHub looks there a few times a day and saves what
// it finds, see robot/chapters.js. It also looks for the printed volumes and their covers, see
// robot/volumes.js. This file reads that list. Nothing about you or your progress is sent.
const address = 'https://raw.githubusercontent.com/PXrple01/Watchweb/chapters/chapters.json'

export const lastNumber = ({chapters}) => Number(chapters.split(/[,-]/).at(-1))

// {id:[{no, title, date}]}. The numbers have to rise, or the list does not count.
export function readChapters(data) {
  const lists = {}
  for (const [id,list] of Object.entries(data?.chapters ?? {})) {
    lists[id] = []
    for (const {no, title, date} of Array.isArray(list) ? list : []) {
      if (!Number.isFinite(no) || no<=(lists[id].at(-1)?.no ?? -1)) continue
      lists[id].push({no, ...(title && {title:String(title).slice(0,160)}), ...(/^\d{4}-\d\d-\d\d$/.test(date) && {date})})
    }
  }
  return lists
}

// The printed volumes of one manga: {edition, width, chapters:['1-4','5-13'], covers:['…',''],
// next:{no, date}}. A volume has to go on where the one before it ends. The covers are numbers at
// Google Books, an empty place means that it has none. There can be more covers than known
// chapters. "next" is the volume that comes out next. Its day can have passed since then.
export function readBooks({edition, width, chapters, covers, next} = {}) {
  if (!['JP','KR','EN'].includes(edition)) return null
  const list = []
  for (const range of String(chapters ?? '').split(',')) {
    const [,from,to = from] = /^(\d+)(?:-(\d+))?$/.exec(range) ?? []
    if (!from || Number(to)<Number(from) || list.length && Number(from)!==lastNumber({chapters:list.at(-1)})+1) break
    list.push(range)
  }
  const pictures = String(covers ?? '').split(',').slice(0,400).map(id => /^[\w-]{12}$/.test(id) ? id : '')
  while (pictures.length && !pictures.at(-1)) pictures.pop()
  const coming = Number.isInteger(next?.no) && next.no>0 && next.no<=400 && /^\d{4}-\d\d-\d\d$/.test(next.date) && {next:{no:next.no,date:next.date}}
  return list.length || pictures.length ? {edition, ...(width>=.6 && width<=.8 && {width}), chapters:list, covers:pictures, ...coming} : null
}
export const readVolumes = data => Object.fromEntries(Object.entries(data?.volumes ?? {})
  .map(([id,found]) => [id,readBooks(found ?? undefined)]).filter(([,books]) => books))

// The volumes of the catalog are checked by hand and stay as they are. What the robot found
// only goes on from there and fills empty places. It also knows the next volume better.
export function together(own, found) {
  if (!own || !found) return own ?? found ?? null
  const later = found.chapters.slice(own.chapters.length), fits = later.length && (!own.chapters.length || parseInt(later[0])===lastNumber({chapters:own.chapters.at(-1)})+1)
  const next = own.next?.no>found.next?.no ? own.next : found.next ?? own.next
  return {...own, ...(next && {next}), chapters:fits ? [...own.chapters,...later] : own.chapters,
    covers:Array.from({length:Math.max(own.covers.length,found.covers.length)},(_,i) => own.covers[i] || found.covers[i] || '')}
}

// At Google Books. This is the address of the picture alone.
export const picture = id => `https://books.google.com/books/content?id=${id}&printsec=frontcover&img=1&zoom=1&fife=w256`

// The entry of the catalog together with everything that came out after it was written
export function continued(entry, fresh = []) {
  const end = lastNumber(entry), later = fresh.filter(({no}) => no>end)
  if (!later.length) return entry
  const pick = name => Object.fromEntries(later.filter(chapter => chapter[name]).map(chapter => [chapter.no,chapter[name]]))
  return {...entry, chapters:[entry.chapters,...later.map(({no}) => no)].join(), titles:{...entry.titles,...pick('title')}, dates:{...entry.dates,...pick('date')}}
}

export async function requestChapters(request = (...args) => fetch(...args)) {
  const response = await request(address,{referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw new Error('Chapters: '+response.status)
  const data = await response.json()
  return {lists:readChapters(data),volumes:readVolumes(data)}
}
