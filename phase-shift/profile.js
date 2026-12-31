// What stays after a run: everything you have found and done, what is open, and a run that waits for
// you. It lives in this browser only. If the browser does not want to store it, the game goes on without.
import { combos, inside } from './combos.js'
import { kinds } from './foes.js'
import { byId } from './items.js'
import { lockOf, unlocks } from './unlocks.js'

const sets = ['items','combos','foes','twists','ways','events']
const good = n => Number.isFinite(n) && n>=0
const numbers = row => Object.fromEntries(Object.entries(row && typeof row==='object' ? row : {}).filter(([,n]) => good(n)))
const words = list => new Set(Array.isArray(list) ? list.filter(x => typeof x==='string') : [])
// The boss that has defeated you: who, in which wave and how often. It stays until you get back at it.
const grudge = x => x && kinds[x.id]?.grudge && x.wave%5===0 && x.wave>0 && x.wave<100 && x.times>=1 ? {id:x.id,wave:x.wave,times:x.times} : null

// What a last will hands on: your most expensive item, but nothing prismatic
const heir = x => x && byId[x.id] && !byId[x.id].secret ? {id:x.id,up:Math.min(5,x.up || 0)} : null
function legacy(g) {
  const will = inside(g.bag).find(b => b.id==='testament')
  if (!will) return null
  return heir({id:inside(g.bag).filter(b => b!==will && !b.lent && !['prisma','teil','klein'].includes(byId[b.id].k)).sort((a, b) => byId[b.id].p-byId[a.id].p)[0]?.id,up:will.up})
}

