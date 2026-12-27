import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { prepareRatings, storyArcs } from './ratings.js'
import { contrast, goal } from './colors.js'

// A page without a screen. Every number that reaches the pen has to be a real one: a single
// broken point would leave a hole in a line.
const real = (name, args) => { for (const n of args) if (typeof n==='number') assert.ok(Number.isFinite(n),`${name} gets ${args}`) }
const tool = () => new Proxy({}, {
  get:(own, name) => own[name] ??= name==='measureText' ? text => ({width:text.length*9}) : name==='createImageData' ? (w, h) => ({data:new Uint8ClampedArray(w*h*4)}) :
    (...args) => { real(String(name),args); return /^create/.test(name) ? tool() : undefined },
  set:(own, name, value) => { if (typeof value==='number') real(String(name),[value]); own[name] = value; return true }
})
globalThis.window = {}
globalThis.document = {querySelector:() => null, addEventListener() {}, createElement:() => ({getContext:tool})}
globalThis.Path2D = class {}
for (const name of ['moveTo','lineTo','arc','ellipse','quadraticCurveTo','bezierCurveTo','closePath','rect','addPath']) Path2D.prototype[name] = (...args) => real(name,args)
globalThis.DOMMatrix = class { scale() { return this } }

const { sheets, survey } = await import('./atlas.js')
const { extend } = await import('./manga.js')
const { hand } = await import('./maps/kit.js')
const { way:ways, brief } = await import('./maps/paper.js')
const { cutOut } = await import('./maps/figures.js')
const data = name => JSON.parse(readFileSync('data/'+name+'.json','utf8'))
const catalog = data('aniworld'), books = data('manga'), guides = data('guides')

function load(id, more = 0) {
  const entry = catalog[id] ?? books[id], show = {id,kind:id,name:entry.name,minutes:entry.minutes,entry,source:entry,seen:{},filmSeen:{},films:[],picks:{}}
  if (catalog[id]) show.episodes = data(id)
  else { show.media = 'manga'; extend(show); if (more) extend(show,show.episodes.length+more) }
  return prepareRatings(show,guides[entry.slug])
}
const see = (show, count) => { show.seen = Object.fromEntries(show.episodes.slice(0,count).map(({n}) => [n,1])); return show }

function check(show, map) {
  const sheet = map.plan(show.arcs), [w,h] = sheet.size, ids = show.arcs.map(({id}) => id)
  assert.deepEqual(sheet.places.map(({id}) => id).toSorted((a,b) => a-b),ids,'one place for every arc')
  for (const {id,x,y} of sheet.places) assert.ok(x>0 && x<w && y>0 && y<h,`place ${id} lies on the sheet`)
  assert.ok(sheet.scroll || sheet.folds?.every(n => n>0),'a map has folds, a scroll has rollers')
  if (sheet.tall) assert.ok(h>w,'the eye only rides along on a tall sheet')
  return sheet
}

for (const id of Object.keys(sheets)) {
  const map = await import(`./maps/${id}.js`)
  test(`the map of ${id} has a place for every arc and draws in every state`, async () => {
    const show = load(id), sheet = check(show,map), [w,h] = sheet.size, arcs = new Map(show.arcs.map(arc => [arc.id,arc]))
    const story = sheet.places.filter(({id}) => !arcs.get(id).extra), way = (sheet.way ?? ways)(story,sheet.via)
    assert.deepEqual(story.map(({id}) => id),storyArcs(show).map(({id}) => id),'the way follows the story')
    assert.equal(way.length,story.length)
    way.flat().forEach(point => real('the way',point))
    let throws
    const owners = new Map()
    for (const seen of [0,Math.round(show.episodes.length*.4),show.episodes.length]) {
      const state = survey(see(show,seen)), k = hand(tool(),{fine:4/4.5,colors:map.colors,seed:3,...map.look.hand})
      k.face = map.look.face
      k.style = map.look.style ?? ''
      k.stands = id => state.tones[id]>0 && !arcs.get(id).extra
      // Whatever you know, the same dice fall. Otherwise trees would jump after the next episode.
      const {seed, roll} = k, thrown = [], note = dice => thrown.push(dice.twin()())
      k.seed = n => { note(k.roll); seed(n) }
      const here = story.findIndex(({id}) => id===state.here), last = story.findLastIndex(({id}) => state.tones[id]>0)
      const t = (de,en) => {
        assert.equal(typeof en,'string',`missing English map text for ${de}`)
        return seen===show.episodes.length ? en : de
      }
      await map.draw(k,{...sheet,t,pause:async () => {},way,tone:id => state.tones[id] ?? 0,count:Math.max(here,last,0)+1,arcs:show.arcs,state,words:['0 von 0 Orten bereist']})
      for (const {id} of sheet.places) {
        const [left,top,right,bottom] = k.boxes.get(id) ?? []
        assert.ok(right-left>20 && bottom-top>20,`place ${id} has a box`)
        assert.ok(left>-20 && top>-20 && right<w+20 && bottom<h+20,`place ${id} stays on the sheet`)
      }
      if (id==='onepiece' && seen===show.episodes.length) {
        const islands = [...k.boxes]
        for (const [i,[a,[l,t,r,b]]] of islands.entries()) {
          for (const [other,[x,y,u,v]] of islands.slice(i+1)) {
            assert.ok(r<=x || b<=y || l>=u || t>=v,`islands ${a} and ${other} overlap`)
          }
        }
        for (const crossing of [62,523]) {
          const ridges = k.figures.filter(f => f.id===crossing && f.box[3]-f.box[1]>350)
          assert.equal(ridges.length,2,'two mountain folds at each crossing')
        }
        assert.deepEqual(k.figures.filter(f => f.id===1156).map(f => !!f.late),[false,true],'the crown of Elbaph rises after the trunk')
      }
      note(roll)
      note(k.roll)
      assert.deepEqual(thrown,throws ??= thrown,'the dice do not depend on what you know')
      // Every place of the story that you know stands up, all others stay flat.
      assert.deepEqual([...new Set(k.figures.map(({id}) => id))].toSorted((a,b) => a-b),story.map(({id}) => id).filter(id => state.tones[id]>0).toSorted((a,b) => a-b),'who stands up')
      const cut = new Map()
      for (const figure of k.figures) {
        const {id, order, box:[left,top,right,bottom], on} = figure
        assert.ok(left>-20 && top>-20 && right<w+20 && bottom<h+20,`the figure of place ${id} stays on the sheet`)
        assert.ok(!owners.has(order) || owners.get(order)===id,'a layer always has the same number')
        owners.set(order,id)
        const piece = cutOut(k,figure,2,'#fff')
        assert.ok(piece.canvas.width*piece.canvas.height<16e6)
        real('the hinge',piece.hinge)
        if (on) assert.deepEqual([piece.hinge,piece.tall],[cut.get(on).hinge,cut.get(on).tall],'a second layer moves with the first one')
        cut.set(figure,piece)
      }
    }
  })
  test(`the map of ${id} has fonts and names that can be read`, () => {
    for (const file of Object.values(map.fonts ?? {})) assert.ok(existsSync(new URL(file,new URL('./maps/',import.meta.url))),file)
    const {ink = '#1a1216', paper = '#f8edd4', lit, dark} = map.look.names ?? {}
    assert.ok(contrast(ink,paper)>=goal)
    if (lit) assert.ok(contrast(lit,dark)>=goal)
  })
}

