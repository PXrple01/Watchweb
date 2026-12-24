// New manga chapters. The catalog in data/ ends at some point, and a page may not ask
// MangaKatana itself. A small robot on GitHub looks there a few times a day and saves what
// it finds, see robot/chapters.js. This file reads that list. Nothing about you or your
// progress is sent.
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
  return readChapters(await response.json())
}
