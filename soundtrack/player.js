// The player of a song: it keeps the time, moves the tape and lets you pull it by hand. The song
// of a year has one of its own that is built on this one, see rewind/tape.js.
import { $, $$, t, label, titleOf, escape, scoreText } from '../ui.js'
import { tracker, isManga } from '../tracker.js'
import { words, counted } from '../manga.js'
import { osd } from '../osd.js'
import { compose, answer } from './score.js'
import { perform, accompany, Band } from './band.js'
import { Scene, layout } from './scene.js'
import { Game, clock, joinShape } from './game.js'
import { within } from './rules.js'

const shapes = {play:'M8 5.2v13.6a.6.6 0 0 0 .92.5l10.6-6.8a.6.6 0 0 0 0-1L8.92 4.7A.6.6 0 0 0 8 5.2z', pause:'M7 5h3.4v14H7zM13.6 5H17v14h-3.4z'}
const join = () => `<button class="join">${joinShape}<span>${t('Mitspielen','Play along')}</span></button>`
const shape = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shapes[name]}"/></svg>`
const calm = matchMedia('(prefers-reduced-motion:reduce)')

// You land just behind the beginning of an arc, so its first episode counts. The band still
// begins with this note, see begin().
const first = ({time}) => time+.01

// How many entries of a list have begun at this time? All of them are sorted.
export function begun(list, time) {
  let low = 0, high = list.length
  while (low<high) {
    const middle = low+high>>1
    if (list[middle].time<=time) low = middle+1
    else high = middle
  }
  return low
}

// One context plays all songs. It unpacks the instruments while you still read, but it only
// starts to run when you press play.
let context, sleep
function sound() {
  if (!context) {
    context = new (window.AudioContext ?? window.webkitAudioContext)({latencyHint:'balanced'})
    context.suspend()
  }
  return context
}
// A song is meant to be heard, also when the clicks of the page are silent on a tablet.
const session = type => { try { if (navigator.audioSession) navigator.audioSession.type = type } catch {} }

export class Player {
  // "look" says how the picture hangs on the horizon, see looks.js. "memory" is what this device
  // knows, such as when you last heard the song to its end, see song.js.
  constructor(root, show, {name, look, memory, song = compose(show), ...more}) {
    Object.assign(this,{root,show,name,look,memory,song,events:song.events ?? perform(song),position:0,seen:-1,speed:0,playing:false,light:.86,words:0,since:1/60,...more})
    root.innerHTML = `<canvas class="stage" aria-hidden="true"></canvas>
      <div class="corner"><div class="counter" aria-hidden="true"></div><p class="verse"></p><p class="favourite"></p></div>
      <div class="panel"></div>
      <p class="tip">${t('Zieh am Band, dann spulst du mit der Hand.','Pull the tape to wind it by hand.')}</p>
      <div class="deck">
        <button class="play"></button>
        <div class="overview" role="slider" tabindex="0" aria-label="${t('Stelle im Lied','Place in the song')}" aria-valuemin="0">
          <canvas></canvas><i></i><output></output></div>
        <span class="time"></span>
        ${join()}
      </div>`
    for (const part of ['stage','counter','verse','favourite','panel','play','overview','time']) this[part+'Box'] = $('.'+part,root)
    root.style.setProperty('--note',look.note)
    root.style.setProperty('--star',look.star)
    if (memory.pulled) root.classList.add('knows')
    this.playBox.onclick = () => this.toggle()
    this.shape = shape
    this.game = new Game(this)
    $('.deck .join',root).onclick = () => this.game.offer()
    this.hands()
    this.wheel()
    this.map()
    this.intro()
    clearTimeout(sleep)
    // A call or a voice assistant takes the sound away from the page.
    sound().onstatechange = () => { if (context.state==='interrupted') this.pause() }
    // Nobody has to wait for the instruments, and if they are missing, the play button says so.
    // Setting them up would be a jolt in the flight of the picture, so that waits for "land".
    this.landed = new Promise(done => { this.land = done })
    this.load(false).catch(() => {})
  }

