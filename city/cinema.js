import { $, icon, escape, t } from './ui.js'
import { banners, imageFor, bannerFocus, bannerSide } from './banners.js'
import { skipped } from './tracker.js'
import { filmTicket, filmDetails } from './films.js'
import { play } from './sound.js'

export function programme(root,shows,visit,mark) {
  const screenings=shows.filter(show=>show.films.length)
  const marquee=imageFor(banners.custom[2])
  root.innerHTML=`<section class="cinema">
    <div class="crumbs"><a href="#city">${icon('arrow-left')} Kassetto City</a></div>
    <div class="cinema-screen">
      <img class="art" src="${marquee}" alt="">
      <h1><span>Kassetto</span> Cinema</h1>
    </div>
    <div class="cinema-filter">
      <h2>${t('Kinoprogramm','Showtimes')}</h2>
      <label class="btn muted"><input type="checkbox">${t('Jetzt schauen','Ready to watch')}</label>
      <select aria-label="${t('Serie','Series')}"><option value="">${t('Alle Serien','All series')}</option></select>
    </div>
    <div class="screenings"></div>
  </section>`
  const list=$('.screenings',root), select=$('.cinema-filter select',root), ready=$('.cinema-filter input',root)
  const getShow=id=>screenings.find(show=>show.id===id)
  const opened=new Set()
  const key=(show,id)=>show.id+'/'+id
  for(const show of screenings) select.add(new Option(show.name,show.id))
  const programmeDetails=(show,film)=>filmDetails(show,film)+
    `<button class="film-jump" data-insert="${film.id}">${t('In der Folgenliste anzeigen','Show in episode list')}${icon('chevron-right')}</button>`
  function update() {
    list.innerHTML=screenings.map(show=>{
      if(select.value && select.value!==show.id) return ''
      // A late checkmark cannot unlock a film while earlier episodes are missing.
      const next=show.episodes.find(ep=>!show.seen[ep.n] && !skipped(show,ep))?.n ?? Infinity
      const films=show.films.filter(f=>!ready.checked || (f.after<next && !show.filmSeen[f.id]))
        .sort((a,b)=>a.after-b.after || a.year-b.year)
      if(!films.length) return ''
      const banner=banners[show.kind]?.[show.design[1]] ?? banners.custom[0]
      return `<section data-house="${escape(show.id)}">
        <h3><img src="${imageFor(banner)}" alt="" style="object-position:${bannerSide[banner[0]] ?? 50}% ${bannerFocus[banner[0]] ?? 50}%">${escape(show.name)}</h3>
        <div class="film-list">${films.map(f=>filmTicket(show,f,opened.has(key(show,f.id)),programmeDetails)).join('')}</div>
      </section>`
    }).join('') || `<p>${ready.checked ? t('Für deinen aktuellen Stand ist kein ungesehener Film dabei.','No unwatched films match your progress yet.') : t('Für diese Serien sind noch keine Filme eingetragen.','There are no films for these series yet.')}</p>`
  }
  select.onchange=ready.onchange=update
  list.onclick=e=>{
    const button=e.target.closest('button'), card=button?.closest('[data-film]')
    if(!card) return
    const show=getShow(card.closest('[data-house]').dataset.house)
    const film=show.films.find(f=>f.id===Number(card.dataset.film))
    if(button.dataset.insert) return visit(show,{film:film.id})
    if(button.dataset.jump) return visit(show,{n:Number(button.dataset.jump)})
    if(button.matches('.mark')) {
      mark(show,film.id)
      if(ready.checked) {
        update()
        ready.focus({preventScroll:true})
        return
      }
      card.classList.toggle('seen',!!show.filmSeen[film.id])
      button.setAttribute('aria-pressed',!!show.filmSeen[film.id])
    } else if(button.matches('.film-info')) {
      const id=key(show,film.id), open=!opened.delete(id)
      if(open) opened.add(id)
      const details=$('.film-details',card)
      button.setAttribute('aria-expanded',open)
      details.hidden=!open
      details.innerHTML=open ? programmeDetails(show,film) : ''
      play('toggle')
    }
  }
  update()
}
