import test from 'node:test'
import assert from 'node:assert/strict'
import { createSync, merge, remoteStore, snapshot, readDocument, SyncError } from './sync.js'

const show = (seen = {}, extra = {}) => ({id:'bleach', name:'Bleach', episodes:Array(10).fill({}), design:[0,0,0],
  skipFiller:false, removed:false, seen, filmSeen:{}, picks:{}, ratings:{episodes:{},arcs:{}}, ...extra})
const doc = (seen, extra) => snapshot([show(seen,extra)])
const seen = d => d.shows.bleach.seen

// A small GitHub: optimistic locking by sha, optionally one stale answer.
function server() {
  let sha = 0, body = null, old = null
  const api = {stale:false, isPrivate:true, puts:0, before:null, async request(url, options) {
    const reply = (status,data) => ({status, ok:status<300, json:async()=>data})
    assert.equal(options.headers.Authorization,'Bearer secret')
    if (!url.includes('/contents/')) return reply(200,{private:api.isPrivate})
    if (options.method === 'PUT') {
      const race = api.before; api.before = null; race?.()
      const put = JSON.parse(options.body)
      if (put.sha !== (sha ? String(sha) : undefined)) return reply(409)
      old = {sha:String(sha),content:body}; body = put.content; sha++; api.puts++
      return reply(200,{})
    }
    if (api.stale) { api.stale = false; return reply(200,old) }
    return body ? reply(200,{sha:String(sha),content:body}) : reply(404)
  }, set(d) { old = {sha:String(sha),content:body}; body = btoa(JSON.stringify(d)); sha++ }}
  return api
}
function device(api, initial = {}) {
  const d = {show:show(initial), states:[]}
  d.sync = createSync({store:remoteStore({repo:'a/b',token:'secret'},api.request), wait:async()=>{},
    local:base=>snapshot([d.show],base), status:s=>d.states.push(s),
    apply(next,changed) { if (changed) Object.assign(d.show,structuredClone(next.shows.bleach)) }})
  return d
}

test('two devices exchange additions and removals', async () => {
  const api = server(), a = device(api,{1:11}), b = device(api,{2:22})
  await a.sync.run(); await b.sync.run(); await a.sync.run()
  assert.deepEqual(a.show.seen,{1:11,2:22}); assert.deepEqual(b.show.seen,{1:11,2:22})
  delete a.show.seen[1]; b.show.seen[3] = 33
  await a.sync.run(); await b.sync.run(); await a.sync.run()
  assert.deepEqual(a.show.seen,{2:22,3:33}); assert.deepEqual(b.show.seen,{2:22,3:33})
  const puts = api.puts
  await a.sync.run()
  assert.equal(api.puts,puts,'an unchanged state must not create a commit')
})

test('hiding fillers travels to the other device and back', () => {
  const hide = seen => doc(seen,{skipFiller:true,hideFiller:true}), skip = doc({1:11},{skipFiller:true})
  assert.equal(merge(skip,hide({1:11}),skip).shows.bleach.hideFiller,true)
  assert.equal(merge(hide({1:11}),hide({1:11}),skip).shows.bleach.hideFiller,undefined)
  // Who never used it keeps the file from before.
  assert.ok(!('hideFiller' in skip.shows.bleach))
})

test('a stale answer from GitHub does not undo a new checkmark', async () => {
  const api = server(), a = device(api,{1:11})
  await a.sync.run(); a.show.seen[2] = 22; await a.sync.run()
  api.stale = true; await a.sync.run()
  assert.deepEqual(a.show.seen,{1:11,2:22}); assert.equal(a.states.at(-1),'ok')
})

test('a simultaneous write is merged instead of overwritten', async () => {
  const api = server(), a = device(api,{1:11})
  await a.sync.run(); a.show.seen[2] = 22
  api.before = () => api.set({...doc({1:11,5:55}),rev:2})
  await a.sync.run()
  assert.deepEqual(a.show.seen,{1:11,2:22,5:55})
})

test('changes made while a request is running are sent as well', async () => {
  const api = server(), a = device(api,{1:11})
  api.before = () => { a.show.seen[4] = 44; a.sync.run() }
  await a.sync.run()
  const b = device(api); await b.sync.run()
  assert.deepEqual(b.show.seen,{1:11,4:44})
})

test('a new device takes the shared design, a known one keeps its own change', () => {
  const remote = doc({},{design:[2,1,0]})
  assert.deepEqual(merge(null,doc({}),remote).shows.bleach.design,[2,1,0])
  assert.deepEqual(merge(remote,doc({},{design:[1,1,1]}),remote).shows.bleach.design,[1,1,1])
})

test('conflicting edits keep the checkmark', () => {
  assert.deepEqual(seen(merge(doc({1:11}),doc({}),doc({1:99}))),{1:99})
})

test('entries unknown to an older page version survive', () => {
  const base = doc({1:11,12:120}); base.shows.neu = structuredClone(base.shows.bleach)
  const local = snapshot([show({1:11})],base)
  assert.deepEqual(seen(local),{1:11,12:120}); assert.ok(local.shows.neu)
})

test('public repositories and damaged files are refused', async () => {
  const api = server(); api.isPrivate = false
  await assert.rejects(remoteStore({repo:'a/b',token:'secret'},api.request).check(),{code:'public'})
  for (const text of ['{"version":2,"shows":{}}','{"version":1,"shows":[]}']) assert.throws(()=>readDocument(text),SyncError)
  api.set({version:2,shows:{}})
  const a = device(api,{1:11}); await a.sync.run()
  assert.equal(a.states.at(-1),'format'); assert.equal(api.puts,0); assert.deepEqual(a.show.seen,{1:11})
})

test('finds are united and keep their first time', () => {
  const [a,b] = [{logo:20,gear:5},{logo:10,rain:7}].map(finds=>snapshot([show()],null,{finds}))
  assert.deepEqual(merge(null,a,b).finds,{logo:10,gear:5,rain:7})
  // A file from an older page version has none. Nothing gets lost.
  assert.deepEqual(merge(null,a,doc({})).finds,{logo:20,gear:5})
  assert.deepEqual(merge(null,doc({}),a).finds,{logo:20,gear:5})
  assert.ok(!('finds' in doc({})) && !('name' in doc({})))
})

test('the name on the card travels, changes and can be removed', () => {
  const named = name => snapshot([show()],null,{name})
  assert.equal(merge(null,doc({}),named('Kim')).name,'Kim')
  assert.equal(merge(null,named('Kim'),doc({})).name,'Kim')
  assert.equal(merge(named('Kim'),named('Kim'),named('Alex')).name,'Alex')
  assert.equal(merge(named('Kim'),named(''),named('Kim')).name,'')
})

test('a find alone is reason enough to sync', async () => {
  const api = server(), a = device(api,{1:11}), b = device(api,{1:11})
  let finds = {logo:3}
  const store = remoteStore({repo:'a/b',token:'secret'},api.request)
  await a.sync.run()
  await createSync({store, wait:async()=>{}, local:base=>snapshot([b.show],base,{finds}), apply(next) { finds = next.finds }}).run()
  assert.equal(api.puts,2)
  assert.deepEqual((await store.read()).doc.finds,{logo:3})
})
