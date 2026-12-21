import { createProp, propChoices } from './props/index.js'
import { tracker, markThrough, historyRows, setSource, parseSource, slugFor, addProviderStills } from './tracker.js'

const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector))
const asset = path => window.kassettoAssets?.[path] ?? path
const icon = name => `<svg class="icon icon-${name}" aria-hidden="true"><use href="${asset('assets/icons.svg')}#icon-${name}"></use></svg>`
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const modal = $('#modal')
const library = $('#library')
const filter = $('#filter select')
const pages = {watchlist:'Meine Watchlist', favoriten:'Favoriten', verlauf:'Verlauf'}
const pageName = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'watchlist'
const all = []
const active = () => all.filter(show => !show.removed)
const storageKey = 'kassetto-v1'

let noticeTimer
function notify(message) {
  const notice = $('#notice')
  notice.textContent = message
  notice.classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => notice.classList.remove('show'), 2600)
}

function save() {
  const data = all.map(({id, name, episodes, seen, favorite, removed, design, source}) =>
    ({id, name, total:episodes.length, seen, favorite, removed, design, source}))
  try { localStorage.setItem(storageKey, JSON.stringify(data)) }
  catch { notify('Speichern nicht möglich. Änderungen gelten nur für diese Sitzung.') }
}

function theme(value) {
  document.documentElement.dataset.theme = value
  for (const button of $$('.themes button')) button.setAttribute('aria-pressed', button.dataset.theme === value)
}

