// The big test without pictures: node make/check.mjs [group] · tools/all.gd plays the same in Godot
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { bundle } from './bundle.mjs'
import { setup } from './setup.mjs'

const text = bundle(fileURLToPath(new URL('../rules/check.js',import.meta.url)),setup)
const [,,what,to] = process.argv
if (what==='write') writeFileSync(to,text) // for Godot
else {
  (0,eval)(text)
  const ask = (name, v = {}) => JSON.parse(phase3d.ask(name,JSON.stringify(v))), list = ask('cases')
  let bad = 0
  list.forEach((c, n) => {
    if (what && c.group!==what) return
    ask('begin',{n})
    while (!ask('go',{steps:30}).done);
    const r = ask('end')
    if (r.faults.length) { bad++; console.log(c.group,c.id,r.faults.join()) }
    if (to) writeFileSync(to,JSON.stringify(r)+'\n',{flag:'a'})
  })
  console.log(bad ? bad+' with faults' : 'all fine')
}
