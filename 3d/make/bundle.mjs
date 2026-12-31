// Puts all rules into one file that Godot can read: every module becomes a function. No libraries needed,
// because the modules of the game only use a few simple forms of import and export.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// first: where it starts · instead: {file: another file that takes its place} · own: {file: text to use for it} · page: this module stands in for the browser
export function bundle(first, {instead = {}, own = {}, page}) {
  const modules = new Map(), parts = new Map(), wanted = [], order = [], short = path => path.split('/').slice(-2).join('/')
  function read(path) {
    if (modules.has(path)) return
    modules.set(path,'')
    const needs = [], shows = [], passed = [] // passed: names that only come through from somewhere else
    let text = own[path] ?? readFileSync(path,'utf8')
    const at = name => { const to = resolve(dirname(path),name); return instead[to] ?? to }
    text = text.replace(/^import \* as (\w+) from '([^']+)'$/gm,(_, name, from) => { const to = at(from); needs.push(to); return `let ${name}; $need('${short(to)}',m => { ${name} = m })` })
    text = text.replace(/^import '([^']+)'$/gm,(_, from) => { const to = at(from); needs.push(to); return `$need('${short(to)}',() => {})` })
    text = text.replace(/^import \{([^}]+)\} from '([^']+)'$/gm,(_, names, from) => {
      const to = at(from), list = names.split(',').map(s => s.trim().split(' as ')).filter(([n]) => n)
      needs.push(to)
      for (const [n] of list) wanted.push([to,n])
      return `let ${list.map(p => p[1] ?? p[0]).join(',')}; $need('${short(to)}',m => { ${list.map(p => `${p[1] ?? p[0]} = m.${p[0]}`).join('; ')} })`
    })
    text = text.replace(/^export \{([^}]+)\} from '([^']+)'$/gm,(_, names, from) => { const to = at(from); needs.push(to); passed.push(...names.split(',').map(s => s.trim())); return `$need('${short(to)}',m => { ${names.split(',').map(s => s.trim()).map(n => `$out.${n} = m.${n}`).join('; ')} })` })
    text = text.replace(/\bimport\('([^']+)'\)/g,(_, from) => { const to = at(from); needs.push(to); return `Promise.resolve().then(() => $need('${short(to)}'))` })
    text = text.replace(/\bimport\.meta\.url\b/g,"''")
    text = text.replace(/^export (async function|function\*|function|const|let|class) (\{[^}]+\}|\w+)/gm,(_, kind, name) => { shows.push(...name[0]==='{' ? name.slice(1,-1).split(',').map(s => s.trim()) : [name]); return `${kind} ${name}` })
    text = text.replace(/^export \{([^}]+)\}$/gm,(_, names) => { shows.push(...names.split(',').map(s => s.trim())); return '' })
    if (/^\s*(import|export)\b/m.test(text)) throw new Error('There is a form of import or export in '+path+' that the bundle does not know: '+/^\s*(import|export)\b.*/m.exec(text)[0])
    parts.set(path,{shows,passed,text})
    needs.forEach(read)
    order.push(path)
  }
  read(page)
  read(first)
  // export const a = 1, b = 2: the second name shows up as soon as someone asks for it
  for (const [path,name] of wanted) { const {shows,passed,text} = parts.get(path); if (!shows.includes(name) && !passed.includes(name)) { if (!new RegExp(`^const .*, ${name} = `,'m').test(text)) throw new Error(`${name} is not in ${path}`); shows.push(name) } }
  for (const [path,{shows,text}] of parts) modules.set(path,`define('${short(path)}',($need, $out) => {\n${text}\n${shows.length ? `Object.assign($out,{${shows.join(',')}})` : ''}\n})`)
  // A module that is needed before it is done is handed over as soon as it is
  return `// Made by 3d/build.mjs out of phase-shift/ and 3d/rules/. Do not change it here.
;(() => {
const modules = {}
const define = (name, run) => { modules[name] = {run,out:{},state:0,wait:[]} }
const $need = (name, take) => {
  const m = modules[name]
  if (!m.state) { m.state = 1; m.run($need,m.out); m.state = 2; for (const f of m.wait.splice(0)) f(m.out) }
  if (take) m.state===2 ? take(m.out) : m.wait.push(take)
  return m.out
}
${plural}
${modules.get(page)}
const {document,window,matchMedia,location,URL,localStorage,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout} = $need('${short(page)}'), devicePixelRatio = 1, innerWidth = 1e9, innerHeight = 1e9
${order.filter(p => p!==page).map(p => modules.get(p)).join('\n')}
$need('${short(first)}')
})()
`
}
// The small engine in the installed game knows no languages, so numbers are written by hand
const plural = `if (typeof Intl==='undefined') Number.prototype.toLocaleString = function(lang = 'de-DE', {minimumFractionDigits:low = 0, maximumFractionDigits:high = Math.max(3,low)} = {}) {
  if (!Number.isFinite(+this)) return +this!==+this ? 'NaN' : this<0 ? '-\\u221e' : '\\u221e'
  let [whole,part = ''] = Math.abs(this).toFixed(high).split('.')
  while (part.length>low && part.endsWith('0')) part = part.slice(0,-1)
  const de = lang.startsWith('de'), some = +whole || /[1-9]/.test(part)
  return (this<0 && some ? '-' : '')+whole.replace(/\\B(?=(\\d{3})+$)/g,de ? '.' : ',')+(part ? (de ? ',' : '.')+part : '')
}`