function dialog(title, html, type = '') {
  modal.className = type
  modal.innerHTML = `<div class="dialog-top"><h2 id="modal-heading">${escape(title)}</h2>
    <button class="close" aria-label="Schließen">${icon('x')}</button></div>${html}`
  $('.close', modal).onclick = () => modal.close()
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
const banners = {
  onepiece: [['onepiece','Ruffy'],['sea','Flying Lamb'],['sword','Zorro']],
  naruto: [['naruto','Naruto'],['leaf','Konoha'],['night','Kakashi']],
  custom: [['train','Küstenbahn'],['mountain','Fuji'],['city','Tokio']]
}
const imageFor = banner => asset('assets/' + banner[0] + '.webp')
const shelfLink = show => '#serie/' + show.id
const episodeTarget = 'target="_blank" rel="noopener noreferrer"'
let destroyScene
let refreshDetail

function openSeries(show) {
  modal.close()
  location.hash = shelfLink(show)
}

function render() {
  destroyScene?.()
  destroyScene = refreshDetail = null
  const page = pageName()
  const show = active().find(s => shelfLink(s) === location.hash)
  for (const link of $$('nav a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  $('.page-title').hidden = !!show
  $('.actions').hidden = page === 'verlauf'
  $('h1').textContent = pages[page]
  document.title = (show?.name ?? pages[page]) + ' · Kassetto'
  $('#filter span').textContent = filter.selectedOptions[0].text
  library.replaceChildren()
  library.className = show ? 'series' : ''
  if (show) return renderDetail(show)
  if (page === 'verlauf') return renderHistory()
  const items = active().filter(show => page !== 'favoriten' || show.favorite)
  const visible = items.filter(s => filter.value === 'all' || tracker(s).status === filter.value)
  if (!visible.length) {
    const empty = items.length ? 'Keine Serie mit diesem Status' :
      page === 'favoriten' ? 'Noch keine Favoriten' : 'Deine Watchlist ist leer'
    return blank(empty, items.length ? 'Alle Serien anzeigen' : active().length ? 'Zur Watchlist' : 'Serie hinzufügen', () => {
      filter.value = 'all'
      if (items.length) render()
      else if (!active().length) addShow()
      else location.hash = 'watchlist'
    })
  }
  const shelf = document.createElement('div')
  shelf.className = 'shelf'
  for (const show of visible) {
    const tape = window.createTape(show.kind, tracker(show).count, show.episodes.length, show.design[0], show.name)
    tape.title = show.name + ' · Alle Folgen'
    tape.onclick = () => openSeries(show)
    shelf.append(tape)
  }
  library.append(shelf)
}

function blank(text, label, action) {
  library.innerHTML = `<div class="blank"><h2>${text}</h2><button class="btn muted">${label}</button></div>`
  $('button', library).onclick = action
}

function renderHistory() {
  const rows = historyRows(active())
  if (!rows.length) return blank('Noch keine Folge gesehen', 'Zur Watchlist', () => { location.hash='watchlist' })
  library.innerHTML = '<div class="history-list"></div>'
  const list = $('.history-list')
  let index = 0
  function more() {
    $('.load', list)?.remove()
    for (const {show,episode,time} of rows.slice(index, index + 50)) {
      list.insertAdjacentHTML('beforeend', `<a href="${episode.url}" ${episodeTarget}>
        <span><small>${escape(show.name)} · Folge ${episode.n}</small>${escape(episode.title)}</span>
        <time>${new Date(time).toLocaleDateString('de-DE')}</time>${icon('chevron-right')}</a>`)
    }
    index += 50
    if (index < rows.length) {
      list.insertAdjacentHTML('beforeend','<button class="load">Mehr anzeigen</button>')
      $('.load',list).onclick = more
    }
  }
  more()
}

function mountObject(button, show) {
  const variant = show.design[2]
  const prop = propChoices[show.kind][variant]
  const canvas = $('canvas',button)
  const model = createProp(canvas,show.kind,variant)
  if (!model) {
    canvas.hidden = true
    const img = $('img',button)
    img.src = asset(prop.image)
    img.hidden = false
  }
  let touch = false
  function reveal(open) {
    button.setAttribute('aria-expanded', open)
    model?.setOpen(open)
    if (!model) $('.flat-number', button).hidden = !open
  }
  button.dismiss = () => reveal(false)
  button.onpointerenter = e => { if (e.pointerType === 'mouse') reveal(true) }
  button.onpointerleave = e => { if (e.pointerType === 'mouse') reveal(false) }
  button.onpointerdown = e => { touch = e.pointerType !== 'mouse' }
  button.onfocus = () => { if (button.matches(':focus-visible') && !touch) reveal(true) }
  button.onblur = () => { touch = false; reveal(false) }
  button.onkeydown = () => { touch = false }
  button.onclick = event => {
    if (event.detail && touch && button.getAttribute('aria-expanded') !== 'true') {
      event.preventDefault()
      reveal(true)
    }
  }
  destroyScene = () => model?.destroy()
  return episode => {
    model?.setEpisode(episode.n)
    button.href = episode.url
    button.setAttribute('aria-label', `${prop.name} · Folge ${episode.n} bei AniWorld öffnen`)
    $('.flat-number',button).textContent = 'Folge ' + episode.n
  }
}

function renderDetail(show) {
  const banner = banners[show.kind][show.design[1]]
  const {kind, episodes, source} = show
  library.innerHTML = `
    <div class="crumbs">
      <a href="#watchlist">${icon('arrow-left')}Watchlist</a>
      <button class="btn muted change">${icon('sliders-horizontal')}Gestaltung</button>
    </div>
    <article class="${kind}" aria-label="${escape(show.name)}">
      <div class="scene">
        <img class="art" src="${imageFor(banner)}" alt="${banner[1]}">
        <div class="scene-actions">
          <button class="like glass" aria-label="Favorit">${icon('heart')}</button>
          <button class="more glass" aria-expanded="false" aria-label="Serienoptionen">${icon('ellipsis')}</button>
        </div>
        <div class="details">
          <h1>${kind === 'custom' ? escape(show.name) :
            `<img class="logo" src="${asset('assets/' + kind + '-logo.' + (kind === 'onepiece' ? 'webp' : 'png'))}" alt="${escape(show.name)}">`}</h1>
          <button class="progress" title="Fortschritt bearbeiten">
            <span class="meter-text"><span class="numbers"></span><span class="percent"></span></span>
            <span class="rail"><span></span></span>
          </button>
          <div class="episode-actions">
            <a class="next" ${episodeTarget}></a>
            <button class="episodes glass" title="Zur nächsten offenen Folge springen" aria-label="Zur nächsten offenen Folge springen">${icon('list-video')}</button>
          </div>
        </div>
        <a class="prop" aria-expanded="false" ${episodeTarget}>
          <canvas aria-hidden="true"></canvas><img alt="" hidden><span class="flat-number" hidden></span>
        </a>
      </div>
      <div class="menu" hidden>
        <button data-act="progress">${icon('pencil')}Fortschritt ändern</button>
        <button data-act="expand">${icon('expand')}Panorama ansehen</button>
        ${kind==='custom'?`<button data-act="source">${icon('film')}Quelle bearbeiten</button>`:''}
        <button data-act="remove">${icon('trash-2')}Entfernen</button>
      </div>
    </article>
    <section class="chapters">
      <div class="episode-header">
        <h2>Folgen</h2>
        <label class="field">${icon('search')}<input type="search" aria-label="Folge suchen" placeholder="Folge oder Titel"></label>
        <select aria-label="Staffel wählen">
          <option value="all">Alle Staffeln</option>
          ${source.seasons.map((length,i)=>`<option value="${i+1}">Staffel ${i+1} · ${length}</option>`).join('')}
        </select>
      </div>
      <div class="grid"></div>
      <div class="pages" hidden>
        <button class="btn muted prev" aria-label="Vorherige Folgen">${icon('chevron-left')}</button>
        <span></span>
        <button class="btn muted after" aria-label="Weitere Folgen">${icon('chevron-right')}</button>
      </div>
    </section>`
  const updateProp = mountObject($('.prop'),show)
  const favorite = $('.like')
  const rows = $('.grid')
  const select = $('.episode-header select')
  const input = $('.episode-header input')
  const pager = $('.pages')
  const size = 24
  let page = Math.floor((tracker(show).next - 1) / size)

  function update() {
    const {count,total,next,status} = tracker(show)
    const percent = Math.floor(count * 1000 / total) / 10
    favorite.setAttribute('aria-pressed', !!show.favorite)
    favorite.title = show.favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'
    $('.numbers').textContent = `${count} / ${total} ${total===1?'Folge':'Folgen'}`
    $('.percent').textContent = percent.toLocaleString('de-DE') + ' %'
    $('.rail span').style.width = (100 * count / total) + '%'
    $('.progress').setAttribute('aria-label', `${count} von ${total} Folgen gesehen. Fortschritt bearbeiten`)
    $('.next').innerHTML = icon('play') + 'Folge ' + next
    $('.next').href = episodes[next-1].url
    $('.next').title = 'Bei AniWorld öffnen'
    updateProp(episodes[next-1])
    for (const card of $$('.ep',rows)) {
      const n = Number(card.dataset.n)
      const seen = !!show.seen[n]
      card.classList.toggle('seen', seen)
      card.classList.toggle('up-next', status !== 'done' && n === next)
      const toggle = $('button',card)
      toggle.title = seen ? 'Als ungesehen markieren' : 'Als gesehen markieren'
      toggle.setAttribute('aria-pressed',seen)
      toggle.setAttribute('aria-label','Folge '+n+' gesehen')
    }
  }
  function draw() {
    const q = input.value.toLowerCase().trim()
    const matches = episodes.filter(ep => {
      if (q) return /^\d+$/.test(q) ? ep.n === Number(q) : ep.title.toLowerCase().includes(q)
      return select.value === 'all' || ep.season === Number(select.value)
    })
    const last = Math.max(0, Math.ceil(matches.length / size)-1)
    page = Math.min(last,Math.max(0,page))
    const start = page * size
    const chunk = matches.slice(start,start+size)
    rows.innerHTML = chunk.map(ep => `
      <div class="ep" data-n="${ep.n}">
        <a href="${ep.url}" ${episodeTarget} title="Bei AniWorld öffnen · Staffel ${ep.season}, Episode ${ep.number}">
          <span class="thumb">
            <span class="still">${icon('film')}</span>
            <span class="play">${icon('play')}</span>
          </span>
          <span class="ep-info"><small>Folge ${ep.n}</small>${escape(ep.title)}</span>
        </a>
        <button class="mark">${icon('check')}</button>
      </div>`).join('') || '<p>Keine passende Folge gefunden.</p>'
    for (const [i,el] of $$('.still',rows).entries()) loadStill(el,chunk[i].stills)
    pager.hidden = last === 0
    $('.prev',pager).disabled = page===0
    $('.after',pager).disabled = page===last
    $('span',pager).textContent = `${start+1} – ${start+chunk.length} von ${matches.length}`
    update()
  }
  function jump() {
    const n = tracker(show).next
    select.value = 'all'
    input.value = ''
    page = Math.floor((n-1)/size)
    draw()
    const link = $(`[data-n="${n}"] a`,rows)
    link.focus({preventScroll:true})
    link.scrollIntoView({block:'center'})
  }
  refreshDetail = jump
  input.oninput = () => { page=0; select.value='all'; draw() }
  select.onchange = () => { page=0; input.value=''; draw() }
  pager.onclick = e => {
    const button = e.target.closest('button')
    if (!button) return
    page += button.classList.contains('after') ? 1 : -1
    draw()
    $('.chapters').scrollIntoView()
    $('.ep a', rows).focus({preventScroll:true})
  }
  rows.onclick = e => {
    const toggle = e.target.closest('.mark')
    if (!toggle) return
    const n = toggle.parentNode.dataset.n
    if (show.seen[n]) delete show.seen[n]
    else show.seen[n] = Date.now()
    save()
    update()
  }
  favorite.onclick = () => {
    show.favorite = !show.favorite
    save()
    update()
  }
  $('.episodes').onclick = jump
  $('.progress').onclick = () => editProgress(show)
  $('.change').onclick = () => customize(show)
  setupMenu(show, banner)
  draw()
  findStills(show).then(() => {
    if (!rows.isConnected) return
    for (const card of $$('.ep', rows)) {
      loadStill($('.still',card), episodes[Number(card.dataset.n)-1].stills)
    }
  })
}

function loadStill(el, sources = []) {
  if (!sources.length || el.dataset.source === sources[0]) return
  el.dataset.source = sources[0]
  $('img',el)?.remove()
  el.classList.remove('loaded')
  const img = new Image()
  img.loading = 'lazy'
  img.alt = ''
  img.referrerPolicy = 'no-referrer'
  let i = 0
  img.onload = () => el.classList.add('loaded')
  img.onerror = () => {
    if (i < sources.length && img.isConnected) img.src = sources[i++]
    else img.remove()
  }
  el.append(img)
  img.src = sources[i++]
}

// Keep the catalog usable while checking for newer provider thumbnails.
const mediaIds = {onepiece:21, naruto:1735}
function findStills(show) {
  return show.stillRequest ??= fetchProviderStills(show.kind, show.name, show.episodes)
}

async function fetchProviderStills(kind, name, episodes) {
  try {
    const id = mediaIds[kind]
    const query = 'query($id:Int,$name:String){ Media(id:$id,search:$name,type:ANIME){ id title{english romaji native} streamingEpisodes{title thumbnail site} } }'
    const res = await fetch('https://graphql.anilist.co', {
      method:'POST', referrerPolicy:'no-referrer', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query,variables:id ? {id} : {name}})
    })
    if (!res.ok) return
    const media = (await res.json()).data?.Media
    if (!media) return
    if (id ? media.id !== id : !Object.values(media.title).some(s => s?.toLowerCase()===name.toLowerCase())) return
    addProviderStills(episodes, media.streamingEpisodes)
  } catch { /* Offline or unavailable. Keep the saved stills. */ }
}

function closeMenus() {
  for (const button of $$('.more[aria-expanded="true"]')) {
    button.setAttribute('aria-expanded', false)
    button.closest('article').querySelector('.menu').hidden = true
  }
}
function setupMenu(show,banner) {
  const more = $('.more')
  const menu = $('.menu')
  more.onclick = () => {
    const open = menu.hidden
    more.setAttribute('aria-expanded',open)
    menu.hidden = !open
    if (open) $('button',menu).focus()
  }
  menu.onkeydown = e => { if (e.key === 'Escape') more.focus() }
  menu.onfocusout = e => {
    if (!menu.contains(e.relatedTarget) && e.relatedTarget !== more) closeMenus()
  }
  menu.onclick = e => {
    const action = e.target.closest('button')?.dataset.act
    if (!action) return
    closeMenus()
    more.focus()
    if (action === 'progress') editProgress(show)
    if (action === 'remove') removeShow(show)
    if (action === 'source') addShow(show)
    if (action === 'expand') dialog(show.name, `<img class="full-art" src="${imageFor(banner)}" alt="${banner[1]}">`, 'wide')
  }
}
function editProgress(show) {
  const {total,next,status} = tracker(show)
  dialog(show.name, `
    <form>
      <label>Bis einschließlich Folge gesehen
        <input type="number" autofocus min="0" max="${total}" required value="${status === 'done' ? total : next-1}">
      </label>
      <div class="shortcuts"><button type="button" value="0">Zurücksetzen</button>
        <button type="button" value="${total}">Alle ${total} gesehen</button></div>
      <p>Ersetzt den bisherigen Sehstand. Spätere Folgen werden als ungesehen markiert.</p>
      <button class="btn primary">Fortschritt speichern</button>
    </form>`)
  const input = $('input', modal)
  for (const button of $$('.shortcuts button', modal)) button.onclick = () => { input.value = button.value }
  $('form',modal).onsubmit = e => {
    e.preventDefault()
    markThrough(show, input.valueAsNumber)
    save()
    modal.close()
    refreshDetail()
  }
}

function removeShow(show) {
  dialog('Serie entfernen?', `<p>${escape(show.name)} aus deiner Watchlist entfernen? Du kannst die Serie mit deinem Sehstand wieder hinzufügen.</p>
    <button class="btn primary">Entfernen</button>`)
  $('.primary',modal).onclick = () => {
    show.removed = true
    save()
    modal.close()
    location.hash='watchlist'
  }
}

function customShow(data) {
  const source = data.source || {slug:slugFor(data.name),seasons:[data.total]}
  const episodes = Array.from({length:data.total}, (_,i) => ({n:i+1, title:'Episode ' + (i+1)}))
  return setSource({seen:{}, design:[0,0,0], favorite:false, ...data, episodes,kind:'custom'},source)
}

function addShow(existing = null) {
  const removed = existing ? [] : all.filter(s => s.removed)
  dialog(existing ? 'Quelle bearbeiten' : 'Serie hinzufügen', `
    <form>
      <label>Serientitel<input name="series" maxlength="60" placeholder="Titel eingeben" required autofocus></label>
      <label>AniWorld-Link<input type="url" name="source" placeholder="https://aniworld.to/anime/…" required></label>
      <label>Folgen je Staffel<input name="counts" placeholder="z. B. 12, 24, 12" required>
        <small>Für jede Staffel die Anzahl der Folgen mit Komma trennen.</small>
      </label>
      <button class="btn primary">${existing ? 'Speichern' : 'Gestaltung wählen'}</button>
    </form>
    ${removed.length ? '<h3>Wieder hinzufügen</h3><div class="results"></div>' : ''}`)
  for (const show of removed) {
    const button = document.createElement('button')
    button.innerHTML = escape(show.name) + icon('plus')
    button.onclick = () => {
      show.removed = false
      save()
      openSeries(show)
    }
    $('.results',modal).append(button)
  }
  const form = $('form',modal)
  const {series, counts, source} = form.elements
  let typed = !!existing
  if (existing) {
    series.value = existing.name
    counts.value = existing.source.seasons.join(', ')
    source.value = 'https://aniworld.to/anime/' + existing.source.slug
  }
  form.oninput = e => {
    if (e.target===source) typed=!!source.value
    if (e.target===series && !typed) source.value='https://aniworld.to/anime/' + slugFor(series.value)
    for (const el of [series,counts,source]) el.setCustomValidity('')
  }
  form.onsubmit = e => {
    e.preventDefault()
    const name=series.value.trim()
    const mapping = parseSource(source.value,counts.value)
    const total = mapping?.seasons.reduce((sum,n) => sum+n,0)
    const duplicate = all.find(s=>s!==existing && s.name.toLowerCase()===name.toLowerCase())
    if (!name) series.setCustomValidity('Bitte gib einen Titel ein.')
    else if (duplicate) series.setCustomValidity(duplicate.removed ? 'Wähle die Serie unten aus.' : 'Diese Serie ist bereits in deiner Watchlist.')
    else if (!parseSource(source.value,'1')) source.setCustomValidity('Bitte eine AniWorld-Serienadresse eintragen.')
    else if (!mapping) counts.setCustomValidity('Gib positive ganze Zahlen mit maximal 9999 Folgen insgesamt ein.')
    else if (existing && Object.keys(existing.seen).some(n=>Number(n)>total)) counts.setCustomValidity('Gespeicherte Folgen liegen außerhalb der neuen Gesamtzahl.')
    if (!form.reportValidity()) return
    const updated = customShow({id:existing?.id ?? 's'+Date.now(), name, total, source:mapping, seen:existing?.seen || {}})
    if (existing) {
      Object.assign(existing,updated,{design:existing.design, favorite:existing.favorite, stillRequest:null})
      save()
      modal.close()
      render()
    } else customize(updated,true)
  }
}

function customize(show,adding=false) {
  const {kind} = show
  const draft = [...show.design]
  const lists = [window.coverChoices[kind], banners[kind].map(b=>b[1]), propChoices[kind].map(p=>p.name)]
  const {count,total} = tracker(show)
  dialog('Gestaltung',`
    <div class="chooser">
    ${lists.map((section,i)=>`<section>
      <h3>${['VHS-Cover','Banner','3D-Objekt'][i]}</h3>
      <div class="options">
        ${section.map((name,j)=>`<div class="option">
          <div class="sample"></div>
          <span>${name}</span></div>`).join('')}
      </div>
    </section>`).join('')}
    </div>
    <div class="designer-footer">
      <button class="btn muted turn">${icon('rotate-ccw')}Umdrehen</button>
      <button class="btn primary save">${icon('check')}${adding?'Hinzufügen':'Übernehmen'}</button>
    </div>`, 'designer')
  const tapes = []
  $$('.options',modal).forEach((group,i)=>{
    const buttons = $$('.option',group).map((option,j)=>{
      const sample = $('.sample',option)
      const button = i===0 ? window.createTape(kind,count,total,j,show.name) : document.createElement('button')
      if (i===0) tapes.push(button)
      else {
        const image = new Image()
        image.alt=''
        image.src = i===1 ? imageFor(banners[kind][j]) : asset(propChoices[kind][j].image)
        button.append(image)
      }
      button.setAttribute('aria-label', lists[i][j])
      button.onclick = () => { draft[i]=j; highlight() }
      sample.append(button)
      option.onclick = event => { if (!button.contains(event.target)) button.click() }
      return button
    })
    function highlight() {
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===draft[i]))
    }
    highlight()
  })
  let flipped=false
  $('.turn',modal).onclick = () => {
    flipped=!flipped
    tapes.forEach(t=>t.turn(flipped))
  }
  $('.save',modal).onclick = () => {
    show.design=draft
    if (adding) all.push(show)
    save()
    if (adding) openSeries(show)
    else {
      modal.close()
      render()
      $('.change').focus({preventScroll:true})
    }
  }
}

