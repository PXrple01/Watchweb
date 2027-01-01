// Plays the rules of the 3D version without Godot. The chance and the clock are always the same, so two runs can be compared.
import { readFileSync, readdirSync } from 'node:fs'
import vm from 'node:vm'

const here = path => new URL(path,import.meta.url)
export const names = readdirSync(here('saves')).map(f => f.replace('.json',''))
export const save = name => JSON.parse(readFileSync(here(`saves/${name}.json`),'utf8'))
export function start(file, name) {
  let seed = 77
  const c = vm.createContext({console,performance:{now:() => 0}})
  c.luck = () => (seed = seed*16807%2147483647)/2147483647
  vm.runInContext('Math.random = luck',c)
  vm.runInContext(readFileSync(file,'utf8'),c,{filename:'all.js'})
  const p = vm.runInContext('phase3d',c), raw = (what, v = {}) => p.ask(what,JSON.stringify(v)), ask = (what, v) => JSON.parse(raw(what,v))
  ask('open',{store:save(name),lang:'de',own:true,full:false,width:1783,height:868,touch:false,calm:false,sharp:1})
  return {ask,raw,luck:() => seed}
}
// What a player does in picture i of a fight: goes around in a circle and uses everything
export function play(ask, i) {
  if (i===60) ask('press',{find:['[data-act=continue]']})
  if (i<=90 || i%41) return
  const w = i/60
  for (const kind of ['down','up']) ask('point',{kind,x:800,y:400,fx:480+300*Math.cos(w),fy:285+180*Math.sin(w),button:2,touch:false})
  for (const key of ['x','q','w','e']) for (const down of [true,false]) ask('key',{key,code:'',down,back:false})
}