  // Hangs up the picture and draws the first frame.
  async dress(picture) {
    const {root} = this
    try {
      await this.raise(picture)
      if (this.gone) return
    } catch {
      this.scene = null
      root.classList.add('flat')
    }
    this.sizes = new ResizeObserver(() => {
      if (this.scene) {
        this.scene.resize()
        this.game.align()
      } else this.hang(picture)
      this.chart()
      this.paint()
    })
    this.sizes.observe(root)
    this.chart()
    this.paint()
  }

  async raise(picture) {
    const {song,look,show} = this, [image] = await Promise.all([createImageBitmap(picture),document.fonts.load('800 40px "Barlow Condensed"').catch(() => {})])
    if (this.gone) return
    this.scene = new Scene(this.stageBox)
    this.scene.dress(song,look,image,show.name.toUpperCase())
    this.scene.restored = () => this.paint()
  }

  // Without WebGL there is no tape. The picture still hangs above the horizon, where it has landed.
  hang({currentSrc, src, naturalWidth, naturalHeight}) {
    const {root,look} = this, {frame:[x,y,wide,tall],cut} = layout(root.clientWidth,root.clientHeight,look,naturalWidth/naturalHeight)
    root.style.background = `linear-gradient(#0000 ${cut*.6}px,#000 ${cut}px),url("${currentSrc || src}") ${x}px ${y}px/${wide}px ${tall}px no-repeat #000`
  }

  // What you are doing: start, play, pause, hold (your hand is on the tape) or end. Playing along
  // has its own four: choose, game, rest and score, see game.js.
  become(state) {
    const {root,panelBox,playBox} = this, held = panelBox.contains(root.getRootNode().activeElement)
    this.state = root.dataset.state = state
    // The panel leaves, and the one button that stays takes over.
    if (state==='game') root.focus({preventScroll:true})
    else if (held && ['play','pause','hold'].includes(state)) playBox.focus({preventScroll:true})
    const now = this.playing ? 'pause' : 'play'
    if (playBox.dataset.shape!==now) {
      playBox.dataset.shape = now
      playBox.innerHTML = shape(now)
      playBox.setAttribute('aria-label',this.playing ? 'Pause' : t('Abspielen','Play'))
    }
    this.tell()
  }

  // --- What stands on the empty tape before and after the song ---

  intro() {
    const {song,show,panelBox:box} = this, count = song.notes.length, sum = counted(show,count), shortcut = this.shortcut()
    box.className = 'panel start'
    box.innerHTML = `<h1>${escape(this.name)}</h1>
      <p>${escape(show.name)}, ${t(sum,sum.toLowerCase())}. ${isManga(show) ? t('Jedes Kapitel ist ein Ton,','Every chapter is a note,') : t('Jede Folge ist ein Ton,','Every episode is a note,')}<br>
        ${t('je besser deine Bewertung, desto höher.','the better your rating, the higher.')}</p>
      <div class="ways"><button class="big" aria-label="${t('Abspielen','Play')}">${shape('play')}</button>${join()}</div>
      ${shortcut ? `<button class="less">${shortcut.name}</button>` : ''}`
    $('.big',box).onclick = () => this.toggle()
    $('.join',box).onclick = () => this.game.offer()
    if (shortcut) $('.less',box).onclick = () => this.play(shortcut.time)
    this.become('start')
  }

  // For everybody who only wants to hear what is new, or how the song stands right now.
  shortcut() {
    const {song:{notes,measures,end},show,memory} = this
    const fresh = memory.heard ? notes.filter(({n}) => show.seen[n]>memory.heard).length : 0, news = notes.length-fresh
    const from = bar => measures[Math.max(0,bar)].time-.05
    // Episodes that you checked off somewhere in the middle are no end of a song.
    if (news && fresh && fresh<=40 && notes.slice(news).every(({n}) => show.seen[n]>memory.heard)) {
      return {time:from(Math.min(notes[news].bar-2,measures.length-5)),
        name:fresh===1 ? t('Nur den neuen Ton hören','Only the new note') : t(`Nur die ${fresh} neuen Töne hören`,`Only the ${fresh} new notes`)}
    }
    const {many} = words(show)
    return end>45 && {time:from(measures.length-9), name:t(`Nur die letzten ${many} hören`,`Only the latest ${many.toLowerCase()}`)}
  }

