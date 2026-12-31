// How loud it is: the music of the turntable in PurpleOS and the sounds of Phase Shift. Both share
// this file, so a slider in the game and the same slider on the desktop always show the same.
const key = 'purpleos.volume', bars = 20, step = 100/bars
const kept = () => window.localStorage

export function load(storage = kept) {
  const values = {music:{n:100,off:false},game:{n:100,off:false}}
  try {
    const old = JSON.parse(storage().getItem(key))
    // Before there was a slider, the sounds of the game could only be on or off
    if (!old) values.game.off = storage().getItem('phase-shift.sound')==='off'
    else for (const [which,v] of Object.entries(values)) {
      const {n,off} = old[which] ?? {}
      if (n>0 && n<=100) v.n = Math.ceil(n/step)*step
      v.off = off===true
    }
  } catch {
    // Without storage it starts loud
  }
  return values
}
const values = load(), ears = new Set()

export const level = which => values[which].off ? 0 : values[which].n
// From 0 to 1. Ears hear steps, not sums: in the middle of the slider it should sound half as loud.
export const strength = which => (level(which)/100)**2
export function hear(tell, signal) {
  ears.add(tell)
  signal?.addEventListener('abort',() => ears.delete(tell))
}
export function setLevel(which, n) {
  const v = values[which]
  n = Math.max(0,Math.min(100,n))
  if (n===level(which)) return
  v.off = !n
  if (n) v.n = n
  try { kept().setItem(key,JSON.stringify(values)) } catch {}
  for (const tell of ears) tell(which)
}
// Silent and back to where it was. A slider that was pulled down to nothing comes back quietly.
export const toggle = which => setLevel(which,level(which) ? 0 : Math.max(values[which].n,25))

// A speaker with as many waves as it is loud
export const horn = '<svg class="volume-horn" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.5q1.8 2.5 0 5"/><path d="M18.2 7q3.6 5 0 10"/><path d="M16 9.5l5 5m0-5-5 5"/></svg>'
export const loud = n => Math.ceil(n/50)

const words = {de:{music:'Musik',game:'Spiel',mute:'stumm',all:'Lautstärke'},en:{music:'Music',game:'Game',mute:'muted',all:'Volume'}}
// The bars grow like on an old television. A real slider lies on top for keys and screen readers.
export function slider(which, lang, named = false) {
  const n = level(which), say = words[lang==='en' ? 'en' : 'de']
  return `<div class="volume" data-volume="${which}" data-loud="${loud(n)}"><button type="button" aria-pressed="${!n}" aria-label="${say[which]} ${say.mute}">${horn}</button>${named ? `<span>${say[which]}</span>` : ''}
    <span class="volume-bars"><svg aria-hidden="true" viewBox="0 0 ${bars*8-3} 26" preserveAspectRatio="none">${Array.from({length:bars},(_, i) => `<rect x="${i*8}" y="${20-i}" width="5" height="${6+i}" ${i*step<n ? 'data-on' : ''}/>`).join('')}</svg>
    <input type="range" min="0" max="100" step="${step}" value="${n}" aria-label="${say.all}: ${say[which]}"></span><output>${n}</output></div>`
}

// Makes all sliders work that are in root now or later. done: you let go of one.
export function wire(root, {signal, done = () => {}} = {}) {
  const box = e => e.target.closest?.('[data-volume]'), name = e => box(e).dataset.volume
  let held = null
  const drag = e => {
    const r = held.getBoundingClientRect()
    setLevel(held.parentNode.dataset.volume,Math.ceil((e.clientX-r.left-2)/r.width*bars)*step)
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
    const which = held.parentNode.dataset.volume
    held = null
    done(which)
  })
  on('input',e => { if (box(e)) setLevel(name(e),Number(e.target.value)) })
  on('change',e => { if (box(e)) done(name(e)) })
  on('click',e => {
    if (!box(e) || !e.target.closest('button')) return
    toggle(name(e))
    done(name(e))
  })
  hear(which => {
    const n = level(which)
    for (const o of root.querySelectorAll(`[data-volume=${which}]`)) {
      o.dataset.loud = loud(n)
      o.querySelector('button').setAttribute('aria-pressed',!n)
      o.querySelector('input').value = o.querySelector('output').textContent = n
      o.querySelectorAll('rect').forEach((r, i) => r.toggleAttribute('data-on',i*step<n))
    }
  },signal)
}
// A short tone of the game, so that you hear how loud it is now
export const sample = async () => (await import('./sounds.js')).sample('wave')
