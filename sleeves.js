// The still print stays in place. For a few seconds a second print, separated into
// four sheets by artwork/plates.cjs, plays out one small movement above it.
import { asset } from './ui.js'

const duration = 4200
const pct = (x,y) => x/480*100+'% '+y/840*100+'%'

// The pivots and distances use the same 480 × 840 coordinates as the drawings.
// Each pose has a displacement, angle, scale along each axis and an optional opacity.
const move = (x,y,...poses) => ({origin:pct(x,y), frames:[[],...poses,[]].map(
  ([dx=0,dy=0,angle=0,sx=1,sy=sx,opacity=1,slant=0])=>({
    transform:`translate(${dx/480*100}%,${dy/840*100}%) rotate(${angle}deg) skewY(${slant}deg) scale(${sx},${sy})`,
    opacity,easing:'ease-in-out'
  })
)})
const sea = move(240,618,[0,-17,0,1,1.08,1,-2],[0,9,0,1,.97,1,2],[0,-9,0,1,1.04,1,-1])
const gulls = move(120,320,[27,-17,6],[59,-25,2,1,1,0],[-46,12,-6,1,1,0],[-22,6,2])
const glow = move(240,460,[0,0,0,1,1,.25],[0,0,0,1.035,1.035,.95],[0,0,0,.98,.98,.4])
const gust = move(240,490,[0,-10,0,1,1,1,-3],[0,7,0,1,1,1,3],[0,-5,0,1,1,1,-1])
const fall = move(230,455,[-10,27,-4],[-28,66,-10,1,1,0],[22,-56,9,1,1,0],[14,-30,3])
const pulse = move(240,444,[0,0,0,1,.45],[0,0,0,1,1.2],[0,0,0,1,.6],[0,0,0,1,1.08])
const flare = move(219,466,[0,0,0,1,1,.32],[0,0,0,1.16,1.16],[0,0,0,1.02,1.02,.52])
const tick = {
  origin:pct(213,505),
  frames:[0,6,12,18,24,24].map(deg=>({transform:'rotate('+deg+'deg)',easing:'steps(1,end)'}))
}

