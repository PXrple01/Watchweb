// The tape of the year, drawn the way an edition wants it. This file knows where everything lies:
// the tape that runs towards you, the notes on it, the tracks for playing along, and the titles
// that stand on the horizon like a band. What all of it looks like is written in the editions,
// they call it a "skin". For the player it does the same job as soundtrack/scene.js.
import { lanes, within } from '../soundtrack/rules.js'
import { blend } from './ink.js'

const mix = (a, b, k) => a+(b-a)*k
const soft = k => k*k*(3-2*k)
// Where the middle of a track lies on the tape
export const middle = lane => -.66+lane*.44
// The first place in a sorted list that is not before "time"
function reach(list, time) {
  let low = 0, high = list.length
  while (low<high) {
    const half = low+high>>1
    if (list[half].time<time) low = half+1
    else high = half
  }
  return low
}

// Shares of the window: where the tape begins, the horizon behind it, the line on which the notes
// are due, half the width of the tape (in widths, but not more than so many heights) and its
// middle. The second row is for playing along, there the camera looks down a little.
const usual = {
  wide:[[.5,.44,.745,.31,.44,.5],[.4,.33,.83,.31,.46,.5]],
  tall:[[.46,.42,.74,.43,.44,.5],[.4,.36,.82,.43,.46,.5]]
}

// Where a place of the tape is on the screen. "x" goes across the tape, from -1 at its left edge
// to 1 at the right one. "d" is how far away something is from the line on which the notes are
// due, in half widths of the tape. Whatever has passed the line is negative.
class View {
  constructor(W, H, tilt, skin) {
    const tall = W/H<=6/7, [listen,game] = skin[tall ? 'tall' : 'wide'] ?? usual[tall ? 'tall' : 'wide']
    const [cut,line,low,wide,high,centre] = listen.map((value,i) => mix(value,game[i],tilt))
    Object.assign(this,{W,H,tall,tilt,cut:cut*H,line:line*H,low:low*H,half:Math.min(W*wide,H*high),middle:centre*W,focus:H*(tall ? .82 : .98),bend:skin.bend,lie:skin.lie})
    this.rise = (this.low-this.line)/this.half
    this.front = this.focus/this.half
    this.far = this.focus*this.rise/(this.cut-this.line)-this.front
    this.near = this.focus*this.rise/(H*1.02-this.line)-this.front
    // A tape that does not run straight ahead says itself where it lies.
    if (this.lie) Object.assign(this,this.lie.ends(this))
    this.curved = !!(this.bend || this.lie)
  }
  // The place on the screen and how many pixels half a tape is wide there
  at(x, d, up = 0) {
    if (this.lie) {
      const [X,Y,s] = this.lie.at(this,x,d)
      return [X,Y-up*s,s]
    }
    const s = this.focus/(this.front+d)
    return [this.middle+(this.bend ? x+this.bend(d,this) : x)*s,this.line+(this.rise-up)*s,s]
  }
  // How far away the tape is at this height. If it turns back, only its part up to there counts.
  seek(y) {
    if (!this.lie) return this.focus*this.rise/(Math.max(y,this.cut+1)-this.line)-this.front
    let low = this.near, high = this.back ?? this.far
    for (let i=0; i<18; i++) {
      const half = (low+high)/2
      if (this.at(0,half)[1]>y) low = half
      else high = half
    }
    return low
  }
  // Things far away are still in the haze.
  fog(d) {
    return within((this.far-d)/(this.far*.28),0,1)
  }

  // Something of this shape hangs on the horizon, and the titles stand in front of it in a row. The
  // upright window keeps the space above it for words, and "more" if there is something else. In
  // all others the words stand beside it, so it must not become too wide.
  show(shape, share = .58, more = 0) {
    const {W,cut,tall,tilt,middle:x} = this, u = tall ? W*.0062 : cut*.01, row = tall ? W*.215 : cut*.34
    const high = tall ? Math.min(W*.56/shape,cut*.3,cut-row-more-mix(W<560 ? 262 : 236,W<560 ? 160 : 198,tilt)) : Math.min(cut*share,W*.36/shape), [near,far] = tall ? [33*u,61*u] : [44*u,74*u]
    return {x, u, high, wide:high*shape, top:cut-row-high,
      spots:[[x,cut-1.5*u,29*u],[x+near,cut-3.5*u,23*u],[x-near,cut-3.5*u,23*u],[x+far,cut-5*u,23*u],[x-far,cut-5*u,23*u]]}
  }

