// Is everything the same after a change that only makes it faster? node checks/same.mjs old-all.js rules/all.js [save]
// pictures: every answer letter by letter, on a wild way through fights and menus · game: where everybody is, and the chance
import { names, play, start } from './run.mjs'
const [old,now,only] = process.argv.slice(2)
let bad = 0
for (const name of names) {
  if (only && only!==name) continue
  const both = [old,now].map(f => start(f,name)), all = (what, v) => both.map(b => b.raw(what,v))
  let q = 4711, off = 0, first = -1; const luck = () => (q = q*48271%2147483647)/2147483647, press = find => all('press',{find})
  for (let i = 0; i<2400; i++) {
    all('clock',{by:1000/60})
    const [a,b] = all('frame'), mode = JSON.parse(a).mode
    if (a!==b) { off++; if (first<0) first = i }
    if (i===40) press(['[data-act=continue]','.phase-go'])
    if (i%7===0) all('point',{kind:'move',x:luck()*1783,y:luck()*868,fx:luck()*960,fy:luck()*570,button:0,touch:false})
    if (i%23===0) { const x = luck()*1783, y = luck()*868; for (const kind of ['down','up']) all('point',{kind,x,y,fx:x/1783*960,fy:y/868*570,button:mode==='play' ? 2 : 0,touch:false}) }
    if (i%31===0) for (const key of ['q','w','e','r','1','Tab','ArrowRight']) for (const down of [true,false]) all('key',{key,code:'',down,back:false})
    if (i%401===0) for (const down of [true,false]) all('key',{key:'Escape',code:'',down,back:false})
    if (i%97===0) press(['[data-act=continue]','[data-act=resume]','.phase-go','[data-room]','[data-act=next]'])
  }
  const two = [old,now].map(f => start(f,name)); let far = 0
  for (let i = 0; i<1500; i++) {
    const [a,b] = two.map(t => { t.ask('clock',{by:[16.7,6.06,16.7,8.3][i%4]}); const s = t.ask('frame').scene; play(t.ask,i); return s })
    if (a && b) { if (a.foes.length!==b.foes.length) far = Infinity; a.foes.forEach((f, k) => { const g = b.foes[k]; if (g) far = Math.max(far,Math.hypot(f.x-g.x,f.z-g.z)) }) }
  }
  const same = two[0].luck()===two[1].luck() && far<1e-9
  if (!same) bad++
  console.log(name,'· pictures',off ? `${off} of 2400 differ, the first is ${first}` : 'all the same','· game',same ? 'the same' : 'DIFFERS, by '+far)
}
process.exitCode = bad ? 1 : 0