// Three moving planes in paint order, then the point that catches the light.
// A layer cut off by an edge, like a ribbon, stays anchored to that edge.
export const prints = {
  'straw-hat': [gulls,
    move(230,510,[6,-31,6],[0,7,-4],[-6,-19,3]), sea, [370,328]],
  flag: [move(410,360,[0,0,0,1.01,1.04,1,5],[0,0,0,1.03,.96,1,-4],[0,0,0,1,1.04,1,3]),gust,fall,[108,315]],
  ship: [gulls,move(236,521,[5,-21,6],[-4,12,-3],[3,-12,4]),sea,[333,298]],
  kunai: [move(193,515,[-14,20,-7],[28,-34,5],[-5,6,-2]),gust,fall,[326,299]],
  ramen: [
    move(204,416,[12,-40,6,1,1.12,.8],[-14,-78,-8,1,1.22,0],[7,15,-3,1,.84,0]),
    move(0,395,[0,0,0,1,1,1,-3],[0,0,0,1,1,1,-6],[0,0,0,1,1,1,1]),
    null,[359,623]],
  headband: [move(226,466,[12,-18,4],[-7,6,-4]),gust,fall,[294,354]],
  hollow: [move(220,466,[0,-11,5,1.07],[0,-8,3,1.04],[0,2,-2]),gust,glow,[343,294]],
  zangetsu: [move(0,700,[0,0,-5,1.04],[0,0,2],[0,0,-2]),gust,glow,[382,418]],
  butterfly: [
    move(220,451,[0,-24,-5,.57,1,1,8],[0,-45,4,.98],[0,-33,1,.65,1,1,6],[0,-18,-2,1]),
    move(220,451,[0,-24,-5],[0,-45,4],[0,-33,1],[0,-18,-2]),glow,[374,327]],
  glove: [
    move(108,638,[-6,21,-4],[-11,25,-7],[27,-32,7,1.09],[5,11,-2],[10,-6,2]),
    move(240,461,[0,0,0,1,1,.5],[0,0,0,1,1,.2],[0,0,0,1.13],[0,0,0,1.04]),flare,[389,362]],
  belt: [move(240,493,[0,-15,0,1,1.07,1,4],[0,0,0,1,1,1,-3]),gust,glow,[191,323]],
  boat: [gulls,move(0,543,[0,-19,0,1,1,1,4],[0,13,0,1,1,1,-5],[0,-8,0,1,1,1,2]),sea,[346,612]],
  book: [
    move(220,500,[0,4,0,1,.96],[0,0,-1,1.02],[0,0,1]),
    move(241,579,[0,5,-4,.93],[0,-25,4,1.2],[0,-18,2,1.16]),
    move(216,509,[0,-19,0,1,1.06],[0,9,0,1,.93]),[122,408]],
  stethoscope: [pulse,move(140,540,[0,0,0,.97],[0,0,0,1.05],[0,0,0,.99],[0,0,0,1.035]),glow,[71,502]],
  mansion: [
    move(239,479,[0,0,0,1.07],[0,0,0,1.07]),
    move(190,588,[0,6,0,1.04],[0,-6,0,1]),fall,[245,447]],
  watch: [move(152,304,[0,0,-8],[0,0,6],[0,0,-4],[0,0,2]),tick,null,[382,584]],
  automail: [move(293,657,[0,-12,-6],[0,-21,6,1.045],[0,0,1]),glow,flare,[61,490]],
  flamel: [move(234,486,[0,0,53],[0,0,119]),gust,glow,[400,415]],
  twinfang: [
    move(245,520,[0,0,0,1,1,1,6],[0,0,0,1,1,1,-4]),
    move(153,539,[0,0,9],[0,-16,-7]),gust,[331,322]],
  visor: [move(0,494,[0,-4,0,1.04,1,1,5],[0,-8,0,1,1,1,-3]),gust,glow,[313,353]],
  rabbit: [move(219,465,[0,-27,-12,.74,1],[0,-36,-18,1],[0,6,3,.94,1]),gust,glow,[301,602]],
  goal: [
    move(203,459,[-10,-12,-24,.92],[20,10,19,1.07],[4,-4,7],[10,2,12]),
    move(240,463,[0,-4,0,1,.98],[0,20,0,1.08,1.12],[0,-8,0,1,1],[0,5,0,1,1.04]),flare,[349,530]],
  cleat: [move(0,488,[0,16,0,1,1,1,4],[0,-28,0,1.06,1,1,-5],[0,5]),gust,glow,[372,422]],
  pitch: [move(240,490,[0,0,0,1.06],[0,0,0,1,1,1,-2]),move(199,350,[18,-35,7,.94],[-17,-9,-3,1,.8]),gust,[390,564]],
  ebony: [move(132,562,[10,-14,5],[-9,9,-3],[12,-18,1]),gust,glow,[325,544]],
  piano: [move(0,495,[0,-16,0,1,1,1,-1],[0,5,0,1,1,1,1]),fall,glow,[275,290]],
  relic: [move(221,475,[0,0,26],[0,0,52]),move(303,320,[0,0,0,1,1,1,-5],[0,0,0,1,1,1,4]),glow,[281,453]],
  mixtape: [glow,move(240,500,[0,-16,0,1,1,1,4],[0,9,0,1,1,1,-5]),glow,[354,654]],
  fuji: [move(240,616,[0,-8,0,1,1.08],[0,0,0,1,1.02]),gust,move(0,600,[0,0,0,1,1,1,4],[0,0,0,1,1,1,-3]),[230,365]],
  neon: [move(245,550,[0,-18,0,1,1.07],[0,-12,0,1,1.03]),glow,move(259,562,[0,0,0,1,1.05],[0,0,0,1,.98]),[261,277]]
}

// One decoded image supplies all four planes. Keep the centre of each star on the print.
function front(tape,image,parts) {
  const film = document.createElement('span')
  film.className = 'kt-film'
  film.style.setProperty('--plates',`url("${image.src}")`)
  tape.querySelector('.kt-front .kt-art').after(film)
  const animations = []
  for (let n=0;n<4;n++) {
    const layer = document.createElement('span')
    layer.style.backgroundPosition = n*100/3+'% 0'
    // The hands swing with the watch, but turn about their own centre.
    const parent = parts===prints.watch && n>1 ? film.children[1] : film
    parent.append(layer)
    const motion = parts[n-1]
    if (!motion) continue
    layer.style.transformOrigin = motion.origin
    animations.push(layer.animate(motion.frames,duration))
  }
  const star = document.createElement('i')
  const [x,y] = parts[3]
  star.style.left = x/480*100+'%'
  star.style.top = y/840*100+'%'
  film.append(star)
  animations.push(star.animate([
    {opacity:0,transform:'rotate(-40deg) scale(0)'},
    {opacity:1,transform:'rotate(0deg) scale(1.25)'},
    {opacity:0,transform:'rotate(50deg) scale(0)'}
  ],{delay:duration*.41,duration:1350,easing:'ease-in-out'}))
  animations.push(film.animate([
    {opacity:0},{opacity:1,offset:.06},{opacity:1,offset:.92},{opacity:0}
  ],duration))
  return {animations,film}
}

