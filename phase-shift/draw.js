// Draws one moment of the game. The ground is plain and comes from style.css, so that only things
// that matter stand out: figures, warnings and shots. Everything solid has a thick black outline.
import { figure } from './figures.js'
import { kinds, marks } from './foes.js'
import { rise } from './game.js'
import { ink } from './ink.js'
import { bar, follow, lostPart, shake } from './life.js'
import { TAU, ahead, angle, clamp, dist } from './math.js'
import { drawStone, placeOf } from './places.js'
import { pose } from './pose.js'
import { props } from './props.js'
import { cream, crumbs, edge, flower, gold, stars, sway } from './reel.js'
import { picture as address } from './view.js'

const face = '#141330', white = '#ffffff', mint = '#5af4e1', dark = '#0b0c1c'
const shade = (c, a) => c.slice(0,7)+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0')
// The colour with k of the black line in it
const mix = (c, k) => '#'+[1,3,5].map(i => Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+parseInt(ink.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')

// Every drawing becomes a small picture once per size. After that it only has to be copied.
const drawings = new Map(), pictures = new Map(), wide = 64, inner = 56 // with its outline, and without
// Large figures have a thicker outline, but not as much thicker as they are larger.
function weight(id) {
  const r = id.startsWith('hero:') ? 16 : kinds[id.replace('scar:','')]?.r ?? 17
  return clamp(1.6+.075*r,2.3,4.4)/(r*2.8/inner)
}
function drawing(id) {
  if (!drawings.has(id)) {
    const image = new Image(480,480), row = {image,ready:false}
    row.loaded = new Promise(done => { image.onload = () => { row.ready = true; done() }; image.onerror = done })
    image.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(figure(id,`-8 -8 ${wide} ${wide}`,weight(id)).replace('<svg ','<svg width="480" height="480" '))
    drawings.set(id,row)
  }
  return drawings.get(id)
}
export const prepare = ids => Promise.all(ids.map(id => drawing(id).loaded))
// tone: a colour that covers the figure for a moment, for example white when it is hit
function picture(id, size, tone = '') {
  size = Math.ceil(size/24)*24
  const key = id+size+tone
  if (pictures.has(key)) return pictures.get(key)
  const from = tone ? picture(id,size) : drawing(id)
  if (!from || !tone && !from.ready) return
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.width = canvas.height = size
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(tone ? from : from.image,0,0,size,size)
  if (tone) {
    pen.globalCompositeOperation = 'source-atop'
    pen.fillStyle = tone
    pen.fillRect(0,0,size,size)
  }
  if (pictures.size>420) pictures.clear()
  pictures.set(key,canvas)
  return canvas
}
// The picture of an item as a round sticker with a thick outline
const stickers = new Map()
function sticker(id) {
  if (stickers.has(id)) return stickers.get(id)
  const canvas = document.createElement('canvas'), art = new Image(), size = canvas.width = canvas.height = 128
  stickers.set(id,canvas)
  art.onload = () => {
    const pen = canvas.getContext('2d'), m = size/2, cut = art.width*.09 // without the frame of the picture
    pen.imageSmoothingQuality = 'high'
    pen.beginPath(); pen.arc(m,m,m-1,0,TAU); pen.fillStyle = ink; pen.fill()
    pen.beginPath(); pen.arc(m,m,m-10,0,TAU); pen.fillStyle = '#f4f1ff'; pen.fill()
    pen.beginPath(); pen.arc(m,m,m-14,0,TAU); pen.clip()
    pen.drawImage(art,cut,cut,art.width-2*cut,art.height-2*cut,14,14,size-28,size-28)
  }
  art.src = address(id)
  return canvas
}
const hitTone = '#ffffffc0', iceTone = '#9fe6ff99', goldTone = '#ffdc94b0'

// A way that is thrown back at both ends
const fold = (x, a, b) => { const w = Math.max(1,b-a), k = ((x-a)%(2*w)+2*w)%(2*w); return a+(k>w ? 2*w-k : k) }

// bare: only the figure, without its life bar
export function draw(c, g, {aim, view = null, scale = 1, zoom = 1, calm = false, own = {}, name = () => '', bare = false} = {}) {
  const {hero} = g, self = 'hero:'+g.kit.id, place = placeOf(g.wave)
  c.clearRect(0,0,g.width,g.height)
  c.save()
  if (view) { c.translate(g.width/2,g.height/2); c.scale(view.k,view.k); c.translate(-view.x,-view.y); scale *= view.k }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'

  const disc = (x, y, r, fill) => { c.beginPath(); c.arc(x,y,Math.max(0,r),0,TAU); c.fillStyle = fill; c.fill() }
  const arc = (x, y, r, col, w = 2, part = 1, from = -Math.PI/2) => { c.beginPath(); c.arc(x,y,Math.max(0,r),from,from+part*TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
  const line = (x, y, tx, ty, col, w) => { c.beginPath(); c.moveTo(x,y); c.lineTo(tx,ty); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
  const shape = (points, fill) => { c.beginPath(); points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath(); c.fillStyle = fill; c.fill() }
  const oval = (x, y, rx, ry, fill) => { c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); c.fillStyle = fill; c.fill() }
  const band = (x, y, tx, ty, r, fill) => { c.lineCap = 'butt'; line(x,y,tx,ty,fill,r*2); c.lineCap = 'round' }
  // The same with the thick black outline of a comic. a: how much of it you see
  const ball = (x, y, r, fill, a = 1) => { disc(x,y,r+2.6,shade(ink,a)); disc(x,y,r,fill) }
  const stick = (x, y, tx, ty, col, w, a = 1) => { line(x,y,tx,ty,shade(ink,a),w+5); line(x,y,tx,ty,col,w) }
  const hoop = (x, y, r, col, w = 2.5, part = 1, from = -Math.PI/2, a = 1) => { arc(x,y,r,shade(ink,a),w+4.6,part,from); arc(x,y,r,col,w,part,from) }
  const solid = (points, fill, a = 1) => { shape(points,shade(ink,a)); c.strokeStyle = shade(ink,a); c.lineWidth = 5.2; c.stroke(); shape(points,fill) }
  const words = (text, x, y, fill, w = 5) => { c.strokeStyle = ink; c.lineWidth = w; c.strokeText(text,x,y); c.fillStyle = fill; c.fillText(text,x,y) }
  // Text that lies on the ground, along the front of an ellipse
  function written(text, x, y, rx, ry, size, col) {
    c.font = `800 ${Math.round(size)}px Manrope,sans-serif`
    const wide = [...text].map(l => c.measureText(l).width+size*.05), step = .02
    let a = Math.PI/2, way = wide.reduce((n, w) => n+w,0)/2
    const speed = a => Math.hypot(rx*Math.sin(a),ry*Math.cos(a))
    for (; way>0 && a<Math.PI; a += step) way -= speed(a)*step // to the left end of the word
    ;[...text].forEach((l, i) => {
      a -= wide[i]/2/speed(a)
      c.save()
      c.translate(x+Math.cos(a)*rx,y+Math.sin(a)*ry)
      c.rotate(Math.atan2(-ry*Math.cos(a),rx*Math.sin(a)))
      words(l,0,0,col)
      c.restore()
      a -= wide[i]/2/speed(a)
    })
  }
  // A jagged line that looks the same for its whole life
  function lightning(x, y, tx, ty, col, w, seed = 1) {
    const n = Math.max(3,Math.round(Math.hypot(tx-x,ty-y)/26)), a = Math.atan2(ty-y,tx-x)+Math.PI/2
    c.beginPath()
    c.moveTo(x,y)
    for (let i = 1; i<n; i++) { const k = Math.sin(seed*97+i*12.9)*9; c.lineTo(x+(tx-x)*i/n+Math.cos(a)*k,y+(ty-y)*i/n+Math.sin(a)*k) }
    c.lineTo(tx,ty)
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke()
  }

  const stamp = (id, x, y, r, a = 1) => { c.globalAlpha = a; c.drawImage(sticker(id),x-r,y-r,r*2,r*2); c.globalAlpha = 1 }
  // A sticker that lies or stands on the field, or floats above it. It grows softly when it comes.
  function token(p, a = Math.min(1,p.left/.35)) {
    const up = p.high ?? 0, age = (p.life ?? 9)-p.left, k = calm || p.of ? 1 : Math.min(1,.4+age/.3), r = (p.r+2)*k
    if (p.string) { c.beginPath(); c.moveTo(hero.x+4,hero.y-hero.r); c.quadraticCurveTo(hero.x+9,p.y+30,p.x,p.y+r-1); c.strokeStyle = ink; c.lineWidth = 2; c.stroke() }
    else oval(p.x,p.y+(p.flat ? 3 : p.r*.8),p.r*.95,p.r*.34,'#07081599')
    if (p.awake) { const y = p.y-up-p.r*.2; disc(p.x,y,r+3.6,ink); disc(p.x,y,r+1.8,'#ffdc94') }
    stamp(p.id,p.x,p.y-up-(p.flat ? 0 : p.r*.2),r,a)
  }
  function chalk(p, a) { // a circle drawn by hand, stroke by stroke
    const done = calm ? 1 : clamp((g.time-p.at)/.5,0,1), n = 40
    for (const [r,w,f] of [[p.r,3,.85],[p.r-7,1.5,.45]]) {
      c.beginPath()
      for (let i = 0; i<=n*done; i++) { const b = i/n*TAU-1.2, k = r+Math.sin(b*3+r)*1.6; c.lineTo(p.x+Math.cos(b)*k,p.y+Math.sin(b)*k) }
      c.strokeStyle = shade('#f4f1ff',f*a)
      c.lineWidth = w
      c.stroke()
    }
  }
  function heart(x, y, col, a = 1) {
    const draw = () => { c.beginPath(); c.moveTo(x,y+9); c.bezierCurveTo(x-15,y-1,x-9,y-12,x,y-5); c.bezierCurveTo(x+9,y-12,x+15,y-1,x,y+9); c.closePath() }
    draw(); c.strokeStyle = shade(ink,a); c.lineWidth = 5.4; c.stroke(); c.fillStyle = col; c.fill()
    disc(x-4,y-4,2.2,shade(white,.75*a))
  }

  const image = (id, x, y, size, flip, tone, alpha = 1) => {
    const px = size*wide/inner*scale, p = picture(id,px,tone) ?? (tone && picture(id,px))
    if (!p) return disc(x,y,size*.36,'#cad5ef')
    size *= wide/inner
    c.globalAlpha = alpha
    if (flip) { c.save(); c.translate(x,y); c.scale(-1,1); c.drawImage(p,-size/2,-size/2,size,size); c.restore() }
    else c.drawImage(p,x-size/2,y-size/2,size,size)
    c.globalAlpha = 1
  }
  const extra = props(c,g,{disc,arc,line,shape,oval,ball,stick,hoop,solid,stamp,image,shade,calm,self})

  // --- On the ground ------------------------------------------------------------------------------

  const since = clamp(g.time-(own.at ?? g.time),0,.1), past = calm ? 1 : since
  own.at = g.time
  // What every life bar remembers about the last hits
  const bars = own.bars ??= new WeakMap()
  const lifeOf = (o, big) => { if (!bars.has(o)) bars.set(o,{}); return follow(bars.get(o),clamp(o.hp/o.max,0,1),since,big) }

  // The life of a boss is a ring on the ground around its feet, with its name along the front. Everything
  // else is drawn over it, so it never hides anything. It empties from the back to the front: what is left
  // always lies where you can see it.
  const tags = own.tags ??= new Map(), k = clamp(.9/zoom,1,1.25)
  for (const o of tags.keys()) if (o.hp<=0 || !g.foes.includes(o)) tags.delete(o)
  for (const o of g.foes) if (o.boss && o.hp>0) {
    const life = lifeOf(o,.045), x = o.x+shake(life,calm), y = o.y+o.r*.9, rx = o.r*1.95, ry = rx*.46, left = life.now, tag = tags.get(o) ?? {see:0}
    tags.set(o,tag)
    const see = o.born>0 ? 0 : o.gone>0 ? .4 : 1
    tag.see = calm ? see : tag.see+(see-tag.see)*Math.min(1,past*5)
    const part = (n, col, w, down = 0) => { c.beginPath(); c.ellipse(x,y+down,rx,ry,0,Math.PI/2-n*Math.PI,Math.PI/2+n*Math.PI); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
    c.globalAlpha = tag.see
    c.lineCap = 'butt'
    part(1,ink,15*k,1)
    part(1,'#43305c',8*k)
    // What a hit has taken, on both sides of what is left. A strong one makes it wider for a moment.
    const pop = life.strong && !calm ? clamp((life.flash-.4)/.6,0,1)*5*k : 0, piece = (to, col, w) => { for (const s of [-1,1]) { c.beginPath(); c.ellipse(x,y,rx,ry,0,Math.PI/2+s*left*Math.PI,Math.PI/2+s*to*Math.PI,s<0); c.strokeStyle = col; c.lineWidth = w; c.stroke() } }
    if (pop) piece(life.old,ink,15*k+pop)
    lostPart(life,calm,(share, fill) => piece(share,fill,8*k+pop))
    const two = o.phase===2
    part(left,two ? '#b8691f' : '#c93a52',8*k)
    part(left,two ? '#ffb347' : '#ff5f74',5.5*k,-1)
    if (!o.phase) for (const s of [-1,1]) line(x+s*(rx-5*k),y,x+s*(rx+5*k),y,ink,3) // here its second phase starts
    if (o.shield>0) part(clamp(o.shield/(o.max*.6),0,1),'#eef6ff',3*k,-1)
    c.lineCap = 'round'
    c.globalAlpha = 1
  }
  for (const [o,tag] of tags) { // the names last, so that no other ring crosses them
    c.globalAlpha = tag.see
    written(name(o),o.x,o.y+o.r*.9,o.r*1.95+16*k,o.r*.897+17*k,15*k,o.nemesis ? '#ff9daa' : '#f1ecff')
    c.globalAlpha = 1
  }

  for (const p of g.pools) {
    const a = Math.min(1,p.left/.6,(p.end-p.left)/.2)
    disc(p.x,p.y,p.r,shade(p.c,.17*a))
    arc(p.x,p.y,p.r-1,shade(p.c,.42*a),1.5)
    if (p.look==='web') for (let i = 0; i<4; i++) line(p.x-Math.cos(i*.785)*p.r,p.y-Math.sin(i*.785)*p.r,p.x+Math.cos(i*.785)*p.r,p.y+Math.sin(i*.785)*p.r,shade(p.c,.4*a),1)
  }
  for (const [b,on] of g.on) {
    const field = on.aura?.(g,b)
    if (field) { disc(hero.x,hero.y,field.r,shade(field.c,field.faint ? .03 : .07)); arc(hero.x,hero.y,field.r,shade(field.c,field.faint ? .16 : .3),1.5) }
  }
  if (g.lean) arc(g.lean.x,g.lean.y,g.lean.r+9,shade('#8ff5b0',.5),2.5) // the rock that you lean on
  for (const p of g.pets) {
    const a = Math.min(1,p.left/.4)
    extra.ground[p.kind]?.(p,a)
    if (p.kind==='slow') { disc(p.x,p.y,p.r,shade('#d9b8ff',.12*a)); arc(p.x,p.y,p.r,shade('#d9b8ff',.7*a),2); line(p.x,p.y,p.x+Math.cos(p.left*1.5)*p.r*.6,p.y+Math.sin(p.left*1.5)*p.r*.6,shade('#d9b8ff',.6*a),2) }
    if (p.kind==='mist') { disc(p.x,p.y,p.r,shade(p.c,.15*a)); arc(p.x,p.y,p.r-1,shade(p.c,.55*a),2) }
    if (p.kind==='seal') { disc(p.x,p.y,p.r,shade(p.c,.13*a)); arc(p.x,p.y,p.r,shade(p.c,.9*a),3); arc(p.x,p.y,p.r*.72,shade(p.c,.5*a),1.5); for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU+p.left*.5,p.r*.72), k = ahead(p,(i+2)/6*TAU+p.left*.5,p.r*.72); line(q.x,q.y,k.x,k.y,shade(p.c,.45*a),1.5) } }
    if (p.kind==='rune') { disc(p.x,p.y,p.r*.62,shade(p.c,.12*a)); arc(p.x,p.y,p.r*.62,shade(p.c,.8*a),2); shape([0,1,2].map(i => { const q = ahead(p,i/3*TAU+p.left*.8,p.r*.4); return [q.x,q.y] }),shade(p.c,.55*a)) }
    if (p.kind==='counter') line(hero.x,hero.y,p.x,p.y,shade('#eceeff',.17),3)
    if (p.kind==='thing' && p.flat) token(p,a)
    if (p.kind==='chalk') chalk(p,a)
    if (p.kind==='hand') { // the hand of a clock
      const q = ahead(p,p.a,p.r), n = ahead(p,p.a+Math.PI,16)
      arc(p.x,p.y,p.r,shade('#ffdc94',.13),1.5)
      stick(n.x,n.y,q.x,q.y,shade('#ffdc94',.9),3.5)
      ball(q.x,q.y,5,'#fff3d6')
    }
    if (p.kind==='arm') {
      const grow = Math.min(1,(p.life-p.left)/.35,p.left/.35), hit = clamp(1-(g.time-p.hit)/.3,0,1), sway = calm ? 0 : Math.sin(g.time*2.6+p.x)*9
      const to = p.to && hit ? p.to : {x:p.x+sway,y:p.y-52}, k = p.to && hit ? .55+.45*Math.sin(hit*Math.PI) : 1, tip = {x:p.x+(to.x-p.x)*k*grow,y:p.y+(to.y-p.y)*k*grow}, bend = {x:(p.x+tip.x)/2-sway*1.6,y:Math.min(p.y,tip.y)-26*grow}
      oval(p.x,p.y+3,15,6,'#07081599')
      for (const [col,w] of [[ink,17],['#4fa3a5',12]]) { c.beginPath(); c.moveTo(p.x,p.y); c.quadraticCurveTo(bend.x,bend.y,tip.x,tip.y); c.strokeStyle = col; c.lineWidth = w*grow; c.stroke() }
      for (const s of [.35,.6,.85]) { const u = 1-s, x = u*u*p.x+2*u*s*bend.x+s*s*tip.x, y = u*u*p.y+2*u*s*bend.y+s*s*tip.y; disc(x,y,2.6*grow,'#bdf0e6') }
      ball(tip.x,tip.y,5.5*grow,'#7fd0c9')
    }
    if (p.kind==='trail') { line(p.x,p.y,p.tx,p.ty,shade(p.c,.16*a),p.r*2); line(p.x,p.y,p.tx,p.ty,shade(p.c,.5*a),3) }
    if (p.kind==='hole') { disc(p.x,p.y,p.r,shade('#7a4fd0',.2*a)); for (let i = 1; i<4; i++) arc(p.x,p.y,p.r*((i/3+p.left*.8)%1),shade('#d6b8ff',.5*a),2); hoop(p.x,p.y,24*a,'#d6b8ff',2.5); disc(p.x,p.y,23*a,ink) }
    if (p.kind==='trap') { hoop(p.x,p.y,13,'#ffdc94',3.5); for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU,12), k = ahead(p,i/6*TAU,5); line(q.x,q.y,k.x,k.y,'#ffdc94',2) } }
    if (p.kind==='wall') { line(p.x,p.y,p.tx,p.ty,shade('#bfe9ff',.25*a),18); stick(p.x,p.y,p.tx,p.ty,shade('#eafcff',.95*a),5,a) }
  }
  for (const m of g.mines) {
    const a = m.arm>0 ? .5 : 1
    hoop(m.x,m.y,m.r,shade(m.c,a),3)
    disc(m.x,m.y,m.r-1,dark)
    disc(m.x,m.y,4,shade(m.c,a))
  }

  for (const p of g.gems) { // cores, hearts and items that lie around
    const a = Math.min(1,p.left/.6), y = p.y-3+(calm ? 0 : Math.sin(p.left*2.4)*2)
    oval(p.x,p.y+11,8,3,'#07081599')
    if (p.kind==='item') { stamp(p.id,p.x,y-6,17); continue }
    if (p.kind==='heart') { heart(p.x,y,shade('#ff6f8b',a),a); if (p.left<3) arc(p.x,p.y,16,shade('#ff9daa',.7),2,p.left/3); continue }
    solid([[p.x,y-11],[p.x+8,y],[p.x,y+11],[p.x-8,y]],shade('#c6a9ff',a),a)
    shape([[p.x,y-11],[p.x,y+11],[p.x-8,y]],shade('#efe4ff',a))
    if (p.left<3) arc(p.x,p.y,16,shade('#c6a9ff',.7),2,p.left/3)
  }
  // How far your attacks go, only while you hold the key for the attack move. It comes and goes softly.
  own.see = clamp((own.see ?? 0)+(own.aims || g.time<own.glow ? past*9 : -past*3),0,1)
  own.reach = calm ? g.v.range : (own.reach ?? g.reach)+(g.v.range-(own.reach ?? g.reach))*Math.min(1,past*8)
  if (own.see>0) { disc(hero.x,hero.y,own.reach,shade(mint,.03*own.see)); arc(hero.x,hero.y,own.reach,shade(mint,.45*own.see),1.5) }
  if (g.rule?.at) { const p = g.rule.at; disc(p.x,p.y,p.r,shade('#8ff5b0',.12)); arc(p.x,p.y,p.r,'#8ff5b0',2.5,clamp((g.rule.left ?? 7)/7,0,1)) }
  if (g.zone) { // outside of this circle you lose life
    const z = g.zone
    c.beginPath(); c.rect(0,0,g.width,g.height); c.arc(z.x,z.y,z.r,0,TAU,true); c.fillStyle = '#ff4d6426'; c.fill()
    arc(z.x,z.y,z.r,'#ff8f9c',2.5)
  }

  // Where a gaze does not reach: the shadow of the rocks
  function gaze(w, hit) {
    const t = 1-w.left/w.end
    c.fillStyle = shade(w.c,hit ? .5*w.left/w.end : .1+.16*t)
    c.fillRect(0,0,g.width,g.height)
    if (hit) return
    for (const k of g.rocks) {
      const a = angle(w,k), d = dist(w,k), s = Math.asin(Math.min(.98,k.r*.95/d)), near = Math.sqrt(Math.max(1,d*d-k.r*k.r))
      const p = [ahead(w,a-s,near),ahead(w,a+s,near),ahead(w,a+s,1600),ahead(w,a-s,1600)].map(q => [q.x,q.y])
      shape(p,place.edge)
      shape(p,shade(mint,.2))
      line(...p[0],...p[3],shade(mint,.8),2)
      line(...p[1],...p[2],shade(mint,.8),2)
    }
    arc(w.x,w.y,60,w.c,5,t)
  }
  // Every warning is a soft area that fills up. When it is full, it strikes.
  function zone(w, hit) {
    const kind = w.shape ?? w.kind, t = 1-w.left/w.end, col = w.c, a = hit ? w.left/w.end : 1
    if (kind==='gaze') return gaze(w,hit)
    if (kind==='line') {
      if (w.look==='aim' && !hit) { line(w.x,w.y,w.tx,w.ty,shade(col,.35+.5*t),1.5+1.5*t); arc(w.tx,w.ty,8,col,2); return }
      for (const s of w.more ? [w,w.more] : [w]) {
        const n = Math.atan2(s.ty-s.y,s.tx-s.x)+Math.PI/2, x = Math.cos(n)*w.r, y = Math.sin(n)*w.r
        band(s.x,s.y,s.tx,s.ty,w.r,shade(col,hit ? .75*a : .14))
        band(s.x,s.y,s.tx,s.ty,w.r*(hit ? .4*a : t),hit ? shade(white,a) : shade(col,.2))
        if (!hit) for (const k of [-1,1]) line(s.x+x*k,s.y+y*k,s.tx+x*k,s.ty+y*k,shade(col,.75),2)
      }
    } else if (kind==='fan') {
      for (let i = 0; i<w.n; i++) { const b = w.a+(i-(w.n-1)/2)*w.step, q = ahead(w,b,w.r*(.35+.65*t)); line(w.x,w.y,q.x,q.y,shade(col,.55),2) }
    } else if (kind==='cone') {
      c.beginPath()
      c.moveTo(w.x,w.y)
      c.arc(w.x,w.y,w.r,w.a-w.wide,w.a+w.wide)
      c.closePath()
      c.fillStyle = shade(col,hit ? .6*a : .14)
      c.fill()
      c.strokeStyle = shade(hit ? white : col,hit ? a : .75)
      c.lineWidth = 2
      c.stroke()
      if (!hit) { c.beginPath(); c.moveTo(w.x,w.y); c.arc(w.x,w.y,w.r*t,w.a-w.wide,w.a+w.wide); c.closePath(); c.fillStyle = shade(col,.2); c.fill() }
    } else if (kind==='half') { // everything on one side of a cut through the field
      const x = Math.cos(w.a), y = Math.sin(w.a), far = Math.max(...[[0,0],[g.width,0],[0,g.height],[g.width,g.height]].map(([u,v]) => (u-w.x)*x+(v-w.y)*y))
      const p = ahead(w,w.a+TAU/4,1600), q = ahead(w,w.a-TAU/4,1600), side = d => [[p.x,p.y],[q.x,q.y],[q.x+x*d,q.y+y*d],[p.x+x*d,p.y+y*d]]
      shape(side(far),shade(col,hit ? .34*a : .1))
      if (!hit) shape(side(far*t),shade(col,.13))
      stick(p.x,p.y,q.x,q.y,shade(hit ? white : col,a),hit ? 4 : 2.5,a)
    } else if (kind==='bolt') { // lightning that comes down on a place
      lightning(w.tx-14,w.ty-150,w.tx,w.ty,shade(col,a),4*a+1,w.x)
      disc(w.tx,w.ty,w.r*(1.1-.3*a),shade(col,.3*a))
      arc(w.tx,w.ty,w.r,shade(white,a),2)
    } else {
      disc(w.tx,w.ty,w.r,shade(col,hit ? .55*a : .14))
      if (!hit) disc(w.tx,w.ty,w.r*t,shade(col,.2))
      arc(w.tx,w.ty,w.r-1,hit ? shade(white,a) : shade(col,.75),hit ? 3 : 2)
      if (hit && w.look==='bolt') lightning(w.tx-14,w.ty-150,w.tx,w.ty,shade(white,a),3,w.tx)
      if (!hit && w.lob) { const h = (1-t)*150; disc(w.tx-(1-t)*(w.tx-w.x)*.5,w.ty-h-8,6,col) } // the thing that is falling down
    }
  }
  for (const w of g.warns) zone(w)
  for (const f of g.fx) if (f.kind==='strike') zone(f,true)

  for (const r of g.rings) {
    const gap = r.gap!==undefined ? r.wide : 0, from = gap ? r.gap+gap/2 : 0
    arc(r.x,r.y,r.r,shade(r.c,.28),r.w*2,(TAU-gap)/TAU,from)
    hoop(r.x,r.y,r.r,r.c,4,(TAU-gap)/TAU,from)
    if (gap) for (const s of [-1,1]) { const q = ahead(r,r.gap+s*gap/2,r.r); ball(q.x,q.y,5,mint) }
  }
  if (g.goal) hoop(g.goal.x,g.goal.y,4.5,mint,2.2)

  // --- Everyone who stands on it --------------------------------------------------------------------

  // A beam: black outside, then its colour, white in the middle
  const hot = (x, y, tx, ty, col, r) => { line(x,y,tx,ty,ink,r*2+5); line(x,y,tx,ty,col,r*2); line(x,y,tx,ty,white,r*.7) }
  for (const o of g.foes) { // lines between them
    for (const x of o.links ?? []) if (x.hp>0) stick(o.x,o.y-(o.boss ? 20 : 8),x.x,x.y-8,o.c,o.boss ? 1.5 : 2.5,.7)
    if (o.laser && o.mate) o.laser>1 ? hot(o.x,o.y,o.mate.x,o.mate.y,o.c,6.5) : line(o.x,o.y,o.mate.x,o.mate.y,shade(o.c,.5),1.5)
    for (const l of o.beams ?? []) {
      const s = l.from ?? o
      l.hot ? hot(s.x,s.y,l.x,l.y,o.c,l.r) : line(s.x,s.y,l.x,l.y,shade(o.c,.5),1.5)
      if (l.from) ball(s.x,s.y,5,mint) // here you can go through
    }
  }

  function foe(o) {
    if (o.away) return
    const born = o.born>0 ? clamp(1-o.born/.5,.15,1) : 1, up = (o.air || 0)+(o.fly ? o.high ? 34 : 16 : 0)
    const size = o.r*2.8*(o.id==='swarm' || o.id==='imp' ? 1.15 : 1), y = o.y-size*.1-up
    oval(o.x,o.y+o.r*.92,o.r*(up ? .7 : .95),o.r*.3,'#07081599')
    extra.under(o)
    if (o.elite) { c.beginPath(); c.ellipse(o.x,o.y+o.r*.9,o.r*1.25,o.r*.45,0,0,TAU); c.strokeStyle = marks[o.elite].c; c.lineWidth = 2.5; c.stroke() }
    if (g.focus===o) { c.beginPath(); c.ellipse(o.x,o.y+o.r*.9,o.r*1.45,o.r*.56,0,0,TAU); c.strokeStyle = white; c.lineWidth = 2; c.stroke() }
    if (o.gone>0) { if (o.kind.boss || o.id==='digger') arc(o.x,o.y,o.r*.8,shade(o.c,.5),2); return }
    const tone = o.hit>0 ? hitTone : o.stun>0 || o.slowLeft>0 && o.slow>.33 ? iceTone : ''
    if (o.phase===2 && !up) { // it glows for the rest of the fight
      const flare = clamp(1-(g.time-o.flare)/1.1,0,1), beat = calm ? .5 : .5+.5*Math.sin(g.time*2.2)
      oval(o.x,o.y+o.r*.9,o.r*(1.5+flare*1.6),o.r*(.68+flare*.7),shade('#ffb347',.12+.08*beat+.2*flare))
    }
    const self = (o.nemesis ? 'scar:' : '')+o.id
    if (o.reel) { // off balance: it sways on its feet, and stars go around its head
      const {lean,tall,wide} = sway(o.reel,calm), side = Math.cos(o.reel.a), foot = size*.36
      const around = front => { for (const {a,k} of stars(o.reel,calm)) if (Math.sin(a)>0===front) solid(edge(o.x+Math.cos(a)*size*.46,y-size*.2+Math.sin(a)*size*.1,(3.6+o.r*.13)*k,5,.24,Math.cos(a)*.5),gold,k) }
      around(false)
      c.save()
      c.translate(o.x,y+foot)
      c.rotate(lean*(side<0 ? -1 : 1)*Math.max(.6,Math.abs(side)))
      c.scale(wide,tall)
      image(self,0,-foot,size,hero.x<o.x,tone)
      c.restore()
      around(true)
    } else image(self,o.x,y,size,hero.x<o.x,tone,o.decoy ? .5 : born)
    for (const q of o.parts ?? []) { // its reflection
      oval(q.x,q.y+o.r*.92,o.r*.7,o.r*.3,'#07081566')
      image(o.id,q.x,q.y-size*.1-up,size,hero.x<q.x,tone,.5*born)
    }
    if (o.id==='shield' || o.id==='beetle') { // the side that is protected
      const wide = o.id==='shield' ? 1.1 : 1.25
      hoop(o.x,o.y,o.r+9,g.time-(o.clang ?? -9)<.12 ? white : o.c,4,wide/Math.PI,o.face-wide)
    }
    if (o.spin>0) for (let i = 0; i<2; i++) { const q = ahead(o,o.age*7+i*Math.PI,o.r+16); hoop(q.x,q.y,7,'#ffd68a',4,.5,o.age*7) }
    if (o.burnLeft>0) for (let i = 0; i<3; i++) ball(o.x+(i-1)*o.r*.6,y+size*.3-(o.age*1.7+i*.33)%1*13,2.6,'#ffb36b')
    if (o.stone>g.time) hoop(o.x,o.y,o.r*1.35,'#d8d6ea',3,(o.stone-g.time)/2,-Math.PI/2)
    extra.marks(o,y)
    if (o.boss) return
    const w = clamp(o.r*2.1,22,60), by = Math.max(10,y-size/2-8), life = lifeOf(o,.34)
    if (born<1 || o.decoy) return
    bar(c,life,{x:o.x,y:by,w,h:5,hp:o.hp,max:o.max,guard:Math.max(0,o.shield || 0),col:o.elite ? '#ffb45c' : '#ff5f74',calm})
    if (o.carry) stamp(o.carry,o.x,Math.max(16,by-20),13) // it carries something for you
    for (let i = 0; i<o.level-1; i++) { disc(o.x-w/2+3+i*8,by-6.5,4,ink); disc(o.x-w/2+3+i*8,by-6.5,2.5,'#ffdc94') }
  }

  // A combo is a thread of light: its items glow around you, joined by a line
  function glow() {
    if (!g.pairs?.length) return
    const n = Math.min(3,g.pairs.length), r = hero.r*2.5, turn = calm ? 0 : g.time*.5
    c.beginPath(); c.ellipse(hero.x,hero.y+hero.r*.95,r,r*.42,0,0,TAU); c.fillStyle = shade('#ffdc94',.06+.03*n); c.fill()
    c.beginPath(); c.ellipse(hero.x,hero.y+hero.r*.95,r,r*.42,0,0,TAU); c.strokeStyle = shade('#ffdc94',.34); c.lineWidth = 1.5; c.stroke()
    const dots = Array.from({length:n*2},(_, i) => [hero.x+Math.cos(turn+i/n*Math.PI)*r,hero.y+hero.r*.95+Math.sin(turn+i/n*Math.PI)*r*.42])
    for (const [x,y] of dots) disc(x,y,2.4,'#ffe9b8')
  }
  function me() {
    glow()
    const size = hero.r*4.1, gone = hero.gone>0
    oval(hero.x,hero.y+hero.r*1.1,hero.r*1.25,hero.r*.42,'#07081599')
    for (const [b] of g.on) if (b.id==='kreisklingen' && b.r) for (let i = 0; i<3; i++) { const a = b.a+i*TAU/3, q = ahead(hero,a,b.r); hoop(q.x,q.y,11,'#eef2ff',4,.45,a+.4) }
    if (g.pets.some(p => p.kind==='rug')) extra.rug()
    image(self,hero.x,hero.y-hero.r*.9,size,pose(g).left,gone ? goldTone : hero.stun>0 ? iceTone : '')
    if (gone) hoop(hero.x,hero.y-hero.r*.5,hero.r*2.3,'#ffdc94',2.5,clamp(hero.gone/2,0,1))
    if (hero.guard>0) hoop(hero.x,hero.y-hero.r*.6,hero.r*2.35,'#d9ecff',2.5)
    else if (hero.safe>.04 && !calm) arc(hero.x,hero.y-hero.r*.6,hero.r*2.2,shade('#ff8f9c',.8),2)
    if (g.on.some(([b,on]) => on.ready?.(b))) arc(hero.x,hero.y-hero.r*.6,hero.r*2.75,'#bfe9ff66',1.5)
    if (bare) return
    const w = 62+hero.r, h = 8, y = Math.max(8,hero.y-size*.72-11), life = lifeOf(hero,.15), x = hero.x+8+shake(life,calm)
    // your level, left of the bar
    c.fillStyle = c.strokeStyle = ink
    c.lineWidth = 3
    c.strokeRect(x-w/2-17.5,y-2,15,h+4)
    c.fillRect(x-w/2-17.5,y-2,15,h+4)
    bar(c,life,{x:hero.x+8,y,w,h,hp:hero.hp,max:hero.max,guard:hero.guard,col:hero.hp<hero.max*.3 ? '#ff6f80' : mint,line:3,marks:true,calm})
    c.font = '800 12px Manrope,sans-serif'
    c.textAlign = 'center'
    c.fillStyle = '#ffdc94'
    c.fillText(hero.level,x-w/2-10,y+h/2+.8)
    if (hero.slowLeft>0) { c.fillStyle = ink; c.fillRect(x-w/2-3,y+h+2,w+6,5); c.fillStyle = '#9deeff'; c.fillRect(x-w/2,y+h+3,w*clamp(hero.slowLeft/1.6,0,1),2) }
  }
  // An enemy on strings that fights for you
  function puppet(p) {
    const up = calm ? 0 : Math.abs(Math.sin(g.time*7))*3, y = p.y-p.r*.28-up, top = y-p.r*1.4-34, lean = clamp(1-(g.time-(p.hit ?? -9))/.2,0,1)*8, x = p.x+Math.cos(p.a ?? 0)*lean
    oval(p.x,p.y+p.r*.92,p.r*.95,p.r*.3,'#07081599')
    for (const s of [-1,0,1]) line(x+s*p.r*.8,y-p.r*(s ? .1 : 1),x+s*11,top,'#ffdc94b0',1.5)
    image(p.id,x,y,p.r*2.8,Math.cos(p.a ?? 0)<0,goldTone,Math.min(1,p.left/.3))
    stick(x-14,top,x+14,top,'#e8b659',4)
    stick(x,top-7,x,top+7,'#e8b659',4)
  }
  const all = [...g.rocks.map(k => [k.y,() => drawStone(c,k,place)]),...g.foes.filter(o => o.hp>0).map(o => [o.y+(o.fly ? 400 : 0),() => foe(o)]),[hero.y+(hero.fly ? 46 : 0),me]]
  for (const p of g.pets) if (p.kind==='thing' && !p.flat && !p.high) all.push([p.y,() => token(p)])
  for (const p of g.pets) if (p.kind==='puppet') all.push([p.y,() => puppet(p)])
  for (const p of g.pets) if (extra.stand[p.kind]) all.push([p.y,() => extra.stand[p.kind](p)])
  for (const p of g.pets) if (p.kind==='double') all.push([p.y,() => { oval(p.x,p.y+12,13,5,'#07081599'); image(self,p.x,p.y-10,45,false,'',.6); arc(p.x,p.y-6,26,'#eafffb88',1.5) }])
  for (const [,show] of all.sort((a, b) => a[0]-b[0])) show()
  for (const p of g.pets) {
    extra.above[p.kind]?.(p)
    if (p.kind==='stop') { c.fillStyle = shade('#8f7fe0',.13); c.fillRect(0,0,g.width,g.height) }
    if (p.kind==='fort') { hoop(hero.x,hero.y-hero.r*.6,hero.r*3,'#ffd68a',3); arc(hero.x,hero.y-hero.r*.6,hero.r*3.4+2,shade('#ffd68a',.35),6) }
    if (p.kind==='fury') hoop(hero.x,hero.y-hero.r*.6,hero.r*2.9,mint,2.5,p.left/4)
    if (p.kind==='gun') { oval(p.x,p.y+10,13,5,'#07081599'); for (const s of [-1,0,1]) stick(p.x,p.y,p.x+s*9,p.y+10,'#a08cd8',3); const q = ahead(p,p.a ?? 0,16); stick(p.x,p.y-3,q.x,q.y-3,'#ffdc94',6); ball(p.x,p.y-3,7,'#efe4ff') }
    if (p.kind==='storm') for (let i = 0; i<5; i++) { const b = -p.left*7+i*TAU/5; for (const r of [.55,1]) { const q = ahead(p,b+r,p.r*r-8); hoop(q.x,q.y,13,'#eef2ff',3.5,.4,b+r+.6) } }
    if (p.kind==='thing' && p.high) token(p)
    if (p.kind==='firefly') { disc(p.x,p.y,13,'#ffe89a26'); ball(p.x,p.y,4.5,'#ffe89a'); const q = ahead(p,p.a-TAU/4,8), f = calm ? 1 : Math.sin(g.time*34); for (const s of [-1,1]) line(p.x,p.y-2,p.x+s*(5+f),p.y-8,'#f4f1ff',2.2); disc(q.x,q.y,2.6,ink) }
    if (p.kind==='spikes') p.k.forEach((t, i) => {
      if (t>0) return
      const b = p.a+i*TAU/3, m = ahead(p,b,p.r), k = calm ? 1 : clamp(-t/.25,.2,1)
      solid([0,2.45,-2.45].map((s, i) => { const q = ahead(m,b+s,(i ? 8 : 15)*k); return [q.x,q.y] }),'#ffdc94')
    })
    if (p.kind==='counter') { oval(p.x,p.y+12,13,5,'#07081599'); image(self,p.x,p.y-10,45,Math.cos(hero.look ?? 0)>0,'',.5) }
    if (p.kind==='mirror') { oval(p.x,p.y+12,13,5,'#07081599'); image(self,p.x,p.y-10,45,Math.cos(p.a ?? 0)<0,'',.55) }
    if (p.kind==='queen') {
      oval(p.x,p.y+20,26,9,'#07081599')
      for (const s of [-1,1]) for (let i = 0; i<3; i++) { const b = p.a+s*(1+i*.55), q = ahead(p,b,16), k = ahead(p,b+s*.25,31); stick(q.x,q.y,k.x,k.y,'#8a63dc',4) }
      const back = ahead(p,p.a,-9), head = ahead(p,p.a,17)
      ball(back.x,back.y,19,'#7d55d0'); disc(back.x-4,back.y-5,11,'#a582ec'); ball(head.x,head.y,10,'#d9c6ff')
      for (const s of [-1,1]) { const e = ahead(head,p.a+s*.6,6); disc(e.x,e.y,2.4,face); const f = ahead(head,p.a+s*.35,12), k = ahead(head,p.a+s*.35,21); stick(f.x,f.y,k.x,k.y,'#ffdc94',2.5) }
    }
  }
  for (const p of g.pets) if (p.kind==='bug') {
    const k = p.big ?? 1
    if (p.shell) hoop(p.x,p.y,10*k,'#d9ecff',1.5)
    const nose = {x:p.x+Math.cos(p.a)*4*k,y:p.y+Math.sin(p.a)*4*k}
    disc(nose.x,nose.y,3*k+2.2,ink)
    ball(p.x,p.y,5.5*k,p.c ?? '#b78bff')
    disc(nose.x,nose.y,3*k,'#efe4ff')
    if (p.queen) for (const s of [-1,1]) { const q = ahead(p,p.a+s*.5,8*k); line(p.x+Math.cos(p.a)*4*k,p.y+Math.sin(p.a)*4*k,q.x,q.y,'#ffdc94',2) }
  }

  // --- In the air -----------------------------------------------------------------------------------

  for (const b of g.bolts) {
    const a = b.q ? Math.atan2(b.vy,b.vx) : angle(b,b.o), k = b.q ? b.speed*.05 : 17, q = ahead(b,a,-k)
    if (extra.flying[b.look]) { extra.flying[b.look](b,a); continue }
    if (b.look==='marble') { ball(b.x,b.y,b.r,b.c); const r = b.way/b.r; oval(b.x+Math.cos(r)*b.r*.3,b.y+Math.sin(r)*b.r*.3,b.r*.5,b.r*.28,'#2f6fc4'); disc(b.x-b.r*.3,b.y-b.r*.35,b.r*.26,white); continue }
    if (b.look==='plane') { const n = ahead(b,a,13), l = ahead(b,a+2.5,11), r = ahead(b,a-2.5,11), m = ahead(b,a,-5); solid([[n.x,n.y],[l.x,l.y],[m.x,m.y],[r.x,r.y]],b.c); line(n.x,n.y,m.x,m.y,'#a9a4d6',1.6); continue }
    if (b.look==='spike') { solid([0,2.5,-2.5].map((s, i) => { const q = ahead(b,a+s,i ? 9 : 15); return [q.x,q.y] }),b.c); continue }
    if (b.look==='wave') { // a wide front that rolls ahead
      for (const [d,w,f] of [[-24,6,.14],[-12,8,.3],[0,5.5,1]]) { const m = ahead(b,a,d-b.r*1.1), from = a-.12*TAU; d ? arc(m.x,m.y,b.r*1.45,shade(b.c,f),w,.24,from) : hoop(m.x,m.y,b.r*1.45,white,w,.24,from) }
      continue
    }
    line(b.x,b.y,q.x,q.y,ink,b.r*(b.q ? 1.2 : 1)+4.4)
    disc(b.x,b.y,b.r+2.6,ink)
    line(b.x,b.y,q.x,q.y,mix(b.c,.4),b.r*(b.q ? 1.2 : 1))
    disc(b.x,b.y,b.r,b.c)
    if (b.q) disc(b.x,b.y,b.r*.5,white)
  }
  for (const b of g.shots) {
    if (b.look==='boomerang') { hoop(b.x,b.y,b.r*.8,b.c,5,.5,b.time*11); continue }
    if (b.look==='spike') { const a = Math.atan2(b.vy,b.vx); solid([a,a+2.4,a-2.4].map((s, i) => { const q = ahead(b,s,b.r*(i ? 1.2 : 2)); return [q.x,q.y] }),b.c); disc(b.x,b.y,b.r*.4,'#fff3d6'); continue }
    ball(b.x,b.y,b.r,b.look==='boulder' ? '#a38a70' : b.c)
    disc(b.x-b.r*.25,b.y-b.r*.25,b.r*.42,b.look==='boulder' ? '#d6bd9c' : '#ffffffd9')
  }

  for (const f of g.fx) {
    const t = clamp(f.left/f.end,0,1)
    if (f.kind==='strike') continue
    if (extra.effects[f.kind]) { extra.effects[f.kind](f,t); continue }
    if (f.kind==='flung') { // it flies off, bounces off the edge, comes to rest and is gone
      const s = 1-t, way = f.far*(1-(1-s)**2.4), x = fold(f.x+Math.cos(f.a)*way,f.r,g.width-f.r), y = fold(f.y+Math.sin(f.a)*way,f.r,g.height-f.r), up = Math.abs(Math.sin(Math.min(1,s*1.18)*Math.PI*1.5))*46*(1-s)**1.3
      if (s<.17) { const k = .55+.45*Math.min(1,s/.05); solid(Array.from({length:16},(_, i) => { const b = i/16*TAU+f.seed, q = ahead(f,b,(i%2 ? .9 : 1.65)*f.r*k); return [q.x,q.y] }),'#fff3d0',Math.min(1,(.17-s)/.06)) }
      if (s<.45) for (const i of [-1,0,1]) { const b = ahead({x,y:y-up},f.a+TAU/4,i*f.r*.55), e = ahead(b,f.a,-(46+(i ? 0 : 26))*(1-s/.45)), n = ahead(b,f.a,-f.r*.7); line(n.x,n.y,e.x,e.y,shade(white,.6*(1-s/.45)),2.6) }
      const a = Math.min(1,t/.22)
      oval(x,y+f.r*.8,f.r*.9,f.r*.28,shade('#070815',.6*a))
      c.save()
      c.translate(x,y-up)
      c.rotate(f.turn*(1-(1-s)**2))
      image(f.id,0,0,f.r*2.8,f.flip,s<.09 ? hitTone : '',a)
      c.restore()
      continue
    }
    if (f.kind==='crumbs') { // clay that a very strong hit has knocked off
      if (calm) continue
      const s = flower(f)
      if (s) solid(edge(s.x,s.y-f.r*.3-f.up,s.r,7,.16,f.seed),cream)
      for (const p of crumbs(f)) {
        if (p.r<1.3) continue
        const w = p.r/Math.sqrt(p.flat), h = p.r*p.flat, rim = Math.min(2.4,p.r*.7), y = p.y+f.r*.8-p.up-h
        oval(p.x,p.y+f.r*.8,w+1.5,(w+1.5)*.34,'#07081566')
        oval(p.x,y,w+rim,h+rim,ink)
        oval(p.x,y,w,h,f.c)
        oval(p.x-w*.25,y-h*.35,w*.4,h*.3,'#ffffff8c')
      }
      continue
    }
    if (f.kind==='pic') { const k = calm ? 1 : clamp((1-t)/.16,0,1), s = k*k*(3-2*k); stamp(f.id,hero.x,Math.max(26,hero.y-hero.r*3-44+(1-s)*10),24*(.7+.3*s),Math.min(1,s+.1,t/.25)); continue }
    if (f.kind==='word') {
      const pop = calm ? 1 : f.crit ? 1+.35*Math.max(0,t-.72)/.28 : 1, x = f.x, y = f.y-(calm ? 0 : (f.end-f.left)*rise)
      c.globalAlpha = Math.min(1,t*2.4)
      c.font = `800 ${Math.round(f.size*pop)}px Manrope,sans-serif`
      words(f.text,x,y,f.c,f.size*.17+2)
      c.globalAlpha = 1
    } else if (f.kind==='bits') { // splinters
      if (calm) { arc(f.x,f.y,f.r*(2-t),shade(f.c,t),2); continue }
      for (let i = 0; i<f.n; i++) {
        const a = (i+f.seed)*2.399, d = f.r*(.4+(i%5)*.42)*(1-t*t)+f.r*.4, s = (2+i%3)*t+.6
        c.fillStyle = i%4 ? f.c : white
        c.fillRect(f.x+Math.cos(a)*d-s,f.y+Math.sin(a)*d-s,s*2,s*2)
      }
    } else if (f.kind==='bolt') { lightning(f.x,f.y,f.tx,f.ty,shade(f.c,t*.6),7*t,f.seed); lightning(f.x,f.y,f.tx,f.ty,shade(white,t),2.5,f.seed) }
    else if (f.kind==='link') line(f.x+(f.tx-f.x)*(1-t)*.9,f.y+(f.ty-f.y)*(1-t)*.9,f.tx,f.ty,shade(f.c,t),4)
    else if (f.kind==='streak') line(f.x,f.y,f.tx,f.ty,shade(f.c,t*.6),12*t*(f.wide ?? 1))
    else if (f.kind==='aim') line(f.x,f.y,f.tx,f.ty,shade(f.c,.6),2)
    else if (f.kind==='star') { line(f.x-34,f.y-130,f.x-34*t,f.y-130*t,shade(white,t),3); disc(f.x,f.y,f.r*(1-t),shade(f.c,.35*t)); arc(f.x,f.y,f.r*(1-t),shade(f.c,t),2.5) }
    else if (f.kind==='burst') { disc(f.x,f.y,f.r*(1.02-.3*t),shade(f.c,.2*t)); arc(f.x,f.y,f.r*(1.02-.3*t),shade(f.c,.8*t),2.5) }
    else arc(f.x,f.y,f.r*(f.kind==='mark' ? t : 1-t),shade(f.c,t),3)
  }
  // At night you only see what is close to you. Warnings shine a little through the dark.
  if (g.twist?.dark || g.way?.dark) {
    const far = Math.min(g.width,g.height)*.5, k = c.createRadialGradient(hero.x,hero.y,far*.45,hero.x,hero.y,far)
    k.addColorStop(0,'#090a1700')
    k.addColorStop(1,'#090a17e8')
    c.fillStyle = k
    c.fillRect(0,0,g.width,g.height)
  }
  if (aim) {
    line(hero.x,hero.y,aim.x,aim.y,'#ffffff55',1.5)
    arc(aim.x,aim.y,8,mint)
  }
  c.restore()
  // A soft red edge when you are hit or almost out of life
  const low = hero.hp>0 && hero.hp<hero.max*.25 ? .3 : 0, red = Math.max(own.pain ?? 0,low)
  if (red>.02) {
    const w = 46
    for (const [x,y,dx,dy] of [[0,0,w,0],[g.width,0,-w,0],[0,0,0,w],[0,g.height,0,-w]]) {
      const k = c.createLinearGradient(x,y,x+dx,y+dy)
      k.addColorStop(0,shade('#ff4d64',.36*red))
      k.addColorStop(1,'#ff4d6400')
      c.fillStyle = k
      dx ? c.fillRect(dx>0 ? 0 : g.width-w,0,w,g.height) : c.fillRect(0,dy>0 ? 0 : g.height-w,g.width,w)
    }
  }
}