function findShow() {
  dialog('Serie suchen', `
    <label class="field">${icon('search')}<input type="search" aria-label="Serientitel" placeholder="In deiner Watchlist suchen" autofocus></label>
    <div class="results"></div>`)
  const input = $('input',modal)
  const results = $('.results',modal)
  input.oninput = () => {
    results.replaceChildren()
    const matches = active().filter(show => show.name.toLowerCase().includes(input.value.toLowerCase().trim()))
    for (const show of matches) {
      const row = document.createElement('button')
      row.innerHTML = escape(show.name) + icon('chevron-right')
      row.onclick = () => openSeries(show)
      results.append(row)
    }
    if (!matches.length) results.innerHTML = '<p>Keine Serie gefunden.</p>'
  }
  input.onkeydown = e => { if (e.key === 'Enter') $('button',results)?.click() }
  input.oninput()
}

async function start() {
  let state = []
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(saved)) state = saved
  } catch { notify('Gespeicherte Daten konnten nicht geladen werden.') }

  const [sources,onepiece,naruto] = await Promise.all(['aniworld','onepiece','naruto'].map(async id => {
    const response = await fetch(asset('data/'+id+'.json'))
    if (!response.ok) throw new Error('Katalog fehlt: '+id)
    return response.json()
  }))
  for (const [id,name,episodes] of [['onepiece','One Piece',onepiece],['naruto','Naruto Shippuden',naruto]]) {
    const saved = state.find(s => s.id === id)
    all.push(setSource({id, kind:id, name, episodes, design:saved?.design || [0,0,0],
      favorite:!!saved?.favorite, removed:!!saved?.removed, seen:saved?.seen ?? {}}, sources[id]))
  }
  for (const item of state) if (/^s\d+$/.test(item.id)) all.push(customShow(item))
  render()
}

for (const el of $$('i[data-icon]')) el.outerHTML = icon(el.dataset.icon)
theme(document.documentElement.dataset.theme || 'light')
for (const button of $$('.themes button')) button.onclick = () => {
  theme(button.dataset.theme)
  try { localStorage.setItem('kassetto-theme', button.dataset.theme) } catch {}
}
$('#search').onclick = findShow
$('#add').onclick = () => addShow()
filter.onchange = render
window.onhashchange = () => {
  window.scrollTo(0,0)
  modal.close()
  filter.value = 'all'
  render()
}
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeMenus()
    for (const prop of $$('.prop[aria-expanded="true"]')) prop.dismiss()
  }
})
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.more,.menu')) closeMenus()
  for (const prop of $$('.prop[aria-expanded="true"]')) {
    if (!prop.contains(e.target)) prop.dismiss()
  }
})
modal.addEventListener('click', e => {
  if (e.target !== modal) return
  const {left, top, right, bottom} = modal.getBoundingClientRect()
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) modal.close()
})
start().catch(e => {
  console.error(e)
  blank('Fehler beim Laden der Watchlist', 'Erneut versuchen', () => location.reload())
})
