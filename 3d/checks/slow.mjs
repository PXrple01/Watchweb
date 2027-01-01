// How long the rules and pages need for a picture: node --jitless checks/slow.mjs rules/all.js [old-all.js …]
// Without --jitless Node is much faster than the game. Every run is done five times and the best time of every picture counts, because the computer does other things too.
import { play, start } from './run.mjs'
for (const name of ['wave59','wave89']) for (const file of process.argv.slice(2)) {
  let best = []
  for (let k = 0; k<5; k++) {
    const {ask,raw} = start(file,name), row = []
    for (let i = 0; i<900; i++) { ask('clock',{by:1000/120}); const t = process.hrtime.bigint(); raw('frame'); row.push(Number(process.hrtime.bigint()-t)/1e6); play(ask,i) }
    best = row.map((v, i) => Math.min(v,best[i] ?? Infinity))
  }
  const fight = best.slice(300), list = [...fight].sort((a, b) => a-b), at = k => list[Math.floor(list.length*k)].toFixed(2)
  console.log(name,file,'ms: middle',at(.5),'· 95 of 100',at(.95),'· 99 of 100',at(.99),'· slowest',fight.map((v, i) => [v,i+300]).sort((a, b) => b[0]-a[0]).slice(0,4).map(([v,i]) => v.toFixed(1)+' (picture '+i+')').join(', '))
}
