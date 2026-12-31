// The look back after a defeat: who hit you in the last seconds, with what, and how hard.
// game.js notes every hit in g.blows as {t, id, how, n, left}.
import { byId } from './items.js'
import { kinds } from './foes.js'

const hows = {
  shot:['Geschoss','Shot'],touch:['Berührung','Touch'],thorns:['Dornen','Thorns'],burst:['Explosion','Explosion'],pool:['Fläche am Boden','Ground'],
  mine:['Mine','Mine'],ring:['Druckwelle','Shockwave'],leap:['Sprung','Leap'],lob:['Wurf','Throw'],circle:['Einschlag','Impact'],line:['Strahl','Beam'],
  charge:['Ansturm','Charge'],cone:['Hieb','Sweep'],half:['Schnitt','Cut'],gaze:['Blick','Gaze'],twist:['',''],item:['','']
}
// What a warning on the ground was
export const howOf = w => w.how ?? (w.leap ? 'leap' : w.kind==='circle' && w.lob ? 'lob' : w.kind)

const span = 10 // seconds
// The same attack of the same enemy is one row. The last hit is always there.
export function recap(g, most = 3) {
  const last = g.blows.at(-1)
  if (!last || g.hero.hp>0) return null
  const hits = g.blows.filter(b => last.t-b.t<=span), rows = new Map()
  for (const b of hits) {
    const key = b.id+'/'+b.how, row = rows.get(key) ?? rows.set(key,{id:b.id,how:b.how,n:0,times:0,last:false}).get(key)
    row.n += b.n
    row.times++
    row.last = b===last
  }
  const all = [...rows.values()].sort((a, b) => b.n-a.n), list = all.slice(0,most)
  if (!list.some(r => r.last)) list[list.length-1] = all.find(r => r.last)
  return {list,sum:hits.reduce((n, b) => n+b.n,0),time:last.t-hits[0].t,flash:!(g.hero.cd.d>0)}
}

export function lookBack(g, {t, number, figure, picture, symbol}) {
  const r = recap(g)
  if (!r) return ''
  const place = g.twist ?? g.way, big = Math.max(...r.list.map(x => x.n))
  const name = x => kinds[x.id] ? t(kinds[x.id].de,kinds[x.id].en) : byId[x.id] ? t(byId[x.id].de,byId[x.id].en) : place ? t(place.de,place.en) : t('Umgebung','Surroundings')
  const image = x => kinds[x.id] ? figure(x.id) : byId[x.id] ? `<img src="${picture(x.id)}" alt="">` : symbol(place?.icon ?? 'star')
  const what = x => [t(...hows[x.how] ?? ['','']),x.times>1 ? x.times+t('\u2011mal','\u00d7') : ''].filter(Boolean).join(', ')
  const time = Math.max(1,Math.ceil(r.time))
  return `<section class="phase-recap"><h2>${t('Das hat dich besiegt','What defeated you')}</h2>
    <p>${number(r.sum)} ${t('Schaden in','damage in')} ${time} ${time>1 ? t('Sekunden','seconds') : t('Sekunde','second')}${r.flash ? `, <b>${t('Flash war bereit','Flash was ready')}</b>` : ''}</p>
    <ul>${r.list.map(x => `<li ${x.last ? 'data-last' : ''}><span>${image(x)}</span><div><b>${name(x)}</b> <small>${what(x)}</small>${x.last ? `<em>${t('Letzter Treffer','Last hit')}</em>` : ''}<i><u style="transform:scaleX(${(x.n/big).toFixed(3)})"></u></i></div><strong>${number(x.n)}</strong></li>`).join('')}</ul></section>`
}
