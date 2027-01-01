// The 3D version of Phase Shift in 3d/: everything that is made out of the browser version has to be up to date.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { bundle } from './3d/make/bundle.mjs'
import { made } from './3d/make/made.mjs'
import { rule, setup } from './3d/make/setup.mjs'

test('Godot plays by the same rules as the browser version, npm run build has written them down', () => {
  assert.ok(bundle(rule('main.js'),setup)===readFileSync('3d/rules/all.js','utf8'),'run npm run build')
})
test('the bodies belong to the files they are made from', () => {
  assert.deepEqual(JSON.parse(readFileSync('3d/models/made.txt','utf8')),made,'run npm run build')
  for (const name of Object.keys(made)) assert.ok(existsSync(`3d/models/${name}.bin`),name)
})
test('there is a recording of every sound', () => {
  const text = readFileSync('phase-shift/sounds.js','utf8'), names = [...text.slice(text.indexOf('const sounds = {')).matchAll(/^  (\w+):\(\) =>/gm)].map(m => m[1])
  assert.ok(names.length>30)
  assert.deepEqual(readdirSync('3d/sounds').filter(f => f.endsWith('.wav')).map(f => f.slice(0,-4)).sort(),names.sort(),'run node 3d/make/sounds.mjs')
})
// Some parts of the big test, without pictures. node 3d/make/check.mjs plays all of it.
for (const group of ['moves','ults','bosses','waves','rooms','places','hits']) test('the 3D version plays without a fault: '+group,{concurrency:true},async () => {
  const said = await new Promise(done => execFile('node',['3d/make/check.mjs',group],(e, out, err) => done(out+err)))
  assert.equal(said.trim(),'all fine')
})
// Opens the whole 3D version without a window: a run that waits, and one page after the other.
test('every page between the waves opens in the 3D version, and its small stages know how large they are', async () => {
  const { newGame } = await import('./phase-shift/game.js'), { offer } = await import('./phase-shift/talents.js')
  const open = run => new Promise(done => {
    const code = `import { readFileSync } from 'node:fs'; (0,eval)(readFileSync('3d/rules/all.js','utf8'))
      const ask = (name, v = {}) => JSON.parse(phase3d.ask(name,JSON.stringify(v))), store = {'phase-shift.file.v1':JSON.stringify({hero:'weaver',sum:9e5,run:JSON.parse(process.argv[1])})}
      ask('open',{store,lang:'de',width:1200,height:700,touch:false,calm:false}); ask('size',{width:1200,height:700,touch:false,calm:false}); ask('frame')
      const pressed = ask('press',{find:['[data-act=continue]']}); let f
      for (let i = 0; i<30; i++) { ask('clock',{by:16}); await new Promise(d => setTimeout(d,1)); f = ask('frame') }
      console.log(JSON.stringify({pressed,mode:f.mode,small:Object.values(f.small).map(s => s.size),film:f.scene?.view?.who ?? null}))`
    execFile('node',['--input-type=module','-e',code,JSON.stringify(run)],(e, out, err) => { try { done(JSON.parse(out.trim().split('\n').at(-1))) } catch { done({failed:err}) } })
  })
  const run = (state, more = g => {}) => { const g = newGame(960,570,Math.random,{hero:'weaver'}); g.wave = 14; g.score = 30000; g.purse = 4000; more(g); return {...g.pack(true),state} }
  const bag = ['sonnenklinge','donnerfeder','koenigsdorn'].map(id => ({id,up:5,n:0}))
  const [ult,melt,talent,boss] = await Promise.all([run('ult'),run('melt',g => { g.bag = bag }),run('talent',g => { g.hero.level = 5; offer(g) }),run('next')].map(open))
  assert.deepEqual([ult.mode,melt.mode,talent.mode,boss.mode],['shop','shop','shop','play'],JSON.stringify([ult,melt,talent,boss]).slice(0,900))
  assert.equal(ult.small.length,2)
  assert.equal(talent.small.length,3)
  for (const size of [...ult.small,...talent.small]) assert.ok(size?.length===2 && size[0]>0,'a small stage without a size')
  assert.ok(boss.film?.r>0 && boss.film.me,'the camera knows where the boss of wave 15 stands')
})
// One run from the first wave to the hundredth. After every boss the map has to show the next part of the way, with a room you can go to.
test('the map leads through all 100 waves, and its rooms always stand on the board', async () => {
  const { newGame } = await import('./phase-shift/game.js'), { choices, onward, rows } = await import('./phase-shift/map.js')
  let seed = 11
  const g = newGame(960,570,() => (seed = seed*16807%2147483647)/2147483647,{map:true,hero:'hunter'}), runs = [], parts = new Set()
  for (let i = 0; i<400 && g.wave<100; i++) {
    if (g.state!=='map') { if (g.wave>=100) break; onward(g); continue } // the wave is won, the shop is left
    const part = Math.floor(g.wave/5)
    if (!parts.has(part)) { parts.add(part); if (g.wave) runs.push(g.pack()) }
    assert.ok(g.go(choices(g)[0]))
  }
  assert.equal(g.wave,100)
  assert.ok(parts.size>17,`only ${parts.size} parts`) // now and then there is only one way, then you walk on without a map
  const code = `import { readFileSync } from 'node:fs'; const text = readFileSync('3d/rules/all.js','utf8'), out = []
    for (const run of JSON.parse(readFileSync(0,'utf8'))) {
      (0,eval)(text); const ask = (name, v = {}) => JSON.parse(phase3d.ask(name,JSON.stringify(v)))
      ask('open',{store:{'phase-shift.file.v1':JSON.stringify({hero:'hunter',sum:9e5,run})},lang:'de',width:1783,height:868,touch:false,calm:false}); ask('size',{width:1783,height:868,touch:false,calm:false}); ask('frame')
      const pressed = ask('press',{find:['[data-act=continue]']}); let f
      for (let i = 0; i<12; i++) { ask('clock',{by:500}); await new Promise(d => setTimeout(d,1)); f = ask('frame') }
      const first = f.stage?.map, room = ask('press',{find:['[data-do=room][data-look=open]']}), go = ask('press',{find:['[data-do=enter]']})
      for (let i = 0; i<8; i++) { ask('clock',{by:500}); await new Promise(d => setTimeout(d,1)); f = ask('frame') }
      out.push({pressed,wave:run.wave,rooms:first?.rooms,me:first?.me,room,go,after:f.stage?.map ? 'map' : f.mode})
    }
    console.log(JSON.stringify(out))`
  const list = await new Promise((done, bad) => { const p = execFile('node',['--input-type=module','-e',code],{maxBuffer:1e8},(e, out, err) => { try { done(JSON.parse(out.trim().split('\n').at(-1))) } catch { bad(new Error(err || out)) } }); p.stdin.end(JSON.stringify(runs)) })
  if (process.env.SEE) console.log(JSON.stringify(list.map(l => [l.wave,l.rooms?.length,l.room,l.go,l.after,l.pressed])))
  assert.equal(list.length,runs.length)
  for (const {wave,rooms,me,room,go,after} of list) {
    assert.ok(rooms?.length>4,`no rooms after wave ${wave}`)
    for (const [x,z] of [...rooms,me.slice(1)]) assert.ok(Math.abs(x)<=12 && Math.abs(z)<=7.2,`after wave ${wave} something stands beside the board: ${x}, ${z}`)
    assert.ok(room && go && after!=='map',`after wave ${wave} you can not go on: ${room}, ${go}, ${after}`)
  }
})
test('every enemy has two ways to walk that no other kind has', async () => {
  const text = readFileSync('3d/scripts/gait.gd','utf8'), { kinds } = await import('./phase-shift/foes.js'), gaits = new Set([...text.matchAll(/^\t\t"(\w+)":/gm)].map(m => m[1])), seen = new Set()
  const ways = Object.fromEntries([...text.matchAll(/^\t"(\w+)": (\[\[.+\]\]),$/gm)].map(m => [m[1],JSON.parse(m[2])]))
  for (const id of Object.keys(kinds)) {
    assert.equal(ways[id]?.length,2,id)
    assert.notEqual(ways[id][0][0],ways[id][1][0],id)
    for (const way of ways[id]) { assert.ok(gaits.has(way[0]),way[0]); assert.ok(!seen.has(way.join()),id+' walks like someone else'); seen.add(way.join()) }
  }
})

