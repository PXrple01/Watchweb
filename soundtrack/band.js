// The band. It reads a song from score.js, decides who plays what, and lets the browser play it.
// Every instrument is a row of recorded notes in one small file. The notes between them are
// made by playing a neighbour a little faster or slower.
import { dice } from './dice.js'
import { mix } from './mix.js'
import { part } from './files.js'

const near = (tone, around) => around-6+((tone-around+6)%12+12)%12

// What a style may ask for: a bass note, a chord that moves as little as possible, a beat.
function helper(events, song) {
  const last = new Map()
  return {
    bass:(c, around) => near(c.bass,around),
    fifth(c, around) {
      const low = near(c.bass,around), high = near(c.tones[2] ?? c.tones[1],around)
      return high===low ? low+7 : high
    },
    voicing(c, around, count) {
      // With four notes in the chord and three hands the bass takes care of the root.
      const tones = c.tones.length>count ? c.tones.slice(c.tones.length-count) : c.tones, key = around+'/'+count, before = last.get(key)
      let best = null, cost = Infinity
      for (let turn=0; turn<tones.length; turn++) for (const shift of [-12,0,12]) {
        const pitches = []
        for (let i=0; i<count; i++) {
          const tone = tones[(turn+i)%tones.length]
          pitches.push(i ? pitches[i-1]+(((tone-pitches[i-1])%12+12)%12 || 12) : near(tone,around-3)+shift)
        }
        const middle = pitches.reduce((a,b) => a+b,0)/count, way = before ? pitches.reduce((sum,pitch,i) => sum+Math.abs(pitch-before[i]),0) : 0
        const total = way+Math.abs(middle-around)*1.6
        if (total<cost) {
          cost = total
          best = pitches
        }
      }
      last.set(key,best)
      return best
    },
    add(voice, at, pitch, length, force) {
      if (!(force>0)) return
      // The first bar can have something before it, such as the swing of a rope.
      const from = Math.max(0,at), time = song.when(from)+Math.min(0,at)*song.measures[0].pace
      events.push({voice, time:Math.max(.02,time), pitch, length:song.when(from+length)-song.when(from), force})
    }
  }
}

// A single bar, for trying out the next episode.
export function accompany(song, bar) {
  const events = []
  song.style.band(bar,helper(events,song))
  return events
}

// Everything that sounds, in the order in which it sounds.
export function perform(song) {
  const events = [], hands = helper(events,song), roll = dice(song.id+' hands')
  for (const bar of song.measures) song.style.band(bar,hands)
  for (const [i,note] of song.notes.entries()) {
    const level = Math.max(1,song.measures[note.bar].level)
    for (const [voice,shift,force] of song.style.lead[level]) events.push({voice, time:note.time, pitch:note.pitch+shift, length:note.last*(note.soft ? .7 : .96), force:force*note.force, lead:true, note:i})
  }
  // Nobody plays like a machine, unless it is one.
  if (song.style.kit!=='bluelock') for (const event of events) {
    event.time = Math.max(0,event.time+(roll()-.5)*(event.lead ? .007 : .014))
    event.force *= 1+(roll()-.5)*.12
  }
  return events.sort((a,b) => a.time-b.time)
}

// The table says where each note lies in the recording.
const kits = new Map()
export function kit(name) {
  if (!kits.has(name)) {
    const get = async (file, read) => {
      const answer = await fetch(part(file))
      if (!answer.ok) throw new Error('Missing: '+file)
      return answer[read]()
    }
    const loading = Promise.all([get(name+'.json','json'),get(name+'.mp3','arrayBuffer')])
    kits.set(name,loading)
    // Somebody may be offline now and online later.
    loading.catch(() => kits.delete(name))
  }
  return kits.get(name)
}