  finish() {
    const {song,show,panelBox:box} = this, count = song.notes.length, {status,next} = tracker(show), {many} = words(show), newest = status==='done'
    this.playing = false
    this.rest = this.shown
    this.quiet()
    box.className = 'panel end'
    box.innerHTML = song.done ? `<h2>${t('Das Lied ist fertig','The song is finished')}</h2>
      <p>${count===1 ? t('Ein einziger Ton, und er sitzt.','A single note, and it hits home.') : t(`Alle ${count} ${many} sind drin.`,`All ${count} ${many.toLowerCase()} are in it.`)}</p>
      <button class="less">${t('Noch einmal hören','Play it again')}</button>` :
      `<h2>${newest ? t('Du bist auf dem neuesten Stand','You are up to date') : t('Hier bist du','You are here')}</h2>
      <p>${!newest ? label(show,next) : isManga(show) ? t('Das nächste Kapitel','The next chapter') : t('Die nächste Folge','The next episode')} ${t('bringt den nächsten Ton.','brings the next note.')}<br>
        ${t('Wie er klingt, liegt an deiner Bewertung:','How it sounds depends on your rating:')}</p>
      <div class="rate">${[[5,t('Schwach','Weak')],[8,t('Gut','Good')],[10,t('Großartig','Great')]].map(([score,word]) =>
        `<button data-score="${score}" aria-pressed="false"><b>${score}</b>${word}</button>`).join('')}</div>`
    const again = $('.less',box)
    if (again) again.onclick = () => this.play(0)
    for (const button of $$('[data-score]',box)) button.onclick = () => this.taste(Number(button.dataset.score))
    this.become('end')
  }

  // Trying out what the next episode sounds like: the open chord finally comes home.
  async taste(score) {
    const {song,look} = this, {style} = song, {chord,pitch,star} = answer(song,score), level = star ? 3 : 2
    this.wake()
    const band = await this.load(), tick = 60/style.bpm/12, start = Math.max(band.hush(),context.currentTime+.03)
    const bar = {at:0, chord, level, verse:0, slot:0, part:'A', count:1, fill:true, last:true, next:0, before:2}
    const events = accompany({...song, measures:[{at:0,time:0,pace:tick}], when:at => at*tick},bar)
    for (const [voice,shift,force] of style.lead[level]) events.push({voice, time:0, pitch:pitch+shift, length:style.bar*tick*.95, force:force*(star ? 1 : .85)})
    for (const event of events) band.hit(event,start+event.time)
    this.extra = {pitch, star, time:this.rest, length:.5/style.speed, born:performance.now()}
    for (const button of $$('[data-score]',this.panelBox)) button.setAttribute('aria-pressed',Number(button.dataset.score)===score)
    this.scene?.hit({pitch,star},1.2)
    this.roll()
  }

  // --- Playing ---

  // The instruments of the song. They set up when the window has landed.
  bring(context) {
    return Band.load(context,this.song.style,{ready:this.landed})
  }
  // Whoever wants to hear something does not wait for the window.
  load(now = true) {
    if (now) this.land()
    return this.loading ??= this.bring(sound()).then(band => {
      if (this.gone) band.close()
      return this.band = band
    },error => {
      this.loading = null
      throw error
    })
  }
  wake() {
    session('playback')
    context.resume()
  }

  toggle() {
    // As long as the instruments are on their way, a second press changes nothing.
    if (this.waiting) return
    if (this.state==='rest') this.game.go()
    else if (this.playing) this.pause()
    else if (this.state!=='choose' && this.state!=='score') this.play()
  }

  // The answer says whether the song is running now.
  async play(from = this.position>=this.song.end ? 0 : this.position, state = 'play') {
    this.goal = from
    if (this.playing) return
    this.wake()
    this.playing = this.waiting = true
    this.goes = false
    const wait = setTimeout(() => this.root.classList.add('waiting'),250)
    try {
      await this.load()
    } catch {
      this.playing = false
      this.intro()
      $('p',this.panelBox).textContent = t('Dieses Lied braucht beim ersten Mal Internet. Tippe dann noch einmal auf Abspielen.','This song needs the internet the first time. Then press play again.')
      return
    } finally {
      clearTimeout(wait)
      this.waiting = false
      this.root.classList.remove('waiting')
    }
    // Meanwhile you may have left, or chosen another place.
    if (!this.playing) return
    this.place(this.goal)
    this.begin()
    this.become(state)
    this.stayAwake()
    return true
  }

