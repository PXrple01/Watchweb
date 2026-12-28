// The video recorder. This file draws it, motion.js moves it.
// Ten units are one em. An em is a fiftieth of the slot, so everything scales as one.

// Fourteen strokes make up every sign on the display, like on the real machines.
const strokes = {
  a:'M7 4H33',b:'M36 7V29',c:'M36 35V57',d:'M7 60H33',e:'M4 35V57',f:'M4 7V29',g:'M7 32H18',h:'M22 32H33',
  i:'M8 10L16 27',j:'M20 8V28',k:'M32 10L24 27',l:'M8 54L16 37',m:'M20 36V56',n:'M32 54L24 37',o:'M5 18V24',p:'M5 42V48'
}
export const signs = {
  0:'abcdef',1:'bck',2:'abghed',3:'abhcd',4:'fghbc',5:'afghcd',6:'afghecd',7:'abc',8:'abcdefgh',9:'abfghcd',
  A:'abcefgh',B:'abcdhjm',C:'adef',D:'abcdjm',E:'adefgh',F:'aefgh',G:'acdefh',H:'bcefgh',I:'adjm',J:'bcde',K:'efgkn',L:'def',
  M:'bcefik',N:'bcefin',O:'abcdef',P:'abefgh',Q:'abcdefn',R:'abefghn',S:'afghcd',T:'ajm',U:'bcdef',V:'efkl',W:'bcefln',X:'ikln',Y:'ikm',Z:'akld','-':'gh',':':'op'
}
const drawn = list => [...list].map(name=>strokes[name]).join('')

// Every place shows all fourteen strokes faintly, the lit ones on top.
function write(display, text) {
  let width = 0
  const places = [...text.toUpperCase()].map(sign => {
    const place = {at:width, lit:drawn(signs[sign] ?? ''), ghost:drawn(sign===' ' ? '' : sign===':' ? 'op' : 'abcdefghijklmn')}
    width += sign===' ' ? 14 : sign===':' ? 18 : 46
    return place
  })
  const scale = Math.min(.84,236/(width-6))
  const row = part => places.map(place=>`<path transform="translate(${place.at})" d="${place[part]}"/>`).join('')
  display.innerHTML = `<g transform="translate(${747-(width-6)*scale/2} ${151-32*scale}) scale(${scale}) skewX(-6)">
    <g class="ghost">${row('ghost')}</g><g class="halo">${row('lit')}</g><g class="lit">${row('lit')}</g></g>`
}

const icons = {
  back:'M-2-8V8L-14 0ZM12-8V8L0 0Z', play:'M-8-10V10L10 0Z', next:'M2-8V8L14 0ZM-12-8V8L0 0Z', eject:'M0-10L12 3H-12ZM-12 6H12V10H-12Z'
}
const key = (name,x,fill='vcr-key') => `<g class="key" data-key="${name}"><rect x="${x}" y="246" width="62" height="34" rx="5" fill="url(#${fill})"/>
    <path d="M${x+5} 248.500h52"/><path class="sign" transform="translate(${x+31} 263)" d="${icons[name]}"/></g>`
// The slits lie on the top, so they run towards the same far point as its edges.
const slits = Array.from({length:23},(_,i)=>{
  const x = 570+i*12, far = y => 460+(x-460)*(1+y/560)
  return `M${far(-12).toFixed(1)}-12L${far(-31).toFixed(1)}-31`
}).join('')

const art = `<svg viewBox="-70 -60 1060 420" aria-hidden="true">
  <defs>
    <linearGradient id="vcr-top" x2="0" y2="1"><stop class="t1"/><stop class="t2" offset="1"/></linearGradient>
    <linearGradient id="vcr-case" x2="0" y2="1"><stop class="c1"/><stop class="c2" offset=".07"/><stop class="c3" offset=".8"/><stop class="c4" offset="1"/></linearGradient>
    <linearGradient id="vcr-glass" x2=".25" y2="1"><stop class="g1"/><stop class="g2" offset=".5"/><stop class="g3" offset="1"/></linearGradient>
    <linearGradient id="vcr-key" x2="0" y2="1"><stop class="k1"/><stop class="k2" offset="1"/></linearGradient>
    <linearGradient id="vcr-eject" x2="0" y2="1"><stop class="e1"/><stop class="e2" offset="1"/></linearGradient>
    <radialGradient id="vcr-shadow"><stop class="s1"/><stop class="s2" offset=".55"/><stop class="s3" offset="1"/></radialGradient>
    <clipPath id="vcr-front"><rect width="920" height="300" rx="12"/></clipPath>
  </defs>
  <ellipse cx="460" cy="312" rx="520" ry="40" fill="url(#vcr-shadow)"/>
  <path d="M84 298h112v11q0 4-4 4H88q-4 0-4-4ZM724 298h112v11q0 4-4 4H728q-4 0-4-4Z" fill="#131216"/>
  <path d="M8 4L46-44H874L912 4Z" fill="url(#vcr-top)"/><path class="slits" d="${slits}"/>
  <g clip-path="url(#vcr-front)">
    <rect width="920" height="300" fill="url(#vcr-case)"/>
    <path class="band one" d="M0 250H372L365 260H0Z"/><path class="band two" d="M0 260H365L358 270H0Z"/><path class="band three" d="M0 270H358L351 280H0Z"/>
  </g>
  <rect class="rim" x=".75" y=".75" width="918.500" height="298.500" rx="11.500"/><path class="edge" d="M12 2.500H908"/>
  <text class="print name" x="34" y="34">Kassetto</text><text class="print" x="886" y="33" text-anchor="end">HQ · HI-FI STEREO</text>
  <rect class="pane" x="20" y="50" width="880" height="178" rx="8" fill="url(#vcr-glass)"/><path class="edge low" d="M28 229.500H892"/>
  <rect class="slot" x="47" y="90" width="526" height="98" rx="7"/><rect class="hole" x="50" y="93" width="520" height="92" rx="4"/>
  <text class="small" x="50" y="211">VIDEO CASSETTE RECORDER</text>
  <rect class="window" x="610" y="93" width="270" height="92" rx="5"/>
  <g class="signs"><path class="on-play" transform="translate(628 109) scale(.55)" d="${icons.play}"/><path class="on-eject" transform="translate(652 109) scale(.5)" d="${icons.eject}"/>
    <text x="868" y="113.500" text-anchor="end">SP · HI-FI</text></g>
  <g class="text"></g><path class="shine" d="M742 51H872L800 227H670Z"/>
  ${key('back',606)}${key('play',678)}${key('next',750)}${key('eject',822,'vcr-eject')}
</svg>`

export function buildRecorder(layer, middle, slot, text) {
  const box = document.createElement('div')
  box.className = 'vcr'
  Object.assign(box.style,{left:middle.x+'px',top:middle.y+'px',fontSize:slot/50+'px'})
  box.innerHTML = art+'<i class="vcr-cast"></i>'
  const lid = document.createElement('div')
  lid.className = 'vcr vcr-front'
  lid.style.cssText = box.style.cssText
  lid.innerHTML = '<span class="vcr-lid"><b>VHS</b></span>'
  layer.append(box,lid)
  const show = (words,mode='') => { box.dataset.mode = mode; write(box.querySelector('.text'),words) }
  if (text) show(text,'eject')
  else show('--:--')
  return {box,lid,flap:lid.firstChild,cast:box.lastChild,show,key:name=>box.querySelector(`[data-key=${name}]`)}
}