// The recording that is nearest to a note, and how fast it has to run. Four half tones above its
// highest string an instrument is at its end: it plays the octave below, as a player would do.
export function pick({hit, notes}, pitch) {
  if (hit) return {row:notes[0],speed:1}
  while (pitch>notes.at(-1)[0]+4) pitch -= 12
  const row = notes.reduce((best,other) => Math.abs(other[0]-pitch)<Math.abs(best[0]-pitch) ? other : best)
  return {row,speed:2**((pitch-row[0])/12)}
}

// An empty room, made of noise that fades. High notes die sooner than deep ones.
function hall(context, seconds) {
  const rate = context.sampleRate, length = Math.floor(rate*seconds), buffer = context.createBuffer(2,length,rate), roll = dice('hall')
  for (let side=0; side<2; side++) {
    const data = buffer.getChannelData(side)
    let slow = 0
    for (let i=0; i<length; i++) {
      const t = i/length, open = .06+.62*(1-t)**3
      slow += ((roll()*2-1)-slow)*open
      data[i] = slow*Math.exp(-5.2*t)*Math.min(1,i/(rate*.004))/Math.sqrt(open)
    }
    for (const [at,force] of [[.011,.5],[.019,.42],[.031,.34],[.043,.26]]) data[Math.floor((at+side*.0037)*rate)] += force*4
  }
  return buffer
}

export class Band {
  constructor(context, style, table, sound) {
    const make = (value = 1) => {
      const node = context.createGain()
      node.gain.value = value
      return node
    }
    const press = settings => {
      const node = context.createDynamicsCompressor()
      for (const [name,value] of Object.entries(settings)) node[name].value = value
      return node
    }
    Object.assign(this,{context,style,table,sound,strips:new Map(),playing:new Set(),
      input:make(),pumped:make(),room:make(),echo:make(),out:make(style.gain)})
    // Where the first note really begins: every browser cuts the file a little differently.
    const head = sound.getChannelData(0).subarray(0,Math.floor(sound.sampleRate*.3))
    let peak = 0
    head.forEach((value,i) => { if (Math.abs(value)>Math.abs(head[peak])) peak = i })
    this.shift = peak/sound.sampleRate-.052
    const glue = press({threshold:-20,knee:14,ratio:2.4,attack:.012,release:.18}), stop = press({threshold:-3,knee:0,ratio:20,attack:.001,release:.08})
    this.pumped.connect(this.input)
    let end = this.input
    if (style.wow) {
      // The spring of a music box and an old tape: the pitch sways a little.
      const line = context.createDelay(.1), slow = context.createOscillator(), quick = context.createOscillator()
      line.delayTime.value = .02
      slow.frequency.value = .43
      quick.frequency.value = 3.1
      slow.connect(make(.0019)).connect(line.delayTime)
      quick.connect(make(.00018)).connect(line.delayTime)
      slow.start()
      quick.start()
      this.input.connect(line)
      end = line
      this.swing = [slow,quick]
    }
    const space = context.createConvolver()
    space.buffer = hall(context,style.room)
    this.room.connect(space).connect(make(.9)).connect(end===this.input ? glue : this.input)
    if (style.echo) {
      const line = context.createDelay(2), dull = context.createBiquadFilter()
      dull.type = 'lowpass'
      dull.frequency.value = 2600
      line.delayTime.value = style.echo*60/style.bpm/12
      this.echo.connect(line).connect(dull).connect(make(.34)).connect(line)
      dull.connect(this.input)
      dull.connect(this.room)
    }
    end.connect(glue).connect(this.out).connect(stop).connect(context.destination)
  }

  // Everything is fetched at once, the band only sets up when "ready" is over. Bands with the same
  // instruments share their recordings: "sounds" are those that are unpacked.
  static async load(context, style, {ready, sounds = new Map()} = {}) {
    const {kit:name} = style, [table,file] = await kit(name)
    // Decoding empties what it gets, so it gets a copy.
    if (!sounds.has(name)) sounds.set(name,context.decodeAudioData(file.slice(0)))
    const sound = await sounds.get(name)
    await ready
    return new Band(context,style,table,sound)
  }

