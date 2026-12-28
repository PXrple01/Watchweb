// The bare cassette. It leaves its sleeve before it goes into the recorder, see motion.js.
// The sleeve is a tape from vhs/vhs.js: what peeks out of it is already the end of this cassette.

// Drawn lying on the table, ten units are one cqw of the tape. The paper label folds over the near
// edge. "at" is the middle of a reel, "coil" the share of the tape on it.
const teeth = Array.from({length:6},(_,i) => {
  const [x,y] = [Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)]
  return `M${(x*53).toFixed(1)} ${(y*53).toFixed(1)}L${(x*30).toFixed(1)} ${(y*30).toFixed(1)}`
}).join('')
const reel = (at, coil) => `<g transform="translate(${at} 288)"><rect class="pane" x="-176" y="-176" width="352" height="352" rx="30"/>
    <g clip-path="url(#kt-pane)"><circle class="coil" r="${(coil*196).toFixed(1)}"/><circle class="winding" r="${(coil*196-15).toFixed(1)}"/>
      <circle class="hub" r="64"/><path class="teeth" d="${teeth}"/><path class="glare" d="M-176-176H12L-176 48Z"/></g>
    <rect class="frame" x="-176" y="-176" width="352" height="352" rx="30"/></g>`
const top = coils => `<svg viewBox="0 0 873 1497"><clipPath id="kt-pane"><rect x="-176" y="-176" width="352" height="352" rx="30"/></clipPath>
  <g transform="translate(873 0) rotate(90)">
    <path class="ridge" d="M204 40H1293M204 74H1293M648 180H849M648 396H849"/>${reel(398,coils[0])}${reel(1099,coils[1])}
    <path class="arrow" d="M734 262L764 288L734 314Z"/>
    <path class="paper" d="M204 556q0-20 20-20H1273q20 0 20 20V873H204Z"/>
    <path class="s1" d="M204 575H1293"/><path class="s2" d="M204 601H1293"/><path class="s3" d="M204 627H1293"/>
    <text class="name" x="748" y="764" text-anchor="middle"></text>
    <text x="240" y="842">Kassetto Video</text><text x="1257" y="842" text-anchor="end">Hi-Fi Stereo</text></g></svg>`

const under = `<svg viewBox="0 0 873 1497">${[398,1099].map(y => `<g transform="translate(288 ${y})"><circle class="pane" r="104"/><circle class="hub" r="72"/><path class="teeth" d="${teeth}"/></g>`).join('')}
  <path class="ridge" d="M700 204V1293M734 204V1293M120 648V849M456 648V849"/><path class="screws" d="M80 250h1M80 1247h1M793 250h1M793 1247h1M600 748h1"/></svg>`

// Splits a flying tape into the sleeve and a second copy that is only the cassette. Together both
// look like the tape before.
export function unpack(sleeve) {
  const cassette = sleeve.cloneNode(true), tape = cassette.firstElementChild, body = tape.querySelector('.kt-cassette')
  const [name,number] = [tape.querySelector('.kt-spine strong').textContent,tape.querySelector('.kt-spine').lastChild.textContent.trim()]
  const coils = [...tape.querySelectorAll('.kt-reel')].map(reel => parseFloat(reel.style.getPropertyValue('--kt-radius')) || .6)
  sleeve.querySelector('.kt-cassette').remove()
  tape.classList.add('kt-bare')
  body.parentElement.replaceChildren(body)
  body.insertAdjacentHTML('beforeend',`<span class="kt-shell">${top(coils)}</span><span class="kt-shell kt-under">${under}</span><span class="kt-spine kt-side"></span><span class="kt-base"></span>
    <span class="kt-spine"><span class="kt-sticker"><em>///</em><strong></strong><i>${number}</i></span><u></u></span>`)
  const print = body.querySelector('.name'), title = body.querySelector('strong')
  print.textContent = title.textContent = name
  // Long titles get smaller letters.
  print.setAttribute('font-size',Math.min(128,2050/name.length).toFixed())
  title.style.fontSize = Math.max(3.9,Math.min(12,122/name.length)).toFixed(1)+'cqw'
  return cassette
}
