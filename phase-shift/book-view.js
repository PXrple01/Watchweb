// The file in the lobby. Everything you have found is in here, and hints for what is still missing.
import { combos, fitting } from './combos.js'
import { figure } from './figures.js'
import { kinds } from './foes.js'
import { byId, items } from './items.js'
import { about, clues, riddles } from './lore.js'
import { changes } from './map-view.js'
import { moonSign } from './moons.js'
import { events } from './rooms.js'
import { twists } from './twists.js'
import { lockOf, other, task, title, unlocks } from './unlocks.js'
import { image, speaker, symbol } from './view.js'
import { ways } from './ways.js'

export const groups = [['teil','Teile','Parts'],['klein','Kleine Items','Small items'],['mittel','Mittlere Items','Medium items'],['angriff','Angriff','Attack'],['magie','Magie','Magic'],['tank','Schutz','Defence'],['extra','Extras','Extras'],['koennen','Fähigkeiten','Abilities'],['trophaee','Trophäen','Trophies'],['prisma','Prismatisch','Prismatic'],['fluch','Verflucht','Cursed']]
const family = {teil:['ein Teil','a part'],klein:['ein kleines Item','a small item'],mittel:['ein mittleres Item','a medium item'],trophaee:['eine Trophäe','a trophy'],angriff:['ein Angriffs-Item','an attack item'],magie:['ein Magie-Item','a magic item'],tank:['ein Schutz-Item','a defence item'],extra:['ein Extra','an extra'],koennen:['eine Fähigkeit','an ability'],prisma:['ein prismatisches Item','a prismatic item'],fluch:['ein verfluchtes Item','a cursed item']}
const pages = [['items','Items','Items'],['combos','Kombos','Combos'],['foes','Gegner','Enemies'],['world','Räume & Wellen','Rooms & waves'],['open','Freischalten','Unlocks']]

