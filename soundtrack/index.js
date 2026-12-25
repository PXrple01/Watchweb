// The Tonspur: a window in which a series plays its song. The picture of the series leaves the
// page, hangs itself on the horizon, and goes back to its place when you close the window.
import { $, $$, t } from '../ui.js'
import { still, glide } from '../motion.js'
import { banners } from '../banners.js'
import { Player } from './player.js'
import { layout } from './scene.js'
import { looks } from './looks.js'
import { part } from './files.js'

async function style() {
  const reply = await fetch(part('soundtrack.css')), el = document.createElement('style')
  if (!reply.ok) throw new Error('Missing: soundtrack.css')
  el.textContent = await reply.text()
  return el
}

// The picture is cut out twice: on the page and above the horizon. The flying copy has the size
// that it needs in the end. This says how it is moved, scaled and cut in both places.
function places(art, look, stage) {
  const frame = art.closest('.scene'), box = art.getBoundingClientRect(), edge = frame.getBoundingClientRect(), {naturalWidth:w,naturalHeight:h} = art
  const {clientWidth:W,clientHeight:H} = stage, {frame:[x,y,wide,tall],cut} = layout(W,H,look,w/h)
  const scale = Math.max(box.width/w,box.height/h), [across,down] = getComputedStyle(art).objectPosition.split(' ').map(value => parseFloat(value)/100)
  const left = box.left+(box.width-w*scale)*across, top = box.top+(box.height-h*scale)*down, size = w*scale/wide
  const inset = (top, right, bottom, left, round) => `inset(${[top,right,bottom,left].map(value => Math.max(0,value).toFixed(1)+'px').join(' ')} round ${round}px)`
  const [from,to] = [Math.max(box.top,edge.top),Math.min(box.bottom,edge.bottom)], [start,end] = [Math.max(box.left,edge.left),Math.min(box.right,edge.right)]
  return {
    size:{left:x+'px',top:y+'px',width:wide+'px',height:tall+'px'},
    page:{transform:`translate(${left-x}px,${top-y}px) scale(${size})`,
      clipPath:inset((from-top)/size,wide-(end-left)/size,tall-(to-top)/size,(start-left)/size,parseFloat(getComputedStyle(frame).borderRadius)/size)},
    horizon:{transform:'translate(0px,0px) scale(1)', clipPath:inset(-y,x+wide-W,y+tall-cut,-x,0)}
  }
}

// Opens the window of a series. "name" is the name of its song, "memory" is explained in player.js.
export async function openSoundtrack(show, name, memory) {
  const picture = () => $('.scene .art'), look = looks[banners[show.kind][show.design[1]][0]]
  const dialog = document.createElement('dialog'), host = document.createElement('div')
  dialog.className = 'soundtrack'
  dialog.setAttribute('aria-label',t('Tonspur: ','Soundtrack: ')+name)
  dialog.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;background:none;box-shadow:none;animation:none'
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = `<div class="dark"></div><img class="copy" alt=""><main tabindex="-1"></main>
    <button class="close" aria-label="${t('Schließen','Close')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`
  const [dark,copy,main,close] = root.children
  // Not "visibility": the panel sets its own, so its words would already show.
  host.style.opacity = 0
  dialog.append(host)

  // --- Going away. The back button of the browser does it as well. ---
  let player, left
  function leave(event) {
    left ??= (async () => {
      removeEventListener('popstate',leave)
      document.removeEventListener('visibilitychange',hidden)
      for (const type of ['keydown','keyup']) document.removeEventListener(type,keys)
      player?.silence()
      // Wait until the browser is back at the entry before this one, then the page can go on.
      const back = history.state?.soundtrack && new Promise(done => {
        addEventListener('popstate',done,{once:true})
        history.back()
      })
      // Some browsers have already moved the whole page aside when you swipe back.
      if (dialog.open && host.style.opacity!=='0' && !event?.hasUAVisualTransition) await home().catch(() => {})
      present(true)
      await back
      dialog.close()
      dialog.remove()
      player?.destroy()
    })()
    return left
  }
  const hidden = () => { if (document.hidden) player.pause() }

  // --- The flight of the picture ---
  const move = (el, frames, duration, options) => el.animate(frames,{duration,easing:glide,fill:'both',...options}).finished
  const appear = [{opacity:0},{opacity:1}]
  // Fading out begins where something stands right now, it may not even have arrived.
  const vanish = (el, duration, options) => move(el,[{opacity:getComputedStyle(el).opacity},{opacity:0}],duration,options)
  // While the copy is under way its place on the page is empty.
  const present = here => { for (const frame of $$('.scene')) frame.style.visibility = here ? '' : 'hidden' }
  function hang(art) {
    const {size,page,horizon} = places(art,look,main)
    copy.src = art.currentSrc || art.src
    Object.assign(copy.style,size)
    copy.hidden = false
    return {page,horizon}
  }
  async function arrive() {
    const art = still() ? null : picture(), {page,horizon} = art ? hang(art) : {}
    if (art) await copy.decode().catch(() => {})
    if (left) return
    // Only now may the window show itself, otherwise the finished stage would flash up before.
    host.style.opacity = ''
    $('.big',main).focus({preventScroll:true})
    if (!art) return move(host,appear,240)
    move(copy,appear,130).then(() => { if (!left) present(false) })
    move(dark,appear,560)
    move(close,appear,300,{delay:480})
    move(main,appear,500,{delay:350,easing:'ease-out'})
    await move(copy,[page,horizon],860)
    if (!left) copy.hidden = true
  }
  async function home() {
    dialog.style.background = 'none'
    const art = picture()
    if (still() || !art?.naturalWidth) return vanish(host,200)
    // If it has not even arrived yet, it turns round where it is.
    const {transform,clipPath} = getComputedStyle(copy), early = !copy.hidden && {transform,clipPath}
    const {page,horizon} = hang(art)
    present(false)
    vanish(close,120)
    vanish(main,170,{easing:'linear'})
    vanish(dark,420,{delay:early ? 0 : 120,easing:'ease-in-out'})
    await move(copy,[early || horizon,page],470,{delay:early ? 0 : 60,easing:'cubic-bezier(.4,0,.2,1)'})
    present(true)
    await vanish(copy,120)
  }

  // --- Buttons and keys ---
  close.onclick = () => leave()
  dialog.addEventListener('cancel',event => {
    event.preventDefault()
    if (!player?.back()) leave()
  })
  dialog.addEventListener('close',() => leave())
  const keys = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (player.key(event,event.type==='keydown')) event.preventDefault()
  }

  try {
    const art = picture(), [sheet] = await Promise.all([style(),art.decode().catch(() => {})])
    root.prepend(sheet)
    root.host.style.setProperty('--night',look.night)
    document.body.append(dialog)
    dialog.showModal()
    history.pushState({soundtrack:true},'')
    addEventListener('popstate',leave)
    player = new Player(main,show,{name,look,memory})
    await player.dress(art)
  } catch (error) {
    // A window that cannot be filled must not stay in the way.
    await leave()
    throw error
  }
  if (left) return left
  document.addEventListener('visibilitychange',hidden)
  for (const type of ['keydown','keyup']) document.addEventListener(type,keys)
  await arrive()
  player.settle()
  // From now on the browser does not have to draw the page behind the window.
  if (!left) dialog.style.background = '#000'
}
