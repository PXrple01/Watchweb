// Which colours the page wears: a design from the settings, your own mix, or the
// colours of the tape you put in. The fixed designs are at the top of style.css.
import { $, $$, t, icon, modal, dialog, notify, scoreText } from './ui.js'
import { palette, tapePalette, readability, repair, goal, isDark, groundAt, accentAt, sliderFor, spectrum, toHex } from './colors.js'
import { still, wipe } from './motion.js'
import { later } from './idle.js'
import { play } from './sound.js'
import { isFound } from './finds.js'

const page = document.documentElement
const read = key => { try { return localStorage.getItem('kassetto-'+key) } catch { return null } }
const write = (key,value) => { try { localStorage.setItem('kassetto-'+key,value) } catch {} }
const hex = value => /^#[0-9a-f]{6}$/i.test(value)
let mix = null, tint = read('tint')!=='off', playing = null
try { mix = JSON.parse(read('mix')) } catch {}
if (!hex(mix?.ground) || !hex(mix?.accent)) mix = null

export const designs = () => ({light:t('Hell','Light'),dark:t('Dunkel','Dark'),glut:t('Glut','Ember'),roehre:t('Röhre','Tube'),
  mitternacht:t('Mitternacht','Midnight'),neon:'Neon',own:t('Eigenes','My own'),...(isFound('konami') && {av1:'AV 1'})})

// A cover brings its own ink and dye. They are written in vhs/vhs.css and books/books.css.
const covers = new Map()
export function coverColors({kind, design:[print]}) {
  const key = kind+print
  if (!covers.has(key)) {
    const probe = document.createElement('i')
    probe.className = 'kt-'+kind
    probe.dataset.print = print
    probe.hidden = true
    document.body.append(probe)
    const style = getComputedStyle(probe)
    covers.set(key,['ink','dye','glint'].map(name => style.getPropertyValue('--kt-'+name).trim()))
    probe.remove()
  }
  return covers.get(key)
}
export const prepareColors = shows => later('colours',shows.map(show => () => { coverColors(show) }))

function dress(element, colors) {
  for (const name of ['bg','paper','ink','sub','accent','accent-text','on-accent','accent-bright','danger']) {
    if (colors) element.style.setProperty('--'+name,colors[name])
    else element.style.removeProperty('--'+name)
  }
}

// The ground of a design from the settings is written in style.css. To read it the browser has
// to work out the whole page, so that only happens once.
const grounds = {}
const ground = design => grounds[design] ??= getComputedStyle(document.body).getPropertyValue('--bg').trim()

// The design covers the whole page. A tape only colours what lies in the body.
// The recorder stands outside of it and always keeps the design.
function paint(draft) {
  const own = draft || page.dataset.theme==='own' && mix
  const dark = own ? isDark(own.ground) : page.dataset.theme!=='light'
  const tape = !draft && playing && tint
  page.dataset.tone = dark ? 'dark' : 'light'
  page.toggleAttribute('data-mixed',!!own || !['light','dark'].includes(page.dataset.theme))
  const mixed = own && palette(own.ground,own.accent), worn = tape && tapePalette(coverColors(playing),dark)
  dress(page,mixed)
  document.body.toggleAttribute('data-mixed',!!tape)
  dress(document.body,worn)
  $('meta[name=theme-color]').content = worn ? worn.bg : mixed ? mixed.bg : ground(page.dataset.theme)
}

// The page blends into the colours of the tape while the tape moves.
let blending
export function wear(show, softly) {
  playing = show
  if (softly && !still()) {
    page.classList.add('blending')
    clearTimeout(blending)
    blending = setTimeout(()=>page.classList.remove('blending'),800)
  }
  paint()
}

export function theme(value) {
  if (!Object.hasOwn(designs(),value) || value==='own' && !mix) value = 'light'
  page.dataset.theme = value
  paint()
  for (const button of $$('.themes button')) button.setAttribute('aria-pressed',button.dataset.theme===value)
  const own = $('.themes [data-theme=own]')
  own.classList.toggle('empty',!mix)
  if (mix) for (const [name,color] of [['--bg',mix.ground],['--accent',mix.accent]]) own.style.setProperty(name,color)
  $('.themes [data-theme=av1]').hidden = !designs().av1
  $('#design').textContent = designs()[value]
  $('#mix').hidden = value!=='own'
}

export function choose(value) {
  theme(value)
  write('theme',value)
}

function updateTint() {
  $('#tint').setAttribute('aria-checked',tint)
  $('#tint small').textContent = tint ? t('Serienseite wie die Hülle','Series page matches the cover') : t('Überall dein Design','Your design everywhere')
}

export function localizeTheme() {
  for (const dot of $$('.themes button')) {
    dot.title = designs()[dot.dataset.theme] ?? ''
    dot.setAttribute('aria-label',dot.title)
  }
  $('#mix').title = t('Eigenes Design ändern','Edit your design')
  $('#mix').setAttribute('aria-label',$('#mix').title)
  updateTint()
  theme(page.dataset.theme)
}

$('#tint').onclick = () => {
  tint = !tint
  write('tint',tint ? 'on' : 'off')
  play('toggle')
  updateTint()
  wear(playing,true)
}
$('#mix').onclick = () => openMixer()
for (const button of $$('.themes button')) button.onclick = () => {
  const value = button.dataset.theme, current = page.dataset.theme
  if (value==='own' && (!mix || current==='own')) return openMixer()
  if (value===current) return
  wipe(button,()=>choose(value))
  if (playing && tint) notify(t('Diese Seite trägt die Farben der Kassette. Dein Design siehst du auf den anderen Seiten.','This page wears the colours of the tape. You will see your design on the other pages.'))
}

