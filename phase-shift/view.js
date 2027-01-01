// Small helpers for all pages of the game: map, rooms, shop and the file.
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
const signs = {
  sword:'M20 2l2 2-1 5-9 9-3-3 9-9zM5 13l6 6-2 1-2-2-3 4-2-2 4-3-2-2z',
  star:'M12 1.5l3 7 7.5.6-5.7 5 1.8 7.4L12 17.4 5.4 21.5l1.8-7.4-5.7-5 7.5-.6z',
  skull:'M12 2c6 0 9.5 4 9.5 9 0 3.5-1.8 5.5-4 6.7V22h-11v-4.3c-2.2-1.2-4-3.2-4-6.7 0-5 3.5-9 9.5-9zM8 9.5a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6zm8 0a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6z',
  core:'M12 1.5l8 10.5-8 10.5L4 12zM12 7l-3.5 5 3.5 5z',
  coin:'M12 2a10 10 0 110 20 10 10 0 010-20zm0 4a6 6 0 100 12 6 6 0 000-12zm-1.5 2.5h3v7h-3z',
  leaf:'M21 3c0 11-5 16-12 16-1.5 0-2.8-.4-3.8-1L3 21l-1-1.5 3-3.5C3 8 9 3 21 3z',
  drop:'M12 1.5c5 6 7.5 9.7 7.5 13a7.5 7.5 0 01-15 0c0-3.3 2.5-7 7.5-13z',
  shop:'M3 4h18l1.5 6c0 1.7-1.3 3-3 3v8h-15v-8c-1.7 0-3-1.3-3-3zm4 9v5h5v-5z',
  gift:'M10 2l2 2.5L14 2l3 1-1.5 3H21v5H3V6h5.5L7 3zM4.5 13h6v8.5h-6zm9 0h6v8.5h-6z',
  bolt:'M14 1L4 14h6l-2 9L20 9h-7z',
  moon:'M14 2a10 10 0 108 14A9 9 0 0114 2z',
  shield:'M12 1.5l9 3.5v7c0 5-4 8.5-9 10.5-5-2-9-5.5-9-10.5V5z',
  boot:'M7 2h7v9l7 4v5H4v-6z',
  dice:'M5 2.5h14a2.5 2.5 0 012.5 2.5v14a2.5 2.5 0 01-2.5 2.5H5A2.5 2.5 0 012.5 19V5A2.5 2.5 0 015 2.5zM8 6a2 2 0 100 4 2 2 0 000-4zm8 8a2 2 0 100 4 2 2 0 000-4z',
  clock:'M12 2a10 10 0 110 20 10 10 0 010-20zm-1.3 4v7l5 3 1.3-2-3.7-2.3V6z',
  fire:'M12 1.5c1 5 7 6.5 7 13a7 7 0 01-14 0c0-3 1.5-5 3-6 0 2 .8 3 2 3.5C9.5 8 10 4 12 1.5z',
  book:'M4 2.5h13.5A2.5 2.5 0 0120 5v16.5H6.5A2.5 2.5 0 014 19zm3 3v3h10v-3zm-.2 12.3v1.2H17.5v-1.2z',
  person:'M12 2a4.7 4.7 0 110 9.4A4.7 4.7 0 0112 2zM3 21.5c0-5.2 3.7-8.5 9-8.5s9 3.3 9 8.5z',
  screen:'M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z',
  cup:'M6 2.5h12V5h3.5c0 4.5-1.8 7-4.7 7.5-.8 1.6-1.9 2.6-3.3 3v3H17v3H7v-3h3.5v-3c-1.4-.4-2.5-1.4-3.3-3C4.3 12 2.5 9.5 2.5 5H6zM4.8 7c.2 1.4.7 2.4 1.5 3-.2-.9-.3-1.9-.3-3zM18 7c0 1.1-.1 2.1-.3 3 .8-.6 1.3-1.6 1.5-3z',
  target:'M12 1.5a10.5 10.5 0 110 21 10.5 10.5 0 010-21zm0 3.5a7 7 0 100 14 7 7 0 000-14zm0 3.4a3.6 3.6 0 110 7.2 3.6 3.6 0 010-7.2z',
  again:'M12 3a9 9 0 018.5 6H22l-3.5 5L14.8 9h2.4A6 6 0 006 11.5H3A9 9 0 0112 3zM5.5 10l3.7 5H6.8A6 6 0 0018 12.5h3A9 9 0 013.5 15H2z',
  hanger:'M12 3a3 3 0 012.9 3.8c-.3 1-1 1.6-1.7 2.1v.9l8 5.5c1.9 1.4 1 4.2-1.4 4.2H4.2c-2.4 0-3.3-2.8-1.4-4.2l8-5.5V8.4c.9-.5 1.9-1 2.1-1.9A.9.9 0 0011.1 6H9a3 3 0 013-3zM12 11.8l-7 5h14z',
  gear:'M10 2h4l.6 2.7 1.9 1.1 2.6-.9 2 3.5-2 1.8v2.2l2 1.8-2 3.5-2.6-.9-1.9 1.1L14 22h-4l-.6-2.7-1.9-1.1-2.6.9-2-3.5 2-1.8v-2.2l-2-1.8 2-3.5 2.6.9 1.9-1.1zM12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  close:'M5.5 3.5L12 10l6.5-6.5 2 2L14 12l6.5 6.5-2 2L12 14l-6.5 6.5-2-2L10 12 3.5 5.5z',
  sound:'M3 9h4l6-5v16l-6-5H3zM16 8.5c1.3.8 2 2 2 3.5s-.7 2.7-2 3.5zM16 4.5c3.2 1 5 3.9 5 7.5s-1.8 6.5-5 7.5v-2.2c2-.9 3-2.9 3-5.3s-1-4.4-3-5.3z',
  play:'M6 3l15 9-15 9z',
  undo:'M9 3v4h5a6.5 6.5 0 010 13H6v-3h8a3.5 3.5 0 000-7H9v4L2.5 8.5z',
  down:'M4 8.5h16L12 17z',
  shard:'M12 1.5l6 6-2.5 15h-7L6 7.5zM12 5L9.5 8l2.5 11L14.5 8z',
  ask:'M7 8.5C7 4.5 9.5 2.5 12.3 2.5 15.5 2.5 18 4.5 18 7.6c0 3-2 4.2-3.2 5.2-.8.7-1 1.2-1 2.7h-3.6c0-2.7.5-3.8 2-5.1 1.2-1 2-1.5 2-2.7 0-1-.7-1.7-1.9-1.7-1.3 0-2 .9-2 2.5zM10.2 17.7h3.6v3.8h-3.6z'
}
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