  // Lets the band start at this place of the song.
  begin() {
    const {events,position,song} = this
    this.from = position
    this.steer()
    this.seen = begun(song.notes,position-.02)-1
    this.anchor = Math.max(this.band.hush(),context.currentTime+.08)-position
    this.next = events.findIndex(({time}) => time>=position-.02)
    if (this.next<0) this.next = events.length
    clearInterval(this.feeder)
    this.feeder = setInterval(() => this.feed(),90)
    this.feed()
    this.roll()
  }
  // The band always knows the next few bars. That is enough for everything in between.
  feed() {
    const {events,band,anchor} = this, until = context.currentTime-anchor+.4
    while (this.next<events.length && events[this.next].time<until) {
      const event = events[this.next++]
      if (event.lead && this.game.round) this.game.voice.lead(event,anchor+event.time)
      else band.hit(event,anchor+event.time)
    }
  }

  pause(state = 'pause') {
    if (!this.playing) return
    this.playing = false
    this.quiet()
    this.band?.hush(.12)
    if (this.state==='play') this.become(state)
    if (this.state==='game' && !this.gone) this.game.rest()
  }
  quiet() {
    clearInterval(this.feeder)
    this.awake?.release().catch(() => {})
    this.awake = null
  }
  // A tablet must not go dark in the middle of a song.
  async stayAwake() {
    const policy = document.permissionsPolicy ?? document.featurePolicy
    if (policy && !policy.allowsFeature('screen-wake-lock')) return
    const lock = await navigator.wakeLock?.request('screen').catch(() => null)
    if (this.playing) this.awake = lock
    else lock?.release()
  }

  // Goes to a place of the song. "jump" also starts it, if it has not been running yet.
  place(time) {
    Object.assign(this,{position:within(time,0,this.song.end),extra:null,speed:0})
    this.seen = begun(this.song.notes,this.position)-1
    this.praised = null
    for (const box of [this.favouriteBox,this.verseBox]) box.getAnimations().forEach(animation => animation.cancel())
  }
  jump(time) {
    if (this.state==='start' || this.state==='end') return this.play(time)
    this.place(time)
    if (this.state==='choose') this.game.offer()
    if (this.playing && this.band) this.begin()
    this.tell()
    this.paint()
  }
  // The arrow keys go from verse to verse.
  step(way) {
    const {song:{sections},position} = this, now = begun(sections,position+.3)-1
    // Back means the beginning of this verse, unless you are standing there already.
    const goal = way<0 && now>=0 && position-sections[now].time>2 ? now : now+way
    if (goal<sections.length) this.jump(goal<0 ? 0 : first(sections[goal]))
  }

  // --- The tape ---

  roll() {
    cancelAnimationFrame(this.frame)
    let before = 0, slow = 0, count = 0, sum = 0
    const step = now => {
      const passed = before ? now-before : 0
      before = now
      this.since = passed ? Math.min(.1,passed/1000) : 1/60
      if (passed && passed<200) {
        slow = Math.max(0,slow+(passed>26 ? 1 : -.5))
        sum += passed
        count++
      }
      if (slow>30 && !this.steady && this.scene) {
        this.ease(sum/count)
        slow = sum = count = 0
      }
      if (this.playing) this.travel(now)
      else if (this.speed) this.spin()
      if (this.paint() || this.playing || this.speed) this.frame = requestAnimationFrame(step)
    }
    this.frame = requestAnimationFrame(step)
  }

  // A weaker device gets a slightly coarser picture instead of a jerky one. If that does not help,
  // something else sets the pace, such as a tablet that saves its battery. Then the picture gets its
  // sharpness back. "passed" is how long one picture takes.
  ease(passed) {
    const {scene,slower} = this
    if (slower && passed>slower.passed*.85) {
      scene.sharp = slower.sharp
      this.steady = true
    } else if (scene.sharp>1) {
      this.slower = {passed,sharp:scene.sharp}
      scene.sharp = Math.max(1,scene.sharp-.5)
    } else this.steady = true
    scene.resize()
  }

