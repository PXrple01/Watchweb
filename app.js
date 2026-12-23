import { prepareRatings, completed, rate, stats, skippedArc, storyArcs, highlight } from './ratings.js'
import { createProp, propChoices } from './props/index.js'
import { tracker, watchTime, skipped, veiled, markThrough, historyRows, setSource, parseSource, slugFor, addProviderStills, activity } from './tracker.js'
import { lift, insert, eject, quiet, foil, turnable, shuffle, reward, usesRecorder, setRecorder } from './motion.js'
import { localizeTheme, wear } from './theme.js'
import { loadStickers, earned, collectable, sticker, special, sheet, photograph } from './stickers.js'
import { play, soundOn, setSound } from './sound.js'
import { $, $$, asset, icon, escape, modal, english, setEnglish, t, locale, epLabel, titleOf, notify, toast, dialog, scoreText, scoreColor, duration } from './ui.js'
import { createIndex, search } from './search.js'
import { secretFor, secrets, finds, setFinds, saveFinds } from './finds.js'
import { overview, badges } from './badges.js'
import { renderCard, memberName, setMemberName } from './card.js'
import { hide, reveal, prank, farewell, blinks } from './secrets.js'
import { testcard, keepTime, osd } from './osd.js'
import { compass, filmDetails, flashInfo } from './films.js'
import { note, settle, receipts, setReceipts, unprinted, printed } from './marathon.js'
import { printReceipt, renderReceipts } from './receipt.js'
import { append, following, requestEpisodes } from './episodes.js'
import { createSync, remoteStore, snapshot, merge, sameShows, readDocument } from './sync.js'

const library = $('#library')
const filter = $('#filter select')
const propName = obj => english ? ({
  onepiece:'Treasure chest',naruto:'Scroll',compass:'Compass',hat:'Straw hat',ramen:'Ramen',headband:'Headband',
  zangetsu:'Zangetsu',phone:'Soul pager',badge:'Substitute badge',glove:'Boxing glove',bell:'Ring bell',timer:'Stopwatch',
  casebag:'Medical bag',book:'Picture book',tape:'Cassette',watch:'Pocket watch',journal:'Notebook',circle:'Transmutation circle'
})[obj.key] || obj.name : obj.name
function localize() {
  document.documentElement.lang = t('de','en')
  for (const [key,text] of Object.entries({scheme:t('Design','Appearance'),tint:t('Farbe der Kassette','Colour of the tape'),language:t('Sprache','Language'),sound:t('Geräusche','Sounds'),recorder:t('Videorekorder','Video recorder'),
    sync:t('Geräte abgleichen','Sync devices'),install:t('Als App installieren','Install as an app')})) $(`[data-label="${key}"]`).textContent = text
  for (const button of $$('.languages button')) button.setAttribute('aria-pressed',button.dataset.lang===t('de','en'))
  $('.languages').setAttribute('aria-label',t('Sprache','Language'))
  $('#settings').setAttribute('aria-label',t('Einstellungen','Settings'))
  updateSyncButton()
  updateRecorder()
  $('#draw span').textContent = t('Zufall','Surprise me')
  $('#draw').title = t('Kassetto wählt eine Serie für dich','Let Kassetto pick a series')
  $('#draw').setAttribute('aria-label',$('#draw').title)
  $('nav').setAttribute('aria-label',t('Bibliothek','Library'))
  $('a[href="#verlauf"]').lastChild.textContent = t('Verlauf','History')
  $('nav a[href="#ausweis"]').lastChild.textContent = t('Ausweis','Card')
  $('.themes').setAttribute('aria-label',t('Design','Appearance'))
  $('#search').title = t('Suchen','Search')
  $('#search').setAttribute('aria-label',$('#search').title)
  localizeTheme()
  filter.setAttribute('aria-label',t('Nach Status filtern','Filter by status'))
  const labels = t(['Alle Serien','Geplant','Angefangen','Abgeschlossen'],['All series','Planned','Watching','Finished'])
  Array.from(filter.options).forEach((option,i)=>option.textContent=labels[i])
}
const pages = {get watchlist(){return t('Meine Watchlist','My watchlist')}, get verlauf(){return t('Verlauf','History')}, get ausweis(){return t('Mein Ausweis','My card')}}
const pageName = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'watchlist'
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
  $('small',button).textContent = usesRecorder() ? t('Mit Gerät einlegen','Insert into the machine') : t('Nur drehen','Only turn the tape')
}

// Finds, receipts and the name on the card travel together with the watched episodes.
const personal = () => ({finds:finds(), name:memberName(), receipts:receipts()})

// Special stickers are not stored. Remember the ones you had, so that only a new
// one is celebrated.
const collected = new Set()
let party
const album = () => badges(overview(active(),Object.keys(finds()).length,secrets.length)).filter(badge=>badge.earned)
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

// --- Marathon, see marathon.js and receipt.js ---------------------------------------

let marathonEnd, streak = 0, printing = false
// Runs after every change. Closes a marathon that is over, shows the one that is running and
// prints what is waiting.
function checkMarathon() {
  if (!all.length) return
  const {count,ends,finished} = settle(active())
  streak = count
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
// The sign of a running marathon in the corner of the picture
function showStreak() {
  $('.onair')?.remove()
  if (streak) $('.scene')?.insertAdjacentHTML('beforeend',`<div class="onair" aria-hidden="true">${osd('●')}${osd('MARATHON '+streak)}</div>`)
}
// Nobody is interrupted: the receipt waits until the page is at rest. In a hidden page it
// waits for your return.
async function printNext() {
  if (printing || !unprinted()) return
  printing = true
  do await new Promise(done=>setTimeout(done,1200))
  while (!document.hidden && (modal.open || $('.ritual,.weather,.curtain,.toast,#notice.show')))
  printing = false
  const id = !document.hidden && unprinted()
  if (!id) return
  printed()
  printReceipt(id,receipts()[id],all,{changed:receiptsChanged})
}

// --- New episodes, see episodes.js -------------------------------------------------

const episodesKey = 'kassetto-episodes'
let running = {}, catalogLength = {}, checking = false
const savedEpisodes = () => { try { return JSON.parse(localStorage.getItem(episodesKey)) || {} } catch { return {} } }

async function checkEpisodes() {
  if (checking) return
  checking = true
  try {
    for (const [id,service] of Object.entries(running)) {
      const show = active().find(s=>s.id===id), {checked = 0, list = []} = savedEpisodes()[id] ?? {}
      if (!show || Math.abs(Date.now()-checked)<6*36e5) continue
      const fresh = following(catalogLength[id],list,await requestEpisodes(service))
      // Wait for a tape that is just moving.
      await quiet()
      const before = show.episodes.length, added = append(show,guides[show.source.slug],fresh)
      if (added.length) {
        prepareRatings(show,guides[show.source.slug],show.ratings)
        // Another device can know these episodes already. Keep its checkmarks and ratings.
        const other = sync?.base?.shows[id]
        for (const [mine,theirs] of [[show.seen,other?.seen],[show.ratings.episodes,other?.ratings?.episodes]]) {
          for (const {n} of added) if (theirs?.[n]) mine[n] ??= theirs[n]
        }
        saveLocal()
      }
      try { localStorage.setItem(episodesKey,JSON.stringify({...savedEpisodes(),[id]:{checked:Date.now(),list:fresh}})) } catch {}
      if (!added.length) continue
      if (modal.open) renderLater = true
      else rerender()
      const many = added.length>1
      notify(many ? added.length+t(' neue Folgen von ',' new episodes of ')+show.name : t('Neue Folge von ','New episode of ')+show.name,
        ()=>openAt(show,{n:before+1}),t('Ansehen','Show'),9000)
    }
  } catch { /* Offline or unavailable. The next visit tries again. */ }
  finally { checking = false }
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) return
  checkMarathon()
  checkEpisodes()
})

