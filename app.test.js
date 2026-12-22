import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { activity, unfinished } from './tracker.js'

const at = (y,m,d,h=20) => new Date(y,m-1,d,h).getTime()
const show = seen => ({episodes:Array.from({length:9},(_,i)=>({n:i+1})),seen,filmSeen:{}})

test('the calendar counts days and keeps a streak open until tonight', () => {
  const now = at(2026,4,1,9) // Wednesday, after the change to daylight saving time
  const result = activity([show({1:at(2026,3,28),2:at(2026,3,29),3:at(2026,3,30),4:at(2026,3,31),5:at(2026,3,31,23)})],now,2)
  assert.equal(result.streak,4)
  assert.equal(result.week,3)
  assert.deepEqual(result.days.map(d=>d.count),[0,0,0,0,0,1,1,1,2,0])
  assert.equal(result.days[0].date.getDay(),1)
})

test('marking many episodes at once is not a watching day', () => {
  const now = at(2026,4,1)
  assert.equal(activity([show({1:now,2:now,3:now})],now).streak,0)
})

test('the last watched series comes first, finished and planned ones are left out', () => {
  const [a,b,done] = [show({1:5}),show({1:9}),show(Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,99])))]
  assert.deepEqual(unfinished([a,b,done,show({})]),[b,a])
})

test('the offline copy contains every file the app needs', () => {
  const files = [...readFileSync('sw.js','utf8').match(/const shell = \[([^]*?)\n\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1])
  for (const file of files) assert.ok(existsSync(file),file)
  const needed = ['assets','data','props','vhs'].flatMap(dir=>readdirSync(dir)
    .filter(name=>/\.(js|json|css|svg|ttf)$|-logo\./.test(name)).map(name=>dir+'/'+name))
  for (const [,file] of readFileSync('app.js','utf8').matchAll(/from '\.\/([^']+)'/g)) needed.push(file)
  assert.deepEqual(needed.filter(file=>!files.includes(file)),[])
  for (const {src} of JSON.parse(readFileSync('manifest.webmanifest')).icons) assert.ok(existsSync(src),src)
})
