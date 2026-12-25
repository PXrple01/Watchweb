// Looks for new chapters at MangaKatana. GitHub runs this a few times a day, see
// .github/workflows/chapters.yml. It opens one page for each manga of the catalog and
// notes nothing but number, title and date. The page reads the result, see chapters.js. The
// same file has the printed volumes, which volumes.js looks for.
//   node robot/chapters.js old.json new.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { lastNumber, readChapters } from '../chapters.js'

const months = 'JanFebMarAprMayJunJulAugSepOctNovDec'
const signs = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}
export const plain = html => html.replace(/<[^>]*>/g,'')
  .replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(\w+));/gi,(all,number,hex,name) => name ? signs[name] ?? all : String.fromCodePoint(number ?? parseInt(hex,16)))
  .replace(/\s+/g,' ').trim()

// The page also lists other manga, for example spin-offs. Only links with this name count.
export function chaptersOn(html, slug) {
  const link = new RegExp(`href="https://mangakatana\\.com/manga/${slug.replaceAll('.','\\.')}/c(\\d+(?:\\.\\d+)?)"[^>]*>([^]*?)</a>`)
  return html.split('<tr').slice(1).flatMap(row => {
    const [,no,text] = link.exec(row) ?? []
    if (!no) return []
    const title = plain(text).replace(/^chapter\s+[\d.]+\s*:?\s*/i,'').replace(/\s*\[end\]$/i,'')
    const [,month,day,year] = /update_time">\s*(\w{3})-(\d\d)-(\d{4})/.exec(row) ?? []
    return [{no:Number(no), ...(title && {title}), ...(month && {date:`${year}-${String(months.indexOf(month)/3+1).padStart(2,'0')}-${day}`})}]
  })
}

// Check marks belong to the place of a chapter in the list. That is why this list only ever
// grows at its end. What was noted once stays, even if the site changes its mind. A number
// far away from the last one is a typing mistake there and has to wait.
const leap = 20
export function grow(entry, known, found) {
  // A title can follow later.
  const list = known.map(chapter => ({...found.find(({no}) => no===chapter.no),...chapter}))
  let end = known.at(-1)?.no ?? lastNumber(entry)
  for (const chapter of [...found].sort((a,b) => a.no-b.no)) {
    if (chapter.no<=end || chapter.no-end>leap) continue
    list.push(chapter)
    end = chapter.no
  }
  return list
}

export const pause = seconds => new Promise(done => setTimeout(done,seconds*1000))
async function open(slug, patience = 1) {
  try {
    const response = await fetch('https://mangakatana.com/manga/'+slug,{headers:{'User-Agent':'chapter-check/1.0'},signal:AbortSignal.timeout(30000)})
    if (!response.ok) throw new Error('Status '+response.status)
    return await response.text()
  } catch (error) {
    if (!patience) throw error
    await pause(15)
    return open(slug,patience-1)
  }
}

async function main([before, after]) {
  const old = before && existsSync(before) ? JSON.parse(readFileSync(before,'utf8')) : {}
  const catalog = JSON.parse(readFileSync(new URL('../data/manga.json',import.meta.url),'utf8'))
  const lists = readChapters(old), result = {...lists}, news = [], problems = [], now = new Date()
  for (const [id,entry] of Object.entries(catalog)) {
    try {
      const found = chaptersOn(await open(entry.slug),entry.slug), known = lists[id] ?? []
      if (!found.length) throw new Error('The page has no chapters. Did it change?')
      result[id] = grow(entry,known,found)
      const added = result[id].slice(known.length).map(({no}) => no)
      if (added.length) news.push(entry.name+' '+added.join(', '))
    } catch (error) { problems.push(entry.name+': '+error.message) }
    await pause(2)
  }
  const age = (now-new Date(old.checked ?? 0))/864e5
  console.log(news.length ? 'New: '+news.join(' | ') : 'Looked, nothing new')
  for (const problem of problems) console.error(problem)
  // Once a day the date is renewed as well. It shows that the robot is still at work.
  const checked = problems.length ? old.checked : now.toISOString()
  if (after && (JSON.stringify(result)!==JSON.stringify(old.chapters ?? {}) || !problems.length && age>.9)) {
    writeFileSync(after,JSON.stringify({...old,checked,chapters:result},null,1)+'\n')
  }
  // A site can be away for a moment. After three days GitHub shall send a mail.
  if (problems.length && age>3) process.exitCode = 1
}
if (import.meta.url===pathToFileURL(process.argv[1] ?? '').href) await main(process.argv.slice(2))