test('One Piece never runs out of places', async () => {
  const {plan} = await import('./maps/onepiece.js'), {places} = plan(Array.from({length:12},(_,i) => ({id:5000+i,extra:i%3===0})))
  assert.equal(places.length,12)
  assert.equal(new Set(places.map(({x,y}) => `${x} ${y}`)).size,12)
})

test('running manga get new places by themselves', async () => {
  for (const id of ['pickmeup','overgeared']) {
    const map = await import(`./maps/${id}.js`), before = load(id).arcs.length, show = load(id,200)
    assert.ok(show.arcs.length>before)
    check(show,map)
  }
})

test('new seasons extend the three terraces without moving earlier places', async () => {
  for (const id of ['shangrila','aoashi','shadow']) {
    const {plan} = await import(`./maps/${id}.js`)
    const show = load(id), first = plan(show.arcs).places
    show.arcs.push(...Array.from({length:7},(_,i) => ({id:100+i})))
    const {places} = check(show,{plan})
    assert.deepEqual(places.slice(0,first.length),first)
    assert.equal(new Set(places.map(p => [p.x,p.y].join())).size,places.length)
  }
})

test('long names of arcs are cut so that they still differ', () => {
  for (const [id,entry] of Object.entries({...catalog,...books})) for (const key of ['name','en']) {
    const names = load(id).arcs.map(arc => arc[key] ?? arc.name), short = names.map(name => brief(name,names))
    assert.equal(new Set(short).size,new Set(names).size,entry.name)
    assert.ok(short.every(name => name.length>2))
  }
})

test('moving ink stays small, finite and independent of the stored progress', async () => {
  for (const id of Object.keys(sheets)) {
    const {plan,air} = await import(`./maps/${id}.js`)
    assert.equal(typeof air,'function',id)
    const show = load(id), {places,size:[w,h]} = plan(show.arcs)
    for (const here of places) {
      const details = []
      const drift = (shape,x,y,size,ink,time,dx,dy,turn = 0,strength = 1) => {
        assert.ok(shape && ink && time>1 && strength>0 && strength<=1)
        assert.ok([x,y,size,time,dx,dy,turn].every(Number.isFinite),id)
        assert.ok(size>0 && size<=260,id)
        details.push(shape)
      }
      air({drift,here,w,h,places,tone:() => 1})
      assert.ok(details.length>=2 && details.length<=60,id)
    }
  }
})

test('a narrow phone sees moving details near every current arc, even on blank paper', async () => {
  const width = 320, height = 640
  for (const id of Object.keys(sheets)) {
    const {plan,air} = await import(`./maps/${id}.js`)
    const sheet = plan(load(id).arcs), {places,size:[w,h]} = sheet
    const zoom = sheet.scroll ? height*.8/h : sheet.zoom
    for (const here of places) for (const known of [0,1]) {
      let nearby = 0
      // Sample drifting pieces halfway through their path, orbiting ones at the top.
      const drift = (shape,x,y,size,ink,time,dx,dy) => {
        const orbit = shape==='orbit'
        const left = width/2+(x+(orbit ? 0 : dx/2)-here.x)*zoom
        const top = height*(sheet.scroll ? .5 : .47)+(y+(orbit ? -dx : dy/2)-(sheet.scroll ? h/2 : here.y))*zoom
        if (left<12 || left>width-12 || top<24 || top>height-24) return
        const distance = orbit ? 2*Math.PI*dx : Math.hypot(dx,dy)
        if (size*zoom>=12 && distance*zoom/time>=10) nearby++
      }
      air({drift,here,w,h,places,tone:() => known})
      assert.ok(nearby>=2,`${id} arc ${here.id} needs more motion in view`)
    }
  }
})
