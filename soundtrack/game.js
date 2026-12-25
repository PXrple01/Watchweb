// Playing along: the tape gets four tracks, and the tune only sounds as long as you hit its notes.
// The rules are in rules.js and the sound in voice.js, everything that lies on the tape is drawn in
// scene.js. The player of the song keeps the time, see player.js.
import { $, $$, t, titleOf, label, escape, locale } from '../ui.js'
import { chart, lanes, levels, Round, speed, within } from './rules.js'
import { Voice } from './voice.js'

const names = {easy:['Leicht','Easy'], medium:['Mittel','Medium'], hard:['Schwer','Hard']}
// Both hands stay where they rest on a keyboard. The arrows work as well.
const fingers = {KeyD:0, KeyF:1, KeyJ:2, KeyK:3, ArrowLeft:0, ArrowDown:1, ArrowUp:2, ArrowRight:3}
const caps = ['D','F','J','K']
export const clock = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
const number = value => Math.round(value).toLocaleString(locale())
const percent = share => Math.floor(share*100+.001)+t(' %','%')
const star = 'M12 2.4l2.95 6 6.6.95-4.8 4.65 1.15 6.6L12 17.5l-5.9 3.1 1.15-6.6-4.8-4.65 6.6-.95z'
const stars = count => `<span class="stars" role="img" aria-label="${count} ${t('von 5 Sternen','of 5 stars')}">${[1,2,3,4,5].map(i => `<svg viewBox="0 0 24 24" class="${i<=count ? 'on' : ''}"><path d="${star}"/></svg>`).join('')}</span>`

export const joinShape = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 12.5v6M9.4 5.5v6M14.6 14.5v4M19.8 5.5v9"/></svg>'

export class Game {
  constructor(player) {
    Object.assign(this,{player,round:null,from:0,lag:player.memory.lag ?? 0,taps:new Array(lanes).fill(0),by:new Array(lanes).fill(null),sparked:new Array(lanes).fill(0),
      tune:1,tracks:0,tilt:0,mood:.8,fuzz:0,tick:0})
    player.root.insertAdjacentHTML('beforeend',`<div class="caps" aria-hidden="true">${caps.map(cap => `<kbd>${cap}</kbd>`).join('')}</div>
      <div class="points" aria-hidden="true"><b>0</b><span>${t('Punkte','points')}</span></div>
      <div class="times" aria-hidden="true"><b>×1</b><i></i><span></span></div>
      <button class="halt" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg></button>`)
    $('.halt',player.root).onclick = () => player.pause()
    this.capsBox = $('.caps',player.root)
    this.pointsBox = $('.points b',player.root)
    this.timesBox = $('.times',player.root)
  }

  // --- Choosing ---

  // Where a round begins: with the whole song, or with an arc of it
  part() {
    const {song,show} = this.player, section = song.sections.find(({time}) => time===this.from)
    return section ? t('Ab ','From ')+(section.arc ? titleOf(section.arc) : label(show,section.from)) : t('Das ganze Lied','The whole song')
  }

