// Small helpers for all pages of the game: map, rooms, shop and the file.
import { byId } from './items.js'

export const picture = id => new URL('items/'+id+'.webp',import.meta.url).href
export const image = (id, name = '') => `<img src="${picture(id)}" width="224" height="224" alt="${name}" decoding="sync" draggable="false">`

// Name of a value and what stands behind its number
export const names = {
  ad:['Angriffsschaden','attack damage'],as:['Angriffstempo','attack speed','%'],cr:['Krit-Chance','crit chance','%'],ls:['Lebensraub','lifesteal','%'],
  ap:['Fähigkeitsstärke','ability power'],ha:['Fähigkeitstempo','ability haste'],hp:['Leben','life'],ar:['Rüstung','armour'],
  rg:['Leben pro Sekunde','life per second'],ms:['Lauftempo','walking speed','%'],dmg:['Schaden','damage','%'],all:['alle Werte','all values','%'],pot:['Punkte im Topf','points in the pot']
}
export function speaker(t, number) {
  const percent = t('\u00a0%','%')
  const say = text => text.replaceAll(' %','\u00a0%').replaceAll('-mal','\u2011mal')
  const plus = values => Object.entries(values).filter(([,n]) => n).map(([k,n]) => `+${number(n)}${names[k][2] ? percent : ''} ${t(names[k][0],names[k][1])}`.replaceAll(' ','\u00a0').replaceAll('-','\u2011')).join(', ')
  const keyLine = i => i.key ? `<em>${i.key==='r' ? t('Taste R','Key R') : t('Taste W oder E','Key W or E')}, ${t(`alle ${i.cd} Sekunden`,`every ${i.cd} seconds`)}</em>` : ''
  return {percent,say,plus,name:id => t(byId[id].de,byId[id].en),about:i => `${keyLine(i)}${say(t(i.text.de,i.text.en))}`}
}

// Signs of the rooms, 24 x 24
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
  ask:'M7 8.5C7 4.5 9.5 2.5 12.3 2.5 15.5 2.5 18 4.5 18 7.6c0 3-2 4.2-3.2 5.2-.8.7-1 1.2-1 2.7h-3.6c0-2.7.5-3.8 2-5.1 1.2-1 2-1.5 2-2.7 0-1-.7-1.7-1.9-1.7-1.3 0-2 .9-2 2.5zM10.2 17.7h3.6v3.8h-3.6z'
}
export const symbol = name => sign(signs[name] ?? signs.ask)

// Your values. The ones that differ from what your figure starts with are marked. all: also those the shop has no room for.
export function sheet(g, t, number, all = false) {
  const one = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:1}), percent = n => number(n)+t('\u00a0%','%'), more = n => (n>0 ? '+' : n<0 ? '\u2212' : '')+percent(Math.abs(n))
  const seconds = n => one(n)+'\u00a0s', rate = v => Math.min(7,2.4*(1+v.as/100)), cool = v => 100/(100+v.ha), {kit} = g
  const rows = [[1,'Leben','Life',v => number(v.hp)],[1,'Rüstung','Armour',v => number(v.ar)],[1,'Heilung pro Sek.','Healing per sec.',v => one(v.rg)],
    [0,'Heilwirkung','Healing effect',v => percent(100*v.healing)],[1,'Angriffsschaden','Attack damage',v => number(v.ad)],[1,'Angriffe pro Sek.','Attacks per sec.',v => one(rate(v))],
    [0,'Reichweite','Range',v => number(v.range)],[1,'Krit-Chance','Crit chance',v => percent(v.cr)],[0,'Krit-Schaden','Crit damage',v => percent(v.cd)],[1,'Lebensraub','Lifesteal',v => percent(v.ls)],
    [1,'Fähigkeitsstärke','Ability power',v => number(v.ap)],[1,'Fähigkeitstempo','Ability haste',v => number(v.ha)],[1,'Lauftempo','Move speed',v => percent(100+v.ms)],
    [0,'Bonusschaden','Bonus damage',v => more(Math.round(100*(v.dmg-1)))],[0,'Durchdringung','Penetration',v => percent(100*v.pen)],[0,'Größe','Size',v => percent(100*v.size)],
    [0,'Punkte pro Kill','Points per kill',v => more(Math.round(100*(v.pts-1)))],[0,'Q nach','Q after',v => seconds(kit.cd*cool(v))],[0,'Flash nach','Flash after',v => seconds(6*v.flash*(1+cool(v))/2)]]
  return rows.filter(([short]) => all || short).map(([,de,en,show]) => `<div ${show(g.v)===show(g.plain) ? '' : 'data-on'}><dt>${t(de,en)}</dt><dd>${show(g.v)}</dd></div>`).join('')
}