  // --- Plain shapes on the screen ---

  box(color, x, y, wide, tall, round = 0) {
    this.pen.fillStyle = color
    this.pen.beginPath()
    this.pen.roundRect(x,y,wide,tall,round)
    this.pen.fill()
  }
  ball(color, x, y, wide, tall = wide) {
    this.pen.fillStyle = color
    this.pen.beginPath()
    this.pen.ellipse(x,y,Math.max(0,wide),Math.max(0,tall),0,0,7)
    this.pen.fill()
  }
  shape(color, points) {
    this.pen.fillStyle = color
    this.pen.beginPath()
    for (const [x,y] of points) this.pen.lineTo(x,y)
    this.pen.closePath()
    this.pen.fill()
  }

  // --- Shapes that lie on the tape. "up" lifts them off it. ---

  add(x0, x1, d0, d1, up = 0) {
    const {pen} = this, from = Math.max(d0,this.near), to = Math.min(d1,this.far), steps = this.curved ? Math.min(30,Math.max(1,Math.ceil((to-from)/.35))) : 1
    if (to<=from) return
    for (let i=0; i<=steps; i++) {
      const [X,Y] = this.at(x0,mix(from,to,i/steps),up)
      if (i) pen.lineTo(X,Y)
      else pen.moveTo(X,Y)
    }
    for (let i=steps; i>=0; i--) {
      const [X,Y] = this.at(x1,mix(from,to,i/steps),up)
      pen.lineTo(X,Y)
    }
    pen.closePath()
  }
  strip(x0, x1, d0, d1, up) {
    this.pen.beginPath()
    this.add(x0,x1,d0,d1,up)
  }
  fill(color, x0, x1, d0, d1, up) {
    this.strip(x0,x1,d0,d1,up)
    this.pen.fillStyle = color
    this.pen.fill()
  }
  // A round thing. The answer is where it is and how wide and high it looks.
  disc(x, d, r, up = 0) {
    const [X,Y,s] = this.at(x,d,up), tall = this.lie ? r*s*this.lie.flat : Math.abs(this.at(x,Math.max(this.near,d-r),up)[1]-this.at(x,d+r,up)[1])/2
    this.pen.beginPath()
    this.pen.ellipse(X,Y,r*s,tall,0,0,7)
    return [X,Y,r*s,tall]
  }
  // A block with a face and a front. Strokes with round corners take the edge off it.
  slab(x0, x1, d0, d1, up, face, side, round = .02) {
    const {pen} = this, from = Math.max(d0,this.near), [,,s] = this.at(0,from), corner = round*s*2
    Object.assign(pen,{lineJoin:'round',lineWidth:corner,fillStyle:side,strokeStyle:side})
    pen.beginPath()
    for (const [x,high,i] of [[x0+round,up,0],[x1-round,up,1],[x1-round,round,2],[x0+round,round,3]]) {
      const [X,Y] = this.at(x,from+round,high)
      if (i) pen.lineTo(X,Y)
      else pen.moveTo(X,Y)
    }
    pen.closePath()
    pen.fill()
    pen.stroke()
    this.strip(x0+round,x1-round,from+round,d1-round,up)
    pen.fillStyle = pen.strokeStyle = face
    pen.fill()
    pen.stroke()
  }
  // Everything that repeats on the tape, from far to near. "k" counts from the beginning.
  rows(step, draw, from = this.near, to = this.far) {
    for (let k=Math.floor((this.run+to)/step); k>=Math.ceil((this.run+from)/step); k--) draw(k*step-this.run,k)
  }
  // Lays a picture on the tape, its lower edge towards you. Every row of the screen gets its own
  // thin slice of it, that is how flat things look right from up here.
  print(image, x0, x1, d0, d1, [left,top,wide,tall] = [0,0,image.width,image.height]) {
    const to = Math.min(d1,this.far), from = Math.max(d0,this.near)
    if (to<=from) return
    const {pen} = this, start = this.at(0,to)[1], end = Math.min(this.H,this.at(0,from)[1]), step = Math.max(1.5,(end-start)/170)
    // Every row leans the way the tape does there. Otherwise bends would have steps.
    let a = this.seek(start), upper = this.at((x0+x1)/2,a)
    for (let y=start; y<end; y+=step) {
      const b = this.seek(Math.min(end,y+step)), lower = this.at((x0+x1)/2,b), across = (x1-x0)*(upper[2]+lower[2])/2
      const row = within((d1-a)/(d1-d0),0,1)*tall, next = within((d1-b)/(d1-d0),0,1)*tall
      pen.save()
      pen.transform(1,0,(lower[0]-upper[0])/Math.max(.1,lower[1]-upper[1]),1,upper[0],y)
      pen.drawImage(image,left,top+Math.min(row,tall-1),wide,Math.max(1,next-row),-across/2,0,across,Math.min(step,end-y)+.7)
      pen.restore()
      a = b
      upper = lower
    }
  }
}

