import { programme } from './cinema.js'
import { cities } from './city.js'
import { livingShelf } from './sleeves.js'
import { setupReplay, storyTitle, claudeSettings } from './previously.js'
import { prepareRatings, completed, rate, stats, skippedArc, storyArcs, highlight } from './ratings.js'
import { createProp, prepareProps, propCanvas, propChoices } from './props/index.js'
import { tracker, connection, watchTime, skipped, veiled, markThrough, historyRows, setSource, parseSource, slugFor, addProviderStills, activity, moments, isManga, numberOf, placeOf } from './tracker.js'
import { lift, insert, eject, quiet, still, foil, turnable, reward, usesRecorder, setRecorder } from './motion.js'
import { remember as standing, turnAround } from './rack.js'
import { closeBook, openBook, prepareStamp } from './reading.js'
import { localizeTheme, wear, prepareColors } from './theme.js'
import { loadStickers, earned, collectable, sticker, special, sheet, photograph } from './stickers.js'
import { play, soundOn, setSound } from './sound.js'
import { $, $$, asset, appear, icon, escape, modal, english, setEnglish, t, locale, label, titleOf, notify, missing, toast, dialog, scoreText, scoreColor, duration } from './ui.js'
import { words, lines, caseOf, stampDate, extend, highest, upTo, page as pageTile, alone, leaflet } from './manga.js'
import { choices, heading, tendVolumes, volumeRow, within } from './volumes.js'
import { banners, bannerFocus, bannerSide, bannerName, imageFor } from './banners.js'
import { deepen, prepareDepth } from './depth.js'
import { createIndex, search } from './search.js'
import { secretFor, secrets, finds, setFinds, saveFinds } from './finds.js'
import { asked, fresh as unread, lostFinds, lostName, openLost, rewound, setLost, tendLost, when } from './lost.js'
import { overview, badges } from './badges.js'
import { memberName, memberNumber, renderCard, setMemberName } from './card.js'
import { openCabinet, waiting } from './cabinet.js'
import { hidePocket, lostTape, pullOut, putBack, showFile, showPocket } from './pocket.js'
import { collection, setCollection } from './figures.js'
import { hide, reveal, prank, farewell, blinks } from './secrets.js'
import { testcard, keepTime, osd } from './osd.js'
import { filmTicket, filmDetails, flashInfo } from './films.js'
import { note, settle, nights, receipts, setNights, setReceipts, unprinted, printed } from './marathon.js'
import { deliver, renderReceipts } from './receipt.js'
import { ribbon } from './night.js'
import { passButton, pushTicket, updatePass } from './onward.js'
import { append, following, requestEpisodes } from './episodes.js'
import { requestChapters } from './chapters.js'
import { expect, heard, hideNews, showNews, unannounced } from './news.js'
import { renderYears, showYear, unwatchedYear } from './recap.js'
import { hasMap, folded, prepareMap, unfold as unfoldMap } from './atlas.js'
import { hasSong, openSong } from './song.js'
import { createSync, remoteStore, snapshot, merge, sameShows, readDocument } from './sync.js'

const library = $('#library')
const filter = $('#filter select')
const propName = obj => t(obj.name,obj.english)
function localize() {
  document.documentElement.lang = t('de','en')
  for (const [key,text] of Object.entries({scheme:t('Design','Appearance'),tint:t('Farbe vom Cover','Colours of the cover'),language:t('Sprache','Language'),sound:t('Geräusche','Sounds'),recorder:t('Rekorder & Stempel','Recorder & stamp'),
    claude:t('Claude für Rückblicke','Claude for recaps'),sync:t('Geräte abgleichen','Sync devices'),install:t('Als App installieren','Install as an app')})) $(`[data-label="${key}"]`).textContent = text
  for (const button of $$('.languages button')) button.setAttribute('aria-pressed',button.dataset.lang===t('de','en'))
  $('.languages').setAttribute('aria-label',t('Sprache','Language'))
  $('#settings').setAttribute('aria-label',t('Einstellungen','Settings'))
  updateSyncButton()
  updateRecorder()
  $('.shelves').setAttribute('aria-label',t('Regal wählen','Choose a shelf'))
  $('nav').setAttribute('aria-label',t('Bibliothek','Library'))
  $('nav a[href="#watchlist"]').lastChild.textContent = t('Regale','Shelves')
  $('a[href="#verlauf"]').lastChild.textContent = t('Verlauf','History')
  $('.themes').setAttribute('aria-label',t('Design','Appearance'))
  $('#search').title = t('Suchen','Search')
  $('#search').setAttribute('aria-label',$('#search').title)
  localizeTheme()
  filter.setAttribute('aria-label',t('Nach Status filtern','Filter by status'))
}
// Both shelves share one place. The tab and these texts say which one you see.
function labelShelf(manga) {
  $('.shelves').dataset.shelf = manga ? 'manga' : 'anime'
  for (const link of $$('.shelves a')) {
    if ((link.hash==='#manga')===manga) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  const labels = manga ? t(['Alle Manga','Geplant','Angefangen','Alles gelesen'],['All manga','Planned','Reading','All caught up']) :
    t(['Alle Serien','Geplant','Angefangen','Abgeschlossen'],['All series','Planned','Watching','Finished'])
  Array.from(filter.options).forEach((option,i)=>option.textContent=labels[i])
}
const pages = {cinema:'Kassetto Cinema',city:'Kassetto City',get watchlist(){return t('Mein Anime-Regal','My anime shelf')}, get manga(){return t('Mein Manga-Regal','My manga shelf')}, get verlauf(){return t('Verlauf','History')}, get ausweis(){return t('Mein Ausweis','My card')}}
const pageName = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'city'
const all = []
let guides
const active = () => all.filter(show => !show.removed)
const storageKey = 'kassetto-v1'
const syncKey = 'kassetto-sync'
const syncBaseKey = 'kassetto-sync-base'
var sync, syncTimer, syncState, syncTime, syncConfig, renderLater

function updateRecorder() {
  const button = $('#recorder')
  button.setAttribute('aria-checked',usesRecorder())
}

// Finds, receipts, figures and the name on the card travel together with the watched episodes.
const personal = () => ({finds:{...finds(),...lostFinds()}, name:memberName(), receipts:receipts(), nights:nights(), figures:collection()})

// Special stickers are not stored. Remember the ones you had, so that only a new
// one is celebrated.
const collected = new Set()
let party
// The totals follow a moment after a check mark. The small card in the pocket shows them as well.
let totals
const album = () => badges(totals = overview(active(),Object.keys(finds()).length,secrets.length)).filter(badge=>badge.earned)
const rememberAlbum = () => { for (const {id} of album()) collected.add(id) }
function celebrate() {
  const fresh = album().filter(({id})=>!collected.has(id))
  rememberAlbum()
  if (!fresh.length) return
  if (fresh.length>2) toast(special(fresh[0].index,fresh[0].motif),t('Besondere Sticker','Special stickers'),fresh.length+t(' neue für dein Album',' new ones for your album'),'stick')
  else for (const {index,motif,name} of fresh) toast(special(index,motif),t('Besonderer Sticker','Special sticker'),t(...name),'stick')
}

function save() {
  saveLocal()
  clearTimeout(party)
  party = setTimeout(celebrate,700)
  clearTimeout(syncTimer)
  if (sync) syncTimer = setTimeout(()=>sync?.run(),2500)
  checkMarathon()
}

// --- Marathon and reading night, see marathon.js, receipt.js and night.js ------------

let marathonEnd, streak = 0, reading = 0, printing = false
// Runs after every change. Closes a marathon that is over, shows the one that is running and
// prints what is waiting.
function checkMarathon() {
  if (!all.length) return
  const {count,chapters,ends,finished} = settle(active())
  streak = count
  reading = chapters
  clearTimeout(marathonEnd)
  if (ends) marathonEnd = setTimeout(checkMarathon,ends-Date.now()+100)
  showStreak()
  if (finished) receiptsChanged()
  printNext()
}
function receiptsChanged() {
  save()
  if (pageName()!=='verlauf') return
  if (modal.open) renderLater = true
  else rerender()
}
// The sign of a running marathon in the corner of the picture. In a manga a ribbon hangs
// out of the page instead.
function showStreak() {
  $('.onair')?.remove()
  const scene = $('.scene'), manga = scene?.closest('article').matches('.reads')
  if (manga ? reading : streak) scene?.insertAdjacentHTML('beforeend',manga ? ribbon(reading) :
    `<div class="onair" aria-hidden="true">${osd('●')}${osd('MARATHON '+streak)}</div>`)
}
// Nobody is interrupted: the receipt waits until the page is at rest. In a hidden page it
// waits for your return.
const busy = () => $('dialog[open],.ritual,.weather,.curtain,.toast,.news,#notice.show')
async function printNext() {
  if (printing || !unprinted()) return
  printing = true
  do await new Promise(done=>setTimeout(done,1200))
  while (!document.hidden && busy())
  printing = false
  const id = !document.hidden && unprinted()
  if (!id) return
  printed()
  deliver(id,all,{changed:receiptsChanged})
}

// --- New episodes and chapters, see episodes.js, chapters.js and news.js -----------

const episodesKey = 'kassetto-episodes', chaptersKey = 'kassetto-chapters'
let running = {}, catalogLength = {}, checking = false
const remembered = key => { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }
const remember = (key, value) => { try { localStorage.setItem(key,JSON.stringify(value)) } catch {} }
const older = (time = 0, minutes) => Math.abs(Date.now()-time)>=minutes*6e4

async function checkEpisodes() {
  let changed = false
  for (const [id,service] of Object.entries(running)) {
    const show = active().find(s=>s.id===id), {checked, list = []} = remembered(episodesKey)[id] ?? {}
    if (!show || !older(checked,360)) continue
    const fresh = following(catalogLength[id],list,await requestEpisodes(service))
    // Wait for a tape that is just moving.
    await quiet()
    const added = append(show,guides[show.source.slug],fresh)
    if (added.length) {
      prepareRatings(show,guides[show.source.slug],show.ratings)
      // Another device can know these episodes already. Keep its checkmarks and ratings.
      const other = sync?.base?.shows[id]
      for (const [mine,theirs] of [[show.seen,other?.seen],[show.ratings.episodes,other?.ratings?.episodes]]) {
        for (const {n} of added) if (theirs?.[n]) mine[n] ??= theirs[n]
      }
      changed = true
    }
    remember(episodesKey,{...remembered(episodesKey),[id]:{checked:Date.now(),list:fresh}})
  }
  return changed
}

async function checkChapters() {
  if (!older(remembered(chaptersKey).checked,15)) return false
  const {lists, volumes} = await requestChapters()
  await quiet()
  let changed = false
  for (const show of all.filter(isManga)) {
    const fresh = lists[show.id] ?? [], found = volumes[show.id], due = JSON.stringify(leaflet(show))
    show.looked = Date.now()
    if (JSON.stringify([fresh,found])===JSON.stringify([show.fresh,show.found])) {
      changed ||= due!==JSON.stringify(leaflet(show))
      continue
    }
    Object.assign(show,{fresh,found})
    // Chapters that were added by hand keep their places.
    extend(show,show.episodes.length)
    prepareRatings(show,guides[show.source.slug],show.ratings)
    changed = true
  }
  remember(chaptersKey,{checked:Date.now(),lists,volumes})
  return changed
}

async function checkNews() {
  if (checking) return
  checking = true
  // Offline or unavailable? Then the next visit tries again.
  const changed = await Promise.all([checkEpisodes,checkChapters].map(check => check().catch(() => false)))
  if (changed.some(Boolean)) {
    saveLocal()
    if (modal.open) renderLater = true
    else rerender()
  }
  await announce()
  await rewind()
  checking = false
}
// Says it once, and not before the page is at rest. The other devices are asked first,
// because you may have read the chapter there.
async function announce() {
  if (unannounced(active()).length) {
    const began = Date.now()
    do await new Promise(done=>setTimeout(done,500))
    while (!document.hidden && (modal.open || syncState==='running' && Date.now()-began<6000 || $('.ritual,.weather,.curtain,.toast,#notice.show')))
    // You come back later. Then it is asked again.
    if (document.hidden) return
    const news = unannounced(active())
    if (news.length) showNews(news,(show,n) => openAt(show,{n}))
  }
  heard(...all)
}
// Between the years: your year can be rewound now, see recap.js.
const recap = {
  visit(best) { openAt(active().find(show => show.id===best.id),{n:best.n}) },
  changed:rerender,
  pictures:findStills
}
async function rewind() {
  const year = await unwatchedYear(active()).catch(() => {})
  if (!year) return
  do await new Promise(done=>setTimeout(done,900))
  while (!document.hidden && busy())
  if (!document.hidden) await showYear(year,active(),recap).catch(() => {})
}
addEventListener('hashchange',hideNews)
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) return
  checkMarathon()
  checkNews()
})

