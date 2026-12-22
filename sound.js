// Quiet VCR sounds, made in the browser. There are no recordings to load.
// Every sound answers a tap. Times are seconds and follow motion.js.
const key = 'kassetto-sound'
let enabled = true
try { enabled = localStorage.getItem(key) !== 'off' } catch {}
let context, output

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

function tone(out, t, length, from, to, level, {type='sine', attack=.003} = {}) {
  const wave = out.context.createOscillator()
  wave.type = type
  wave.frequency.setValueAtTime(from,t)
  wave.frequency.exponentialRampToValueAtTime(to,t+length)
  wave.connect(envelope(out,t,length,level,attack))
  wave.start(t)
  wave.stop(t+length)
}

const noises = new WeakMap()
function noise(out, t, length, from, to, level, {type='bandpass', q=1, attack=.002} = {}) {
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
function clack(out, t, level, pitch = 1) {
  noise(out,t,.035,2600*pitch,1500*pitch,level,{q:1.4})
  tone(out,t,.07,210*pitch,85*pitch,level*.8)
}

// The loading motor hums while its gears tick.
function motor(out, t, length, level) {
  noise(out,t,length,420,560,level*.9,{q:2.5,attack:length*.25})
  tone(out,t,length,104,122,level*.45,{type:'triangle',attack:length*.25})
  for (let at=.03; at<length-.04; at+=.047) noise(out,t+at,.016,3100,2500,level*.3,{q:3})
}

// The lid of the recorder: a hollow slap with a rattle.
function lid(out, t, level) {
  clack(out,t,level,.62)
  noise(out,t+.04,.05,900,500,level*.4,{q:1.5})
}

export const sounds = {
  insert(out, t, recorder) {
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
  toggle(out, t) { clack(out,t,.26,1.35) }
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

export function play(name, ...options) {
  if (!enabled || document.hidden || !open()) return
  const asked = performance.now()
  // Browsers only start audio after a tap. Skip a sound that would come too late.
  const start = () => {
    if (enabled && performance.now()-asked<250) sounds[name](output,context.currentTime+.005,...options)
  }
  if (context.state==='running') start()
  else context.resume().then(start,()=>{})
}

if (typeof document!=='undefined') {
  // Wake the audio early in the tap, so that the sound itself starts on time.
  for (const type of ['pointerdown','pointerup','keydown']) document.addEventListener(type, () => {
    if (enabled && open() && context.state!=='running') context.resume().catch(()=>{})
  },{capture:true,passive:true})
  document.addEventListener('visibilitychange', () => { if (document.hidden) context?.suspend() })
}
