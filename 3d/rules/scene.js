// One moment of the game for the 3D picture. Figures, enemies, stones and everything you can pick up are bodies:
// this only says where they are. Warnings, shots and effects are strokes, see brush.js.
// It follows draw.js step by step, so both versions show the same things.
import { marks } from '../../phase-shift/foes.js'
import { rise } from '../../phase-shift/game.js'
import { ink } from '../../phase-shift/ink.js'
import { follow, lostPart, shake } from '../../phase-shift/life.js'
import { TAU, ahead, angle, clamp, dist } from '../../phase-shift/math.js'
import { placeOf } from '../../phase-shift/places.js'
import { pose } from '../../phase-shift/pose.js'
import { props } from '../../phase-shift/props.js'
import { crumbs, flower, stars, sway } from '../../phase-shift/reel.js'
import { ARC, U, brushes, layer } from './brush.js'
import { pets } from './pets.js'
import { jolt, ults } from './ult-fx.js'

const mint = '#5af4e1', white = '#ffffff', dark = '#0b0c1c'
// Few colours are mixed again and again, so they stay
const mixed = new Map()
const mix = (c, k) => {
  const key = c+k
  let out = mixed.get(key)
  if (!out) { if (mixed.size>2000) mixed.clear(); mixed.set(key,out = blend(c,k)) }
  return out
}
const blend = (c, k) => '#'+[1,3,5].map(i => Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+parseInt(ink.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const fold = (x, a, b) => { const w = Math.max(1,b-a), k = ((x-a)%(2*w)+2*w)%(2*w); return a+(k>w ? 2*w-k : k) }
const none = 0, struck = 1, icy = 2, golden = 3
export const chest = 12 // how high shots fly

// most: how many strokes a layer can hold
export function stage(tilt, most) {
  const ground = layer(most), air = layer(most), size = [960,570], b = brushes(size,tilt), ids = new WeakMap()
  let last = 0
  const id = o => { if (!ids.has(o)) ids.set(o,++last); return ids.get(o) }
  const wx = x => (x-size[0]/2)*U, wz = y => (y-size[1]/2)*U

  function show(g, {aim, calm = false, own = {}, name = () => '', bare = false, view = null} = {}) {
    const {hero} = g, self = 'hero:'+g.kit.id, place = placeOf(g.wave), {disc,under,oval,arc,line,band,shape,ball,glow,stick,hoop,solid,shade,stamp} = b
    size[0] = g.width; size[1] = g.height
    ground.clear(); air.clear()
    b.words.length = b.stamps.length = 0
    const bodies = [], bars = [], words = [], tags = []
    // A figure somewhere else than its owner: a double, a shadow, or an enemy that flies away
    const tones = {'':none,'#ffffffc0':struck}
    b.images((id, x, y, wide, flip, tone, a, roll) => bodies.push({id,x:wx(x),z:wz(b.at ?? y+wide*.24),y:b.at===undefined ? 0 : (b.at-y-wide*.24)*U,k:wide/56,yaw:flip ? -.6 : .6,roll,a,tone:tones[tone] ?? tone.slice(0,7)}))
    b.at = undefined
    const extra = props(b.ctx,g,{disc,arc,line,shape,oval,ball,stick,hoop,solid,stamp,image:b.image,shade,calm,self})
    const lie = (h = 0) => b.flat(ground,h), fly = (h = chest) => b.flat(air,h), stand = y => b.stand(air,y)
    const own3d = pets(b,g,{bodies,lie,fly,air,wx,wz,calm})
    // The tail of a shot gets thinner to the end. rim: with a black line around it
    const tail = (x, y, a, long, r, col, rim) => {
      const at = {x,y}, end = ahead(at,a,-long), [l,q] = [1,-1].map(s => ahead(at,a+s*TAU/4,r))
      if (rim) for (const p of [l,q]) line(p.x,p.y,end.x,end.y,ink,5)
      shape([[l.x,l.y],[end.x,end.y],[q.x,q.y]],col)
    }
    // A ring around a figure lies in the air like a hoop, so that it goes around in front of it and behind it
    const around = (o, r, col, w, part, from) => { fly(9); hoop(o.x,o.y,r,col,w,part,from) }

    // Whoever is very fast leaves a short soft trail. What only jumps somewhere has a streak of its own.
    const paths = own.paths ??= new WeakMap()
    function trail(o, c) {
      let p = paths.get(o)
      if (!p) paths.set(o,p = [])
      const q = p.at(-1), d = q ? dist(q,o) : 0, t = g.time-(q?.t ?? g.time)
      if (q && t>0 && (d>60 || d/t<700 || t>.1)) p.length = 0
      if (!q || t>0) p.push({x:o.x,y:o.y,t:g.time})
      while (p.length>1 && g.time-p[0].t>.11) p.shift()
      const e = p[0], far = dist(e,o)
      if (calm || far<12) return
      const k = Math.min(1,far/70)
      fly(4)
      b.leaf(e.x,e.y,o.x,o.y,o.r*1.8,shade(c,.55*k),2)
    }
    // The same behind a fast shot, in the direction a. way: how far it has come
    const swift = (x, y, a, speed, r, c, way = 999) => { const long = Math.min(way,speed*.11); if (calm || speed<480 || long<14) return; const e = ahead({x,y},a,-long); b.leaf(e.x,e.y,x,y,r*2.8,shade(c,.6),2) }

    // A jagged line that looks the same for its whole life
    function lightning(x, y, tx, ty, col, w, seed = 1) {
      const n = Math.max(3,Math.round(Math.hypot(tx-x,ty-y)/26)), a = Math.atan2(ty-y,tx-x)+Math.PI/2
      let from = [x,y]
      for (let i = 1; i<=n; i++) { const k = i<n ? Math.sin(seed*97+i*12.9)*9 : 0, to = [x+(tx-x)*i/n+Math.cos(a)*k,y+(ty-y)*i/n+Math.sin(a)*k]; line(...from,...to,col,w); from = to }
    }
    const token = (p, a = Math.min(1,p.left/.35)) => {
      const up = p.high ?? 0, age = (p.life ?? 9)-p.left, k = calm || p.of ? 1 : Math.min(1,.4+age/.3), r = (p.r+2)*k
      if (p.string) { stand(hero.y); let from = [hero.x+4,hero.y-hero.r]; for (let i = 1; i<=8; i++) { const t = i/8, s = 1-t, to = [s*s*(hero.x+4)+2*s*t*(hero.x+9)+t*t*p.x,s*s*(hero.y-hero.r)+2*s*t*(p.y+30)+t*t*(p.y+r-1)]; line(...from,...to,ink,2); from = to } }
      else { lie(); under(p.x,p.y,p.r*.95) }
      if (p.flat) { lie(1); stamp(p.id,p.x,p.y,r,a); b.stamps.at(-1).push(1); return }
      stand(p.y)
      const y = p.y-up-p.r
      if (p.awake) { disc(p.x,y,r+3.6,ink); disc(p.x,y,r+1.8,'#ffdc94') }
      stamp(p.id,p.x,y,r,a)
    }

    // The ultimate abilities, see ult-fx.js
    const flat = (x, y, r, a) => { lie(); under(x,y,r,a) }
    const mighty = ults({
      light:(x, y, r, c, a) => { lie(1); if (a>.01) b.light(x,y,r,shade(c,a)) },
      glow:(x, y, up, r, c, a) => { fly(up); if (a>.01) glow(x,y,r,shade(c,a)) },
      wave:(x, y, r, c, a, from) => { lie(1); if (a>.01) b.wave(x,y,r,shade(c,a),from) },
      spot:(x, y, r, c, a) => { lie(1); if (a>.01) disc(x,y,r,shade(c,a)) },
      ring:(x, y, r, c, a, w, part, from) => { lie(1); if (a>.01) arc(x,y,r,shade(c,a),w,part,from) },
      hoop:(x, y, r, c, w, a = 1, part = 1) => { lie(1); if (a>.01) hoop(x,y,r,shade(c,a),w,part,-TAU/4,a) },
      belt:(o, r, c, w, part = 1, from, a = 1) => { fly(9); if (a>.01 && part>0) hoop(o.x,o.y,r,shade(c,a),w,part,from,a) },
      fan:(x, y, r, a, wide, c, k) => { lie(1); if (k>.01) shape([[x,y],...Array.from({length:7},(_, i) => { const q = ahead({x,y},a+wide*(i/3-1),r); return [q.x,q.y] })],shade(c,k)) },
      ball:(x, y, up, r, c) => { r *= 1.25; if (r<2.3) return; // smaller than that it would only be a black dot
        if (up>-r) flat(x,y,r*1.3,.42*Math.max(.3,1-up/70)); fly(Math.max(0,up)); ball(x,y,r,c) },
      rune:(x, y, up, k, turn) => { if (k<.05) return; flat(x,y,8*k,.5); bodies.push({id:'pet:rune',x:wx(x),z:wz(y),y:up*U,k,yaw:turn,roll:0,a:1,tone:none}) },
      lane:(x, y, tx, ty, r, c, a) => { lie(1); if (a>.01) band(x,y,tx,ty,r,shade(c,a)) },
      blade:(x, y, up, r, a, c, wide, part, k) => { fly(up); if (k>.03) b.blade(x,y,r,a,shade(c,k),wide,part) },
      leaf:(x, y, tx, ty, up, w, c, k, drop) => { fly(up); if (k>.03) b.leaf(x,y,tx,ty,w,shade(c,k),drop) }
    },g,calm), ultimate = p => mighty.ground[p.kind] && (p.kind!=='stop' || p.loop)

    // --- On the ground ------------------------------------------------------------------------------

    const since = clamp(g.time-(own.at ?? g.time),0,.1), past = calm ? 1 : since
    own.at = g.time
    const lives = own.bars ??= new WeakMap()
    const lifeOf = (o, big) => { if (!lives.has(o)) lives.set(o,{}); return follow(lives.get(o),clamp(o.hp/o.max,0,1),since,big) }

    // The life of a boss is a ring around its feet. It empties from the back to the front: what is left lies where you see it.
    lie()
    const known = own.tags ??= new Map()
    for (const o of known.keys()) if (o.hp<=0 || !g.foes.includes(o)) known.delete(o)
    for (const o of g.foes) if (o.boss && o.hp>0) {
      const life = lifeOf(o,.045), x = o.x+shake(life,calm), y = o.y, r = o.r*1.72, left = life.now, tag = known.get(o) ?? {see:0}, see = o.born>0 ? 0 : o.gone>0 ? .4 : 1
      known.set(o,tag)
      tag.see = calm ? see : tag.see+(see-tag.see)*Math.min(1,past*5)
      b.seen('',tag.see,() => {
        const part = (n, col, w) => arc(x,y,r,col,w,n,TAU/4-n*Math.PI), pop = life.strong && !calm ? clamp((life.flash-.4)/.6,0,1)*5 : 0
        const piece = (to, col, w) => { for (const s of [-1,1]) arc(x,y,r,col,w,Math.max(0,(to-left)/2),s>0 ? TAU/4+left*Math.PI : TAU/4-to*Math.PI) }
        part(1,ink,16); part(1,'#43305c',8.5)
        if (pop) piece(life.old,ink,16+pop)
        lostPart(life,calm,(share, fill) => piece(share,fill,8.5+pop))
        const two = o.phase===2
        part(left,two ? '#b8691f' : '#c93a52',8.5)
        part(left,two ? '#ffb347' : '#ff5f74',5.6)
        if (!o.phase) for (const s of [-1,1]) line(x+s*(r-5),y,x+s*(r+5),y,ink,3) // here its second phase starts
        if (o.shield>0) part(clamp(o.shield/(o.max*.6),0,1),'#eef6ff',3)
      })
      tags.push({n:id(o),text:name(o),x:wx(x),z:wz(y),r:(r+17)*U,c:o.nemesis ? '#ff9daa' : '#f1ecff',a:tag.see})
    }
    // Small puddles flow into each other: first all rims, then what is inside
    const wet = [...g.pools.filter(p => p.look!=='web').map(p => [p,Math.min(1,p.left/.6,(p.end-p.left)/.2)]),...g.pets.filter(p => p.kind==='mist').map(p => [p,Math.min(1,p.left/.4)])].filter(([p]) => p.r<64)
    for (const [k,less] of [[.62,-2.4],[.3,0],[.12,5]]) for (const [p,a] of wet) disc(p.x,p.y,Math.max(0,(p.r-less)*(calm ? 1 : .6+.4*a)),shade(mix(p.c,k),a))
    for (const p of g.pools) {
      if (wet.some(([q]) => q===p)) continue
      const a = Math.min(1,p.left/.6,(p.end-p.left)/.2)
      disc(p.x,p.y,p.r,shade(p.c,.17*a))
      arc(p.x,p.y,p.r-1,shade(p.c,.42*a),1.5)
      if (p.look==='web') for (let i = 0; i<4; i++) line(p.x-Math.cos(i*.785)*p.r,p.y-Math.sin(i*.785)*p.r,p.x+Math.cos(i*.785)*p.r,p.y+Math.sin(i*.785)*p.r,shade(p.c,.4*a),1)
    }
    for (const p of g.pets) if (ultimate(p)) mighty.ground[p.kind](p)
    for (const f of g.fx) if (f.kind==='ult') mighty.below(f)
    for (const [mine,on] of g.on) {
      const field = on.aura?.(g,mine)
      if (field) { disc(hero.x,hero.y,field.r,shade(field.c,field.faint ? .03 : .07)); arc(hero.x,hero.y,field.r,shade(field.c,field.faint ? .16 : .3),1.5) }
    }
    if (g.lean) arc(g.lean.x,g.lean.y,g.lean.r+9,shade('#8ff5b0',.5),2.5) // the rock that you lean on
    for (const p of g.pets) {
      const a = Math.min(1,p.left/.4)
      lie()
      if (ultimate(p)) continue
      extra.ground[p.kind]?.(p,a)
      if (p.kind==='slow') { disc(p.x,p.y,p.r,shade('#d9b8ff',.12*a)); arc(p.x,p.y,p.r,shade('#d9b8ff',.7*a),2); line(p.x,p.y,p.x+Math.cos(p.left*1.5)*p.r*.6,p.y+Math.sin(p.left*1.5)*p.r*.6,shade('#d9b8ff',.6*a),2) }
      if (p.kind==='mist' && p.r>=64) { disc(p.x,p.y,p.r,shade(p.c,.15*a)); arc(p.x,p.y,p.r-1,shade(p.c,.55*a),2) }
      if (p.kind==='seal') { disc(p.x,p.y,p.r,shade(p.c,.13*a)); arc(p.x,p.y,p.r,shade(p.c,.9*a),3); arc(p.x,p.y,p.r*.72,shade(p.c,.5*a),1.5); for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU+p.left*.5,p.r*.72), k = ahead(p,(i+2)/6*TAU+p.left*.5,p.r*.72); line(q.x,q.y,k.x,k.y,shade(p.c,.45*a),1.5) } }
      if (p.kind==='rune') { disc(p.x,p.y,p.r*.62,shade(p.c,.12*a)); arc(p.x,p.y,p.r*.62,shade(p.c,.8*a),2); shape([0,1,2].map(i => { const q = ahead(p,i/3*TAU+p.left*.8,p.r*.4); return [q.x,q.y] }),shade(p.c,.55*a)) }
      if (p.kind==='counter') line(hero.x,hero.y,p.x,p.y,shade('#eceeff',.17),3)
      if (p.kind==='thing' && p.flat) token(p,a)
      if (p.kind==='chalk') { // a circle drawn by hand, stroke by stroke
        const done = calm ? 1 : clamp((g.time-p.at)/.5,0,1), n = 40
        for (const [r,w,f] of [[p.r,3,.85],[p.r-7,1.5,.45]]) { let from; for (let i = 0; i<=n*done; i++) { const t = i/n*TAU-1.2, k = r+Math.sin(t*3+r)*1.6, to = [p.x+Math.cos(t)*k,p.y+Math.sin(t)*k]; if (from) line(...from,...to,shade('#f4f1ff',f*a),w); from = to } }
      }
      if (p.kind==='hand') { // the hand of a clock
        const q = ahead(p,p.a,p.r), n = ahead(p,p.a+Math.PI,16)
        arc(p.x,p.y,p.r,shade('#ffdc94',.13),1.5)
        lie(4); stick(n.x,n.y,q.x,q.y,shade('#ffdc94',.9),3.5); ball(q.x,q.y,5,'#fff3d6')
      }
      if (p.kind==='arm') {
        const grow = Math.min(1,(p.life-p.left)/.35,p.left/.35), hit = clamp(1-(g.time-p.hit)/.3,0,1), sway = calm ? 0 : Math.sin(g.time*2.6+p.x)*9
        const to = p.to && hit ? p.to : {x:p.x+sway,y:p.y-52}, k = p.to && hit ? .55+.45*Math.sin(hit*Math.PI) : 1, tip = {x:p.x+(to.x-p.x)*k*grow,y:p.y+(to.y-p.y)*k*grow}, bend = {x:(p.x+tip.x)/2-sway*1.6,y:Math.min(p.y,tip.y)-26*grow}
        under(p.x,p.y+3,15)
        stand(p.y)
        const way = Array.from({length:9},(_, i) => { const s = i/8, u = 1-s; return [u*u*p.x+2*u*s*bend.x+s*s*tip.x,u*u*p.y+2*u*s*bend.y+s*s*tip.y] })
        for (const [col,w] of [[ink,17],['#4fa3a5',12]]) for (let i = 1; i<9; i++) line(...way[i-1],...way[i],col,w*grow)
        for (const i of [3,5,7]) disc(...way[i],2.6*grow,'#bdf0e6')
        ball(tip.x,tip.y,5.5*grow,'#7fd0c9')
      }
      if (p.kind==='trail') { line(p.x,p.y,p.tx,p.ty,shade(p.c,.16*a),p.r*2); line(p.x,p.y,p.tx,p.ty,shade(p.c,.5*a),3) }
      if (p.kind==='hole') { disc(p.x,p.y,p.r,shade('#7a4fd0',.2*a)); for (let i = 1; i<4; i++) arc(p.x,p.y,p.r*((i/3+p.left*.8)%1),shade('#d6b8ff',.5*a),2); hoop(p.x,p.y,24*a,'#d6b8ff',2.5); disc(p.x,p.y,23*a,ink) }
      if (p.kind==='trap') { hoop(p.x,p.y,13,'#ffdc94',3.5); for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU,12), k = ahead(p,i/6*TAU,5); line(q.x,q.y,k.x,k.y,'#ffdc94',2) } }
      if (p.kind==='wall') { line(p.x,p.y,p.tx,p.ty,shade('#bfe9ff',.25*a),18); lie(6); stick(p.x,p.y,p.tx,p.ty,shade('#eafcff',.95*a),5) }
    }
    lie()
    for (const m of g.mines) {
      const a = m.arm>0 ? .5 : 1
      hoop(m.x,m.y,m.r,shade(m.c,a),3); disc(m.x,m.y,m.r-1,dark); disc(m.x,m.y,4,shade(m.c,a))
    }
    for (const p of g.gems) { // cores and hearts that lie around
      const a = Math.min(1,p.left/.6), bob = calm ? 0 : Math.sin(p.left*2.4)*2
      lie()
      under(p.x,p.y,8)
      if (p.left<3) arc(p.x,p.y,16,shade(p.kind==='heart' ? '#ff9daa' : '#c6a9ff',.7),2,p.left/3)
      bodies.push({id:p.kind==='heart' ? 'heart' : 'core',x:wx(p.x),z:wz(p.y),y:(5+bob)*U,k:a,yaw:calm ? 0 : g.time*2.2+p.x,roll:0,a:1,tone:none})
    }
    lie()
    // How far your attacks go, only while you hold the key for the attack move. It comes and goes softly.
    own.see = clamp((own.see ?? 0)+(own.aims || g.time<own.glow ? past*9 : -past*3),0,1)
    own.reach = calm ? g.v.range : (own.reach ?? g.reach)+(g.v.range-(own.reach ?? g.reach))*Math.min(1,past*8)
    if (own.see>0) { disc(hero.x,hero.y,own.reach,shade(mint,.05*own.see)); arc(hero.x,hero.y,own.reach,shade(mint,.6*own.see),2) }
    if (g.rule?.at) { const p = g.rule.at; disc(p.x,p.y,p.r,shade('#8ff5b0',.12)); arc(p.x,p.y,p.r,'#8ff5b0',2.5,clamp((g.rule.left ?? 7)/7,0,1)) }
    if (g.zone) { // outside of this circle you lose life
      const z = g.zone, far = Math.hypot(g.width,g.height)
      arc(z.x,z.y,(far+z.r)/2,'#ff4d6430',far-z.r); arc(z.x,z.y,z.r,'#ff8f9c',2.5)
    }

    // Where a gaze does not reach: the shadow of the rocks
    function gaze(w, hit) {
      const t = 1-w.left/w.end, all = [[0,0],[g.width,0],[g.width,g.height],[0,g.height]]
      shape(all,shade(w.c,hit ? .5*w.left/w.end : .1+.16*t))
      if (hit) return
      for (const k of g.rocks) {
        const a = angle(w,k), d = dist(w,k), s = Math.asin(Math.min(.98,k.r*.95/d)), near = Math.sqrt(Math.max(1,d*d-k.r*k.r)), far = p => { let l = 1600; for (const [o,v,max] of [[p.x,Math.cos(p.a),g.width],[p.y,Math.sin(p.a),g.height]]) if (Math.abs(v)>1e-6) l = Math.min(l,Math.max(0,((v>0 ? max : 0)-o)/v)); return l }
        const one = {...ahead(w,a-s,near),a:a-s}, two = {...ahead(w,a+s,near),a:a+s}, p = [one,two,ahead(two,a+s,far(two)),ahead(one,a-s,far(one))].map(q => [q.x,q.y])
        shape(p,shade(place.edge,.85)); shape(p,shade(mint,.2))
        line(...p[0],...p[3],shade(mint,.8),2); line(...p[1],...p[2],shade(mint,.8),2)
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
          band(s.x,s.y,s.tx,s.ty,w.r,shade(col,hit ? .75*a : .16))
          band(s.x,s.y,s.tx,s.ty,w.r*(hit ? .4*a : t),hit ? shade(white,a) : shade(col,.22))
          if (!hit) for (const k of [-1,1]) line(s.x+x*k,s.y+y*k,s.tx+x*k,s.ty+y*k,shade(col,.95),3)
        }
      } else if (kind==='fan') {
        for (let i = 0; i<w.n; i++) { const c = w.a+(i-(w.n-1)/2)*w.step, q = ahead(w,c,w.r*(.35+.65*t)); line(w.x,w.y,q.x,q.y,shade(col,.65),2.4) }
      } else if (kind==='cone') {
        const side = r => [[w.x,w.y],...Array.from({length:13},(_, i) => { const q = ahead(w,w.a-w.wide+2*w.wide*i/12,r); return [q.x,q.y] })]
        shape(side(w.r),shade(col,hit ? .6*a : .16))
        if (!hit) shape(side(w.r*t),shade(col,.22))
        b.edge(side(w.r),shade(hit ? white : col,hit ? a : .85),2.4)
      } else if (kind==='half') { // everything on one side of a cut through the field
        const x = Math.cos(w.a), y = Math.sin(w.a), all = [[0,0],[g.width,0],[g.width,g.height],[0,g.height]], far = Math.max(...all.map(([u,v]) => (u-w.x)*x+(v-w.y)*y))
        const cut = to => { const deep = ([u,v]) => (u-w.x)*x+(v-w.y)*y, side = (p, q, d) => { const m = deep(p)-d, n = deep(q)-d, k = m/(m-n); return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k] }
          let row = all
          for (const [d,s] of [[0,1],[to,-1]]) { const next = []; row.forEach((p, i) => { const q = row[(i+1)%row.length], m = (deep(p)-d)*s>=0, n = (deep(q)-d)*s>=0; if (m) next.push(p); if (m!==n) next.push(side(p,q,d)) }); row = next }
          return row }
        for (const [d,f] of hit ? [[far,.34*a]] : [[far,.12],[far*t,.15]]) { const p = cut(d); if (p.length>2) shape(p,shade(col,f)) }
        const ends = []
        for (const [n,i] of [[g.width,0],[g.height,1]]) for (const e of [0,n]) { const dir = i ? x : -y; if (Math.abs(dir)<1e-6) continue; const k = (e-[w.x,w.y][i])/dir, q = [w.x-y*k,w.y+x*k]; if (q[1-i]>=-1 && q[1-i]<=[g.height,g.width][i]+1) ends.push(q) }
        if (ends.length>1) line(...ends[0],...ends.at(-1),shade(hit ? white : col,a),hit ? 4 : 2.8)
      } else if (kind==='bolt') { // lightning that comes down on a place
        disc(w.tx,w.ty,w.r*(1.1-.3*a),shade(col,.3*a)); arc(w.tx,w.ty,w.r,shade(white,a),2)
        stand(w.ty); lightning(w.tx-14,w.ty-190,w.tx,w.ty,shade(col,a),4*a+1,w.x); lie()
      } else {
        disc(w.tx,w.ty,w.r,shade(col,hit ? .55*a : .16))
        if (!hit) disc(w.tx,w.ty,w.r*t,shade(col,.22))
        arc(w.tx,w.ty,w.r-1,hit ? shade(white,a) : shade(col,.9),hit ? 3 : 2.6)
        if (hit && w.look==='bolt') { stand(w.ty); lightning(w.tx-14,w.ty-190,w.tx,w.ty,shade(white,a),3,w.tx); lie() }
        if (!hit && w.lob) { const h = (1-t)*190; stand(w.ty); ball(w.tx-(1-t)*(w.tx-w.x)*.5,w.ty-h-8,6,col); lie() } // the thing that is falling down
      }
    }
    for (const w of g.warns) zone(w)
    for (const f of g.fx) if (f.kind==='strike') zone(f,true)
    for (const r of g.rings) {
      const gap = r.gap!==undefined ? r.wide : 0, from = gap ? r.gap+gap/2 : 0
      lie(1)
      arc(r.x,r.y,r.r,shade(r.c,.28),r.w*2,(TAU-gap)/TAU,from); hoop(r.x,r.y,r.r,r.c,4,(TAU-gap)/TAU,from)
      if (gap) for (const s of [-1,1]) { const q = ahead(r,r.gap+s*gap/2,r.r); ball(q.x,q.y,5,mint) }
    }
    lie()
    if (g.goal) hoop(g.goal.x,g.goal.y,5.5,mint,2.4)

    // --- Everyone who stands on it --------------------------------------------------------------------

    const hot = (x, y, tx, ty, col, r) => { line(x,y,tx,ty,ink,r*2+5); line(x,y,tx,ty,col,r*2); line(x,y,tx,ty,white,r*.7) }
    for (const o of g.foes) { // lines between them
      fly(9)
      for (const x of o.links ?? []) if (x.hp>0) stick(o.x,o.y,x.x,x.y,o.c,o.boss ? 1.5 : 2.5)
      if (o.laser && o.mate) o.laser>1 ? hot(o.x,o.y,o.mate.x,o.mate.y,o.c,6.5) : line(o.x,o.y,o.mate.x,o.mate.y,shade(o.c,.5),1.5)
      for (const l of o.beams ?? []) {
        const s = l.from ?? o
        l.hot ? hot(s.x,s.y,l.x,l.y,o.c,l.r) : line(s.x,s.y,l.x,l.y,shade(o.c,.6),1.8)
        if (l.from) ball(s.x,s.y,5,mint) // here you can go through
      }
    }
    // The film of a boss. It hits the ground or bursts: rings run over the field and lumps of clay fly off.
    // Before its second phase it pulls light into itself.
    function drama(o) {
      const s = view.beat-view.land, falls = view.kind==='enter', c = falls ? '#cdbcff' : '#ffb347'
      if (s<0 && !falls) for (let i = 0; i<14; i++) {
        const k = (view.beat*1.9+i*.37)%1, q = ahead(o,i*2.4+k*.9,o.r*(4.6-3.9*k)), a = Math.min(1,k*3)*Math.min(1,view.beat*3)
        fly(6+22*k); ball(q.x,q.y,2.5+3.5*k,shade(c,a))
      }
      if (s<0 || s>1.5) return
      lie(1)
      for (const [late,far,w] of [[0,6.5,9],[.13,4.6,5]]) { const k = clamp((s-late)/.75,0,1), r = o.r*(1+far*(1-(1-k)**3)); if (k>0 && k<1) { arc(o.x,o.y,r,shade(ink,.5*(1-k)),w*(1-k)+5); arc(o.x,o.y,r,shade(c,1-k),w*(1-k)+1) } }
      for (let i = 0; i<16; i++) {
        const a = i*2.399, v = 90+(i*37)%70, t = Math.min(s,.95), up = Math.max(0,(150+(i*53)%110)*t-290*t*t), q = ahead(o,a,o.r*.8+v*t*(1.5-.5*t)), r = (3.2+i%4*1.5)*Math.min(1,(1.5-s)/.35)
        if (r<1) continue
        lie(); under(q.x,q.y,r*1.2,.4)
        bodies.push({id:'crumb'+i%3,x:wx(q.x),z:wz(q.y),y:(up+3+r*.75)*U,k:r/20,yaw:a+t*5,roll:t*7,a:1,tone:(falls ? '#8a74d6' : o.c.slice(0,7))+'ff'})
      }
    }
    trail(hero,mint)
    const foes = []
    for (const o of g.foes) {
      if (o.hp<=0 || o.away) continue
      trail(o,o.c)
      const born = o.born>0 ? clamp(1-o.born/.5,.15,1) : 1, up = (o.air || 0)+(o.fly ? o.high ? 34 : 16 : 0), tall = o.r*2.45*(o.id==='swarm' || o.id==='imp' ? 1.15 : 1)
      lie()
      if (o.gone>0) under(o.x,o.y,o.r*.95,.5) // field.gd gives everyone else a shadow that fits the feet
      if (o.hue) { arc(o.x,o.y,o.r*1.12,ink,6); arc(o.x,o.y,o.r*1.12,o.hue==='red' ? '#ff5f6f' : '#5fb4ff',3) }
      if (o.elite) hoop(o.x,o.y,o.r*1.25,marks[o.elite].c,2.5)
      if (g.focus===o) arc(o.x,o.y,o.r*1.5,white,2.2)
      if (o.gone>0) { if (o.kind.boss || o.id==='digger') arc(o.x,o.y,o.r*.8,shade(o.c,.5),2); continue }
      if (o.phase===2 && !up) { // it glows for the rest of the fight
        const flare = clamp(1-(g.time-o.flare)/1.1,0,1), beat = calm ? .5 : .5+.5*Math.sin(g.time*2.2)
        disc(o.x,o.y,o.r*(1.5+flare*1.6),shade('#ffb347',.14+.08*beat+.2*flare))
      }
      const guarded = o.id==='shield' || o.id==='beetle', one = {n:id(o),id:o.id,x:wx(o.x),z:wz(o.y),y:up*U,k:o.r/20*(o.id==='swarm' || o.id==='imp' ? 1.15 : 1),yaw:guarded && o.face!==undefined ? o.face : angle(o,hero),
        tone:o.hit>0 ? struck : o.stun>0 || o.slowLeft>0 && o.slow>.33 ? icy : none,born:o.decoy ? .5 : born,boss:o.boss ? 1 : 0,scar:o.nemesis ? 1 : 0,age:o.age || 0,fast:o.fast || 1}
      if (o.reel) { // off balance: it sways like soft clay, and stars go around its head
        one.reel = {...sway(o.reel,calm),a:o.reel.a}
        for (const {a,k} of stars(o.reel,calm)) if (k>.3) bodies.push({id:'star',x:wx(o.x+Math.cos(a)*o.r*1.05),z:wz(o.y+Math.sin(a)*o.r*.95),y:(up+o.r*2.5)*U,k:(.2+o.r*.0085)*k,yaw:0,roll:Math.cos(a)*.5,a:1,tone:none})
      }
      else { const wave = jolt(g,o,calm); if (wave) one.reel = wave }
      if (view?.list?.includes(o)) { one.act = 1; drama(o) } // the film is about it
      foes.push(one)
      ;(o.parts ?? []).forEach((q, i) => { foes.push({...one,n:one.n+'/'+i,x:wx(q.x),z:wz(q.y),yaw:angle(q,hero),born:.5*born,scar:0}) }) // its reflection
      if (guarded) { const wide = o.id==='shield' ? 1.1 : 1.25; lie(6); hoop(o.x,o.y,o.r+9,g.time-(o.clang ?? -9)<.12 ? white : o.c,4,wide/Math.PI,o.face-wide) } // the side that is protected
      if (o.spin>0) { fly(); for (let i = 0; i<2; i++) { const q = ahead(o,o.age*7+i*Math.PI,o.r+16); hoop(q.x,q.y,7,'#ffd68a',4,.5,o.age*7) } }
      stand(o.y+o.r*.4)
      const y = o.y-tall*.45-up
      if (o.burnLeft>0) for (let i = 0; i<3; i++) ball(o.x+(i-1)*o.r*.6,y-(o.age*1.7+i*.33)%1*16,3,'#ffb36b')
      extra.marks(o,y)
      if (o.stone>g.time) around(o,o.r*1.5,'#d8d6ea',3,(o.stone-g.time)/2,-Math.PI/2)
      if (o.boss || born<1 || o.decoy) continue
      const life = lifeOf(o,.34), at = o.y-tall-up-13
      bars.push({p:b.spot(o.x,at),w:clamp(o.r*2.1,22,60),h:5,life,hp:o.hp,max:o.max,guard:Math.max(0,o.shield || 0),c:o.elite ? '#ffb45c' : '#ff5f74',dots:o.level-1})
    }

    // A combo is a thread of light around you
    if (g.pairs?.length) {
      const n = Math.min(3,g.pairs.length), r = hero.r*2.5, turn = calm ? 0 : g.time*.5
      lie()
      disc(hero.x,hero.y,r,shade('#ffdc94',.06+.03*n)); arc(hero.x,hero.y,r,shade('#ffdc94',.34),1.5)
      for (let i = 0; i<n*2; i++) disc(hero.x+Math.cos(turn+i/n*Math.PI)*r,hero.y+Math.sin(turn+i/n*Math.PI)*r,2.6,'#ffe9b8')
    }
    lie()
    const gone = hero.gone>0, rug = g.pets.some(p => p.kind==='rug'), chestY = hero.y-19
    fly()
    for (const [w] of g.on) if (w.id==='kreisklingen' && w.r) for (let i = 0; i<3; i++) { const a = w.a+i*TAU/3, q = ahead(hero,a,w.r); hoop(q.x,q.y,11,'#eef2ff',4,.45,a+.4) }
    stand(hero.y+1)
    if (rug) extra.rug()
    if (gone) around(hero,hero.r*2.5,'#ffdc94',2.5,clamp(hero.gone/2,0,1))
    if (hero.guard>0) { lie(); disc(hero.x,hero.y,hero.r*2.55,'#d9ecff30'); around(hero,hero.r*2.55,'#d9ecff',2.5) }
    else if (hero.safe>.04 && !calm) { lie(1); arc(hero.x,hero.y,hero.r*2.4,shade('#ff8f9c',.8),2) }
    if (g.on.some(([b,on]) => on.ready?.(b))) { lie(1); arc(hero.x,hero.y,hero.r*2.95,'#bfe9ff66',1.5) }
    const how = pose(g)
    const me = {id:self,x:wx(hero.x),z:wz(hero.y),y:rug ? 6*U : 0,yaw:how.aim,run:Math.hypot(hero.vx,hero.vy)/155,tone:gone ? golden : hero.stun>0 ? icy : none,hit:hero.safe>.04 ? 1 : 0}
    if (hero.hp<(own.hp ?? 0)-.5) own.hurts = (own.hurts ?? 0)+1
    own.hp = hero.hp
    Object.assign(me,{do:how,hurts:own.hurts ?? 0,vx:hero.vx/155,vz:hero.vy/155})
    if (!bare) bars.push({me:1,p:b.spot(hero.x+8,hero.y-58),w:62+hero.r,h:8,life:lifeOf(hero,.15),hp:hero.hp,max:hero.max,guard:hero.guard,c:hero.hp<hero.max*.3 ? '#ff6f80' : mint,level:hero.level,slow:hero.slowLeft>0 ? clamp(hero.slowLeft/1.6,0,1) : 0})

    // Who stands further away comes first
    const crowd = []
    for (const p of g.pets) {
      if (p.kind==='thing' && !p.flat && !p.high) crowd.push([p.y,() => token(p)])
      if (p.kind==='puppet') crowd.push([p.y,() => puppet(p)])
      if (own3d.stand[p.kind]) crowd.push([p.y,() => own3d.stand[p.kind](p)])
      else if (extra.stand[p.kind]) crowd.push([p.y,() => { stand(p.y+10); extra.stand[p.kind](p) }])
      if (p.kind==='double') crowd.push([p.y,() => { lie(); under(p.x,p.y,13); b.flat(air); b.image(self,p.x,p.y-10,45,false,'',.6); stand(p.y); arc(p.x,p.y-18,26,'#eafffb88',1.5) }])
    }
    function puppet(p) { // hangs on threads
      const up = calm ? 0 : Math.abs(Math.sin(g.time*7))*3, tall = p.r*2.45, top = p.y-tall-up-30, lean = clamp(1-(g.time-(p.hit ?? -9))/.2,0,1)*8, x = p.x+Math.cos(p.a ?? 0)*lean, a = Math.min(1,p.left/.3)
      lie(); under(p.x,p.y,p.r*.95); stand(p.y)
      for (const s of [-1,0,1]) line(x+s*p.r*.8,p.y-up-tall*(s ? .5 : .9),x+s*11,top,'#ffdc94b0',1.5)
      stick(x-14,top,x+14,top,'#e8b659',4); stick(x,top-7,x,top+7,'#e8b659',4)
      bodies.push({id:p.id,x:wx(x),z:wz(p.y),y:up*U,k:p.r/20,yaw:p.a ?? 0,roll:0,a,tone:golden})
    }
    for (const [,run] of crowd.sort((a, b) => a[0]-b[0])) run()
    for (const p of g.pets) {
      if (ultimate(p)) { mighty.above[p.kind]?.(p); if (!['queen','egg'].includes(p.kind)) continue }
      if (own3d.above[p.kind]) { own3d.above[p.kind](p); continue }
      stand(p.y ?? hero.y)
      if (['oath','curtain'].includes(p.kind)) { fly(9); b.ctx.translate(0,hero.r*.6) }
      if (p.kind==='cross' && p.o) { fly(9); b.ctx.translate(0,p.o.r*.3+(p.o.air || 0)) }
      if (p.kind==='lens' && p.o) stand(Math.max(p.y,p.o.y))
      extra.above[p.kind]?.(p)
      if (p.kind==='stop') { lie(1); shape([[0,0],[g.width,0],[g.width,g.height],[0,g.height]],shade('#8f7fe0',.16)) }
      stand(hero.y)
      stand(p.y ?? hero.y)
      if (p.kind==='storm') { fly(); for (let i = 0; i<5; i++) { const c = -p.left*7+i*TAU/5; for (const r of [.55,1]) { const q = ahead(p,c+r,p.r*r-8); hoop(q.x,q.y,13,'#eef2ff',3.5,.4,c+r+.6) } } }
      if (p.kind==='thing' && p.high) token(p)
      if (p.kind==='firefly') { glow(p.x,p.y-14,16,'#ffe89a80'); ball(p.x,p.y-14,4.5,'#ffe89a'); const f = calm ? 1 : Math.sin(g.time*34); for (const s of [-1,1]) line(p.x,p.y-16,p.x+s*(5+f),p.y-22,'#f4f1ff',2.2) }
      if (p.kind==='spikes') { fly(); p.k.forEach((t, i) => {
        if (t>0) return
        const c = p.a+i*TAU/3, m = ahead(p,c,p.r), k = calm ? 1 : clamp(-t/.25,.2,1)
        solid([0,2.45,-2.45].map((s, i) => { const q = ahead(m,c+s,(i ? 8 : 15)*k); return [q.x,q.y] }),'#ffdc94')
      }) }
      if (p.kind==='counter' || p.kind==='mirror') { lie(); under(p.x,p.y,13); b.flat(air); b.image(self,p.x,p.y-10,45,p.kind==='counter' ? Math.cos(hero.look ?? 0)>0 : Math.cos(p.a ?? 0)<0,'',p.kind==='counter' ? .5 : .55) }
    }

    // --- In the air -----------------------------------------------------------------------------------

    const bolts = own.bolts ??= new WeakMap() // when and where a shot of yours has begun
    for (const s of g.bolts) {
      const a = s.q ? Math.atan2(s.vy,s.vx) : angle(s,s.o), k = s.q ? Math.min(s.speed*.05,Math.max(2,(s.way ?? 99)-16)) : 17 // a beam begins at the weapon, not behind the back
      fly()
      if (own3d.flying[s.look]) { own3d.flying[s.look](s,a); continue }
      if (extra.flying[s.look]) { if (['pin','letter'].includes(s.look)) stand(s.y+chest); extra.flying[s.look](s,a); continue }
      const q = ahead(s,a,-k)
      if (s.look==='marble') { ball(s.x,s.y,s.r,s.c); continue }
      if (s.look==='plane') { const n = ahead(s,a,13), l = ahead(s,a+2.5,11), r = ahead(s,a-2.5,11), m = ahead(s,a,-5); solid([[n.x,n.y],[l.x,l.y],[m.x,m.y],[r.x,r.y]],s.c); line(n.x,n.y,m.x,m.y,'#a9a4d6',1.6); continue }
      if (s.look==='spike') { solid([0,2.5,-2.5].map((c, i) => { const q = ahead(s,a+c,i ? 9 : 15); return [q.x,q.y] }),s.c); continue }
      if (s.look==='wave') { // a wide front that rolls ahead
        for (const [d,w,f] of [[-24,6,.14],[-12,8,.3],[0,5.5,1]]) { const m = ahead(s,a,d-s.r*1.1), from = a-.12*TAU; d ? arc(m.x,m.y,s.r*1.45,shade(s.c,f),w,.24,from) : hoop(m.x,m.y,s.r*1.45,white,w,.24,from) }
        continue
      }
      // The attacks of your figure begin at its weapon. When it had to get ready first, they catch up.
      const mine = s.first && s.o, at = {x:s.x,y:s.y}
      if (mine) {
        const from = bolts.get(s) ?? {t:g.time,late:how.shot===g.time ? how.late : 0,x:hero.x,y:hero.y}, age = g.time-from.t
        bolts.set(s,from)
        if (age<from.late) continue
        const k = clamp((age-from.late)/.1,0,1), near = ahead(from,angle(from,s.o),20)
        if (from.late) Object.assign(at,{x:near.x+(s.x-near.x)*k,y:near.y+(s.y-near.y)*k})
        if (dist(at,from)<19) continue
        swift(at.x,at.y,a,s.speed ?? 0,s.r+1,s.c,dist(at,from)-19)
        if (self==='hero:hunter') { glow(at.x,at.y,s.r*3.4,shade(s.c,.32)); lie(); under(at.x,at.y,7,.3); bodies.push({id:'arrow',x:wx(at.x),z:wz(at.y),y:chest*U,k:1.05,yaw:a,roll:0,a:1,flat:1,tone:s.c==='#ffdc94' ? golden : none}); continue }
        const crit = s.c==='#ffdc94', wide = {bulwark:16,dancer:14}[g.kit.id]
        // Who fights from close by sends no shot, only the gust of the stroke
        if (wide) { const m = ahead(at,a,-wide); glow(at.x,at.y,wide,shade(s.c,.3)); hoop(m.x,m.y,wide,crit ? s.c : '#eef4ff',crit ? 6 : 4.5,.26,a-.13*TAU); continue }
        // The others throw the light they had in their hand
        const c = crit ? s.c : {weaver:'#ffc4f4',swarm:'#e6ff9e',time:'#d9c2ff'}[g.kit.id] ?? s.c, r = s.r+1.6
        glow(at.x,at.y,r*3.2,shade(c,.45))
        fly(chest+r*.7); tail(at.x,at.y,a,22,r*.8,shade(c,.55)); fly()
        ball(at.x,at.y,r,c)
        continue
      }
      glow(s.x,s.y,s.r*3.4,shade(s.c,.4))
      const r = Math.max(3.4,s.r)
      if (k>6) fly(chest+r*.7)
      swift(s.x,s.y,a,s.speed ?? 0,r,s.c,s.q ? (s.way ?? 99)-16 : 99); fly()
      if (k>6) { fly(chest+r*.7); tail(s.x,s.y,a,k*1.15,r*.74,mix(s.c,.22),true); fly() }
      ball(s.x,s.y,r,s.c)
      if (s.q) disc(s.x,s.y,s.r*.5,white)
    }
    for (const s of g.shots) {
      fly()
      const a = Math.atan2(s.vy,s.vx)
      if (s.look==='boomerang') { hoop(s.x,s.y,s.r*.8,s.c,5,.5,s.time*11); continue }
      lie(); under(s.x,s.y,s.r*.9,.4); fly()
      if (s.look==='spike') { solid([a,a+2.4,a-2.4].map((c, i) => { const q = ahead(s,c,s.r*(i ? 1.2 : 2)); return [q.x,q.y] }),s.c); ball(s.x,s.y,s.r*.3,'#fff3d6'); continue }
      if (s.look==='boulder') { bodies.push({id:'crumb2',x:wx(s.x),z:wz(s.y),y:0,k:s.r/15,yaw:a+Math.PI/2,roll:g.time*Math.min(14,Math.hypot(s.vx,s.vy)/s.r/1.27),a:1,tone:'#b09677ff'}); continue }
      fly(chest+s.r*.7); swift(s.x,s.y,a,Math.hypot(s.vx,s.vy),s.r,s.c); tail(s.x,s.y,a,s.r*3.2,s.r*.78,shade(s.c,.5)); fly()
      ball(s.x,s.y,s.r,s.c)
    }
    for (const f of g.fx) {
      const t = clamp(f.left/f.end,0,1)
      if (f.kind==='strike' || f.plain) continue
      if (f.kind==='ult') { mighty.over(f); continue }
      if (own3d.effects[f.kind]) { own3d.effects[f.kind](f,t); continue }
      if (extra.effects[f.kind]) { if (f.kind==='flash') lie(1); else if (f.kind==='sky') fly(20); else stand(f.y); extra.effects[f.kind](f,t); continue }
      if (f.kind==='flung') { // it flies off, bounces off the edge, comes to rest and is gone
        const s = 1-t, way = f.far*(1-(1-s)**2.4), x = fold(f.x+Math.cos(f.a)*way,f.r,g.width-f.r), y = fold(f.y+Math.sin(f.a)*way,f.r,g.height-f.r), up = Math.abs(Math.sin(Math.min(1,s*1.18)*Math.PI*1.5))*46*(1-s)**1.3, a = Math.min(1,t/.22)
        stand(y)
        if (s<.17) { const k = .55+.45*Math.min(1,s/.05); solid(Array.from({length:16},(_, i) => { const c = i/16*TAU+f.seed, q = ahead({x:f.x,y:f.y-f.r},c,(i%2 ? .9 : 1.65)*f.r*k); return [q.x,q.y] }),'#fff3d0',Math.min(1,(.17-s)/.06)) }
        fly(up+f.r)
        if (s<.45) for (const i of [-1,0,1]) { const c = ahead({x,y},f.a+TAU/4,i*f.r*.55), e = ahead(c,f.a,-(46+(i ? 0 : 26))*(1-s/.45)), n = ahead(c,f.a,-f.r*.7); line(n.x,n.y,e.x,e.y,shade(white,.6*(1-s/.45)),2.6) }
        lie(); disc(x,y,f.r*.9,shade('#070815',.6*a))
        bodies.push({id:f.id,x:wx(x),z:wz(y),y:up*U,k:f.r/20*(.35+.65*a),yaw:.4,roll:f.turn*(1-(1-s)**2),a:1,tone:s<.09 ? struck : none})
        continue
      }
      if (f.kind==='crumbs') { // clay that a very strong hit has knocked off
        if (calm) continue
        const s = flower(f)
        if (s && s.r>4) bodies.push({id:'splash',x:wx(s.x),z:wz(s.y),y:(f.up+f.r*.9)*U,k:s.r/20,yaw:0,roll:f.seed*TAU,a:1,tone:none})
        for (const p of crumbs(f)) {
          if (p.r<1.3) continue
          lie(); under(p.x,p.y,p.r*1.2,.5*Math.max(.3,1-p.up/60))
          bodies.push({id:'crumb'+p.i%3,x:wx(p.x),z:wz(p.y),y:(p.up+3+p.r*.75*p.flat)*U,k:p.r/20,yaw:p.turn,roll:0,a:1,flat:p.flat,tone:f.c.slice(0,7)+'ff'})
        }
        continue
      }
      if (f.kind==='pic') { const k = calm ? 1 : clamp((1-t)/.16,0,1), s = k*k*(3-2*k); stand(hero.y); stamp(f.id,hero.x,hero.y-96+(1-s)*10,24*(.7+.3*s),Math.min(1,s+.1,t/.25)); continue }
      if (f.kind==='word') {
        const pop = calm ? 1 : f.crit ? 1+.35*Math.max(0,t-.72)/.28 : 1
        words.push({p:[wx(f.x),(14+(calm ? 0 : (f.end-f.left)*rise))*Math.cos(tilt)*U,wz(f.y)-(calm ? 0 : (f.end-f.left)*rise)*Math.sin(tilt)*U],text:f.text,c:f.c,size:f.size*pop,a:Math.min(1,t*2.4)})
        continue
      }
      if (f.kind==='bits') { // splinters
        stand(f.y)
        if (calm) { arc(f.x,f.y-10,f.r*(2-t),shade(f.c,t),2); continue }
        for (let i = 0; i<f.n; i++) {
          const a = (i+f.seed)*2.399, d = f.r*(.4+(i%5)*.42)*(1-t*t)+f.r*.4, s = (2+i%3)*t+.8, x = f.x+Math.cos(a)*d, y = f.y-14+Math.sin(a)*d*.8+18*(1-t)**2
          if (s<1.5) continue // before that it would only be a black dot
          disc(x,y,s*1.15+1.7,ink); disc(x,y,s*1.15,i%4 ? f.c : white)
        }
        continue
      }
      if (f.kind==='bolt') { fly(); lightning(f.x,f.y,f.tx,f.ty,shade(f.c,t*.6),7*t,f.seed); lightning(f.x,f.y,f.tx,f.ty,shade(white,t),2.5,f.seed); continue }
      if (f.kind==='star') { lie(1); disc(f.x,f.y,f.r*(1-t),shade(f.c,.35*t)); arc(f.x,f.y,f.r*(1-t),shade(f.c,t),2.5); stand(f.y); line(f.x-34,f.y-170,f.x-34*t,f.y-170*t,shade(white,t),3); continue }
      if (f.kind==='link' || f.kind==='streak' || f.kind==='aim') {
        fly()
        if (f.kind==='link') line(f.x+(f.tx-f.x)*(1-t)*.9,f.y+(f.ty-f.y)*(1-t)*.9,f.tx,f.ty,shade(f.c,t),4)
        else if (f.run && !calm) { // you were there a moment ago: the trail catches up with you
          const s = (1-t)**2, x = f.x+(f.tx-f.x)*s, y = f.y+(f.ty-f.y)*s
          b.leaf(x,y,f.tx,f.ty,30*(.45+.55*t),shade(f.c,.8*t),2)
        } else if (f.kind==='streak') line(f.x,f.y,f.tx,f.ty,shade(f.c,t*.6),12*t*(f.wide ?? 1))
        else line(f.x,f.y,f.tx,f.ty,shade(f.c,.6),2)
        continue
      }
      lie(1)
      if (f.kind==='burst') { disc(f.x,f.y,f.r*(1.02-.3*t),shade(f.c,.2*t)); arc(f.x,f.y,f.r*(1.02-.3*t),shade(f.c,.8*t),2.5) }
      else arc(f.x,f.y,f.r*(f.kind==='mark' ? t : 1-t),shade(f.c,t),3)
    }
    if (aim) { lie(1); line(hero.x,hero.y,aim.x,aim.y,'#ffffff66',2); arc(aim.x,aim.y,8,mint) }
    return {place:place.id,me,foes,bodies,bars,words:[...words,...b.words],stamps:b.stamps,tags,
      rocks:g.rocks.map(k => [wx(k.x),wz(k.y),k.r*U,k.turn]),dark:g.twist?.dark || g.way?.dark ? Math.min(g.width,g.height)*.5*U : 0}
  }
  return {show,ground,air,wx,wz,size}
}
export { ARC, U }
