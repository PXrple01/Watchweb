// Playing along, the rules: which notes of a song you play, on which of the four tracks they lie
// and what a hit is worth. Every song gets its game from here, also that of a series you add
// yourself. This file knows nothing about the screen or the sound, see game.js.

// "rate" and "share" limit how many notes are left to play: per second, and out of the whole tune.
// "window" is how early or late you may be. "pace" lets the tape run faster, but you see every note
// coming for at least "ahead" seconds.
export const levels = {
  easy:{rate:1.2, share:.75, window:.16, pace:1, ahead:2},
  medium:{rate:1.75, share:1, window:.13, pace:1.15, ahead:1.7},
  hard:{rate:Infinity, share:1, window:.105, pace:1.3, ahead:1.4, pairs:true}
}
export const lanes = 4

export const within = (value, low, high) => Math.max(low,Math.min(high,value))

// How fast the tape runs when the camera sees it from "front" to "far". The far end lies in the dark.
export const speed = (level, usual, {front, far}) => Math.min(usual*levels[level].pace,(far*.85-front)/levels[level].ahead)

// Keeps the bones of the tune: first the beginning of a bar, then its beats and your favourites,
// and never two notes closer together than "gap".
function thin({notes, style}, rank, gap) {
  const kept = new Uint8Array(notes.length), near = (i, way) => {
    for (let j=i+way; notes[j] && Math.abs(notes[j].time-notes[i].time)<gap-.012; j+=way) if (kept[j]) return true
    return false
  }
  for (const i of rank) if (!near(i,-1) && !near(i,1)) kept[i] = 1
  return notes.map((_,i) => i).filter(i => kept[i])
}
function choose(song, {rate, share}) {
  const {notes,measures,end} = song, long = end-notes[0].time
  if (rate===Infinity) return notes.map((_,i) => i)
  const weight = ({at,star,length,bar}) => {
    const {at:start,beat} = measures[bar], into = at-start
    return (into===0 ? 4 : into%beat===0 ? 2 : 0)+(star ? 1.5 : 0)+Math.min(1,length/beat)*.5
  }
  const rank = notes.map((note,i) => [weight(note),i]).sort(([a,i],[b,j]) => b-a || i-j).map(([,i]) => i)
  let list
  for (let gap=.25; gap<2; gap+=.05) {
    list = thin(song,rank,gap)
    if (list.length<=Math.max(1,notes.length*share) && list.length/long<=rate) break
  }
  return list
}

// Lays the tune on the tracks, so that your fingers do what your ear expects: up means right,
// down means left, and the same note stays where it is. (A shortest path, note by note.)
function lay(notes) {
  const count = notes.length, trail = []
  let costs = new Float64Array(lanes)
  notes.forEach((note,i) => {
    // Where this note lies among its neighbours, from 0 on the left to 3 on the right
    const around = notes.slice(Math.max(0,i-7),i+8), below = around.filter(({pitch}) => pitch<note.pitch).length, same = around.filter(({pitch}) => pitch===note.pitch).length
    const wish = around.length>1 ? (below+(same-1)/2)/(around.length-1)*(lanes-1) : 1, before = notes[i-1], now = new Float64Array(lanes).fill(Infinity), from = new Uint8Array(lanes)
    const gap = before ? note.time-before.time : 9, step = before ? note.pitch-before.pitch : 0, size = Math.abs(step)
    // After a longer rest the hand may start anywhere.
    const tie = within(1.35-gap*.65,.3,1), far = size===0 ? 0 : size<4 ? 1 : size<8 ? 1.6 : 2.3
    for (let lane=0; lane<lanes; lane++) for (let last=0; last<lanes; last++) {
      const move = lane-last, way = Math.sign(move)
      let cost = .55*Math.abs(Math.abs(move)-far)
      if (size===0) cost += move ? 1.6 : 0
      else if (way===0) cost += 1.5+(gap<.25 ? .8 : 0)
      else if (way!==Math.sign(step)) cost += 4.5
      const total = costs[last]+cost*tie+.42*(lane-wish)**2
      if (total<now[lane]) {
        now[lane] = total
        from[lane] = last
      }
    }
    costs = now
    trail.push(from)
  })
  const line = new Uint8Array(count)
  let lane = costs.indexOf(Math.min(...costs))
  for (let i=count-1; i>=0; i--) {
    line[i] = lane
    lane = trail[i][lane]
  }
  return line
}

