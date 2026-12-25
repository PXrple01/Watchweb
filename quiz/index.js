// The dark room of the freeze-frame quiz. The photo slides out from under the card, comes close
// and develops: the picture from the episode slowly becomes sharp. Below it are four answers.
// The rules and the photo on the page are in quiz.js.
import { $, $$, enterRoom, escape, icon, label, notify, t, titleOf } from '../ui.js'
import { glide, still } from '../motion.js'
import { play } from '../sound.js'
import { instant, question, riddle } from '../quiz.js'

let styled
async function style() {
  const file = window.kassettoAssets?.['quiz/quiz.css'] ?? new URL('quiz.css',import.meta.url).href
  const answer = await fetch(file), el = document.createElement('style')
  if (!answer.ok) throw new Error('Missing: quiz.css')
  el.textContent = await answer.text()
  document.head.append(el)
}
export const prepare = () => styled ??= style().catch(error => { styled = null; throw error })

// --- The picture ----------------------------------------------------------------------------------

const load = src => new Promise((resolve, reject) => {
  const picture = new Image(), late = setTimeout(reject,5000)
  picture.referrerPolicy = 'no-referrer'
  picture.alt = ''
  picture.draggable = false
  // Some sites send a tiny picture if the real one is gone.
  picture.onload = () => {
    clearTimeout(late)
    if (picture.naturalWidth<200) return reject()
    picture.decode().catch(() => {}).then(() => resolve(picture))
  }
  picture.onerror = () => { clearTimeout(late); reject() }
  picture.src = src
})

// The episodes you had already, until you close the page
const asked = new Set()
// The pictures come from several sites, and now and then a link is dead. Then another episode is
// asked. Without a connection there is no question.
async function deal(shows) {
  const end = performance.now()+12000
  for (let i = 0; i<6 && performance.now()<end; i++) {
    const found = question(shows,asked)
    for (const src of found?.episode.stills ?? []) try { return {...found,picture:await load(src)} } catch {}
  }
}

// The photo is 16:9. From a picture with another shape it shows the middle, like the style sheet.
function drawn(source, width, from = source.width, high = source.height) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.width = width
  canvas.height = Math.max(2,Math.round(width*9/16))
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(source,(source.width-from)/2,(source.height-high)/2,from,high,0,0,canvas.width,canvas.height)
  return canvas
}
// The picture made of only a few dots. It shrinks and grows in steps of two: so every dot is the
// middle of its surroundings, and in the end it is soft instead of square.
function blurred(small, dots) {
  let canvas = drawn(small,dots*2**Math.floor(Math.log2(small.width/dots)))
  while (canvas.width>dots) canvas = drawn(canvas,canvas.width/2)
  while (canvas.width<280) canvas = drawn(canvas,canvas.width*2)
  return canvas
}
// Several copies lie on the sharp picture, the coarsest on top. One after the other fades away.
// So nothing has to be blurred while you look. Dots, begin and end in milliseconds:
const copies = [[70,12000,15600],[37,8800,12600],[20,6000,9600],[11,3600,7000],[6,1500,4600]]
function develop(view, picture) {
  // The large picture is only read once.
  const {naturalWidth:width,naturalHeight:height} = picture, small = drawn(picture,640,Math.min(width,height*16/9),Math.min(height,width*9/16))
  const dark = document.createElement('i'), layers = copies.map(([dots]) => blurred(small,dots))
  view.replaceChildren(picture,...layers,dark)
  const leave = (el, from, to) => el.animate([{opacity:1},{opacity:0}],{delay:from,duration:to-from,easing:'ease-in-out',fill:'both'})
  return [leave(dark,0,2600),...copies.map(([,from,to],i) => leave(layers[i],from,to))]
}

// --- The way out from under the card ----------------------------------------------------------------

// The two lower corners of the card on the screen. It leans, so one of them is higher.
function edgeOf(card) {
  const [a,b] = ['left','right'].map(side => {
    const dot = document.createElement('i')
    dot.style.cssText = `position:absolute;${side}:0;bottom:0`
    $('.card-body',card).append(dot)
    const {left:x,top:y} = dot.getBoundingClientRect()
    dot.remove()
    return {x,y}
  }).sort((a,b) => a.x-b.x)
  return {a,slope:(b.y-a.y)/(b.x-a.x)}
}

