// How loud the sounds of the game are
const key = 'phase-shift.volume', bars = 20, step = 100/bars
const kept = () => window.localStorage

export function load(storage = kept) {
  const v = {n:100,off:false}
  try {
    // Before, PurpleOS kept it for the game, and before that the sounds could only be on or off
    const box = storage(), old = JSON.parse(box.getItem(key)) ?? JSON.parse(box.getItem('purpleos.volume'))?.game
    if (!old) v.off = box.getItem('phase-shift.sound')==='off'
    else {
      if (old.n>0 && old.n<=100) v.n = Math.ceil(old.n/step)*step
      v.off = old.off===true
    }
  } catch {
    // Without storage it starts loud
  }
  return v
}
const values = load(), ears = new Set()

export const level = () => values.off ? 0 : values.n
// From 0 to 1. Ears hear steps, not sums: in the middle of the slider it should sound half as loud.
export const strength = () => (level()/100)**2
export function hear(tell, signal) {
  ears.add(tell)
  signal?.addEventListener('abort',() => ears.delete(tell))
}
export function setLevel(n) {
  n = Math.max(0,Math.min(100,n))
  if (n===level()) return
  values.off = !n
  if (n) values.n = n
  try { kept().setItem(key,JSON.stringify(values)) } catch {}
  for (const tell of ears) tell()
}
// Silent and back to where it was. A slider that was pulled down to nothing comes back quietly.
export const toggle = () => setLevel(level() ? 0 : Math.max(values.n,25))

// A speaker with as many waves as it is loud
export const horn = '<svg class="volume-horn" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.5q1.8 2.5 0 5"/><path d="M18.2 7q3.6 5 0 10"/><path d="M16 9.5l5 5m0-5-5 5"/></svg>'
export const loud = n => Math.ceil(n/50)

const words = {de:['Spiel','stumm','Lautstärke'],en:['Game','muted','Volume']}
// The bars grow like on an old television. A real slider lies on top for keys and screen readers.
export function slider(lang) {
  const n = level(), [name,mute,all] = words[lang==='en' ? 'en' : 'de']
  return `<div class="volume" data-loud="${loud(n)}"><button type="button" aria-pressed="${!n}" aria-label="${name} ${mute}">${horn}</button>
    <span class="volume-bars"><svg aria-hidden="true" viewBox="0 0 ${bars*8-3} 26" preserveAspectRatio="none">${Array.from({length:bars},(_, i) => `<rect x="${i*8}" y="${20-i}" width="5" height="${6+i}" ${i*step<n ? 'data-on' : ''}/>`).join('')}</svg>
    <input type="range" min="0" max="100" step="${step}" value="${n}" aria-label="${all}: ${name}"></span><output>${n}</output></div>`
}

// Only the speaker and the number, for a bar at the top: a click makes it silent
export function small(lang) {
  const n = level(), [name,mute] = words[lang==='en' ? 'en' : 'de']
  return `<div class="volume" data-small data-loud="${loud(n)}"><button type="button" aria-pressed="${!n}" aria-label="${name} ${mute}">${horn}<output>${n}</output></button></div>`
}

// Makes all sliders work that are in root now or later. done: you let go of one.
export function wire(root, {signal, done = () => {}} = {}) {
  const box = e => e.target.closest?.('.volume')
  let held = null
  const drag = e => {
    const r = held.getBoundingClientRect()
    setLevel(Math.ceil((e.clientX-r.left-2)/r.width*bars)*step)
  }
  const on = (type, act) => root.addEventListener(type,act,{signal})
  // Safari only moves a slider by its knob, and here the knob is not visible. So the bars do it themselves.
  on('pointerdown',e => {
    if (e.button || !e.target.closest?.('.volume-bars')) return
    held = e.target.closest('.volume-bars')
    held.setPointerCapture(e.pointerId)
    drag(e)
  })
  on('pointermove',e => { if (held?.hasPointerCapture(e.pointerId)) drag(e) })
  on('lostpointercapture',() => {
    if (!held) return
    held = null
    done()
  })
  on('input',e => { if (box(e)) setLevel(Number(e.target.value)) })
  on('change',e => { if (box(e)) done() })
  on('click',e => {
    if (!box(e) || !e.target.closest('button')) return
    toggle()
    done()
  })
  hear(() => {
    const n = level()
    for (const o of root.querySelectorAll('.volume')) {
      o.dataset.loud = loud(n)
      o.querySelector('button').setAttribute('aria-pressed',!n)
      o.querySelector('output').textContent = n
      const input = o.querySelector('input')
      if (input) input.value = n
      o.querySelectorAll('rect').forEach((r, i) => r.toggleAttribute('data-on',i*step<n))
    }
  },signal)
}
// A short tone of the game, so that you hear how loud it is now
export const sample = async () => (await import('./sounds.js')).sample('wave')
