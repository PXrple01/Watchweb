// The page with the song of the year: your titles play their best verses, one after the other. You
// can pull the tape and play along. The player of the songs does all the work, see
// soundtrack/player.js, and the tape itself is drawn by the edition, see road.js.
import { $, $$, t, titleOf, escape } from '../ui.js'
import { memoryOf } from '../song.js'
import { Player, begun } from '../soundtrack/player.js'
import { clock, joinShape } from '../soundtrack/game.js'
import { Bands } from '../soundtrack/band.js'
import { composeYear } from '../soundtrack/year.js'
import { Road } from './road.js'
import { trim, crop, paper } from './ink.js'
import { place, whole } from './words.js'

// What an edition may dress in its style sheet, with ::part(...). The later ones win.
const parts = [['.panel','panel'],['.panel:not(.start)','panel board'],['.counter','title'],['h2','title heading'],['p,.time,.ways span,.points span,.times span','text'],['.big,.next','key'],['.join,.next~.next','key quiet'],['.less','less'],
  ['.levels button','level'],['.play,.halt','round'],['kbd','cap'],[':is(.points,.times,.sums) b','number'],['output','hint'],['button span','']]
const load = async src => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

class YearPlayer extends Player {
  // The camera already looks down while you choose, then there is more room for the words.
  get leans() { return ['choose','score'] }
  // At the end the last note makes room for the words as well.
  get clears() { return 'end' }
  // Nothing is missing at the end of a year, and the wheel turns the pages here.
  get left() { return 0 }
  wheel() {}
  called({title}) { return title.name }
  bring(context) { return Bands.load(context,this.song.styles) }

  // The tape does not wait for its pictures.
  async raise() {
    if (this.skin.font) await document.fonts.load(this.skin.font).catch(() => {})
    if (this.gone) return
    const {song,skin,stageBox,pictures,zoom} = this, [blank] = paper(4,4), titles = song.sections.map(({title},i) => ({...title,rank:song.sections.length-i,thing:blank,picture:blank}))
    this.scene = Object.assign(new Road(stageBox,skin,song,titles),{zoom})
    titles.forEach(async (title,i) => {
      const [thing,picture,focus] = pictures(title), [object,wide] = await Promise.all([thing,picture].map(src => load(src).catch(() => blank)))
      if (this.gone) return
      Object.assign(title,{thing:trim(object),picture:crop(wide,960,540,focus/100)})
      skin.develop?.(title,i)
      this.scene.stale = true
      this.paint()
    })
  }

  intro() {
    const box = this.panelBox
    box.className = 'panel start'
    box.innerHTML = `<p></p><div class="ways"><button class="big">${this.shape('play')}<span>${t('Abspielen','Play')}</span></button><button class="join">${joinShape}<span>${t('Mitspielen','Play along')}</span></button></div>`
    $('.big',box).onclick = () => this.toggle()
    $('.join',box).onclick = () => this.game.offer()
    this.become('start')
  }
  finish() {
    const {song:{notes,end,sections},facts:{year},panelBox:box} = this, count = whole(notes.length)
    this.playing = false
    this.rest = this.shown
    this.quiet()
    box.className = 'panel end'
    box.innerHTML = `<h2>${t(`Das war dein ${year}`,`That was your ${year}`)}</h2>
      <p>${sections.every(({title}) => title.manga) ? t(`${count} Kapitel in ${clock(end)} Minuten.`,`${count} chapters in ${clock(end)} minutes.`) : t(`${count} Folgen in ${clock(end)} Minuten.`,`${count} episodes in ${clock(end)} minutes.`)}
        ${t(`Die nächste Strophe schreibst du ${year+1}.`,`You will write the next verse in ${year+1}.`)}</p>
      <div class="ways">${[t('Weiter','Continue'),t('Noch einmal hören','Play it again'),t('Mitspielen','Play along')].map(name => `<button class="next">${name}</button>`).join('')}</div>`
    const [on,again,join] = $$('button',box)
    on.onclick = () => this.hooks.next()
    again.onclick = () => this.play(0)
    join.onclick = () => this.game.offer()
    this.become('end')
  }
  become(state) {
    super.become(state)
    // While the song plays there are more buttons beside the overview.
    if (this.wide && this.overviewBox.clientWidth!==this.wide) this.chart()
    for (const [selector,part] of parts) for (const el of $$(selector,this.root)) el.setAttribute('part',part)
    this.fit()
    this.hooks.state(state)
  }
  play(...args) {
    this.hooks.loud()
    return super.play(...args)
  }

