// The pages on which your abilities grow: three upgrades for Q, or with level 6 two ultimate abilities.
// Every card shows what it does in a small fight.
import { play, stage } from './demo.js'
import { ultAt } from './levels.js'
import { placeOf } from './places.js'
import { growsWith } from './scales.js'
import { ultIcon } from './ult-icons.js'
import { stepName, talentAt, talentOf } from './talents.js'
import { speaker } from './view.js'

// Both ultimate abilities of your figure. g.choose takes one of them for the rest of the run.
export function ultimate(root, g, {t, number, sound, done}) {
  const {say} = speaker(t,number), place = placeOf(g.wave), still = matchMedia('(prefers-reduced-motion:reduce)').matches, both = [g.kit.ult,g.kit.other]
  root.innerHTML = `<div class="phase-scene phase-prize phase-learn" data-two style="--glow:${place.glow};--edge:${place.edge}">
    <header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t('Wähle deine Ult','Choose your ultimate')}<small>Level ${ultAt[0]}</small></h2></header>
    <div class="phase-deck">${both.map((u, at) => `<article><canvas aria-hidden="true"></canvas><h3>${ultIcon(g.kit.id,at)}${t(u.de,u.en)}</h3><p>${say(t(u.tde,u.ten))}</p>
      <p class="phase-soft">${t('Stärker mit','Stronger with')} ${growsWith(at ? u.scales : g.kit.scales.r)}</p>
      <button class="phase-go" data-at="${at}" aria-label="${t(u.de,u.en)}: ${t('Nehmen','Take')}">${t('Nehmen','Take')}</button></article>`).join('')}</div><footer class="phase-lower"></footer></div>`
  play(root,[...root.querySelectorAll('canvas')].map((o, i) => stage(o,{hero:g.kit.id,wave:g.wave,talents:g.talents.map(b => b.id),ult:i,calm:still})),still)
  root.querySelector('h2').focus({preventScroll:true})
  root.onclick = e => {
    const b = e.target.closest('button[data-at]')
    if (!b || !g.choose(Number(b.dataset.at))) return
    root.onclick = null
    sound('prize')
    done()
  }
}

export function choice(root, g, {t, number, sound, done}) {
  const {say} = speaker(t,number), step = g.talents.length, place = placeOf(g.wave), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const name = id => t(talentOf[id].de,talentOf[id].en)
  root.innerHTML = `<div class="phase-scene phase-prize phase-learn" style="--glow:${place.glow};--edge:${place.edge}">
    <header class="phase-upper"><h2 id="phase-title" tabindex="-1">${t('Baue dein Q aus','Build up your Q')}<small>Level ${talentAt[step]}, ${t(...stepName[step])}</small></h2></header>
    <div class="phase-deck">${g.offer.map((id, at) => `<article><canvas aria-hidden="true"></canvas><h3>${name(id)}</h3><p>${say(t(talentOf[id].text.de,talentOf[id].text.en))}</p>
      <button class="phase-go" data-at="${at}" aria-label="${name(id)}: ${t('Nehmen','Take')}">${t('Nehmen','Take')}</button></article>`).join('')}</div>
    <footer class="phase-lower">${step ? `<p>${t('Schon gewählt:','Chosen so far:')} ${g.talents.map(b => `<b>${name(b.id)}</b>`).join(', ')}</p>` : ''}</footer></div>`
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
