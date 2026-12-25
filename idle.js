// Work that can wait, for example building a 3D object that you will probably see soon. It comes
// in small pieces. They are done one after the other and only while the page is at rest: nobody
// touches it, nothing scrolls, no window is open and no tape is on its way.
const pause = time => new Promise(done => setTimeout(done,time))
const lists = new Map()
let touched = 0, working
const atRest = () => performance.now()-touched>450 && !document.hidden && !document.querySelector('.ritual,dialog[open]')

function notice() {
  for (const type of ['pointerdown','pointermove','wheel','touchmove','scroll','keydown']) {
    addEventListener(type,() => { touched = performance.now() },{capture:true,passive:true})
  }
}

// A new list takes the place of the old one with the same name. A piece that answers "false" is
// not finished yet and is asked again.
export async function later(name, pieces) {
  lists.set(name,[...pieces])
  if (working) return
  if (working===undefined) notice()
  working = true
  await pause(700)
  for (let next; next = [...lists.keys()].find(key => lists.get(key).length);) {
    await pause(atRest() ? 40 : 300)
    if (!atRest()) continue
    if (window.requestIdleCallback) await new Promise(free => requestIdleCallback(free,{timeout:500}))
    if (!atRest()) continue
    const list = lists.get(next)
    try { if (list[0]?.()!==false) list.shift() } catch (error) { console.warn('later',error); list.shift() }
  }
  working = false
}