  // The place in the song that you hear at a moment of the page. The clock of the sound moves in
  // little steps, so it only steers the clock of the page: so softly that the tape never trembles,
  // and faster when they are too far apart.
  heard(stamp) {
    return stamp/1000+this.drift-this.anchor
  }
  steer() {
    const drift = context.currentTime-(context.outputLatency || context.baseLatency || 0)-performance.now()/1000, off = drift-this.drift, away = Math.abs(off)
    this.drift = away<.1 ? this.drift+off*(away<.03 ? .012 : .08) : drift
  }

  travel(now) {
    const {song,scene,game} = this
    this.steer()
    this.position = Math.max(this.from,this.heard(now))
    if (game.round) game.travel()
    const count = begun(song.notes,this.position)
    if (count-1>this.seen) {
      if (!game.round) for (const note of song.notes.slice(Math.max(this.seen+1,count-3),count)) scene?.hit(note,note.force)
      this.seen = count-1
      this.tell()
    }
    const over = this.position-song.end
    if (over<0) return
    // It runs out and comes to rest where the next episode belongs. After a round you want to know
    // how it went, so the last chord rings on behind the result.
    const tail = Math.min(song.style.tail ?? 3.2,game.round ? 2.2 : 9), way = tail*.16
    this.shown = song.end+way*(1-Math.exp(-over/way))
    if (over<tail) return
    this.memory.finished()
    if (!game.round) return this.finish()
    this.playing = false
    this.rest = this.shown
    this.quiet()
    game.finish()
  }

  // Let go of the tape and it spins on for a little while.
  spin() {
    this.pull(this.position+this.speed*this.since)
    this.speed *= Math.exp(-this.since*4.4)
    if (Math.abs(this.speed)<.05) this.settle()
  }
  // The tape has stopped. Did it stop at its end, or does the song go on?
  settle() {
    this.speed = 0
    if (this.position>=this.song.end) {
      this.shown = this.song.end
      this.finish()
    } else if (this.goes) this.play()
  }

  // Draws one frame. The answer says whether something is still moving.
  paint() {
    const {song,scene,state,playing,position,extra,since,game} = this, {end} = song
    const bar = song.measures[Math.max(0,begun(song.measures,position)-1)]
    const want = {start:.86,end:.8,choose:.66,rest:.6,score:.95}[state] ?? [.62,.78,.92,1.12][bar.level]+(game.round ? game.round.times*.05-.05 : 0)
    this.light += (want-this.light)*(1-Math.exp(-since*3))
    // The words on the tape wait until the panel over them is gone.
    this.words += (!['start','choose','rest','score',this.clears].includes(state)-this.words)*(1-Math.exp(-since*9))
    let beat = 0, off = 0
    if (playing && position>=bar.time && position<end && !calm.matches) {
      const into = (position-bar.time)/bar.pace, pulse = at => Math.exp(-(at%bar.beat)*bar.pace*7)
      beat = pulse(into)*(into<bar.beat ? 1 : .5)
      off = pulse(into+bar.beat/2)*.6
    }
    // A note you try out moves the tape on by its own length.
    const run = extra ? Math.min(1,(performance.now()-extra.born)/900) : 1
    if (extra) this.shown = this.rest+extra.length*(1-(1-run)**2)*.86
    const over = position>=end && (playing || state==='end' || state==='score')
    scene?.draw(over ? this.shown : position,{light:this.light,beat,off,extra,words:this.words,...game.view(since,calm.matches)})
    // The page only has something to do when you can see a difference.
    const reached = Math.min(position,end), spot = Math.round(reached/this.full*this.wide*4)/4, time = clock(reached)+' / '+clock(end)
    if (spot!==this.spot) this.needle.style.transform = `translateX(${this.spot = spot}px)`
    if (time!==this.time) {
      this.timeBox.textContent = this.time = time
      this.overviewBox.setAttribute('aria-valuenow',Math.round(reached))
    }
    return run<1 || scene?.hits.length>0 || scene?.moving || game.moves
  }