test('3D: the floor of every place has real cuts and nothing stands out of it', async () => {
  const { gunzipSync } = await import('node:zlib'), { signs } = await import('./3d/make/floors.mjs')
  for (const id in signs) for (const shape of ['wide','tall']) {
    const file = readFileSync(new URL(`./3d/models/floor-${id}-${shape}.bin`,import.meta.url)), data = gunzipSync(file.subarray(4)), n = data.readUInt32LE(0), count = data.readUInt32LE(4)
    assert.equal(data.length,8+n*20+count*4)
    let low = 0, top = -1, last = 0
    for (let i = 0; i<n; i++) { const y = data.readFloatLE(8+i*12+4); low = Math.min(low,y); top = Math.max(top,y) }
    for (let i = 0; i<count; i++) last = Math.max(last,data.readUInt32LE(8+n*20+i*4))
    assert.ok(low<-.19 && top<=0 && last===n-1 && count/3<100000,id+' '+shape)
  }
})

test('3D: a fresh copy of the repo has every letter and sound that Godot asks for', () => {
  const build = readFileSync('3d/build.mjs','utf8'), here = new Set([...build.matchAll(/'(jost|manrope)'/g)].map(m => `fonts/${m[1]}.woff2`))
  if (/import\('\.\/make\/signs\.mjs'\)/.test(build)) here.add('fonts/signs.ttf')
  for (const dir of ['3d','3d/scripts']) for (const name of readdirSync(dir).filter(n => n.endsWith('.gd'))) for (const [,path] of readFileSync(dir+'/'+name,'utf8').matchAll(/res:\/\/([\w\/.-]+\.\w+)"/g))
    assert.ok(here.has(path) || path.startsWith('items/') || existsSync('3d/'+path),name+' needs '+path)
})
