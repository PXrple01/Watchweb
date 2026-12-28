// What is left of a year: a thing from the world of its edition. The recap ends with it, and
// afterwards it stands on the shelf in the history. Every drawing is 200 wide and stands on
// its lower edge. The stripes, tracks and lights in it are as long as your hours.
import { t, escape } from '../ui.js'
import { pixels } from '../osd.js'

const whole = n => Math.round(n)
export const inks = ['#0b5cc0','#eb3b19','#ffb52e','#d3dcf2','#38b98c','#8d4fd1','#f28bb3']
// The shares of the largest titles. The rest shares the last place.
export function shares(facts, most = 6) {
  const list = facts.list, all = list.reduce((sum,part) => sum+part.seconds,0) || 1
  const parts = list.slice(0,list.length>most ? most-1 : most).map(({name,seconds}) => ({name,share:seconds/all}))
  if (list.length>most) parts.push({name:t('Rest','Others'),share:1-parts.reduce((sum,part) => sum+part.share,0)})
  return parts
}
const svg = (height, body, name, year) => `<svg viewBox="0 0 200 ${height}" role="img" aria-label="${escape(name+' '+year)}">${body}</svg>`
const heading = '"Barlow Condensed",Impact,sans-serif'

// The stripes run straight first and turn up to the right, like on old blank tapes.
export function stripes(facts, {width = 182, left = -20, turn = 96, right = 340, base = 250} = {}) {
  let across = 0
  return shares(facts).map(({share},i) => {
    const thick = share*width, at = across+thick/2, bend = at*.414
    across += thick
    return `<path d="M${left} ${(base+at).toFixed(1)}H${(turn+bend).toFixed(1)}L${(right+bend).toFixed(1)} ${(base+at-(right-turn)).toFixed(1)}" fill="none" stroke="${inks[i]}" stroke-width="${(thick+.6).toFixed(1)}" stroke-linejoin="miter"/>`
  }).join('')
}

// A compact cassette with a clear shell, 400 wide and 254 high. "way" is how far the tape
// was wound back to the left reel.
export const reel = way => Math.sqrt(46*46+way*(92*92-46*46))
const tooth = Array.from({length:6},(_,i) => `<path d="M-4-19h8v8h-8z" transform="rotate(${i*60})"/>`).join('')
export const hub = (x, angle = 0) => `<g class="hub" transform="translate(${x} 122) rotate(${angle})"><circle r="26" fill="#f7f3e6"/><circle r="19" fill="#3c4a5c"/><g fill="#f7f3e6">${tooth}</g></g>`
export const compact = (f, {way = 1, label = '', ink = '#2447a8', font = heading, from = 44} = {}) => `
  <rect x="2" y="2" width="396" height="250" rx="15" fill="#d9e6ef" stroke="#22303f" stroke-width="4"/>
  <g class="packs"><circle class="pack one" cx="115" cy="122" r="${reel(way)}" fill="#4a2a20"/><circle class="pack two" cx="285" cy="122" r="${reel(1-way)}" fill="#4a2a20"/></g>
  <path d="M34 210V40M366 210V40M34 210q3 26 60 26h212q57 0 60-26" fill="none" stroke="#4a2a20" stroke-width="3"/>
  <path d="M84 252l12-50h208l12 50z" fill="#c3d5e1" stroke="#22303f" stroke-width="4" stroke-linejoin="round"/>
  <g fill="#22303f"><circle cx="132" cy="229" r="7"/><circle cx="268" cy="229" r="7"/><path d="M170 222h14v14h-14zM216 222h14v14h-14z"/></g>
  <path d="M26 24a8 8 0 0 1 8-8h332a8 8 0 0 1 8 8v52H26z" fill="#fffdf3"/><path d="M26 176h348v14a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8z" fill="#fffdf3"/>
  <g transform="translate(26 176)">${strip(f,348,11)}</g>
  <path d="M42 62h316" stroke="#9fb7c6" stroke-width="1.500"/>
  <text x="${from}" y="55" font-family='${font}' font-weight="700" font-size="35" fill="${ink}">${escape(label || f.year)}</text>
  ${label ? '' : `<text x="358" y="54" text-anchor="end" font-family='${heading}' font-weight="900" font-size="25" fill="#22303f">C-90</text>`}
  ${hub(115)}${hub(285)}
  <g fill="#8ba3b3" stroke="#22303f" stroke-width="2"><circle cx="17" cy="17" r="5"/><circle cx="383" cy="17" r="5"/><circle cx="17" cy="237" r="5"/><circle cx="383" cy="237" r="5"/></g>`

