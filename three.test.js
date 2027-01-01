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
