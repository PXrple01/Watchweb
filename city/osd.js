// The lettering that old recorders wrote into the picture, and the test card that
// television stations sent when the programme was over.
// Every sign is seven rows high. One digit in base 32 holds the five dots of a row.
// The fixed space keeps a number in one line with its word.
export const font = {' ':'0000000','\u00a0':'0000000'}
const signs = `A ehhvhhh B uhhuhhu C ehggghe D uhhhhhu E vgguggv F vgguggg G ehgnhhf H hhhvhhh I e44444e J 72222ic K hikokih L ggggggv
  M hrllhhh N hpljhhh O ehhhhhe P uhhuggg Q ehhhlid R uhhukih S fgge11u T v444444 U hhhhhhe V hhhhha4 W hhhllrh X hha4ahh Y hha4444 Z v1248gv
  Ä hehvhhh Ö hehhhhe Ü h0hhhhe 0 ehjlphe 1 4c4444e 2 eh1248v 3 v2421he 4 26aiv22 5 vgu11he 6 68guhhe 7 v124888 8 ehhehhe 9 ehhf12c
  : 0cc0cc0 - 000v000 . 00000cc ! 4444404 ? eh12404 / 01248g0 + 044v440 ▶ gosusog ◀ 137f731 ‖ rrrrrrr ■ 0vvvvv0 ● 0evvve0`.split(/\s+/)
for (let i=0; i<signs.length; i+=2) font[signs[i]] = signs[i+1]
export const knows = text => [...text.toUpperCase()].every(sign => font[sign])

// The outline of a line of text. One dot is one unit wide.
export function pixels(text) {
  let x = 0, d = ''
  for (const sign of text.toUpperCase()) {
    ;[...(font[sign] ?? font['?'])].forEach((digit,y) => {
      const row = parseInt(digit,32).toString(2).padStart(5,'0')
      for (const dots of row.matchAll(/1+/g)) d += `M${x+dots.index} ${y}h${dots[0].length}v1h-${dots[0].length}z`
    })
    x += 6
  }
  return {d, width:x-1}
}

export function osd(text) {
  const {d,width} = pixels(text)
  return `<svg class="osd" viewBox="0 0 ${width+1} 8" aria-hidden="true"><path class="shade" transform="translate(.25 .25)" d="${d}"/><path d="${d}"/></svg>`
}

const block = (x, y, width, height, color) => `<path fill="${color}" d="M${x} ${y}h${width}v${height}h-${width}z"/>`
const row = (y, height, colors, x = 108, width = 424) => colors.map((color,i) => block(x+i*width/colors.length,y,width/colors.length+.6,height,color)).join('')
const centred = (text, y, scale, color) => {
  const {d,width} = pixels(text)
  return `<path fill="${color}" transform="translate(${320-width*scale/2} ${y}) scale(${scale})" d="${d}"/>`
}
const white = '#f1f1ea', black = '#101014'

// Drawn from scratch. The clock is alive, see keepTime.
export function testcard() {
  const grid = Array.from({length:15},(_,i) => `M${(i+1)*40} 0V480`).join('')+Array.from({length:11},(_,i) => `M0 ${(i+1)*40}H640`).join('')
  const edge = Array.from({length:16},(_,i) => [0,464].map(y => block(i*40,y,40,16,i%2 ? white : black)).join('')).join('')+
    Array.from({length:12},(_,i) => [0,624].map(x => block(x,i*40,16,40,i%2 ? black : white)).join('')).join('')
  const lines = [16,11,8,6,4].map((step,i) => {
    const x = 108+i*84.8
    return `<path stroke="${white}" stroke-width="${step/2}" d="${Array.from({length:Math.floor(84/step)},(_,n) => `M${(x+step*(n+.5)).toFixed(1)} 292v44`).join('')}"/>`
  }).join('')
  return `<svg class="testcard" viewBox="0 0 640 480" aria-hidden="true">
    <defs><clipPath id="tv-disc"><circle cx="320" cy="240" r="210"/></clipPath></defs>
    <path fill="#565a66" d="M0 0h640v480H0z"/><path d="${grid}" stroke="#d6d6cf" stroke-width="2"/>${edge}
    <g clip-path="url(#tv-disc)">
      ${block(100,20,440,66,white)}${block(100,86,440,52,black)}${centred('KASSETTO',95,5,white)}
      ${row(138,82,['#dcd642','#4fd2d3','#4fcb52','#c94fca','#d5413a','#3446cf'])}
      ${row(220,22,Array.from({length:14},(_,i) => i%2 ? white : black))}
      ${row(242,50,['#101014','#3b3b40','#6d6d71','#9c9c9e','#cacac7','#f1f1ea'])}
      ${block(100,292,440,44,black)}${lines}
      ${block(100,336,440,54,'#dd6f2a')}${block(320,336,220,54,'#3569c9')}${block(226,336,188,54,black)}<g class="tv-clock"></g>
      ${block(100,390,440,70,'#dcd642')}${block(268,390,104,70,'#d5413a')}
      <path d="M320 242v50M108 267h424" stroke="${white}" stroke-width="2"/>
    </g>
    <circle cx="320" cy="240" r="210" fill="none" stroke="${white}" stroke-width="5"/>
  </svg>`
}

export function keepTime(card) {
  const clock = card.querySelector('.tv-clock')
  const tick = () => {
    if (!clock.isConnected) return clearInterval(timer)
    clock.innerHTML = centred(new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),349,3.6,white)
  }
  const timer = setInterval(tick,1000)
  tick()
}
