// What stays after a run: everything you have found and done, what is open, and a run that waits for
// you. It lives in this browser only. If the browser does not want to store it, the game goes on without.
import { combos } from './combos.js'
import { lockOf, unlocks } from './unlocks.js'

const sets = ['items','combos','foes','twists','ways','events']
const good = n => Number.isFinite(n) && n>=0
const numbers = row => Object.fromEntries(Object.entries(row && typeof row==='object' ? row : {}).filter(([,n]) => good(n)))
const words = list => new Set(Array.isArray(list) ? list.filter(x => typeof x==='string') : [])

export function openFile(storage = () => window.localStorage, before = null) {
  const name = 'phase-shift.file.v1'
  let old = null
  try { old = JSON.parse(storage().getItem(name)) } catch { /* nothing stored, or damaged */ }
  // Points from before there was a file are not lost.
  const file = {sum:good(old?.sum) ? old.sum : before?.best || 0,hero:typeof old?.hero==='string' ? old.hero : 'hunter',tally:numbers(old?.tally),
    peak:old ? numbers(old.peak) : {best:before?.best || 0,wave:before?.wave || 0},run:old?.run && typeof old.run==='object' ? old.run : null}
  for (const k of sets) file[k] = words(old?.[k])
  const opened = words(old?.opened)

  const value = key => key==='sum' ? file.sum : key==='comboCount' ? combos.filter(c => file.combos.has(c.id)).length : key==='itemCount' ? file.items.size : key==='foeCount' ? file.foes.size : Math.max(file.peak[key] || 0,file.tally[key] || 0)
  // What was open once stays open, even if a rule changes.
  function look() {
    const news = unlocks.filter(u => !opened.has(u.id) && (value(u.key)>=u.n || file.sum>=u.sum))
    for (const u of news) opened.add(u.id)
    return news
  }
  look()
  function write() {
    const row = {sum:file.sum,hero:file.hero,tally:file.tally,peak:file.peak,run:file.run,opened:[...opened]}
    for (const k of sets) row[k] = [...file[k]]
    try { storage().setItem(name,JSON.stringify(row)) } catch { /* it stays in memory */ }
  }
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
    const over = g.state==='dead' || g.state==='won'
    file.run = over ? null : g.state==='fight' ? g.start : g.pack()
    if (file.run) file.run.counted = g.counted
    if (over) file.tally.runs = (file.tally.runs || 0)+(g.closed ? 0 : 1)
    g.closed = over
    const news = look()
    g.locked = locked()
    g.ult = opened.has('ult:'+g.kit.id)
    write()
    return news
  }
  // Has this run just earned the ultimate ability of its figure?
  function earned(g) {
    const u = lockOf['ult:'+g.kit.id]
    return !g.ult && ((file.tally[u.key] || 0)+(g.tally[u.key] || 0)>=u.n || file.sum+Math.max(0,g.score-g.counted)>=u.sum)
  }
  return {file,value,earned,locked,take,write,open:id => opened.has(id) || !unlocks.some(u => u.id===id),drop:() => { file.run = null; write() }}
}
