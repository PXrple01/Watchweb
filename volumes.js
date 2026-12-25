// The printed volumes of a manga. Above its chapters stands a row of small books. Each one
// says which chapters are in it, and a tap leaves only these in the list. In the list itself
// every volume has a heading. What came out after the last volume lies at the end of the row
// as loose pages. Which chapters belong to which volume is written in data/manga.json, or the
// robot on GitHub found it, see robot/volumes.js. If nobody knows the chapters of a volume yet,
// its book only shows itself. The volume that comes out next is an outline with its day.
//
// The covers are the real ones. Google Books shows them, and the page only knows their
// addresses. A volume it has no picture of wears a cover of our own, and so do all of them
// without a connection.
import { $, $$, appear, asset, icon, locale, t } from './ui.js'
import { picture } from './chapters.js'
import { dateOf, dayOf, figures } from './figures.js'
import { later } from './idle.js'
import { tracker } from './tracker.js'
import { still } from './motion.js'

// The language of the books, and how wide their covers are if they are one high. The robot
// measures it for the ones that it finds.
const editions = {
  JP:{name:['Japanische Ausgabe','Japanese edition'],width:.663},
  KR:{name:['Koreanische Ausgabe','Korean edition'],width:.714},
  EN:{name:['Englische Ausgabe','English edition'],width:.698}
}
// How many volumes there are whose chapters are known, and how many altogether
const printed = show => show.volumes?.length ?? 0
const known = show => Math.max(printed(show),covers(show).length)
const total = show => Math.max(known(show),(show.books?.next?.no ?? 0)-(coming(show) ? 1 : 0))
// The next volume: {no, day}. When its day has come it is a book like all the others.
function coming(show) {
  const {no,date} = show.books?.next ?? {}, day = date?.replaceAll('-','')
  return no>known(show) && day>dayOf(Date.now()) ? {no,day} : null
}
export const volumeName = no => t('Band ','Volume ')+String(no).padStart(2,'0')
const restName = show => t('Nach Band ','After volume ')+printed(show)
const spread = list => list.length>1 ? list[0].no+'–'+list.at(-1).no : String(list[0]?.no)
const chapters = range => (/–/.test(range) ? t('Kapitel ','Chapters ') : t('Kapitel ','Chapter '))+range

// The volume of a chapter. Everything after the last one belongs together.
const groupOf = (show, ep) => Math.min(ep.season,printed(show)+1)
// The choice next to the search: a season, a volume, a hundred chapters, or "rest" for all
// chapters after the last volume. This tells what stands in the list then.
export const within = (show, value) => value==='all' ? () => true :
  value==='rest' ? ep => ep.season>printed(show) : ep => ep.season===Number(value)
const rangeOf = (show, value) => {
  const volume = show.volumes?.[value-1]
  return volume ? volume.from+'–'+volume.to : spread(show.episodes.filter(within(show,value)))
}

// The entries of that choice: first the volumes, then the hundreds after them
export function choices(show) {
  const count = printed(show), all = show.source.seasons.map((_,i) => ({value:String(i+1),name:rangeOf(show,i+1)})), after = all.slice(count)
  if (!count) return [{list:all}]
  return [{label:t('Bände','Volumes'),list:all.slice(0,count).map(({value,name}) => ({value,name:t('Band ','Volume ')+value+' · '+name}))},
    ...(after.length ? [{label:restName(show),list:[{value:'rest',name:rangeOf(show,'rest')},...(after.length>1 ? after : [])]}] : [])]
}

// --- Google Books ----------------------------------------------------------------------------

// The numbers of the volumes there, in their order. It wants to be named and linked wherever
// its pictures are shown.
export const covers = show => show.books?.covers ?? []
const bookLink = (id, name) => `<a href="https://books.google.com/books?id=${id}" target="_blank" rel="noopener noreferrer"${name ? ` aria-label="${name} · Google Books"` : ''}>Google Books${icon('external')}</a>`

