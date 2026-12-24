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

const drawings = {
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
