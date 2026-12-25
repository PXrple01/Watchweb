// Keeps one JSON file in a private GitHub repository in step with this browser.
// Each merge compares three states: the last common one, this device and GitHub.
const file = 'kassetto.json'
const maps = [['seen'],['filmSeen'],['picks'],['ratings','episodes'],['ratings','arcs']]
const leaves = ['meta','design','skipFiller','hideFiller','removed']
// Whatever is only added or thrown away as a whole: receipts of marathons and reading nights,
// and the figures from the capsule machine
const piles = ['receipts','nights','figures']
const custom = id => /^s\d+$/.test(id)
const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
const same = (a,b) => stable(a) === stable(b)
const at = (item,path) => object(path.reduce((value,key) => value?.[key], item))

function stable(value) {
  if (!value || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(stable).join() + ']'
  return '{' + Object.keys(value).filter(key => value[key] !== undefined).sort()
    .map(key => JSON.stringify(key) + ':' + stable(value[key])).join() + '}'
}
export const sameShows = (a,b) => same(a?.shows,b?.shows)
const sameState = (a,b) => sameShows(a,b) && same(object(a.finds),object(b.finds)) && (a.name ?? '')===(b.name ?? '') &&
  piles.every(pile => same(object(a[pile]),object(b[pile])))
// Older files and older page versions know neither finds nor a name nor receipts.
const extras = (finds, name, list) => ({...(Object.keys(finds).length && {finds}), ...(name !== undefined && {name}),
  ...Object.fromEntries(piles.flatMap((pile,i) => list[i] ? [[pile,list[i]]] : []))})

export function snapshot(shows, base, {finds, name = base?.name, ...own} = {}) {
  // Keep entries that an older page version does not know yet.
  const result = {...object(base?.shows)}
  for (const show of shows) {
    const {id, name, episodes, source, design, skipFiller, hideFiller, removed, seen, filmSeen, picks, ratings} = show
    const item = {design, skipFiller:!!skipFiller, ...(hideFiller && {hideFiller}), removed:!!removed, seen:{...seen}, filmSeen:{...filmSeen},
      picks:{...picks}, ratings:{episodes:{...ratings.episodes}, arcs:{...ratings.arcs}}}
    if (custom(id)) item.meta = {name, total:episodes.length, source}
    for (const path of [['seen'],['ratings','episodes']]) {
      for (const [n,value] of Object.entries(at(base?.shows?.[id],path))) {
        if (Number(n) > episodes.length) at(item,path)[n] = value
      }
    }
    result[id] = item
  }
  // An empty list says that the last receipt was thrown away. Without any it stays out.
  const list = piles.map(pile => {
    const mine = own[pile] ?? base?.[pile]
    return base?.[pile] || Object.keys(object(mine)).length ? mine : undefined
  })
  return structuredClone({version:1, shows:result, ...extras({...object(base?.finds),...finds},name,list)})
}

function choose(base, local, remote, hasBase, newest) {
  if (same(local,remote)) return local
  if (hasBase && same(local,base)) return remote
  if (hasBase && same(remote,base)) return local
  // Changed on both devices. A value beats a deletion, so no checkmark is lost.
  if (local === undefined) return remote
  if (remote === undefined) return local
  if (newest) return Math.max(local,remote)
  // A newly connected device still has defaults. Prefer the shared state.
  return hasBase ? local : remote
}

export function merge(base, local, remote) {
  const shows = {}
  for (const id of new Set([...Object.keys(local.shows),...Object.keys(remote.shows)])) {
    const [b,l,r] = [base,local,remote].map(doc => doc?.shows[id])
    if (!l || !r) { shows[id] = l || r; continue }
    const item = shows[id] = {ratings:{}}
    for (const key of leaves) {
      const value = choose(b?.[key],l[key],r[key],!!b)
      if (value !== undefined) item[key] = value
    }
    for (const path of maps) {
      const [mb,ml,mr] = [b,l,r].map(value => at(value,path))
      const target = {}
      for (const key of new Set([...Object.keys(ml),...Object.keys(mr)])) {
        const value = choose(mb[key],ml[key],mr[key],!!b,path[0].toLowerCase().endsWith('seen'))
        if (value !== undefined) target[key] = value
      }
      if (path.length === 2) item[path[0]][path[1]] = target
      else item[path[0]] = target
    }
  }
  // A find never gets lost, the first time counts.
  const finds = {}
  for (const doc of [local,remote]) for (const [id,time] of Object.entries(object(doc.finds))) {
    if (time > 0) finds[id] = Math.min(time,finds[id] ?? time)
  }
  const name = remote.name === undefined ? local.name : choose(base?.name,local.name,remote.name,!!base)
  // Receipts never change, they only come and go. Who knows none cannot have deleted any.
  const list = piles.map(pile => {
    if (!local[pile] || !remote[pile]) return local[pile] ?? remote[pile]
    const [mb,ml,mr] = [base,local,remote].map(doc => object(doc?.[pile]))
    return Object.fromEntries([...new Set([...Object.keys(ml),...Object.keys(mr)])]
      .map(id => [id,choose(mb[id],ml[id],mr[id],!!base?.[pile])]).filter(([,value]) => value !== undefined))
  })
  return structuredClone({version:1, shows, ...extras(finds,name,list)})
}

export function readDocument(text) {
  const doc = JSON.parse(text)
  if (doc?.version !== 1 || !doc.shows || typeof doc.shows !== 'object' || Array.isArray(doc.shows) ||
      Object.entries(doc.shows).some(([id,item]) => !/^[a-z0-9-]+$/i.test(id) || !item || typeof item !== 'object')) {
    throw new SyncError('format')
  }
  return doc
}

export class SyncError extends Error {
  constructor(code) { super(code); this.code = code }
}

const encode = text => {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary)
}
const decode = text => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g,'')), c => c.charCodeAt(0)))