// --- The headings in the list ----------------------------------------------------------------

const read = (show, list) => list.filter(({n}) => show.seen[n]).length+' / '+list.length
const unknown = show => {
  const from = printed(show)+1, to = total(show), many = to>from
  return to<from ? '' : `<small>${t(`Welche Kapitel in Band ${many ? from+'–'+to : to} sind, ist noch nicht belegt.`,`Which chapters are in volume${many ? 's '+from+'–'+to : ' '+to} is not confirmed yet.`)}</small>`
}
// Stands above the first chapter of every volume. "value" is what you chose next to the search.
export function heading(show, ep, value) {
  const inList = within(show,value), before = show.episodes[ep.n-2], group = groupOf(show,ep)
  if (!printed(show) || before && inList(before) && groupOf(show,before)===group) return ''
  const bound = group<=printed(show), list = show.episodes.filter(other => inList(other) && groupOf(show,other)===group)
  const alone = value!=='all', id = alone && bound && covers(show)[group-1]
  return `<div class="volume-line${alone ? ' alone' : ''}" data-group="${group}"><h3>${bound ? volumeName(group) : restName(show)}</h3>
    <span>${chapters(bound ? rangeOf(show,group) : spread(list))}</span>${id ? bookLink(id,volumeName(group)) : ''}<b>${read(show,list)}</b>
    ${alone ? `<button data-part="all">${t('Alle Kapitel','All chapters')}</button>` : ''}
    ${bound ? '' : unknown(show)}</div>`
}

// --- The row of books --------------------------------------------------------------------------

// Our own cover. Every book has its colour, and its object comes from the glass cabinet: printed
// in black and white as long as the volume waits for you, in colour once you have read all of it.
const drawing = (show, no, done) => {
  const own = figures.filter(({kind}) => kind===show.kind), {key} = own[(no-1+Math.floor((no-1)/6))%own.length]
  return `<b>${no}</b><img class="tome-figure" src="${asset(`cabinet/${key}${done ? '' : '-print'}.webp`)}" alt="" draggable="false" decoding="async">
    <img class="tome-title" src="${asset(`assets/${show.kind}-logo.svg`)}" alt="" draggable="false" decoding="async">`
}
const loose = count => `<i></i><i></i><i></i><b>+${count}</b>`
// The end of a ribbon hangs out of the volume you are at. It hides nothing of the cover.
const ribbon = '<svg class="ribbon" viewBox="0 0 12 40" aria-hidden="true"><path d="M0 0h12v39l-6-6-6 6z"/><path d="M0 0h12v30H0z"/></svg>'

// All books of the row. Those with unknown chapters have the size 0. After them come the loose
// pages, but only if there is a volume that they come after, and then the next volume.
export function shelve(show) {
  const count = printed(show), {next,status} = tracker(show), here = status==='done' ? 0 : groupOf(show,show.episodes[next-1])
  const places = Array.from({length:count+1},() => [])
  for (const ep of show.episodes) places[groupOf(show,ep)-1].push(ep.n)
  const book = (list, no, rest) => {
    const seen = list.filter(n => show.seen[n]).length, size = list.length
    return {no,value:rest ? 'rest' : String(no),name:rest ? restName(show) : volumeName(no),size,seen,done:size ? seen===size : status==='done',here:size>0 && no===here}
  }
  const rest = places.pop(), open = Array.from({length:total(show)-count},(_,i) => book([],count+i+1)), soon = coming(show)
  return [...places.map((list,i) => book(list,i+1)),...open,...(count && rest.length ? [book(rest,count+1,true)] : []),
    ...(soon ? [{...soon,value:'next',name:volumeName(soon.no),size:0,seen:0,done:false,here:false}] : [])]
}
const written = (day, more) => dateOf(day).toLocaleDateString(locale(),{day:'numeric',month:'long',...more})
const spoken = (show, {name,value,seen,size,day}) => name.replace(/ 0/,' ')+', '+(day ? t('erscheint am ','comes out on ')+written(day,{year:'numeric'}) :
  size ? chapters(rangeOf(show,value))+', '+t(`${seen} von ${size} gelesen`,`${seen} of ${size} read`) : t('Kapitel noch nicht belegt','chapters not confirmed yet'))