export function openBook(root, profile, {t, lang, number, done}) {
  const {file} = profile, talk = speaker(t,number), {name} = talk, stock = items.filter(i => i.k!=='saft')
  let page = 'items', picked = ''
  const seen = id => file.items.has(id), bar = (part, all) => `<i class="phase-meter"><u style="transform:scaleX(${Math.min(1,part/all).toFixed(3)})"></u></i>`
  const unknown = '<b class="phase-blank" aria-hidden="true">?</b>'

  // What the file knows about the partners of an item. With two of three found, the hint gets precise.
  function hints(id) {
    return fitting(id).map(c => {
      const text = t(c.text.de,c.text.en)
      if (file.combos.has(c.id)) return `<li data-on><h4>${t(c.de,c.en)}</h4><div class="phase-pair">${c.need.map(n => image(n,name(n))).join('<span>+</span>')}</div><p>${talk.say(text)}</p></li>`
      const left = c.need.filter(n => n!==id), missing = left.filter(n => !seen(n)), three = left.length>1
      const clue = id => t(`„${clues[id].de}.“`,`“${clues[id].en}.”`)
      if (!three) return `<li><p>${t('Passt zu:','Goes with:')} ${clue(left[0])}</p></li>`
      if (missing.length>1) return `<li><p>${t('Zu dritt, eins davon:','A set of three, one of them:')} ${clue(left[0])}</p></li>`
      const last = byId[missing[0] ?? left[1]], other = byId[left.find(n => n!==last.id)]
      return `<li data-near><p>${t(`Zu dritt mit ${other.de}. Das dritte ist ${family[last.k][0]} für ${number(last.p)} Punkte und beginnt mit „${last.de[0]}“:`,`A set of three with ${other.en}. The third is ${family[last.k][1]} for ${number(last.p)} points and starts with “${last.en[0]}”:`)} ${clue(last.id)} ${talk.plus(last.s)}</p></li>`
    }).join('')
  }
  function item() {
    const i = byId[picked]
    if (!i) return `<p>${t('Tippe auf ein Item. Dort steht auch, was dazu passt.','Tap an item. It also tells you what goes with it.')}</p>`
    if (!seen(picked)) {
      const lock = lockOf['item:'+picked]
      return `<h3>${t('Noch nicht getragen','Not carried yet')}</h3><p>${lock && !profile.open(lock.id) ? task(lock,lang)+'.' : i.secret ? t('Das verkauft niemand. Jemand trägt es bei sich.','Nobody sells this. Someone carries it.') : i.grown ? t('Das verkauft niemand. Es wächst aus etwas Kleinem.','Nobody sells this. It grows out of something small.') : i.trophy ? t('Ein Boss lässt es zurück. Nur der nächste Shop hat es dann.','A boss leaves it behind. Only the next shop has it then.') : t('Kauf es einmal, dann steht hier alles.','Buy it once and everything is written here.')}</p>`
    }
    const list = hints(picked)
    return `<div class="phase-goods"><article class="${i.k}">${image(i.id)}<div><h3>${name(i.id)}</h3><p class="phase-values">${talk.pieces(i.s)}</p></div><p>${talk.about(i) || t('Teil für größere Items.','Part of bigger items.')}</p></article></div>${list ? `<ul>${list}</ul>` : ''}`
  }
  const parts = {
    items:() => `<div class="phase-list">${groups.map(([k,de,en]) => { const all = stock.filter(i => i.k===k); return `<h3>${t(de,en)} <small>${all.filter(i => seen(i.id)).length} / ${all.length}</small></h3>
      <div class="phase-tiles">${all.map(i => `<button data-do="pick" data-at="${i.id}" class="${i.k}" aria-pressed="${picked===i.id}" aria-label="${seen(i.id) ? name(i.id) : t('Unbekannt','Unknown')}">${seen(i.id) ? image(i.id) : unknown}</button>`).join('')}</div>` }).join('')}</div><aside>${item()}</aside>`,
    combos:() => {
      const found = combos.filter(c => file.combos.has(c.id))
      return `<div class="phase-list"><h3>${t('Gefunden','Found')} <small>${found.length} / ${combos.length}</small></h3>${bar(found.length,combos.length)}
        ${found.length ? `<ul>${found.map(c => `<li data-on><h4>${t(c.de,c.en)}</h4><div class="phase-pair">${c.need.map(n => image(n,name(n))).join('<span>+</span>')}</div><p>${talk.say(t(c.text.de,c.text.en))}</p></li>`).join('')}</ul>` : `<p>${t('Trage zwei Items, die zusammengehören. Tipps stehen bei jedem Item.','Carry two items that belong together. Every item has hints.')}</p>`}</div>`
    },
    foes:() => {
      const old = id => file.nemesis?.id===id, met = id => file.foes.has(id), known = id => met(id) || old(id), draw = id => figure((old(id) ? 'scar:' : '')+id), all = Object.values(kinds).filter(k => k.id!=='moon'), k = kinds[picked]
      const tiles = list => `<div class="phase-tiles">${list.map(k => `<button data-do="pick" data-at="${k.id}" aria-pressed="${picked===k.id}" aria-label="${known(k.id) ? t(k.de,k.en) : t('Unbekannt','Unknown')}">${known(k.id) ? draw(k.id) : unknown}</button>`).join('')}</div>`
      const row = (de, en, list) => `<h3>${t(de,en)} <small>${list.filter(k => met(k.id)).length} / ${list.length}</small></h3>${tiles(list)}`
      return `<div class="phase-list">${row('Gegner','Enemies',all.filter(k => !k.boss))}${row('Bosse','Bosses',all.filter(k => k.boss))}</div>
        <aside>${k && about[k.id] ? known(k.id) ? `<div class="phase-hero">${draw(k.id)}</div><h3>${t(k.de,k.en)}</h3><p>${t(about[k.id].de,about[k.id].en)}</p>${old(k.id) ? `<p class="phase-grudge">${t(`Dein Erzfeind. Hat dich in Welle ${file.nemesis.wave} besiegt.`,`Your nemesis. Defeated you in wave ${file.nemesis.wave}.`)}</p>` : ''}${k.from ? `<p class="phase-values">${t('Ab Welle','From wave')} ${k.from}</p>` : ''}` : `<h3>${t('Noch nicht besiegt','Not defeated yet')}</h3>${k.from ? `<p>${t('Kommt ab Welle','Comes from wave')} ${k.from}.</p>` : ''}${riddles[k.id] ? `<p>${t(riddles[k.id].de,riddles[k.id].en)}</p>` : ''}` : `<p>${t('Tippe auf einen Gegner.','Tap an enemy.')}</p>`}</aside>`
    },
    world:() => {
      const part = (de, en, list, set, icon) => `<h3>${t(de,en)} <small>${list.filter(x => set.has(x.id)).length} / ${list.length}</small></h3><ul>${list.filter(x => set.has(x.id)).map(x => `<li data-on><h4>${symbol(x.icon ?? icon)}${t(x.de,x.en)}</h4><p>${[t(x.text.de,x.text.en),x.m && changes(x.m,t).join(', ')].filter(Boolean).join(' ') || t('Eine Welle wie immer.','A normal wave.')}</p></li>`).join('')}</ul>`
      return `<div class="phase-list">${part('Räume','Rooms',ways,file.ways)}${part('Besondere Wellen','Special waves',twists,file.twists,'star')}${part('Begegnungen','Encounters',events,file.events,'ask')}</div>`
    },
    open:() => `<div class="phase-list"><h3>${t('Punkte insgesamt','Points in total')} <small>${number(file.sum)}</small></h3>
      ${[['moon','Monde','Moons'],['hero','Figuren','Figures'],['ult','Meisterprüfungen','Trials'],['item','Items','Items'],['way','Räume','Rooms']].map(([type,de,en]) => { const all = unlocks.filter(u => u.type===type)
        return `<h3>${t(de,en)} <small>${all.filter(u => profile.open(u.id)).length} / ${all.length}</small></h3><ul>${all.map(u => { const yes = profile.open(u.id), now = Math.min(u.n,profile.value(u.key)); return `<li ${yes ? 'data-on' : ''}><h4>${type==='item' ? yes ? image(u.what) : unknown : type==='moon' ? moonSign(u.what) : ''}${title(u,lang)}</h4><p>${talk.say(task(u,lang))}${yes ? ' ✓' : ` · ${number(now)}${u.sum ? `<br>${other(u,lang,file.sum)}` : ''}`}</p>${yes ? '' : bar(...u.sum && file.sum/u.sum>now/u.n ? [file.sum,u.sum] : [now,u.n])}</li>` }).join('')}</ul>` }).join('')}</div>`
  }
  function show(focus) {
    const old = root.querySelector('.phase-list'), kept = focus==='page' ? 0 : root.scrollTop, deep = focus==='page' ? 0 : old?.scrollTop || 0
    root.innerHTML = `<div class="phase-scene phase-book" data-page="${page}"><header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t('Akte','File')}</h2><button class="phase-word" data-do="close">${symbol('close')}${t('Schließen','Close')}</button></header>
      <div class="phase-pages">${parts[page]()}</div>
      <footer class="phase-lower"><nav>${pages.map(([id,de,en]) => `<button class="phase-word" data-do="page" data-at="${id}" aria-pressed="${id===page}">${t(de,en)}</button>`).join('')}</nav></footer></div>`
    root.scrollTop = kept
    root.querySelector('.phase-list').scrollTop = deep
    ;(focus && focus!=='start' && root.querySelector(focus==='page' ? `[data-at="${page}"]` : `[data-at="${focus}"]`) || root.querySelector('h2')).focus({preventScroll:true})
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.do==='close') { root.onclick = null; root.replaceChildren(); return done() }
    if (b.dataset.do==='page') { page = b.dataset.at; picked = ''; return show('page') }
    picked = b.dataset.at
    show(picked)
    root.querySelector('aside')?.scrollIntoView({block:'nearest'})
  }
  show('start')
}