function saveLocal() {
  const data = all.map(({id, name, episodes, seen, filmSeen, picks, skipFiller, hideFiller, removed, design, source, ratings}) =>
    ({id, name, total:episodes.length, seen, filmSeen, picks, skipFiller, hideFiller, removed, design, source, ratings}))
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
    // The state and its last common version belong together, also with several tabs.
    if (sync?.base) localStorage.setItem(syncBaseKey, JSON.stringify(sync.base))
  }
  catch { notify(t('Speichern nicht möglich. Änderungen gelten nur für diese Sitzung.','Cannot save. Changes apply to this session only.')) }
}

const banners = {
  bleach:[['bleach','Ichigo'],['bleach2','Mondlicht','Moonlight'],['bleach3','Rukia']],
  ippo:[['ippo','Ippo'],['ippo2','Deckung','Guard'],['ippo3','Ring']],
  monster:[['monster','Tenma'],['monster2','Johan'],['monster3','Prag','Prague']],
  fmab:[['fmab','Elric-Brüder','Elric brothers'],['fmab2','Vollmond','Full moon'],['fmab3','Alchemie','Alchemy']],
  onepiece: [['onepiece','Ruffy','Luffy'],['sea','Flying Lamb','Going Merry'],['sword','Zorro','Zoro']],
  naruto: [['naruto','Naruto'],['leaf','Konoha'],['night','Kakashi']],
  custom: [['train','Küstenbahn','Coastal train'],['mountain','Fuji'],['city','Tokio','Tokyo']]
}
// Vertical focal points keep faces in the shallow desktop banner.
const bannerFocus = {bleach:59,bleach2:21,bleach3:11,ippo:23,ippo2:0,ippo3:12,
  monster:18,monster2:49,monster3:78,fmab:10,fmab2:20,fmab3:0}
const bannerName = b => (english && b[2]) || b[1]
const imageFor = banner => asset('assets/' + banner[0] + '.webp')
const shelfLink = show => '#serie/' + show.id
const episodeTarget = 'target="_blank" rel="noopener noreferrer"'
let destroyScene
let refreshDetail, visit, unroll
let flight, goal, installPrompt

function openSeries(show, tape) {
  modal.close()
  flight = lift(tape)
  if (tape && !flight) { play('toggle'); play('tune',show.kind) }
  if (tape && blinks()) setTimeout(()=>quiet().then(()=>reveal('noon')),600)
  location.hash = shelfLink(show)
}

// Open a series at one place of its list: an episode number or a movie.
function openAt(show, target) {
  modal.close()
  if (location.hash===shelfLink(show)) return visit(target)
  goal = target
  openSeries(show)
}

