// Phase Shift: the page around the game. It shows what game.js does, plays the sounds and listens
// to mouse, keys and fingers. openArena opens it.
import { boltsOf, bonds, tints } from './bolts.js'
import { openBook } from './book-view.js'
import { placeOf } from './places.js'
import { choice, ultimate } from './talent-view.js'
import { furnace } from './melt-view.js'
import { talentAt, talentOf } from './talents.js'
import { entrance, lastHit, second, strip } from './cinema.js'
import { force, inside, placesOf } from './combos.js'
import { deeds } from './ledger.js'
import { draw, prepare } from './draw.js'
import { figure } from './figures.js'
import { scaling } from './scales.js'
import { outdated } from './fresh.js'
import { kinds } from './foes.js'
import { finale, newGame, rank, tiers } from './game.js'
import { heroes, heroOf } from './heroes.js'
import { ink } from './ink.js'
import { bar } from './life.js'
import { ultIcon, ultPicture } from './ult-icons.js'
import { byId } from './items.js'
import { mastery, share, ultAt } from './levels.js'
import { changes, chart, parlour } from './map-view.js'
import { moons, moonSign } from './moons.js'
import { openFile } from './profile.js'
import { emblem } from './ranks.js'
import { lookBack } from './recap.js'
import { crest, enter, hills, ring, runOut, scenery, soften, way } from './stage.js'
import * as rooms from './rooms.js'
import { clamp } from './math.js'
import { meltAt, places, slots, toolKeys, top } from './shop.js'
import { shelves, standOf } from './shop-view.js'
import { play as sound, quiet, wake } from './sounds.js'
import { lockOf, other, task, title } from './unlocks.js'
import { picture, sheet, shot, speaker, symbol, yields } from './view.js'
import { build, change, newPlan, yard } from './practice.js'
import { openBench } from './practice-view.js'
import { glide } from './glide.js'
import { sample, slider, small, wire } from './volume.js'

// Three numbers. Points count differently since there
// is a shop, so the numbers of the first version stay untouched under their old name.
export function scoreBook(storage = () => window.localStorage) {
  const name = 'phase-shift.scores.v2', valid = n => Number.isSafeInteger(n) && n>=0
  let row = {last:null,best:0,wave:0}
  function read() {
    try {
      const old = JSON.parse(storage().getItem(name))
      if (valid(old?.last) && valid(old.best)) row = {last:old.last,best:Math.max(row.best,old.best,old.last),wave:Math.max(row.wave,valid(old.wave) ? old.wave : 0)}
    } catch {
      // Private browsing or a damaged record must not stop a run.
    }
    return {...row}
  }
  function save(points, wave = 0) {
    if (!valid(points)) return
    read()
    row = {last:points,best:Math.max(row.best,points),wave:Math.max(row.wave,wave)}
    try {
      storage().setItem(name,JSON.stringify(row))
    } catch {
      // They stay in memory when the browser does not want to write.
    }
  }
  return {read,save}
}

const step = 1/120