// What an edition can draw itself. "pen" draws, and "v" knows where every place of the tape is.
// Painted once, because it stands still:
//   back                            the room or the landscape
// Painted all the time, in this order:
//   behind, member                  what moves back there, and every title on the horizon
//   tape, line, lay                 the tape, its bar lines, and the names that lie on it
//   thread, note                    what joins the notes in sight, and every one of them
//   tracks, press, tail, pad, gem   everything for playing along
//   head, spark, front              where the notes are due, a hit, and what hangs before it all
// "look" has the colours: one of the tape, five for the titles and four for the tracks. "spots"
// says where the titles stand, "wide" and "tall" where the tape lies in the two kinds of window.
// Whatever an edition leaves out looks like this.
const plain = {
  // One of the titles on the horizon. Its place is where it touches the ground.
  member(pen, v, {title:{thing},x,y,floor,size,squash,tilt}) {
    const scale = size/Math.max(thing.width,thing.height), near = Math.max(.3,1-(floor-y)/size)
    if (this.look.shade) v.ball(this.look.shade,x,floor,thing.width*scale*.42*near,size*.05*near)
    pen.save()
    pen.translate(x,y)
    pen.rotate(tilt)
    pen.scale(scale*(2-squash),scale*squash)
    pen.drawImage(thing,-thing.width/2,-thing.height)
    pen.restore()
  },
  tape(pen, v) {
    v.fill(this.look.tape,-1,1,v.near,v.far)
  },
  // The name of a title lies on the tape before its band begins.
  lay(pen, v, {image,wide,from,to}) {
    v.print(image,-wide/2,wide/2,from,to)
  },
  line(pen, v, {d,bar}) {
    v.fill(this.look.line ?? '#ffffff2e',-1,1,d-.012,d+(bar ? .026 : .008))
  },
  note(pen, v, {x,from,to,wide,ink,lit,gone,hot,soft}) {
    const face = gone ? blend(ink,this.look.tape,.66) : lit ? blend(ink,'#ffffff',.3+hot*.5) : soft ? blend(ink,this.look.tape,.3) : ink
    v.slab(x-wide,x+wide,from,to,gone ? .02 : .05,face,blend(face,'#000000',.45))
  },
  tracks(pen, v) {
    for (let i=1; i<lanes; i++) v.fill(this.look.line ?? '#ffffff2e',-.888+i*.44,-.872+i*.44,v.near,v.far)
  },
  // The track under your finger lights up.
  press(pen, v, lane, ink, much) {
    pen.globalAlpha *= much*.4
    v.fill(ink,middle(lane)-.21,middle(lane)+.21,-.2,3.4)
  },
  tail(pen, v, {x,from,to,ink,held,lost}) {
    v.fill(held ? blend(ink,'#ffffff',.45) : lost ? blend(ink,this.look.tape,.7) : ink,x-.045,x+.045,from,to)
  },
  pad(pen, v, {x,ink,much}) {
    const [,,wide] = v.disc(x,0,.19)
    Object.assign(pen,{fillStyle:ink,strokeStyle:ink,lineWidth:Math.max(2,wide*.09)})
    pen.stroke()
    pen.globalAlpha *= .12+.7*much
    pen.fill()
  },
  gem(pen, v, {x,d,ink,lost}) {
    const face = lost ? blend(ink,this.look.tape,.7) : ink
    v.slab(x-.17,x+.17,d-.11,d+.11,.07,face,blend(face,'#000000',.45))
  },
  head(pen, v) {
    pen.globalAlpha *= .75+.25*v.beat
    v.fill(this.look.head ?? '#fff',-1,1,-.008,.012)
  },
  spark(pen, v, {x,age,size,ink}) {
    const far = 1-(1-age)**3, [,,wide] = v.disc(x,0,size*(.3+.8*far))
    Object.assign(pen,{strokeStyle:ink,lineWidth:Math.max(1,wide*.16*(1-age))})
    pen.globalAlpha *= 1-age
    pen.stroke()
  }
}