function saveLocal() {
  const data = all.map(({id, name, episodes, seen, filmSeen, picks, skipFiller, hideFiller, removed, design, source, ratings}) =>
    ({id, name, total:episodes.length, seen, filmSeen, picks, skipFiller, hideFiller, removed, design, source, ratings}))
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
    // The state and its last common version belong together, also with several tabs.
    if (sync?.base) localStorage.setItem(syncBaseKey, JSON.stringify(sync.base))
  }
  catch { notify(t('Speichern klappt gerade nicht','Saving does not work right now')) }
}

const shelfLink = show => '#serie/' + show.id
const shelfOf = show => lastShelf==='#city' ? '#city' : isManga(show) ? '#manga' : '#watchlist'
const episodeTarget = 'target="_blank" rel="noopener noreferrer"'
let destroyScene, depth, lastShelf = '#city'
let refreshDetail, visit, unroll, searching
let flight, goal, installPrompt, arrival

function openSeries(show, tape) {
  modal.close()
  flight = lift(tape)
  if (tape && !flight) { play('toggle'); play('tune',show.kind) }
  if (tape && !isManga(show) && blinks()) setTimeout(()=>quiet().then(()=>reveal('noon')),600)
  location.hash = shelfLink(show)
}

// Open a series at one place of its list: an episode number or a movie.
function openAt(show, target) {
  modal.close()
  if (location.hash===shelfLink(show)) return visit(target)
  goal = target
  openSeries(show)
}