export function openArena(lang) {
  if (document.querySelector('#phase')) return // already open, for example after two quick clicks
  const t = (de, en) => lang==='en' ? en : de
  const number = n => Math.round(n).toLocaleString(t('de-DE','en-GB'))
  const touch = matchMedia('(pointer:coarse)').matches
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  const root = document.createElement('section')
  root.id = 'phase'
  root.tabIndex = -1
  const skills = {q:'Skillshot',d:'Flash'}
  root.innerHTML = `
  <div class="phase-wrap">
    <div class="phase-head">
      <b>PHASE <em>SHIFT</em></b><span data-hud="wave"></span>
      <span class="phase-pace"><small>Tempo</small><i><u></u></i><small data-hud="pace"></small></span>
      <span class="phase-rank"></span><strong data-hud="score"></strong><button data-act="pause" aria-label="Pause">Ⅱ</button>
    </div>
    <div class="phase-field"><div class="phase-ground"></div><canvas aria-label="Phase Shift"></canvas><p class="phase-note" role="status"></p>
      <div class="phase-film" aria-live="polite"><u></u><i></i><i></i><p><small></small><b></b><em></em></p></div><div class="phase-entry" aria-live="polite"><u></u><i></i><i></i><p><b></b><span></span></p></div><div class="phase-strip" aria-hidden="true"></div></div>
    <div class="phase-foot">
      <div class="phase-life"><p><b data-hud="level"></b><span data-hud="life"></span></p><canvas aria-hidden="true"></canvas></div>
      <div class="phase-bag" aria-hidden="true">${'<span></span>'.repeat(slots+1)}</div>
      <div class="phase-keys">${['q','d',...toolKeys,'r'].map(k => `<button data-skill="${k}" ${toolKeys.includes(k) ? 'data-tool' : ''} aria-label="${k.toUpperCase()} ${skills[k] ?? ''}" ${skills[k] ? '' : 'hidden'}><kbd>${k.toUpperCase()}</kbd><i></i><span></span>${k==='r' ? `<em>${ultAt.map(() => '<b></b>').join('')}</em>` : ''}</button>`).join('')}</div>
    </div>
  </div>
  <svg class="phase-pointer" hidden aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
    <path d="M2 2 21 15 13 16 8 22Z" fill="#eafffb" stroke="#13122b" stroke-width="2" stroke-linejoin="round"/>
    <path d="m6 8 9 6-5 .5-1.6 3Z" fill="#26bca8"/>
  </svg>
  <div class="phase-shop" role="dialog" aria-modal="true" aria-labelledby="phase-title" hidden></div>
  <div class="phase-cover"></div>`
  document.body.append(root)
  const find = s => root.querySelector(s)
  const canvas = find('canvas'), ctx = canvas.getContext('2d')
  const wrap = find('.phase-wrap'), veil = find('.phase-cover'), store = find('.phase-shop'), note = find('.phase-note'), ground = find('.phase-ground'), screen = find('.phase-film'), entry = find('.phase-entry')
  const hud = Object.fromEntries([...root.querySelectorAll('[data-hud]')].map(o => [o.dataset.hud,o]))
  const pace = find('.phase-pace u'), gauge = find('.phase-life canvas'), pen = gauge.getContext('2d')
  const keys = Object.fromEntries([...root.querySelectorAll('[data-skill]')].map(o => [o.dataset.skill,{o,rest:o.querySelector('i'),text:o.querySelector('span')}]))

  const scores = scoreBook(), profile = openFile(undefined,scores.read()), talk = speaker(t,number)
  let hero = profile.open('hero:'+profile.file.hero) && heroOf[profile.file.hero] ? profile.file.hero : 'hunter'
  // How hard the next run is: the moon you chose last, as long as it is open
  const risen = i => !i || profile.open('moon:'+moons[i].id)
  let moon = [2,1,0].find(i => i<=profile.file.moon && risen(i))
  let news = [], phase = '', reflow = null // what has been unlocked, and the moment that was stored last
  let game, mode = 'start', frame, last, acc = 0, scale = 1, ending = 0, saved = 0, savedAt = 0
  let aim = {x:650,y:285}, walk = null, aiming = null // a held order to walk, and an ability on its way
  let plan = null, drill = null // the practice yard: what you have put together, and the dummies while you are with them
  let lately = -9, leaves = 0 // when a boss has changed the last time, and when the name of the room goes away
  let film = null, filmed = 0, slow = null, final = null, view = null, eyes = null // the camera and the strip with your eyes, see cinema.js
  let own = {pain:0}, long = 0, drawn = '', seen = 0, tip = '', tipEnd = 0, gift = null, packed = '', tier = '', idle = true // idle: nobody has played this game yet
  function fresh(width = 960, height = 570, load = null) {
    game = newGame(width,height,Math.random,{hero,load,map:true,known:new Set(profile.file.combos),locked:profile.locked(),mastered:profile.open('ult:'+(load?.kit ?? hero)),nemesis:profile.file.nemesis,will:profile.file.will,moon,gift:true})
    if (game.nemesis) prepare([game.nemesis.id,'moon'].map(id => 'scar:'+id))
    idle = true
    news = []
    begin()
  }
  function begin() { // nothing on the screen is from the game before
    phase = ''
    gift = null
    game.calm = still.matches
    own = {pain:0,ult:game.ult,shown:game.shown}
    eyes = strip(find('.phase-strip'),game.kit)
    seen = ending = saved = filmed = 0
    lately = -9
    clearTimeout(leaves)
    entry.toggleAttribute('data-on',false)
    film = film?.stop() ?? null
    slow = final = view = null
    packed = ''
    aim = {x:game.width/2+170,y:game.height/2}
  }
  fresh()
  const on = (obj, name, fn, capture = false) => obj.addEventListener(name,fn,capture)

  // --- Mouse that stays in the game -------------------------------------------------------------------

  // Use CSS pixels for the way of the mouse. The bars stay clickable at the edges, and an order
  // given there still reaches the edge of the field.
  const cursor = find('.phase-pointer'), canLock = !touch && !!root.requestPointerLock
  const locked = () => document.pointerLockElement===root
  let lockWanted = canLock, hadLock = false, denied = false, localX, localY, field, viewHeight, pending = false
  function moveCursor(x, y) {
    localX = clamp(x,0,field.width-1)
    localY = clamp(y,0,viewHeight-1)
    aim = pos({clientX:localX,clientY:localY},field)
    pending = true
  }
  function releaseMouse() {
    cursor.setAttribute('hidden','')
    hadLock = false
    if (locked()) document.exitPointerLock()
  }
  function lockError() {
    if (mode!=='play' || locked()) return
    if (drill) return // you can practice just as well without it
    denied = true
    pause()
  }
  function captureMouse() {
    if (!lockWanted) return
    field = canvas.getBoundingClientRect()
    viewHeight = root.clientHeight
    moveCursor(aim.x/game.width*field.width,field.top+aim.y/game.height*field.height)
    try {
      root.requestPointerLock()?.catch(lockError) // older browsers answer with nothing
    } catch {
      lockError()
    }
  }
  on(document,'pointerlockerror',lockError)
  on(document,'pointerlockchange',() => {
    if (locked()) {
      if (mode!=='play') return releaseMouse()
      hadLock = true
      denied = false
      cursor.removeAttribute('hidden')
    } else if (hadLock) pause()
  })
  on(document,'mousemove',e => { if (mode==='play' && locked()) moveCursor(localX+e.movementX,localY+e.movementY) })

  // --- What you see -------------------------------------------------------------------------------------

  const put = (o, text) => { if (o.textContent!==text) o.textContent = text }
  const size = (o, share, axis = 'X') => { const s = `scale${axis}(${clamp(share,0,1).toFixed(3)})`; if (o.style.transform!==s) o.style.transform = s }
  const name = id => t(kinds[id].de,kinds[id].en), tag = o => t(...kinds[o.id].tag ?? [kinds[o.id].de,kinds[o.id].en])
  // How far an item is that waits for something: a thin bar in its picture
  const waiting = b => inside([b]).find(b => byId[b.id].count)
  function fill() {
    for (const o of root.querySelectorAll('.phase-fill u')) {
      const b = game.bag[o.dataset.at] && waiting(game.bag[o.dataset.at])
      if (b) { const [n,all] = byId[b.id].count(b); size(o,n/all) }
    }
  }
  function bag() { // pictures of your items, only after something has changed
    fill()
    const now = inside(game.bag).map(b => b.id+(b.key ?? '')).join()+game.bag.length+game.ult+game.wide
    if (now===packed) return
    packed = now
    ;[...root.querySelectorAll('.phase-bag span')].forEach((o, i) => { const b = game.bag[i]; o.hidden = i>=places(game); o.innerHTML = b ? shot(b)+boltsOf(game,b)+(waiting(b) ? `<i class="phase-fill"><u data-at="${i}"></u></i>` : '') : ''; o.className = b ? byId[b.id].k : '' })
    fill()
    keys.r.o.hidden = false
    keys.r.o.dataset.rank = game.ult
    keys.r.o.style.backgroundImage = game.ult ? `url("${ultPicture(game.kit.id,game.second)}")` : ''
    keys.r.o.setAttribute('aria-label',`R ${t(game.kit.ult.de,game.kit.ult.en)}, ${stage()}`)
    for (const k of toolKeys) {
      const b = inside(game.bag).find(b => b.key===k), {o} = keys[k]
      o.hidden = !b
      o.style.backgroundImage = b ? `url("${picture(b.id)}")` : ''
      o.setAttribute('aria-label',k.toUpperCase()+(b ? ' '+t(byId[b.id].de,byId[b.id].en) : ''))
    }
  }
  // Which step the ultimate ability has, or when it comes
  const stage = () => game.ult ? `${t('Stufe','rank')} ${game.ult}` : `${t('ab','from')} Level ${ultAt[0]}`
  const bonus = `+${mastery}${talk.percent}`
  // The ultimate ability is there or has become stronger, by your level or by the trial of your figure.
  function rise(done) {
    const {hero,kit} = game, called = t(kit.ult.de,kit.ult.en)
    if (done) news.push(...profile.take(game))
    gift = {text:done ? `${t('Meisterprüfung geschafft','Trial done')}: ${called} ${bonus}` : game.ult>1 ? `${called}: ${stage()}` : called+(touch ? t(' ist frei',' is yours') : t(': Taste R',': key R')),end:game.time+4.5}
    own.ult = game.ult
    game.spark(hero.x,hero.y,'#ffdc94',190,1.1)
    sound('prize')
    bag()
    if (!game.calm) keys.r.o.animate([{opacity:0,transform:'scale(1.5)'},{opacity:1,transform:'scale(1)'}],{duration:900,easing:'cubic-bezier(.2,.7,.2,1)'})
  }
  // You have been led into the next room without a choice: its name like the title of a film, and in one line what it means
  function arrive() {
    const {way,twist} = game, list = [...way ? changes(way.m,t) : [],...twist ? changes(twist.m,t) : []], [big,line] = entry.querySelectorAll('b,span')
    big.textContent = way ? t(way.de,way.en) : t('Kampf','Fight')
    line.textContent = twist ? `${t(twist.de,twist.en)}: ${t(twist.text.de,twist.text.en)}` : (way && t(way.text.de,way.text.en)) || list.slice(0,2).join(', ') || t('Besiege alle Gegner.','Defeat every enemy.')
    entry.toggleAttribute('data-on',true)
    clearTimeout(leaves)
    leaves = setTimeout(() => entry.toggleAttribute('data-on',false),3000)
    return true
  }
  function message() {
    if (gift && gift.end>game.time) return gift.text
    if (game.state==='won') return t('Geschafft','You did it')
    const {hint} = game
    if (hint?.to>game.time && (hint.loud || !game.wait)) return t(hint.de,hint.en)
    if (game.wait) return game.bossWave ? t('Boss besiegt','Boss defeated') : t('Welle geschafft','Wave clear')
    return game.time<tipEnd ? tip : ''
  }
  // Your life below the field: the same bar as above your head, and under it the way to the next level
  function life() {
    const {hero} = game, s = own.bars.get(hero), part = share(game.xp()), col = hero.hp<hero.max*.3 ? '#ff6f80' : '#5af4e1'
    const now = [s.now,s.old,s.flash,s.glow,hero.guard,hero.max,part,col,long].join()
    if (now===drawn || !long) return
    drawn = now
    pen.clearRect(0,0,long,40)
    bar(pen,s,{x:long/2,y:6,w:long-12,h:14,hp:hero.hp,max:hero.max,guard:hero.guard,col,line:3,marks:true,calm:game.calm})
    pen.fillStyle = ink
    pen.fillRect(3,24,long-6,7)
    pen.fillStyle = '#ffdc94'
    pen.fillRect(5,26,(long-10)*clamp(part,0,1),3)
  }
  const smooth = glide()
  function paint() {
    const {hero} = game
    smooth.show(game,clamp(acc/step,0,1),() => draw(ctx,game,{aim:aiming?.to,view,scale:scale*canvas.width/canvas.clientWidth || 1,zoom:scale,calm:game.calm,own,name:tag}))
    const shift = view && view.k!==1 ? `translate(${((game.width/2-view.x*view.k)*scale).toFixed(2)}px,${((game.height/2-view.y*view.k)*scale).toFixed(2)}px) scale(${view.k.toFixed(4)})` : ''
    if (ground.style.transform!==shift) ground.style.transform = shift
    const place = placeOf(game.wave)
    if (ground.dataset.place!==place.id) {
      ground.dataset.place = place.id
      for (const k of ['glow','edge','grid']) ground.style.setProperty('--'+k,place[k])
    }
    if (pending && locked()) {
      cursor.style.transform = `translate3d(${localX-2}px,${localY-2}px,0)`
      pending = false
    }
    if (game.wave!==seen) {
      seen = game.wave
      const id = game.fresh
      const led = !drill && game.led && !game.bossWave && arrive()
      game.led = false
      tip = drill || led ? '' : game.twist ? `${t(game.twist.de,game.twist.en)}: ${t(game.twist.text.de,game.twist.text.en)}` : !id || seen<2 || game.bossWave ? '' : t('Neu: ','New: ')+name(id)
      tipEnd = game.time+(game.twist ? 3.6 : 2.6)
      put(hud.wave,drill ? t('Übungsplatz','Practice yard') : t('Welle ','Wave ')+seen)
    }
    put(hud.score,drill ? `${number(drill.rate())} ${t('Schaden/s','damage/s')}` : number(game.score))
    if (tier!==rank(game.score)) {
      tier = rank(game.score)
      find('.phase-rank').innerHTML = `<span>${tier}</span>${emblem(tier)}`
    }
    size(pace,game.pace())
    put(hud.pace,'×'+game.tempo().toLocaleString(t('de-DE','en-GB'),{minimumFractionDigits:1,maximumFractionDigits:1}))
    put(hud.life,`${number(hero.hp>0 ? Math.max(1,hero.hp) : 0)} / ${number(hero.max)}`)
    put(hud.level,'Level '+hero.level)
    life()
    root.toggleAttribute('data-low',hero.hp<hero.max*.3)
    for (const k in keys) {
      const cd = hero.cd[k], {o,rest,text} = keys[k]
      if (o.hidden) continue
      size(rest,cd>0 ? cd/Math.max(cd,game.pause(k)) : 0,'Y')
      put(text,k==='r' && !game.ult ? 'Lv '+ultAt[0] : cd>0 ? cd>9.95 ? String(Math.ceil(cd)) : Math.max(.1,cd).toFixed(1).replace('.',t(',','.')) : '')
    }
    const text = message()
    if (text) put(note,text)
    note.toggleAttribute('data-on',!!text)
    note.toggleAttribute('data-gift',!!gift && gift.end>game.time)
    bag()
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    // The same scale in both directions keeps circles round.
    scale = Math.min(Math.sqrt(w*h/(960*570)),Math.min(w,h)/460)
    const full = Math.min(devicePixelRatio || 1,2,Math.sqrt(8300000/(w*h)))
    const density = Math.max(full*sharp,Math.min(1,full,Math.sqrt(2100000/(w*h))))
    aim = {x:aim.x*w/scale/game.width,y:aim.y*h/scale/game.height}
    game.resize(w/scale,h/scale)
    canvas.width = Math.round(w*density)
    canvas.height = Math.round(h*density)
    long = gauge.clientWidth
    const fine = Math.min(devicePixelRatio || 1,2)
    gauge.width = Math.round(long*fine)
    gauge.height = Math.round(gauge.clientHeight*fine)
    pen.setTransform(fine,0,0,fine,0,0)
    drawn = ''
    if (locked()) {
      field = canvas.getBoundingClientRect()
      viewHeight = root.clientHeight
      moveCursor(localX,localY)
    }
    ctx.setTransform(canvas.width/game.width,0,0,canvas.height/game.height,0,0)
    canvas.parentElement.style.setProperty('--cell',scale*30+'px')
    paint()
  }

  // On a slow device the picture gets fewer points, so that everything stays smooth. If that does not
  // help, for example because a phone saves power, it goes back and stays like that.
  let sharp = 1, count = 0, sum = 0, before = 0, settled = false
  function watch(dt) {
    if (settled || ++count<20) return // the first moments after a change do not count
    sum += dt
    if (count<140) return
    const mean = sum/121
    count = sum = 0
    if (before && mean>before*.85) {
      sharp /= .72
      settled = true
      return resize()
    }
    before = 0
    if (mean<.0215 || sharp<.6) return
    before = mean
    sharp *= .72
    resize()
  }

  // --- The run ------------------------------------------------------------------------------------------

  // all: also what has happened in the middle of a wave, for a pause or when the page closes
  function keep(now = performance.now(), all = false) {
    if (mode==='start' || idle || drill) return
    // The file and the run are stored at every new moment: a wave starts, a room or the shop opens.
    const moment = game.state+game.wave+(game.board?.at ?? '')
    if (all || moment!==phase) { phase = moment; news.push(...profile.take(game)) }
    if (saved===game.score) return
    saved = game.score
    savedAt = now
    scores.save(saved,game.wave)
  }
  function run(now) {
    const dt = clamp((now-last)/1000,0,.2)
    last = now
    watch(dt)
    if (game.wave!==filmed && game.state==='fight') {
      filmed = game.wave
      slow = view = null
      const o = game.bossWave && game.clock<.1 && game.foes.find(o => o.boss)
      if (o) film = entrance(game,screen,{calm:game.calm,foe:!!o.nemesis,over:`${o.nemesis ? t('Dein Erzfeind','Your nemesis') : 'Boss'} \u00b7 ${t('Welle','Wave')} ${game.wave}`,name:name(o.id),title:t(...(o.nemesis ? o.kind.grudge : o.kind.title))})
    }
    if (game.turned) {
      const o = game.turned
      game.turned = null
      if (!film && o.hp>0 && game.state==='fight' && !game.calm && !(game.time-lately<6)) { // two of them share one film
        lately = game.time
        game.hint = slow = null
        film = second(game,screen,o,{over:name(o.id),name:t('Zweite Phase','Second phase')})
      }
    }
    if (film) {
      for (const s of game.sounds.splice(0)) sound(s)
      view = film.step(dt)
      if (!view) film = null
      paint()
      frame = requestAnimationFrame(run)
      return
    }
    if (game.final!==final) {
      final = game.final
      if (final && !game.calm && game.state==='fight') slow = lastHit(game,final)
    }
    if (game.shown!==own.shown) {
      own.shown = game.shown
      if (!game.calm) { const pace = eyes(game.hero.y<game.height/2); slow ??= pace }
    }
    const shot = slow?.(dt), [speed,look] = shot ?? [1,null]
    if (!shot) slow = null
    view = look
    acc += dt*speed
    if (walk && now-walk.at>82) {
      game.stroll(aim)
      walk.at = now
    }
    while (acc>=step) { if (acc<step*2) smooth.note(game); game.tick(step); drill?.step(step); acc -= step }
    if (!drill && profile.earned(game)) rise(true)
    if (game.ult>own.ult) rise()
    for (const s of game.sounds.splice(0)) sound(s)
    own.pain = game.pain ? 1 : Math.max(0,own.pain-dt*2.2)
    game.pain = 0
    if (now-savedAt>1500 || game.state+game.wave+(game.board?.at ?? '')!==phase) keep(now)
    paint()
    if (between()) return market()
    if (game.state!=='fight' && (ending += dt)>(game.state==='won' ? 1.8 : .9)) return menu('end')
    frame = requestAnimationFrame(run)
  }
  function go() {
    mode = 'play'
    veil.hidden = store.hidden = true
    wrap.inert = false
    wrap.toggleAttribute('data-away',false)
    root.toggleAttribute('data-drill',!!drill)
    root.focus({preventScroll:true})
    last = performance.now()
    acc = 0
    smooth.clear()
    captureMouse()
    if (mode==='play') frame = requestAnimationFrame(run)
  }
  function halt(next) {
    mode = next
    releaseMouse()
    walk = aiming = null
    own.aims = false
    cancelAnimationFrame(frame)
    wrap.inert = true
  }
  const fade = o => { if (!still.matches) o.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'}) }
  const between = () => ['shop','prize','map','room','talent','ult','melt'].includes(game.state)
  // Everything between two waves: the map, a stop, an upgrade for Q, the choice and the shop
  function market(again) {
    halt('shop')
    profile.take(game).forEach(u => news.push(u))
    phase = game.state+game.wave+(game.board?.at ?? '')
    keep()
    store.hidden = store.inert = false
    store.dataset.place = placeOf(game.wave).id // the land behind it, for the 3D version
    reflow = null
    const done = () => { if (between()) return market(); store.replaceChildren(); reflow = null; seen = 0; go() }
    if (game.state==='map') reflow = chart(store,game,{t,number,sound,done})
    else if (game.state==='room') parlour(store,game,{t,sound,done,talk,rooms})
    else if (game.state==='talent') choice(store,game,{t,number,sound,done})
    else if (game.state==='ult') ultimate(store,game,{t,number,sound,done})
    else if (game.state==='melt') furnace(store,game,{t,number,sound,done})
    else shelves(store,game,{t,number,sound,done})
    store.scrollTop = 0
    if (!again) fade(store)
  }

  // --- Start, pause and end -------------------------------------------------------------------------------

  // Ending a run needs two taps, so that nobody loses one by accident.
  const quitting = [t('Runde beenden','End run'),t('Wirklich beenden?','Really end it?')]
  let sure = 0
  function quit(b) {
    clearTimeout(sure)
    const asked = b.toggleAttribute('data-sure')
    b.textContent = quitting[+asked]
    if (asked) return sure = setTimeout(() => { if (b.isConnected && b.hasAttribute('data-sure')) quit(b) },4000)
  }
  function finish() {
    clearTimeout(sure)
    game.state = 'dead' // it counts like any other run
    store.hidden = true
    store.replaceChildren()
    reflow = null
    menu('end')
  }

  function menu(next) {
    if (next!=='start') keep(undefined,true)
    halt(next)
    quiet()
    store.inert = true
    veil.hidden = false
    wrap.toggleAttribute('data-away',true) // no bars of the game behind a menu
    for (const k of ['rules','locker']) veil.removeAttribute('data-'+k)
    const {page,ready,stage} = {start:startPage,pause:pausePage,end:endPage}[next]()
    Object.assign(veil.dataset,{stage:next,sky:game.moon,wave:'',...stage})
    veil.innerHTML = page
    ready?.()
    fullscreenLabel()
    if (next!=='pause') outdated().then(yes => { const o = find('[data-act=renew]'); if (yes && o) o.hidden = false })
    veil.scrollTop = 0
    veil.querySelector('.phase-go').focus({preventScroll:true})
    if (next!=='start') soften(find('.phase-dim'),canvas)
    if (next!=='start') fade(veil)
    if (next==='pause' && !still.matches) runOut(veil)
  }
  // Every page answers with what lies on it, what has to be done once it stands, and what the 3D version must know
  // about the land behind it: the moon (sky) and the wave of a run that waits.
  // All three are a film: the picture in the middle, all buttons in the black bars above and below.
  function startPage() {
    const waits = profile.file.run, at = waits && (waits.wave+(waits.state==='next' ? 1 : 0) || 1) // before the first wave it is still 0
    const first = t('Runde starten','Play')
    return {stage:{wave:at || ''},ready() { lobby(hero); moonRow() },page:`<div class="phase-scene phase-home">
      ${upper(`<span class="phase-in">${t('Spind','Locker')}</span>`)}
      <div class="phase-view">${scenery}
        <div class="phase-stand" aria-hidden="true"></div>
        <h1 class="phase-out">PHASE<br>SHIFT</h1>
        ${standing(scores.read().best ?? 0)}
        <div class="phase-about phase-glass phase-in"></div>
        ${panes(screenButton())}</div>
      <div class="phase-lower">
        <section class="phase-who phase-out"><h2></h2><div>${word('locker','hanger',t('Spind','Locker'))}${word('book','book',t('Akte','File'))}${word('yard','target',t('Üben','Practice'))}</div></section>
        <section class="phase-moons phase-out" aria-label="${t('Wie schwer es ist','How hard it is')}"></section>
        <section class="phase-starts phase-out">${waits ? `<button class="phase-go" data-act="continue">${moonSign(moons[waits.moon ?? 2].id)}${t(`Weiterspielen, Welle ${at}`,`Continue, wave ${at}`)}</button><button class="phase-edge" data-act="play">${t('Neue Runde','New run')}</button>`
          : `<button class="phase-go" data-act="play">${symbol('play')}${first}</button>`}</section>
        <section class="phase-turns phase-in">${[-1,1].map(way => `<button class="phase-word" data-act="spin" data-way="${way}" aria-label="${way<0 ? t('Vorige Figur','Previous figure') : t('Nächste Figur','Next figure')}">${symbol('down')}</button>`).join(`<div class="phase-row" role="group" aria-label="${t('Figur','Figure')}">${heroes.map(x => `<button data-hero="${x.id}" ${profile.open('hero:'+x.id) ? '' : 'data-locked'} aria-label="${t(x.de,x.en)}">${figure('hero:'+x.id)}</button>`).join('')}</div>`)}</section>
        <button class="phase-go phase-in" data-act="locker"></button>
      </div></div>`}
  }
  function pausePage() {
    return {ready:dial,page:`<div class="phase-scene phase-halt"><canvas class="phase-dim" aria-hidden="true"></canvas>
      ${upper(`Pause ${sky()}`,`${small(lang)}${screenButton()}`)}
      <div class="phase-view">${me()}
        <section class="phase-sheet phase-glass"><div class="phase-facts">
          <dl class="phase-stats" aria-label="${t('Deine Werte','Your values')}">${sheet(game,t,number,true)}</dl>
          <div class="phase-grows">${scaling(game,t,number)}</div>${mastering()}</div><div class="phase-tell" aria-live="polite"></div></section>
        ${standing(game.score,unlocked(news.length>3 ? 2 : 3))}
        ${panes()}</div>
      <div class="phase-lower"><button class="phase-edge" data-act="quit">${quitting[0]}</button>${way(game.wave || 1,finale,t)}<button class="phase-go" data-act="play">${symbol('play')}${t('Weiter','Resume')}</button></div></div>`}
  }
  function endPage() {
    if (!game.score) scores.save(0,game.wave)
    const won = game.state==='won', look = lookBack(game,{t,number,figure,picture,symbol})
    return {ready:dial,page:`<div class="phase-scene phase-halt phase-over"><canvas class="phase-dim" aria-hidden="true"></canvas>
      ${upper(`${t('Runde vorbei','Run over')} ${sky()}`,`${small(lang)}${screenButton()}`)}
      <div class="phase-view">${me(game.bag.some(part) ? `<p class="phase-key">${t('Anteil am Schaden','Share of the damage')}${game.bag.some(b => deeds(game,b).guards) ? `, ${symbol('shield')} ${t('am Schutz','of the protection')}` : ''}</p>` : '')}
        <div class="phase-finish"><h1>${won ? t('Geschafft','Victory') : `${t('Welle','Wave')} ${game.wave}`}</h1>
          <section class="phase-sheet phase-glass"><div class="phase-facts">${won ? `<p class="phase-won">${t(`Alle ${finale} Wellen geschafft`,`All ${finale} waves cleared`)}</p>` : ''}${look || `<dl class="phase-stats" aria-label="${t('Deine Werte','Your values')}">${sheet(game,t,number,true)}</dl>`}${game.fell ? sworn(game.fell) : ''}${mastering()}</div><div class="phase-tell" aria-live="polite"></div></section></div>
        ${standing(game.score,`<p class="phase-past">${t('Bestwert','Best score')} <b>${number(scores.read().best ?? 0)}</b></p>${unlocked(news.length>4 ? 3 : 4)}`)}
        ${panes()}</div>
      <div class="phase-lower"><div class="phase-words">${word('book','book',t('Akte','File'))}${word('lobby','person',t('Figur und Mond','Figure and moon'))}</div>${way(game.wave || 1,finale,t)}<button class="phase-go" data-act="play">${symbol('play')}${t('Neue Runde','Play again')}</button></div></div>`}
  }
  // You in the ring of your items, and your combos below
  function dial() {
    const tint = tints(game), stand = find('.phase-stand'), ties = find('.phase-ties')
    enter(stand,game.kit.id,{calm:true})
    knots = [...game.pairs].sort((a, b) => b.k-a.k).map(c => ({id:c.id,link:c,c:tint(c),k:force(c),at:placesOf(game.bag,c)}))
    ring(stand,game.bag.map(b => ({k:byId[b.id].k,inner:shot(b)+part(b)})),game.bag.map(talk.title),places(game),knots)
    ties.hidden = !knots.length
    ties.innerHTML = knots.map(({link,c}, i) => `<button data-tie="${i}" style="--tie:${c}">${link.need.map(id => `<img src="${picture(id)}" alt="">`).join('')}${t(link.de,link.en)}</button>`).join('')
  }
  // --- What more than one of them has ---
  const word = (act, icon, text, more = '') => `<button class="phase-word" data-act="${act}" ${more}>${symbol(icon)}<span>${text}</span></button>`
  const screenButton = () => word('fullscreen','screen','','hidden')
  const upper = (title, more = '') => `<div class="phase-upper"><h2>${title}</h2><div class="phase-tools">${word('renew','again',t('Neue Version laden','Load new version'),'hidden')}${more}${word('tune','gear',t('Einstellungen','Settings'),'aria-expanded="false"')}</div></div>`
  const sky = () => `<small>${t(moons[game.moon].de,moons[game.moon].en)}</small>`
  const me = (more = '') => `<section class="phase-me" aria-label="${t('Figur','Figure')}"><div class="phase-stand"></div><h2>${t(game.kit.de,game.kit.en)} <small>Level ${game.hero.level}</small></h2>${more}<div class="phase-ties" role="group" aria-label="${t('Deine Kombos','Your combos')}"></div></section>`
  // What you seldom need lies on two panes that only open when you ask for them
  const panes = (more = '') => `<section class="phase-more phase-glass" aria-label="${t('Einstellungen','Settings')}" hidden>${slider(lang)}
      ${canLock ? `<button class="phase-word phase-flip" data-act="lock" aria-pressed="${lockWanted}"><i><u></u></i><span>${t('Maus im Spiel halten','Keep the mouse in the game')}</span></button>` : ''}${more}</section>
    <section class="phase-rules phase-glass" aria-label="${t('Ränge und Regeln','Ranks and rules')}" hidden><p>${touch ? t('Tippe auf Boden oder Gegner. Ziehe Q oder D zum Zielen und lass los.','Tap ground or enemies. Drag Q or D to aim and release.')
      : t('Rechtsklick zum Laufen oder Angreifen. X greift den Gegner an, der der Maus am nächsten ist.','Right-click to move or attack. X attacks the enemy closest to the mouse.')}</p>${rules(rank(mode==='start' ? scores.read().best ?? 0 : game.score))}</section>${unsaved()}`
  function unfold(name, open) { // one pane at a time
    for (const k of ['tune','rules']) {
      const yes = k===name && open, box = find(k==='tune' ? '.phase-more' : '.phase-rules')
      if (!box) continue
      box.hidden = !yes
      find(`[data-act=${k}]`)?.setAttribute('aria-expanded',yes)
      if (k==='rules') veil.toggleAttribute('data-rules',yes)
    }
  }
  const unsaved = () => denied ? `<p class="phase-alert" role="status">${t('Der Browser hat die Maussperre blockiert. Versuche es noch einmal oder schalte sie in den Einstellungen aus.','The browser blocked the mouse lock. Try again or turn it off in the settings.')}</p>`
    : profile.file.kept===false ? `<p class="phase-alert" role="status">${t('Dein Browser speichert gerade nichts. Dein Fortschritt ist weg, sobald du die Seite schließt.','Your browser does not store anything right now. Your progress is lost once you close the page.')}</p>` : ''
  // most: so many are shown by name
  const unlocked = (most = news.length) => news.length ? `<div class="phase-news"><p>${t('Neu freigeschaltet','New unlocks')}</p>${news.slice(-most).map(u => `<span>${u.type==='item' ? `<img src="${picture(u.what)}" alt="">` : u.type==='moon' ? moonSign(u.what) : ''}${title(u,lang)}</span>`).join('')}${news.length>most ? `<span>+${news.length-most}</span>` : ''}</div>` : ''
  const standing = (score, more = '') => `<section class="phase-medal phase-out" aria-label="${t('Dein Rang','Your rank')}">${crest(score,{t,number})}${word('rules','cup',t('Ränge und Regeln','Ranks and rules'),'aria-expanded="false"')}${more}</section>`
  const mastering = () => game.mastered ? '' : `<div class="phase-trial"><b>Ult ${bonus}</b> ${trial(lockOf['ult:'+game.kit.id])}</div>`
  // Who has just become your nemesis, and where you will meet again
  const sworn = ({id,wave,times}) => `<p class="phase-sworn">${figure('scar:'+id)}<span>${times>1 ? t(`${name(id)} ist noch stärker geworden.`,`${name(id)} has grown even stronger.`) : t(`${name(id)} ist jetzt dein Erzfeind.`,`${name(id)} is your nemesis now.`)} ${t(`Ihr seht euch in Welle ${wave} wieder.`,`You will meet again in wave ${wave}.`)}</span></p>`
  // How much of your damage an item has done since you have it, or of your protection if it is better at that
  const percent = n => Math.round(n*100)+t('\u00a0%','%')
  function part(b) {
    const d = deeds(game,b)
    return d.some ? `<em class="phase-part">${d.guards ? symbol('shield') : ''}${percent(d.guards ? d.cover : d.part)}</em>` : ''
  }
  function done(b) {
    const d = deeds(game,b), line = (text, n, of) => `<span>${text} <b>${number(n)}</b> (${percent(of)})</span>`
    return d.some ? `<p class="phase-done">${line(t('Schaden','Damage'),d.hit,d.part)}${d.held>=1 ? ' '+line(t('Schutz','Protection'),d.held,d.cover) : ''}</p>` : ''
  }
  // What the item or the combo is that you point at. It takes the place of your values.
  let knots = [] // your combos, with the places of their items
  function tell(o) {
    const box = find('.phase-tell'), {item,tie} = o?.dataset ?? {}, b = game.bag[item], now = [item,tie].join()
    if (!box || (box.dataset.of ?? ',')===now) return
    const mine = tie ? [knots[tie]] : item ? knots.filter(k => k.at.includes(Number(item))) : [], {link} = tie ? mine[0] : {}
    box.dataset.of = now
    for (const x of veil.querySelectorAll('[data-item]')) x.toggleAttribute('data-on',x.dataset.item===item || !!tie && mine[0].at.includes(Number(x.dataset.item)))
    for (const x of veil.querySelectorAll('[data-tie]')) x.toggleAttribute('data-on',mine.includes(knots[x.dataset.tie]))
    find('.phase-ring').toggleAttribute('data-tied',mine.length>0)
    box.parentElement.toggleAttribute('data-told',!!(b || link))
    box.innerHTML = b ? `<h2>${talk.title(b)}${b.up ? ` +${b.up}` : ''}</h2>${done(b)}<p class="phase-values">${talk.pieces(yields(b))}</p><p>${talk.tale(b)}${inside([b]).map(b => standOf(b,talk)).filter(Boolean).map(s => `<br><em>${s}</em>`).join('')}</p>${bonds(game,b,talk)}`
      : link ? `<h2>${t(link.de,link.en)}</h2><p class="phase-values">${link.need.map(talk.name).join(' + ')}</p><p>${talk.say(t(link.text.de,link.text.en))}</p>` : ''
    fade(b || link ? box : find('.phase-facts'))
  }
  const rules = own => `<div>${tiers.map(([n,s]) => `<span ${s===own ? 'data-on' : ''}>${emblem(s)}<span>${s} <b>${number(n)}</b></span></span>`).join('')}</div>
    <p>${t(`Auf der Karte wählst du deinen Weg. Jede fünfte Welle ist ein Boss, danach kommt der Shop. Nach Welle 20, 40, 60 und 80 wählst du vorher eins von drei prismatischen Items. Nach Welle ${finale} hast du gewonnen, und der nächste Mond geht auf: Mit ihm wird es schwerer. Je schneller du bist, desto mehr Punkte gibt jeder Kill, bis zum Doppelten. Im Shop bezahlst du mit deinen Punkten, der Stern zeigt, was dir gerade am meisten bringt. Kerne verstärken Werte und Fähigkeiten deiner Items. Ein Item auf +${top} kann einmal im Lauf erwachen. Damit, oder wenn alle ${slots} auf +${top} sind, bekommst du einen Platz mehr. Nach dem Boss von Welle ${meltAt} machst du im Schmelzofen einmal aus zwei Items eins. Mit jedem Level wirst du von selbst stärker. Mit Level ${talentAt[0]}, ${talentAt[1]} und ${talentAt[2]} baust du dein Q aus. Mit Level 6 wählst du eine von zwei Ults, mit 11 und 16 wird sie stärker. Manche Items ergeben zusammen eine Kombo, Tipps dazu stehen in der Akte. Für den Rang zählt alles, was du verdient hast. Nach jeder zweiten Welle heilst du ein Sechstel deiner Health. Dauert eine Welle sehr lange, treffen die Gegner härter. Nur eine Einschätzung in Phase Shift.`,
      `You choose your way on the map. Every fifth wave is a boss, then the shop opens. After waves 20, 40, 60 and 80 you first choose one of three prismatic items. After wave ${finale} you have won, and the next moon rises: it makes everything harder. The faster you are, the more points every kill gives, up to twice as many. You pay with your points in the shop, the star shows what helps you most right now. Cores strengthen the values and abilities of your items. Once in a run an item at +${top} can wake up. With that, or once all ${slots} are at +${top}, you get one more place. After the boss of wave ${meltAt} a furnace turns two items into one, once in a run. With every level you get stronger on your own. At levels ${talentAt[0]}, ${talentAt[1]} and ${talentAt[2]} you build up your Q. At level 6 you choose one of two ultimate abilities, at 11 and 16 it becomes stronger. Some items form a combo together, the file has hints. Your rank counts everything you have earned. After every second wave you heal a sixth of your Health. If a wave takes very long, enemies hit harder. Ranks apply only to Phase Shift.`)}</p>`
  const meter = part => `<i class="phase-meter"><u style="transform:scaleX(${Math.min(1,part).toFixed(3)})"></u></i>`
  // Two ways to the stronger ultimate ability. The bar shows the one that has come further.
  function trial(u) {
    const now = Math.min(u.n,profile.value(u.key)+(mode==='start' ? 0 : game.tally[u.key] || 0)), points = profile.file.sum+(mode==='start' ? 0 : Math.max(0,game.score-game.counted))
    return `${talk.say(task(u,lang))}: ${number(now)}\u00a0/\u00a0${number(u.n)}<small>${other(u,lang,points)}</small>${meter(Math.max(now/u.n,points/u.sum))}`
  }
  // Three moons. The next one opens when you have cleared all waves on the one before.
  function moonRow() {
    const box = find('.phase-moons')
    if (!box) return
    if (!box.firstChild) box.innerHTML = moons.map((m, i) => `<button data-moon="${i}" ${risen(i) ? '' : 'data-locked'}><span class="phase-still">${moonSign(m.id)}${hills}</span>${t(m.de,m.en)}${risen(i) ? '' : `<small>${t(`Erst ${moons[i-1].de}`,`First ${moons[i-1].en}`)}</small>`}</button>`).join('')
    for (const o of box.querySelectorAll('button')) o.setAttribute('aria-pressed',o.dataset.moon===String(moon))
    find('.phase-large-moon').innerHTML = moonSign(moons[moon].id)
  }
  // Six figures. The start menu shows the one you play, and only in the locker you can change. A locked one says what it wants.
  let shown = ''
  function lobby(at) {
    shown = at
    const open = profile.open('hero:'+at)
    for (const o of veil.querySelectorAll('[data-hero]')) o.setAttribute('aria-pressed',o.dataset.hero===at)
    look(at)
    if (open && at!==hero) { hero = profile.file.hero = at; profile.write() }
    find('.phase-who h2').textContent = t(heroOf[at].de,heroOf[at].en)
    find('.phase-go[data-act=locker]').textContent = open ? t('Fertig','Done') : t('Zurück','Back')
  }
  function locker(open) {
    unfold()
    veil.toggleAttribute('data-locker',open)
    if (!open && shown!==hero) lobby(hero) // outside only someone you may play
    find(open ? '.phase-go[data-act=locker]' : '[data-act=locker]').focus({preventScroll:true})
  }
  function turn(way) { lobby(heroes[(heroes.findIndex(h => h.id===shown)+way+heroes.length)%heroes.length].id) }
  // Shows a figure large on the left and says what it can do
  function look(at) {
    const stand = find('.phase-stand'), about = find('.phase-about')
    if (!stand || !about || stand.dataset.figure===at) return
    const h = heroOf[at], open = profile.open('hero:'+at), ult = lockOf['ult:'+at], ready = profile.open(ult.id), lock = lockOf['hero:'+at], first = !stand.dataset.figure
    enter(stand,at,{calm:still.matches,dim:!open})
    about.innerHTML = `<h2>${t(h.de,h.en)}</h2>
      ${open ? `<dl><div><dt><kbd>Q</kbd></dt><dd>${talk.say(t(h.qde,h.qen))}</dd></div><div><dt><kbd>★</kbd></dt><dd>${talk.say(t(h.pde,h.pen))}</dd></div>
        <div><dt><kbd data-r>R</kbd></dt><dd><span class="phase-two">${[h.ult,h.other].map((u, i) => `<button data-ult="${i}" aria-pressed="${!i}">${ultIcon(at,i)}${t(u.de,u.en)}</button>`).join('')}</span><b>${t('Eine davon ab','One of them from')} Level ${ultAt[0]}${ready ? ', '+bonus : ''}</b><p>${talk.say(t(h.ult.tde,h.ult.ten))}</p></dd></div>
        ${ready ? '' : `<div><dt>${symbol('cup')}</dt><dd><b>${t('Ult','Ultimate')} ${bonus}</b> ${trial(ult)}</dd></div>`}</dl>`
      : `<p>${task(lock,lang)}: ${number(Math.min(lock.n,profile.value(lock.key)))} / ${number(lock.n)}</p>${meter(profile.value(lock.key)/lock.n)}`}`
    for (const b of about.querySelectorAll('[data-ult]')) b.onclick = () => { // you choose in the run, here you only read
      const u = +b.dataset.ult ? h.other : h.ult
      for (const x of about.querySelectorAll('[data-ult]')) x.setAttribute('aria-pressed',x===b)
      about.querySelector('dd p').innerHTML = talk.say(t(u.tde,u.ten))
    }
    if (!first) fade(about)
  }
  function book() {
    const from = mode
    mode = 'book'
    veil.hidden = true
    store.hidden = store.inert = false
    openBook(store,profile,{t,lang,number,done:() => { store.hidden = true; menu(from); find('[data-act=book]').focus({preventScroll:true}) }})
    fade(store)
  }
  // The practice yard: a page where you put everything together, and behind it a field with dummies.
  function bench() {
    if (mode==='start') {
      const at = hero
      plan ??= newPlan(at)
      change(plan,at)
    }
    halt('bench')
    quiet()
    drill = null
    veil.hidden = true
    wrap.toggleAttribute('data-away',true)
    store.hidden = store.inert = false
    openBench(store,profile,{t,lang,number,plan,go:() => {
      wake()
      game = build(plan,{width:game.width,height:game.height,mastered:profile.open('ult:'+plan.hero),moon})
      drill = yard(game,plan.fight)
      begin()
      go()
    },done:() => {
      fresh(game.width,game.height)
      store.hidden = true
      menu('start')
      find('[data-act=yard]').focus({preventScroll:true})
    }})
    fade(store)
  }
  function fullscreenLabel() {
    const button = find('[data-act=fullscreen]')
    if (!button || !document.fullscreenEnabled || !root.requestFullscreen) return
    button.hidden = false
    button.querySelector('span').textContent = document.fullscreenElement===root ? t('Vollbild verlassen','Exit fullscreen') : t('Vollbild','Fullscreen')
  }
  on(document,'fullscreenchange',fullscreenLabel)
  function resume(load) {
    denied = false
    wake()
    if (mode==='start' || mode==='end') {
      fresh(game.width,game.height,load)
      idle = false
      store.hidden = true
      if (between()) { veil.hidden = true; return market() }
    }
    if (game.state==='fight') return go()
    mode = 'shop' // the pause was opened in the shop
    veil.hidden = true
    store.inert = false
    store.querySelector('h2')?.focus({preventScroll:true})
  }
  function exit() {
    keep(undefined,true)
    releaseMouse()
    quiet()
    fresh(game.width,game.height)
    store.hidden = true
    paint()
    menu('start')
  }
  function pause() {
    if (drill) return bench()
    if (mode==='play' || mode==='shop') menu('pause')
  }

  // --- Mouse, keys and fingers ------------------------------------------------------------------------------

  function pos(e, b = canvas.getBoundingClientRect()) {
    return {x:clamp((e.clientX-b.left)/b.width,0,1)*game.width,y:clamp((e.clientY-b.top)/b.height,0,1)*game.height}
  }
  on(root,'click',e => {
    const a = e.target.closest('button')?.dataset.act
    if (a==='fullscreen') {
      const change = document.fullscreenElement===root ? document.exitFullscreen() : root.requestFullscreen()
      change.catch(() => { find('[data-act=fullscreen]').hidden = true })
    }
    if (a==='renew') location.reload()
    if (a==='play' && mode!=='play') resume()
    const end = find('[data-act=quit]')
    if (a==='quit') end.hasAttribute('data-sure') ? finish() : quit(end)
    else if (end?.hasAttribute('data-sure')) quit(end)
    if (a==='continue') { hero = heroOf[profile.file.run.kit] ? profile.file.run.kit : hero; resume(profile.file.run) }
    if (a==='book') book()
    if (a==='yard') bench()
    if (a==='lobby') menu('start')
    const who = e.target.closest('button')?.dataset.hero, up = e.target.closest('button')?.dataset.moon
    if (who) lobby(who)
    if (up) {
      if (risen(+up)) { moon = profile.file.moon = +up; profile.write() }
      moonRow()
    }
    if (a==='tune' || a==='rules') unfold(a,e.target.closest('button').getAttribute('aria-expanded')!=='true')
    else if (veil.querySelector('.phase-more:not([hidden]),.phase-rules:not([hidden])') && !e.target.closest('.phase-more,.phase-rules')) unfold()
    if (a==='lock') {
      lockWanted = !lockWanted
      e.target.closest('button').setAttribute('aria-pressed',lockWanted)
    }
    if (a==='locker') locker(!veil.hasAttribute('data-locker'))
    else if (a==='spin') turn(+e.target.closest('button').dataset.way)
    else if (mode==='start' && !a && e.target.closest('.phase-stand') && !veil.hasAttribute('data-locker')) locker(true)
    if (a==='pause') pause()
    if ((mode==='pause' || mode==='end') && a!=='pause') tell(e.target.closest('[data-item],[data-tie]')) // for fingers
  })
  on(root,'pointerover',e => {
    const resting = mode==='pause' || mode==='end'
    const item = resting && e.pointerType==='mouse' && e.target.closest?.('[data-item],[data-tie]')
    if (item) tell(item)
  })
  on(root,'focusin',e => { if ((mode==='pause' || mode==='end') && e.target.matches(':is([data-item],[data-tie]):focus-visible')) tell(e.target) })
  on(root,'pointerout',e => { if ((mode==='pause' || mode==='end') && e.pointerType==='mouse' && e.target.closest?.('.phase-me') && !e.relatedTarget?.closest?.('.phase-me')) tell() })
  wire(root,{done:sample})
  on(root,'contextmenu',e => e.preventDefault())
  on(root,'pointerdown',e => {
    if (mode!=='play') return
    if (film) { if (!e.target.closest?.('[data-act=pause]')) film.skip(); return }
    const button = (locked() ? document.elementFromPoint(localX,localY) : e.target)?.closest('button'), key = button?.dataset.skill
    if (locked() && e.button===0 && button) {
      if (button.dataset.act==='pause') pause()
      else if (key) game.cast(key,target(key))
      return
    }
    if (key && e.button===0) {
      aiming = {key,id:e.pointerId,x:e.clientX,y:e.clientY,to:null}
      root.setPointerCapture(e.pointerId)
    } else if (e.button===2 || !button) {
      if (!locked()) aim = pos(e)
      if (e.button!==2 && e.pointerType==='mouse') return
      e.preventDefault()
      if (game.order(aim,e.pointerType==='mouse' ? 8 : 18)) return
      walk = {id:e.pointerId,at:performance.now()}
      if (!locked()) root.setPointerCapture(e.pointerId)
    }
  })
  // A key that is only tapped goes to the closest enemy. Flash goes where you are looking.
  const target = key => key!=='d' && game.near(game.hero,900)[0] || aim
  on(root,'pointermove',e => {
    if (mode!=='play' || locked()) return
    if (aiming?.id===e.pointerId) {
      const x = e.clientX-aiming.x, y = e.clientY-aiming.y, d = Math.hypot(x,y)
      if (d>6) aiming.to = {x:game.hero.x+200*x/d,y:game.hero.y+200*y/d}
    } else if (e.pointerType==='mouse' || walk?.id===e.pointerId) aim = pos(e)
  })
  on(root,'pointerup',e => {
    if (aiming?.id===e.pointerId) {
      if (mode==='play') game.cast(aiming.key,aiming.to ?? target(aiming.key))
      aiming = null
    }
    if (walk?.id!==e.pointerId) return
    if (!locked() && mode==='play' && (e.clientX<0 || e.clientY<0 || e.clientX>=innerWidth || e.clientY>=innerHeight)) game.stroll(pos(e))
    walk = null
  })
  on(root,'pointercancel',e => {
    if (aiming?.id===e.pointerId) aiming = null
    if (walk?.id===e.pointerId) walk = null
  })
  on(window,'keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    if (e.target.matches?.('[type=search]') && e.key!=='Escape') return
    // Digits by their place, so that they also work where they need Shift.
    const open = mode==='start' && veil.hasAttribute('data-locker'), way = {ArrowLeft:-1,ArrowRight:1}[e.key]
    if (open && way) { e.preventDefault(); return turn(way) }
    const k = /^(Digit|Numpad)[1-3]$/.test(e.code) ? e.code.at(-1) : e.key.toLowerCase()
    if (k!=='escape' && k!=='x' && !(k in keys)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (k==='escape') find('[data-act][aria-expanded=true]') && !veil.hidden ? unfold() : open ? locker(false) : mode==='pause' ? resume() : mode==='book' || mode==='bench' ? find('[data-do=close]').click() : mode==='play' || mode==='shop' ? pause() : exit()
    else if (film) film.skip()
    else if (mode==='play' && k==='x') {
      walk = null // a held right click does not take the order back
      game.hunt(aim)
      own.aims = true // shows the attack range as long as the key is down, and a moment after a short tap
      own.glow = game.time+.45
    } else if (mode==='play') game.cast(k,aim)
  },true)
  on(window,'keyup',e => { if (e.key.toLowerCase()==='x') own.aims = false },true)
  on(window,'resize',() => { resize(); reflow?.() })
  on(window,'blur',() => { if (mode==='play') pause() })
  on(document,'visibilitychange',() => {
    if (!document.hidden) return
    if (mode==='play') pause()
    quiet()
  })
  // Another tab has stored something: the start page shows it.
  const fresher = () => { if (mode==='start' && profile.sync()) menu('start') }
  on(window,'storage',fresher)
  on(window,'pageshow',fresher)
  on(window,'pagehide',() => keep(undefined,true))
  prepare([...heroes.map(h => 'hero:'+h.id),...Object.keys(kinds)]).then(() => { if (mode==='start') paint() })
  resize()
  menu('start')
}
