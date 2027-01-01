// Small helpers for all pages of the game: map, rooms, shop and the file.
import { signs } from './signs.js'
import { formOf } from './awake.js'
import { byId, gifts, pow, val, waits } from './items.js'
import { cooldown } from './math.js'

export const picture = id => new URL('items/'+id+'.webp',import.meta.url).href
export const image = (id, name = '') => `<img src="${picture(id)}" width="224" height="224" alt="${name}" decoding="sync" draggable="false">`

// Name of a value, as in League and the same in both languages, and what stands behind its number
export const names = {
  ad:['Attack Damage','Attack Damage'],as:['Attack Speed','Attack Speed','%'],cr:['Crit Chance','Crit Chance','%'],ls:['Life Steal','Life Steal','%'],
  ap:['Ability Power','Ability Power'],ha:['Cooldown Reduction','Cooldown Reduction','%'],hp:['Health','Health'],ar:['Armor','Armor'],
  rg:['Health Regen','Health Regen'],ms:['Move Speed','Move Speed','%'],dmg:['Damage','Damage','%'],all:['alle Stats','all stats','%'],pot:['Punkte im Topf','points in the pot']
}
export function speaker(t, number) {
  const percent = t('\u00a0%','%')
  const say = text => text.replaceAll(' %','\u00a0%').replaceAll('-mal','\u2011mal')
  const fine = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:2})
  // next: what comes after the next upgrade
  const step = (now, next) => next===undefined || next===now ? now : `${now}\u00a0→\u00a0${next}`
  const plus = (values, next) => Object.entries(values).filter(([,n]) => n).map(([k,n]) => { const show = n => number(k==='ha' ? cooldown(n) : n); return `+${step(show(n),next && show(next[k]))}${names[k][2] ? percent : ''}\u00a0${t(names[k][0],names[k][1])}` }).join(', ')
  // the same with every value in a piece of its own, so that a narrow card breaks between them
  const pieces = (values, next) => plus(values,next).split(', ').map((s, at, all) => `<span>${s}${at<all.length-1 ? ',' : ''}</span>`).join(' ')
  // What an item does, with the numbers it has now. b: the item in your bag · more: also show the next upgrade
  function about(i, b = {id:i.id}, more = false) {
    const up = b.up || 0, better = {...b,up:up+1}
    const mark = of => { const text = step(fine(of(b)),more ? fine(of(better)) : undefined); return up || more ? `<b>${text}</b>` : text }
    const text = t(i.text.de,i.text.en).split('|').slice(0,up || more ? 2 : 1).join('').replace(/\{(\d)\}/g,(_, k) => mark(b => val(b,+k))), [good,price] = text.split('^')
    const wait = i.key ? mark(b => waits(i,b)) : ''
    return (i.key ? `<em>${t(`Aktiv, alle ${wait} Sekunden`,`Active, every ${wait} seconds`)}</em> ` : '')+say(good)+(price ? ` <span class="phase-curse" ${b.free ? 'data-free' : ''}>${say(price)}</span>` : '')+(i.power && (up || more) ? ` <em>${t('Stärke','Strength')} ${mark(b => Math.round(100*pow(b)))}${percent}</em>` : '')
  }
  const name = id => t(byId[id].de,byId[id].en)
  // The same for something in your bag. Two items that were melted together have both names, values and texts.
  const title = b => name(b.id)+(b.mate ? ` & ${name(b.mate.id)}` : '')
  const tale = (b, more) => [...[b,b.mate].filter(Boolean).map(b => about(byId[b.id],b,more)),b.live ? wakes(b.live.form) : ''].filter(Boolean).join('<br>')
  // What it can do since it has woken up
  const wakes = id => `<span class="phase-wakes"><b>${t(formOf[id].de,formOf[id].en)}:</b> ${say(t(formOf[id].text.de,formOf[id].text.en))}</span>`
  return {t,number,percent,say,plus,pieces,name,about,title,tale}
}

