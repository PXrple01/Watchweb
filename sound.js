// Quiet VCR sounds, made in the browser. There are no recordings to load.
// Every sound answers a tap. Times are seconds and follow motion.js.
const key = 'kassetto-sound'
let enabled = true
try { enabled = localStorage.getItem(key) !== 'off' } catch {}
let context, output, voice

export const soundOn = () => enabled
export function setSound(on) {
  enabled = on
  try { localStorage.setItem(key, on ? 'on' : 'off') } catch {}
  if (!on) context?.suspend()
}

function envelope(out, t, length, level, attack) {
  const gain = out.context.createGain()
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(level,t+attack)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  gain.connect(out)
  return gain
}

export function tone(out, t, length, from, to, level, {type='sine', attack=.003} = {}) {
  const wave = out.context.createOscillator()
  wave.type = type
  wave.frequency.setValueAtTime(from,t)
  wave.frequency.exponentialRampToValueAtTime(to,t+length)
  wave.connect(envelope(out,t,length,level,attack))
  wave.start(t)
  wave.stop(t+length)
}

const noises = new WeakMap()
export function noise(out, t, length, from, to, level, {type='bandpass', q=1, attack=.002} = {}) {
  const {context} = out
  if (!noises.has(context)) {
    const buffer = context.createBuffer(1,context.sampleRate,context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1
    noises.set(context,buffer)
  }
  const source = context.createBufferSource()
  source.buffer = noises.get(context)
  source.loop = true
  const filter = context.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from,t)
  filter.frequency.exponentialRampToValueAtTime(to,t+length)
  source.connect(filter).connect(envelope(out,t,length,level,attack))
  source.start(t,Math.random()*.5)
  source.stop(t+length)
}

// Plastic on plastic: a short bright click with a small body behind it.
export function clack(out, t, level, pitch = 1) {
  noise(out,t,.035,2600*pitch,1500*pitch,level,{q:1.4})
  tone(out,t,.07,210*pitch,85*pitch,level*.8)
}

// The loading motor hums while its gears tick.
export function motor(out, t, length, level) {
  noise(out,t,length,420,560,level*.9,{q:2.5,attack:length*.25})
  tone(out,t,length,104,122,level*.45,{type:'triangle',attack:length*.25})
  for (let at=.03; at<length-.04; at+=.047) noise(out,t+at,.016,3100,2500,level*.3,{q:3})
}

// The lid of the recorder: a hollow slap with a rattle.
function lid(out, t, level) {
  clack(out,t,level,.62)
  noise(out,t+.04,.05,900,500,level*.4,{q:1.5})
}

// Paper that is turned, and the rubber of a stamp on a thick book.
export function sheet(out, t, length, level) {
  noise(out,t,length,1900,5200,level,{q:.6,attack:length*.6})
  noise(out,t+length*.8,.05,3400,1500,level*.9,{q:1})
}
export function thump(out, t, level) {
  tone(out,t,.16,150,52,level)
  noise(out,t,.06,620,240,level*.8,{type:'lowpass'})
  clack(out,t+.004,level*.35,.7)
}

// A struck bell. Its partials do not fit together like those of a melody.
export function bell(out, t, pitch, length, level) {
  for (const [ratio,strength,ring] of [[1,1,1],[2,.42,.72],[2.74,.34,.5],[4.1,.2,.3],[5.43,.12,.2]]) {
    tone(out,t,length*ring,pitch*ratio,pitch*ratio*.997,level*strength)
  }
}

export function drum(out, t, level, pitch = 1) {
  tone(out,t,.42,118*pitch,50*pitch,level)
  noise(out,t,.05,700*pitch,300,level*.5,{type:'lowpass'})
}