function render() {
  destroyScene?.()
  destroyScene = refreshDetail = visit = unroll = null
  const page = pageName()
  const show = active().find(s => shelfLink(s) === location.hash)
  for (const link of $$('nav a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  $('.page-title').hidden = !!show
  $('.actions').hidden = page !== 'watchlist'
  $('h1').textContent = pages[page]
  document.title = (show?.name ?? pages[page]) + ' · Kassetto'
  $('#filter span').textContent = filter.selectedOptions[0].text
  library.replaceChildren()
  library.className = show ? 'series' : ''
  wear(show,!!flight)
  if (show) {
    renderDetail(show,flight && !goal)
    if (goal) visit(goal)
    else if (flight) {
      insert(flight,$('.scene'),epLabel(tracker(show).next),show.kind,blinks())
      quiet().then(unroll)
    }
    flight = goal = null
    return
  }
  if (page === 'verlauf') return renderHistory()
  if (page === 'ausweis') return renderCard(library,active(),{open:openAt,replay:reveal,changed(){ save(); rerender() }})
  const items = active()
  const visible = items.filter(s => filter.value === 'all' || tracker(s).status === filter.value)
  if (!visible.length) {
    return items.length ? blank(t('Keine Serie mit diesem Status','No series with this status'),t('Alle Serien anzeigen','Show all series'),()=>{
      filter.value = 'all'
      render()
    }) : blank(t('Deine Watchlist ist leer','Your watchlist is empty'),t('Serien wiederherstellen','Restore series'),findShow)
  }
  const shelf = document.createElement('div')
  shelf.className = 'shelf'
  for (const show of visible) shelf.append(shelfItem(show))
  library.append(shelf)
  prank()
}

function markSeen(show, n, refresh) {
  const previous = show.seen[n]
  if (previous) delete show.seen[n]
  else {
    // The only place where one episode is checked off by itself.
    show.seen[n] = Date.now()
    note(show.id,n,show.seen[n])
  }
  play(previous ? 'unmark' : 'mark')
  save()
  refresh()
  const moment = !previous && secrets.find(({episode})=>episode?.[0]===show.id && episode[1]===n)
  if (moment) reveal(moment.id)
  notify(epLabel(n)+' · '+(previous ? t('Haken entfernt','Unchecked') : streak ? 'Marathon: '+streak+t(' Folgen',' episodes') : t('Gesehen','Watched')), () => {
    if (previous) show.seen[n] = previous
    else delete show.seen[n]
    play(previous ? 'mark' : 'unmark')
    save()
    refresh()
  })
}

async function drawSeries() {
  const shelf = $('.shelf')
  if (!shelf || shelf.classList.contains('drawing')) return
  const open = active().map(show=>({show,tape:$(`[data-show="${show.id}"] .kt-tape`,shelf)}))
    .filter(({show,tape})=>tape && tracker(show).status!=='done')
  if (!open.length) return notify(t('Hier ist schon alles gesehen.','Everything here is already watched.'))
  const {show,tape} = open[Math.floor(Math.random()*open.length)]
  if (await shuffle(shelf,open.map(entry=>entry.tape),tape)) openSeries(show,tape)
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
  tape.setAttribute('aria-description',tape.getAttribute('aria-description')+' · '+done+' Sticker')
}

function shelfItem(show) {
  const box = document.createElement('div')
  box.className = 'shelf-item'
  box.dataset.show = show.id
  const tape = window.createTape(show.kind, tracker(show).count, show.episodes.length, show.design[0], show.name)
  decorate(tape,show)
  tape.title = show.name+t(' · Alle Folgen · Zum Drehen ziehen',' · All episodes · Drag to rotate')
  const score = stats(show).all.average
  const label = score == null ? t('Noch keine Bewertung','No ratings yet') : scoreText(score)+'/10'
  box.innerHTML = `<div class="tape-actions">
    <button class="average" title="${t('Statistiken öffnen','Open statistics')}" aria-label="${escape(show.name)} · ${label} · ${t('Statistiken','Statistics')}">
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
  const headline = arc ? (justFinished ? t('Arc abgeschlossen','Arc complete') : t('Arc bewerten','Rate arc')) :
    t('Folge '+id+' bewerten','Rate episode '+id)
  const initial = current ?? 5.5
  dialog(headline, `
    ${justFinished ? `<div class="new-sticker">${sticker(show,item,titleOf(item))}<span>${t('Neuer Sticker für die Rückseite deiner Kassette','A new sticker for the back of your tape')}</span></div>` : ''}
    <p class="rating-title">${escape(titleOf(item))}</p>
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
  const {count,total,skipped:skipCount} = tracker(show)
  const arcs = storyArcs(show), done = arcs.filter(a=>completed(show,a)).length
  const time = watchTime(show)
  const categories = {all:t('Gesamt','Overall'), episodes:t('Folgen','Episodes'), arcs:'Arcs'}
  const name = row => titleOf(row.group==='episodes' ? show.episodes[row.id-1] : show.arcs.find(a=>a.id===row.id))
  const byline = row => row.group==='arcs' ? 'Arc' : epLabel(row.id)
  dialog(t('Statistiken','Statistics'), `
    <div class="stats-subtitle">${escape(show.name)}</div>
    <section class="watchtime">
      <div><small>${t('Gesehene Zeit','Time watched')}</small><b>${duration(time.watched)}</b></div>
      <div><small>${t('Verbleibend','Time left')}</small><b>${duration(time.remaining)}</b></div>
    </section>
    <div class="stats-progress">
      <span>${icon('eye')}${count}/${total} ${categories.episodes}</span>
      ${arcs.length ? `<span>${done}/${arcs.length} Arcs</span>` : ''}
      ${show.films.length ? `<span>${time.films}/${show.films.length} ${t('Filme','Movies')}</span>` : ''}
    </div>
    <p class="runtime-note">${t('Geschätzte Laufzeit','Estimated runtime')}${show.films.length ? t(' inkl. Filme',' incl. movies'):''}${skipCount ? ' · '+skipCount+t(' Filler übersprungen',' fillers skipped'):''}</p>
    <div class="metrics">
      ${Object.entries(categories).map(([key,title]) => {
        const {average} = summary[key]
        return `<button data-group="${key}"><span>${title}</span>
          <strong style="--score:${scoreColor(average)}">${scoreText(average)}</strong></button>`
      }).join('')}
    </div>
    <div class="picks"></div>
    <div class="stats-body"></div>`, 'statistics')
  const body = $('.stats-body',modal)
  const picks = $('.picks',modal)
  function showPicks(key) {
    picks.replaceChildren()
    for (const group of key==='all'?['episodes','arcs']:[key]) {
      const {row,confirmed} = highlight(show,group,summary)
      if (!row) continue
      const title = group==='arcs' ? t('Bester Arc','Best arc') : t('Beste Folge','Best episode')
      const section = document.createElement('section')
      section.className = 'pick'
      section.dataset.pick = group
      section.innerHTML = `<div><small>${title} · ${confirmed?t('Bestätigt','Confirmed'):t('Vorschlag','Suggested')}</small>
        <b>${row.group==='episodes'?row.id+' · ':''}${escape(name(row))}</b></div>
        <strong style="--score:${scoreColor(row.score)}">${scoreText(row.score)}</strong>
        <div class="pick-actions">
          ${confirmed ? '' : `<button class="confirm">${icon('check')}${t('Bestätigen','Confirm')}</button>`}
          <button class="alternative">${confirmed?t('Ändern','Change'):t('Andere Wahl','Choose another')}</button>
        </div>`
      picks.append(section)
      function confirm(id) {
        show.picks[group] = id
        save()
        showPicks(key)
      }
      if (!confirmed) $('.confirm',section).onclick = () => confirm(row.id)
      $('.alternative',section).onclick = () => {
        const items = summary[group].items
        section.innerHTML = `<label>${title}<select class="pick-list">${items.map(item=>
          `<option value="${item.id}" ${row.id===item.id?'selected':''}>${scoreText(item.score)} · ${byline(item)} · ${escape(name(item))}</option>`
        ).join('')}</select></label>
        <div class="pick-actions"><button class="confirm">${icon('check')}${t('Bestätigen','Confirm')}</button>
        <button class="cancel">${t('Abbrechen','Cancel')}</button></div>`
        const options = $('select',section)
        options.focus()
        $('.confirm',section).onclick = () => confirm(Number(options.value))
        $('.cancel',section).onclick = () => showPicks(key)
      }
    }
  }
  function select(key) {
    for (const button of $$('.metrics button',modal)) button.setAttribute('aria-pressed',button.dataset.group===key)
    showPicks(key)
    const {items,counts} = summary[key]
    const max = Math.max(1,...counts)
    const hint = key==='all' ? t('Jede bewertete Folge und jeder bewertete Arc zählt einmal.','Each rated episode and arc counts once.') :
      key==='episodes' ? t('Mit dem Stern am Vorschaubild bewertest du eine Folge.','Tap the star on a thumbnail to rate an episode.') :
      t('Nach der letzten offenen Folge kannst du den Arc bewerten.','Finish the last remaining episode to rate an arc.')
    body.innerHTML = `
      <div class="chart-heading"><h3>${t('Verteilung','Distribution')}</h3><span>${items.length} ${items.length===1?t('Bewertung','rating'):t('Bewertungen','ratings')}</span></div>
      <div class="histogram">
        ${counts.map((n,i)=>`<div aria-label="${i+1}/10 × ${n}" style="--score:${scoreColor(i+1)}">
          <small>${n || ''}</small><i style="height:${n/max*50+4}px"></i><b>${i+1}</b>
        </div>`).join('')}
      </div>
      <p>${hint} ${t('Balken auf ganze Punkte gerundet.','Bars are rounded to whole points.')}</p>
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

function arcRows(show, container, update) {
  function row(arc, place) {
    const omit = skippedArc(show,arc)
    const total = arc.members.filter(n=>!skipped(show,show.episodes[n-1])).length
    const count = arc.members.filter(n=>show.seen[n]).length
    const ready = completed(show,arc)
    const score = ready && !arc.extra && show.ratings.arcs[arc.id]
    const label = omit ? t('Übersprungen','Skipped') : score ? scoreText(score)+' / 10' :
      ready ? (arc.extra ? t('Gesehen','Watched') : t('Bewerten','Rate')) : arc.ongoing ? t('Läuft','Ongoing') : count+' / '+total
    return `<div class="arc-row">
      <span class="arc-index">${ready ? sticker(show,arc,titleOf(arc)) : place}</span>
      <div class="arc-info"><strong>${escape(titleOf(arc))}</strong>
        <small>${arc.members.length===1?t('Folge','Episode'):t('Folgen','Episodes')} ${arc.range}</small>
        <span class="arc-meter"><i style="width:${total?100*count/total:0}%"></i></span>
      </div>
      ${arc.extra ? `<span class="arc-state">${ready ? icon('check') : ''}${label}</span>` :
        `<button class="arc-rate${score ? ' rated' : ''}" data-arc="${show.arcs.indexOf(arc)}" aria-label="${escape(titleOf(arc))} · ${label}" ${ready?'':'disabled'}
        ${score ? `style="--score:${scoreColor(score)}"` : ''}>
        ${omit?'':icon(ready ? 'star' : 'lock')}${label}
      </button>`}
    </div>`
  }
  const extras = show.arcs.filter(arc=>arc.extra)
  container.innerHTML = storyArcs(show).map((arc,i)=>row(arc,String(i+1).padStart(2,'0'))).join('')+(!extras.length ? '' :
    `<div class="extras"><h3>${t('Extra (Filler-Arcs)','Extra (filler arcs)')}</h3><p>${t('Geschichten, die es nur im Anime gibt. Sie brauchen keine Bewertung.','Stories that only exist in the anime. They need no rating.')}</p></div>`+
    extras.map((arc,i)=>row(arc,'E'+(i+1))).join(''))
  container.onclick = event => {
    const button = event.target.closest('button[data-arc]')
    if (!button || button.disabled) return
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
  const label = n => n+' '+(n===1 ? t('Folge','episode') : t('Folgen','episodes'))
  return `<section class="activity">
    <div class="activity-numbers">
      <div><b>${icon('flame')}${streak}</b><small>${streak===1?t('Tag in Folge','day in a row'):t('Tage in Folge','days in a row')}</small></div>
      <div><b>${week}</b><small>${t('Folgen diese Woche','episodes this week')}</small></div>
    </div>
    <div class="days" role="img" aria-label="${t('Kalender der letzten 18 Wochen','Calendar of the last 18 weeks')} · ${label(days.reduce((sum,d)=>sum+d.count,0))}">
      ${days.map(({date,count},i)=>`<i data-level="${level(count)}" style="--week:${Math.floor(i/7)}" title="${date.toLocaleDateString(locale())} · ${label(count)}"></i>`).join('')}
    </div>
  </section>`
}

function renderHistory() {
  const rows = historyRows(active())
  if (!rows.length && !Object.keys(receipts()).length) return blank(t('Noch keine Folge gesehen','No episodes watched yet'), t('Zur Watchlist','Go to watchlist'), () => { location.hash='watchlist' })
  library.innerHTML = calendar()+'<section class="bons"></section><div class="history-list"></div>'
  renderReceipts($('.bons'),all,{running:streak,changed:receiptsChanged})
  const list = $('.history-list')
  let index = 0
  function more() {
    $('.load', list)?.remove()
    for (const {show,episode,time} of rows.slice(index, index + 50)) {
      list.insertAdjacentHTML('beforeend', `<a href="${episode.url}" ${episodeTarget}>
        <span><small>${escape(show.name)} · ${epLabel(episode.n)}</small>${escape(titleOf(episode))}</span>
        <time>${new Date(time).toLocaleDateString(locale())}</time>${icon('chevron-right')}</a>`)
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
    // The first tap reveals the number, the next one goes to the episode.
    if (event.detail && touch && button.getAttribute('aria-expanded') !== 'true') return reveal(true)
    play('toggle')
    jump()
  }
  destroyScene = () => model?.destroy()
  return episode => {
    model?.setEpisode(episode.n)
    button.setAttribute('aria-label', `${propName(prop)} · ${epLabel(episode.n)} · ${t('In der Liste zeigen','Show in the list')}`)
    $('.flat-number',button).textContent = epLabel(episode.n)
  }
}

// Movies whose details are open. They stay open when the page is drawn again.
const unfolded = new Set()

// "brief" starts with a short list, because a tape is about to slide in.
function renderDetail(show, brief) {
  const banner = banners[show.kind][show.design[1]]
  const {kind, episodes, source} = show
  library.innerHTML = `
    <div class="crumbs">
      <a href="#watchlist">${icon('arrow-left')}Watchlist</a>
      <div class="detail-tools">
        <button class="btn muted series-stats" aria-label="${t('Statistiken','Statistics')}" title="${t('Statistiken','Statistics')}">${icon('chart')}</button>
        <button class="btn muted change">${icon('sliders-horizontal')}${t('Gestaltung','Customize')}</button>
      </div>
    </div>
    <article class="${kind}" aria-label="${escape(show.name)}">
      <div class="scene">
        <img class="art" style="object-position:50% ${bannerFocus[banner[0]]??50}%" src="${imageFor(banner)}" alt="${bannerName(banner)}">
        <div class="scene-actions">
          <button class="more glass" aria-expanded="false" aria-label="${t('Serienoptionen','Series options')}">${icon('ellipsis')}</button>
        </div>
        <div class="details">
          <h1>${kind === 'custom' ? escape(show.name) :
            `<img class="logo" src="${asset('assets/' + kind + '-logo.' + (kind === 'onepiece' ? 'webp' : 'png'))}" alt="${escape(show.name)}">`}</h1>
          <button class="progress" title="${t('Fortschritt bearbeiten','Edit progress')}">
            <span class="meter-text"><span class="numbers"></span><span class="percent"></span></span>
            <span class="rail"><span></span><i></i></span>
          </button>
          <div class="episode-actions">
            <a class="next" ${episodeTarget}></a>
            <button class="episodes glass" title="${t('Zur nächsten offenen Folge springen','Jump to the next unwatched episode')}" aria-label="${t('Zur nächsten offenen Folge springen','Jump to the next unwatched episode')}">${icon('list-video')}</button>
          </div>
        </div>
        <button class="prop" aria-expanded="false">
          <canvas aria-hidden="true"></canvas><img alt="" hidden><span class="flat-number" hidden></span>
        </button>
      </div>
      <div class="menu" hidden>
        <button data-act="progress">${icon('pencil')}${t('Fortschritt ändern','Edit progress')}</button>
        <button data-act="expand">${icon('expand')}${t('Panorama ansehen','View panorama')}</button>
        ${show.userAdded?`<button data-act="source">${icon('film')}${t('Quelle bearbeiten','Edit source')}</button>`:''}
        <button data-act="remove">${icon('trash-2')}${t('Entfernen','Remove')}</button>
      </div>
    </article>
    <section class="chapters">
      <div class="episode-header">
        <div class="view-switch">
          <button class="show-episodes" data-view="episodes" aria-pressed="true">${t('Folgen','Episodes')}</button>
          <button class="show-arcs" data-view="arcs" aria-pressed="false" ${show.arcs.length?'':'hidden'}>Arcs<span hidden></span></button>
          <button class="show-films" data-view="films" aria-pressed="false" ${show.films.length?'':'hidden'}>${t('Filme','Movies')}</button>
        </div>
        <label class="field">${icon('search')}<input type="search" aria-label="${t('Folge suchen','Find an episode')}" placeholder="${t('Folge oder Titel','Episode or title')}"></label>
        <select aria-label="${t('Staffel wählen','Select season')}">
          <option value="all">${t('Alle Staffeln','All seasons')}</option>
          ${source.seasons.map((length,i)=>`<option value="${i+1}">${t('Staffel','Season')} ${i+1} · ${length}</option>`).join('')}
        </select>
        <label class="filler-mode" ${episodes.some(ep=>ep.tag==='filler')?'':'hidden'}><span></span>${icon('chevron-down')}
          <select aria-label="${t('Filler-Folgen','Filler episodes')}">
            <option value="show">${t('Filler zeigen','Show fillers')}</option>
            <option value="skip">${t('Filler überspringen','Skip fillers')}</option>
            <option value="hide">${t('Filler ausblenden','Hide fillers')}</option>
          </select></label>
      </div>
      <section class="arcs" hidden>
        <p>${t('Schließe einen Arc ab, um ihn zu bewerten.','Complete an arc to rate it.')}${show.arcs.some(arc=>arc.extra) ? ' '+t('Filler-Arcs stehen ganz unten.','Filler arcs are at the bottom.') : ''}</p>
        <div class="arc-list"></div>
      </section>
      <section class="films" hidden>
        <p>${t('Empfohlene Reihenfolge. Filme und Specials verändern die Nummerierung der Serie nicht.','Suggested order. Movies and specials do not change the episode numbers.')}</p>
        <div class="film-list"></div>
      </section>
      <div class="grid"></div>
    </section>`
  const updateProp = mountObject($('.prop'),show,()=>jump())
  const rows = $('.grid')
  const select = $('.episode-header select')
  const input = $('.episode-header input')
  const fillers = $('.filler-mode')
  const arcSection = $('.arcs')
  const arcButton = $('.show-arcs')
  const filmSection = $('.films')
  const badge = $('span',arcButton)
  const header = $('.episode-header')
  let key = 'episodes', mode = 'all'
  let waiting = [], shown = []
  const watch = new AbortController(), stop = destroyScene
  for (const type of ['scroll','resize']) addEventListener(type,nearby,{passive:true,signal:watch.signal})
  destroyScene = () => { watch.abort(); stop() }

  function switchView(view) {
    key = view
    for (const b of $$('[data-view]',header)) b.setAttribute('aria-pressed',b.dataset.view===view)
    rows.hidden = select.hidden = input.parentElement.hidden = view!=='episodes'
    arcSection.hidden = view!=='arcs'
    filmSection.hidden = view!=='films'
    $('.no-match').hidden=true
    fillers.hidden = view==='films' || !episodes.some(ep=>ep.tag==='filler')
    update()
    if (header.getBoundingClientRect().top<=1) $('.chapters').scrollIntoView()
    nearby()
  }
  for (const b of $$('[data-view]',header)) b.onclick = ()=>switchView(b.dataset.view)
  $('.series-stats').onclick = () => showStats(show)

  const filmName = film => film.type || t('Film','Movie')
  function filmCard(film) {
    const seen = !!show.filmSeen[film.id], open = unfolded.has(show.id+film.id)
    const after = t('Nach Folge ','After episode ')+film.after
    return `<div class="film-card ${seen?'seen':''}" data-film="${film.id}">
      <a class="ticket" href="${escape(film.url)}" ${episodeTarget}>
        <small>${icon('film')}${filmName(film)} · ${film.year}</small>
        <b>${escape(titleOf(film))}</b>
        <span>${after} · ${film.minutes} min</span>
        ${film.provider?`<em>${escape(film.provider)} ${icon('external')}</em>`:''}
      </a>
      ${film.story ? `<button class="film-info" aria-expanded="${open}">${icon('compass')}<span>${compass(show,film)}</span><b>INFO</b></button>
      <div class="film-details" ${open?'':'hidden'}>${open ? filmDetails(show,film) : ''}</div>` : ''}
      <button class="mark" aria-label="${escape(titleOf(film))} · ${t('Gesehen','Watched')}" aria-pressed="${seen}">${icon('check')}</button>
    </div>`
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
    rating.title = t('Folge '+n+' bewerten','Rate episode '+n) + (score ? ' · '+scoreText(score)+'/10' : '')
    rating.setAttribute('aria-label',rating.title)
    const toggle = $('.mark',card)
    toggle.title = seen ? t('Als ungesehen markieren','Mark as unwatched') : t('Als gesehen markieren','Mark as watched')
    toggle.setAttribute('aria-pressed',seen)
    toggle.setAttribute('aria-label',epLabel(n)+' · '+t('Gesehen','Watched'))
    if (ep.tag==='filler') $('.episode-tag',card).textContent=ignored ? t('Filler · Übersprungen','Filler · Skipped') : 'Filler'
  }

  function update() {
    const {count,total,next,skipped:skipCount} = tracker(show)
    const included = total-skipCount
    const ratio = included ? count/included : 1
    const percent = Math.floor(ratio*1000)/10
    $('.numbers').textContent = `${count} / ${included} ${included===1?t('Folge','Episode'):t('Folgen','Episodes')}`
    $('.percent').textContent = percent.toLocaleString(locale())+' %'
    $('.rail span').style.width = (100*ratio)+'%'
    // The reel rolls along the tape. One turn covers its own circumference.
    $('.rail i').style.left = (100*ratio)+'%'
    $('.rail i').style.rotate = ratio*1440+'deg'
    $('.progress').setAttribute('aria-label',t(`${count} von ${included} Folgen gesehen. Fortschritt bearbeiten`,`${count} of ${included} episodes watched. Edit progress`))
    $('.next').innerHTML = icon('play')+epLabel(next)
    $('.next').href = episodes[next-1].url
    $('.next').title = t('Bei AniWorld öffnen','Open on AniWorld')
    updateProp(episodes[next-1])
    const pending = show.arcs.filter(arc=>wantsRating(show,arc)).length
    badge.textContent = pending
    badge.hidden = !pending
    arcButton.title = pending ? pending+t(' abgeschlossene Arcs ohne Bewertung',' completed arcs without a rating') : t('Arc-Übersicht','Arc overview')
    if (key==='arcs') arcRows(show,$('.arc-list'),update)
    if (key==='films') $('.film-list').innerHTML = show.films.map(filmCard).join('')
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
    return `<div class="ep${show.seen[ep.n] ? ' seen' : ''}${skipped(show,ep) ? ' skipped' : ''}" data-n="${ep.n}" ${veiled(show,ep) ? 'hidden' : ''}><a href="${ep.url}" ${episodeTarget} title="AniWorld · ${t('Staffel','Season')} ${ep.season}, ${epLabel(ep.number)}"><span class="thumb"></span><span class="ep-info"><small>${epLabel(ep.n)}</small>${escape(titleOf(ep))}</span></a></div>`
  }
  function furnish(card) {
    if (!card.dataset.n || $('.mark',card)) return
    const {tag,stills} = episodes[Number(card.dataset.n)-1]
    $('.thumb',card).innerHTML = `<span class="still">${icon('film')}</span>
      ${tag ? `<span class="episode-tag ${tag}">${tag==='filler'?'Filler':t('Kanon + Filler','Canon + Filler')}</span>` : ''}
      <span class="play">${icon('play')}</span>`
    card.insertAdjacentHTML('beforeend',`<button class="rate-ep">${icon('star')}<span></span></button><button class="mark">${icon('check')}</button>`)
    updateCard(card)
    loadStill($('.still',card),stills)
  }

  // Completes the cards around the screen. They are in order, so a few looks are enough
  // to find the first one. Observing each of a thousand cards would slow down scrolling.
  function nearby() {
    if (rows.hidden) return
    const reach = 700, close = []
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
    waiting = episodes.filter(ep=>select.value==='all' || ep.season===Number(select.value))
    rows.replaceChildren()
    more(count)
    mode = select.value
    hint(onlyFillers())
    update()
  }
  function more(count = waiting.length) {
    if (!waiting.length) return
    rows.insertAdjacentHTML('beforeend',waiting.splice(0,count).map(ep=>episodeCard(ep)+show.films.filter(f=>f.after===ep.n).map(filmCard).join('')).join(''))
    shown = [...rows.children].filter(card=>!card.hidden)
    nearby()
  }
  // Which cards are in the list: all of them, all but the fillers, or the matches of a search.
  function sift(match = item => !veiled(show,item)) {
    for (const card of rows.children) {
      card.hidden = !match(card.dataset.n ? episodes[Number(card.dataset.n)-1] : show.films.find(f=>f.id===Number(card.dataset.film)))
    }
    shown = [...rows.children].filter(card=>!card.hidden)
  }
  function hint(text) {
    $('.no-match').textContent = text || ''
    $('.no-match').hidden = !text
  }
  const onlyFillers = () => !waiting.length && !shown.some(card=>card.dataset.n) &&
    t('Diese Staffel besteht nur aus Fillern. Sie sind gerade ausgeblendet.','This season is all filler, which is hidden at the moment.')
  // The rest of the list follows in portions, so that the page never stops for long.
  unroll = () => {
    if (!rows.isConnected || !waiting.length) return
    more(200)
    flag()
    setTimeout(unroll,60)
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
    select.value = 'all'
    input.value = ''
    if (mode!=='all') draw()
    more()
    sift()
    hint()
    jumpTo(n,true,film)
  }
  const jump = () => visit({n:tracker(show).next})
  refreshDetail = arc => {
    for (const card of $$('.ep',rows)) updateCard(card)
    update()
    jump()
    if (wantsRating(show,arc)) chooseRating(show,arc,update,true)
  }
  input.oninput = () => {
    select.value='all'
    if (mode!=='all') draw()
    more()
    const q=input.value.trim().toLowerCase()
    const numeric=/^\d+$/.test(q)
    const n=numeric ? Number(q) : null
    $('.jump-target',rows)?.classList.remove('jump-target')
    if (!q || numeric) sift()
    else sift(item => [item.name,item.title,item.en].some(title=>title?.toLowerCase().includes(q)))
    hint((numeric ? !episodes[n-1] : !shown.length) && t('Keine passende Folge gefunden.','No matching episode.'))
    if (numeric && episodes[n-1]) jumpTo(n)
    else $('.chapters').scrollIntoView({block:'start'})
    nearby()
  }
  input.onkeydown = e=>{
    if (e.key==='Enter' && /^\d+$/.test(input.value.trim())) jumpTo(Number(input.value),true)
  }
  select.onchange = () => {
    input.value=''
    draw()
    $('.chapters').scrollIntoView({block:'start'})
  }
  const choice = $('select',fillers)
  choice.value = !show.skipFiller ? 'show' : show.hideFiller ? 'hide' : 'skip'
  const labelFillers = () => { $('span',fillers).textContent = choice.selectedOptions[0].text }
  labelFillers()
  choice.onchange = () => {
    // Keep the place in the list when cards above it come or go.
    const {top,bottom} = header.getBoundingClientRect()
    const stay = top<=1 && shown.find(card=>card.getBoundingClientRect().bottom>bottom && episodes[card.dataset.n-1]?.tag!=='filler')
    const before = stay && stay.getBoundingClientRect().top
    show.skipFiller = choice.value!=='show'
    show.hideFiller = choice.value==='hide'
    labelFillers()
    play('toggle')
    save()
    for (const card of $$('.ep',rows)) updateCard(card)
    input.value = ''
    sift()
    hint(onlyFillers())
    if (stay) window.scrollBy(0,stay.getBoundingClientRect().top-before)
    nearby()
    update()
    notify({show:t('Filler zählen wieder mit.','Fillers count again.'),skip:t('Filler werden übersprungen und zählen nicht mit.','Fillers are skipped and do not count.'),
      hide:t('Filler sind ausgeblendet und zählen nicht mit.','Fillers are hidden and do not count.')}[choice.value])
  }
  $('.chapters').onclick = e=>{
    const film = e.target.closest('[data-film]'), goal = e.target.closest('[data-jump]')
    if (goal) return visit({n:Number(goal.dataset.jump)})
    if (film && e.target.closest('.film-info')) return unfold(film)
    if (film && e.target.closest('.mark')) {
      const id = film.dataset.film
      if (show.filmSeen[id]) delete show.filmSeen[id]
      else show.filmSeen[id]=Date.now()
      play(show.filmSeen[id] ? 'mark' : 'unmark')
      save()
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
  $('.episodes').onclick = jump
  $('.progress').onclick = () => editProgress(show)
  $('.change').onclick = () => customize(show)
  setupMenu(show, banner)
  rows.insertAdjacentHTML('beforebegin','<p class="no-match" hidden></p>')
  draw(brief ? 24 : undefined)
  showStreak()
  if (show.userAdded) findStills(show).then(() => {
    for (const still of $$('.still',rows)) loadStill(still,episodes[Number(still.closest('.ep').dataset.n)-1].stills)
  })
}


function loadStill(el, sources = []) {
  if (!sources.length || el.dataset.source === sources[0]) return
  el.dataset.source = sources[0]
  $('img',el)?.remove()
  el.classList.remove('loaded')
  const img = new Image()
  img.loading = 'lazy'
  img.decoding = 'async'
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
    if (action === 'source') editSource(show)
    if (action === 'expand') dialog(show.name, `<img class="full-art" src="${imageFor(banner)}" alt="${bannerName(banner)}">`, 'wide')
  }
}
function editProgress(show) {
  const {total,next,status} = tracker(show)
  dialog(show.name, `
    <form>
      <label>${t('Bis einschließlich Folge gesehen','Watched through episode')}
        <input type="number" autofocus min="0" max="${total}" required value="${status === 'done' ? total : next-1}">
      </label>
      <div class="shortcuts"><button type="button" value="0">${t('Zurücksetzen','Reset')}</button>
        <button type="button" value="${total}">${t('Bis Folge ','Through episode ')+total}</button></div>
      <p>${t('Ersetzt den bisherigen Sehstand. Spätere Folgen werden als ungesehen markiert.','Replaces current progress. Later episodes will be marked as unwatched.')}</p>
      <button class="btn primary">${t('Fortschritt speichern','Save progress')}</button>
    </form>`)
  const input = $('input', modal)
  for (const button of $$('.shortcuts button', modal)) button.onclick = () => { input.value = button.value }
  $('form',modal).onsubmit = e => {
    e.preventDefault()
    const n = input.valueAsNumber
    const arc = show.episodes[n-1]?.arc
    // A bulk update may finish many arcs. Only prompt at the chosen endpoint.
    const finishes = arc && arc.members.filter(id=>!skipped(show,show.episodes[id-1])).at(-1) === n && !completed(show,arc)
    markThrough(show,n)
    play('wind')
    save()
    modal.close()
    refreshDetail(finishes ? arc : null)
  }
}

function removeShow(show) {
  dialog(t('Serie entfernen?','Remove series?'), `<p>${escape(show.name)}${t(' aus deiner Watchlist entfernen? Über die Suche kannst du sie mit Sehstand und Bewertungen wiederherstellen.',' will be removed from your watchlist. Restore it along with your progress and ratings via search.')}</p>
    <button class="btn primary">${t('Entfernen','Remove')}</button>`)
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
  return setSource({seen:{}, design:[0,0,0], ...data, episodes,kind:'custom',userAdded:true},source)
}

function editSource(existing) {
  dialog(t('Quelle bearbeiten','Edit source'), `
    <form>
      <label>${t('Serientitel','Series title')}<input name="series" maxlength="60" placeholder="${t('Titel eingeben','Enter title')}" required autofocus></label>
      <label>AniWorld-Link<input type="url" name="source" placeholder="https://aniworld.to/anime/…" required></label>
      <label>${t('Folgen je Staffel','Episodes per season')}<input name="counts" placeholder="12, 24, 12" required>
        <small>${t('Für jede Staffel die Anzahl der Folgen mit Komma trennen.','Separate episode counts with commas.')}</small>
      </label>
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
    if (!name) series.setCustomValidity(t('Bitte gib einen Titel ein.','Please enter a title.'))
    else if (duplicate) series.setCustomValidity(t('Diese Serie ist bereits in deiner Watchlist.','This series is already in your watchlist.'))
    else if (!parseSource(source.value,'1')) source.setCustomValidity(t('Bitte eine AniWorld-Serienadresse eintragen.','Enter an AniWorld series URL.'))
    else if (!mapping) counts.setCustomValidity(t('Gib positive ganze Zahlen mit maximal 9999 Folgen insgesamt ein.','Enter positive whole numbers totalling at most 9999 episodes.'))
    else if ([...Object.keys(existing.seen),...Object.keys(existing.ratings.episodes)].some(n=>Number(n)>total)) counts.setCustomValidity(t('Gespeicherte Folgen liegen außerhalb der neuen Gesamtzahl.','Saved episodes exceed the new total.'))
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

function customize(show) {
  const {kind} = show
  const draft = [...show.design]
  const lists = [window.coverChoices[kind], banners[kind].map(bannerName), propChoices[kind].map(propName)]
  const {count,total} = tracker(show)
  dialog(t('Gestaltung','Customize'),`
    <div class="chooser">
    ${lists.map((section,i)=>`<section>
      <h3>${t(['VHS-Cover','Banner','3D-Objekt'],['VHS cover','Banner','3D object'])[i]}</h3>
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
      const button = i===0 ? window.createTape(kind,count,total,j,show.name) : document.createElement('button')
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
    $('.change').focus({preventScroll:true})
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
    <label class="field">${icon('search')}<input type="search" aria-label="${t('Serie, Folge oder Arc','Series, episode or arc')}" placeholder="${t('Serie, Folge oder Arc','Series, episode or arc')}" autocomplete="off" spellcheck="false" autofocus></label>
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
    const {series,arcs,films,episodes,words} = search(index,input.value)
    const secret = secretFor(input.value)
    if (secret) row(null,t('Geheimwort','Secret word'),t(...secret.name),icon('chevron-right'),()=>{ modal.close(); reveal(secret.id) })
    for (const {show} of series) row(show,'',marked(show.name,words),
      show.removed ? `<small>${t('Wiederherstellen','Restore')}</small>` : `<small>${tracker(show).count} / ${show.episodes.length}</small>`,()=>{
        if (show.removed) {
          show.removed = false
          save()
        }
        openSeries(show)
      })
    if (arcs.length) heading('Arcs')
    for (const {show,item} of arcs.slice(0,4)) row(show,`${escape(show.name)} · ${t('Folgen','Episodes')} ${item.range}`,marked(titleOf(item),words),
      completed(show,item) ? icon('check') : icon('chevron-right'),()=>openAt(show,{n:item.members.find(n=>!show.seen[n]) ?? item.id}))
    if (films.length) heading(t('Filme','Movies'))
    for (const {show,item} of films.slice(0,4)) row(show,`${escape(show.name)} · ${item.year}`,marked(titleOf(item),words),
      icon(show.filmSeen[item.id] ? 'check' : 'chevron-right'),()=>openAt(show,{film:item.id}))
    if (episodes.length) heading(t('Folgen','Episodes'),episodes.length)
    for (const {show,item} of episodes.slice(0,limit)) row(show,`${escape(show.name)} · ${epLabel(item.n)}`,marked(titleOf(item),words),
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
  ok:t('Alles auf dem neuesten Stand','Everything is up to date'),
  offline:t('Keine Verbindung. Dein Stand bleibt auf diesem Gerät und wird später abgeglichen.','Offline. Your progress stays on this device and will sync later.'),
  token:t('GitHub lehnt den Schlüssel ab. Er ist falsch oder abgelaufen.','GitHub rejected the token. It is wrong or expired.'),
  denied:t('GitHub verweigert den Zugriff. Der Schlüssel braucht „Contents: Read and write“.','GitHub denied access. The token needs “Contents: Read and write”.'),
  repo:t('Repository nicht gefunden. Prüfe den Namen und ob der Schlüssel dafür freigegeben ist.','Repository not found. Check its name and whether the token may access it.'),
  public:t('Dieses Repository ist öffentlich. Bitte nimm ein privates.','This repository is public. Please use a private one.'),
  format:t('Die gespeicherte Datei ist beschädigt oder stammt von einer neueren Version. Es wurde nichts überschrieben.','The saved file is damaged or from a newer version. Nothing was overwritten.'),
  busy:t('GitHub ist gerade nicht auf dem neuesten Stand. Bitte versuche es gleich noch einmal.','GitHub is still catching up. Please try again shortly.'),
  server:t('GitHub antwortet gerade nicht richtig. Bitte versuche es später noch einmal.','GitHub is not responding correctly. Please try again later.')
})

function updateSyncButton() {
  const button = $('#sync')
  button.dataset.state = !sync ? 'off' : ['ok','running'].includes(syncState) ? 'ok' : 'error'
  button.title = sync && syncState ? syncMessages()[syncState] : ''
  const failed = button.dataset.state==='error'
  $('small',button).textContent = !sync ? t('Nicht verbunden','Not connected') : syncState==='running' ? t('Wird abgeglichen …','Syncing …') :
    syncState==='offline' ? t('Offline, wird nachgeholt','Offline, will sync later') : failed ? t('Problem, bitte antippen','Problem, tap for details') : t('Alles aktuell','Up to date')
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
      show.seen = Object.fromEntries(Object.entries(stamps(item.seen)).filter(([n])=>show.episodes[n-1]))
      show.filmSeen = stamps(item.filmSeen)
      show.picks = {...item.picks}
      show.skipFiller = !!item.skipFiller
      show.hideFiller = !!item.hideFiller
      show.removed = !!item.removed
      if (Array.isArray(item.design) && item.design.length===3 && item.design.every(n=>[0,1,2].includes(n))) show.design = [...item.design]
      prepareRatings(show,guides[show.source.slug],item.ratings)
    } catch (error) { console.error(error) }
  }
  setFinds({...finds(),...doc.finds})
  saveFinds()
  if (typeof doc.name==='string') setMemberName(doc.name)
  if (doc.receipts) setReceipts(doc.receipts)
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
        <p>${t('Dein Stand wird in deinem privaten GitHub-Repository gespeichert. Gib den Schlüssel nur auf deinen eigenen Geräten ein.','Your progress is stored in your private GitHub repository. Only enter the token on your own devices.')}</p>
        <label>${t('Privates Repository','Private repository')}<input name="repo" required value="PXrple01/kassetto-stand" pattern="[A-Za-z0-9\\-]+/[A-Za-z0-9._\\-]+" autocapitalize="off" spellcheck="false"></label>
        <label>${t('Schlüssel (Token)','Token')}<input name="token" type="password" required autocomplete="off" placeholder="github_pat_…"></label>
        <p class="sync-error" role="alert"></p>
        <button class="btn primary">${t('Verbinden','Connect')}</button>
      </form>`}
    <h3>${t('Sicherung','Backup')}</h3>
    <p>${t('Speichert deinen Stand als Datei. Beim Laden wird die Datei mit deinem Stand zusammengeführt.','Saves your progress as a file. Loading merges the file with your progress.')}</p>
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
    } catch { notify(t('Diese Datei ist keine Kassetto-Sicherung.','This file is not a Kassetto backup.')) }
    picker.value = ''
  }
}

async function start() {
  let state = []
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(saved)) state = saved
  } catch { notify(t('Gespeicherte Daten konnten nicht geladen werden.','Unable to load saved data.')) }

  async function load(id) {
    const response = await fetch(asset('data/'+id+'.json'))
    if (!response.ok) throw new Error('Katalog fehlt: '+id)
    return response.json()
  }
  const [sources,metadata,stickers] = await Promise.all([load('aniworld'),load('guides'),load('stickers')])
  guides = metadata
  loadStickers(stickers)
  const extra = savedEpisodes()
  const catalog = await Promise.all(Object.entries(sources).map(async ([id,source]) => {
    const saved = state.find(s => s.id === id)
    const show = setSource({id, kind:source.kind || 'custom', name:source.name, episodes:await load(id),
      design:saved?.design || [0,0,0], minutes:source.minutes, filmSeen:saved?.filmSeen,
      picks:saved?.picks, skipFiller:!!saved?.skipFiller, hideFiller:!!saved?.hideFiller, removed:!!saved?.removed, seen:saved?.seen ?? {}},source)
    if (source.adn) {
      running[id] = source.adn
      catalogLength[id] = show.episodes.length
      append(show,guides[source.slug],following(show.episodes.length,extra[id]?.list ?? [],[]))
    }
    show.seen = Object.fromEntries(Object.entries(show.seen).filter(([n])=>show.episodes[n-1]))
    return prepareRatings(show,guides[source.slug],saved?.ratings)
  }))
  all.push(...catalog)
  for (const item of state) if (/^s\d+$/.test(item.id) && !Object.hasOwn(sources,item.id)) {
    const show = customShow(item)
    all.push(prepareRatings(show,guides[show.source.slug],item.ratings))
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
  checkEpisodes()
}

// Redraw without losing the open tab, search or scroll position.
function rerender() {
  const view = $('.view-switch [aria-pressed="true"]')?.dataset.view
  const query = $('.episode-header input')?.value
  const season = $('.episode-header select')?.value
  const y = window.scrollY
  render()
  if (view && $('.view-switch')) {
    if (season!=='all') {
      $('.episode-header select').value = season
      $('.episode-header select').onchange()
    } else if (query) {
      $('.episode-header input').value = query
      $('.episode-header input').oninput()
    }
    if (view!=='episodes') $(`[data-view="${view}"]`).click()
  }
  window.scrollTo(0,y)
}

for (const el of $$('i[data-icon]')) el.outerHTML = icon(el.dataset.icon)
localize()
function settings(open) {
  const gear = $('#gear')
  if (open === (gear.getAttribute('aria-expanded')==='true')) return
  gear.setAttribute('aria-expanded',open)
  $('#settings').inert = !open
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
    <li>${t('Tippe im Browser auf das Teilen-Symbol.','Tap the share icon in your browser.')}</li>
    <li>${t('Wähle „Zum Home-Bildschirm“.','Choose “Add to Home Screen”.')}</li>
    <li>${t('Bestätige mit „Hinzufügen“.','Confirm with “Add”.')}</li></ol>
    <p>${t('Die App hat einen eigenen Speicher. Verbinde sie danach im Zahnrad unter „Geräte abgleichen“, damit dein Stand erscheint.','The app has its own storage. Connect it in the settings under “Sync devices” afterwards to see your progress.')}</p>`)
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
$('#draw').onclick = drawSeries
let place = location.hash
window.onhashchange = () => {
  const article = $('.series article')
  const view = $('.scene')?.getBoundingClientRect()
  const left = active().find(show=>shelfLink(show)===place)
  place = location.hash
  window.scrollTo(0,0)
  settings(false)
  modal.close()
  filter.value = 'all'
  render()
  if (!left) return
  const tape = $(`.shelf [data-show="${left.id}"] .kt-tape`)
  // A tape from a lower row returns to a place that is in view.
  const goal = tape?.getBoundingClientRect()
  if (goal && goal.top+goal.height/2>innerHeight) tape.scrollIntoView({block:'center'})
  const fresh = earned(left).map(arc=>arc.id).filter(id=>!known.get(left.id)?.has(id))
  rememberStickers(left)
  eject(tape,article && {article,view},farewell()).then(()=>{ if (tape?.isConnected) reward(tape,fresh) })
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
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.more,.menu')) closeMenus()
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
  blank(t('Fehler beim Laden der Watchlist','Error loading watchlist'), t('Erneut versuchen','Try again'), () => location.reload())
})