// Your shares as a ring. Every part is as long as the time you spent on it.
export const ring = (f, radius, width, colors = inks) => shares(f).reduce(([body,at],{share},i) => {
  const round = 2*Math.PI*radius
  return [body+`<circle r="${radius}" fill="none" stroke="${colors[i]}" stroke-width="${width}" stroke-dasharray="${(share*round).toFixed(2)} ${round.toFixed(2)}" stroke-dashoffset="${(-at*round).toFixed(2)}" transform="rotate(-90)"/>`,at+share]
},['',0])[0]

// The shares of your year one after the other, as a strip that is "width" long
const strip = (f, width, height, colors = inks) => shares(f).reduce(([body,at],{share},i) => [body+`<path fill="${colors[i]}" d="M${at.toFixed(1)} 0h${(share*width+.4).toFixed(1)}v${height}H${at.toFixed(1)}z"/>`,at+share*width],['',0])[0]

// A single whose grooves are as wide as the time that you gave to each title
export function disc(f, colors = ['#f0701e','#f7b22f','#0e6e66','#f3a19a','#fdecc9','#b5371a','#8a4b2c']) {
  let radius = 96
  const rings = shares(f).map(({share},i) => { const wide = share*54, at = radius-wide/2; radius -= wide; return `<circle r="${at.toFixed(2)}" fill="none" stroke="${colors[i]}" stroke-width="${(wide+.3).toFixed(2)}"/>` }).join('')
  return `<g transform="translate(100 100)"><circle r="99" fill="#17100d"/>${rings}<g fill="none" stroke="#17100d" stroke-opacity=".34">${Array.from({length:17},(_,i) => `<circle r="${95-i*3.2}"/>`).join('')}</g>
    <circle r="41" fill="#17100d"/><circle r="38" fill="#fdecc9"/><path d="M-38 0a38 38 0 0 1 76 0z" fill="#3a1a10"/><text y="-9" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="28" fill="#fdecc9">${f.year}</text><text y="24" text-anchor="middle" font-family='${heading}' font-weight="800" font-size="14" fill="#3a1a10">${whole(f.hours)} ${t('Std.','h')}</text><circle r="5.500" fill="#17100d"/><circle r="4" fill="#f6f3eb"/>
    <path d="M-20-94A96 96 0 0 1 34-90L14-40A42 42 0 0 0-8-41zM20 94A96 96 0 0 1-34 90L-14 40A42 42 0 0 0 8 41z" fill="#fff" opacity=".17"/></g>`
}

const dots = (text, x, y, size, color) => `<path fill="${color}" transform="translate(${x} ${y}) scale(${size})" d="${pixels(text).d}"/>`

// A cartridge. The blocks fall into place like in the game that every console had.
const falling = f => { const list = shares(f), colors = ['#ef3b4a','#ffd638','#58c4f6','#58d65c','#a07cff','#ff922b']; let at = 0; return list.flatMap(({share},i) => Array.from({length:Math.max(1,Math.round(share*56))},() => i)).slice(0,56).map(i => { const n = at++; return `<path fill="${colors[i]}" d="M${36+n%14*9.2} ${148-Math.floor(n/14)*9.2}h8.400v8.400h-8.400z"/>` }).join('') }