// Rubber and springs: the pitch wobbles, less and less.
export function spring(out, t, length, pitch, level) {
  const {context} = out, wave = context.createOscillator(), wobble = context.createOscillator(), depth = context.createGain()
  wave.type = 'triangle'
  wave.frequency.setValueAtTime(pitch,t)
  wave.frequency.exponentialRampToValueAtTime(pitch*.7,t+length)
  wobble.frequency.setValueAtTime(19,t)
  depth.gain.setValueAtTime(pitch*.55,t)
  depth.gain.exponentialRampToValueAtTime(1,t+length)
  wobble.connect(depth).connect(wave.frequency)
  wave.connect(envelope(out,t,length,level,.004))
  for (const part of [wave,wobble]) { part.start(t); part.stop(t+length) }
}

// Every series has its own signal when its picture comes on. All of them are made
// up here, nothing is taken from a series.
export const tunes = {
  // A wave rolls in and the ship's bell strikes twice.
  onepiece(out, t) {
    noise(out,t,2.1,260,620,.1,{type:'lowpass',q:.5,attack:.9})
    noise(out,t+.5,1.5,3200,1500,.022,{q:.5,attack:.55})
    for (const at of [.16,.5]) { bell(out,t+at,806,1.6,.105); clack(out,t+at,.05,2) }
  },
  // A kunai flies past and sticks in the wood. Drums answer.
  naruto(out, t) {
    noise(out,t,.27,600,4200,.17,{q:1.3,attack:.2})
    clack(out,t+.27,.4,.8)
    for (const [pitch,level] of [[2960,.05],[4480,.034],[6130,.02]]) tone(out,t+.265,.6,pitch,pitch*.996,level)
    for (const [at,level] of [[.7,.42],[.95,.26],[1.07,.42]]) drum(out,t+at,level)
  },
  // A sword leaves its scabbard, a small bell rings behind it.
  bleach(out, t) {
    noise(out,t,.46,1900,8200,.12,{q:4,attack:.36})
    for (const [pitch,level,length] of [[2310,.036,1.5],[3874,.03,1.2],[5528,.018,.8]]) tone(out,t+.4,length,pitch*.985,pitch,level,{attack:.02})
    bell(out,t+1.02,1870,1.1,.04)
  },
  // Ring free!
  ippo(out, t) {
    for (const at of [.05,.32,.59]) { bell(out,t+at,632,at>.5 ? 1.6 : .7,.12); clack(out,t+at,.09,1.8) }
    noise(out,t+.3,1.8,520,760,.03,{q:.6,attack:.8})
  },
  // A music box that is running down.
  monster(out, t) {
    const notes = [[0,1318],[.2,1046],[.43,880],[.71,1244],[1.07,830],[1.55,880]]
    for (const [at,pitch] of notes) {
      tone(out,t+at,1.1,pitch,pitch*.999,.062)
      tone(out,t+at,.3,pitch*4.02,pitch*4.01,.016)
      noise(out,t+at-.03,.012,3600,2800,.035,{q:3})
    }
  },
  // A pocket watch ticks, snaps shut, and alchemy sparks.
  fmab(out, t) {
    for (let i=0; i<6; i++) {
      noise(out,t+i*.2,.022,i%2 ? 3300 : 4300,2600,.15,{q:4})
      tone(out,t+i*.2,.04,i%2 ? 1900 : 2300,1500,.03)
    }
    clack(out,t+1.24,.3,1.25)
    for (let i=0; i<9; i++) noise(out,t+1.34+i*.05+Math.random()*.03,.03,5200+Math.random()*2500,3800,.05*(1-i/11),{q:2})
    tone(out,t+1.34,.55,420,1500,.018,{type:'sawtooth',attack:.2})
  },
  // The whistle, a shot, and the ball in the net. The stands wake up.
  bluelock(out, t) {
    for (const [at,length] of [[0,.13],[.2,.34]]) for (let i=0; i<length/.028; i++) tone(out,t+at+i*.028,.034,i%2 ? 2790 : 3060,i%2 ? 2760 : 3040,.034,{type:'triangle',attack:.004})
    drum(out,t+.82,.42,1.5)
    clack(out,t+.82,.22,.9)
    noise(out,t+1.02,.34,3900,1300,.13,{q:.7,attack:.02})
    noise(out,t+1.08,1.6,620,980,.085,{q:.6,attack:.5})
  },
  // Somebody turns the crank. A capsule drops, bounces and pops open.
  pickmeup(out, t) {
    for (let i=0; i<7; i++) noise(out,t+i*.062,.022,2400+i*110,1900,.13,{q:3})
    for (const [at,level] of [[.56,.3],[.76,.17],[.89,.09]]) { clack(out,t+at,level,1.5); tone(out,t+at,.09,640,430,level*.16) }
    noise(out,t+1.05,.09,1100,3800,.13,{attack:.03})
    for (const [i,pitch] of [1175,1568,1976,2637,3136].entries()) bell(out,t+1.12+i*.075,pitch,.8,.026)
  },
  // Three blows on the anvil, then the blade goes into the water.
  overgeared(out, t) {
    for (const [at,level] of [[.04,1],[.4,.8],[.76,1.1]]) {
      drum(out,t+at,.24*level,1.7)
      for (const [pitch,ring] of [[1240,.8],[2310,.6],[3920,.4]]) tone(out,t+at,ring,pitch,pitch*.997,.042*level*ring)
      noise(out,t+at,.03,5200,3600,.13*level,{q:1.5})
    }
    noise(out,t+1.24,1.3,6400,2100,.085,{type:'highpass',q:.4,attack:.05})
    for (let i=0; i<11; i++) noise(out,t+1.3+Math.random()*.9,.04,700+Math.random()*900,420,.05,{q:2})
  },
  custom(out, t) {
    bell(out,t+.05,587,1.1,.06)
    bell(out,t+.27,880,1.4,.05)
  }
}