// The notes to play. Usually one press is one group. On the highest level your favourites want
// both hands, and so do the accents of the whole band. Then two presses belong to one group.
// "owner" says for every note of the tune which group brings it to sound.
export function chart(song, level, from = 0) {
  const {notes,measures} = song, picked = choose(song,levels[level]).filter(i => notes[i].time>=from-.02), line = lay(picked.map(i => notes[i]))
  const groups = [], gems = [], owner = new Int32Array(notes.length).fill(-1)
  let pair = -9
  picked.forEach((index,k) => {
    const note = notes[index], bar = measures[note.bar], next = notes[picked[k+1]]?.time ?? song.end+.3, gap = next-note.time, group = {index:k, note:index, time:note.time, star:note.star, gems:[]}
    // A long note is held, but there is time to let go before the next one comes.
    const long = Math.min(note.last*.94,gap-.2), hold = note.length>=bar.beat*1.4 && note.last>=.8 && long>=.5 ? long : 0, add = lane => {
      const gem = {group, lane, time:note.time, hold, star:note.star, state:'open'}
      group.gems.push(gem)
      gems.push(gem)
    }
    add(line[k])
    const accent = note.star || note.at===bar.at && bar.level===3
    if (levels[level].pairs && accent && gap>.28 && note.time-pair>.75 && note.time-(notes[picked[k-1]]?.time ?? -9)>.28) {
      add(lanes-1-line[k])
      pair = note.time
    }
    for (let i=index; i<(picked[k+1] ?? notes.length); i++) owner[i] = k
    groups.push(group)
  })
  return {level, from, groups, gems, owner}
}

// One round of a game. All times are places in the song.
export class Round {
  constructor(chart) {
    Object.assign(this,{chart, window:levels[chart.level].window, points:0, streak:0, longest:0, hits:0, exact:0, missed:0, stray:0, first:0, held:new Map(), at:0})
    this.queues = Array.from({length:lanes},(_,lane) => chart.gems.filter(gem => gem.lane===lane))
    this.heads = new Array(lanes).fill(0)
  }
  // Every ten hits in a row are worth more, up to four times as much.
  get times() { return Math.min(4,1+Math.floor(this.streak/10)) }
  next(lane) {
    const queue = this.queues[lane]
    while (queue[this.heads[lane]] && queue[this.heads[lane]].state!=='open') this.heads[lane]++
    return queue[this.heads[lane]]
  }

  // You press a track. The answer is the note you hit and how late you were, or nothing.
  press(lane, time) {
    const gem = this.next(lane), late = gem ? time-gem.time : -9
    if (Math.abs(late)>this.window) {
      // Drumming along while there is nothing to play does no harm. Almost in time ends the row,
      // and anything else counts like a note too many.
      const idle = this.chart.gems.every(({time:other,state}) => state!=='open' || Math.abs(other-time)>.7), near = Math.abs(late)<.3
      if (!idle) {
        this.streak = 0
        if (!near) this.stray++
      }
      return {idle, near:near ? late : null}
    }
    const exact = Math.abs(late)<.045
    gem.state = 'hit'
    this.hits++
    if (exact) this.exact++
    this.streak++
    this.longest = Math.max(this.longest,this.streak)
    this.points += (exact ? 100 : 70)*this.times*(gem.star ? 2 : 1)
    if (gem.hold) {
      gem.state = 'held'
      this.held.set(lane,gem)
    }
    return {gem, late, exact}
  }

  // You let go. A long note that you leave too early falls silent.
  release(lane, time) {
    const gem = this.held.get(lane)
    if (!gem) return null
    this.held.delete(lane)
    gem.state = 'hit'
    gem.until = time
    return time<gem.time+gem.hold-.12 ? gem : null
  }

  // Time goes by: long notes earn points, and what you did not play is gone. A press may still be
  // on its way while the picture is already further, "patience" says how long that can take.
  pass(time, patience = .05) {
    const lost = [], {gems} = this.chart, before = this.at
    this.at = Math.max(before,time)
    for (const [lane,gem] of this.held) {
      const end = gem.time+gem.hold
      this.points += Math.max(0,Math.min(end,time)-Math.max(gem.time,before))*100*this.times
      if (time<end) continue
      this.held.delete(lane)
      gem.state = 'hit'
      gem.until = end
    }
    for (let i=this.first; i<gems.length && gems[i].time+this.window+patience<time; i++) {
      this.first = i+1
      if (gems[i].state!=='open') continue
      gems[i].state = 'missed'
      this.missed++
      this.streak = 0
      lost.push(gems[i])
    }
    return lost
  }

  // Whoever presses everything all the time hits every note as well, but gets no stars for it.
  result() {
    const {chart:{gems},hits,exact,longest,stray} = this, share = gems.length ? hits/(gems.length+stray) : 0
    return {share, stars:[.35,.6,.78,.9,.97].filter(limit => share>=limit).length, points:Math.round(this.points), longest, hits, exact, count:gems.length}
  }
}