  // You begin with the arc in which the tape stands.
  offer() {
    const {player} = this, {song,position,state} = player, {sections,end} = song
    if (!['choose','rest'].includes(state)) this.back = state==='pause' || state==='play' ? 'pause' : 'start'
    player.pause()
    const section = position<end && sections.findLast(({time}) => time<=position+.02)
    this.from = !section || section===sections[0] ? 0 : section.time
    const box = player.panelBox, best = player.memory.best ?? {}
    box.className = 'panel choose'
    box.innerHTML = `<h2>${t('Mitspielen','Play along')}</h2>
      <p>${player.root.classList.contains('typed') || matchMedia('(any-hover:hover)').matches ?
        t('Drück die Taste, sobald der Ton in seinem Rahmen liegt:','Press the key as soon as the note lies in its frame:')+' '+caps.map(cap => `<kbd>${cap}</kbd>`).join(' ') :
        t('Tipp auf die Spur, sobald der Ton in seinem Rahmen liegt.','Tap the track as soon as the note lies in its frame.')}<br>
        ${t('Lange Töne hältst du, goldene zählen doppelt.','Hold the long notes. Golden ones count twice.')}</p>
      <div class="levels">${Object.keys(levels).map(level => {
        const count = chart(song,level,this.from).gems.length
        return `<button data-level="${level}"><b>${t(...names[level])}</b>${number(count)} ${count===1 ? t('Ton','note') : t('Töne','notes')}${best[level] ? stars(best[level].stars) : ''}</button>`
      }).join('')}</div>
      <div class="ways"><span>${escape(this.part())}, ${clock(end-this.from)}${!this.from && sections.length>1 ? t('. Unten kannst du eine spätere Stelle wählen.','. You can pick a later place below.') : ''}</span>
        ${this.from ? `<button class="less whole">${t('Ganzes Lied','Whole song')}</button>` : ''}<button class="less back">${t('Zurück','Back')}</button></div>`
    for (const button of $$('[data-level]',box)) button.onclick = () => this.start(button.dataset.level)
    if (this.from) $('.whole',box).onclick = () => player.jump(0)
    $('.back',box).onclick = () => this.leave()
    player.become('choose')
    $(`[data-level=${player.memory.level ?? 'easy'}]`,box).focus({preventScroll:true})
    player.roll()
  }

  // Back to the song, as if nothing had happened
  leave() {
    const {player} = this, {song,scene} = player
    this.round = null
    scene.tempo(song.style.speed,player.position)
    if (this.back==='pause' && player.position<song.end) player.become('pause')
    else {
      player.place(0)
      player.intro()
      $('.panel .big',player.root).focus({preventScroll:true})
    }
    player.roll()
  }

  // --- A round ---

  async start(level) {
    const {player} = this, {song,memory,panelBox} = player, {measures} = song
    if (player.waiting) return
    this.round = new Round(chart(song,level,this.from))
    Object.assign(this,{level,mood:.8,voice:new Voice(this.round.chart,player)})
    if (memory.level!==level) memory.chose(level)
    // Two bars to get ready
    const bar = measures.findIndex(({time}) => time>=this.from-.02)
    this.begin = this.from ? Math.max(0,measures[Math.max(0,bar-2)].time-.05) : 0
    for (const button of $$('[data-level]',panelBox)) button.ariaBusy = String(button.dataset.level===level)
    this.count()
    if (await player.play(this.begin,'game')) return this.hurry()
    this.round = null
    for (const button of $$('[data-level]',panelBox)) button.ariaBusy = null
  }

  // A wide window shows less of the tape, so there it may have to run more slowly.
  hurry() {
    const {scene,song,position} = this.player
    scene.tempo(speed(this.level,song.style.speed,scene.lay(1)),position)
  }

  // Somebody is at the door, or the tablet shows another page.
  rest() {
    const {player,voice} = this, box = player.panelBox
    this.drop()
    voice.rest()
    box.className = 'panel rest'
    box.innerHTML = `<h2>Pause</h2>
      <button class="big" aria-label="${t('Weiter','Continue')}">${player.shape('play')}</button>
      <div class="ways"><button class="less">${t('Von vorn','Start over')}</button><button class="less">${t('Aufhören','Stop')}</button></div>`
    const [again,stop] = $$('.less',box)
    $('.big',box).onclick = () => this.go()
    again.onclick = () => this.start(this.level)
    stop.onclick = () => this.stop()
    player.become('rest')
    $('.big',box).focus({preventScroll:true})
  }
  // You choose again, with the same beginning as before.
  stop() {
    this.round = null
    this.player.place(this.from)
    this.offer()
  }
  // It goes on a little before the place where you stopped. What you have played stays played.
  go() {
    const {player} = this
    player.play(Math.max(this.begin,Math.min(player.position,player.song.end)-2.6),'game')
  }