  // Which episode is sounding right now?
  tell() {
    const {song,show,state} = this, note = song.notes[this.seen], arc = note && song.sections[note.verse].arc, name = arc ? titleOf(arc) : ''
    const sign = {play:'▶',game:'▶',end:'■',score:'■',hold:this.way<0 ? '◀' : '▶'}[state] ?? '‖'
    this.counterBox.innerHTML = osd(sign+' '+(note ? label(show,note.n) : this.playing ? 'Play' : 'Pause'))
    if (this.verseBox.textContent!==name) this.verseBox.textContent = name
    this.overviewBox.setAttribute('aria-valuetext',note ? (name && name+', ')+label(show,note.n) : t('Anfang','Beginning'))
    if (!note?.star || note===this.praised || !['play','game','hold'].includes(state)) return
    const ep = show.episodes[note.n-1], own = !ep.untitled && !/^(Folge|Episode) \d+$/.test(ep.title)
    this.praise(note,show.ratings.episodes[note.n],own ? titleOf(ep) : label(show,note.n))
  }
  // One of your favourites is sounding.
  praise(note, score, name) {
    this.praised = note
    this.favouriteBox.innerHTML = `<b>${scoreText(score)}</b>${escape(name)}`
    const still = calm.matches ? 'none' : 'translateY(6px)'
    this.favouriteBox.animate([{opacity:0,transform:still},{opacity:1,transform:'none',offset:.09},{opacity:1,transform:'none',offset:.78},{opacity:0,transform:'none'}],{duration:2900})
  }

  // --- The whole song at a glance: a block for every arc, and dots for all that is to come ---

  // How a part of the song is called
  called({arc, from}) {
    return arc ? titleOf(arc) : label(this.show,from)
  }
  // How many notes are still missing
  get left() {
    return this.show.episodes.length-this.song.notes.length
  }
  chart() {
    const {song,overviewBox,left} = this, {notes,end} = song, canvas = $('canvas',overviewBox), {clientWidth:width,clientHeight:height} = canvas
    // The rest is squeezed a little, otherwise a long series would leave no room for the song.
    this.full = end+Math.min(left*end/Math.max(1,notes.length),end*.6)
    this.wide = width
    this.needle = $('i',overviewBox)
    overviewBox.setAttribute('aria-valuemax',Math.round(end))
    if (!width) return
    const ratio = Math.min(devicePixelRatio || 1,2), pen = canvas.getContext('2d'), x = time => time/this.full*width
    canvas.width = width*ratio
    canvas.height = height*ratio
    pen.scale(ratio,ratio)
    this.blocks(pen,x,height)
    pen.globalAlpha = .3
    pen.fillStyle = '#fff'
    for (let at=x(end)+3; at<width-1; at+=6) pen.fillRect(at,height-3,3,3)
  }
  blocks(pen, x, height) {
    const {song:{sections,end},look} = this
    sections.forEach(({time,level},i) => {
      const from = x(i ? time : 0), wide = x(sections[i+1]?.time ?? end)-from, tall = height*[0,.34,.6,.94][level], gap = wide>4 ? 1.5 : wide>2 ? .75 : .3
      pen.fillStyle = level===3 ? look.star : look.note
      pen.globalAlpha = level===3 ? .95 : .62
      pen.fillRect(from,height-tall,Math.max(.6,wide-gap),tall)
    })
  }

  // Tap it to go to an arc, or slide along it.
  map() {
    const {overviewBox:box,song} = this, tip = $('output',box), last = first(song.notes.at(-1))
    let sliding = false
    const place = event => {
      const {left,width} = box.getBoundingClientRect()
      return within((event.clientX-left)/width,0,1)*this.full
    }
    const hint = time => {
      const section = time<=song.end && song.sections[Math.max(0,begun(song.sections,time+.01)-1)]
      tip.textContent = section ? this.called(section) : t('Noch leer','Still empty')
      tip.style.setProperty('--x',time/this.full)
      return section
    }
    box.addEventListener('pointerdown',event => {
      if (event.button>0) return
      sliding = true
      box.setPointerCapture(event.pointerId)
      const section = hint(place(event))
      // Behind the last arc everything is still empty: there you hear the last note.
      this.jump(!section ? last : section===song.sections[0] ? 0 : first(section))
    })
    box.addEventListener('pointermove',event => {
      const time = place(event)
      if (sliding || event.pointerType==='mouse') hint(time)
      if (sliding && Math.abs(time-this.position)>1) this.jump(Math.min(time,last))
    })
    for (const type of ['pointerup','pointercancel']) box.addEventListener(type,() => { sliding = false })
  }

  // --- Hands on the tape ---

