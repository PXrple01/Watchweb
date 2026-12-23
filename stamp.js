// The number stamp of the lending library. This file draws it, reading.js moves it.
// Ten units are one em. An em is a twentieth of its width, so everything scales as one.
// Its colours are those of the video recorder and follow the design of the page.

const handle = `<svg viewBox="0 0 200 130" aria-hidden="true">
  <rect x="90" y="58" width="20" height="72" fill="url(#stamp-chrome)"/><path class="line" d="M90 58V130M110 58V130"/>
  <path fill="url(#stamp-knob)" d="M60 40Q57 5 100 4 143 5 140 40 138 58 117 61H83Q62 58 60 40Z"/>
  <path class="shine" d="M70 34Q72 13 99 11 80 18 78 39 74 47 71 41Z"/><path class="line" d="M60 40Q57 5 100 4 143 5 140 40 138 58 117 61H83Q62 58 60 40Z"/>
  <rect x="78" y="59" width="44" height="10" rx="3" fill="url(#stamp-chrome)"/><rect class="line" x="78" y="59" width="44" height="10" rx="3"/>
</svg>`

const body = `<svg viewBox="0 0 200 200" aria-hidden="true">
  <defs>
    <linearGradient id="stamp-chrome"><stop stop-color="#77747e"/><stop offset=".22" stop-color="#f6f4ef"/><stop offset=".45" stop-color="#a7a4ab"/><stop offset=".7" stop-color="#e9e6df"/><stop offset="1" stop-color="#5d5a64"/></linearGradient>
    <linearGradient id="stamp-knob" x2="0" y2="1"><stop class="k1"/><stop class="k2" offset="1"/></linearGradient>
    <linearGradient id="stamp-case" x2="0" y2="1"><stop class="c1"/><stop class="c2" offset=".1"/><stop class="c3" offset=".75"/><stop class="c4" offset="1"/></linearGradient>
    <linearGradient id="stamp-glass" x2=".25" y2="1"><stop class="g1"/><stop class="g2" offset=".5"/><stop class="g3" offset="1"/></linearGradient>
  </defs>
  <path fill="url(#stamp-chrome)" d="M172 62h12q4 0 4 4v26q0 4-4 4h-12z"/><path class="line" d="M172 62h12q4 0 4 4v26q0 4-4 4h-12M172 70h16M172 79h16M172 88h16"/>
  <path fill="url(#stamp-case)" d="M42 12H158Q176 12 176 30V170H24V30Q24 12 42 12Z"/>
  <path class="edge" d="M29 40V30Q29 16.500 42 16.500H158Q171 16.500 171 30V40"/>
  <path class="line" d="M42 12H158Q176 12 176 30V170H24V30Q24 12 42 12Z"/>
  <rect class="pane" x="38" y="34" width="124" height="80" rx="7" fill="url(#stamp-glass)"/>
  <g class="screws"><circle cx="34" cy="24" r="3"/><circle cx="166" cy="24" r="3"/></g>
  <path class="band one" d="M128 126h10l-5 22h-10z"/><path class="band two" d="M141.500 126h10l-5 22h-10z"/><path class="band three" d="M155 126h10l-5 22h-10z"/>
  <text class="print" x="37" y="145">Kassetto</text>
  <rect x="12" y="158" width="176" height="24" rx="6" fill="url(#stamp-case)"/><path class="edge" d="M18 160.500H182"/><rect class="line" x="12" y="158" width="176" height="24" rx="6"/>
  <path fill="#7d1620" d="M22 182H178V190q0 4-4 4H26q-4 0-4-4z"/><path fill="#c9303b" d="M22 182H178V185H22z"/>
</svg>`

const tidy = sign => sign==='.' ? 'dot' : ''
// "text" is the number it prints, "before" the one it still shows from last time.
export function buildStamp(layer, {x,y}, width, text, before = '') {
  const box = document.createElement('div')
  box.className = 'stamper'
  Object.assign(box.style,{left:x+'px',top:y+'px',fontSize:width/20+'px'})
  const signs = [...text], old = [...before.padStart(signs.length,'0')].slice(-signs.length)
  // Every wheel carries the digits it passes on its way, the last wheel the most.
  const strips = signs.map((sign,i) => /\d/.test(sign) && {from:Number(old[i]) || 0,to:Number(sign),turns:Math.floor(i/2)+1})
    .map((wheel,i) => wheel ? Array.from({length:(wheel.to-wheel.from+10)%10+10*wheel.turns+1},(_,n) => (wheel.from+n)%10) : [signs[i]])
  box.innerHTML = `<i class="stamp-cast"></i><i class="stamp-knob">${handle}</i>${body}<span class="stamp-wheels">${
    strips.map((strip,i) => `<span class="${tidy(signs[i])}"><b>${strip.map(sign => `<i>${sign}</i>`).join('')}</b></span>`).join('')}</span>`
  layer.append(box)
  return {
    box, knob:box.querySelector('.stamp-knob'), cast:box.firstChild,
    roll(animate, duration, delay) {
      box.querySelectorAll('.stamp-wheels b').forEach((strip,i) => animate(strip,
        [{transform:'translateY(0)'},{transform:`translateY(${(1/strips[i].length-1)*100}%)`}],
        {duration:duration*(.7+.3*(i+1)/strips.length),delay,easing:'cubic-bezier(.25,.6,.3,1)'}))
    }
  }
}