// "fresh" means that you have just come to this page: a long list may follow a moment later.
function render(fresh) {
  destroyScene?.()
  destroyScene = refreshDetail = visit = unroll = null
  const page = pageName()
  const show = active().find(s => shelfLink(s) === location.hash)
  const manga = page === 'manga', shelf = !show && (manga || page === 'watchlist')
  const inCity = show ? lastShelf==='#city' : page==='city' || page==='cinema'
  const destination = inCity ? '#city' : page === 'verlauf' ? '#verlauf' : '#watchlist'
  for (const link of $$('nav a')) {
    if (link.hash === destination) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  $('.page-title').hidden = !!show || page === 'ausweis' || page==='city' || page==='cinema'
  $('.actions').hidden = $('.shelves').hidden = !shelf
  if (shelf) {
    labelShelf(manga)
    lastShelf = manga ? '#manga' : '#watchlist'
  } else if (show || page !== 'ausweis') hidePocket()
  $('h1').innerHTML = '<span>'+(manga ? pages.manga.replace(/^\S+ /,'<small>$&</small>') : pages[page])+'</span>'
  document.title = (show?.name ?? pages[page]) + ' · Kassetto'
  $('#filter span').textContent = filter.selectedOptions[0].text
  library.replaceChildren()
  library.className = show ? 'series' : ''
  wear(show,!!flight)
  if (show ? isManga(show) : shelf && manga) prepareStamp()
  if (show) {
    const brief = !goal && (!!flight || fresh===true)
    renderDetail(show,brief)
    if (goal) visit(goal)
    else if (flight && isManga(show)) openBook(flight,$('.scene'),show)
    else if (flight) depth.arrive(insert(flight,$('.scene'),label(show,tracker(show).next),show.kind,blinks()))
    if (brief) quiet().then(unroll)
    flight = goal = null
    tell('series',{show,scene:$('.scene')})
    return
  }
  if (page==='cinema') {
    lastShelf='#city'
    return programme(library,active(),openAt,markFilm)
  }
  if (page==='city') {
    lastShelf = '#city'
    if (!active().length) return blank(t('Keine Serien im Regal','Your shelf is empty'),t('Serien wiederherstellen','Restore series'),findShow)
    destroyScene = cities(library,active(),(show,passage)=>{
      arrival=passage
      if(show.cinema) location.hash='cinema'
      else openSeries(show)
    })
    return
  }
  if (page === 'verlauf') return renderHistory()
  if (page === 'ausweis') {
    renderCard(library,active(),{back:lastShelf,replay(id,source){ if (id!=='barcode' || tell('scan',source)) reveal(id,source) },changed(){ save(); rerender() },visit:openAt})
    // A series that you took off the shelf keeps its figures.
    openCabinet($('.cabinet',library),all,save)
    return fresh===true ? pullOut($('.card',library)) : hidePocket()
  }
  fillShelf(manga)
  showPocket((totals?.favourite ?? totals?.manga)?.show,memberName(),waiting(all)>0)
  if (when('name')) showFile(unread(active()),() => openLost().catch(missing))
  tell('shelf',shelfNow())
}
// Other parts of the page can answer. Somebody who takes over says so with "preventDefault".
const tell = (what, detail) => document.dispatchEvent(new CustomEvent('kassetto:'+what,{detail,cancelable:true}))
const shelfNow = () => ({manga:pageName()==='manga',board:$('.shelf',library),whole:filter.value==='all'})

function fillShelf(manga) {
  const items = active().filter(show => isManga(show) === manga)
  const visible = items.filter(s => filter.value === 'all' || tracker(s).status === filter.value)
  if (!visible.length) {
    return items.length ? blank(manga ? t('Kein Manga mit diesem Status','No manga with this status') : t('Keine Serie mit diesem Status','No series with this status'),
      manga ? t('Alle Manga anzeigen','Show all manga') : t('Alle Serien anzeigen','Show all series'),()=>{
      filter.value = 'all'
      render()
    }) : manga ? blank(t('Dein Manga-Regal ist leer','Your manga shelf is empty'),t('Manga wiederherstellen','Restore manga'),findShow) :
      blank(t('Deine Watchlist ist leer','Your watchlist is empty'),t('Serien wiederherstellen','Restore series'),findShow)
  }
  if (manga) prepareDepth(visible.map(show => banners[show.kind][show.design[1]][0]))
  prepareProps(visible.map(show => ({kind:show.kind,variant:show.design[2]})))
  prepareColors(visible)
  const board = document.createElement('div')
  board.className = 'shelf'
  for (const show of visible) board.append(shelfItem(show))
  if (!manga && filter.value==='all' && when('end')) board.append(lostTape(() => openLost('again').catch(missing)))
  library.append(board)
  if (!manga) {
    destroyScene = livingShelf(board,busy)
    prank()
  }
}

// After the very last episode the recorder pushes out a ticket, see onward.js. Like a receipt
// it waits until the page is at rest.
let ending = false
async function reachEnd(show) {
  if (ending) return
  ending = true
  do await new Promise(done=>setTimeout(done,900))
  while (!document.hidden && busy())
  ending = false
  if (!document.hidden && location.hash===shelfLink(show) && connection(show)) pushTicket(show)
}

function markSeen(show, n, refresh) {
  const previous = show.seen[n], arrived = connection(show)
  if (previous) delete show.seen[n]
  else {
    // The only place where one episode or chapter is checked off by itself.
    show.seen[n] = Date.now()
    note(show.id,n,show.seen[n])
  }
  play(previous ? 'unmark' : 'mark')
  save()
  refresh()
  if (!arrived && connection(show)) reachEnd(show)
  const moment = !previous && secrets.find(({episode})=>episode?.[0]===show.id && episode[1]===n)
  if (moment) reveal(moment.id)
  notify(label(show,n)+' · '+(previous ? t('Haken entfernt','Unchecked') : isManga(show) ? (reading ? t('Lesenacht: ','Reading night: ')+reading+t(' Kapitel',' chapters') : words(show).seen) :
    streak ? 'Marathon: '+streak+t(' Folgen',' episodes') : words(show).seen), () => {
    if (previous) show.seen[n] = previous
    else delete show.seen[n]
    play(previous ? 'mark' : 'unmark')
    save()
    refresh()
  })
}

// Remember which stickers were already on the tape. Only new ones get a show.
const known = new Map()
const rememberStickers = show => known.set(show.id,new Set(earned(show).map(arc=>arc.id)))

function decorate(tape, show) {
  const done = earned(show).length
  if (!done) return
  const back = $('.kt-back',tape)
  back.classList.add('stickered')
  // A picture of the sheet, because dozens of drawings slow down a turning tape. Before
  // a new sticker lands on it, "loosen" puts the single stickers back.
  const markup = sheet(show,titleOf)
  back.insertAdjacentHTML('beforeend','<img class="kt-stickers" alt="" decoding="sync">')
  const picture = back.lastElementChild
  tape.loosen = () => { if (picture.isConnected) picture.outerHTML = markup }
  photograph(show.id,markup).then(url => { picture.src = url },tape.loosen)
  $('.kt-meta',back).firstChild.textContent = done+' / '+collectable(show).length+' STICKER'+(english && done!==1 ? 'S' : '')
  tape.setAttribute('aria-description',tape.getAttribute('aria-description')+' · '+done+' Sticker'+(english && done!==1 ? 's' : ''))
}

function shelfItem(show) {
  const box = document.createElement('div')
  box.className = 'shelf-item'
  box.dataset.show = show.id
  const tape = caseOf(show)
  decorate(tape,show)
  tape.title = show.name+' · '+t('Alle ','All ')+t(words(show).many,words(show).many.toLowerCase())+t(' · Zum Drehen ziehen',' · Drag to rotate')
  const score = stats(show).all.average
  const rating = score == null ? t('Noch keine Bewertung','No ratings yet') : scoreText(score)+'/10'
  box.innerHTML = `<div class="tape-actions">
    <button class="average" title="${t('Statistiken öffnen','Open statistics')}" aria-label="${escape(show.name)} · ${rating} · ${t('Statistiken','Statistics')}">
      <span class="score-chip" style="--score:${scoreColor(score)}">${icon('star')}${scoreText(score)}</span>
    </button>
  </div>`
  box.prepend(tape)
  $('.average',box).onclick = () => showStats(show)
  foil(tape)
  turnable(tape,$('.kt-case',tape),()=>openSeries(show,tape))
  return box
}

function chooseRating(show, item, onChange, justFinished=false) {
  const arc = !!item.members
  const group = arc ? 'arcs' : 'episodes'
  const id = arc ? item.id : item.n
  const current = show.ratings[group][id]
  const what = arc ? words(show).arc : label(show,id)
  const headline = justFinished ? what+t(' abgeschlossen',' complete') : t(what+' bewerten','Rate '+what.toLowerCase())
  const initial = current ?? 5.5
  dialog(headline, `
    ${justFinished ? `<div class="new-sticker">${sticker(show,item,titleOf(item))}<span>${t('Neuer Sticker','New sticker')}</span></div>` : ''}
    <p class="rating-title">${escape(item.untitled ? show.name : titleOf(item))}</p>
    <form class="rating-form">
      <output for="score"></output>
      <input id="score" type="range" min="1" max="10" step="0.1" value="${initial}" autofocus
        aria-label="${t('Bewertung von 1 bis 10','Rating from 1 to 10')}">
      <div class="ends"><span>1</span><span>10</span></div>
      <button class="btn primary submit-score">${icon('check')}${t('Bewertung speichern','Save rating')}</button>
    </form>
    ${current ? `<button class="clear-rating">${icon('trash-2')}${t('Bewertung entfernen','Remove rating')}</button>` : ''}
    ${justFinished ? `<button class="later">${t('Später bewerten','Rate later')}</button>` : ''}`, 'rating-dialog')
  function commit(value) {
    if (!rate(show,group,id,value)) return
    modal.close()
    onChange()
    save()
  }
  if (justFinished) setTimeout(()=>play('stick'),180)
  const input = $('#score',modal)
  input.oninput = () => {
    const score = input.valueAsNumber
    $('.rating-form',modal).style.setProperty('--score',scoreColor(score))
    $('output',modal).textContent = scoreText(score)
    input.setAttribute('aria-valuetext',scoreText(score))
  }
  input.oninput()
  $('form',modal).onsubmit = e => {e.preventDefault();commit(input.valueAsNumber)}
  if (current) $('.clear-rating',modal).onclick = () => commit(null)
  if (justFinished) $('.later',modal).onclick = () => modal.close()
}

function showStats(show) {
  const summary = stats(show)
  const {count,total} = tracker(show)
  const arcs = storyArcs(show), done = arcs.filter(a=>completed(show,a)).length
  const time = watchTime(show)
  const manga = isManga(show), {arc:arcName,arcs:arcNames,many,seen} = words(show), rated = summary.all.items.length>0
  const categories = {all:t('Gesamt','Overall'), episodes:many, arcs:arcNames}
  const name = row => row.group==='episodes' ? lines(show,show.episodes[row.id-1])[1] : titleOf(show.arcs.find(a=>a.id===row.id))
  const byline = row => row.group==='arcs' ? arcName : lines(show,show.episodes[row.id-1])[0]
  dialog(t('Statistiken','Statistics'), `
    <div class="stats-subtitle">${escape(show.name)}</div>
    <section class="watchtime">
      <div><small>${seen}</small><b>${duration(time.watched)}</b></div>
      <div><small>${t('Übrig','Left')}</small><b>${duration(time.remaining)}</b></div>
    </section>
    <div class="stats-progress">
      <span>${count}/${total} ${categories.episodes}</span>
      ${arcs.length ? `<span>${done}/${arcs.length} ${arcNames}</span>` : ''}
      ${show.films.length ? `<span>${time.films}/${show.films.length} ${filmLabel(show.films)}</span>` : ''}
    </div>
    ${rated ? `<div class="metrics">
      ${Object.entries(categories).map(([key,title]) => {
        const {average} = summary[key]
        return `<button data-group="${key}"><span>${title}</span>
          <strong style="--score:${scoreColor(average)}">${scoreText(average)}</strong></button>`
      }).join('')}
    </div>
    <div class="picks"></div>
    <div class="stats-body"></div>` : `<p class="stats-none">${t('Noch keine Bewertungen','No ratings yet')}</p>`}`, 'statistics')
  if (!rated) return
  const body = $('.stats-body',modal)
  const picks = $('.picks',modal)
  // The best one is a suggestion until you choose one yourself. The list lies on top of the line.
  function showPicks(key) {
    picks.replaceChildren()
    for (const group of key==='all'?['episodes','arcs']:[key]) {
      const {row,confirmed} = highlight(show,group,summary)
      if (!row) continue
      const title = group==='arcs' ? t(show.staged ? 'Beste Etappe' : 'Bester Arc','Best '+arcName.toLowerCase()) :
        manga ? t('Bestes Kapitel','Best chapter') : t('Beste Folge','Best episode')
      const line = document.createElement('label')
      line.className = 'pick'
      line.dataset.pick = group
      line.innerHTML = `<span><small>${title}${icon('chevron-down')}</small>
        <b>${row.group==='episodes' && !show.episodes[row.id-1].untitled ? numberOf(show,row.id)+' · ' : ''}${escape(name(row))}</b></span>
        <strong style="--score:${scoreColor(row.score)}">${scoreText(row.score)}</strong>
        <select aria-label="${title}"><option value="">${t('Automatisch: beste Bewertung','Automatic: best rating')}</option>${summary[group].items.map(item =>
          `<option value="${item.id}">${scoreText(item.score)} · ${byline(item)} · ${escape(name(item))}</option>`).join('')}</select>`
      const choice = $('select',line)
      choice.value = confirmed ? row.id : ''
      choice.onchange = () => {
        if (choice.value) show.picks[group] = Number(choice.value)
        else delete show.picks[group]
        save()
        showPicks(key)
        $(`[data-pick=${group}] select`,picks).focus()
      }
      picks.append(line)
    }
  }
  function select(key) {
    for (const button of $$('.metrics button',modal)) button.setAttribute('aria-pressed',button.dataset.group===key)
    showPicks(key)
    const {items,counts} = summary[key]
    const max = Math.max(1,...counts)
    body.innerHTML = `
      <div class="chart-heading"><h3>${t('Verteilung','Distribution')}</h3><span>${items.length} ${items.length===1?t('Bewertung','rating'):t('Bewertungen','ratings')}</span></div>
      <div class="histogram">
        ${counts.map((n,i)=>`<div aria-label="${i+1}/10 × ${n}" style="--score:${scoreColor(i+1)}">
          <small>${n || ''}</small><i style="height:${n/max*50+4}px"></i><b>${i+1}</b>
        </div>`).join('')}
      </div>
      ${items.length ? `<h3>${t('Deine Rangliste','Your ranking')}</h3><ol class="ranking"></ol>` : ''}`
    const list = $('.ranking',body)
    if (list) list.innerHTML = items.map((row,i) => `<li>
        <span class="rank">${i+1}</span>
        <span><small>${byline(row)}</small>${escape(name(row))}</span>
        <strong style="--score:${scoreColor(row.score)}">${scoreText(row.score)}</strong>
      </li>`).join('')
  }
  for (const button of $$('.metrics button',modal)) button.onclick = () => select(button.dataset.group)
  select('all')
}

// Extras need no rating. Everything else asks for one as soon as it is complete.
const wantsRating = (show, arc) => !!arc && !arc.extra && completed(show,arc) && !show.ratings.arcs[arc.id]
// Whoever enters a whole position is left alone. Such an arc can be rated, but nothing asks for it.
function finishedByHand(show, arc) {
  const last = Math.max(...arc.members.map(n => show.seen[n] ?? 0))
  return Object.values(show.seen).filter(time => time===last).length===1
}

function arcRows(show, container, update) {
  // On the right stands only what matters now: your rating, a star to give one, or how far you are.
  function row(arc, place) {
    const title = escape(titleOf(arc)), omit = skippedArc(show,arc), ready = completed(show,arc)
    const total = arc.members.filter(n=>!skipped(show,show.episodes[n-1])).length
    const count = arc.members.filter(n=>show.seen[n]).length
    const score = ready && !arc.extra && show.ratings.arcs[arc.id]
    return `<div class="arc-row">
      <span class="arc-index">${ready ? sticker(show,arc,titleOf(arc)) : place}</span>
      <div class="arc-info"><strong>${title}</strong>
        <small>${words(show)[arc.members.length===1 ? 'one' : 'many']} ${arc.range}</small>
        ${count && count<total ? `<span class="arc-meter"><i style="width:${100*count/total}%"></i></span>` : ''}
      </div>
      ${omit || !ready ? `<span class="arc-state">${omit ? t('Übersprungen','Skipped') : arc.ongoing ? t('Läuft','Ongoing') : count ? count+' / '+total : ''}</span>` :
        arc.extra ? `<span class="arc-state" role="img" aria-label="${words(show).seen}">${icon('check')}</span>` :
        `<button class="arc-rate" data-arc="${show.arcs.indexOf(arc)}" aria-label="${title} · ${score ? scoreText(score)+' / 10' : t('Bewerten','Rate')}" title="${t('Bewerten','Rate')}">
        ${score ? `<span class="score-chip" style="--score:${scoreColor(score)}">${scoreText(score)}</span>` : icon('star')}</button>`}
    </div>`
  }
  const extras = show.arcs.filter(arc=>arc.extra)
  container.innerHTML = storyArcs(show).map((arc,i)=>row(arc,String(i+1).padStart(2,'0'))).join('')+(!extras.length ? '' :
    `<div class="extras"><h3>${t('Extra (Filler-Arcs)','Extra (filler arcs)')}</h3></div>`+
    extras.map((arc,i)=>row(arc,'E'+(i+1))).join(''))
  container.onclick = event => {
    const button = event.target.closest('button[data-arc]')
    if (!button) return
    chooseRating(show,show.arcs[button.dataset.arc],() => {
      update()
      $(`[data-arc="${button.dataset.arc}"]`,container)?.focus({preventScroll:true})
    })
  }
}

function blank(text, label, action) {
  library.innerHTML = `<div class="blank"><button class="tv" aria-label="${t('Testbild','Test card')}">${testcard()}</button><h2>${text}</h2><button class="btn muted">${label}</button></div>`
  $('.btn', library).onclick = action
  keepTime(library)
}

function calendar() {
  const {days,streak,week} = activity(active())
  const level = n => n>=6 ? 4 : n>=4 ? 3 : n>=2 ? 2 : n ? 1 : 0
  const both = moments(active().filter(isManga)).length>0
  const amount = n => n+' '+(both ? (n===1 ? t('Eintrag','entry') : t('Einträge','entries')) : n===1 ? t('Folge','episode') : t('Folgen','episodes'))
  return `<section class="activity">
    <div class="activity-numbers">
      <div><b>${icon('flame')}${streak}</b><small>${streak===1?t('Tag in Folge','day in a row'):t('Tage in Folge','days in a row')}</small></div>
      <div><b>${week}</b><small>${t('diese Woche','this week')}</small></div>
    </div>
    <div class="days" role="img" aria-label="${t('Kalender der letzten 18 Wochen','Calendar of the last 18 weeks')} · ${amount(days.reduce((sum,d)=>sum+d.count,0))}">
      ${days.map(({date,count},i)=>`<i data-level="${level(count)}" style="--week:${Math.floor(i/7)}" title="${date.toLocaleDateString(locale())} · ${amount(count)}"></i>`).join('')}
    </div>
  </section>`
}

function renderHistory() {
  const rows = historyRows(active())
  if (!rows.length && !Object.keys({...receipts(),...nights()}).length) return blank(t('Noch nichts abgehakt','Nothing checked off yet'), t('Zur Watchlist','Go to watchlist'), () => { location.hash='city' })
  library.innerHTML = calendar()+'<section class="years"></section><section class="bons"></section><div class="history-list"></div>'
  renderYears($('.years'),active(),recap)
  renderReceipts($('.bons'),all,{running:streak,reading,changed:receiptsChanged})
  const list = $('.history-list')
  let index = 0, day
  function more() {
    $('.load', list)?.remove()
    for (const {show,episode,time} of rows.slice(index, index + 50)) {
      const [small,title] = lines(show,episode), date = new Date(time).toLocaleDateString(locale())
      list.insertAdjacentHTML('beforeend', `<a href="${episode.url}" ${episodeTarget}>
        <span><small>${escape(show.name)}${episode.untitled ? '' : ' · '+small}</small>${escape(title)}</span>${date===day ? '' : `<time>${date}</time>`}</a>`)
      day = date
    }
    index += 50
    if (index < rows.length) {
      list.insertAdjacentHTML('beforeend',`<button class="load">${t('Mehr anzeigen','Show more')}</button>`)
      $('.load',list).onclick = more
    }
  }
  more()
}

function mountObject(button, show, jump) {
  const variant = show.design[2]
  const prop = propChoices[show.kind][variant]
  const canvas = propCanvas()
  button.prepend(canvas)
  let model = createProp(canvas,show.kind,variant,{failed:flat})
  if (!model) flat()
  function flat() {
    model?.destroy()
    model = null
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
  button.rise = animation => { model?.rise(animation); return !!model }
  // Safari forgets a 3D picture as soon as it moves to another place in the page.
  button.freeze = () => { if (model) canvas.replaceWith(model.snapshot()) }
  button.onpointerenter = e => { if (e.pointerType === 'mouse') reveal(true) }
  button.onpointerleave = e => { if (e.pointerType === 'mouse') reveal(false) }
  button.onpointerdown = e => { touch = e.pointerType !== 'mouse' }
  button.onfocus = () => { if (button.matches(':focus-visible') && !touch) reveal(true) }
  button.onblur = () => { touch = false; reveal(false) }
  button.onkeydown = () => { touch = false }
  button.onclick = event => {
    // The first tap reveals the number, the next one goes to the episode.
    if (event.detail && touch && button.getAttribute('aria-expanded') !== 'true') return reveal(true)
    play('toggle')
    jump()
  }
  destroyScene = () => model?.destroy()
  return episode => {
    model?.setEpisode(numberOf(show,episode.n))
    button.setAttribute('aria-label', `${propName(prop)} · ${label(show,episode.n)} · ${t('In der Liste zeigen','Show in the list')}`)
    $('.flat-number',button).textContent = label(show,episode.n)
  }
}

// The reel rolls along the tape. One turn covers its own circumference. Only transforms move,
// so the page does not have to be arranged again in every frame.
const reels = new WeakMap()
function roll(rail, ratio) {
  const [tape,reel] = rail.children, last = reels.get(rail)
  // If it is still on its way it goes on from where it is.
  const before = !last ? ratio : last.from+(last.to-last.from)*(last.way?.effect.getComputedTiming().progress ?? 1)
  const now = {from:before,to:ratio}, long = Math.max(before,ratio)
  if (last?.to===ratio) return
  reels.set(rail,now)
  const room = before!==ratio && !still() && rail.clientWidth
  tape.style.width = 100*(room ? long : ratio)+'%'
  reel.style.left = 100*ratio+'%'
  reel.style.rotate = ratio*1440+'deg'
  if (!room) return
  const options = {duration:800,easing:'cubic-bezier(.22,.74,.24,1)',fill:'forwards'}
  const grow = tape.animate([{transform:`scaleX(${before/long})`},{transform:`scaleX(${ratio/long})`}],options)
  now.way = reel.animate([{translate:(before-ratio)*room+'px 0',rotate:before*1440+'deg'},{translate:'0 0',rotate:ratio*1440+'deg'}],{...options,fill:'none'})
  grow.finished.then(() => {
    if (reels.get(rail)===now) tape.style.width = 100*ratio+'%'
    grow.cancel()
  },() => {})
}

function markFilm(show,id) {
  if (show.filmSeen[id]) delete show.filmSeen[id]
  else show.filmSeen[id]=Date.now()
  play(show.filmSeen[id] ? 'mark' : 'unmark')
  save()
}

const filmLabel = films => films.every(film => film.type==='Special') ? 'Specials' : t('Filme','Movies')

// Movies whose details are open. They stay open when the page is drawn again.
const unfolded = new Set()

// "brief" starts with a short list. The rest follows as soon as nothing moves any more.
function renderDetail(show, brief) {
  const banner = banners[show.kind][show.design[1]]
  const {kind, episodes, source} = show
  const manga = isManga(show), {one,many,arcs:arcNames,site} = words(show)
  library.innerHTML = `
    <div class="crumbs">
      <a href="${shelfOf(show)}">${icon('arrow-left')}<span>${lastShelf==='#city' ? 'Kassetto City' : manga ? t('Manga-Regal','Manga shelf') : t('Anime-Regal','Anime shelf')}</span></a>
      <button class="more" aria-expanded="false" aria-label="${manga ? t('Manga-Optionen','Manga options') : t('Serienoptionen','Series options')}">${icon('ellipsis')}</button>
      <div class="menu" hidden>
        <button data-act="progress">${icon('flag')}${t('Stand eintragen','Set progress')}</button>
        <button data-act="stats">${icon('chart')}${t('Statistiken','Statistics')}</button>
        <button data-act="song">${icon('music')}${t('Lied','Song')}</button>
        <button data-act="previously" hidden>${icon('history')}${storyTitle()}</button>
        <hr>
        <button data-act="design">${icon('sliders-horizontal')}${t('Gestaltung','Customize')}</button>
        <button data-act="expand">${icon('expand')}${t('Panorama ansehen','View panorama')}</button>
        ${show.userAdded?`<button data-act="source">${icon('film')}${t('Quelle bearbeiten','Edit source')}</button>`:''}
        <button data-act="remove">${icon('trash-2')}${t('Entfernen','Remove')}</button>
      </div>
    </div>
    <article class="${kind}${manga ? ' reads' : ''}" aria-label="${escape(show.name)}">
      <div class="scene" style="--focus:${bannerFocus[banner[0]]??50}%;--side-focus:${bannerSide[banner[0]]??50}%">
        <div class="plane"><img class="art" src="${imageFor(banner)}" alt="${bannerName(banner)}" decoding="sync"></div>
        <div class="details">
          <h1>${kind === 'custom' ? escape(show.name) :
            `<img class="logo" src="${asset('assets/' + kind + '-logo.' + (manga ? 'svg' : kind === 'onepiece' ? 'webp' : 'png'))}" alt="${escape(show.name)}">`}</h1>
          <button class="progress" title="${t('Fortschritt bearbeiten','Edit progress')}">
            <span class="meter-text"><span class="numbers"></span><span class="percent"></span></span>
            <span class="rail"><span></span><i></i></span>
          </button>
          <div class="episode-actions">
            <a class="next" ${episodeTarget}></a>
            ${passButton(show)}
          </div>
        </div>
        <button class="prop" aria-expanded="false">
          <img alt="" hidden><span class="flat-number" hidden></span>
        </button>
      </div>
    </article>
    <div class="replay-offer" hidden>
      <button class="replay-start">${icon('history')}<span>${storyTitle()}<small></small></span>${icon('play')}</button>
      <button class="replay-hide" aria-label="${t('Hinweis ausblenden','Dismiss suggestion')}">${icon('x')}</button>
    </div>
    <section class="chapters">
      <div class="episode-header">
        <div class="view-switch">
          <button class="show-episodes" data-view="episodes" aria-pressed="true">${many}</button>
          <button class="show-arcs" data-view="arcs" aria-pressed="false" ${show.arcs.length?'':'hidden'}>${arcNames}<span hidden></span></button>
          <button class="show-films" data-view="films" aria-pressed="false" ${show.films.length?'':'hidden'}>${filmLabel(show.films)}</button>
        </div>
        <button class="find"></button>
        <div class="sieve" hidden>
          <input type="search" aria-label="${manga ? t('Kapitel suchen','Find a chapter') : t('Folge suchen','Find an episode')}" placeholder="${one}${t(' oder Titel',' or title')}">
          <label class="choice"><span></span>${icon('chevron-down')}
            <select aria-label="${manga ? t('Kapitel eingrenzen','Narrow down the chapters') : t('Staffel wählen','Select season')}">
              <option value="all">${manga ? t('Alle Kapitel','All chapters') : t('Alle Staffeln','All seasons')}</option>
              ${manga ? choices(show).map(({label,list})=>{
                const options = list.map(({value,name})=>`<option value="${value}">${name}</option>`).join('')
                return label ? `<optgroup label="${label}">${options}</optgroup>` : options
              }).join('') :
                source.seasons.map((length,i)=>`<option value="${i+1}">${t('Staffel','Season')} ${i+1} · ${length}</option>`).join('')}
            </select></label>
          <label class="choice filler-mode" ${episodes.some(ep=>ep.tag==='filler')?'':'hidden'}><span>${t('Filler','Fillers')}</span>${icon('chevron-down')}
            <select aria-label="${t('Filler-Folgen','Filler episodes')}">
              <option value="show">${t('Filler zeigen','Show fillers')}</option>
              <option value="skip">${t('Filler überspringen','Skip fillers')}</option>
              <option value="hide">${t('Filler ausblenden','Hide fillers')}</option>
            </select></label>
        </div>
      </div>
      <section class="arcs" hidden>
        ${hasMap(show) ? '<button class="map-button"></button>' : ''}
        <div class="arc-list"></div>
      </section>
      <section class="films" hidden>
        <div class="film-list"></div>
      </section>
      ${manga ? volumeRow(show) : ''}
      <div class="grid${manga ? ` pages kt-${kind}" data-print="${show.design[0]}` : ''}"></div>
      ${manga ? `<button class="add-chapter">${icon('plus')}<span></span></button>` : ''}
    </section>`
  const updateProp = mountObject($('.prop'),show,()=>jump())
  const replay = setupReplay(show)
  const rows = $('.grid')
  const select = $('.episode-header select')
  const input = $('.episode-header input')
  const fillers = $('.filler-mode')
  const arcSection = $('.arcs')
  const arcButton = $('.show-arcs')
  const filmSection = $('.films')
  const badge = $('span',arcButton)
  const mapButton = $('.map-button')
  const header = $('.episode-header'), find = $('.find'), sieve = $('.sieve')
  let key = 'episodes', mode = 'all'
  // Episodes without a card, cards in the list, and cards that come into the list a moment later
  let waiting = [], shown = [], held = [], rolling
  const watch = new AbortController(), stop = destroyScene, volumes = tendVolumes(show,$('.volumes'),watch.signal)
  addEventListener('scroll',() => passing(),{passive:true,signal:watch.signal})
  addEventListener('resize',() => nearby(),{passive:true,signal:watch.signal})
  destroyScene = () => { watch.abort(); stop(); depth?.destroy() }

  function switchView(view) {
    key = view
    for (const b of $$('[data-view]',header)) b.setAttribute('aria-pressed',b.dataset.view===view)
    if (view==='episodes' && rows.hidden) hold()
    if (view==='arcs' && mapButton) prepareMap(show)
    rows.hidden = find.hidden = view!=='episodes'
    sieve.hidden = rows.hidden || find.ariaExpanded!=='true'
    if (volumes) $('.volumes').hidden = rows.hidden || !!input.value
    offerNext()
    arcSection.hidden = view!=='arcs'
    filmSection.hidden = view!=='films'
    $('.no-match').hidden=true
    update()
    if (header.getBoundingClientRect().top<=1) $('.chapters').scrollIntoView()
    nearby()
  }
  for (const b of $$('[data-view]',header)) b.onclick = ()=>switchView(b.dataset.view)
  if (mapButton) mapButton.onclick = () => unfoldMap(show,$('.map-picture',mapButton),{visit:n => visit({n}),rate:(arc, done) => chooseRating(show,arc,() => { update(); done() })})

  const filmCard = film => filmTicket(show,film,unfolded.has(show.id+film.id))

  // The search and the choice of a season wait behind the magnifier.
  searching = on => {
    find.setAttribute('aria-expanded',on)
    find.innerHTML = icon(on ? 'x' : 'search')
    find.ariaLabel = on ? t('Suche schließen','Close search') : input.ariaLabel
    sieve.hidden = !on
  }
  searching(false)
  find.onclick = () => {
    if (sieve.hidden) {
      searching(true)
      return input.focus()
    }
    // The whole list is back. Whoever looked for a number or chose a season stays at this place.
    const words = input.value.trim(), edge = header.getBoundingClientRect().bottom
    const spot = isNumber(words) ? $('.jump-target',rows) :
      !words && mode!=='all' && shown.find(card => card.dataset.n && card.getBoundingClientRect().bottom>edge)
    const before = spot && spot.getBoundingClientRect().top
    searching(false)
    input.value = ''
    if (words && !spot) return input.oninput()
    select.value = 'all'
    if (mode!=='all') draw()
    if (volumes) $('.volumes').hidden = false
    offerNext()
    if (spot) window.scrollBy(0,$(`[data-n="${spot.dataset.n}"]`,rows).getBoundingClientRect().top-before)
    nearby()
  }

  // The same movie is in the list of episodes and in the list of movies.
  function unfold(card) {
    const film = show.films.find(({id})=>id===Number(card.dataset.film)), id = show.id+film.id, open = !unfolded.delete(id)
    if (open) unfolded.add(id)
    for (const twin of $$(`[data-film="${film.id}"]`)) {
      const details = $('.film-details',twin)
      $('.film-info',twin).setAttribute('aria-expanded',open)
      details.innerHTML = open ? filmDetails(show,film) : ''
      details.hidden = !open
    }
    play('toggle')
    if (open) flashInfo($('.info-head',card))
  }

  function updateCard(card) {
    const n = Number(card.dataset.n)
    const ep = episodes[n-1]
    const seen = !!show.seen[n]
    const ignored = skipped(show,ep)
    card.classList.toggle('seen',seen)
    card.classList.toggle('skipped',ignored)
    const rating = $('.rate-ep',card)
    if (!rating) return
    const score = show.ratings.episodes[n]
    rating.hidden = ignored
    rating.style.setProperty('--score',score ? scoreColor(score) : '')
    rating.classList.toggle('rated',!!score)
    $('span',rating).textContent = score ? scoreText(score) : ''
    rating.title = t(label(show,n)+' bewerten','Rate '+label(show,n).toLowerCase()) + (score ? ' · '+scoreText(score)+'/10' : '')
    rating.setAttribute('aria-label',rating.title)
    const toggle = $('.mark',card)
    toggle.title = manga ? (seen ? t('Als ungelesen markieren','Mark as unread') : t('Als gelesen markieren','Mark as read')) :
      seen ? t('Als ungesehen markieren','Mark as unwatched') : t('Als gesehen markieren','Mark as watched')
    toggle.setAttribute('aria-pressed',seen)
    toggle.setAttribute('aria-label',label(show,n)+' · '+words(show).seen)
    if (manga) $('.date-stamp b',card).textContent = seen && alone(show,n) ? stampDate(show.seen[n]) : ''
    if (ep.tag==='filler') $('.episode-tag',card).textContent=ignored ? t('Filler · Übersprungen','Filler · Skipped') : 'Filler'
  }

  function update() {
    const {count,total,next,skipped:skipCount} = tracker(show)
    const included = total-skipCount
    const ratio = included ? count/included : 1
    const numbers = $('.numbers'), share = $('.percent')
    numbers.innerHTML = `<b style="min-width:${String(count).length}ch"></b> / ${included} ${included===1 ? one : many}`
    // "part" is less than 1 while the reel is still on its way to your place, see popup.js.
    const write = (el, text) => { if (el.textContent!==text) el.textContent = text }
    const meter = $('.progress').count = part => {
      write(numbers.firstChild,String(Math.round(count*part)))
      write(share,(Math.floor(ratio*part*1000)/10).toLocaleString(locale())+' %')
    }
    meter(1)
    roll($('.rail'),ratio)
    $('.progress').setAttribute('aria-label',manga ? t(`${count} von ${included} Kapiteln gelesen. Stand eintragen`,`${count} of ${included} chapters read. Set progress`) :
      t(`${count} von ${included} Folgen gesehen. Stand eintragen`,`${count} of ${included} episodes watched. Set progress`))
    $('.next').innerHTML = icon(manga ? 'book-open' : 'play')+label(show,next)
    $('.next').href = episodes[next-1].url
    $('.next').title = t(`Bei ${site} öffnen`,`Open on ${site}`)
    updateProp(episodes[next-1])
    updatePass($('.onward'),show)
    $('[data-act=song]').hidden = !hasSong(show)
    replay.update()
    const pending = show.arcs.filter(arc=>wantsRating(show,arc) && finishedByHand(show,arc)).length
    badge.hidden = !pending
    arcButton.title = pending ? arcNames+' · '+pending+t(' ohne Bewertung',' without a rating') : arcNames
    arcButton.ariaLabel = arcButton.title
    if (key==='arcs') arcRows(show,$('.arc-list'),update)
    if (key==='arcs' && mapButton) mapButton.innerHTML = folded(show)
    if (key==='films') $('.film-list').innerHTML = show.films.map(filmCard).join('')
    volumes?.update()
    flag()
  }
  function flag() {
    const {status,next} = tracker(show)
    $('.up-next',rows)?.classList.remove('up-next')
    if (status!=='done') $(`[data-n="${next}"]`,rows)?.classList.add('up-next')
  }

  // A card far from the screen is only a title and an empty frame of the final size.
  // With more than a thousand episodes, buttons and icons for all of them would be too
  // much for a phone. They move in together with the image when the card comes close.
  function episodeCard(ep) {
    const [small,title] = lines(show,ep)
    return `<div class="ep${show.seen[ep.n] ? ' seen' : ''}${skipped(show,ep) ? ' skipped' : ''}" data-n="${ep.n}" ${veiled(show,ep) ? 'hidden' : ''}><a href="${ep.url}" ${episodeTarget} title="${site} · ${manga ? label(show,ep.n) : `${t('Staffel','Season')} ${ep.season}, ${t('Folge','Episode')} ${ep.number}`}"><span class="thumb"></span>${manga ? ep.untitled ? '' : `<span class="ep-info">${escape(title)}</span>` : `<span class="ep-info"><small>${escape(small)}</small>${escape(title)}</span>`}</a><span class="ep-tools"></span></div>`
  }
  function furnish(card) {
    if (!card.dataset.n || $('.mark',card)) return
    const ep = episodes[Number(card.dataset.n)-1], {tag,stills} = ep
    $('.thumb',card).innerHTML = manga ? pageTile(show,ep) : `<span class="still">${icon('film')}</span>
      ${tag ? `<span class="episode-tag ${tag}">${tag==='filler'?'Filler':t('Kanon + Filler','Canon + Filler')}</span>` : ''}
      <span class="play">${icon('play')}</span>`
    $('.ep-tools',card).innerHTML = `<button class="rate-ep">${icon('star')}<span></span></button><button class="mark">${icon('check')}</button>`
    updateCard(card)
    if (!manga) loadStill($('.still',card),stills)
  }

  // Completes the cards around the screen. They are in order, so a few looks are enough
  // to find the first one. Observing each of a thousand cards would slow down scrolling.
  // The look goes further than needed, so that the next one can wait: several rows at once
  // are far less work than one row in every frame.
  let looked = NaN
  const passing = () => { if (!(Math.abs(scrollY-looked)<400)) nearby() }
  function nearby(reach = 1100) {
    if (rows.hidden) return
    looked = reach<1100 ? NaN : scrollY
    const close = []
    let from = 0, to = shown.length
    while (from<to) {
      const middle = (from+to)>>1
      if (shown[middle].getBoundingClientRect().bottom<-reach) from = middle+1
      else to = middle
    }
    while (from<shown.length && shown[from].getBoundingClientRect().top<innerHeight+reach) close.push(shown[from++])
    close.forEach(furnish)
  }

  // Keep the entire sequence addressable. Only nearby cards request their images.
  function draw(count) {
    waiting = episodes.filter(within(show,select.value))
    $('span',select.parentElement).textContent = select.selectedOptions[0].text
    rows.replaceChildren()
    volumes?.mark(select.value)
    more(count)
    mode = select.value
    hint(onlyFillers())
    offerNext()
    update()
  }
  // The catalog is as old as the page. A chapter that came out since then is one tap away.
  function offerNext() {
    const button = $('.add-chapter')
    if (!button) return
    const number = Math.floor(episodes.at(-1).no)+1
    button.hidden = rows.hidden || !!input.value || !within(show,select.value)(episodes.at(-1))
    $('span',button).textContent = t('Kapitel ','Chapter ')+number
    button.ariaLabel = t(`Kapitel ${number} eintragen`,`Add chapter ${number}`)
    button.onclick = () => {
      const length = episodes.length, resize = size => {
        extend(show,size)
        for (const list of [show.seen,show.ratings.episodes]) for (const n in list) if (n>show.episodes.length) delete list[n]
        prepareRatings(show,guides[source.slug],show.ratings)
        heard(show)
        save()
        rerender()
      }
      resize(length+1)
      play('mark')
      visit({n:length+1})
      notify(label(show,length+1)+t(' steht jetzt in der Liste',' is on the list now'),()=>resize(length))
    }
  }
  function more(count = waiting.length) {
    if (!waiting.length) return
    const first = !shown.length
    rows.insertAdjacentHTML('beforeend',waiting.splice(0,count).map(ep=>(manga ? heading(show,ep,select.value) : '')+episodeCard(ep)+show.films.filter(f=>f.after===ep.n).map(filmCard).join('')).join(''))
    shown = [...rows.children].filter(card=>!card.hidden)
    // At first only what you see right away. The rows below follow with the rest of the list.
    nearby(first && brief ? 150 : undefined)
  }
  // Which cards are in the list: all of them, all but the fillers, or the matches of a search.
  // "gently" is for the start of the list: what you do not see yet may follow.
  function sift(match = item => !veiled(show,item), gently) {
    // The heading of a volume stays as long as one of its chapters does.
    let below = false
    shown = [...rows.children].reverse().filter(card => {
      const line = !!card.dataset.group, stays = line ? below : match(card.dataset.n ? episodes[Number(card.dataset.n)-1] : show.films.find(f=>f.id===Number(card.dataset.film)))
      below = line ? false : below || stays
      return stays
    }).reverse()
    held = []
    if (gently) hold()
    const visible = new Set(shown)
    for (const card of rows.children) if (card.hidden===visible.has(card)) card.hidden = !card.hidden
  }
  function hold() {
    held = shown.splice(48).concat(held)
    for (const card of held) card.hidden = true
    clearTimeout(rolling)
    rolling = setTimeout(unroll,40)
  }
  function hint(text) {
    $('.no-match').textContent = text || ''
    $('.no-match').hidden = !text
  }
  const onlyFillers = () => !waiting.length && !shown.some(card=>card.dataset.n) &&
    t('Nur Filler, gerade ausgeblendet','Only fillers, hidden right now')
  // The rest of the list follows in portions, so that the page never stops for long.
  unroll = () => {
    clearTimeout(rolling)
    if (!rows.isConnected || !waiting.length && !held.length) return
    if (held.length) {
      for (const card of held.splice(0,90)) {
        card.hidden = false
        shown.push(card)
      }
      nearby()
    } else {
      more(60)
      flag()
    }
    rolling = setTimeout(unroll,40)
  }

  function jumpTo(n,focus=false,film) {
    const card = $(film ? `[data-film="${film}"]` : `[data-n="${n}"]`,rows)
    if (!card) return
    // Whoever asks for a hidden filler gets to see it, together with the rest of its arc.
    if (card.hidden) {
      for (const member of episodes[n-1].arc?.members ?? [n]) $(`[data-n="${member}"]`,rows).hidden = false
      shown = [...rows.children].filter(card=>!card.hidden)
    }
    if (!film) furnish(card)
    $('.jump-target',rows)?.classList.remove('jump-target')
    card.classList.add('jump-target')
    if (focus) $('a',card).focus({preventScroll:true})
    card.scrollIntoView({block:'center'})
  }
  visit = ({n,film}) => {
    if (key!=='episodes') switchView('episodes')
    searching(false)
    select.value = 'all'
    input.value = ''
    if (volumes) $('.volumes').hidden = false
    if (mode!=='all') draw()
    more()
    sift()
    hint()
    jumpTo(n,true,film)
    nearby()
  }
  const jump = () => visit({n:tracker(show).next})
  refreshDetail = () => {
    for (const card of $$('.ep',rows)) updateCard(card)
    update()
    volumes?.reveal()
    jump()
  }
  input.oninput = () => {
    select.value='all'
    if (mode!=='all') draw()
    more()
    const q=input.value.trim().toLowerCase()
    const numeric=isNumber(q)
    const n=numeric ? placeOf(show,toNumber(q)) : 0
    $('.jump-target',rows)?.classList.remove('jump-target')
    if (volumes) $('.volumes').hidden = !!q
    if (!q || numeric) sift(undefined,!q)
    else sift(item => [item.name,item.title,item.en].some(title=>title?.toLowerCase().includes(q)))
    hint((numeric ? !n : !shown.length) && t('Nichts gefunden','Nothing found'))
    offerNext()
    if (n) jumpTo(n)
    else $('.chapters').scrollIntoView({block:'start'})
    nearby()
  }
  input.onkeydown = e=>{
    if (e.key==='Enter' && isNumber(input.value.trim())) jumpTo(placeOf(show,toNumber(input.value)),true)
    if (e.key==='Escape') {
      find.click()
      find.focus()
    }
  }
  select.onchange = () => {
    input.value=''
    if (volumes) $('.volumes').hidden = false
    draw()
    volumes?.reveal()
    $('.chapters').scrollIntoView({block:'start'})
  }
  // A tap on a volume leaves only its chapters in the list. A second one puts all of them back.
  function choose(part) {
    select.value = select.value===part ? 'all' : part
    play('raise',[0])
    draw()
    // On a small screen the list begins too far down to see that it changed.
    if (rows.getBoundingClientRect().top>innerHeight*.66) $('.chapters').scrollIntoView({block:'start',behavior:still() ? 'auto' : 'smooth'})
    nearby()
  }
  const choice = $('select',fillers)
  choice.value = !show.skipFiller ? 'show' : show.hideFiller ? 'hide' : 'skip'
  choice.onchange = () => {
    // Keep the place in the list when cards above it come or go.
    const {top,bottom} = header.getBoundingClientRect()
    const stay = top<=1 && shown.find(card=>card.getBoundingClientRect().bottom>bottom && episodes[card.dataset.n-1]?.tag!=='filler')
    const before = stay && stay.getBoundingClientRect().top
    show.skipFiller = choice.value!=='show'
    show.hideFiller = choice.value==='hide'
    play('toggle')
    save()
    for (const card of $$('.ep',rows)) updateCard(card)
    input.value = ''
    sift()
    hint(onlyFillers())
    if (stay) window.scrollBy(0,stay.getBoundingClientRect().top-before)
    nearby()
    update()
    notify({show:t('Filler zählen mit','Fillers count'),skip:t('Filler werden übersprungen','Fillers are skipped'),
      hide:t('Filler sind ausgeblendet','Fillers are hidden')}[choice.value])
  }
  $('.chapters').onclick = e=>{
    const film = e.target.closest('[data-film]'), goal = e.target.closest('[data-jump]'), part = e.target.closest('[data-part]')
    if (goal) return visit({n:Number(goal.dataset.jump)})
    if (part) return choose(part.dataset.part)
    if (film && e.target.closest('.film-info')) return unfold(film)
    if (film && e.target.closest('.mark')) {
      const id = film.dataset.film
      markFilm(show,id)
      for (const card of $$(`[data-film="${id}"]`)) {
        card.classList.toggle('seen',!!show.filmSeen[id])
        $('.mark',card).setAttribute('aria-pressed',!!show.filmSeen[id])
      }
      return
    }
    const card = e.target.closest('.ep')
    if (!card) return
    const n = Number(card.dataset.n)
    const ep = episodes[n-1]
    if (e.target.closest('.rate-ep')) return chooseRating(show,ep,()=>updateCard(card))
    if (!e.target.closest('.mark')) return
    markSeen(show,n,()=>{
      if (!card.isConnected) return rerender()
      updateCard(card)
      update()
    })
    card.classList.toggle('stamped',!!show.seen[n])
    if (show.seen[n] && wantsRating(show,ep.arc)) chooseRating(show,ep.arc,update,true)
  }
  if (!manga) $('.onward').onclick = () => pushTicket(show)
  $('.progress').onclick = () => editProgress(show)
  setupMenu(show, banner, replay)
  rows.insertAdjacentHTML('beforebegin','<p class="no-match" hidden></p>')
  draw(brief ? 24 : undefined)
  // Both ask where things are. By now everything is there, so the browser works it out once.
  volumes?.reveal()
  depth = deepen($('.scene'),banner[0])
  showStreak()
  if (show.userAdded) findStills(show).then(() => {
    for (const still of $$('.still',rows)) loadStill(still,episodes[Number(still.closest('.ep').dataset.n)-1].stills)
  })
}

// Extra chapters have numbers such as 58.5. In German you may write 58,5.
const isNumber = text => /^\d+(?:[.,]\d+)?$/.test(text)
const toNumber = text => Number(text.trim().replace(',','.'))

function loadStill(el, sources = []) {
  if (!sources.length || el.dataset.source === sources[0]) return
  el.dataset.source = sources[0]
  $('img',el)?.remove()
  el.classList.remove('loaded')
  const img = new Image()
  img.decoding = 'async'
  img.alt = ''
  img.referrerPolicy = 'no-referrer'
  let i = 0
  img.onload = () => { if (img.isConnected) appear(el) }
  img.onerror = () => {
    if (i < sources.length && img.isConnected) img.src = sources[i++]
    else img.remove()
  }
  el.append(img)
  img.src = sources[i++]
}

// Only user-added series need an online lookup. Built-ins already link to providers.
function findStills(show) {
  return show.stillRequest ??= fetchProviderStills(show.name, show.episodes)
}

async function fetchProviderStills(name, episodes) {
  try {
    const query = 'query($name:String!){ Media(search:$name,type:ANIME){ title{english romaji native} streamingEpisodes{title thumbnail site} } }'
    const res = await fetch('https://graphql.anilist.co', {
      method:'POST', referrerPolicy:'no-referrer', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query,variables:{name}})
    })
    if (!res.ok) return
    const media = (await res.json()).data?.Media
    if (!media || !Object.values(media.title).some(s => s?.toLowerCase()===name.toLowerCase())) return
    addProviderStills(episodes, media.streamingEpisodes)
  } catch { /* Offline or unavailable. Keep the saved stills. */ }
}