  // Until the song begins, and at its end, the title of the year stands in the middle.
  paint() {
    const {song:{sections,end},state,position,scene} = this, last = sections.length-1, wait = state==='start' || state==='choose' && !position
    const act = wait || position>=end ? last : Math.max(0,begun(sections,position+.01)-1)
    if (act!==this.act) {
      const first = this.act===undefined
      this.act = act
      if (!first) scene?.turn(act,this.calm())
      this.tell()
    }
    return super.paint()
  }
  // Who is playing, and which episode sounds right now
  entry({part, n}) {
    this.entries ??= this.song.sections.map(({title}) => new Map(title.episodes.map(ep => [ep.n,{...ep,manga:title.manga,name:title.name}])))
    return this.entries[part].get(n)
  }
  tell() {
    const {song:{sections,notes},state,act = sections.length-1} = this, {title,arc} = sections[act], note = notes[this.seen], now = note?.part===act ? this.entry(note) : null
    const line = [arc && titleOf(arc),now && place(now)].filter(Boolean).join(', ')
    if (this.counterBox.textContent!==title.name) {
      this.counterBox.textContent = title.name
      this.fit()
    }
    if (this.verseBox.textContent!==line) this.verseBox.textContent = line
    this.overviewBox.setAttribute('aria-valuetext',[title.name,line].filter(Boolean).join(', '))
    if (now?.score && note.star && note!==this.praised && ['play','game','hold'].includes(state)) this.praise(note,now.score,now.untitled ? place(now) : titleOf(now))
  }

  // In an upright window your favourite takes the place of the episode for a moment.
  praise(...args) {
    super.praise(...args)
    if (this.root.clientWidth<=this.root.clientHeight*6/7) this.verseBox.animate([{opacity:1},{opacity:0,offset:.05},{opacity:0,offset:.86},{opacity:1}],{duration:2900})
  }

  // A long word never breaks in the middle, no name needs more than three lines, and in an upright
  // window the words never reach the picture: the name becomes smaller instead. That has to be
  // important, because the style sheet of the edition comes from outside and is stronger.
  fit() {
    const box = this.counterBox, corner = box.parentNode
    box.style.removeProperty('font-size')
    const room = parseFloat(getComputedStyle(corner).maxHeight) || Infinity
    for (let i=0; i<9; i++) {
      const {fontSize,lineHeight} = getComputedStyle(box), {clientWidth,scrollWidth,clientHeight} = box, share = Math.min(clientWidth/scrollWidth,clientHeight>parseFloat(lineHeight)*3.5 || corner.scrollHeight>room+1 ? .9 : 1)
      if (!(share<1)) return
      box.style.setProperty('font-size',Math.floor(parseFloat(fontSize)*share*10)/10+'px','important')
    }
  }
  chart() {
    super.chart()
    this.fit()
  }

  // At a glance you see the tune itself, in the colour of every title.
  blocks(pen, x, height) {
    const {song:{notes},look:{inks,star},scene} = this
    if (!scene) return
    for (const note of notes) {
      const from = x(note.time), tall = height*(.24+.76*Math.max(0,Math.min(1,scene.high(note))))
      pen.fillStyle = note.star ? star : inks[note.part%inks.length]
      pen.fillRect(from,height-tall,Math.max(1.5,x(note.time+note.last)-from-1),tall)
    }
  }

  // The arrows turn the pages here, only on the overview they go from title to title. In the
  // middle of a game nobody wants to lose the page.
  key(event, down) {
    const target = event.composedPath()[0], way = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[event.key], {state} = this
    if (this.game.key(event,down)) return true
    if (!down) return false
    if (event.key==='Escape') return this.back()
    if (['game','rest','score'].includes(state) && (way || event.key.startsWith('Page'))) return true
    if (state==='game') return event.key===' '
    if (event.key===' ' && !target.matches?.('button')) this.toggle()
    else if (way && target===this.overviewBox) this.step(way)
    else return false
    return true
  }
}

// "pictures" finds the pictures of a title, "zoom" is how large the stage is shown, and "hooks"
// tell the recap what is going on here.
export function openTape(host, {facts, skin, sheet, pictures, zoom, calm, hooks}) {
  const root = host.attachShadow({mode:'open'}), main = document.createElement('main')
  main.tabIndex = -1
  root.append(sheet,main)
  const player = new YearPlayer(main,null,{name:'',look:skin.look,memory:memoryOf('year'+facts.year),song:composeYear(facts),facts,skin,pictures,zoom,calm,hooks})
  const hidden = () => { if (document.hidden) player.pause() }
  document.addEventListener('visibilitychange',hidden)
  player.dress()
  document.fonts.ready.then(() => player.fit())
  return {
    player,
    key:(event, down) => player.key(event,down),
    back:() => player.back(),
    hush:() => player.pause(),
    // The sound goes first. The picture is still needed until the next page has arrived.
    stop() {
      document.removeEventListener('visibilitychange',hidden)
      player.silence()
      setTimeout(() => player.destroy(),1500)
    }
  }
}
