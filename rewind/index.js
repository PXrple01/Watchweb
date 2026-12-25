// Rückspulen: the recap of a year. This is the player. It opens the window, loads one of the
// editions and turns its pages. What they look like is written in the files of the editions.
import { $, $$, t, icon, escape } from '../ui.js'
import { play, soundOn, setSound } from '../sound.js'
import { still, glide } from '../motion.js'
import { toolbox, fit, view, shot, isUpright } from './kit.js'
import { souvenir } from './souvenirs.js'
import { editions, editionOf } from './editions.js'

// The portable page brings all files with it. Everywhere else they lie next to this one.
const part = name => window.kassettoAssets?.['rewind/'+name] ?? new URL(name,import.meta.url).href
const fonts = new Set()
async function loadFonts(list = {}) {
  await Promise.all(Object.entries(list).map(async ([name,file]) => {
    if (fonts.has(file)) return
    const [family,weight = '400'] = name.split('/'), face = new FontFace(family,`url(${part(file)})`,{weight})
    document.fonts.add(await face.load())
    fonts.add(file)
  }))
}
// A style must not change anything before its edition is on stage, and then all at once.
async function style(name) {
  const answer = await fetch(part(name)), el = document.createElement('style')
  if (!answer.ok) throw new Error('Missing: '+name)
  el.textContent = await answer.text()
  return el
}

