// The furnace on the way to the shop: two items go in, one comes out. The rules are in shop.js.
import { ink, outline } from './ink.js'
import { byId } from './items.js'
import { alloy, canMelt, melt, pass, places } from './shop.js'
import { shot, speaker, symbol, yields } from './view.js'

// A pot in the middle, and a channel to it from each side. Both glow as soon as something lies there.
const run = side => `<g class="phase-run" ${side ? 'transform="matrix(-1 0 0 1 520 0)"' : ''}><path d="M100 74h48q22 0 22 20v8" fill="none" stroke="#ff9a4d" stroke-width="7" stroke-linecap="round"/><path d="M100 74h48q22 0 22 20v8" fill="none" stroke="#ffe3a3" stroke-width="2.4" stroke-linecap="round"/></g>`
const groove = '<path d="M100 74h48q22 0 22 20v8M420 74h-48q-22 0-22 20v8" fill="none" stroke="#17152f" stroke-width="13" stroke-linecap="round"/>'
const kettle = `<path d="M158 112h204l-26 66q-5 14-20 14H204q-15 0-20-14z" fill="#6157ad"/><path d="M260 112h102l-26 66q-5 14-20 14h-56z" fill="#463e85"/><ellipse cx="260" cy="112" rx="104" ry="24" fill="#8b80dc"/>`
const pot = `<svg viewBox="0 0 520 200" aria-hidden="true"><defs><radialGradient id="phase-metal"><stop offset="0" stop-color="#fff2c4"/><stop offset=".45" stop-color="#ffb255"/><stop offset="1" stop-color="#d9482e"/></radialGradient><radialGradient id="phase-heat"><stop offset="0" stop-color="#ff9a4d" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient></defs>
  <ellipse class="phase-hot" cx="260" cy="116" rx="190" ry="84" fill="url(#phase-heat)"/>${outline(groove,4)}${groove}${run(0)}${run(1)}
  ${outline(kettle,5)}${kettle}<ellipse cx="260" cy="112" rx="90" ry="18" fill="#17142f" stroke="${ink}" stroke-width="4"/><ellipse class="phase-hot" cx="260" cy="113" rx="88" ry="17" fill="url(#phase-metal)"/></svg>`

export function furnace(root, g, {t, number, sound, done}) {
  const {pieces,title,tale} = speaker(t,number), calm = g.calm || matchMedia('(prefers-reduced-motion:reduce)').matches
  let picked = [], made = null, wanted = ''
  const card = b => `<article class="${byId[b.id].k}"><span class="phase-shot">${shot(b)}</span><div><h3>${title(b)} +${b.up}</h3><p class="phase-values">${pieces(yields(b))}</p></div><p>${tale(b)}</p></article>`
  function show(focus) {
    const two = picked.length===2, side = at => { const b = g.bag[picked[at]]; return `<button data-do="out" data-at="${at}" class="${b ? byId[b.id].k : ''}" ${b ? '' : 'disabled'} aria-label="${b ? `${title(b)}: ${t('Herausnehmen','Take out')}` : t('Leer','Empty')}">${b ? shot(b) : ''}</button>` }
    root.innerHTML = `<div class="phase-scene phase-forge"><header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t('Schmelzofen','Furnace')}</h2></header>
      <section><div class="phase-pot" ${made || picked.length>0 ? 'data-one' : ''} ${made || two ? 'data-two' : ''}>${pot}${made ? `<span class="phase-done ${byId[made.id].k}">${shot(made)}</span>` : side(0)+side(1)}</div>
      <div class="phase-deck">${made ? card(made) : two ? card(alloy(g.bag[picked[0]],g.bag[picked[1]])) : `<p>${t('Einmal im Lauf werden zwei Items zu einem. Es kann, was beide konnten, braucht nur einen Platz und ist eine Stufe besser.','Once in a run two items become one. It can do what both could, needs only one place and is one step better.')}</p>`}</div></section>
      <footer class="phase-lower"><div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${Array.from({length:places(g)},(_, at) => { const b = g.bag[at]; return b ? `<button data-do="in" data-at="${at}" class="${byId[b.id].k}" ${picked.includes(at) ? 'data-on' : ''} ${made || !canMelt(b) ? 'disabled' : ''} aria-pressed="${picked.includes(at)}" aria-label="${title(b)}" title="${title(b)}">${shot(b)}${b.up ? `<small>+${b.up}</small>` : ''}</button>` : '<span></span>' }).join('')}</div>
      <div>${made ? `<button class="phase-go" data-do="on">${t('Weiter','Continue')}${symbol('play')}</button>` : `<button class="phase-edge" data-do="on">${t('Nichts verschmelzen','Melt nothing')}</button><button class="phase-go" data-do="melt" ${two ? '' : 'disabled'}>${t('Verschmelzen','Melt')}</button>`}</div></footer></div>`
    const same = wanted && root.querySelector(wanted)
    ;(focus!=='start' && same && !same.disabled ? same : root.querySelector(made ? '.phase-go' : 'h2')).focus({preventScroll:true})
  }
  // Both slide into the pot, and a moment later the new one rises out of it.
  async function pour() {
    const box = root.querySelector('.phase-pot'), all = [...box.querySelectorAll('button')], {width} = box.getBoundingClientRect()
    root.inert = true
    sound('phase')
    if (!calm) await Promise.all(all.map((o, i) => o.animate([{transform:'none',opacity:1},{transform:`translate(${(i ? -1 : 1)*width*.2}px,0) scale(.8)`,opacity:1,offset:.55},{transform:`translate(${(i ? -1 : 1)*width*.385}px,${width*.13}px) scale(.3)`,opacity:0}],{duration:1000,easing:'cubic-bezier(.45,0,.4,1)',fill:'forwards'}).finished)).catch(() => {})
    root.inert = false
    if (!root.contains(box)) return
    made = melt(g,...picked)
    picked = []
    sound('prize')
    show()
    if (!calm) root.querySelector('.phase-done').animate([{transform:'translateY(70%) scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:900,easing:'cubic-bezier(.16,1,.3,1)'})
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    const what = b.dataset.do, at = Number(b.dataset.at)
    wanted = `[data-do="${what}"]`+(b.dataset.at===undefined ? '' : `[data-at="${at}"]`)
    if (what==='melt') return void pour()
    if (what==='on') {
      if (!made) pass(g)
      root.onclick = null
      return done()
    }
    if (what==='out') picked.splice(at,1)
    else if (picked.includes(at)) picked = picked.filter(n => n!==at)
    else picked = [...picked.slice(0,1),at] // a third one takes the place of the second
    sound('roll')
    show()
  }
  show('start')
}