export const sounds = {
  insert(out, t, recorder, kind) {
    noise(out,t,.42,500,1700,.12,{q:.8,attack:.26})
    if (recorder) {
      clack(out,t+.44,.22,1.2)
      motor(out,t+.46,.36,.3)
      lid(out,t+.84,.6)
    } else noise(out,t+.42,.42,1500,260,.17,{q:.9,attack:.1})
    // The picture tube comes on.
    const picture = t+(recorder ? 1.04 : .78)
    tone(out,picture,.4,190,2400,.035,{attack:.12})
    noise(out,picture,.45,5200,7600,recorder ? .08 : .05,{type:'highpass',q:.5,attack:.05})
    tunes[kind]?.(out,picture+.25)
  },
  tune(out, t, kind) { tunes[kind]?.(out,t+.15) },
  // A book opens. With the stamp its wheels rattle first, then it hits the card.
  // reading.js knows when what happens. Its times are milliseconds.
  book(out, t, time, kind) {
    const at = (name, more = 0) => t+(time[name]+more)/1000
    noise(out,t,.55,380,1150,.075,{q:.8,attack:.32})
    sheet(out,at('cover',90),.36,.055)
    if (time.hit) {
      for (let i=0; i<8; i++) noise(out,at('hit',-400+i*38),.014,3200-i*70,2500,.065,{q:3})
      thump(out,at('hit'),.5)
      spring(out,at('hit',90),.12,330,.025)
    }
    sheet(out,at('leaf',70),.36,.075)
    sheet(out,at('sheet',70),.38,.09)
    sheet(out,at('flaps',20),.4,.06)
    // Everything on the picture stands up, a reel rolls to your place, and with the colours
    // of the object comes its tune.
    for (const [more,volume] of [[0,.04],[130,.05],[480,.035]]) sheet(out,at('rise',more),.2,volume)
    for (let i=0; i<9; i++) noise(out,at('rise',500+i*(24+i*5)),.012,2600+i*60,2200,.026,{q:3})
    tunes[kind]?.(out,at('rise',640))
  },
  // The recorder pushes a ticket out, it rises, and the punch bites into it.
  pass(out, t, {out:slide, free, bite}) {
    if (slide>=0) {
      clack(out,t+.33,.3,1.2)
      lid(out,t+.42,.24)
      motor(out,t+slide/1000,.62,.075)
      lid(out,t+(free+140)/1000,.2)
    }
    sheet(out,t+(free+40)/1000,.34,.055)
    clack(out,t+bite/1000,.34,1.6)
    clack(out,t+bite/1000+.075,.16,1.15)
  },
  // The slip of a reading night slides onto the desk, is stamped and stands up.
  night(out, t, {hit, rise}) {
    sheet(out,t+.02,.42,.07)
    if (hit) {
      for (let i=0; i<8; i++) noise(out,t+(hit-400+i*38)/1000,.014,3200-i*70,2500,.065,{q:3})
      thump(out,t+hit/1000,.5)
      spring(out,t+(hit+90)/1000,.12,330,.025)
    }
    sheet(out,t+(rise+60)/1000,.4,.06)
  },
  // The token falls into the machine, the crank turns the reel tooth by tooth, a capsule drops
  // into the dish and floats away. The times are written in capsules/index.js.
  capsule(out, t, {slot, inside, crank, stop, fall, floor, hop, dish, rise}) {
    const at = time => t+time/1000
    clack(out,at(slot),.16,2.1)
    bell(out,at(slot),2350,.35,.022)
    noise(out,at(slot+70),.26,2600,1900,.05,{q:2.5,attack:.12})
    for (const [more,level] of [[60,.022],[190,.014],[270,.009]]) bell(out,at(inside+more),1870-more,.4,level)
    for (let i=0; i<13; i++) { const x = i/12, time = crank+(stop-crank)*(x<.5 ? Math.sqrt(x/2) : 1-Math.sqrt((1-x)/2)); noise(out,at(time),.022,2300-i%3*260,1800,.105,{q:3}) }
    motor(out,at(crank+80),(stop-crank)/1000-.1,.07)
    clack(out,at(stop),.3,.8)
    noise(out,at(fall),(floor-fall)/1000,420,900,.05,{q:.9,attack:.3})
    for (const [time,level] of [[floor,.34],[hop,.14]]) { clack(out,at(time),level,1.5); tone(out,at(time),.09,590,410,level*.15) }
    noise(out,at(hop+30),(dish-hop)/1000-.05,320,230,.09,{q:1.4,attack:.2})
    clack(out,at(dish-40),.13,1.1)
    noise(out,at(rise),1.1,300,1100,.035,{q:.7,attack:.6})
  },
  // The capsule pops open. With its colours comes the tune of the series, gold rings before it.
  unpack(out, t, {colour, full}, edition, kind) {
    const rises = t+colour/1000
    clack(out,t+.02,.3,1.7)
    noise(out,t+.03,.12,900,3600,.13,{attack:.03})
    noise(out,t+.12,.9,500,1500,.045,{q:.7,attack:.4})
    if (edition==='print') { for (const more of [0,.32,.62]) sheet(out,rises+more,.3,.05) }
    if (edition==='gold') for (let i=0; i<9; i++) bell(out,rises+i*.13,[1047,1319,1568,2093,2637][i%5]*(i>4 ? 1.5 : 1),1.3,.03)
    tunes[kind]?.(out,rises+(edition==='gold' ? 1.25 : .25))
    clack(out,t+full/1000,.08,1.9)
  },
  // A figure moves to the glass shelf or away from it.
  shelve(out, t) {
    noise(out,t,.6,380,950,.05,{q:.7,attack:.3})
    bell(out,t+.72,2950,.3,.012)
    clack(out,t+.72,.12,1.9)
  },
  // The picture folds up, the stamp says "returned", the cover claps shut.
  unbook(out, t, time, picture) {
    const at = (name, more = 0) => t+(time[name]+more)/1000
    if (picture) {
      sheet(out,t+.02,.2,.04)
      sheet(out,at('wings',30),.32,.055)
      sheet(out,at('sheet',60),.38,.08)
      sheet(out,at('leaf',60),.36,.075)
    }
    if (time.hit) {
      for (let i=0; i<7; i++) noise(out,at('hit',-380+i*40),.014,3100,2500,.06,{q:3})
      thump(out,at('hit'),.5)
    }
    noise(out,at('cover',200),.2,650,1400,.07,{q:.8,attack:.15})
    thump(out,at('cover',440),.24)
    clack(out,at('end',-60),.34,.6)
  },
  eject(out, t, recorder) {
    // The picture tube goes off.
    tone(out,t,.2,2400,170,.03,{attack:.01})
    if (recorder) {
      clack(out,t+.2,.18,1.5)
      lid(out,t+.27,.4)
      motor(out,t+.3,.26,.28)
    }
    noise(out,t+(recorder ? .56 : .15),.42,recorder ? 1500 : 300,recorder ? 550 : 1500,.1,{q:.8,attack:.14})
    clack(out,t+(recorder ? 1.17 : .98),.42,.72)
  },
  stick(out, t) {
    noise(out,t,.12,3800,1200,.12,{q:.7,attack:.08})
    clack(out,t+.12,.4,.7)
  },
  flip(out, t) {
    noise(out,t,.2,700,1800,.09,{q:.8,attack:.1})
    clack(out,t+.2,.24,1.15)
  },
  // Figures of paper stand up one after the other.
  raise(out, t, times) { for (const at of times) sheet(out,t+at,.22,.032) },
  hop(out, t, pitch = 1) { clack(out,t,.2,1.5*pitch) },
  mark(out, t) {
    clack(out,t,.46,.9)
    // The reel moves on by a few teeth.
    for (let i=0; i<4; i++) noise(out,t+.11+i*i*.012+i*.045,.02,3000-i*250,2200,.13-i*.022,{q:3})
  },
  unmark(out, t) {
    for (let i=0; i<3; i++) noise(out,t+i*.045,.02,2100+i*350,2700,.1,{q:3})
    clack(out,t+.15,.22,1.3)
  },
  wind(out, t) {
    motor(out,t,.72,.3)
    noise(out,t,.72,900,2600,.09,{q:1.5,attack:.4})
    clack(out,t+.74,.4,.8)
  },
  gear(out, t, opening) {
    for (let i=0; i<6; i++) noise(out,t+i*i*.006+i*.034,.022,(opening ? 1900+i*230 : 3100-i*230),2400,.15-i*.014,{q:3})
    clack(out,t+.4,.17,opening ? 1.3 : 1)
  },
  toggle(out, t) { clack(out,t,.26,1.35) },
  // A token drops on the counter.
  coin(out, t) { for (const [at,level,pitch] of [[0,.05,1870],[.13,.03,1940],[.21,.016,1990]]) { bell(out,t+at,pitch,.5,level); clack(out,t+at,level*3,2.1) } },

  // The rest belongs to stickers, finds and the surprises in secrets.js.
  find(out, t) {
    for (const [at,pitch] of [[0,784],[.09,988],[.18,1319],[.3,1568]]) bell(out,t+at,pitch,.9,.05)
    noise(out,t+.3,.7,6500,9000,.018,{type:'highpass',attack:.1})
  },
  jam(out, t) {
    motor(out,t,.5,.26)
    tone(out,t+.45,.6,150,48,.12,{type:'triangle',attack:.03})
    for (let i=0; i<14; i++) noise(out,t+.3+i*.075+Math.random()*.04,.05,1500+Math.random()*2200,1200,.09,{q:1.5})
    // The pencil winds it back, tooth by tooth.
    for (let i=0; i<24; i++) noise(out,t+2.3+i*.072,.018,i%3 ? 2500 : 3300,2100,.1,{q:3})
    clack(out,t+4.05,.4,.8)
  },
  bounce(out, t, times) { times.forEach((at,i) => { spring(out,t+at,.32,230-i*14,.17/(1+i*.4)); clack(out,t+at,.22/(1+i*.6),.7) }) },
  clang(out, t, times) { times.forEach((at,i) => { bell(out,t+at,1130-i*60,.4,.07/(1+i*.7)); clack(out,t+at,.3/(1+i*.7),1.1) }) },
  stretch(out, t) {
    tone(out,t,.55,130,420,.1,{type:'sawtooth',attack:.4})
    noise(out,t+.5,.12,900,2600,.12,{attack:.05})
    spring(out,t+.62,.85,170,.22)
  },
  beep(out, t) { tone(out,t,.13,1960,1960,.09,{type:'square'}) },
  print(out, t) { for (let i=0; i<16; i++) noise(out,t+i*.07,.045,i%4 ? 1700 : 2300,1500,.34,{q:2}) },
  poof(out, t, times = [0]) { for (const at of times) noise(out,t+at,.36,1700,240,.34,{type:'lowpass',q:.6,attack:.015}) },
  slash(out, t) {
    noise(out,t,.3,500,7800,.24,{q:.9,attack:.2})
    for (const pitch of [1730,2890,4310]) tone(out,t+.27,1.1,pitch,pitch*.98,.03,{attack:.01})
    tone(out,t+.27,.7,90,36,.34)
    clack(out,t+1.46,.5,.6)
  },
  swing(out, t, times) { for (const at of times) noise(out,t+at,.2,380,1100,.36,{q:1.1,attack:.1}) },
  gong(out, t) { for (const at of [0,.27,.54]) { bell(out,t+at,632,at ? 1.4 : .7,.12); clack(out,t+at,.09,1.8) } },
  punch(out, t) { drum(out,t,.38,.8); clack(out,t,.24,.6) },
  spark(out, t) {
    tone(out,t,.9,70,190,.09,{type:'sawtooth',attack:.7})
    for (let i=0; i<26; i++) noise(out,t+.7+i*.034+Math.random()*.03,.035,3600+Math.random()*4200,2600,.1,{q:1.6})
    drum(out,t+1.5,.34,1.1)
  },
  dark(out, t) {
    clack(out,t,.4,.7)
    tone(out,t+.03,1.5,210,38,.13,{type:'triangle'})
  },
  light(out, t) { clack(out,t,.5,.8); tone(out,t+.03,.5,60,120,.05,{attack:.1}) },
  refuse(out, t) {
    motor(out,t+.5,.5,.26)
    for (const at of [1.5,1.72]) tone(out,t+at,.16,155,146,.09,{type:'square'})
    lid(out,t+2,.45)
    noise(out,t+2.05,.4,500,2600,.2,{q:.8,attack:.05})
  },
  rewind(out, t) {
    motor(out,t,1.5,.24)
    tone(out,t,1.5,300,940,.035,{type:'sawtooth',attack:.5})
    noise(out,t,1.5,1200,4200,.08,{q:1.2,attack:.7})
    clack(out,t+1.52,.45,.8)
    noise(out,t+1.86,.1,3800,1200,.12,{q:.7,attack:.07})
    clack(out,t+1.96,.5,.6)
  },
  hum(out, t) { tone(out,t,1.4,1000,1000,.045,{attack:.02}) },
  // Three little engines and a finish bell
  race(out, t, length) {
    for (const [pitch,at] of [[62,0],[74,.09],[55,.18]]) tone(out,t+at,length,pitch,pitch*3.1,.035,{type:'sawtooth',attack:.3})
    noise(out,t,length,300,1500,.05,{q:.8,attack:length*.6})
    for (const at of [0,.16]) bell(out,t+length+at,1180,.7,.05)
  },
  fire(out, t) {
    noise(out,t,5.2,260,420,.16,{type:'lowpass',q:.4,attack:1})
    for (let i=0; i<46; i++) noise(out,t+.2+Math.random()*4.5,.02+Math.random()*.03,1600+Math.random()*3800,1200,.05+Math.random()*.12,{q:2.5})
  },
  // Somewhere a door creaks, and someone hums.
  haunt(out, t) {
    for (let i=0; i<16; i++) tone(out,t+i*.052+(i%3)*.012,.05,190+i*9,150+i*9,.028,{type:'sawtooth'})
    for (const [at,from,to] of [[1.4,392,466],[2.5,466,349]]) for (const spread of [1,1.006]) tone(out,t+at,1.7,from*spread,to*spread,.034,{attack:.5})
    noise(out,t+1,3.4,500,900,.05,{q:2.4,attack:1.4})
  },
  // A heart that beats like a drum
  drums(out, t) { for (let i=0; i<4; i++) for (const [at,level,pitch] of [[0,.5,1],[.19,.3,1.25],[.38,.46,.9]]) drum(out,t+i*.82+at,level,pitch) },
  rain(out, t) {
    noise(out,t,5.5,5200,4300,.05,{type:'highpass',q:.4,attack:1.4})
    noise(out,t,5.5,900,700,.035,{q:.5,attack:1.6})
  },
  breeze(out, t) { for (const [at,level] of [[0,.2],[1.7,.14]]) noise(out,t+at,2.6,320,760,level,{q:1.3,attack:1.1}) },
  sea(out, t) { tunes.onepiece(out,t) },
  chimes(out, t) { [[0,1568],[.24,1319],[.5,1760],[.9,1175],[1.32,1568]].forEach(([at,pitch]) => bell(out,t+at,pitch,1.2,.026)) },
  cheer(out, t) {
    noise(out,t,2.6,700,1100,.1,{q:.7,attack:.35})
    noise(out,t+.1,2.2,1500,2300,.05,{q:.9,attack:.5})
    for (const at of [0,.27,.54]) bell(out,t+at,632,1.2,.08)
  },
  // Rockets rise, burst and crackle at the given times.
  rockets(out, t, times) {
    for (const at of times) {
      tone(out,t+at,.62,520,1750,.012,{attack:.3})
      drum(out,t+at+.66,.4,.7)
      noise(out,t+at+.66,.5,1500,260,.13,{type:'lowpass'})
      for (let i=0; i<9; i++) noise(out,t+at+.9+i*.06+Math.random()*.05,.02,5200,3600,.045*(1-i/12),{q:2})
    }
  }
}