function closeMenus() {
  for (const button of $$('.more[aria-expanded="true"]')) {
    button.setAttribute('aria-expanded', false)
    $('.menu',button.parentElement).hidden = true
  }
}
function setupMenu(show,banner,replay) {
  const more = $('.crumbs .more')
  const menu = $('.crumbs .menu')
  more.onclick = event => {
    const open = menu.hidden
    more.setAttribute('aria-expanded',open)
    menu.hidden = !open
    // A touch on iOS can blur the first button before the tapped one gets its click.
    if (open && event.detail===0) $('button',menu).focus({preventScroll:true})
  }
  menu.onkeydown = e => { if (e.key === 'Escape') more.focus() }
  for (const button of $$('button[data-act]',menu)) button.onclick = () => {
    const action = button.dataset.act
    closeMenus()
    more.focus({preventScroll:true})
    if (action === 'progress') editProgress(show)
    if (action === 'stats') showStats(show)
    if (action === 'song') openSong(show,more)
    if (action === 'previously') replay.start()
    if (action === 'design') customize(show)
    if (action === 'remove') removeShow(show)
    if (action === 'source') editSource(show)
    if (action === 'expand') dialog(show.name, `<img class="full-art" src="${imageFor(banner)}" alt="${bannerName(banner)}">`, 'wide')
  }
}
// For everyone who is further than the list knows. It only sets the check marks: no rating is
// asked for, and nothing here counts as a marathon.
function editProgress(show) {
  const {total,next,status} = tracker(show), manga = isManga(show)
  const newest = numberOf(show,total), now = status === 'done' ? newest : next>1 ? numberOf(show,next-1) : 0
  dialog(t('Stand eintragen','Set your progress'), `
    <form class="set-progress">
      <label>${manga ? t('Gelesen bis Kapitel','Read up to chapter') : t('Gesehen bis Folge','Watched up to episode')}
        <input type="number" autofocus min="0" ${manga ? 'step="any" inputmode="decimal"' : `max="${total}" inputmode="numeric"`} required value="${now}">
      </label>
      <div class="shortcuts"><button type="button" value="0">${t('Noch nichts','Nothing yet')}</button>
        <button type="button" value="${newest}">${t('Alles bis ','Everything up to ')+newest}</button></div>
      <button class="btn primary">${icon('check')}${t('Speichern','Save')}</button>
    </form>`)
  const input = $('input', modal)
  input.select()
  for (const button of $$('.shortcuts button', modal)) button.onclick = () => { input.value = button.value }
  $('form',modal).onsubmit = e => {
    e.preventDefault()
    const n = upTo(show,input.valueAsNumber), before = show.seen
    // You can be further than the catalog. Then the list grows with you.
    const change = (length, action) => {
      const longer = length !== show.episodes.length
      if (longer) {
        extend(show,length)
        prepareRatings(show,guides[show.source.slug],show.ratings)
      }
      action()
      save()
      if (longer || location.hash!==shelfLink(show)) rerender()
      else refreshDetail()
    }
    modal.close()
    play('wind')
    change(Math.max(total,n),()=>markThrough(show,n))
    if (n>total) visit({n:tracker(show).next})
    notify(n ? t('Dein Stand: ','You are at: ')+label(show,n) : t('Alles wieder offen','Everything is open again'),()=>change(total,()=>{ show.seen = before }))
  }
}