// Both hubs pull the same length of tape. Round the turn to a whole tooth so the
// motors can stop without changing either the reel sizes or the saved position.
function back(tape) {
  const animations = [...tape.querySelectorAll('.kt-reel')].map(reel=>{
    const radius = Number(reel.style.getPropertyValue('--kt-radius'))
    const degrees = 60*Math.round(7/radius)
    return reel.querySelector('i').animate([{rotate:'0deg'},{rotate:degrees+'deg'}],
      {duration,easing:'cubic-bezier(.27,.04,.45,1)'})
  })
  return {animations}
}

// At rest, just one visible sleeve plays at a time. Hover, focus or turning a
// cassette can bring another one forward without changing how a tap works.
export function livingShelf(board,busy) {
  const tapes = [...board.querySelectorAll('.kt-tape[data-motif]')]
  const visible = new Set()
  const unavailable = new Set()
  const controller = new AbortController()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const options = {signal:controller.signal,passive:true}
  let timer, current, previous
  const allowed = () => !motion.matches && !document.hidden && board.isConnected && !controller.signal.aborted
  function stop() {
    current?.film?.remove()
    current?.animations?.forEach(animation=>animation.cancel())
    current = null
  }
  function queue(delay,tape) {
    clearTimeout(timer)
    timer = null
    if (!allowed() || !visible.size) return
    timer = setTimeout(()=>{
      timer = null
      play(tape)
    },delay)
  }
  function idle() {
    stop()
    // A hover or turn just before the last frame still gets its turn.
    if (!timer) queue(visible.size>1 ? 650 : 3200)
  }
  function select(tape,turning=false) {
    if (!allowed() || (!turning && current?.tape===tape && !timer)) return
    if (current?.film && !current.fading) {
      const film = current.film
      const fade = film.animate([{opacity:getComputedStyle(film).opacity},{opacity:0}],
        {duration:160,easing:'ease-out',fill:'forwards'})
      current.animations.push(fade)
      current.fading = true
    } else if (current && !current.film) stop()
    queue(turning ? 400 : 170,tape)
  }
  const blocked = () => busy() || board.querySelector('.rotating') || document.querySelector('#gear[aria-expanded=true]')
  async function play(target) {
    if (!allowed() || !visible.size) return
    if (blocked()) {
      stop()
      queue(900,target)
      return
    }
    // An uncached cover stays still offline. Its reels can still turn.
    const choices = tapes.filter(t=>visible.has(t) && (t.dataset.flipped==='true' || !unavailable.has(t.dataset.motif)))
    if (!choices.length) return stop()
    const tape = choices.includes(target) ? target : choices[(choices.indexOf(previous)+1)%choices.length]
    stop()
    previous = tape
    const run = current = {tape}
    if (tape.dataset.flipped==='true') {
      Object.assign(run,back(tape))
    } else {
      const motif = tape.dataset.motif
      if (!prints[motif]) return idle()
      const image = new Image()
      image.src = asset('vhs/'+motif+'-layers.webp')
      try { await image.decode() } catch {
        if (run===current) {
          unavailable.add(motif)
          idle()
        }
        return
      }
      if (run!==current) return
      if (!allowed() || blocked()) return idle()
      Object.assign(run,front(tape,image,prints[motif]))
    }
    run.animations.at(-1).onfinish = () => { if (run===current) idle() }
  }
  const observer = new IntersectionObserver(entries=>{
    for (const {target,intersectionRatio} of entries) {
      if (intersectionRatio>=.35) visible.add(target)
      else visible.delete(target)
    }
    if (current && !visible.has(current.tape)) idle()
    else if (!current && !timer && visible.size) queue(2200)
  },{threshold:.35})
  for (const tape of tapes) {
    observer.observe(tape)
    const choose = () => select(tape)
    tape.addEventListener('pointerenter',e=>{ if (e.pointerType==='mouse') choose() },options)
    tape.addEventListener('focus',()=>{ if (tape.matches(':focus-visible')) choose() },options)
    tape.addEventListener('pointerdown',e=>{ if (e.pointerType==='touch') choose() },options)
    tape.addEventListener('turned',()=>select(tape,true),options)
  }
  const reset = () => {
    stop()
    queue(2200)
  }
  window.addEventListener('online',()=>{
    unavailable.clear()
    if (!current && !timer) queue(650)
  },options)
  document.addEventListener('visibilitychange',reset,options)
  motion.addEventListener('change',reset,options)
  return () => {
    controller.abort()
    observer.disconnect()
    clearTimeout(timer)
    stop()
  }
}
