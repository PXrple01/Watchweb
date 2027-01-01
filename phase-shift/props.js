// What items put on the field: companions, things that fall or fly, and marks on enemies.
// draw.js hands over its brushes, so everything here has the same thick black outline.
// p.kind, b.look and f.kind say who gets drawn. How they move stands in large.js and small.js.
import { ink } from './ink.js'
import { TAU, ahead, angle, clamp, dist } from './math.js'
import { runeAt } from './ults.js'

const white = '#ffffff', paper = '#f4f1ff', shadow = '#07081599'

export function props(c, g, {disc, arc, line, shape, oval, ball, stick, hoop, solid, stamp, image, shade, calm, self}) {
  const {hero} = g, time = calm ? 0 : g.time
  const at = ({x, y}, ...list) => list.map(([a,d]) => { const q = ahead({x,y},a,d); return [q.x,q.y] })
  const star = (x, y, r, fill, a = 1) => solid(at({x,y},...Array.from({length:10},(_, i) => [i*TAU/10-TAU/4,i%2 ? r*.46 : r])),fill,a)
  // Draws something around its own middle, turned and stretched
  const local = (x, y, a, kx, ky, run) => { c.save(); c.translate(x,y); c.rotate(a); c.scale(kx,ky); run(); c.restore() }
  const tile = (x, y, w, h, fill, a) => solid([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,a)
  const wedge = (x, y, r, a, wide, fill) => { c.beginPath(); c.moveTo(x,y); c.arc(x,y,r,a-wide,a+wide); c.closePath(); c.fillStyle = fill; c.fill() }
  const envelope = (x, y, k = 1, a = 0) => local(x,y,a,k,k,() => { tile(-9,-6,18,12,'#fff3dc'); line(-9,-6,0,1.5,'#8d7a66',1.6); line(9,-6,0,1.5,'#8d7a66',1.6) })
  const loop = (x, y, rx, ry, col, w) => { c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
  // One of the four suits: hearts, spades, diamonds, clubs
  const leaf = (x, y, s, up) => { c.beginPath(); c.moveTo(x,y+s*up); c.bezierCurveTo(x-s*1.7,y-s*.1*up,x-s*.9,y-s*1.3*up,x,y-s*.45*up); c.bezierCurveTo(x+s*.9,y-s*1.3*up,x+s*1.7,y-s*.1*up,x,y+s*up); c.fill() }
  function suit(n, x, y, s) {
    c.fillStyle = n%2 ? '#2a2350' : '#e23b52'
    if (n===0) leaf(x,y,s,1)
    if (n===2) shape([[x,y-s*1.15],[x+s*.85,y],[x,y+s*1.15],[x-s*.85,y]],c.fillStyle)
    if (n===1) leaf(x,y-s*.15,s,-1)
    if (n===3) for (const [u,v] of [[0,-.55],[-.55,.2],[.55,.2]]) disc(x+u*s,y+v*s,s*.5,c.fillStyle)
    if (n%2) shape([[x,y],[x+s*.35,y+s*1.1],[x-s*.35,y+s*1.1]],c.fillStyle)
  }

  // a: how much of it you see, it fades at its end
  const ground = {
    // --- the second ultimate abilities, see ults.js ---
    scope:p => { // where the giant arrow will fly
      const k = clamp(1-p.left/.7,0,1), far = Math.hypot(g.width,g.height), w = g.by('r','wide')
      for (const s of [-1,1]) { const q = ahead(p,p.a+TAU/4*s,w*(2.2-1.2*k)), e = ahead(q,p.a,far); line(q.x,q.y,e.x,e.y,shade(p.c,.25+.45*k),2) }
    },
    bigclock:(p, a) => { // a clock as large as a room
      disc(p.x,p.y,p.r,shade('#ffd98a',.09*a))
      hoop(p.x,p.y,p.r,shade('#ffd98a',.95*a),4,1,0,a)
      for (let i = 0; i<12; i++) { const b = i/12*TAU, [q,e] = at(p,[b,p.r*(i%3 ? .87 : .8)],[b,p.r*.94]); line(...q,...e,shade('#fff0cc',(i%3 ? .55 : .95)*a),i%3 ? 3 : 6) }
      for (let i = 0; i<p.n; i++) {
        const b = p.a+i/p.n*TAU
        wedge(p.x,p.y,p.r*.95,b-.16,.16,shade('#ffd98a',.16*a))
        solid(at(p,[b+TAU/2,p.r*.14],[b+.04,p.r*.62],[b+.055,p.r*.66],[b,p.r*.93],[b-.055,p.r*.66],[b-.04,p.r*.62]),shade('#fff0cc',a),a)
      }
      ball(p.x,p.y,8,shade('#ffd98a',a),a)
    },
    bull:({o}) => {
      if (!o || o.gone>0) return
      const r = o.r*1.6, y = o.y+o.r*.9
      oval(o.x,y,r+2.6,r*.42+2.6,ink)
      for (const [k,col] of [[1,'#ff5f6f'],[.7,paper],[.4,'#ff5f6f']]) oval(o.x,y,r*k,r*.42*k,col)
    },
    starlet:(p, a) => {
      const next = g.pets.find(q => q.kind==='starlet' && q!==p)
      if (next) line(p.x,p.y,next.x,next.y,shade('#cfe0ff',.2*a),2)
      star(p.x,p.y,11,shade('#cfe0ff',a),a)
    },
    torch:p => {
      const light = c.createRadialGradient(p.x,p.y,20,p.x,p.y,330)
      light.addColorStop(0,'#fff3b03d')
      light.addColorStop(1,'#fff3b000')
      wedge(p.x,p.y,330,p.a,.42,light)
    },
    webs:p => { for (const [a,b] of p.k) {
      const n = Math.round(dist(a,b)/24), side = angle(a,b)+TAU/4, spot = (t, k) => ahead({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},side,k*(8+14*(2*t-1)**2))
      for (const k of [-1,0,1]) { c.beginPath(); for (let i = 0; i<=n; i++) { const q = spot(i/n,k); c.lineTo(q.x,q.y) } c.strokeStyle = shade(paper,k ? .5 : .36); c.lineWidth = 1.6; c.stroke() }
      for (let i = 1; i<n; i++) { const q = spot(i/n,-1), r = spot(i/n,1); line(q.x,q.y,r.x,r.y,shade(paper,.32),1.2) }
    } },
    suck:(p, a) => { for (let i = 0; i<3; i++) { const k = 1-(time*.9+i/3)%1; arc(p.x,p.y,p.r*k,shade('#bfe9ff',.45*a*Math.min(1,k*3,(1-k)*5)),2.5,.42,time*2+i*2) } arc(p.x,p.y,p.r,shade('#bfe9ff',.22*a),1.5) },
    train:p => { // rails, a moment before the train is there
      const a = Math.min(1,(p.life-p.left)/.15,p.left/.3)
      for (let x = 14; x<g.width; x+= 36) line(x,p.y-20,x,p.y+20,shade('#5b4c78',.7*a),6)
      for (const s of [-1,1]) { line(0,p.y+s*13,g.width,p.y+s*13,shade(ink,a),7); line(0,p.y+s*13,g.width,p.y+s*13,shade('#c9c4dc',a),3) }
    }
  }

  // Between everyone else, those in front hide those behind
  const stand = {
    wreck:p => {
      for (let i = 1; i<8; i++) { const x = hero.x+(p.x-hero.x)*i/8, y = hero.y+(p.y-hero.y)*i/8; disc(x,y,4.8,ink); disc(x,y,2.5,'#c3bfd6') }
      oval(p.x,p.y+p.r*.8,p.r,p.r*.36,shadow)
      ball(p.x,p.y-3,p.r,'#55536e')
      disc(p.x-p.r*.34,p.y-3-p.r*.36,p.r*.3,'#918eac')
    },
    rabbit:p => {
      const s = Math.cos(p.a)<0 ? -1 : 1, y = p.y-7-(calm ? 0 : (p.hop ?? 0)*15)
      oval(p.x,p.y+7,12,4,shadow)
      for (const e of [0,5]) stick(p.x+s*(9-e),y-8,p.x+s*(5-e*1.4),y-23,paper,4.5)
      ball(p.x-s*13,y+2,3.5,white)
      ball(p.x-s*3,y,9.5,paper)
      ball(p.x+s*8,y-6,7,paper)
      disc(p.x+s*3,y-3,6,paper)
      disc(p.x+s*10,y-7,1.7,ink)
    },
    tower:p => { // it folds out of an open book
      const k = calm ? 1 : clamp(Math.min((p.life-p.left)/.35,p.left/.25),0,1), h = 46*k, {x,y} = p
      oval(x,y+9,27,8,shadow)
      solid([[x-25,y+7],[x-21,y-4],[x,y+1],[x+21,y-4],[x+25,y+7],[x,y+12]],'#8a63dc')
      shape([[x-20,y+3],[x-17,y-4],[x,y+1],[x+17,y-4],[x+20,y+3],[x,y+8]],paper)
      if (h<4) return
      solid([[x-11,y+3],[x-11,y-h*.7],[x-14,y-h*.7],[x,y-h],[x+14,y-h*.7],[x+11,y-h*.7],[x+11,y+3]],'#fff3dc')
      shape([[x,y+4],[x,y-h*.7],[x+11,y-h*.7],[x+11,y+3]],'#e6d3ab')
      shape([[x-14,y-h*.7],[x,y-h],[x+14,y-h*.7]],'#ff8fa6')
      disc(x,y-h*.42,3.2,ink)
    },
    snow:p => {
      oval(p.x,p.y+p.r*.75,p.r,p.r*.36,shadow)
      ball(p.x,p.y-p.r*.2,p.r,'#dcebff')
      disc(p.x-p.r*.14,p.y-p.r*.36,p.r*.78,'#f6fbff')
      for (let i = 0; i<3; i++) { const q = ahead({x:p.x,y:p.y-p.r*.2},p.a+i*TAU/3,p.r*.56); disc(q.x,q.y,p.r*.13,'#b4cfee') }
    },
    shade:p => { oval(p.x,p.y+12,13,5,shadow); image(self,p.x,p.y-10,45,Math.cos(p.a ?? 0)<0,'#6f5fd6b0',.62) }
  }

  const above = {
    oath:p => { // every hit it has caught shines on the ring
      const x = hero.x, y = hero.y-hero.r*.6, r = hero.r*3.3
      disc(x,y,r,shade('#ffd68a',.12))
      hoop(x,y,r,'#ffd68a',4)
      for (let i = 0; i<p.n; i++) { const q = ahead({x,y},i/12*TAU-TAU/4,r); ball(q.x,q.y,4,white) }
    },
    choir:p => {
      for (let i = 0; i<p.n; i++) {
        const q = runeAt(g,p,i), y = q.y-8+3*Math.sin(time*3+i*2), a = Math.min(1,p.left/.4)
        oval(q.x,q.y+12,8,3,shadow)
        solid([[q.x,y-12],[q.x+8.5,y],[q.x,y+12],[q.x-8.5,y]],shade('#cf9bff',a),a)
        line(q.x,y-5,q.x,y+5,shade(white,a),2.4); line(q.x-3.5,y-1,q.x+3.5,y-1,shade(white,a),2.4)
      }
    },
    curtain:p => hoop(hero.x,hero.y-hero.r*.6,hero.r*2.9,'#ff8fa6',2.5,p.left/4),
    egg:p => {
      const k = calm ? 1 : clamp((g.time-p.born)/.2,.2,1), late = clamp(1-p.left/.35,0,1), x = p.x+(calm ? 0 : Math.sin(time*46)*2*late), r = (8+2.5*late)*k
      for (const [d,fill] of [[2.6,ink],[0,'#dff2bd']]) { c.beginPath(); c.ellipse(x,p.y-3,r*.82+d,r+d,0,0,TAU); c.fillStyle = fill; c.fill() }
      disc(x-r*.25,p.y-5,r*.2,'#8fbf62'); disc(x+r*.3,p.y,r*.24,'#8fbf62'); disc(x-r*.1,p.y+r*.3,r*.15,'#8fbf62')
    },
    cross:({o, k}) => {
      if (!o || o.gone>0) return
      const p = {x:o.x,y:o.y-o.r*.3-(o.air || 0)}, r = o.r*(2.5-1.1*k), col = k<1 ? paper : '#ff5f74'
      for (let i = 0; i<4; i++) { const [[x,y],[u,v]] = at(p,[i*TAU/4+(1-k)*.7,r],[i*TAU/4+(1-k)*.7,r+9]); stick(x,y,u,v,col,3) }
      if (k>=1) hoop(p.x,p.y,r,col,2.5)
    },
    lava:p => {
      const s = calm ? 0 : Math.sin(g.time*5+p.life)*.12
      oval(p.x,p.y+p.r+7,p.r*.8,4,shadow)
      local(p.x,p.y,0,1+s,1-s,() => { ball(0,0,p.r,'#ff5fae'); disc(0,-1,p.r*.72,'#ff9ccd'); disc(-4,-5,3.4,'#fff0f7') })
    },
    lens:p => {
      const y = p.y-34, {o} = p
      if (o && o.hp>0) {
        const ty = o.y-o.r*.3-(o.air || 0), w = 2+5*p.k
        line(p.x,y,o.x,ty,shade(ink,.6),w+4.5)
        line(p.x,y,o.x,ty,p.k>.66 ? '#ff9d3c' : p.k>.33 ? '#ffc95a' : '#ffe9a0',w)
        line(p.x,y,o.x,ty,white,w*.35)
        disc(o.x,ty,w*1.3,'#fff6d6')
      }
      stamp('brennglas',p.x,y,14)
    },
    train:p => {
      const s = p.way, y = p.y-14, body = (x, w, h, col) => tile(p.x+s*x-(s<0 ? w : 0),y-h+24,w,h,col)
      for (let i = 0; i<4; i++) disc(p.x-s*(24+i*34)+s*20,y-40-i*7,7+i*2.5,shade('#eafffb',.5-.11*i))
      for (const x of [-172,-92]) { body(x,70,40,'#6fd3c4'); for (const u of [10,32,52]) { const w = p.x+s*(x+u); disc(w+s*4,y-1,6,ink); disc(w+s*4,y-1,4,'#fff3b0') } }
      body(-14,34,50,'#6fd3c4')
      body(20,42,32,'#a8f0e4')
      body(40,10,46,'#4fa3a5')
      disc(p.x+s*3,y-9,7,ink)
      disc(p.x+s*3,y-9,5,'#fff3b0')
      for (const x of [-154,-120,-74,-40,-2,24,46]) ball(p.x+s*x,y+27,6,'#3c3a55')
      ball(p.x+s*64,y+8,5,'#fff3b0')
    },
    flood:p => {
      const n = 26, edge = (d, h, s) => Array.from({length:n+1},(_, i) => [p.x+p.way*(d+Math.sin(i*.85+s+time*5)*h),i/n*(g.height+60)-30]), front = edge(12,8,0)
      solid([...front,...edge(-84,9,2).reverse()],'#3c86db')
      shape([...edge(-12,7,.4),...edge(-52,9,2.4).reverse()],'#78bdfb')
      const foam = front.map(([x,y], i) => [x-p.way*3,y,11+i%3*2.5])
      for (const [x,y,r] of foam) disc(x,y,r+2.6,ink)
      for (const [x,y,r] of foam) disc(x,y,r,white)
      for (const [x,y,r] of foam) disc(x-p.way*5,y+2,r*.7,'#d3eaff')
    }
  }

  // The carpet lies under your feet
  function rug() {
    const {x,r} = hero, y = hero.y+r*.95-(calm ? 0 : Math.sin(g.time*3)*1.2), w = r*1.9, h = r*.62
    const cloth = k => [[x-w*k-4,y+h*k],[x-w*k+7,y-h*k],[x+w*k+4,y-h*k],[x+w*k-7,y+h*k]]
    for (const k of [-.8,-.27,.27,.8]) for (const s of [-1,1]) line(x+s*w,y+h*k,x+s*(w+8),y+h*k+1,'#ffdc94',2.4)
    solid(cloth(1),'#c23b5c')
    shape(cloth(.68),'#ffdc94')
    shape(cloth(.48),'#7a3aa8')
  }

  // a: the direction it flies in
  const flying = {
    arrow:(b, a) => { // the Master Shot
      const w = b.r
      for (const [d,k] of [[-2.6,.3],[-1.5,.5]]) for (const s of [-1,1]) { const q = ahead(ahead(b,a+TAU/4*s,w*.55),a,w*d), e = ahead(q,a,-w*3.4); line(q.x,q.y,e.x,e.y,shade(b.c,k),w*.22) }
      const [t1,t2] = at(b,[a+TAU/2,w*4.4],[a,w*.4])
      line(...t1,...t2,ink,w*.62+6); line(...t1,...t2,b.c,w*.62); line(...t1,...t2,white,w*.2)
      solid(at(b,[a,w*1.9],[a+2.3,w*1.25],[a+TAU/2,w*.35],[a-2.3,w*1.25]),b.c)
      solid(at(b,[a,w*1.5],[a+2.1,w*.45],[a-2.1,w*.45]),white,0)
    },
    pin:b => local(b.x,b.y,b.way/26,1,1,() => image(b.id,0,0,b.r*3.2,false,'',1)),
    domino:(b, a) => local(b.x,b.y,a+time*9,1,1,() => { tile(-5,-9,10,18,paper); line(-5,0,5,0,ink,1.6); disc(0,-4.5,1.7,ink); for (const s of [-1,1]) disc(s*2.4,4.5+s*1.6,1.6,ink) }),
    chunk:b => { solid(at(b,...[1,.82,1.05,.86,1,.78].map((k, i) => [b.way/40+i*TAU/6,b.r*1.25*k])),'#a7a1c0'); disc(b.x-3,b.y-4,b.r*.4,'#d8d3ea') },
    ribbon:(b, a) => local(b.x,b.y,a,1,1,() => { solid([[13,-5],[13,5],[-15,5],[-9,0],[-15,-5]],b.c); line(9,-4,9,4,'#ffd1e4',2) }),
    dove:(b, a) => {
      const s = Math.cos(a)<0 ? -1 : 1, w = calm ? 15 : 14+Math.sin(g.time*13)*6, {x,y} = b
      solid([[x+s*3,y-3],[x-s*7,y-3],[x-s*2,y-3-w]],'#c9d8f7')
      solid([[x-s*19,y-5],[x-s*16,y+3],[x-s*4,y+6],[x+s*7,y+5],[x+s*12,y-2],[x+s*3,y-5],[x-s*9,y-2]],white)
      ball(x+s*11,y-5,5.5,white)
      disc(x+s*13,y-6,1.6,ink)
      solid([[x+s*6,y-1],[x-s*7,y],[x-s*8,y-1-w]],'#e8efff')
      envelope(x+s*21,y+2,.7,s*.2)
    },
    letter:(b, a) => envelope(b.x,b.y,.9,Math.sin(a)*.4),
    corn:b => { const k = [[0,0,5],[4.5,-3.5,4],[-4.5,-2.5,4.2]]; for (const [x,y,r] of k) disc(b.x+x,b.y+y,r+2.4,ink); for (const [x,y,r] of k) disc(b.x+x,b.y+y,r,'#fff6d8'); disc(b.x,b.y+1,2.2,'#ffc95a') }
  }

  // t runs from 1 to 0
  const effects = {
    drop:(f, t) => { // something falls from the sky, a parcel hangs from a parachute
      const h = f.slow ? 170*t : 250*t*t, k = 1-t*.6
      oval(f.x,f.y+10,20*k,7*k,shade('#070815',.25+.4*(1-t)))
      if (f.slow) {
        const y = f.y-h-52
        for (const s of [-1,1]) line(f.x+s*19,y,f.x+s*7,y+30,ink,2)
        c.beginPath(); c.arc(f.x,y,24,Math.PI,TAU); c.closePath(); c.strokeStyle = ink; c.lineWidth = 5; c.stroke(); c.fillStyle = '#ff8fa6'; c.fill()
        wedge(f.x,y,24,-TAU/4,.36,paper)
      }
      stamp(f.id,f.x,f.y-h-9,21)
    },
    rocket:(f, t) => {
      const y = f.y-330*(1-t)**1.4, a = Math.min(1,t*3)
      for (let i = 1; i<5; i++) disc(f.x+Math.sin(i*2.4)*3,y+16+i*11,4.4-i*.7,shade(i<3 ? '#ffdc94' : paper,.75*a))
      stick(f.x,y+7,f.x,y-5,shade('#ff5f74',a),8,a)
      solid([[f.x-7,y-6],[f.x+7,y-6],[f.x,y-17]],shade(paper,a),a)
    },
    bloom:(f, t) => {
      const k = (1-t)**.55, a = Math.min(1,t*2.2)
      for (let i = 0; i<12; i++) {
        const [[x,y],[u,v]] = at(f,[i*TAU/12,f.r*k*(i%2 ? .5 : .62)],[i*TAU/12,f.r*k*(i%2 ? .8 : 1)])
        stick(x,y,u,v,shade(i%2 ? white : f.c,a),3.6,a)
      }
      if (t>.6) disc(f.x,f.y,f.r*.4*(1-t)*2.5,shade(white,(t-.6)*2))
    },
    sky:(f, t) => { // stars that are joined
      const a = Math.min(1,t*1.8)
      shape(f.k.map(p => [p.x,p.y]),shade(f.c,.3*a))
      f.k.forEach((p, i) => { const q = f.k[(i+1)%3]; stick(p.x,p.y,q.x,q.y,shade(white,a),3.4,a) })
      for (const p of f.k) star(p.x,p.y,13,shade('#fff6c9',a),a)
    },
    type:(f, t) => { // the key of a typewriter
      const s = calm ? 1 : 1+Math.max(0,t-.72)*2.4, a = Math.min(1,t*3)
      c.globalAlpha = a
      ball(f.x,f.y,17*s,'#3a3360')
      disc(f.x,f.y-1.5,13.5*s,paper)
      c.font = `700 ${Math.round(17*s)}px Jost,Manrope,sans-serif`
      c.fillStyle = '#2a2350'
      c.fillText(f.text,f.x,f.y-.5)
      c.globalAlpha = 1
    },
    spring:(f, t) => { // a boxing glove on a spring
      const d = Math.max(16,f.d)*Math.sin(Math.PI*Math.min(1,(1-t)*1.25+.05)), n = 9, a = f.a
      if (d<4) return
      const dots = Array.from({length:n+1},(_, i) => at(ahead(hero,a,d*i/n),[a+TAU/4,i && i<n ? (i%2 ? 7 : -7) : 0])[0])
      for (const [col,w] of [[ink,7],['#c9c4dc',3]]) { c.beginPath(); for (const [x,y] of dots) c.lineTo(x,y); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
      const q = ahead(hero,a,d+9), h = ahead(q,a-1.5,8)
      ball(h.x,h.y,5.5,'#e23b52')
      ball(q.x,q.y,12,'#ff5f6f')
      disc(q.x-3,q.y-4,4,'#ffb3ba')
    },
    card:(f, t) => {
      const k = 1-t, rise = calm ? 1 : 1-(1-Math.min(1,k/.3))**3, turn = calm ? 1 : clamp(Math.abs(Math.cos(Math.min(1,k/.3)*Math.PI*1.0)),.08,1)
      c.globalAlpha = Math.min(1,t*4)
      local(f.x,f.y-34-26*rise,0,turn,1,() => { tile(-14,-20,28,40,f.n===4 ? '#ff4d5f' : paper); if (f.n<4) suit(f.n,0,0,9.5) })
      c.globalAlpha = 1
    },
    flash:(f, t) => { wedge(f.x,f.y,f.r,f.a,.55,shade(white,.5*t)); wedge(f.x,f.y,f.r*.6,f.a,.55,shade(white,.35*t)) }
  }

  // What sticks to an enemy, below its feet and on its body
  function under(o) { if (o.hue) { const y = o.y+o.r*.9; loop(o.x,y,o.r*1.12,o.r*.4,ink,6); loop(o.x,y,o.r*1.12,o.r*.4,o.hue==='red' ? '#ff5f6f' : '#5fb4ff',3) } }
  function marks(o, y) {
    const p = {x:o.x,y}
    if (o.cut>0 && g.pets.some(p => p.kind==='curtain')) for (const s of [-.32,0,.32]) { // cuts that are going to burst
      const [q,e] = at({x:o.x+s*o.r,y:y+s*o.r*.4},[-2.2,o.r*.75],[.94,o.r*.75])
      line(...q,...e,ink,5.6); line(...q,...e,'#ff8fa6',2.6)
    }
    for (let i = 0; i<(o.cracks || 0); i++) {
      const a = [-2.2,-.5,1.1][i], [q,r,s] = at(p,[a,o.r*.1],[a+.5,o.r*.5],[a-.05,o.r])
      for (const [col,w] of [['#fff3d6',4.4],[ink,2.2]]) { line(...q,...r,col,w); line(...r,...s,col,w) }
    }
    if (o.tape>g.time) for (const i of [-1,0,1]) { loop(o.x,y+i*o.r*.42,o.r*(1.06-.12*i*i),o.r*.26,ink,5.4); loop(o.x,y+i*o.r*.42,o.r*(1.06-.12*i*i),o.r*.26,'#9a6a48',2.8) }
    for (let i = 0; i<(o.charges || 0); i++) { const [[u,v]] = at(p,[.5+i*TAU/8,o.r*1.04]); ball(u,v,3.3,'#ff5252') }
    if (o.letter?.to>g.time) envelope(o.x+o.r*.95,y-o.r*.95,.75,.2)
  }
  return {ground,stand,above,flying,effects,under,marks,rug}
}
