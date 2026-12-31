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