// The window has a style of its own. Nothing of the page reaches into it and nothing gets
// out, so an edition for 2040 still looks right if the page has changed by then.
export async function openRewind(facts, {edition = editionOf(facts.year).id, picture = 0, note = '', visit, keep} = {}) {
  const dialog = document.createElement('dialog'), host = document.createElement('div')
  dialog.setAttribute('aria-label',t(`Dein Jahr ${facts.year}`,`Your year ${facts.year}`))
  dialog.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;background:#101014;animation:none'
  const root = host.attachShadow({mode:'open'})
  // Tapes and books keep the look they have on the shelf. Those two styles are marked in index.html.
  for (const el of $$('[data-recap]')) root.append(el.cloneNode(true))
  const stage = document.createElement('main'), bar = document.createElement('nav'), close = document.createElement('button'), live = document.createElement('p')
  stage.className = 'stage'
  stage.tabIndex = -1
  bar.className = 'bar'
  bar.setAttribute('aria-label',t('Bilder wechseln','Change the picture'))
  close.className = 'close'
  close.setAttribute('aria-label',t('Schließen','Close'))
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>'
  live.className = 'unseen'
  live.setAttribute('role','status')
  root.append(stage,bar,close,live)
  host.style.visibility = 'hidden'
  dialog.append(host)
  document.body.append(dialog)
  dialog.showModal()

  let scenes = [], now = -1, scene, running = [], made, look
  const player = {go, next:() => go(now+1), back:() => go(now-1), close:leave, visit:item => leave().then(() => visit?.(item)),
    get now() { return now }, get length() { return scenes.length }, stage, root, part, style,
    // In the middle of a game the bar and the cross are out of reach.
    busy(on) { for (const el of [stage,bar,close]) el.toggleAttribute('data-busy',on) },
    // Whoever presses play wants to hear something.
    loud() { if (!soundOn()) { setSound(true); showSound() } }}

  // --- Pages ---
  function build(i) {
    const {id,name,html} = scenes[i], section = document.createElement('section')
    section.className = 'scene '+id
    section.setAttribute('aria-label',name)
    section.innerHTML = html
    return section
  }
  function go(i, atOnce) {
    if (i<0 || i>=scenes.length || i===now) return
    // Whoever is in a hurry does not wait for the page that is still moving.
    for (const animation of running) animation?.finish()
    scenes[now]?.stop?.()
    player.busy(false)
    const before = scene, ahead = i>now, {name,start} = scenes[i]
    now = i
    scene = build(i)
    stage.append(scene)
    stage.dataset.scene = scenes[i].id
    settle(scene)
    for (const button of $$('[data-end]',scene)) button.onclick = () => ends[button.dataset.end]()
    for (const img of $$('[data-stills]',scene)) develop(img)
    const moves = before && !atOnce && !still() ? (made.travel ?? slide)({from:before,to:scene,ahead,axis:made.axis,stage}).filter(Boolean) : []
    running = moves
    const arrived = Promise.all(moves.map(({finished}) => finished)).then(() => {},() => {}).then(() => before?.remove())
    start?.(scene,arrived)
    $$('li button',bar).forEach((button,n) => {
      if (n===i) button.setAttribute('aria-current','step')
      else button.removeAttribute('aria-current')
      button.classList.toggle('past',n<i)
    })
    $('.back',bar).disabled = !i
    $('.next',bar).disabled = i===scenes.length-1
    live.textContent = `${i+1} / ${scenes.length} · ${name}`
    if (before?.contains(root.activeElement) || !root.activeElement) stage.focus({preventScroll:true})
    // The pictures of the next page are fetched now.
    scenes[i+1]?.ahead?.()
    if (scenes[i+1]) for (const [,src] of scenes[i+1].html.matchAll(/<img src="([^"]+)"/g)) new Image().src = src.replaceAll('&amp;','&')
  }
  const slide = ({from,to,ahead}) => {
    const way = ahead ? 100 : -100, timing = {duration:520,easing:glide,fill:'both'}
    return [from.animate([{transform:'none'},{transform:`translateX(${-way*.3}%)`}],timing),to.animate([{transform:`translateX(${way}%)`},{transform:'none'}],timing)]
  }
  const settle = scene => $$('[data-fit]',scene).forEach(fit)
  // The real picture of an episode replaces the one of the series, if it can be loaded.
  function develop(img) {
    shot(JSON.parse(img.dataset.stills)).then(real => {
      if (!real) return
      img.referrerPolicy = 'no-referrer'
      img.src = real.src
      img.style.objectPosition = ''
    })
  }

  // --- The three ways out of the last page ---
  const ends = {
    keep:() => { play('stick'); leave().then(() => keep?.(facts.year,look)) },
    again:() => { play('rewind'); go(0) },
    others:choose
  }
  function choose() {
    play('toggle')
    const list = document.createElement('div')
    list.className = 'chooser'
    list.innerHTML = `<h2>${t('Fünfzehn Ausgaben','Fifteen editions')}</h2><p>${t('Jedes Jahr kommt von selbst die nächste. Ansehen kannst du alle schon jetzt.','Every year brings the next one by itself. You can look at all of them right now.')}</p>
      <ul>${editions.map(({id,name}) => `<li><button data-edition="${id}" ${id===look ? 'aria-current="true"' : ''}>${souvenir(id,facts)}<b>${name()}</b></button></li>`).join('')}</ul>`
    root.append(list)
    $('[aria-current]',list)?.focus({preventScroll:true})
    move(list)
    for (const button of $$('button',list)) button.onclick = () => {
      play('hop')
      show(button.dataset.edition,0).then(() => list.remove(),() => { $('p',list).textContent = live.textContent = t('Diese Ausgabe braucht beim ersten Mal Internet.','This edition needs to be online for the first time.') })
    }
    list.dismiss = () => { list.remove(); stage.focus({preventScroll:true}) }
  }
  const move = list => { if (!still()) list.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:320,easing:glide}) }

  // --- Buttons, keys, swipes and the wheel ---
  bar.innerHTML = `<button class="back" aria-label="${t('Vorheriges Bild','Previous picture')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 4v16L5 12z"/></svg></button><ol></ol>
    <button class="next" aria-label="${t('Nächstes Bild','Next picture')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l12-8z"/></svg></button>
    <button class="sound" aria-label="${t('Geräusche','Sounds')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z"/><path class="on" d="M15.500 8.500q3 3.500 0 7M18.500 5.500q5.500 6.500 0 13"/><path class="off" d="M16 9l6 6M22 9l-6 6"/></svg></button>`
  $('.back',bar).onclick = () => { play('toggle'); player.back() }
  $('.next',bar).onclick = () => { play('toggle'); player.next() }
  const sound = $('.sound',bar), showSound = () => sound.setAttribute('aria-pressed',soundOn())
  sound.onclick = () => { setSound(!soundOn()); showSound(); play('mark'); if (!soundOn()) scenes[now]?.hush?.() }
  showSound()
  close.onclick = () => leave()
  dialog.addEventListener('cancel',e => {
    e.preventDefault()
    const list = $('.chooser',root)
    if (list) list.dismiss()
    else if (!scenes[now]?.back?.()) leave()
  })
  dialog.addEventListener('close',() => leave())
  dialog.addEventListener('keyup',e => { scenes[now]?.key?.(e,false) })
  dialog.addEventListener('keydown',e => {
    const target = e.composedPath()[0]
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || target.matches?.('input') || $('.chooser',root)) return
    // A page with keys of its own comes first.
    if (scenes[now]?.key?.(e,true)) return e.preventDefault()
    const step = {ArrowRight:1,PageDown:1,ArrowLeft:-1,PageUp:-1,...(made.axis==='y' && {ArrowDown:1,ArrowUp:-1})}[e.key]
    if (!step) return
    e.preventDefault()
    go(now+step)
  })
  // Some pictures are there to be moved. On them only a quick swipe turns the page, and none at
  // all on the first and the last page: that is where you rewind and where you turn the souvenir.
  let from = null
  stage.addEventListener('pointerdown',e => {
    const held = e.target.closest('[data-hold],.kt-tape,input'), fixed = held && (!now || now===scenes.length-1 || made.axis==='y' && scenes[now].stays) || 'busy' in stage.dataset
    from = e.isPrimary && e.pointerType!=='mouse' && !fixed ? {x:e.clientX,y:e.clientY,until:held ? e.timeStamp+280 : Infinity} : null
  })
  stage.addEventListener('pointerup',e => {
    if (!from || !e.isPrimary) return
    const dx = e.clientX-from.x, dy = e.clientY-from.y, [far,side] = made.axis==='y' ? [dy,dx] : [dx,dy], late = e.timeStamp>from.until
    from = null
    if (!late && Math.abs(far)>46 && Math.abs(far)>Math.abs(side)*1.4) go(now-Math.sign(far))
  })
  stage.addEventListener('pointercancel',() => { from = null })
  // One turn of the wheel is one page. A touchpad keeps rolling for a while, that is ignored.
  let rolled = 0
  stage.addEventListener('wheel',e => {
    if (e.target.closest('[data-scroll]') || 'busy' in stage.dataset) return
    const quiet = e.timeStamp-rolled>180, far = Math.abs(e.deltaY)>Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    rolled = e.timeStamp
    if (quiet && Math.abs(far)>3) go(now+Math.sign(far))
  },{passive:true})
  // A low window shows the stage from further away, and so does a narrow one that is not
  // upright. Otherwise the lower half would be cut off.
  function measure() {
    const {clientWidth:w,clientHeight:h} = dialog, tall = isUpright(dialog)
    view.scale = Math.min(1,h/Math.min(780,Math.max(700,590+h*.28)),tall ? 1 : w/960)
    stage.style.setProperty('--scale',view.scale.toFixed(4))
    return tall
  }
  // Many pages are drawn differently for an upright window. If a tablet is turned, they come anew.
  // Only the page with the song stays, it can do both and must not stop playing.
  const pages = () => made.scenes(toolbox(facts,player)).filter(Boolean)
  let upright = measure()
  const refit = new ResizeObserver(() => {
    const before = upright
    upright = measure()
    if (scene && upright!==before && scenes[now].stays) scenes = pages().map((page,i) => i===now ? scenes[now] : page)
    else if (scene && upright!==before) show(look)
    else if (scene) settle(scene)
  })
  refit.observe(dialog)

  // --- Going away. The back button of the browser does it as well. ---
  let left
  function leave() {
    if (left) return left
    left = new Promise(done => {
      removeEventListener('popstate',leave)
      refit.disconnect()
      scenes[now]?.stop?.()
      const gone = () => { dialog.close(); dialog.remove(); done() }
      // Wait until the browser is back at the entry before this one, then the page can go on.
      if (history.state?.rewind) { addEventListener('popstate',gone,{once:true}); history.back() }
      else gone()
    })
    return left
  }
  history.pushState({rewind:true},'')
  addEventListener('popstate',leave)

  // --- An edition ---
  // Without a number it stays on the page you are on.
  let asked = 0
  async function show(id, picture) {
    const mine = ++asked, [{default:edition},dress] = await Promise.all([import(part(id+'.js')),style(id+'.css')])
    await loadFonts(edition.fonts).catch(() => {})
    // Meanwhile somebody may have left or chosen another one.
    if (left || mine!==asked) return
    scenes[now]?.stop?.()
    player.busy(false)
    $('.edition',root)?.remove()
    dress.className = 'edition'
    root.insertBefore(dress,stage)
    look = id
    stage.replaceChildren()
    stage.dataset.edition = bar.dataset.edition = close.dataset.edition = id
    made = edition
    scenes = pages()
    picture ??= now
    now = -1
    scene = null
    $('ol',bar).innerHTML = scenes.map(({name},i) => `<li><button aria-label="${i+1} / ${scenes.length}: ${escape(name)}"></button></li>`).join('')
    $$('li button',bar).forEach((button,i) => { button.onclick = () => { play('toggle'); go(i) } })
    if (note) stage.insertAdjacentHTML('beforeend',`<p class="note">${escape(note)}</p>`)
    go(Math.min(picture,scenes.length-1),true)
    $('[autofocus]',scene)?.focus({preventScroll:true})
  }
  try {
    root.prepend(await style('rewind.css'))
    await show(edition,picture)
    // The best episode comes later on. Until then its picture has arrived.
    shot(facts.best?.stills)
  } catch (error) {
    // A window that cannot be filled must not stay in the way.
    await leave()
    throw error
  }
  host.style.visibility = ''
  return player
}