  strip(name) {
    if (!this.strips.has(name)) {
      const {context} = this, voice = this.table[name], gain = context.createGain(), side = context.createStereoPanner()
      gain.gain.value = mix[this.style.kit][name]
      side.pan.value = voice.pan ?? 0
      gain.connect(side).connect(voice.pump ? this.pumped : this.input)
      for (const kind of ['room','echo']) if (voice[kind]) {
        const send = context.createGain()
        send.gain.value = voice[kind]
        side.connect(send).connect(this[kind])
      }
      this.strips.set(name,gain)
    }
    return this.strips.get(name)
  }

  // Plays one note. The answer is a way to take it back again, see game.js.
  hit({voice:name, pitch, length, force}, time) {
    const {context} = this, voice = this.table[name]
    if (context.currentTime-time>.08) return
    // "early" is how long before its beat a recording begins.
    const {row:[,at,lasts,boost,early],speed} = pick(voice,pitch), start = Math.max(context.currentTime,time-early/speed)
    const source = context.createBufferSource(), level = context.createGain(), free = voice.free ?? .08, whole = voice.hit || voice.ring
    source.buffer = this.sound
    source.playbackRate.value = speed
    level.gain.setValueAtTime(force*boost,start)
    if (!whole) level.gain.setTargetAtTime(0,time+length,free)
    source.connect(level).connect(this.strip(name))
    source.start(start,at+this.shift,whole ? lasts : Math.min(lasts,(length+free*6+early)*speed))
    this.playing.add(source)
    source.onended = () => {
      this.playing.delete(source)
      level.disconnect()
    }
    // Every kick pushes the chords aside for a moment.
    if (name==='kick' && this.style.pump) {
      const {gain} = this.pumped
      gain.setTargetAtTime(1-this.style.pump*Math.min(1,force),time,.006)
      gain.setTargetAtTime(1,time+.07,.085)
    }
    return () => {
      const now = context.currentTime
      if (start>now) return source.stop()
      level.gain.cancelScheduledValues(now)
      level.gain.setTargetAtTime(0,now,.022)
      source.stop(now+.15)
    }
  }

  // A finger beside the note: a dull knock on wood.
  knock() {
    const {context,out} = this, now = context.currentTime+.002, body = context.createOscillator(), level = context.createGain()
    body.frequency.setValueAtTime(170,now)
    body.frequency.exponentialRampToValueAtTime(62,now+.07)
    level.gain.setValueAtTime(0,now)
    level.gain.linearRampToValueAtTime(.3/this.style.gain,now+.004)
    level.gain.setTargetAtTime(0,now+.012,.022)
    body.connect(level).connect(out)
    body.start(now)
    body.stop(now+.16)
    body.onended = () => level.disconnect()
  }

  // Takes everything back that is sounding or already planned. Returns when the band can go on.
  hush(fade = .05) {
    const {context,out,pumped} = this, now = context.currentTime, ready = now+fade+.02
    out.gain.cancelScheduledValues(now)
    out.gain.setTargetAtTime(0,now,fade/4)
    for (const source of this.playing) try { source.stop(ready) } catch {}
    out.gain.setValueAtTime(this.style.gain,ready)
    pumped.gain.cancelScheduledValues(now)
    pumped.gain.setTargetAtTime(1,ready,.02)
    return ready
  }
  close() {
    this.hush()
    setTimeout(() => {
      this.swing?.forEach(node => node.stop())
      this.out.disconnect()
    },200)
  }
}

// Several bands that take turns, see year.js. "now" is the one whose turn it is.
export class Bands {
  constructor(list) {
    Object.assign(this,{list, context:list[0].context, now:0})
  }
  static async load(context, styles) {
    const sounds = new Map()
    return new Bands(await Promise.all(styles.map(style => Band.load(context,style,{sounds}))))
  }
  hit(event, time) {
    return this.list[event.part].hit(event,time)
  }
  knock() {
    this.list[this.now].knock()
  }
  hush(fade) {
    return Math.max(...this.list.map(band => band.hush(fade)))
  }
  close() {
    for (const band of this.list) band.close()
  }
}