function removeShow(show) {
  dialog(t(`${show.name} entfernen?`,`Remove ${show.name}?`), `<p>${t('Über die Suche kommt alles zurück.','The search brings everything back.')}</p>
    <button class="btn primary">${t('Entfernen','Remove')}</button>`)
  $('.primary',modal).onclick = () => {
    show.removed = true
    save()
    modal.close()
    location.hash=shelfOf(show)
  }
}

function customShow(data) {
  const source = data.source || {slug:slugFor(data.name),seasons:[data.total]}
  const episodes = Array.from({length:data.total}, (_,i) => ({n:i+1, title:'Episode ' + (i+1)}))
  return setSource({seen:{}, design:[0,0,0], ...data, episodes,kind:'custom',userAdded:true},source)
}

function editSource(existing) {
  dialog(t('Quelle bearbeiten','Edit source'), `
    <form>
      <label>${t('Serientitel','Series title')}<input name="series" maxlength="60" placeholder="${t('Titel eingeben','Enter title')}" required autofocus></label>
      <label>AniWorld-Link<input type="url" name="source" placeholder="https://aniworld.to/anime/…" required></label>
      <label>${t('Folgen je Staffel','Episodes per season')}<input name="counts" placeholder="12, 24, 12" required></label>
      <button class="btn primary">${t('Speichern','Save')}</button>
    </form>`)
  const form = $('form',modal)
  const {series, counts, source} = form.elements
  series.value = existing.name
  counts.value = existing.source.seasons.join(', ')
  source.value = 'https://aniworld.to/anime/' + existing.source.slug
  form.oninput = () => {
    for (const el of [series,counts,source]) el.setCustomValidity('')
  }
  form.onsubmit = e => {
    e.preventDefault()
    const name=series.value.trim()
    const mapping = parseSource(source.value,counts.value)
    const total = mapping?.seasons.reduce((sum,n) => sum+n,0)
    const duplicate = all.find(s=>s!==existing && s.name.toLowerCase()===name.toLowerCase())
    if (!name) series.setCustomValidity(t('Der Titel fehlt','The title is missing'))
    else if (duplicate) series.setCustomValidity(t('Schon in deiner Watchlist','Already in your watchlist'))
    else if (!parseSource(source.value,'1')) source.setCustomValidity(t('Das ist kein AniWorld-Link','This is not an AniWorld link'))
    else if (!mapping) counts.setCustomValidity(t('Ganze Zahlen mit Komma, zusammen höchstens 9999','Whole numbers with commas, 9999 at most'))
    else if ([...Object.keys(existing.seen),...Object.keys(existing.ratings.episodes)].some(n=>Number(n)>total)) counts.setCustomValidity(t('Du hast schon mehr Folgen abgehakt','You have already checked off more episodes'))
    if (!form.reportValidity()) return
    const updated = customShow({id:existing.id, name, total, source:mapping, seen:existing.seen,
      filmSeen:existing.filmSeen, picks:existing.picks, skipFiller:existing.skipFiller, hideFiller:existing.hideFiller})
    prepareRatings(updated,guides[mapping.slug],existing.ratings)
    Object.assign(existing,updated,{design:existing.design, stillRequest:null})
    save()
    modal.close()
    render()
  }
}