// The two colours of the design in use are a good place to start mixing.
function current() {
  const style = getComputedStyle($('.themes [aria-pressed=true]'))
  return ['--bg','--accent'].map(name => {
    const value = style.getPropertyValue(name).trim()
    return hex(value) ? value : '#'+value.match(/\d+/g).slice(0,3).map(part=>Number(part).toString(16).padStart(2,'0')).join('')
  })
}

export function openMixer() {
  // Start with something readable. The warning is for your own experiments.
  let [ground,accent] = mix ? [mix.ground,mix.accent] : repair(...current())
  let places = [ground,accent].map(sliderFor), saved = false, waiting
  dialog(t('Eigenes Design','Your own design'),`
    <div class="mix-preview" aria-hidden="true">
      <span class="mix-brand">Kassetto</span>
      <span class="mix-card"><b>${t('Folge 63','Episode 63')}</b><small>${t('62 von 1180 gesehen','62 of 1180 watched')}</small><i><u></u></i></span>
      <span class="btn primary">${icon('play')}${t('Weiter','Next')}</span>
    </div>
    <div class="tones" role="group" aria-label="${t('Helligkeit','Brightness')}">
      <button data-dark="true">${t('Dunkel','Dark')}</button><button data-dark="false">${t('Hell','Light')}</button>
    </div>
    ${[t('Hintergrund','Background'),t('Kräftige Farbe','Strong colour')].map((name,i)=>`<div class="mix-row">
      <input type="color" aria-label="${name} · ${t('genau wählen','pick exactly')}" title="${t('Farbe genau wählen','Pick an exact colour')}">
      <label><span>${name}</span><input type="range" min="0" max="${spectrum}" ${i ? '' : 'autofocus'}></label>
    </div>`).join('')}
    <div class="readability" role="status">
      <strong></strong>
      <span><b>${t('Lesbarkeit','Readability')}</b><small></small></span>
      <button class="fix" hidden>${t('Lesbar machen','Make readable')}</button>
      <i class="scale"><u></u></i>
    </div>
    <div class="designer-footer">
      <button class="btn muted roll">${icon('dices')}${t('Würfeln','Surprise me')}</button>
      <button class="btn primary save">${icon('check')}${t('Übernehmen','Apply')}</button>
    </div>`,'mixer')
  const [pickers,sliders] = ['color','range'].map(type => $$(`input[type=${type}]`,modal))
  const ramp = (light,strength) => 'linear-gradient(90deg,'+[toHex([light,0,0]),...Array.from({length:13},(_,i)=>toHex([light,strength,i*30])+' '+((25+i*30)/spectrum*100).toFixed(1)+'%')].join()+')'
  sliders[1].style.setProperty('--ramp',ramp(.7,.17))

  function update() {
    const dark = isDark(ground), value = readability(palette(ground,accent)), low = value<goal
    // Many moves of the slider can arrive within one picture.
    waiting ??= requestAnimationFrame(()=>{ waiting = null; if (modal.open && !saved) paint({ground,accent}) })
    for (const [i,color] of [ground,accent].entries()) {
      pickers[i].value = color
      sliders[i].value = places[i]
      sliders[i].style.setProperty('--thumb',color)
    }
    sliders[0].style.setProperty('--ramp',ramp(dark ? .34 : .9,.07))
    for (const button of $$('.tones button',modal)) button.setAttribute('aria-pressed',button.dataset.dark===String(dark))
    // Round down. 5.98 must not look like a 6.
    $('.readability strong',modal).textContent = scoreText(Math.floor(value*10)/10)
    $('.readability small',modal).textContent = low ? t('Unter 6,0. Das wird schwer zu lesen.','Below 6.0. This will be hard to read.') :
      value>=8 ? t('Sehr gut lesbar','Very easy to read') : t('Gut lesbar','Easy to read')
    $('.readability',modal).classList.toggle('low',low)
    $('.scale u',modal).style.width = Math.min(100,value/12*100)+'%'
    $('.fix',modal).hidden = !low
  }
  function slide() {
    ground = groundAt(places[0],isDark(ground))
    accent = accentAt(places[1],ground)
    update()
  }
  sliders.forEach((slider,i)=>{ slider.oninput = () => { places[i] = slider.valueAsNumber; slide() } })
  pickers.forEach((picker,i)=>{ picker.oninput = () => {
    if (i) accent = picker.value
    else ground = picker.value
    places[i] = sliderFor(picker.value)
    update()
  } })
  for (const button of $$('.tones button',modal)) button.onclick = () => {
    ground = groundAt(places[0],button.dataset.dark==='true')
    accent = accentAt(places[1],ground)
    play('toggle')
    update()
  }
  $('.fix',modal).onclick = () => { [ground,accent] = repair(ground,accent); update(); $('.save',modal).focus() }
  $('.roll',modal).onclick = () => {
    const hue = Math.random()*360, steps = [35,120,150,180,210,240,325]
    let second = (hue+steps[Math.floor(Math.random()*steps.length)])%360
    // Yellow has to be so dark on a light ground that it turns into mud.
    if (!isDark(ground) && second>48 && second<128) second = (second+110)%360
    places = [25+hue,25+second]
    play('hop')
    slide()
  }
  $('.save',modal).onclick = () => {
    saved = true
    mix = {ground,accent}
    // The colours are saved as well. The next visit can paint them at once.
    write('mix',JSON.stringify({...mix,dark:isDark(ground),colors:palette(ground,accent)}))
    modal.close()
    choose('own')
    play('mark')
  }
  modal.addEventListener('close',()=>{ if (!saved) paint() },{once:true})
  update()
}