export class Road {
  // "titles" are the ones of the year with their pictures, in the order in which they play.
  constructor(canvas, skin, song, titles) {
    const back = document.createElement('canvas'), look = {willReadFrequently:!!skin.reduce}
    back.className = 'ground'
    back.setAttribute('aria-hidden','true')
    canvas.before(back)
    Object.assign(this,{canvas,back,skin:{...plain,...skin},song,titles,pen:canvas.getContext('2d',look),ground:back.getContext('2d',look),
      hits:[],sharp:2,tilt:0,slip:0,pace:song.style.speed,act:titles.length-1,changed:-1e9})
    if (skin.grain) canvas.style.imageRendering = back.style.imageRendering = 'pixelated'
    // Every band has its own range, and every title uses the whole width of the tape.
    const ranges = song.sections.map((_,i) => {
      const pitches = song.notes.filter(note => note.part===i).map(({pitch}) => pitch), low = Math.min(...pitches), high = Math.max(...pitches), room = Math.max(9,high-low)
      return [(low+high-room)/2,room]
    })
    this.high = note => (note.pitch-ranges[note.part][0])/ranges[note.part][1]
    this.across = note => (this.high(note)-.5)*1.5
    this.longest = Math.max(1,...song.notes.map(({last}) => last))
    // What stands on the tape before a title begins
    this.signs = song.sections.map((section,i) => {
      const image = this.skin.sign?.(titles[i],i), first = song.notes.find(({part}) => part===i).time
      return image && {image,wide:Math.min(1.7,image.width/image.height*.52),middle:(section.time+first)/2}
    })
    // The last one is the title of the year. It stands in the middle until the song begins.
    this.cast = titles.map((title,i) => ({title,i,was:i===this.act ? 0 : i+1,spot:i===this.act ? 0 : i+1,born:-1e9}))
  }

  // --- Sizes ---

  // An edition with a "grain" wants large dots, as wide as it says.
  resize() {
    const {canvas,back,skin} = this, {clientWidth:W,clientHeight:H} = canvas, fine = skin.grain ? 1/skin.grain(W,H) : Math.min((devicePixelRatio || 1)*(this.zoom?.() ?? 1),this.sharp)
    if (!W || !H) return
    for (const paper of [canvas,back]) {
      paper.width = Math.round(W*fine)
      paper.height = Math.round(H*fine)
    }
    this.fine = canvas.width/W
    this.place = this.lay(this.tilt)
    this.stale = true
    // The words on the tape have to know where it begins.
    for (const [name,tilt] of [['--cut',0],['--low-cut',1]]) canvas.parentNode.style.setProperty(name,(this.lay(tilt).cut/H*100).toFixed(2))
  }
  lay(tilt) {
    return new View(this.canvas.clientWidth,this.canvas.clientHeight,tilt,this.skin)
  }
  // How long you see the notes coming, for the speed of a round, see rules.js
  get distance() {
    const {front,far} = this.lay(1)
    return {front,far:far+front}
  }
  holds(down) {
    return down*this.place.H>=this.place.cut
  }
  depth(down) {
    return this.place.seek(down*this.place.H)/this.pace
  }
  lane(across, down) {
    if (!this.holds(down)) return
    const {place:v} = this, d = v.lie ? 0 : v.seek(Math.min(down*v.H,v.H)), [X,,s] = v.at(0,d)
    return within(Math.floor(((across*v.W-X)/s+.88)/.44),0,lanes-1)
  }
  cap(lane) {
    const v = this.lay(1), [X,Y] = v.at(middle(lane),-.3)
    return [X/v.W,Y/v.H]
  }
  tempo(pace, now) {
    this.slip += now*(this.pace-pace)
    this.pace = pace
  }