// Shared designs use the same indices as the local picker, including older editions.
const designOptions = kind => [window.coverChoices[kind], banners[kind], propChoices[kind]]
function validDesign(kind, design) {
  const lists = designOptions(kind)
  return Array.isArray(design) && design.length===lists.length &&
    lists.every((options,i) => Number.isInteger(design[i]) && design[i]>=0 && design[i]<options.length)
}

function customize(show) {
  const {kind} = show
  const draft = [...show.design]
  const [covers, pictures, objects] = designOptions(kind)
  const lists = [covers, pictures.map(bannerName), objects.map(propName)]
  dialog(t('Gestaltung','Customize'),`
    <div class="chooser">
    ${lists.map((section,i)=>`<section>
      <h3>${t([isManga(show) ? 'Buchcover' : 'VHS-Cover','Banner','3D-Objekt'],[isManga(show) ? 'Book cover' : 'VHS cover','Banner','3D object'])[i]}</h3>
      <div class="options">
        ${section.map((name,j)=>`<div class="option">
          <div class="sample"></div>
          <span>${name}</span></div>`).join('')}
      </div>
    </section>`).join('')}
    </div>
    <div class="designer-footer">
      <button class="btn muted turn">${icon('rotate-ccw')}${t('Umdrehen','Turn over')}</button>
      <button class="btn primary save">${icon('check')}${t('Übernehmen','Apply')}</button>
    </div>`, 'designer')
  const tapes = []
  $$('.options',modal).forEach((group,i)=>{
    const buttons = $$('.option',group).map((option,j)=>{
      const sample = $('.sample',option)
      const button = i===0 ? caseOf(show,j) : document.createElement('button')
      if (i===0) {
        decorate(button,show)
        tapes.push(button)
      }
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
    save()
    modal.close()
    render()
    $('.crumbs .more').focus({preventScroll:true})
  }
}

// Show where a title matches. The search ignores accents, the marker does not.
function marked(title, words) {
  const pattern = words.map(word=>word.replace(/[^\p{L}\p{N}]/gu,'')).filter(Boolean).join('|')
  if (!pattern) return escape(title)
  return title.split(new RegExp(`(${pattern})`,'giu')).map((part,i)=>i%2 ? `<mark>${escape(part)}</mark>` : escape(part)).join('')
}

function findShow() {
  dialog(t('Suchen','Search'), `
    <label class="field">${icon('search')}<input type="search" aria-label="${t('Serie, Manga, Folge oder Kapitel','Series, manga, episode or chapter')}" placeholder="${t('Serie, Manga oder Folge','Series, manga or episode')}" autocomplete="off" spellcheck="false" autofocus></label>
    <div class="results" role="group"></div>`,'finder')
  const input = $('input',modal)
  const results = $('.results',modal)
  const index = createIndex(all)
  let limit = 8
  function row(show, small, title, end, action) {
    const button = document.createElement('button')
    button.innerHTML = `${show ? `<i class="kt-print kt-${show.kind}" data-print="${show.design[0]}">${window.coverArt(show.kind,show.design[0])}</i>` : icon('sparkles')}
      <span>${small ? `<small>${small}</small>` : ''}${title}</span>${end}`
    button.onclick = action
    results.append(button)
  }
  const heading = (text,count) => results.insertAdjacentHTML('beforeend',`<h3>${text}${count ? ` <span>${count}</span>` : ''}</h3>`)
  function update() {
    results.replaceChildren()
    const {series,arcs,films,episodes,words:terms} = search(index,input.value)
    const secret = secretFor(input.value)
    if (secret) row(null,t('Geheimwort','Secret word'),t(...secret.name),icon('chevron-right'),()=>{ modal.close(); reveal(secret.id) })
    const line = asked(input.value)
    if (line==='right') row(null,'000',lostName(english),icon('chevron-right'),()=>{ modal.close(); openLost().catch(missing) })
    if (line==='backwards') row(null,'',t('Bitte zurückspulen','Please rewind'),icon('chevron-right'),()=>wind(input.value,rewound(input.value)))
    for (const {show} of series) row(show,'',marked(show.name,terms),
      show.removed ? `<small>${t('Wiederherstellen','Restore')}</small>` : `<small>${tracker(show).count} / ${show.episodes.length}</small>`,()=>{
        if (show.removed) {
          show.removed = false
          save()
        }
        openSeries(show)
      })
    if (arcs.length) heading(arcs.some(({show})=>show.staged) ? t('Arcs & Etappen','Arcs & stages') : 'Arcs')
    for (const {show,item} of arcs.slice(0,4)) row(show,`${escape(show.name)} · ${words(show).many} ${item.range}`,marked(titleOf(item),terms),
      completed(show,item) ? icon('check') : icon('chevron-right'),()=>openAt(show,{n:item.members.find(n=>!show.seen[n]) ?? item.id}))
    if (films.length) heading(filmLabel(films.map(({item}) => item)))
    for (const {show,item} of films.slice(0,4)) row(show,`${escape(show.name)} · ${item.year}`,marked(titleOf(item),terms),
      icon(show.filmSeen[item.id] ? 'check' : 'chevron-right'),()=>openAt(show,{film:item.id}))
    const books = episodes.filter(({show})=>isManga(show)).length
    if (episodes.length) heading(!books ? t('Folgen','Episodes') : books<episodes.length ? t('Folgen & Kapitel','Episodes & chapters') : t('Kapitel','Chapters'),episodes.length)
    for (const {show,item} of episodes.slice(0,limit)) row(show,escape(show.name)+(item.untitled ? '' : ' · '+label(show,item.n)),marked(titleOf(item),terms),
      icon(show.seen[item.n] ? 'check' : 'chevron-right'),()=>openAt(show,{n:item.n}))
    if (episodes.length>limit) {
      const more = document.createElement('button')
      more.className = 'load'
      more.textContent = t('Mehr anzeigen','Show more')
      more.onclick = () => {
        const place = results.querySelectorAll('button').length-1
        limit += 40
        update()
        results.querySelectorAll('button')[place]?.focus()
      }
      results.append(more)
    }
    if (!results.children.length) results.innerHTML = `<p>${t('Nichts gefunden.','Nothing found.')}</p>`
  }
  input.oninput = () => {
    limit = 8
    update()
    results.scrollTop = 0
  }
  // The letters run back, the last one first.
  async function wind(from, to) {
    play('wound')
    for (let i=1; i<=to.length; i++) {
      if (!still()) await new Promise(done => setTimeout(done,95))
      if (!input.isConnected || input.value!==to.slice(0,i-1)+from.slice(0,to.length-i+1)) return
      input.value = to.slice(0,i)+from.slice(0,to.length-i)
    }
    input.oninput()
    $('button',results)?.focus({focusVisible:false})
  }
  // The arrow keys walk from the field through the results and back.
  modal.onkeydown = e => {
    const stops = [input,...$$('button',results)], at = stops.indexOf(document.activeElement)
    if (!modal.classList.contains('finder') || at<0) return
    if (e.key==='Enter' && !at) { e.preventDefault(); stops[1]?.click() }
    if (e.key!=='ArrowDown' && e.key!=='ArrowUp') return
    e.preventDefault()
    stops[Math.max(0,Math.min(stops.length-1,at+(e.key==='ArrowDown' ? 1 : -1)))].focus()
  }
  update()
}

const syncMessages = () => ({
  running:t('Wird abgeglichen …','Syncing …'),
  ok:t('Alles aktuell','Up to date'),
  offline:t('Offline, wird nachgeholt','Offline, will sync later'),
  token:t('Der Schlüssel ist falsch oder abgelaufen','The token is wrong or expired'),
  denied:t('Dem Schlüssel fehlt „Contents: Read and write“','The token needs “Contents: Read and write”'),
  repo:t('Repository nicht gefunden oder nicht freigegeben','Repository not found or not allowed for this token'),
  public:t('Dieses Repository ist öffentlich, nimm ein privates','This repository is public, use a private one'),
  format:t('Datei beschädigt oder zu neu, nichts überschrieben','File damaged or too new, nothing overwritten'),
  busy:t('GitHub ist beschäftigt, versuch es gleich noch mal','GitHub is busy, try again in a moment'),
  server:t('GitHub antwortet gerade nicht richtig','GitHub is not responding correctly')
})

function updateSyncButton() {
  const button = $('#sync')
  button.dataset.state = !sync ? 'off' : ['ok','running'].includes(syncState) ? 'ok' : 'error'
  button.title = sync && syncState ? syncMessages()[syncState] : ''
  const failed = button.dataset.state==='error'
  $('small',button).textContent = !sync ? '' : failed && syncState!=='offline' ? t('Problem, bitte antippen','Problem, tap for details') : syncMessages()[syncState]
  // A closed menu must not hide a broken connection.
  const gear = $('#gear')
  gear.dataset.alert = failed && syncState!=='offline'
  gear.title = t('Einstellungen','Settings')
  gear.setAttribute('aria-label',gear.title + (gear.dataset.alert==='true' ? ' · '+t('Abgleich gestört','Sync problem') : ''))
  const line = $('.sync-status',modal)
  if (line) line.textContent = (syncMessages()[syncState] || '') + (syncState==='ok' && syncTime ? ' · '+syncTime.toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'}) : '')
}

// Take over a merged state from another device or an imported file.
function applyDocument(doc) {
  const stamps = values => Object.fromEntries(Object.entries(values || {}).filter(([,time])=>Number.isFinite(time) && time>0))
  for (const [id,item] of Object.entries(doc.shows)) {
    let show = all.find(s=>s.id===id)
    try {
      const {meta} = item
      if (/^s\d+$/.test(id) && meta && (!show || !sameShows({shows:meta},{shows:{name:show.name,total:show.episodes.length,source:show.source}}))) {
        const updated = customShow({id, name:String(meta.name), total:meta.total, source:meta.source})
        if (show) Object.assign(show,updated,{stillRequest:null})
        else all.push(show = updated)
      }
      if (!show) continue
      // The other device can already know chapters that are missing here.
      if (isManga(show)) extend(show,Math.max(show.episodes.length,highest(item.seen,item.ratings?.episodes)))
      show.seen = Object.fromEntries(Object.entries(stamps(item.seen)).filter(([n])=>show.episodes[n-1]))
      show.filmSeen = stamps(item.filmSeen)
      show.picks = {...item.picks}
      show.skipFiller = !!item.skipFiller
      show.hideFiller = !!item.hideFiller
      show.removed = !!item.removed
      if (validDesign(show.kind,item.design)) show.design = [...item.design]
      prepareRatings(show,guides[show.source.slug],item.ratings)
    } catch (error) { console.error(error) }
  }
  setFinds({...finds(),...doc.finds})
  saveFinds()
  setLost(doc.finds)
  if (typeof doc.name==='string') setMemberName(doc.name)
  if (doc.receipts) setReceipts(doc.receipts)
  if (doc.nights) setNights(doc.nights)
  if (doc.figures) setCollection(doc.figures)
  checkMarathon()
  localizeTheme()
  all.forEach(rememberStickers)
  rememberAlbum()
  if (modal.open) renderLater = true
  else rerender()
}

function startSync(config, base = null) {
  sync?.stop()
  syncConfig = config
  syncState = 'running'
  sync = createSync({
    store:remoteStore(config), base, local:last=>snapshot(all,last,personal()),
    apply(doc,changed) {
      if (changed) applyDocument(doc)
      saveLocal()
    },
    status(state) {
      if (state!==syncState && !['ok','running','offline'].includes(state)) notify(syncMessages()[state])
      syncState = state
      if (state==='ok') syncTime = new Date()
      updateSyncButton()
    }
  })
  updateSyncButton()
  return sync.run()
}

function syncDialog() {
  const connected = !!sync
  dialog(t('Geräte abgleichen','Sync devices'), `
    ${connected ? `<p>${t('Verbunden mit','Connected to')} <b>${escape(syncConfig.repo)}</b></p>
      <p class="sync-status" role="status"></p>
      <button class="btn primary sync-now">${icon('rotate-ccw')}${t('Jetzt abgleichen','Sync now')}</button>
      <button class="btn muted sync-off">${t('Dieses Gerät trennen','Disconnect this device')}</button>` : `
      <form>
        <label>${t('Privates Repository','Private repository')}<input name="repo" required value="PXrple01/kassetto-stand" pattern="[A-Za-z0-9\\-]+/[A-Za-z0-9._\\-]+" autocapitalize="off" spellcheck="false"></label>
        <label>${t('Schlüssel (Token)','Token')}<input name="token" type="password" required autocomplete="off" placeholder="github_pat_…">
          <small>${t('Nur auf eigenen Geräten eingeben','Only enter it on your own devices')}</small></label>
        <p class="sync-error" role="alert"></p>
        <button class="btn primary">${t('Verbinden','Connect')}</button>
      </form>`}
    <h3>${t('Sicherung','Backup')}</h3>
    <div class="backup"><button class="btn muted export">${t('Datei speichern','Save file')}</button>
      <button class="btn muted import">${t('Datei laden','Load file')}</button>
      <input type="file" accept="application/json,.json" hidden></div>`)
  if (connected) {
    $('.sync-now',modal).onclick = () => sync?.run()
    $('.sync-off',modal).onclick = () => {
      sync.stop()
      sync = syncConfig = syncState = null
      clearTimeout(syncTimer)
      for (const key of [syncKey,syncBaseKey]) try { localStorage.removeItem(key) } catch {}
      updateSyncButton()
      syncDialog()
    }
    updateSyncButton()
  } else $('form',modal).onsubmit = async e => {
    e.preventDefault()
    const form = e.target, button = $('.primary',form), error = $('.sync-error',form)
    const config = {repo:form.elements.repo.value.trim(), token:form.elements.token.value.trim()}
    button.disabled = true
    error.textContent = ''
    try {
      await remoteStore(config).check()
      localStorage.removeItem(syncBaseKey)
      localStorage.setItem(syncKey,JSON.stringify(config))
      const first = startSync(config)
      if (form.isConnected) syncDialog()
      await first
    } catch (problem) {
      error.textContent = syncMessages()[problem.code] || syncMessages().server
      button.disabled = false
    }
  }
  $('.export',modal).onclick = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot(all,sync?.base,personal()))],{type:'application/json'}))
    link.download = 'kassetto-' + new Date().toISOString().slice(0,10) + '.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),10000)
  }
  const picker = $('input[type=file]',modal)
  $('.import',modal).onclick = () => picker.click()
  picker.onchange = async () => {
    try {
      const doc = readDocument(await picker.files[0].text())
      applyDocument(merge(null,snapshot(all,sync?.base,personal()),doc))
      save()
      notify(t('Sicherung geladen','Backup loaded'))
    } catch { notify(t('Das ist keine Kassetto-Sicherung','This is not a Kassetto backup')) }
    picker.value = ''
  }
}