  pull(time) {
    const {song,band} = this, to = within(time,0,song.end), before = this.seen, now = performance.now()
    this.position = to
    this.extra = null
    this.seen = begun(song.notes,to)-1
    if (to<=0 || to>=song.end) this.speed = 0
    if (before===this.seen) return
    this.way = Math.sign(this.seen-before)
    this.tell()
    // Every note that passes the playhead can be heard, but not all of them at once.
    const note = song.notes[this.way>0 ? this.seen : before]
    if (now-(this.plucked ?? 0)<55) return
    this.plucked = now
    this.scene?.hit(note,.8)
    const {level,style = song.style} = song.measures[note.bar]
    if (band) for (const [voice,shift,force] of style.lead[Math.max(1,level)]) {
      band.hit({voice, pitch:note.pitch+shift, length:.28, force:force*note.force, part:note.part},context.currentTime+.01)
    }
  }

  hands() {
    const {stageBox:stage} = this
    let last = null, trace = []
    // The spot you touch stays under your finger, near or far.
    const depth = y => this.scene.depth(y/stage.clientHeight)
    stage.addEventListener('pointerdown',event => {
      if (this.state==='game') return this.game.touch(event)
      if (!this.scene || event.button>0 || !event.isPrimary || !['play','pause','end'].includes(this.state) || !this.scene.holds(event.offsetY/stage.clientHeight)) return
      this.grab()
      last = event.offsetY
      trace = []
      stage.setPointerCapture(event.pointerId)
      this.way = 1
      this.become('hold')
      this.roll()
    })
    stage.addEventListener('pointermove',event => {
      if (last===null || !event.isPrimary) return
      const move = depth(last)-depth(event.offsetY)
      last = event.offsetY
      trace.push([event.timeStamp,move])
      if (trace.length>6) trace.shift()
      this.pull(this.position+move)
      // A finger may move more often than the screen shows a picture.
      this.roll()
    })
    for (const type of ['pointerup','pointercancel']) stage.addEventListener(type,event => {
      this.game.lift(event)
      if (last===null || !event.isPrimary) return
      last = null
      this.become('pause')
      // How fast your hand was in the last moments
      const [first,final] = [trace[0],trace.at(-1)], time = trace.length>1 && event.timeStamp-final[0]<80 ? (final[0]-first[0])/1000 : 0
      this.speed = time>.01 && !calm.matches ? within(trace.reduce((sum,[,move]) => sum+move,0)/time,-14,14) : 0
      if (Math.abs(this.speed)>.6) this.roll()
      else this.settle()
    })
  }
  grab() {
    const {root,memory} = this
    this.goes = this.playing || this.goes && this.speed!==0
    this.speed = 0
    this.pause()
    this.wake()
    this.load().catch(() => {})
    if (memory.pulled) return
    memory.pulled = true
    memory.learned()
    root.classList.add('knows')
  }
  // The wheel winds the tape wherever the mouse is.
  wheel() {
    this.root.addEventListener('wheel',event => {
      event.preventDefault()
      if (!this.scene || !['play','pause','end','hold'].includes(this.state)) return
      if (!this.speed) this.grab()
      if (this.state!=='pause') this.become('pause')
      this.speed = within(this.speed+event.deltaY*(event.deltaMode ? .5 : .03),-16,16)
      this.roll()
    },{passive:false})
  }

  // --- Keys ---

  // The answer says whether a key meant something here.
  key(event, down) {
    if (this.game.key(event,down)) return true
    if (!down) return false
    const way = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[event.key], onButton = event.composedPath()[0].matches?.('button')
    if (event.key==='Escape') return this.back()
    if (this.state==='game') return event.key===' '
    if (event.key===' ' && !onButton) this.toggle()
    else if (way && !this.game.round) this.step(way)
    else return false
    return true
  }
  // One step back: out of a round, then out of the game. Behind that lies the page.
  back() {
    const {state,game} = this
    if (state==='game') this.pause()
    else if (state==='rest') game.go()
    else if (state==='choose' || state==='score') game.leave()
    else return false
    return true
  }

  // --- The end ---

  // The sound goes first, the picture stays until the window is closed.
  silence() {
    this.gone = true
    this.pause()
    this.sizes?.disconnect()
    cancelAnimationFrame(this.frame)
    this.band?.close()
    sleep = setTimeout(() => {
      context.suspend()
      session('ambient')
    },300)
  }
  destroy() {
    this.scene?.destroy()
  }
}