  // The song is over.
  finish() {
    const {player,round,level} = this, {memory,panelBox:box} = player, result = round.result(), {share,longest,points} = result, before = memory.best?.[level]
    this.drop()
    const record = !this.from && before && (share>before.share || share===before.share && points>before.points)
    if (!this.from && result.hits && (!before || record)) memory.played(level,{share,points,longest,stars:result.stars})
    if (Math.abs(this.lag-(memory.lag ?? 0))>.004) memory.tuned(this.lag)
    // Somebody who plays that well may want more.
    const next = result.stars>=4 && {easy:'medium',medium:'hard'}[level], again = [level,t('Noch einmal','Play again')]
    const ways = next ? [[next,t(`${names[next][0]} versuchen`,`Play on ${names[next][1]}`)],again] : [again]
    box.className = 'panel score'
    box.innerHTML = `${stars(result.stars)}
      <h2>${share===1 ? t('Kein Ton daneben!','Not a note missed!') : share>=.9 ? t('Stark gespielt','Great playing') : share>=.6 ? t('Gut gespielt','Well played') : t('Das wird noch','You are getting there')}</h2>
      <p class="sums">${[[percent(share),t('getroffen','hit')],[number(longest),t('am Stück','in a row')],[number(points),t('Punkte','points')]].map(([value,word]) => `<span><b>${value}</b>${word}</span>`).join('')}</p>
      ${record ? `<p class="record">${t('Dein neuer Rekord','Your new record')}</p>` : ''}
      ${this.from ? `<p class="part">${escape(this.part())}. ${t('Als Rekord zählt nur das ganze Lied.','Only the whole song counts as a record.')}</p>` : ''}
      <div class="ways">${ways.map(([level,name]) => `<button class="next" data-next="${level}">${name}</button>`).join('')}<button class="less">${t('Fertig','Done')}</button></div>`
    for (const button of $$('.next',box)) button.onclick = () => this.start(button.dataset.next)
    $('.less',box).onclick = () => this.leave()
    this.back = 'start'
    player.become('score')
    $('.next',box).focus({preventScroll:true})
  }

  // --- Fingers ---

  // A key goes down or up. The answer says whether it meant something here.
  key(event, down) {
    const lane = fingers[event.code]
    if (this.player.state!=='game' || lane===undefined) return false
    // Somebody has a keyboard after all.
    this.player.root.classList.add('typed')
    if (down && !event.repeat) this.press(lane,event.timeStamp,event.code)
    else if (!down) this.release(lane,event.timeStamp,event.code)
    return true
  }
  // Every finger belongs to the track above it, however far down it touches the glass.
  touch(event) {
    const {scene:{place:v},stageBox} = this.player, ratio = v.H/stageBox.clientHeight, y = event.offsetY*ratio
    if (event.button>0 || y<v.cut) return
    // The mouse may let go wherever it wants.
    if (event.pointerType==='mouse') this.player.stageBox.setPointerCapture(event.pointerId)
    const x = (event.offsetX*ratio-v.middle)/((Math.max(y,v.low)-v.line)/v.rise)
    this.press(within(Math.floor((x+.88)/.44),0,lanes-1),event.timeStamp,event.pointerId)
  }
  lift({pointerId, timeStamp}) {
    const lane = this.by.indexOf(pointerId)
    if (lane>=0) this.release(lane,timeStamp,pointerId)
  }
  drop() {
    this.by.fill(null)
    for (const lane of [...this.round.held.keys()]) this.round.release(lane,this.player.position)
  }