async function start() {
  let state = []
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(saved)) state = saved
  } catch { notify(t('Dein gespeicherter Stand ist nicht lesbar','Your saved progress cannot be read')) }

  // What this browser remembers about one series or manga
  const restore = saved => ({design:saved?.design || [0,0,0], filmSeen:saved?.filmSeen, picks:saved?.picks,
    skipFiller:!!saved?.skipFiller, hideFiller:!!saved?.hideFiller, removed:!!saved?.removed, seen:saved?.seen ?? {}})
  async function load(id) {
    const response = await fetch(asset('data/'+id+'.json'))
    if (!response.ok) throw new Error('Katalog fehlt: '+id)
    return response.json()
  }
  const [sources,metadata,stickers,books] = await Promise.all(['aniworld','guides','stickers','manga'].map(load))
  guides = metadata
  loadStickers(stickers)
  const extra = remembered(episodesKey)
  const catalog = await Promise.all(Object.entries(sources).map(async ([id,source]) => {
    const saved = state.find(s => s.id === id)
    const show = setSource({id, kind:source.kind || 'custom', name:source.name, minutes:source.minutes, episodes:await load(id), ...restore(saved)},source)
    if (source.adn) {
      running[id] = source.adn
      catalogLength[id] = show.episodes.length
      append(show,guides[source.slug],following(show.episodes.length,extra[id]?.list ?? [],[]))
    }
    show.seen = Object.fromEntries(Object.entries(show.seen).filter(([n])=>show.episodes[n-1]))
    return prepareRatings(show,guides[source.slug],saved?.ratings)
  }))
  all.push(...catalog)
  const {lists = {}, volumes = {}, checked:looked = 0} = remembered(chaptersKey)
  for (const [id,entry] of Object.entries(books)) {
    const saved = state.find(s => s.id === id), {kind,name,minutes} = entry
    const show = extend({id, kind, name, minutes, media:'manga', entry, looked, fresh:lists[id] ?? [], found:volumes[id], ...restore(saved)},saved?.total)
    show.seen = Object.fromEntries(Object.entries(show.seen).filter(([n])=>show.episodes[n-1]))
    all.push(prepareRatings(show,guides[entry.slug],saved?.ratings))
  }
  for (const item of state) if (/^s\d+$/.test(item.id) && !Object.hasOwn(sources,item.id)) {
    const show = customShow(item)
    all.push(prepareRatings(show,guides[show.source.slug],item.ratings))
  }
  for (const show of all) {
    // A new catalogue entry can open before it has bespoke artwork.
    if (!designOptions(show.kind).every(Array.isArray)) show.kind='custom'
    if (!validDesign(show.kind,show.design)) show.design = [0,0,0]
    expect(show,state.find(s => s.id===show.id))
  }
  all.forEach(rememberStickers)
  rememberAlbum()
  render()
  hide(library)
  $('#sync').disabled = false
  try {
    const config = JSON.parse(localStorage.getItem(syncKey))
    if (config?.repo && config.token) {
      let base = null
      try { base = readDocument(localStorage.getItem(syncBaseKey)) } catch {}
      startSync(config,base)
    }
  } catch { /* Sync stays off without readable settings. */ }
  checkMarathon()
  checkNews()
  tendLost({shows:active,number:()=>memberNumber(active()),name:memberName,shelf:shelfNow,busy,save,render:rerender,open:show=>openSeries(show)})
}