const inside = (show, {no,value,name,size,done,day}, id) => `<span class="lying">${day ? `<span class="outline"><b>${no}</b></span>` : value==='rest' ? `<span class="sheets">${loose(size)}</span>` :
  `<span class="tome kt-${show.kind}${id ? ' real' : ''}" data-print="${(no-1)%3}" ${no%2 ? '' : 'data-light'}>${id ? '' : drawing(show,no,done)}</span>`}</span>
  <strong>${name}${icon('check')}</strong><small>${day ? written(day,dateOf(day)-Date.now()>300*864e5 && {year:'numeric'}) : size ? t('Kapitel ','Ch. ')+rangeOf(show,value) : t('Kapitel offen','Ch. unknown')}</small>`

// At first only the books that you will see are complete. The others are empty places that are
// filled when they come near. There can be more than forty of them.
export function volumeRow(show) {
  if (!total(show)) return ''
  const {name,width} = editions[show.books.edition], ids = covers(show), books = shelve(show)
  const from = Math.max(0,books.findIndex(({here}) => here)-2), places = books.map((book,i) => {
    const id = book.value===String(book.no) && ids[book.no-1] || '', tag = book.size ? 'button' : 'div'
    return `<${tag} class="volume" data-book="${book.value}" ${book.size ? `data-part="${book.value}" aria-pressed="false"` : 'role="img"'} ${id ? `data-cover="${id}"` : ''}>${i>=from && i<from+13 ? inside(show,book,id) : ''}</${tag}>`
  })
  return `<section class="volumes" aria-label="${t('Bände','Volumes')}">
    <div class="volumes-top"><h3>${t('Bände','Volumes')} <span>${total(show)}</span></h3>
      <small>${t(...name)}${ids.length ? ` · ${t('Cover: ','Covers: ')}${bookLink(ids.find(Boolean))}` : ''}</small>
      <button class="volumes-all" aria-expanded="false">${icon('layout-grid')}<span></span></button>
      <button class="volumes-turn" data-step="-1" aria-label="${t('Zurück','Back')}">${icon('arrow-left')}</button>
      <button class="volumes-turn" data-step="1" aria-label="${t('Weiter','Forward')}">${icon('arrow-right')}</button></div>
    <div class="volumes-row" data-bind="${show.entry.origin==='JP' ? 'right' : 'left'}" style="--width:${show.books.width ?? width}">${places.join('')}</div>
  </section>`
}

