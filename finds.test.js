import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { secrets, secretFor, discover, finds, isFound, setFinds } from './finds.js'
import { badges, overview } from './badges.js'
import { fold } from './search.js'
import { knows } from './osd.js'
import { sounds, tunes } from './sound.js'

const read = name => JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const source = readFileSync('secrets.js','utf8')
const {glyphs} = read('stickers')

test('every surprise can be found, seen and named', () => {
  assert.equal(new Set(secrets.map(({id})=>id)).size,secrets.length)
  for (const {id,motif,name,hint,words,episode} of secrets) {
    assert.ok(glyphs[motif],id+' needs the motif '+motif)
    for (const texts of [name,hint]) assert.ok(texts.length===2 && texts.every(Boolean),id)
    assert.ok(id==='console' || source.includes(`  async ${id}(`),id+' needs an effect')
    assert.ok(words || episode || source.includes(`reveal('${id}'`) || readFileSync('app.js','utf8').includes(`reveal('${id}')`) ||
      readFileSync('card.js','utf8').includes(`replay('${id}'`),id+' needs a trigger')
    if (episode) assert.ok(read(episode[0])[episode[1]-1],id+' needs an existing episode')
  }
})

test('the solutions list every surprise with its number', () => {
  const rows = [...readFileSync('docs/easter-eggs.md','utf8').matchAll(/^\| (\d+) \| ([^|]+) \| ([^|]+) \|$/gm)]
  assert.deepEqual(rows.map(([,number,name])=>[Number(number),name]),secrets.map(({name},i)=>[i+1,name[0]]))
  // Every secret word in the table really works, every episode is the right one.
  rows.forEach(([,,,text],i)=>{
    const {id,episode} = secrets[i], words = text.match(/Geheimwort: ([^.]+)/)?.[1].split(/, | oder /) ?? []
    for (const word of words) assert.equal(secretFor(word)?.id,id,word)
    if (episode) assert.match(text,new RegExp(`Folge ${episode[1]} abhaken`),id)
  })
})

test('a secret word belongs to one surprise only', () => {
  const words = secrets.flatMap(({id,words = []})=>words.map(word=>[fold(word),id]))
  assert.equal(new Set(words.map(([word])=>word)).size,words.length)
  for (const [word,id] of words) assert.equal(secretFor(word.toUpperCase()+' !').id,id)
  for (const query of ['','one piece','312','monster']) assert.equal(secretFor(query),undefined)
})

test('a find is stored once and only with a known name', () => {
  setFinds({logo:5,quatsch:6,gear:'x',rain:0})
  assert.deepEqual(finds(),{logo:5})
  assert.equal(discover('logo',9),false)
  assert.equal(discover('quatsch',9),false)
  assert.equal(discover('gear',9),true)
  assert.deepEqual(finds(),{logo:5,gear:9})
  assert.ok(isFound('gear') && !isFound('rain'))
  setFinds()
  assert.deepEqual(finds(),{})
})

const at = (m,d,h,i = 0) => new Date(2026,m-1,d,h,i).getTime()
const show = (seen, extra) => ({episodes:Array.from({length:12},(_,i)=>({n:i+1,minutes:24})), arcs:[], films:[], picks:{},
  ratings:{episodes:{},arcs:{}}, filmSeen:{}, seen, ...extra})
const earned = (shows,...rest) => badges(overview(shows,...rest)).filter(badge=>badge.earned).map(({id})=>id)

test('every special sticker has its own motif and a goal', () => {
  const list = badges(overview([show({})]))
  assert.equal(new Set(list.map(({id})=>id)).size,list.length)
  for (const {id,motif,name,how,goal} of list) {
    assert.ok(glyphs[motif],id+' needs the motif '+motif)
    assert.ok(name.length===2 && how.length===2 && goal>0,id)
  }
  assert.deepEqual(earned([show({})]),[])
  assert.deepEqual(earned([]),[])
})

test('special stickers follow from what you watched and when', () => {
  assert.deepEqual(earned([show({1:at(5,4,20)}),show({})]),['first'])
  assert.ok(earned([show({1:at(5,4,1)})]).includes('owl'))
  assert.ok(!earned([show({1:at(5,4,4)})]).includes('owl'))
  assert.ok(earned([show({1:at(5,4,6)})]).includes('early'))
  assert.ok(earned([show({1:at(12,25,20)})]).includes('christmas'))
  assert.ok(earned([show({1:at(1,1,20)})]).includes('newyear'))
  const evening = Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,at(5,4,18,i*5)]))
  assert.ok(earned([show(evening)]).includes('marathon'))
  // Marking ten episodes at once is catching up, not a marathon.
  assert.ok(!earned([show(Object.fromEntries(Object.keys(evening).map(n=>[n,at(5,4,18)])))]).includes('marathon'))
  assert.ok(earned([show({1:at(5,4,18)}),show({1:at(5,4,19)}),show({1:at(5,4,20)})]).includes('trio'))
  assert.ok(earned([show({1:at(5,4,18)},{ratings:{episodes:{1:10},arcs:{}}})]).includes('ten'))
  assert.ok(earned([show({})],10,32).includes('detective'))
  assert.ok(!earned([show({})],31,32).includes('master'))
  assert.ok(earned([show({})],32,32).includes('master'))
})

test('the old lettering knows every sign it has to show', () => {
  const texts = [...source.matchAll(/(?:osd|recorderSign)\((?:t\()?'([^']+)'(?:,'([^']+)')?/g)].flatMap(m=>m.slice(1).filter(Boolean))
  assert.ok(texts.length>6)
  for (const text of [...texts,'▶▶','◀◀','12:00','0123456789:']) assert.ok(knows(text),text)
  assert.ok(!knows('@'))
})

test('every sound exists and every series has its own signal', () => {
  for (const file of readdirSync('.').filter(name=>/^[a-z]+\.js$/.test(name))) {
    for (const [,call] of readFileSync(file,'utf8').matchAll(/\bplay\(([^()]*)/g)) {
      for (const [,name] of call.split(',')[0].matchAll(/'(\w+)'/g)) assert.ok(sounds[name],file+' '+name)
    }
  }
  for (const [id,{kind}] of Object.entries(read('aniworld'))) assert.ok(tunes[kind ?? 'custom'],id)
  assert.ok(tunes.custom)
})
