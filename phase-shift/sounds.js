// The sounds of the game, made in the browser. There are no recordings to load.
// The first one starts after a click, otherwise browsers do not allow any.
import { hear, level, strength } from './volume.js'

let ac, out, all, hiss, nap
const last = {}

hear(() => { if (ac) all.gain.setTargetAtTime(strength(),ac.currentTime,.02) })
// Has to be called in a click
export function wake() {
  clearTimeout(nap)
  if (!level()) return
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)()
      const soft = ac.createDynamicsCompressor() // holds back when a lot happens at once
      soft.threshold.value = -12
      soft.knee.value = 9
      soft.ratio.value = 9
      out = ac.createGain()
      out.gain.value = 1.15
      all = ac.createGain() // the slider comes last, so it changes nothing but how loud it is
      all.gain.value = strength()
      out.connect(soft).connect(all).connect(ac.destination)
      hiss = ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
      const data = hiss.getChannelData(0)
      for (let i = 0; i<data.length; i++) data[i] = Math.random()*2-1
    }
    ac.resume()
  } catch { ac = null }
}
export const quiet = () => { ac?.suspend() }

function gain(at, length, level) {
  const g = ac.createGain()
  g.gain.setValueAtTime(.0001,at)
  g.gain.exponentialRampToValueAtTime(level,at+.004)
  g.gain.exponentialRampToValueAtTime(level*.05,at+length)
  g.gain.linearRampToValueAtTime(0,at+length+.02)
  g.connect(out)
  return g
}
// A tone that slides from one pitch to another
function tone(from, to, length, level, type = 'sine', wait = 0) {
  const at = ac.currentTime+wait, wave = ac.createOscillator()
  wave.type = type
  wave.frequency.setValueAtTime(from,at)
  wave.frequency.exponentialRampToValueAtTime(to,at+length)
  wave.connect(gain(at,length,level))
  wave.start(at)
  wave.stop(at+length+.03)
}
function noise(from, to, length, level, wait = 0) {
  const at = ac.currentTime+wait, source = ac.createBufferSource(), filter = ac.createBiquadFilter()
  source.buffer = hiss
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(from,at)
  filter.frequency.exponentialRampToValueAtTime(to,at+length)
  source.connect(filter).connect(gain(at,length,level))
  source.start(at,Math.random()*.4,length+.03)
}

// Small speakers can not play low tones, so everything heavy also has a part in the middle.
const sounds = {
  shoot:() => noise(1700,3000,.045,.24),
  hit:() => { noise(1700,480,.075,.55); tone(230,95,.09,.26) },
  crit:() => { noise(2500,520,.13,.7); tone(290,80,.15,.34); tone(1250,1900,.12,.09,'triangle',.02) },
  pop:() => tone(430,210,.09,.22,'triangle'),
  kill:() => { noise(1000,190,.2,.62); tone(190,55,.2,.28); tone(620,930,.13,.06,'triangle',.05) },
  bossdown:() => { noise(900,80,.8,.62); tone(150,42,.8,.36); [523,659,784,1047].forEach((f, i) => tone(f,f*1.005,.4,.1,'triangle',.25+i*.11)) },
  q:() => { noise(800,3600,.12,.42); tone(520,1150,.11,.1) },
  flash:() => { noise(600,4200,.18,.62); tone(420,1500,.16,.1) },
  skill:() => { tone(330,660,.17,.14,'triangle'); noise(900,2200,.13,.24) },
  ult:() => { tone(98,330,.5,.3); noise(400,2600,.48,.5); tone(660,1320,.4,.08,'triangle',.18) },
  laser:() => { noise(4200,600,.42,.6); tone(880,110,.42,.14,'sawtooth') },
  zap:() => { noise(5200,1300,.11,.5); tone(1700,300,.11,.05,'square') },
  freeze:() => { tone(1400,2100,.28,.08); tone(2100,1500,.32,.06,'sine',.06); noise(5200,2600,.22,.2) },
  rewind:() => { tone(240,980,.32,.13,'triangle'); noise(700,3200,.32,.3) },
  thump:() => { tone(170,48,.2,.4); noise(620,140,.16,.6) },
  boom:() => { noise(760,95,.34,.62); tone(128,44,.32,.36); tone(300,120,.16,.13,'triangle') },
  wobble:() => { noise(540,190,.12,.34); tone(230,115,.17,.26,'triangle'); tone(140,205,.16,.12,'sine',.12) },
  block:() => { tone(880,700,.11,.13,'triangle'); noise(2900,1800,.06,.34) },
  hurt:() => { tone(220,60,.22,.4); noise(760,170,.19,.8) },
  drum:() => { tone(180,72,.2,.26); noise(480,170,.1,.36) },
  snipe:() => { noise(3600,350,.2,.6); tone(320,65,.16,.22) },
  steal:() => { tone(1100,700,.12,.12,'triangle'); tone(900,420,.16,.12,'triangle',.09) },
  foe:() => noise(900,440,.07,.34),
  charge:() => { tone(165,440,1.1,.1,'triangle'); noise(300,1100,1.1,.14) },
  boss:() => { tone(73,50,1.3,.34); tone(147,100,1.3,.2,'triangle'); noise(320,90,1.2,.36) },
  phase:() => { tone(110,58,1.1,.3); tone(220,116,1.1,.16,'triangle'); noise(200,2400,.7,.42); [440,415,311].forEach((f, i) => tone(f,f*.99,.6,.09,'triangle',.12+i*.14)) },
  tick:() => { tone(300,410,.07,.1,'triangle'); noise(900,1500,.03,.05) }, // you choose something in a menu
  settle:() => tone(150,88,.12,.12),
  wave:() => tone(392,523,.2,.17,'triangle'),
  level:() => { tone(523,526,.3,.13,'triangle'); tone(784,790,.5,.14,'triangle',.1) },
  clear:() => [523,659,784].forEach((f, i) => tone(f,f*1.003,.28,.11,'triangle',i*.08)),
  rise:() => [392,523,784,1047].forEach((f, i) => tone(f,f*1.004,.5,.14,'triangle',i*.09)),
  dead:() => { tone(330,82,1,.26,'triangle'); noise(600,90,.9,.5) },
  won:() => [523,659,784,1047,1319].forEach((f, i) => tone(f,f*1.004,.8,.14,'triangle',i*.14)),
  buy:() => { tone(880,890,.13,.13,'triangle'); tone(1320,1330,.24,.13,'triangle',.08) },
  sell:() => { tone(990,980,.12,.12,'triangle'); tone(660,655,.2,.12,'triangle',.08) },
  roll:() => [0,.06,.12].forEach((w, i) => noise(1500+i*500,900,.05,.4,w)),
  prize:() => [392,587,784,1175].forEach((f, i) => tone(f,f*1.006,.7,.13,'triangle',i*.1))
}
// The same sound never plays twice within a moment, even if ten enemies are hit at once.
export function play(name) {
  if (!level() || !ac || ac.state!=='running' || !sounds[name]) return
  if (ac.currentTime-(last[name] ?? -1)<.045) return
  last[name] = ac.currentTime
  try { sounds[name]() } catch {}
}
// One sound outside of a run, so that you hear how loud it is. Then everything rests again.
export function sample(name) {
  wake()
  setTimeout(play,60,name)
  nap = setTimeout(quiet,800)
}