export function openFile(storage = () => window.localStorage, before = null) {
  const name = 'phase-shift.file.v1'
  const read = () => { try { return JSON.parse(storage().getItem(name)) } catch { return null } } // nothing stored, or damaged
  const old = read()
  // Points from before there was a file are not lost.
  const file = {sum:good(old?.sum) ? old.sum : before?.best || 0,hero:typeof old?.hero==='string' ? old.hero : 'hunter',moon:[0,1,2].includes(old?.moon) ? old.moon : 0,tally:numbers(old?.tally),
    peak:old ? numbers(old.peak) : {best:before?.best || 0,wave:before?.wave || 0},run:old?.run && typeof old.run==='object' ? old.run : null,nemesis:grudge(old?.nemesis),will:heir(old?.will)}
  for (const k of sets) file[k] = words(old?.[k])
  // Who had won before there were moons did it when everything was as hard as on the full one.
  if (old && old.moon===undefined && file.tally.wins) for (const k of ['moon:new','moon:half']) file.tally[k] ??= 1
  const opened = words(old?.opened)

  const value = key => key==='sum' ? file.sum : key==='comboCount' ? combos.filter(c => file.combos.has(c.id)).length : key==='itemCount' ? file.items.size : key==='foeCount' ? file.foes.size : Math.max(file.peak[key] || 0,file.tally[key] || 0)
  // What was open once stays open, even if a rule changes.
  function look() {
    const news = unlocks.filter(u => !opened.has(u.id) && (value(u.key)>=u.n || file.sum>=u.sum))
    for (const u of news) opened.add(u.id)
    return news
  }
  // The game can be open twice, for example in two tabs. What the other one has stored since the last time is
  // added to what is here, so that nobody undoes the progress of the other. last: what was stored then
  const foe = x => JSON.stringify(grudge(x)), note = x => JSON.stringify(heir(x))
  let last = {sum:file.sum,tally:{...file.tally},run:file.run,text:JSON.stringify(old?.run ?? null),foe:foe(file.nemesis),will:note(file.will)}
  function sync() {
    const now = read(), more = (a, b) => Math.max(0,(good(a) ? a : 0)-(b || 0))
    if (!now || typeof now!=='object') return false
    const state = () => JSON.stringify([file.sum,file.tally,file.peak,file.nemesis,file.will,opened.size,...sets.map(k => file[k].size)]), before = state()
    file.sum += more(now.sum,last.sum)
    for (const [k,n] of Object.entries(numbers(now.tally))) if (more(n,last.tally[k])) file.tally[k] = (file.tally[k] || 0)+more(n,last.tally[k])
    for (const [k,n] of Object.entries(numbers(now.peak))) file.peak[k] = Math.max(file.peak[k] || 0,n)
    for (const k of sets) for (const id of words(now[k])) file[k].add(id)
    for (const id of words(now.opened)) opened.add(id)
    // The other run counts if nothing has happened here since.
    const text = JSON.stringify(now.run ?? null), other = file.run===last.run && text!==last.text
    if (other) file.run = now.run && typeof now.run==='object' ? now.run : null
    if (foe(file.nemesis)===last.foe) file.nemesis = grudge(now.nemesis)
    if (note(file.will)===last.will) file.will = heir(now.will)
    // An old version in another tab may have written less than there was. That does not count twice later.
    last = {sum:Math.max(last.sum,good(now.sum) ? now.sum : 0),tally:{...last.tally},run:file.run,text,foe:foe(now.nemesis),will:note(now.will)}
    for (const [k,n] of Object.entries(numbers(now.tally))) last.tally[k] = Math.max(last.tally[k] || 0,n)
    return other || before!==state()
  }
  // Answers if it worked. Without space for the run, at least the progress is stored.
  function write() {
    sync()
    const row = {sum:file.sum,hero:file.hero,moon:file.moon,tally:file.tally,peak:file.peak,run:file.run,nemesis:file.nemesis,will:file.will,opened:[...opened]}
    for (const k of sets) row[k] = [...file[k]]
    file.kept = false
    for (const run of [file.run,null]) {
      try { storage().setItem(name,JSON.stringify({...row,run})); file.kept = true } catch { continue /* it stays in memory */ }
      last = {sum:file.sum,tally:{...file.tally},run:file.run,text:JSON.stringify(run),foe:foe(file.nemesis),will:note(file.will)}
      break
    }
    return file.kept
  }
  look()
  const locked = () => new Set(unlocks.filter(u => !opened.has(u.id)).map(u => u.id))

  // Takes over everything that happened in the run since the last time. Answers with what is new.
  function take(g) {
    file.sum += Math.max(0,g.score-g.counted)
    g.counted = Math.max(g.counted,g.score)
    for (const k in g.tally) file.tally[k] = (file.tally[k] || 0)+g.tally[k]
    for (const k in g.peak) file.peak[k] = Math.max(file.peak[k] || 0,g.peak[k])
    g.tally = {}
    file.peak.best = Math.max(file.peak.best || 0,g.score)
    file.peak.wave = Math.max(file.peak.wave || 0,g.wave)
    for (const k of sets) for (const id of g.met[k]) file[k].add(id)
    if (g.fell) file.nemesis = g.fell
    else if (g.avenged && g.avenged===file.nemesis?.id) file.nemesis = null
    g.avenged = ''
    const over = g.state==='dead' || g.state==='won'
    if (g.inherited) file.will = null // the gift has reached you
    g.inherited = false
    if (g.state==='dead' && !g.closed) file.will = legacy(g) ?? file.will
    file.run = over ? null : g.state==='fight' ? g.start : g.pack()
    if (file.run) file.run.counted = g.counted
    if (over) file.tally.runs = (file.tally.runs || 0)+(g.closed ? 0 : 1)
    g.closed = over
    const news = look()
    g.locked = locked()
    g.mastered = opened.has('ult:'+g.kit.id)
    write()
    return news
  }
  // Has this run just finished the trial of its figure?
  function earned(g) {
    const u = lockOf['ult:'+g.kit.id]
    return !g.mastered && ((file.tally[u.key] || 0)+(g.tally[u.key] || 0)>=u.n || file.sum+Math.max(0,g.score-g.counted)>=u.sum)
  }
  return {file,value,earned,locked,take,write,sync,open:id => opened.has(id) || !unlocks.some(u => u.id===id),drop:() => { file.run = null; write() }}
}