// Values of an item with its upgrades
export function worth(i, up) {
  const out = Object.fromEntries(Object.entries(i.s).map(([k,n]) => [k,n*(1+.1*up)]))
  if (up) for (const [k,n] of Object.entries(gifts[i.k] ?? {})) out[k] = (out[k] || 0)+n*up*(k==='dmg' ? 100 : 1)
  return out
}

// What something in your bag adds, with both halves if it was melted
export function yields(b, up = b.up || 0) {
  const out = worth(byId[b.id],up)
  if (b.mate) for (const [k,n] of Object.entries(worth(byId[b.mate.id],up))) out[k] = (out[k] || 0)+n
  return out
}
// Its picture. Two items share one, from corner to corner.
export const shot = b => image(b.id)+(b.mate ? image(b.mate.id).replace('<img ','<img class="phase-half" ')+'<i class="phase-seam"></i>' : '')+(b.live ? '<em class="phase-awake"></em>' : '')

// Signs of the rooms and of the menu, 24 x 24
const sign = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`
export const symbol = name => sign(signs[name] ?? signs.ask)

// 1 if the number in the second text is higher than in the first, otherwise -1
export function rises(now, then) {
  const n = s => Number(s.replace(/[^\d,.\u2212-]/g,'').replace('\u2212','-').replace(/[.,](?=\d{3}(?!\d))/g,'').replace(',','.'))
  return Math.sign(n(then)-n(now)) || 1
}
// Your values. The ones that differ from what your figure starts with are marked. all: also those the shop has no room for.
// next: the values with another bag. Then only the change is marked, green if it is better for you.
export function sheet(g, t, number, all = false, next = null) {
  const one = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:1}), percent = n => number(n)+t('\u00a0%','%'), more = n => (n>0 ? '+' : n<0 ? '\u2212' : '')+percent(Math.abs(n))
  const seconds = n => one(n)+'\u00a0s', rate = v => Math.min(7,2.4*(1+v.as/100)), cool = v => 100/(100+v.ha), {kit} = g
  const rows = [[1,'Health',v => number(v.hp)],[1,'Armor',v => number(v.ar)],[1,'Health Regen',v => one(v.rg)+'/s'],[0,'Heal & Shield Power',v => percent(100*v.healing)],
    [1,'Attack Damage',v => number(v.ad)],[1,'Attack Speed',v => one(rate(v))+'/s'],[0,'Attack Range',v => number(v.range)],[1,'Crit Chance',v => percent(v.cr)],[0,'Crit Damage',v => percent(v.cd)],[1,'Life Steal',v => percent(v.ls)],
    [0,'Lethality',v => percent(100*v.pen)],[1,'Ability Power',v => number(v.ap)],[1,'Cooldown Reduction',v => percent(cooldown(v.ha))],[1,'Move Speed',v => percent(100+v.ms)],[0,'Bonus Damage',v => more(Math.round(100*(v.dmg-1)))],
    [0,'Size',v => percent(100*v.size),0],[0,'Bonus Points',v => more(Math.round(100*(v.pts-1)))],[0,'Q Cooldown',v => seconds(kit.cd*cool(v)),-1],[0,'Flash Cooldown',v => seconds(6*v.flash*(1+cool(v))/2),-1]]
  if (next) return rows.map(([short,name,show,good = 1]) => {
    const now = show(g.v), then = show(next)
    if (now===then) return all || !short ? '' : `<div><dt>${name}</dt><dd>${now}</dd></div>`
    return `<div data-${['worse','other','better'][1+good*rises(now,then)]}><dt>${name}</dt><dd>${now}\u00a0→\u00a0${then}</dd></div>`
  }).join('')
  return rows.filter(([short]) => all || short).map(([,name,show]) => `<div ${show(g.v)===show(g.plain) ? '' : 'data-on'}><dt>${name}</dt><dd>${show(g.v)}</dd></div>`).join('')
}