  press(lane, stamp, finger) {
    const {player,round} = this, {gem,late,exact,idle,near} = round.press(lane,player.heard(stamp)-this.lag)
    this.by[lane] = finger
    this.taps[lane] = 1
    // Nobody presses exactly when they think they do, every screen is a little late, and some
    // headphones even more. The game gets used to all of it.
    this.lag = within(this.lag+(gem ? late : near ?? 0)*.07,-.12,.2)
    if (gem) {
      player.scene.flash(lane,gem.star,exact ? 1.15 : .9)
      this.mood = Math.min(1,this.mood+(gem.star ? .1 : .05))
      this.voice.hit(gem.group)
    } else if (!idle) {
      this.mood = Math.max(0,this.mood-.04)
      player.band.knock()
    }
    this.count()
  }
  release(lane, stamp, finger) {
    if (this.by[lane]!==finger) return
    this.by[lane] = null
    const gem = this.round.release(lane,this.player.heard(stamp)-this.lag)
    if (gem) this.voice.leave(gem.group)
  }

  // --- The picture ---

  // Called for every frame of a round
  travel() {
    const {player,round} = this, {scene,position} = player, now = performance.now(), passed = (now-(this.before ?? now))/1000
    this.before = now
    // On a slow device a press takes longer to get here.
    for (const {group} of round.pass(position-this.lag,within(passed*1.5,.05,.6))) {
      this.mood = Math.max(0,this.mood-.11)
      this.voice.lose(group)
    }
    for (const [lane,{star}] of round.held) if (now-this.sparked[lane]>120) {
      this.sparked[lane] = now
      scene.flash(lane,star,.62)
    }
    // A long note earns points all the time. Nobody reads more than fifteen numbers per second.
    if (now-(this.counted ?? 0)>66) this.count()
  }
  count() {
    this.counted = performance.now()
    const {points,times,streak} = this.round, {pointsBox,timesBox} = this, text = number(points)
    if (pointsBox.textContent!==text) pointsBox.textContent = text
    if (this.shown===streak) return
    this.shown = streak
    $('b',timesBox).textContent = '×'+times
    timesBox.dataset.times = times
    timesBox.style.setProperty('--n',times===4 ? 10 : streak%10)
    $('span',timesBox).textContent = streak>=5 ? number(streak)+' '+t('am Stück','in a row') : ''
  }

  // What the picture has to know. A picture that is read badly is one that you play badly.
  view(since, calm) {
    const {player:{state},round,taps,by} = this, playing = state==='game', low = playing || state==='rest', ease = speed => 1-Math.exp(-since*speed)
    const tune = playing || ['choose','rest','score'].includes(state) ? 0 : 1, tracks = playing ? 1 : 0, fuzz = playing ? Math.max(0,.7-this.mood)/.7 : 0
    this.tune += (tune-this.tune)*ease(9)
    this.tracks += (tracks-this.tracks)*ease(playing ? 5 : 11)
    this.fuzz += (fuzz-this.fuzz)*ease(4)
    if (playing && !calm) this.tick += since
    for (let lane=0; lane<lanes; lane++) taps[lane] += ((by[lane]===null ? 0 : .72)-taps[lane])*ease(by[lane]===null ? 13 : 7)
    // The camera takes most of a second to look down.
    const {tilt} = this
    this.tilt = calm ? Number(low) : within(tilt+(low ? since : -since)/.8,0,1)
    this.moves = this.tilt!==tilt || Math.abs(tune-this.tune)+Math.abs(tracks-this.tracks)+Math.abs(fuzz-this.fuzz)>.02
    if (!this.moves) Object.assign(this,{tune,tracks,fuzz})
    return {tune:this.tune, tracks:this.tracks, tilt:this.tilt**2*(3-2*this.tilt), fuzz:this.fuzz, tick:this.tick, chart:round?.chart, taps}
  }

  // The window has a new size. The names of the keys lie right in front of the frames.
  align() {
    const {scene,stageBox} = this.player, v = scene.lay(1), ratio = stageBox.clientHeight/v.H, z = v.front-.24
    if (this.round) this.hurry()
    $$('kbd',this.capsBox).forEach((cap,lane) => {
      cap.style.translate = `${(v.middle+(-.66+lane*.44)*v.focus/z)*ratio}px ${(v.line+v.focus*v.rise/z)*ratio}px`
    })
  }
}