export function remoteStore({repo, token}, request = (...args) => fetch(...args)) {
  const root = 'https://api.github.com/repos/' + repo
  async function call(path, options = {}) {
    let response
    try {
      response = await request(root + path, {...options, cache:'no-store', referrerPolicy:'no-referrer', headers:{
        Accept:'application/vnd.github+json', Authorization:'Bearer ' + token, 'X-GitHub-Api-Version':'2022-11-28'
      }})
    } catch { throw new SyncError('offline') }
    if (response.status === 401) throw new SyncError('token')
    if (response.status === 403 || response.status === 429) throw new SyncError('denied')
    return response
  }
  return {
    // The watch history must never end up in a public repository.
    async check() {
      const response = await call('')
      if (!response.ok) throw new SyncError('repo')
      if ((await response.json()).private !== true) throw new SyncError('public')
    },
    async read() {
      const response = await call('/contents/' + file)
      if (response.status === 404) return null
      if (!response.ok) throw new SyncError('server')
      const {sha, content} = await response.json()
      let doc
      try { doc = readDocument(decode(content)) } catch { throw new SyncError('format') }
      return {sha, doc}
    },
    // The sha makes GitHub reject the write if another device was faster.
    async write(doc, sha) {
      const response = await call('/contents/' + file, {method:'PUT', body:JSON.stringify({
        message:'Kassetto: Stand aktualisiert', content:encode(JSON.stringify(doc)), ...(sha && {sha})
      })})
      if (response.status === 409 || response.status === 422) return false
      if (response.status === 404) throw new SyncError('repo')
      if (!response.ok) throw new SyncError('server')
      return true
    }
  }
}

export function createSync({store, base = null, local, apply, status = () => {}, wait = ms => new Promise(r => setTimeout(r,ms))}) {
  let running, again = false, stopped = false
  async function once() {
    for (let attempt = 0; attempt < 5; attempt++) {
      if (attempt) await wait(700*attempt)
      const remote = await store.read()
      if (stopped) return
      const rev = remote?.doc.rev || 0
      // GitHub can briefly answer with an older copy after a write.
      if (remote && base && rev < base.rev) continue
      const mine = local(base)
      let merged = mine
      if (remote) {
        merged = merge(base,mine,remote.doc)
        const changed = !sameState(merged,mine)
        base = remote.doc
        apply(merged,changed)
        if (sameState(merged,remote.doc)) return
      }
      const next = {...merged, rev:Math.max(rev,base?.rev || 0)+1}
      if (await store.write(next,remote?.sha)) {
        if (stopped) return
        base = next
        apply(next,false)
        return
      }
    }
    throw new SyncError('busy')
  }
  return {
    get base() { return base },
    stop() { stopped = true },
    run() {
      if (stopped) return Promise.resolve()
      again = true
      return running ??= (async () => {
        status('running')
        try {
          while (again && !stopped) { again = false; await once() }
          if (!stopped) status('ok')
        } catch (error) {
          if (!stopped) status(error.code || 'server')
        } finally { running = null }
      })()
    }
  }
}
