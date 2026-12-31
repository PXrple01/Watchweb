// The page on which your Q grows: three cards, and each shows its upgrade in a small fight.
import { play, stage } from './demo.js'
import { placeOf } from './places.js'
import { stepName, talentAt, talentOf } from './talents.js'
import { speaker } from './view.js'

export function choice(root, g, {t, number, sound, done}) {
  const {say} = speaker(t,number), step = g.talents.length, place = placeOf(g.wave), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const name = id => t(talentOf[id].de,talentOf[id].en)
  root.innerHTML = `<div class="phase-prize phase-learn" style="--glow:${place.glow};--edge:${place.edge}">
    <header><small>Level ${talentAt[step]} · ${t(...stepName[step])}</small><h2 id="phase-title" tabindex="-1">${t('Baue dein Q aus','Build up your Q')}</h2>
      ${step ? `<p>${t('Schon gewählt:','Chosen so far:')} ${g.talents.map(b => `<b>${name(b.id)}</b>`).join(', ')}</p>` : ''}</header>
    <div class="phase-goods">${g.offer.map((id, at) => `<article><canvas aria-hidden="true"></canvas><h3>${name(id)}</h3><p>${say(t(talentOf[id].text.de,talentOf[id].text.en))}</p>
      <button data-at="${at}" aria-label="${name(id)}: ${t('Nehmen','Take')}">${t('Nehmen','Take')}</button></article>`).join('')}</div></div>`
  play(root,[...root.querySelectorAll('canvas')].map((o, i) => stage(o,{hero:g.kit.id,wave:g.wave,talents:[...g.talents.map(b => b.id),g.offer[i]],calm:still})),still)
  root.querySelector('h2').focus({preventScroll:true})
  root.onclick = e => {
    const b = e.target.closest('button[data-at]')
    if (!b || !g.learn(g.offer[Number(b.dataset.at)])) return
    root.onclick = null
    sound('prize')
    done()
  }
}
