// What the Q and the ultimate ability of a figure grow with. The game counts with it and the shop shows it.
import { ultIcon } from './ult-icons.js'
import { mastery, ultAt } from './levels.js'
import { talentOf } from './talents.js'
import { names, rises } from './view.js'

// grow(name in German, in English, number to start with, by, more)
// by: value: .75 means 75 % of it are added · value: [1,25] means one more for every 25 of it
// wave: added with every wave · max: it never gets higher · unit: what stands behind the number · ult: see heroes.js
export const grow = (de, en, n, by, more) => ({de,en,n,by,wave:0,max:Infinity,...more})
const own = (v, k) => Math.max(0,k==='cdr' ? 100*v.ha/(100+v.ha) : v[k])
export function grown({n,by,wave,max,ult}, v, waves, might = 1) {
  let sum = n+wave*waves
  for (const k in by) sum += Array.isArray(by[k]) ? own(v,k)*by[k][0]/by[k][1] : own(v,k)*by[k]
  return Math.min(max,sum)*(ult ? might : 1)
}

const called = k => k==='cdr' ? names.ha[0] : k==='cd' ? 'Crit Damage' : ['as','ms'].includes(k) ? 'Bonus '+names[k][0] : names[k][0]
// Only the names of the values that make an ability stronger, for a short line
export const growsWith = list => [...new Set(Object.values(list).flatMap(s => Object.keys(s.by)))].map(called).join(', ')
// The blocks for the shop, before level 6 with both ultimate abilities: what it is now and what it is made of. Green when your items have changed it.
// next: the values with another bag, then only what would change is marked
export function scaling(g, t, number, next = null) {
  const one = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:1}), space = '\u00a0', percent = t(space+'%','%'), {kit} = g, might = g.might()
  const show = (s, v) => { const n = grown(s,v,g.wave,might); return (s.unit==='s' || s.fine ? one(n) : number(Math.floor(n+1e-6)))+(s.unit==='%' ? percent : s.unit ? space+s.unit : '') }
  const mark = s => {
    const now = show(s,g.v), then = next && show(s,next)
    if (!next) return now===show(s,g.plain) ? '' : 'data-on'
    return now===then ? '' : rises(now,then)>0 ? 'data-better' : 'data-worse'
  }
  const sum = s => [...(s.n || s.wave ? [one(Math.round((s.n+s.wave*g.wave)*10)/10)] : []),...Object.entries(s.by).map(([k,b]) => `<b>${Array.isArray(b)
    ? `${one(b[0])} ${t('je','per')} ${b[1]===1 ? '1' : one(b[1])}${['as','cr','ms','cdr','ls'].includes(k) ? percent : ''}` : one(b*100)+percent} ${called(k)}</b>`)].join(' + ')
  const parts = s => s.ult && might!==1 ? `(${sum(s)}) × ${might.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:2})}` : sum(s)
  const block = (key, name, list) => `<div><h3><kbd>${key.toUpperCase()}</kbd>${name}</h3><dl>${Object.values(list).map(s =>
    `<div ${mark(s)}><dt>${t(s.de,s.en)}</dt><dd>${show(s,g.v)}${next && show(s,next)!==show(s,g.v) ? `${space}→${space}${show(s,next)}` : ''}</dd><dd>${parts(s)}${grown(s,g.v,g.wave)>=s.max ? ` · ${t('Maximum','maximum')}` : ''}</dd></div>`).join('')}</dl></div>`
  return block('q',g.talents.length ? ` <small data-list>${g.talents.map(b => t(talentOf[b.id].de,talentOf[b.id].en).replaceAll(' ',space)).join(space+'· ')}</small>` : 'Skillshot',kit.scales.q)+(g.second===null ? [kit.ult,{...kit.other}] : [kit.ult]).map((u, i) => block('r',ultIcon(kit.id,i || g.second)+t(u.de,u.en)+` <small>${[g.ult ? `${t('Stufe','Rank')} ${g.ult}` : `${t('ab','from')} Level ${ultAt[0]}`,g.mastered && `+${mastery}${percent}`].filter(Boolean).join(' · ')}</small>`,i ? u.scales : kit.scales.r)).join('')
}
