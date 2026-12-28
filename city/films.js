// The film compass. It says which arc a movie retells, and whether the movie can
// replace the episodes. The facts are in data/guides.json.
import { icon, escape, t, titleOf, epLabel } from './ui.js'
import { pixels } from './osd.js'
import { grain, still } from './motion.js'

// The short line is always on the card, the long one belongs to the details.
const stories = {
  recap:() => [t('Rückblick','Recap'),t('Zusammenfassung · kein Ersatz für ganze Folgen','Summary · does not replace full episodes')],
  original:() => [t('Eigene Geschichte','Original story'), t('Eigene Geschichte · erzählt keinen Arc nach','Original story · retells no arc')],
  retelling:arc => [t('Erzählt nach: ','Retells: ')+arc, t('Gekürzte Nacherzählung · kein vollständiger Folgenersatz','Abridged retelling · does not fully replace the episodes')],
  variant:arc => [t('Erzählt neu: ','Reimagines: ')+arc, t('Nacherzählung mit Änderungen · kein Folgenersatz','Retelling with changes · does not replace the episodes')],
  canon:() => [t('Teil der Haupt\u00adgeschichte','Part of the main story'), t('Teil der Hauptgeschichte · erzählt keinen Arc nach','Part of the main story · retells no arc')],
  sequel:() => [t('Fortsetzung','Sequel'), t('Fortsetzung · kommt in den TV-Folgen nicht vor','Sequel · not part of the TV episodes')],
  prequel:() => [t('Vorgeschichte','Prequel'), t('Vorgeschichte zur Serie','Prequel to the series')]
}
const retold = (show, film) => show.arcs.find(arc => arc.id===film.arc)
const story = (show, film) => {
  const arc = retold(show,film)
  return stories[film.story](arc && escape(titleOf(arc)))
}
export const compass = (show, film) => story(show,film)[0]

const range = (from, to) => from===to ? epLabel(from) : `${t('Folgen','Episodes')} ${from}–${to}`
const block = (label, ...lines) => `<div><small>${label}</small>${lines.filter(Boolean).join('')}</div>`
// Leads to the first of these episodes.
const link = (n, name, where) => `<button class="film-jump" data-jump="${n}"><span><b>${escape(name)}</b> ${where}</span>${icon('chevron-right')}</button>`

export function filmDetails(show, film) {
  const arc = retold(show,film), place = show.episodes[film.after-1].arc
  const [,kind] = story(show,film), note = film.note && t(film.note,film.noteEn)
  const parts = []
  if (arc) {
    const count = arc.members.length
    parts.push(block(t('Dieser Arc wird erzählt','The arc it tells'),
      link(arc.id,titleOf(arc),`${t('Folgen','Episodes')} ${arc.range}`),`<strong>${kind}</strong>`,
      `<p>${t(`${count} Folgen in ${film.minutes} Minuten.`,`${count} episodes in ${film.minutes} minutes.`)} ${note ?? ''}</p>`))
  } else parts.push(block(t('Geschichte','Story'),`<strong>${kind}</strong>`,note && `<p>${note}</p>`))
  if (film.lead) {
    const [from,to = from] = film.lead.split('-').map(Number), first = show.episodes[from-1]
    parts.push(block(t('Auftakt in der Serie','Lead-in episodes'),link(from,titleOf(from===to ? first : first.arc),range(from,to))))
  }
  const end = place?.members.at(-1)===film.after, name = place && escape(titleOf(place))
  parts.push(block(t('Beste Stelle zum Schauen','Best time to watch'),`<p>${t('Nach Folge ','After episode ')}${film.after}${!name ? '' :
    end ? t(`, am Ende von „${name}“`,`, at the end of “${name}”`) : t(`, mitten in „${name}“`,`, in the middle of “${name}”`)}</p>`))
  return `<div class="info-head">${icon('compass')}${t('Film-Kompass','Film compass')}</div>${parts.join('')}`
}

// Old recorders wrote a shaky "INFO" into the picture. Here it only covers the headline
// for a moment. The details below are there from the start, and it takes no taps.
export function flashInfo(head) {
  if (!head || still()) return
  const {d,width} = pixels('INFO'), sign = document.createElement('i')
  sign.className = 'info-sign'
  sign.setAttribute('aria-hidden','true')
  sign.style.setProperty('--grain',grain())
  sign.innerHTML = `<svg viewBox="0 0 ${width} 7">${['red','blue','white'].map(name=>`<path class="${name}" d="${d}"/>`).join('')}</svg>`
  sign.onanimationend = event => { if (event.target===sign) sign.remove() }
  head.append(sign)
}

const filmName = film => film.type || t('Film','Movie')
export function filmTicket(show,film,open=false,details=filmDetails) {
  const seen = !!show.filmSeen[film.id]
  const after = t('Nach Folge ','After episode ')+film.after
  return `<div class="film-card ${seen?'seen':''}" data-film="${film.id}">
    <a class="ticket" href="${escape(film.url)}" target="_blank" rel="noopener noreferrer">
      <small>${filmName(film)} · ${film.year}</small>
      <b>${escape(titleOf(film))}</b>
      <span>${after} · ${film.minutes} min</span>
      ${film.provider?`<em>${escape(film.provider)} ${icon('external')}</em>`:''}
    </a>
    ${film.story ? `<button class="film-info" aria-expanded="${open}"><span>${compass(show,film)}</span><b>INFO</b></button>
    <div class="film-details" ${open?'':'hidden'}>${open ? details(show,film) : ''}</div>` : ''}
    <button class="mark" aria-label="${escape(titleOf(film))} · ${t('Gesehen','Watched')}" aria-pressed="${seen}">${icon('check')}</button>
  </div>`
}
