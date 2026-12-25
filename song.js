// The Tonspur on the page itself: the button with the name of a song and the way into it. The
// song and its band live in soundtrack/ and only load when somebody wants to listen.
import { $, t, icon, notify } from './ui.js'
import { still, glide } from './motion.js'
import { play } from './sound.js'

const names = {
  onepiece:['Seemannslied','Sea shanty'], naruto:['Blätterwind','Leaf wind'], bleach:['Klingentanz','Blade dance'],
  ippo:['Noch eine Runde','One more round'], monster:['Spieluhr','Music box'], fmab:['Uhrwerk','Clockwork'],
  bluelock:['Flutlicht','Floodlight'], pickmeup:['Highscore','High score'], overgeared:['Schmiedelied','Song of the forge']
}
// Everything that you add yourself gets one of the evening tunes, see soundtrack/styles.js.
export const songName = ({kind}) => t(...(names[kind] ?? ['Abendrunde','Evening round']))

// The portable page brings the files along.
const load = () => import(window.kassettoAssets?.['soundtrack/index.js'] ?? './soundtrack/index.js')

// What this device knows: when you last heard a song to its end, whether you have pulled a tape
// before, your best rounds of playing along, the level you like, and how late this screen is.
const key = 'kassetto-soundtrack'
const remembered = () => { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }
const remember = change => { try { localStorage.setItem(key,JSON.stringify({...remembered(),...change})) } catch {} }
// The part of it that belongs to one song. The song of a year has a name as well, see rewind/tape.js.
export function memoryOf(id) {
  const {heard,pulled,best,level,lag} = remembered(), memory = {heard:heard?.[id],pulled,best:best?.[id],level,lag,
    finished:() => remember({heard:{...remembered().heard,[id]:Date.now()}}),
    learned:() => remember({pulled:true}),
    played(level, round) {
      memory.best = {...memory.best,[level]:round}
      remember({best:{...remembered().best,[id]:memory.best}})
    },
    chose:level => remember({level:memory.level = level}),
    tuned:lag => remember({lag:memory.lag = Math.round(lag*1000)/1000})
  }
  return memory
}

// A song begins with your first check mark. Until then there is nothing to hear.
const silent = show => !Object.keys(show.seen).length
export function songButton(show) {
  const name = songName(show), label = t('Tonspur: ','Soundtrack: ')+name
  return `<button class="song glass" title="${label}" aria-label="${label}" ${silent(show) ? 'hidden' : ''}>${icon('music')}<span>${name}</span></button>`
}
export function offerSong(show) {
  const button = $('.scene .song'), before = button.hidden
  button.onclick = () => openSong(show,button)
  button.hidden = silent(show)
  if (before && !button.hidden && !still()) button.animate([{opacity:0,transform:'translateX(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:glide})
}

async function openSong(show, button) {
  if (button.ariaBusy==='true') return
  button.ariaBusy = 'true'
  play('toggle')
  try {
    const {openSoundtrack} = await load()
    await openSoundtrack(show,songName(show),memoryOf(show.id))
  } catch {
    // Offline before the first use
    notify(t('Für die Tonspur brauchst du beim ersten Mal Internet.','You need to be online to listen for the first time.'))
  }
  button.ariaBusy = null
}