// Keeps the row up to date. "part" is the choice next to the search.
export function tendVolumes(show, section, signal) {
  if (!section) return null
  const row = $('.volumes-row',section), books = $$('.volume',row), all = $('.volumes-all',section), turns = $$('.volumes-turn',section)
  const named = new Map(books.map(book => [book.dataset.book,book])), drawn = new Map(books.map(book => [book.dataset.book,{}]))
  let part = 'all'
  const smooth = () => still() ? 'auto' : 'smooth'
  const place = book => book.offsetLeft-books[0].offsetLeft
  const label = () => {
    const open = section.classList.contains('open')
    all.setAttribute('aria-expanded',open)
    $('span',all).textContent = open ? t('Weniger anzeigen','Show less') : t('Alle anzeigen','Show all')
  }
  // The arrows only do something where there is more to see. If all books fit into the row
  // nobody needs them at all.
  const ends = () => {
    const more = row.scrollWidth-row.clientWidth
    if (!section.classList.contains('open')) section.classList.toggle('fits',more<4)
    turns[0].disabled = row.scrollLeft<4
    turns[1].disabled = row.scrollLeft>more-4
  }
  // The book you are at, with the one before it
  const reveal = (behavior = 'auto') => {
    const i = Math.max(0,books.findIndex(book => part==='all' ? book.classList.contains('here') : book.dataset.part===part))
    row.scrollTo({left:place(books[Math.max(0,i-1)]),behavior})
    ends()
  }
  const fill = book => { if (!book.firstChild) book.innerHTML = inside(show,drawn.get(book.dataset.book),book.dataset.cover) }
  const fillAll = () => books.forEach(fill)
  // A cover comes a little before you see it. Until then the book lies there in its binding.
  const dress = book => {
    const tome = $('.tome',book), img = new Image()
    const ours = () => {
      tome.classList.remove('real')
      tome.innerHTML = drawing(show,Number(book.dataset.book),drawn.get(book.dataset.book).done)
    }
    Object.assign(img,{className:'tome-cover',alt:'',decoding:'async',draggable:false,referrerPolicy:'no-referrer'})
    // A small grey picture means that there is none.
    img.onload = () => img.naturalWidth<200 ? ours() : appear(img)
    img.onerror = ours
    tome.append(img)
    img.src = picture(book.dataset.cover)
  }
  // First the books that you see. Those beside them follow as soon as the page is at rest, so
  // that they are there before you turn.
  const waiting = new Set(books)
  let near
  const prepare = margin => {
    near?.disconnect()
    if (signal.aborted) return
    near = new IntersectionObserver(found => {
      for (const {isIntersecting,target} of found) if (isIntersecting && waiting.delete(target)) {
        fill(target)
        if (target.dataset.cover) dress(target)
      }
    },{root:row,rootMargin:'0px '+margin})
    for (const book of waiting) near.observe(book)
  }
  prepare('20%')
  later('volumes',[() => prepare('100%'),fillAll])
  // A quick swipe can be faster than that.
  row.addEventListener('pointerdown',fillAll,{once:true,passive:true})
  signal.addEventListener('abort',() => near.disconnect())

  const tend = {
    update() {
      const all = shelve(show)
      for (const book of all) {
        const el = named.get(book.value), old = drawn.get(book.value)
        if (!el || old.seen===book.seen && old.here===book.here && old.done===book.done) continue
        const moved = old.here!==book.here, recoloured = old.done!==undefined && old.done!==book.done && $('.tome-figure',el)
        Object.assign(old,book)
        if (recoloured) $('.tome',el).innerHTML = drawing(show,book.no,book.done)
        el.classList.toggle('read',book.done)
        el.setAttribute('aria-label',spoken(show,book))
        if (!moved) continue
        el.classList.toggle('here',book.here)
        $('.ribbon',el)?.remove()
        if (!book.here || book.value==='rest') continue
        fill(el)
        $('.lying',el).insertAdjacentHTML('beforeend',ribbon)
      }
      // A hundred chapters are only a part of what came after the last volume.
      const some = Number(part)>printed(show) && read(show,show.episodes.filter(within(show,part)))
      for (const line of $$('.volume-line',section.parentElement)) {
        const {seen,size} = all.find(({no,size}) => size && no===Number(line.dataset.group)), text = some || seen+' / '+size
        if ($('b',line).textContent!==text) $('b',line).textContent = text
      }
    },
    mark(value) {
      if (part===value) return
      part = value
      for (const book of books) if (book.dataset.part) book.setAttribute('aria-pressed',book.dataset.part===value)
    },
    reveal
  }
  all.onclick = () => {
    fillAll()
    if (!section.classList.toggle('open')) reveal()
    label()
  }
  for (const turn of turns) turn.onclick = () => {
    const [first,second] = books, step = second.offsetLeft-first.offsetLeft
    row.scrollBy({left:turn.dataset.step*step*Math.max(1,Math.floor(row.clientWidth/step)),behavior:smooth()})
  }
  row.addEventListener('scroll',ends,{passive:true})
  addEventListener('resize',ends,{passive:true,signal})
  label()
  return tend
}