// "visit" opens an episode on the page of its series.
export async function show(shows, visit) {
  await prepare()
  const home = () => $('.card-stand>.instant')
  if (!home() || $('.quiz-room')) return
  const room = document.createElement('dialog')
  room.className = 'quiz-room'
  room.setAttribute('aria-label',t('Standbild-Quiz','Freeze-frame quiz'))
  room.innerHTML = `<div class="quiz-wall" tabindex="-1" autofocus></div>
    <div class="quiz-cut"><div class="quiz-table">
      <div class="quiz-photo"><div class="instant"><i class="instant-shadow"></i>${instant(riddle())}<i class="instant-shade"></i></div></div>
      <div class="quiz-answers" role="group" aria-label="${riddle()}"></div>
      <div class="quiz-then"><button class="btn primary quiz-next">${t('Nächstes Bild','Next picture')}</button><button class="btn glass quiz-visit">${t('Zur Folge','Go to the episode')}</button></div>
    </div></div>
    <button class="quiz-close glass" aria-label="${t('Schließen','Close')}" title="${t('Schließen','Close')}">${icon('x')}</button>`
  const [wall,cut,table,answers,then,next,open,close] = ['wall','cut','table','answers','then','next','visit','close'].map(name => $('.quiz-'+name,room))
  const photo = $('.instant',room), view = $('.instant-view',room), shadow = $('.instant-shadow',room), shade = $('.instant-shade',room), words = $('b',photo)
  words.setAttribute('role','status')
  // "here": the room is open. "waiting": you have not answered yet. "following": the next question.
  let here = true, waiting = false, now, following, developing = [], running = []

  // A tap ends everything that moves, but the picture takes its time.
  const move = (el, frames, options) => {
    const animation = el.animate(frames,{fill:'both',easing:glide,...options})
    running.push(animation)
    return animation
  }
  const fade = (el, to, options) => move(el,[{opacity:1-to},{opacity:to}],{duration:260,easing:'ease',...options})
  const finish = () => { for (const animation of running) animation.finish() }
  // The last frame of a movement looks like the style sheet, so it can let go.
  async function settled() {
    const list = [...running]
    await Promise.allSettled(list.map(({finished}) => finished))
    for (const animation of list) animation.cancel()
    running = running.filter(animation => !list.includes(animation))
  }

  // --- Coming and going ---

  // Where the photo lies under the card, seen from its place in the room. "way" says how far it
  // has to come out. While it does, everything above the edge of the card is cut off.
  function under(place) {
    const spot = place.getBoundingClientRect(), goal = photo.getBoundingClientRect(), size = place.offsetWidth/photo.offsetWidth
    const lean = parseFloat(getComputedStyle(place).rotate) || 0, {a,slope} = edgeOf($('.member .card'))
    const low = Math.max(...[spot.left,spot.right].map(x => a.y+(x-a.x)*slope)), way = low-spot.top+10
    const x = spot.left+spot.width/2, y = spot.top+spot.height/2
    const at = out => `translate(${x-goal.left-goal.width/2}px,${y-goal.top-goal.height/2+out}px) rotate(${lean}deg) scale(${size})`
    const angle = Math.atan(slope), left = a.x-200*Math.cos(angle), top = a.y-200*Math.sin(angle)
    return {hidden:at(0),free:at(way),cover() {
      const {clientWidth:width,clientHeight:height} = room
      Object.assign(cut.style,{width:width+400+'px',height:height*2+'px',overflow:'hidden',transform:`translate(${left}px,${top}px) rotate(${angle}rad)`})
      Object.assign(table.style,{width:width+'px',height:height+'px',overflow:'visible',transform:`rotate(${-angle}rad) translate(${-left}px,${-top}px)`})
    },uncover() { cut.style.cssText = table.style.cssText = '' }}
  }
  async function arrive() {
    const place = home(), {hidden,free,cover,uncover} = under(place)
    cover()
    place.classList.add('away')
    play('raise',[.05])
    fade(wall,1,{duration:760})
    fade(close,1,{duration:400,delay:700})
    fade(shade,0,{duration:380})
    fade(shadow,1,{duration:700,delay:560})
    move(photo,[{transform:hidden},{transform:free}],{duration:620,easing:'cubic-bezier(.5,0,.35,1)'}).finished.then(uncover)
    move(photo,[{transform:free},{transform:'none'}],{duration:860,delay:620,easing:'cubic-bezier(.5,0,.2,1)',fill:'forwards'})
    await settled()
    uncover()
  }
  async function leave(event) {
    if (!here) return
    here = false
    const back = exit()
    finish()
    for (const animation of developing) animation.pause()
    // The page may have been drawn again in the meantime. And some browsers have already moved the
    // whole page aside when you swipe back.
    const place = home(), quick = still() || event?.hasUAVisualTransition
    if (!quick && place) {
      const {hidden,free,cover,uncover} = under(place), dark = $('i',view)
      place.classList.add('away')
      play('raise',[.62])
      if (words.textContent!==riddle()) write(riddle())
      if (dark) dark.animate([{opacity:getComputedStyle(dark).opacity},{opacity:1}],{duration:520,fill:'both'})
      for (const el of [answers,then,close]) if (getComputedStyle(el).opacity>0) fade(el,0,{duration:220})
      move(photo,[{transform:'none'},{transform:free}],{duration:760,easing:'cubic-bezier(.5,0,.3,1)'}).finished.then(cover)
      move(photo,[{transform:free},{transform:hidden}],{duration:560,delay:760,easing:'cubic-bezier(.5,0,.35,1)',fill:'forwards'})
      fade(shadow,0,{duration:560,delay:200})
      fade(shade,1,{duration:380,delay:960})
      fade(wall,0,{duration:760,delay:620})
      await Promise.allSettled(running.map(({finished}) => finished))
      uncover()
    } else if (!quick) await fade(room,0).finished
    await back
    away()
    place?.focus({preventScroll:true,focusVisible:false})
  }
  function away() {
    here = false
    removeEventListener('hashchange',vanish)
    home()?.classList.remove('away')
    room.remove()
  }
  // The page below has changed, because you went to the episode.
  async function vanish() {
    if (!here) return
    here = false
    finish()
    if (!still()) await fade(room,0,{duration:380}).finished
    away()
  }

  // --- One question ---

  const write = async text => {
    if (!still()) await fade(words,0,{duration:180}).finished
    // On its way back under the card the photo asks again.
    words.textContent = here ? text : riddle()
    if (!still()) fade(words,1,{duration:260})
  }
  function ask(found) {
    if (!here) return
    if (!found) {
      leave().then(() => notify(t('Gerade kommt kein Bild an. Mit Internet geht es wieder.','No picture arrives right now. It will work again once you are online.')))
      return
    }
    now = found
    waiting = true
    answers.innerHTML = now.choices.map(({show,episode}) => `<button class="quiz-answer"><small>${escape(show.name.split(/[:,]/)[0])} · ${escape(label(show,episode.n))}</small><b>${escape(titleOf(episode))}</b></button>`).join('')
    $$('.quiz-answer',answers).forEach((button,i) => {
      button.onclick = e => choose(i,!e.detail)
      if (!still()) move(button,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:520,delay:i*70})
    })
    developing = develop(view,now.picture)
    settled()
  }
  // With the keyboard the next step is to the next picture.
  function choose(i, keyboard) {
    if (!waiting || !here) return
    waiting = false
    const right = now.choices.findIndex(({episode}) => episode===now.episode), done = i===right
    play(done ? 'mark' : 'hop')
    $$('.quiz-answer',answers).forEach((other,n) => {
      other.dataset.result = n===right ? 'right' : n===i ? 'wrong' : 'other'
      other.setAttribute('aria-disabled',true)
      // The mark stands in the small line, so the title keeps its place.
      if (n===right || n===i) $('small',other).insertAdjacentHTML('beforeend',`<i>${icon(n===right ? 'check' : 'x')}</i>`)
    })
    const name = label(now.show,now.episode.n)
    write(done ? t('Richtig, ','Right, ')+name.replace(/^E/,'e') : t('Das war ','It was ')+name.replace(/^E/,'e'))
    // The rest of the picture comes at once, in the same order.
    for (const animation of developing) animation.updatePlaybackRate(14)
    then.classList.add('there')
    if (!still()) fade(then,1,{duration:420,delay:260})
    settled()
    following = deal(shows)
    if (keyboard) next.focus({preventScroll:true})
  }
  next.onclick = async () => {
    if (!following || !here) return
    const found = following
    following = null
    wall.focus({preventScroll:true})
    if (!still()) {
      fade(answers,0)
      fade(then,0)
      play('flip')
      await move(photo,[{transform:'none'},{transform:'rotateY(90deg)'}],{duration:420,easing:'cubic-bezier(.5,0,.9,.55)'}).finished
      if (!here) return
    }
    // Seen from its edge the photo is only a line. The new one is on the other side.
    view.replaceChildren()
    words.textContent = riddle()
    then.classList.remove('there')
    answers.replaceChildren()
    if (!still()) move(photo,[{transform:'rotateY(-90deg)'},{transform:'none'}],{duration:560,easing:'cubic-bezier(.1,.5,.3,1)'})
    await settled()
    ask(await found)
  }
  open.onclick = async () => {
    open.onclick = null
    await exit()
    visit(now.show,{n:now.episode.n})
  }
  close.onclick = leave
  room.oncancel = e => { e.preventDefault(); leave() }
  room.onclick = e => { if (!e.target.closest('button')) finish() }
  addEventListener('hashchange',vanish)

  document.body.append(room)
  room.showModal()
  const exit = enterRoom(leave)
  const found = deal(shows)
  if (!still()) await arrive()
  ask(await found)
}
