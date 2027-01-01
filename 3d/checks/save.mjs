// Makes a save where everything is open and a run goes on at the wave you want:
// node checks/save.mjs file.json hero wave [boss] [item+5,item,…] [next|shop|talent]
// The game finds it as "<data folder>/godot/app_userdata/Phase Shift/phase-shift.json". A check gets its own data folder with XDG_DATA_HOME.
import { writeFileSync } from 'node:fs'
import { newGame } from '../../phase-shift/game.js'
import { talents } from '../../phase-shift/talents.js'
import { save } from './run.mjs'
const [to,hero,wave,boss,bag,state = 'next'] = process.argv.slice(2), all = save('open'), key = 'phase-shift.file.v1', file = JSON.parse(all[key])
let seed = 5
const g = newGame(960,570,() => (seed = seed*16807%2147483647)/2147483647,{hero})
Object.assign(g,{wave:+wave,score:3000*wave,purse:5000,kills:60*wave})
if (bag) g.bag = bag.split(',').map(x => { const [id,up = 0] = x.split('+'); return {id,up:+up,n:0} })
const run = {...g.pack(true),state}
if (state==='talent') run.offer = talents.filter(t => t.step===1 && [hero,''].includes(t.who)).slice(0,3).map(t => t.id)
if (boss) { run.order1 = g.order1.filter(x => x!==boss); run.order1.splice(((+wave+1)/5-1)%10,0,boss) }
all[key] = JSON.stringify({...file,run,hero})
writeFileSync(to,JSON.stringify(all))
console.log(hero,'wave',run.wave,run.state)