// A star chart that turns around the pole
const chart = f => {
  const at = i => { const x = Math.sin(i*12.9898+f.year)*43758.5453; return x-Math.floor(x) }, golden = ['#f3d08a','#7fb0ff','#e07a5f','#8fd0c8','#c9a2ff','#f4efe1']
  return `<g transform="translate(100 100)"><circle r="98" fill="#a87a35"/><circle r="96" fill="#f3d08a"/><circle r="82" fill="#0c1738"/>${ring(f,89,9,golden)}<g fill="none" stroke="#f3d08a" stroke-opacity=".45" stroke-width=".7"><circle r="66"/><circle r="46"/><circle r="26"/>${Array.from({length:12},(_,i) => `<path d="M0-26V-82" transform="rotate(${i*30})"/>`).join('')}</g>
    ${Array.from({length:90},(_,i) => { const a = at(i)*Math.PI*2, r = Math.sqrt(at(i+200))*79; return `<circle cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" r="${(.35+at(i+400)**5*1.9).toFixed(2)}" fill="#fff"/>` }).join('')}
    <circle r="24" fill="#0c1738" stroke="#f3d08a"/><text y="3" text-anchor="middle" font-family='${heading}' font-weight="800" font-size="21" fill="#f3d08a">${f.year}</text><text y="14" text-anchor="middle" font-family='${heading}' font-weight="700" font-size="9.500" fill="#f4efe1">${whole(f.hours)} ${t('Std.','h')}</text></g>`
}

// A brass plate. Its rays are as wide as the time you gave to each title.
const rayed = f => { let at = 0; const colors = ['#f3d58a','#1d6a57','#c4301a','#f6ecd6','#20406b','#a06a24'], spot = part => { const angle = Math.PI*(1+part); return `${(100+Math.cos(angle)*240).toFixed(1)} ${(128+Math.sin(angle)*240).toFixed(1)}` }; return shares(f).map(({share},i) => { const from = at; at += share; const middle = from+share/2; return `<path d="M100 128L${spot(from)}L${spot(middle)}L${spot(at)}z" fill="${colors[i]}" stroke="#0a2a23" stroke-width="1.500"/>` }).join('') }

// A capsule filled with the colours of your year, layer by layer
const layers = f => { let at = 186; const colors = ['#ff5f7e','#ffc62e','#35c3a5','#4aa8ff','#9b6bff','#ff8f3f']; return shares(f).map(({share},i) => { const high = share*142; at -= high; const y = at.toFixed(1); return `<path d="M0 ${y}q25-7 50 0t50 0 50 0 50 0v${(high+9).toFixed(1)}H0z" fill="${colors[i]}"/>` }).join('') }

// Hills of paper. The highest belongs to the series that ran longest.
const hills = f => { const parts = shares(f), colors = ['#1f9a94','#5fb85a','#ff8a3d','#4a7fd6','#ff9fb5','#6d5bb5'], most = parts[0].share; return parts.map(({share},i) => { const x = 100+[0,-46,46,-70,70,20][i], top = 118-share/most*56, wide = 46+share/most*34; return `<path d="M${(x-wide).toFixed(1)} 150Q${(x-wide*.42).toFixed(1)} ${(top+4).toFixed(1)} ${x} ${top.toFixed(1)}T${(x+wide).toFixed(1)} 150z" fill="${colors[i]}" stroke="#141c34" stroke-opacity=".18" stroke-width="1.500"/>` }).join('') }

// A rocket's shell cut in half. The balls inside are the sparks, sorted by title.
const balls = f => {
  const colors = ['#ff5a4a','#ffd36b','#ff7ac0','#74e4ff','#a7f36d','#b995ff'], rings = [[75,31,7.4],[45,21,6.5]], total = 52, parts = shares(f)
  let at = 0, part = 0, left = parts[0].share
  return rings.map(([r,count,size]) => Array.from({length:count},() => {
    if (left<=1e-9 && part<parts.length-1) left += parts[++part].share
    const i = at++, angle = (r===75 ? i : i-31)/count*Math.PI*2-Math.PI/2, color = colors[part]
    left -= 1/total
    if (left<0 && part<parts.length-1) left += parts[++part].share
    return `<circle cx="${(100+Math.cos(angle)*r).toFixed(1)}" cy="${(100+Math.sin(angle)*r).toFixed(1)}" r="${size}" fill="${color}"/><circle cx="${(97.6+Math.cos(angle)*r).toFixed(1)}" cy="${(97.4+Math.sin(angle)*r).toFixed(1)}" r="${(size*.3).toFixed(1)}" fill="#fff" opacity=".6"/>`
  }).join('')).join('')
}

const drawings = {
  fireworks:f => [216,`<path d="M88 6q12-9 24 0v14H88z" fill="#8a5a33"/><path d="M100 4q-3-6 5-9" fill="none" stroke="#c9a06a" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="97" fill="#b07c48"/><circle cx="100" cy="100" r="92" fill="#e8c48e"/><circle cx="100" cy="100" r="87" fill="#2a1a2e"/><g fill="#5a4263">${Array.from({length:120},(_,i) => { const angle = i*2.39996, r = 33+Math.sqrt(i/120)*52; return `<circle cx="${(100+Math.cos(angle)*r).toFixed(1)}" cy="${(100+Math.sin(angle)*r).toFixed(1)}" r="${1.4+i%3*.5}"/>` }).join('')}</g><circle cx="100" cy="100" r="60" fill="none" stroke="#e8c48e" stroke-width="3.500"/>${balls(f)}<circle cx="100" cy="100" r="30" fill="#e8c48e"/><circle cx="100" cy="100" r="27" fill="#150a33"/>
    <path d="M14 168h172l-10 21 10 21H14l10-21z" fill="#5e120f"/><path d="M14 164h172l-10 21 10 21H14l10-21z" fill="#e8432e"/><text x="32" y="196" font-family='${heading}' font-weight="900" font-size="33" fill="#fff">${f.year}</text><text x="168" y="194" text-anchor="end" font-family='${heading}' font-weight="800" font-size="22" fill="#fff3dc">${whole(f.hours)} ${t('Std.','h')}</text>`,t('Feuerwerkskugel','Firework shell')],
  paper:f => [160,`<defs><clipPath id="sv-stage"><path d="M14 14h172v122H14z"/></clipPath></defs><path d="M4 6h192v150H4z" fill="#d3a26e"/><path d="M14 14h172v122H14z" fill="#8fd3ee"/><circle cx="100" cy="62" r="50" fill="#fff" opacity=".22"/><circle cx="100" cy="62" r="39" fill="#fff" opacity=".28"/><circle cx="100" cy="62" r="29" fill="#ffc23d"/><g clip-path="url(#sv-stage)">${hills(f)}</g>
    <path d="M14 14h32q-4 40-22 66-5 26 2 56H14zM186 14h-32q4 40 22 66 5 26-2 56h12z" fill="#dc4f44"/><path d="M14 14h20q-2 40-14 64-4 28 0 58h-6zM186 14h-20q2 40 14 64 4 28 0 58h6z" fill="#ff6b57"/><path d="M10 8h180v17q-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0z" fill="#ffc23d"/><path d="M10 8h180v11q-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0-11 13-22.500 0z" fill="#c43d36"/>
    <path d="M4 126h192v30H4z" fill="#d3a26e"/><path d="M4 126h192v3H4z" fill="#fff" opacity=".35"/><text x="17" y="150" font-family='${heading}' font-weight="900" font-size="26" fill="#22304f">${f.year}</text><text x="183" y="149" text-anchor="end" font-family='${heading}' font-weight="800" font-size="19" fill="#22304f">${whole(f.hours)} ${t('Stunden','hours')}</text>`,t('Papierbühne','Paper stage')],
  capsules:f => [200,`<defs><clipPath id="sv-ball"><circle cx="100" cy="100" r="92"/></clipPath></defs><circle cx="100" cy="100" r="98" fill="#fff"/><g clip-path="url(#sv-ball)"><path fill="#dff2ff" d="M0 0h200v200H0z"/>${layers(f)}<path d="M0 94h200v12H0z" fill="#fff" opacity=".9"/><path d="M0 106h200v94H0z" fill="#fff" opacity=".12"/></g>
    <text x="100" y="83" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="58" fill="#2c1b47" stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${f.year}</text><text x="100" y="142" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="31" fill="#2c1b47" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${whole(f.hours)} ${t('Std.','h')}</text>
    <path d="M30 66Q44 32 76 22" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".9"/><circle cx="100" cy="100" r="95" fill="none" stroke="#2c1b47" stroke-opacity=".14" stroke-width="6"/>`,t('Kapsel','Capsule')],
  elevator:f => [164,`<defs><linearGradient id="sv-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7dea0"/><stop offset=".35" stop-color="#d9a441"/><stop offset=".55" stop-color="#f3d58a"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient><clipPath id="sv-plate"><path d="M22 14h156l12 12v112l-12 12H22l-12-12V26z"/></clipPath></defs>
    <path d="M18 2h164l16 16v128l-16 16H18L2 146V18z" fill="#5d3c10"/><path d="M18 0h164l16 16v128l-16 16H18L2 144V16z" fill="url(#sv-metal)"/><g clip-path="url(#sv-plate)"><path fill="#0a2a23" d="M0 0h200v164H0z"/>${rayed(f)}<path d="M36 164v-36a64 64 0 0 1 128 0v36z" fill="#0a2a23" stroke="#e0b25a" stroke-width="3"/></g>
    <text x="100" y="121" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="47" fill="#f3d58a">${f.year}</text><text x="100" y="142" text-anchor="middle" font-family='${heading}' font-weight="800" font-size="19" fill="#f6ecd6">${whole(f.hours)} ${t('Stunden','hours')}</text>
    <g fill="#5d3c10"><circle cx="16" cy="14" r="3.500"/><circle cx="184" cy="14" r="3.500"/><circle cx="16" cy="146" r="3.500"/><circle cx="184" cy="146" r="3.500"/></g>`,t('Türschild','Door plate')],
  manga:f => [294,`<path d="M6 8h168v282H6z" fill="#fff"/><path d="M174 8l20 9v266l-20 7z" fill="#a30a1f"/><path d="M174 8l20 9v52l-20-3z" fill="#141216"/>
    <defs><clipPath id="sv-front"><path d="M6 8h168v282H6z"/></clipPath></defs><g clip-path="url(#sv-front)"><path fill="#141216" d="${Array.from({length:44},(_,i) => { const a = i/44*Math.PI*2+Math.sin(i*7+f.year)*.05, w = .012+Math.abs(Math.sin(i*5.3+f.year))*.045, r = 74+Math.abs(Math.sin(i*3.1+f.year))*26, p = (x, d) => `${(90+Math.cos(x)*d).toFixed(1)} ${(118+Math.sin(x)*d).toFixed(1)}`; return `M${p(a,r)}L${p(a-w,260)}L${p(a+w,260)}z` }).join('')}"/>
    <text x="90" y="146" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="92" textLength="150" lengthAdjust="spacingAndGlyphs" fill="#e8102e" stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${f.year}</text>
    <path d="M6 206h168v84H6z" fill="#e8102e"/><text x="90" y="246" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="35" fill="#fff">${whole(f.hours)} ${t('Stunden','hours')}</text><g transform="translate(20 258)">${strip(f,140,16,['#fff','#141216','#ff9aa8','#7d0818','#ffd4da','#cfcad2'])}</g></g><path d="M174 206l20-4v81l-20 7z" fill="#7d0818"/><path d="M6 8h168v282H6z" fill="none" stroke="#141216" stroke-width="2"/>`,t('Mangaband','Manga volume')],
  newspaper:f => [158,`<path d="M14 14h182v142H14z" fill="#a19c8d"/><path d="M10 10h182v142H10z" fill="#cbc7b9"/><path d="M6 6h182v142H6z" fill="#efece2"/>
    <text x="97" y="31" text-anchor="middle" font-family='Georgia,"Times New Roman",serif' font-weight="700" font-size="22" textLength="150" fill="#1c1a19">${t('Das Abendband','The Daily Rewind')}</text><path d="M14 37h166v1.500H14zM14 41h166v.8H14z" fill="#1c1a19"/>
    <text x="14" y="100" font-family='${heading}' font-weight="900" font-size="69" textLength="100" lengthAdjust="spacingAndGlyphs" fill="#1c1a19">${f.year}</text><text x="180" y="74" text-anchor="end" font-family='${heading}' font-weight="900" font-size="35" fill="#d0006c">${whole(f.hours)}</text><text x="180" y="98" text-anchor="end" font-family='${heading}' font-weight="800" font-size="18" fill="#1c1a19">${t('Stunden','hours')}</text>
    <g transform="translate(14 109)">${strip(f,166,14,['#00a3dc','#d0006c','#ffe000','#1c1a19','#8d897d','#f7a98a'])}</g><path d="M14 129h50v2H14zM14 134h50v2H14zM14 139h38v2H14zM72 129h50v2H72zM72 134h50v2H72zM72 139h44v2H72zM130 129h50v2h-50zM130 134h50v2h-50zM130 139h30v2h-30z" fill="#1c1a19" opacity=".5"/>`,t('Zeitung','Newspaper')],
  stars:f => [200,chart(f),t('Sternkarte','Star chart')],
  arcade:f => [204,`<path d="M20 8h160a10 10 0 0 1 10 10v150h-10v32H20v-32H10V18A10 10 0 0 1 20 8z" fill="#8f9bb3"/><path d="M20 8h160a10 10 0 0 1 10 10v8H10v-8A10 10 0 0 1 20 8z" fill="#c3cbdb"/><path d="M10 168h180v6H10z" fill="#5d6884"/>
    ${Array.from({length:7},(_,i) => `<path d="M${44+i*17} 180h10v20h-10z" fill="#5d6884"/>`).join('')}<rect x="24" y="36" width="152" height="124" rx="6" fill="#16132b"/><path d="M30 42h140v44H30z" fill="#6a3fa0"/>
    ${dots('KASSETTO',38,49,1.7,'#fff8e6')}${dots(String(f.year),38,65,2.500,'#ffd638')}${dots(whole(f.hours)+t(' STD',' H'),104,68,1.6,'#ff93b3')}${falling(f)}`,t('Spielmodul','Game cartridge')],
  teletext:f => [190,`<path d="M62 6l38 34 34-34" fill="none" stroke="#2c2622" stroke-width="5" stroke-linecap="round"/><path d="M40 172h18l-6 16H38zM142 172h18l2 16h-14z" fill="#2c2622"/>
    <rect x="6" y="36" width="188" height="140" rx="16" fill="#8b4a2b"/><rect x="6" y="36" width="188" height="70" rx="16" fill="#a25a35"/><rect x="14" y="44" width="172" height="124" rx="10" fill="#2c2622"/><rect x="22" y="52" width="124" height="108" rx="12" fill="#000"/>
    ${dots('P'+f.year%1000,32,60,1.6,'#0f0')}${dots('KASSETTO',72,60,1.3,'#fff')}<path d="M30 76h108v24H30z" fill="#00f"/>${dots(String(f.year),45,79,3.4,'#ff0')}
    <g transform="translate(32 108)">${shares(f).map(({share},i,{length}) => `<path fill="${['#f00','#0f0','#ff0','#0ff','#f0f','#fff'][i]}" d="M0 ${i*46/length}h${(18+86*share/shares(f)[0].share).toFixed(1)}v${46/length-2.5}H0z"/>`).join('')}</g>
    <g fill="#d9c7a3"><circle cx="166" cy="70" r="11"/><circle cx="166" cy="98" r="11"/><path d="M156 120h20v4h-20zM156 129h20v4h-20zM156 138h20v4h-20zM156 147h20v4h-20z"/></g><path d="M165 60h2v10h-2zM165 98l7 7-1.500 1.500-7-7z" fill="#2c2622"/>`,t('Fernseher','Television')],
  record:f => [200,disc(f),t('Schallplatte','Record')],
  departures:f => [124,`<defs><mask id="sv-hole"><path fill="#fff" d="M0 0h200v124H0z"/><circle cx="177" cy="105" r="8" fill="#000"/></mask></defs>
    <g mask="url(#sv-hole)"><rect x="4" y="6" width="192" height="114" rx="7" fill="#c9a768"/><rect x="4" y="4" width="192" height="114" rx="7" fill="#f1dcae"/><path d="M4 34h192v7H4z" fill="#c4281d"/>
    <text x="16" y="26" font-family='${heading}' font-weight="800" font-size="17" fill="#2b2118">${t('Rückfahrkarte','Return ticket')}</text><text x="184" y="26" text-anchor="end" font-family='${heading}' font-weight="800" font-size="17" fill="#2b2118">${String(f.year*7%100000).padStart(5,'0')}</text>
    <text x="16" y="94" font-family='${heading}'  font-weight="900" font-size="58" letter-spacing="-1.500" fill="#2b2118">${f.year}</text><text x="130" y="73" font-family='${heading}' font-weight="900" font-size="29" fill="#c4281d">${whole(f.hours)}</text><text x="130" y="91" font-family='${heading}' font-weight="800" font-size="17" fill="#2b2118">${t('Stunden','hours')}</text>
    <g transform="translate(16 103)">${strip(f,136,8)}</g></g>`,t('Fahrkarte','Train ticket')],
  calendar:f => [226,`<path d="M10 16h180v204l-6 4H14l-4-4z" fill="#cfc8b6"/><path d="M10 14h180v202H10z" fill="#e4decf"/><path d="M10 12h180v200H10z" fill="#fbfaf5"/>
    <path d="M8 4h184v22H8z" fill="#8f969c"/><path d="M8 4h184v7H8z" fill="#c9ced2"/><circle cx="60" cy="15" r="5" fill="#3f454a"/><circle cx="140" cy="15" r="5" fill="#3f454a"/>
    <text x="100" y="56" text-anchor="middle" font-family='${heading}' font-weight="800" font-size="23" fill="#161412">${t('Dein Jahr','Your year')}</text>
    <text x="100" y="138" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="94" letter-spacing="-3" fill="#d8232a">${f.year}</text>
    <text x="100" y="168" text-anchor="middle" font-family='${heading}' font-weight="800" font-size="22" fill="#161412">${whole(f.hours)} ${t('Stunden','hours')}</text>
    <g transform="translate(24 182)">${strip(f,152,16)}</g>`,t('Kalenderblatt','Calendar sheet')],
  cinema:f => [200,`<defs><linearGradient id="sv-tin" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3f1ec"/><stop offset=".3" stop-color="#a9a69e"/><stop offset=".5" stop-color="#e9e6df"/><stop offset=".74" stop-color="#8f8b82"/><stop offset="1" stop-color="#d2cec4"/></linearGradient></defs>
    <g transform="translate(100 100)"><circle r="98" fill="#5d5a53"/><circle r="96" fill="url(#sv-tin)"/><circle r="84" fill="none" stroke="#6d6a62" stroke-width="1.500"/>${ring(f,73,14)}<circle r="64" fill="url(#sv-tin)" stroke="#6d6a62" stroke-width="1.500"/>
    <path d="M-88-24L86-34l2 56L-86 32z" fill="#fdf1d3" stroke="#cbb98d"/><g transform="rotate(-3.300)"><text y="17" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="50" letter-spacing="1" fill="#6d0d1c">${f.year}</text><path d="M-80-19H80M-80 25H80" stroke="#6d0d1c" stroke-width="2"/></g></g>`,t('Filmdose','Film can')],
  mixtape:f => [142,`<path d="M3 13h194v126H3z" fill="#f4f1e6"/><g transform="translate(5 14) scale(.475)">${compact(f)}</g><path d="M2 12h196v128H2z" fill="none" stroke="#7d94a5" stroke-width="3"/><path d="M2 12L9 3h182l7 9z" fill="#aebfcb" stroke="#7d94a5" stroke-width="2" stroke-linejoin="round"/><path d="M14 20L64 20 22 132H12z" fill="#fff" opacity=".35"/>`,'Mixtape'],
  videotape:f => [330,`<defs><clipPath id="sv-case"><rect x="8" y="6" width="176" height="322" rx="5"/></clipPath></defs>
    <path d="M184 12l10 8v300l-10 6z" fill="#0c090f"/><g clip-path="url(#sv-case)"><path fill="#1b1420" d="M0 0h200v330H0z"/>
    <g transform="translate(8 0) scale(.587 .66)">${stripes(f)}</g>
    <text x="96" y="86" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="92" letter-spacing="-3" fill="#0008" transform="translate(4 4)">${f.year}</text>
    <text x="96" y="86" text-anchor="middle" font-family='${heading}' font-weight="900" font-size="92" letter-spacing="-3" fill="#fff2cf">${f.year}</text>
    <path fill="#fff2cf" d="M0 296h200v34H0z"/><text x="18" y="319" font-family='${heading}' font-weight="900" font-size="22" fill="#1b1420">VHS</text>
    <text x="174" y="319" text-anchor="end" font-family='${heading}' font-weight="800" font-size="17" fill="#1b1420">E-180</text></g>
    <path d="M8 11a5 5 0 0 1 5-5h166a5 5 0 0 1 5 5" fill="none" stroke="#fff" stroke-opacity=".35"/>`,t('Videokassette','Videotape')]
}

export function souvenir(id, facts) {
  const [height,body,name] = (drawings[id] ?? drawings.videotape)(facts)
  return svg(height,body.replace(/sv-/g,`sv-${id}-${facts.year}-`),name,facts.year)
}