// Redraw without losing the open tab, search or scroll position.
function rerender() {
  const view = $('.view-switch [aria-pressed="true"]')?.dataset.view
  const query = $('.episode-header input')?.value
  const season = $('.episode-header select')?.value
  const open = $('.find')?.ariaExpanded==='true'
  const y = window.scrollY, books = $('.volumes-row')?.scrollLeft, allBooks = $('.volumes.open')
  render()
  if (view && $('.view-switch')) {
    const select = $('.episode-header select')
    searching(open)
    if (season!=='all' && [...select.options].some(({value}) => value===season)) {
      select.value = season
      select.onchange()
    } else if (query) {
      $('.episode-header input').value = query
      $('.episode-header input').oninput()
    }
    if (view!=='episodes') $(`[data-view="${view}"]`).click()
  }
  if (allBooks) $('.volumes-all')?.click()
  else if (books) $('.volumes-row')?.scrollTo(books,0)
  window.scrollTo(0,y)
}

for (const el of $$('i[data-icon]')) el.outerHTML = icon(el.dataset.icon)
localize()
function settings(open) {
  const gear = $('#gear')
  if (open === (gear.getAttribute('aria-expanded')==='true')) return
  gear.setAttribute('aria-expanded',open)
  $('#settings').inert = !open
  // The recap has a button of its own for the sounds.
  $('#sound').setAttribute('aria-checked',soundOn())
  play('gear',open)
}
$('#gear').onclick = () => settings($('#gear').getAttribute('aria-expanded')!=='true')
$('.settings').addEventListener('focusout', e => {
  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) settings(false)
})
for (const button of $$('.languages button')) button.onclick = () => {
  if (english === (button.dataset.lang==='en')) return
  setEnglish(!english)
  play('toggle')
  localize()
  rerender()
}
$('#sound').onclick = () => {
  setSound(!soundOn())
  $('#sound').setAttribute('aria-checked',soundOn())
  play('mark')
}
$('#sound').setAttribute('aria-checked',soundOn())
$('#recorder').onclick = () => {
  setRecorder(!usesRecorder())
  updateRecorder()
  play('toggle')
}
$('#claude').onclick = () => {
  settings(false)
  claudeSettings()
}
$('#sync').disabled = true
$('#sync').onclick = () => {
  settings(false)
  syncDialog()
}
// Browsers without an install prompt, such as Safari, need the manual way.
const apple = /iPhone|iPad/.test(navigator.userAgent) || navigator.platform==='MacIntel' && navigator.maxTouchPoints>1
function updateInstall() {
  const installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone
  $('#install').hidden = installed || !!window.kassettoAssets || !installPrompt && !apple
}
updateInstall()
$('#install').onclick = async () => {
  settings(false)
  if (installPrompt) {
    installPrompt.prompt()
    await installPrompt.userChoice
    installPrompt = null
    return updateInstall()
  }
  dialog(t('Als App installieren','Install as an app'),`<ol class="steps">
    <li>${t('Teilen-Symbol im Browser antippen','Tap the share icon in the browser')}</li>
    <li>${t('„Zum Home-Bildschirm“ wählen','Choose “Add to Home Screen”')}</li>
    <li>${t('„Hinzufügen“ antippen','Tap “Add”')}</li>
    <li>${t('In der App: Zahnrad, „Geräte abgleichen“','In the app: settings, “Sync devices”')}</li></ol>`)
}
modal.addEventListener('close', () => {
  if (!renderLater || modal.open) return
  renderLater = false
  rerender()
})
// Fetch the other device's progress on return, send pending changes on leaving.
document.addEventListener('visibilitychange', () => {
  clearTimeout(syncTimer)
  sync?.run()
})
window.addEventListener('online', () => sync?.run())
// A new find is saved like a check mark and appears on the card at once.
document.addEventListener('kassetto:find', () => {
  save()
  localizeTheme()
  if (pageName()==='ausweis') rerender()
})
$('#search').onclick = findShow
filter.onchange = render
let place = location.hash
window.onhashchange = () => {
  const article = $('.series article'), card = $('.member .card')
  const view = $('.scene')?.getBoundingClientRect(), spot = card?.getBoundingClientRect()
  if (article) {
    // The picture leaves with its object and in the colours of its page.
    article.style.setProperty('--accent-bright',getComputedStyle(article).getPropertyValue('--accent-bright'))
    $('.prop',article).freeze()
  }
  const left = active().find(show=>shelfLink(show)===place)
  const shelves = ['#watchlist','#manga'], from = shelves.indexOf(place), to = shelves.indexOf(location.hash)
  const other = from>=0 && to>=0 && from!==to, before = other && standing()
  place = location.hash
  window.scrollTo(0,0)
  settings(false)
  modal.close()
  filter.value = 'all'
  render(true)
  arrival?.land($('.series .scene, .cinema-screen'))
  arrival=null
  // The other shelf is on the back of this one.
  if (other) {
    $('.shelves').classList.add('moving')
    play('hop')
    turnAround(before,to-from)
  }
  if (card && to>=0) putBack(card,spot)
  if (!left) return
  const tape = $(`.shelf [data-show="${left.id}"] .kt-tape`)
  // A tape from a lower row returns to a place that is in view.
  const goal = tape?.getBoundingClientRect()
  if (goal && goal.top+goal.height/2>innerHeight) tape.scrollIntoView({block:'center'})
  const fresh = earned(left).map(arc=>arc.id).filter(id=>!known.get(left.id)?.has(id))
  rememberStickers(left)
  const back = isManga(left) ? closeBook(tape,article && {article,view},left) : eject(tape,article && {article,view},farewell())
  back.then(()=>{ if (tape?.isConnected) reward(tape,fresh) })
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  installPrompt = e
  updateInstall()
})
window.addEventListener('appinstalled', () => {
  installPrompt = null
  updateInstall()
})
// All files come from this device, see sw.js. A new version is loaded in the background and
// is there after the next reload. An open page only hears about it.
async function stayCurrent() {
  const worker = navigator.serviceWorker, before = worker.controller
  if (before) worker.addEventListener('controllerchange',()=>{
    // Do not mix files of both versions while the page is still loading.
    if (document.readyState!=='complete') return location.reload()
    notify(t('Eine neue Version ist da.','A new version is here.'),()=>location.reload(),t('Neu laden','Reload'),12000)
  })
  if (document.readyState!=='complete') await new Promise(done=>addEventListener('load',done,{once:true}))
  const registration = await worker.register('sw.js')
  // An app on the home screen can stay open for days.
  let last = Date.now()
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden || Date.now()-last<36e5) return
    last = Date.now()
    registration.update().catch(()=>{})
  })
}
// The portable file has no server and therefore no offline copy to manage.
if ('serviceWorker' in navigator && !window.kassettoAssets) stayCurrent().catch(console.error)
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if ($('#settings').contains(document.activeElement)) $('#gear').focus()
    settings(false)
    closeMenus()
    for (const prop of $$('.prop[aria-expanded="true"]')) prop.dismiss()
  }
})
// Dismiss on an actual outside target, never on a transient loss of focus.
document.addEventListener('focusin', e => {
  if (!e.target.closest('.crumbs .more,.crumbs .menu')) closeMenus()
})
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.crumbs .more,.crumbs .menu')) closeMenus()
  if (!e.target.closest('.settings')) settings(false)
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
  blank(t('Fehler beim Laden','Error while loading'), t('Erneut versuchen','Try again'), () => location.reload())
})