function open() {
  if (context) return true
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return false
  // Mix with music from other apps and follow the silent switch on iPhones.
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch {}
  context = new Context()
  output = context.createGain()
  output.gain.value = .5
  output.connect(context.destination)
  return true
}

// The name of a sound from the list above, or a function that makes one. The editions of the
// folder "rewind" bring their own.
export function play(name, ...options) {
  if (!enabled || document.hidden || !open()) return
  const asked = performance.now()
  // Browsers only start audio after a tap. Skip a sound that would come too late.
  const start = () => {
    if (!enabled || performance.now()-asked>=250) return
    voice = context.createGain()
    voice.connect(output)
    const sound = sounds[name] ?? name
    sound(voice,context.currentTime+.005,...options)
  }
  if (context.state==='running') start()
  else context.resume().then(start,()=>{})
}

// The rest of the last sound fades out: its animation was skipped.
export function hush() {
  voice?.gain.setTargetAtTime(0,context.currentTime,.04)
}

if (typeof document!=='undefined') {
  // Wake the audio early in the tap, so that the sound itself starts on time.
  for (const type of ['pointerdown','pointerup','keydown']) document.addEventListener(type, () => {
    if (enabled && open() && context.state!=='running') context.resume().catch(()=>{})
  },{capture:true,passive:true})
  document.addEventListener('visibilitychange', () => { if (document.hidden) context?.suspend() })
}
