// GitHub lets browsers keep a file for ten minutes, so after an update some files could be new and
// others old. Before the game starts this fetches everything that has changed. files.json lists all
// files with a fingerprint, "npm run build" writes it.
const here = new URL('.',import.meta.url), store = 'phase-shift.files'
const newest = async () => (await fetch(new URL('files.json',here),{cache:'no-store'})).json()
const print = async body => [...new Uint8Array(await crypto.subtle.digest('SHA-256',body))].map(n => n.toString(16).padStart(2,'0')).join('').slice(0,10)
let now = null // the version that is running

async function load() {
  const list = await newest(), changed = []
  let known = {}
  try { known = JSON.parse(localStorage.getItem(store)) ?? {} } catch {} // private browsing: ask for all of them
  await Promise.all(Object.keys(list).filter(file => known[file]!==list[file]).map(async file => {
    const body = await (await fetch(new URL(file,here),{cache:'no-cache'})).arrayBuffer()
    if (await print(body)!==list[file]) return // GitHub is not done yet, ask again next time
    known[file] = list[file]
    changed.push(file)
  }))
  now = JSON.stringify(list)
  try { localStorage.setItem(store,JSON.stringify(known)) } catch {}
  // The page has loaded the styles already. Take the new ones.
  const css = new URL('style.css',here).href, link = [...document.querySelectorAll('link[rel=stylesheet]')].find(o => o.href===css)
  if (link && changed.includes('style.css')) await new Promise(done => { link.onload = link.onerror = done; link.href = css+'?'+list['style.css'] })
}
// Without a connection, or with a very slow one, the game starts with what is there.
let once = null // later calls must not hide that this page still runs what it loaded first
export const fresh = () => once ??= Promise.race([load().catch(() => {}),new Promise(done => setTimeout(done,4000))])
// Has a new version come out since this page was opened?
export const outdated = async () => { try { return !!now && JSON.stringify(await newest())!==now } catch { return false } }
