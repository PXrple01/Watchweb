// The page of the practice yard: your figure with everything it carries, and next to it all there is to pick from.
import { formOf, offers } from './awake.js'
import { tints } from './bolts.js'
import { groups } from './book-view.js'
import { combos, fitting, force, inside, placesOf } from './combos.js'
import { figure } from './figures.js'
import { heroOf, heroes } from './heroes.js'
import { byId, items } from './items.js'
import { highest } from './levels.js'
import { build, change } from './practice.js'
import { canUpgrade, fits, full, places, top } from './shop.js'
import { enter, ring } from './stage.js'
import { stepName, talentAt, talents } from './talents.js'
import { ultAt } from './levels.js'
import { ultIcon } from './ult-icons.js'
import { image, picture, sheet, shot, speaker, symbol, yields } from './view.js'

// plan: what you have put together, see practice.js. It stays as it is until you change it.
// go: into the yard · done: back to the menu
export function openBench(root, profile, {t, lang, number, plan, go, done}) {
  const talk = speaker(t,number), {name} = talk, calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  const names = Object.fromEntries(items.map(i => [i.id,name(i.id).toLocaleLowerCase(lang)]))
  const hidden = i => i.secret && !profile.file.items.has(i.id) // nobody has told you about this one yet
  let page = plan.seen?.page ?? 'items', picked = '', over = '', note = '', g, knots = [] // over: what the mouse is on
  const pair = c => `<span class="phase-pair">${c.need.map(id => image(id,name(id))).join('<i>+</i>')}</span>`
  const dial = (what, text, low, high) => `<div class="phase-dial"><button data-do="${what}" data-by="-1" ${low ? 'disabled' : ''} aria-label="${text} \u2212">\u2212</button><b>${text}</b><button data-do="${what}" data-by="1" ${high ? 'disabled' : ''} aria-label="${text} +">+</button></div>`

  root.innerHTML = `<div class="phase-scene phase-book phase-yard"><header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t('Übungsplatz','Practice yard')}</h2><div>
      <input type="search" placeholder="${t('Suchen','Search')}" aria-label="${t('Item suchen','Search for an item')}" autocomplete="off" spellcheck="false">
      <button class="phase-word" data-do="close">${symbol('close')}${t('Schließen','Close')}</button></div></header>
    <section><div class="phase-doll"><div class="phase-stand"></div><button data-do="clear" aria-label="${t('Alles zurücklegen','Put everything back')}" title="${t('Alles zurücklegen','Put everything back')}">${symbol('again')}</button></div><div class="phase-ties"></div>
      <div class="phase-row" role="group" aria-label="${t('Figur','Figure')}">${heroes.map(h => `<button data-do="hero" data-at="${h.id}" aria-label="${t(h.de,h.en)}">${figure('hero:'+h.id)}</button>`).join('')}</div>
      <dl class="phase-stats" aria-label="${t('Deine Werte','Your values')}"></dl></section>
    <div class="phase-list"></div><aside aria-live="polite"></aside>
    <footer class="phase-lower"><nav><button class="phase-word" data-do="page" data-at="items">Items</button><button class="phase-word" data-do="page" data-at="q">${t('Q und Ult','Q and ult')}</button></nav>
      <div class="phase-tune"><span></span><button class="phase-word phase-flip" data-do="fight" aria-pressed="${!!plan.fight}"><i><u></u></i><span>${t('Puppen wehren sich','Dummies fight back')}</span></button></div>
      <button class="phase-go" data-do="go">${t('Los','Go')}${symbol('play')}</button></footer></div>`
  const find = s => root.querySelector(s), stand = find('.phase-stand'), list = find('.phase-list'), aside = find('aside'), field = find('input[type=search]')

  // --- What there is ------------------------------------------------------------------------------------

  const tile = i => hidden(i) ? `<button disabled aria-label="${t('Unbekannt','Unknown')}"><b class="phase-blank" aria-hidden="true">?</b></button>`
    : `<button data-do="item" data-at="${i.id}" class="${i.k}" aria-label="${name(i.id)}"><img src="${picture(i.id)}" width="224" height="224" alt="" loading="lazy" draggable="false"></button>`
  function fill() {
    list.innerHTML = page==='items' ? groups.map(([k,de,en]) => `<div><h3>${t(de,en)}</h3><div class="phase-tiles">${items.filter(i => i.k===k).map(tile).join('')}</div></div>`).join('')
      : ultRow()+stepName.map(([de,en], step) => `<h3>${t(de,en)} <small>${t('ab','from')} Level ${talentAt[step]}</small></h3><ul>${talents.filter(x => x.step===step+1 && [plan.hero,''].includes(x.who)).sort((a, b) => !a.who-!b.who)
        .map(x => `<li><button data-do="talent" data-at="${x.id}" data-step="${step}"><b>${t(x.de,x.en)}</b><span>${talk.say(t(x.text.de,x.text.en))}</span></button></li>`).join('')}</ul>`).join('')
    field.hidden = page!=='items'
    list.scrollTop = 0
    for (const o of root.querySelectorAll('nav button')) o.setAttribute('aria-pressed',o.dataset.at===page)
    sift()
  }
  const ultRow = () => `<h3>Ult <small>${t('ab','from')} Level ${ultAt[0]}</small></h3><ul>${[heroOf[plan.hero].ult,heroOf[plan.hero].other]
    .map((u, i) => `<li><button data-do="ult" data-at="${i}"><b>${ultIcon(plan.hero,i)}${t(u.de,u.en)}</b><span>${talk.say(t(u.tde,u.ten))}</span></button></li>`).join('')}</ul>`
  function sift() { // only what fits to the words you are looking for
    if (page!=='items') return
    const words = field.value.trim().toLocaleLowerCase(lang)
    for (const box of list.children) {
      for (const o of box.querySelectorAll('button')) o.hidden = !!words && !names[o.dataset.at]?.includes(words)
      box.hidden = !box.querySelector('button:not([hidden])')
    }
  }

  // --- What you have ------------------------------------------------------------------------------------

  const own = id => plan.bag.find(b => b.id===id)
  function show() {
    g = build(plan,{mastered:profile.open('ult:'+plan.hero)})
    const tint = tints(g), mine = inside(g.bag).map(b => b.id), near = new Set() // near: with one of these you get a combo
    knots = [...g.pairs].sort((a, b) => b.k-a.k).map(c => ({id:c.id,link:c,c:tint(c),k:force(c),at:placesOf(g.bag,c)}))
    for (const c of combos) { const left = c.need.filter(id => !mine.includes(id)); if (left.length===1 && c.need.length>1) near.add(left[0]) }
    stand.querySelector('.phase-ring')?.remove()
    enter(stand,plan.hero,{calm})
    ring(stand,g.bag.map(b => ({k:byId[b.id].k,inner:shot(b)})),g.bag.map(talk.title),places(g),knots)
    find('.phase-ties').innerHTML = knots.map(({link,c}) => `<button data-do="tie" data-at="${link.id}" style="--tie:${c}">${symbol('bolt')}${t(link.de,link.en)}</button>`).join('')
    find('.phase-lower .phase-tune>span').innerHTML = dial('level',`Level ${plan.level}`,plan.level<2,plan.level>=highest)
    find('[data-do=clear]').hidden = !plan.bag.length && !plan.talents.some(Boolean)
    find('.phase-stats').innerHTML = sheet(g,t,number,true)
    for (const o of root.querySelectorAll('[data-do=hero]')) o.setAttribute('aria-pressed',o.dataset.at===plan.hero)
    for (const o of list.querySelectorAll('[data-do=item]')) { o.setAttribute('aria-pressed',!!own(o.dataset.at)); o.toggleAttribute('data-near',near.has(o.dataset.at)) }
    for (const o of list.querySelectorAll('[data-do=ult]')) o.setAttribute('aria-pressed',+o.dataset.at===(plan.ult ?? 0))
    for (const o of list.querySelectorAll('[data-do=talent]')) o.setAttribute('aria-pressed',plan.talents.includes(o.dataset.at))
    tell()
  }

  // --- What it does ---------------------------------------------------------------------------------------

  // The combos of an item. The ones you have found are complete, with a tap you get everything they need.
  function mates(id) {
    const on = c => g.pairs.includes(c), all = fitting(id), open = all.filter(c => on(c) || profile.file.combos.has(c.id)).sort((a, b) => on(b)-on(a) || b.k-a.k), left = all.length-open.length
    return `${open.length ? `<ul>${open.map(c => `<li><button data-do="combo" data-at="${c.id}" aria-pressed="${on(c)}"><b>${t(c.de,c.en)}</b>${pair(c)}<span>${talk.say(t(c.text.de,c.text.en))}</span></button></li>`).join('')}</ul>` : ''}
      ${left ? `<p class="phase-left-over">${symbol('bolt')}${left===1 ? t('Noch eine Kombo zu entdecken','One combo left to discover') : t(`Noch ${left} Kombos zu entdecken`,`${left} combos left to discover`)}</p>` : ''}`
  }
  function tell() {
    const at = over || picked, knot = knots.find(k => 'tie:'+k.id===at), i = byId[at], b = own(at)
    const place = g.bag.findIndex(x => x.id===at && !x.mate), {up = 0} = b ?? {}
    for (const o of root.querySelectorAll('.phase-ring [data-item]')) o.toggleAttribute('data-on',knot ? knot.at.includes(+o.dataset.item) : !!b && inside([g.bag[o.dataset.item]]).some(x => x.id===at))
    aside.hidden = page==='q' && !i && !knot
    aside.innerHTML = i ? `<div class="phase-goods"><article class="${i.k}">${image(i.id)}<div><h3>${name(i.id)}</h3><p class="phase-values">${talk.pieces(yields(b ?? {id:i.id}))}</p></div><p>${talk.about(i,b) || t('Teil für größere Items.','Part of bigger items.')}</p></article></div>
        ${note ? `<p class="phase-full" role="status">${note}</p>` : ''}
        ${b ? `<div class="phase-tune">${canUpgrade(g,place) || up ? dial('up',`+${up}`,!up,up>=top) : ''}<button data-do="item" data-at="${i.id}">${t('Zurücklegen','Put back')}</button></div>${up>=top ? `<ul>${offers(g.bag.find(x => inside([x]).some(x => x.id===at))).map(id => `<li><button data-do="form" data-at="${id}" aria-pressed="${b.form===id}"><b>${t('Erwacht','Awake')}: ${t(formOf[id].de,formOf[id].en)}</b><span>${talk.say(t(formOf[id].text.de,formOf[id].text.en))}</span></button></li>`).join('')}</ul>` : ''}` : ''}${mates(i.id)}`
      : knot ? `<h3>${t(knot.link.de,knot.link.en)}</h3>${pair(knot.link)}<p>${talk.say(t(knot.link.text.de,knot.link.text.en))}</p>`
      : `<p>${t('Tippe auf Items, um sie mitzunehmen. Ein Blitz zeigt, womit eine Kombo entsteht.','Tap items to take them with you. A bolt shows what would make a combo.')}</p>`
  }
  // Why there is no room for something, or nothing
  const why = id => full(g,id) ? t('Kein Platz frei','No free place') : fits(g,byId[id]) ? '' : byId[id].boot ? t('Du trägst schon Schuhe','You already wear boots') : t('Alle fünf Tasten sind belegt','All five keys are taken')
  function add(id) {
    if (own(id)) return true
    note = why(id)
    if (note) return false
    plan.bag.push({id,up:0})
    g = build(plan)
    return true
  }

  const acts = {
    page(at) { page = at; picked = ''; fill(); show() },
    hero(at) {
      change(plan,at)
      if (page==='q') fill()
      show()
    },
    level(_, by) { plan.level = Math.min(highest,Math.max(1,plan.level+by)); show() },
    up(_, by) { const b = own(picked); if (b) b.up = Math.min(top,Math.max(0,b.up+by)); if (b?.up<top) delete b.form; show() },
    form(at) { const b = own(picked), on = b.form===at; for (const x of plan.bag) delete x.form; if (!on) b.form = at; show() },
    ult(at) { plan.ult = +at; show() },
    clear() { plan.bag = []; plan.talents = []; plan.ult = 0; picked = ''; show() },
    item(at) { picked = at; if (own(at)) plan.bag = plan.bag.filter(b => b.id!==at); else add(at); show() },
    tie(at) { picked = 'tie:'+at; tell() },
    combo(at) { for (const id of combos.find(c => c.id===at).need) if (!add(id)) break; show() },
    talent(at, _, step) { plan.talents[step] = plan.talents[step]===at ? undefined : at; show() },
    fight() { plan.fight = !plan.fight; find('[data-do=fight]').setAttribute('aria-pressed',plan.fight) },
    close() { leave(); done() },
    go() { leave(); go() }
  }
  function leave() {
    plan.seen = {page,list:list.scrollTop,all:root.scrollTop} // next time you go on where you were
    root.onclick = root.oninput = root.onpointerover = root.onpointerout = null
    root.replaceChildren()
  }
  root.onclick = e => {
    const b = e.target.closest('button'), {item} = b?.dataset ?? {}
    if (!b) return
    note = over = ''
    if (item) { picked = g.bag[item].id; return tell() } // on the ring
    const {do:what,at,by,step} = b.dataset, focus = b.closest('aside,.phase-tune') && `[data-do="${what}"]${by ? `[data-by="${by}"]` : at ? `[data-at="${at}"]` : ''}`
    acts[what]?.(at,Number(by),Number(step))
    if (focus && !b.isConnected) root.querySelector(focus+':not(:disabled)')?.focus({preventScroll:true})
  }
  root.oninput = e => { if (e.target===field) sift() }
  // With a mouse it is enough to point at something to read about it
  const on = e => e.pointerType==='mouse' ? e.target.closest?.('.phase-tiles [data-do=item]')?.dataset.at ?? '' : ''
  root.onpointerover = e => { const at = on(e); if (at && at!==over) { over = at; note = ''; tell() } }
  root.onpointerout = e => { if (on(e) && !e.relatedTarget?.closest?.('.phase-tiles [data-do=item]')) { over = ''; tell() } }
  fill()
  show()
  list.scrollTop = plan.seen?.list ?? 0
  root.scrollTop = plan.seen?.all ?? 0
  find('h2').focus({preventScroll:true})
}