  // --- What happens ---

  hit(note, strength = 1) {
    this.burst({x:this.across(note),part:note.part,star:note.star,size:(note.star ? .5 : .32)*(.6+.4*strength),ink:this.ink(note),note})
  }
  flash(lane, star, strength = 1) {
    this.burst({x:middle(lane),lane,part:this.act,star,size:(star ? .56 : .42)*strength,ink:star ? this.skin.look.star : this.skin.look.lanes[lane]})
  }
  burst(hit) {
    this.hits.push({...hit,born:performance.now(),seed:Math.random()})
    if (this.hits.length>16) this.hits.shift()
  }
  ink(note) {
    const {look} = this.skin
    return note.star ? look.star : look.inks[note.part%look.inks.length]
  }
  // The next title. It changes places with the one before.
  turn(act, still) {
    const one = this.cast[act], other = this.cast.find(({spot}) => !spot), now = still ? -1e9 : performance.now()
    this.skin.turn?.(act,this.act)
    Object.assign(this,{act,changed:now,stale:true})
    if (one===other) return
    Object.assign(other,{was:0,spot:one.spot,born:now})
    Object.assign(one,{was:one.spot,spot:0,born:now})
  }

  // --- Drawing ---

  // Where the titles stand. "spots" are places on the screen with a size, the first one is the
  // stage. Whoever changes places jumps, and whoever plays hops with the beat.
  members(v) {
    const spots = this.skin.spots?.(v), time = performance.now()
    this.jumps = false
    if (!spots) return []
    return this.cast.map(one => {
      const part = within((time-one.born)/760,0,1), k = soft(part), last = spots.at(-1), [a,b] = [spots[one.was] ?? last,spots[one.spot] ?? last], leap = Math.sin(part*Math.PI)
      if (part<1) this.jumps = true
      const on = one.spot ? (one.was ? 0 : 1-k) : one.was ? k : 1, bounce = (one.spot ? .32*(one.i%2 ? v.beat : v.off) : v.beat)*(1-leap), size = mix(a[2],b[2],k)
      const floor = mix(a[1],b[1],k)
      return {...one, x:mix(a[0],b[0],k), y:floor-leap*Math.max(a[2],b[2])*(one.spot ? .5 : .9)-bounce*size*.13, floor, size, on, squash:1+bounce*.05-leap*.03, tilt:leap*(b[0]-a[0]>0 ? .22 : -.22), leap}
    }).sort((a,b) => a.on-b.on)
  }

  draw(now, {light = 1, beat = 0, off = 0, words = 1, tune = 1, tracks = 0, tilt = 0, chart = {gems:[]}, taps = [], fuzz = 0} = {}) {
    if (!this.place) return
    if (tilt!==this.tilt) {
      this.tilt = tilt
      this.place = this.lay(tilt)
      this.stale = true
    }
    const {pen,skin,song,place:v,pace,look = skin.look} = this, time = performance.now()
    Object.assign(v,{pen,now,pace,run:now*pace+this.slip,beat,off,light,words,tune,tracks,taps,fuzz,act:this.act,titles:this.titles,end:song.end,since:time-this.changed,time:time/1000})
    if (this.stale) {
      const {ground,fine} = this
      this.stale = false
      ground.setTransform(fine,0,0,fine,0,0)
      ground.clearRect(0,0,v.W,v.H)
      v.pen = ground
      skin.back?.(ground,v)
      this.settle(ground)
      v.pen = pen
    }
    pen.setTransform(this.fine,0,0,this.fine,0,0)
    pen.globalAlpha = 1
    pen.clearRect(0,0,v.W,v.H)
    const paint = (alpha, name, ...rest) => {
      if (alpha<.004 || !skin[name]) return
      pen.globalAlpha = alpha
      skin[name](pen,v,...rest)
      pen.globalAlpha = 1
    }
    paint(1,'behind')
    for (const one of this.members(v)) paint(1,'member',one)
    // Where the tape runs through an opening, nothing on it can be seen beside that.
    if (skin.within) {
      pen.save()
      pen.beginPath()
      skin.within(pen,v)
      pen.clip()
    }
    paint(1,'tape')

    // Only what is in sight is drawn, the far things first.
    const from = now+v.near/pace, to = now+v.far/pace, place = at => (at-now)*pace
    for (let i=Math.max(0,reach(song.measures,from)-1); song.measures[i]?.time<to; i++) {
      const bar = song.measures[i]
      for (let at=0; at<bar.length; at+=bar.beat) {
        const d = place(bar.time+at*bar.pace)
        if (d>v.near && d<v.far) paint(v.fog(d)*.9,'line',{d,bar:!at,fresh:!!bar.fresh,part:bar.part})
      }
    }
    const signs = () => this.signs.forEach((sign,part) => {
      if (!sign) return
      const {image,wide,middle:at} = sign, d = place(at), long = wide*image.height/image.width*(skin.long?.call ? skin.long(v) : skin.long ?? 1.9)/2
      if (d-long<v.far && d+long>v.near) paint(words*v.fog(d),'lay',{image,wide,part,from:d-long,to:d+long})
    })
    // Signs lie on the tape, below the notes. Whatever stands upright hides the notes behind it.
    if (!skin.stands) signs()
    if (tune>0) {
      const seen = []
      for (let i=reach(song.notes,from-this.longest); song.notes[i]?.time<to; i++) {
        const note = song.notes[i], past = now-note.time, d = place(note.time), end = Math.max(d+(skin.short ?? .16),place(note.time+note.last)-.07)
        if (end>v.near) seen.push({note, x:this.across(note), high:this.high(note), from:d, to:end, wide:note.star ? .125 : .1, ink:this.ink(note), star:note.star, soft:note.soft, part:note.part,
          lit:past>=0 && past<note.last, hot:past>=0 ? Math.exp(-past*6) : 0, gone:past>=note.last})
      }
      v.seen = seen
      paint(tune,'thread',seen)
      for (const note of seen.toReversed()) paint(tune*v.fog(note.from),'note',note)
    }
    if (tracks>0) {
      paint(tracks,'tracks')
      taps.forEach((much,lane) => paint(tracks*(much>.02),'press',lane,look.lanes[lane],much))
      const {gems} = chart, seen = []
      for (let i=reach(gems,from-5); gems[i]?.time<to; i++) {
        const {lane,time:due,hold,star,state,until = due} = gems[i], held = state==='held', begin = held ? Math.max(now,due) : state==='hit' ? until : due
        seen.push({x:middle(lane), lane, d:held ? 0 : place(due), from:place(begin), to:place(due+hold), ink:star ? look.star : look.lanes[lane], star, held, hit:state==='hit', lost:state==='missed', tail:hold && due+hold-begin>.05})
      }
      for (const gem of seen) if (gem.tail) paint(tracks*v.fog(gem.from),'tail',{...gem,lost:gem.lost || gem.hit})
      look.lanes.forEach((ink,lane) => paint(tracks,'pad',{x:middle(lane),lane,ink,much:taps[lane]}))
      for (const gem of seen.toReversed()) if (!gem.hit && gem.d>-.5) paint(tracks*v.fog(gem.d)*within((gem.d+.5)*5,0,1),'gem',gem)
    }
    if (skin.stands) signs()
    paint(1,'head')
    const life = hit => (time-hit.born)/(hit.star ? 900 : 460)
    this.hits = this.hits.filter(hit => life(hit)<1)
    for (const hit of this.hits) paint(1,'spark',{...hit,age:life(hit)})
    if (skin.within) pen.restore()
    paint(1,'front')
    this.settle(pen)
    // Somebody is still in the air, or the edition itself is not finished with a change.
    this.moving = this.jumps || v.since<(skin.settles ?? 0) || !!skin.busy?.(v)
  }

  // Old machines had few colours. Here an edition goes over every dot of the finished picture.
  settle(pen) {
    const {skin,place} = this, {width,height} = pen.canvas
    if (!skin.reduce) return
    const image = pen.getImageData(0,0,width,height)
    skin.reduce(image.data,width,height,place,pen===this.ground)
    pen.putImageData(image,0,0)
  }

  destroy() {
    for (const paper of [this.canvas,this.back]) paper.width = paper.height = 0
  }
}
