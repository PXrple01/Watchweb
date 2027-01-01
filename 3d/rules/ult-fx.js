// What the ultimate abilities look like. Every one of them has the same three parts: light and crumbs of clay are
// pulled in, then one clear strike, and then crumbs hop, get smaller and a mark on the ground fades.
//
// The rules only say what happens, with g.flair(look, where, more). Nothing here changes them or asks for luck.
// looks: jolt: everyone in reach wobbles · nudge: how far the camera leans in
import { TAU, ahead, angle, clamp, dist } from '../../phase-shift/math.js'
import { chance, soft } from '../../phase-shift/reel.js'
import { runeAt } from '../../phase-shift/ults.js'

const white = '#ffffff', out = k => 1-(1-clamp(k,0,1))**3
const mint = ['#5af4e1','#d6fff9','#2fbfae'], gold = ['#ffd68a','#fff1cf','#d79a4e'], clay = ['#d8ab74','#f0d3a2','#b07f50']
const violet = ['#cf9bff','#f1e2ff','#9a62e6'], rose = ['#ff8fa6','#ffe3ea','#e0557a'], moss = ['#b4e08c','#efffd2','#7fb552'], dusk = ['#d9b8ff','#ffe9b8','#a98be6'], sun = ['#ffd98a','#fff3d0','#d9b8ff']
const shells = ['#dff2bd','#8fbf62','#f4ffe0']
const travel = .28 // how long a strike needs to its edge
const tint = '#8f7fe0', tones = {mint,gold,violet,rose,moss,dusk,sun}

export const looks = {
  gather:{},pop:{},lull:{},loose:{nudge:.7},quake:{jolt:1,nudge:.5},clang:{},payback:{jolt:1,nudge:1},bloom:{jolt:1,nudge:.9},
  cut:{},finale:{nudge:.5},open:{},bow:{nudge:.7},rise:{jolt:.6,nudge:.6},chomp:{jolt:.6},sink:{},splat:{jolt:.8},resume:{},twelve:{jolt:1,nudge:1}
}
// How much larger the steps of an ultimate ability look
export const grand = g => 1+.07*(Math.max(1,g.ult)-1+!!g.mastered)

// A strike lets everyone wobble when its front comes by, like soft clay. Answers how they stand, as sway in reel.js.
export function jolt(g, o, calm) {
  if (!calm) for (const f of g.fx) {
    const k = f.kind==='ult' && f.r && looks[f.look].jolt
    if (!k) continue
    const d = dist(f,o), t = f.end-f.left-travel*Math.min(1,d/f.r)
    if (d>f.r+o.r || t<=0 || t>.6) continue
    const much = (o.boss ? .25 : 1)*k, tall = 1-.27*much*soft(t/.05)*Math.exp(-t*7)*Math.cos(t*17)
    return {lean:.22*much*soft(t/.08)*Math.exp(-t*5.5),tall,wide:1/Math.sqrt(tall),a:angle(f,o)}
  }
  return null
}
// From 0 to 1: how far the camera leans in now. One soft move for each strike.
export function nudge(g, calm) {
  let most = 0
  if (!calm) for (const f of g.fx) if (f.kind==='ult' && looks[f.look].nudge) { const t = f.end-f.left; most = Math.max(most,looks[f.look].nudge*soft(t/.07)*soft((.46-t)/.38)) }
  return most
}

// b: light(x, y, r, c, a) soft light on the ground · glow(x, y, up, r, c, a) the same in the air · wave(x, y, r, c, a, from) light that
// ends in a clear front · spot(x, y, r, c, a) and ring(x, y, r, c, a, w, part, from) flat on the ground · hoop(x, y, r, c, w, a) with a black
// line · belt(o, r, c, w, part, from, a) around a figure · ball(x, y, up, r, c) · rune(x, y, up, k, turn) · lane(x, y, tx, ty, r, c, a) a straight way ·
// blade(x, y, up, r, a, c, wide, part, alpha) a crescent that is thickest in the direction a · leaf(x, y, tx, ty, up, w, c, alpha, drop)
export function ults(b, g, calm) {
  const {hero} = g, time = calm ? 0 : g.time, big = grand(g)

  // --- What all of them are made of -------------------------------------------------------------------

  // Crumbs come in from r. k: 0 they are still far away, 1 all are there
  function pull(p, k, n, r, tones, up = 12, turn = 1.5, seed = .37) {
    if (calm || k<=0 || k>=1) return
    for (let i = 0; i<n; i++) {
      const u = chance(seed,i), own = clamp(k*1.5-.5*u,0,1)
      if (own<=0 || own>=1) continue
      const q = ahead(p,(i+u*.6)/n*TAU+turn*own,r*(.72+.28*u)*(1-own*own)), size = (2.6+2*chance(seed,i+40))*soft(own/.3)*soft((1-own)/.25)
      if (size>1.5) b.ball(q.x,q.y,up*own+9*Math.sin(own*Math.PI),size,tones[i%tones.length])
    }
  }
  // Crumbs fly off, hop once and get smaller. from: how far away from the middle they begin · a, wide: only to this side
  function hop(f, t, n, r, tones, {size = 1, high = 30, from = 0, wait = 0, long = .85, a = 0, wide = TAU} = {}) {
    if (!calm && t>wait) for (let i = 0; i<n; i++) {
      const u = chance(f.seed,i*3), v = chance(f.seed,i*3+1), e = (t-wait)/(long*(.72+.28*v))
      if (e>=1) continue
      const air = Math.min(1,e/.52), again = clamp((e-.52)/.26,0,1), q = ahead(f,a+((i+.2+u*.6)/n-.5)*wide,from+(r-from)*(.4+.6*v)*out(e*1.25))
      const s = (2.7+2.7*chance(f.seed,i*3+2))*size*soft((1-e)/.4)
      if (s>1.5) b.ball(q.x,q.y,4*high*(.55+.45*u)*(air*(1-air)+.2*again*(1-again)),s,tones[i%tones.length])
    }
  }
  // The one moment of bright light
  function flash(p, t, r, c, a = .75) {
    const k = soft((.42-t)/.36)*(calm ? .45 : 1)
    if (k<=0) return
    b.light(p.x,p.y,r*(calm ? 1 : .6+.4*out(t/.14)),c,a*k)
    if (!calm && t<.2) b.light(p.x,p.y,r*.55,white,.7*soft((.2-t)/.16))
  }
  // The strike runs to its edge and stays there for a moment. Answers how far it has come.
  function front(p, t, r, c, w = 5, end = .6) {
    const R = calm ? r : r*(.16+.84*out(t/travel)), a = soft((end-t)/(end*.6))
    if (a>0) { b.wave(p.x,p.y,R,c,.55*a,.45); b.hoop(p.x,p.y,R,c,w*(.45+.55*a),a) }
    return R
  }
  // One more ring, soft and late
  const last = (p, t, r, c, wait = .3, long = .55) => { const k = (t-wait)/long; if (k>0 && k<1) b.ring(p.x,p.y,calm ? r : r*(.55+.45*out(k)),c,.55*(1-k)*soft(k/.2),3.5*(1-k)+1) }
  // Petals tumble to the ground
  function petals(f, t, n, r, tones, long = 1, from = 0) {
    if (!calm) for (let i = 0; i<n; i++) {
      const u = chance(f.seed,i*3), v = chance(f.seed,i*3+1), e = t/(long*(.7+.3*v))
      if (e>=1) continue
      const q = ahead(f,(i+u*.7)/n*TAU,from+(r-from)*(.35+.65*v)*out(e*1.5)), turn = u*TAU+e*(3+3*v), l = (6.5+3*chance(f.seed,i*3+2))*soft((1-e)/.35), d = ahead({x:0,y:0},turn,l)
      if (l>3) b.leaf(q.x-d.x,q.y-d.y,q.x+d.x,q.y+d.y,2+(30+14*u)*Math.sin(Math.min(1,e*1.15)*Math.PI),l*.95,tones[i%tones.length],1)
    }
  }
  const held = (left, age, come = .3, go = .35) => soft(age/come)*soft(left/go)

  // --- While they last: g.pets ------------------------------------------------------------------------

  const ground = {
    // Phase Storm: you stand in the eye of a calm whirl of wind
    fury:p => { const s = held(p.left,4-p.left); b.light(hero.x,hero.y,96*big,mint[0],.42*s); b.ring(hero.x,hero.y,72*big,mint[1],.2*s,2) },
    // Master Shot: the way of the arrow, it gets narrow and bright
    scope:p => {
      const k = clamp(1-p.left/.7,0,1), w = g.by('r','wide'), s = w*(2.3-1.3*soft(k)), far = g.ahead(p,p.a,2000)
      b.light(hero.x,hero.y,40+70*k,mint[0],.5*soft(k))
      b.lane(p.x,p.y,far.x,far.y,s,mint[0],.05+.13*k)
      for (const i of [-1,1]) { const q = ahead(p,p.a+TAU/4*i,s), e = ahead(far,p.a+TAU/4*i,s); b.lane(q.x,q.y,e.x,e.y,1.3,mint[1],.25+.5*k) }
    },
    // Landslide: the ground hums, and before every quake it holds its breath
    fort:p => {
      const e = 6-p.left-.05, next = Math.ceil(e/.6)*.6-e, calmly = held(p.left,6-p.left)
      b.light(hero.x,hero.y,74*big,gold[0],.3*calmly)
      if (e>0 && Math.ceil(e/.6)<p.n && next<.3) { const k = 1-next/.3; b.ring(hero.x,hero.y,calm ? 60 : 150-100*soft(k),gold[1],.5*soft(k),3) }
    },
    // Payback: what it has caught glows below you
    oath:p => { const k = p.n/12, s = held(p.left,p.life-p.left); b.light(hero.x,hero.y,(66+50*k)*(p.left<.4 && !calm ? .55+.45*p.left/.4 : 1)*big,gold[0],(.3+.4*k)*s) },
    // Grand Seal: it gets written, breathes, and draws everything into its middle
    seal:p => {
      const age = 3-p.left, a = soft(p.left/.12), done = calm ? 1 : soft(age/.5), late = soft(1-p.left/.5), {x,y,r} = p, star = soft((age-.25)/.4)*a, turn = p.left*.5
      b.spot(x,y,r,violet[0],.1*a*done)
      b.light(x,y,r*(.55+.25*late),violet[0],(.18+.3*(age/3)**2+.2*late)*a)
      b.ring(x,y,r,violet[2],.4*a,9,done)
      b.ring(x,y,r,violet[1],.95*a,3,done)
      b.ring(x,y,r*.72,violet[0],.6*star,2)
      for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU+turn,r*.72), k = ahead(p,(i+2)/6*TAU+turn,r*.72); b.lane(q.x,q.y,k.x,k.y,1,violet[1],.42*star) }
      if (!calm) { const k = age%.5/.5; b.wave(x,y,r*(1-.7*k),violet[0],.3*Math.sin(k*Math.PI)*a,.72) }
    },
    // Rune Choir: a thread of light joins the runes
    choir:p => {
      const s = held(p.left,6-p.left,.4)
      b.light(hero.x,hero.y,84,violet[0],.3*s)
      b.ring(hero.x,hero.y,52,violet[1],.34*s,2)
      for (let i = 0; i<p.n; i++) { const q = runeAt(g,p,i); b.light(q.x,q.y,24,violet[0],.5*s) }
    },
    cuts:p => b.light(hero.x,hero.y,78*big,rose[0],.42*held(p.left,1.7-p.left,.12)),
    // Final Curtain: whoever wears a cut is marked, and at the end the marks close
    curtain:p => {
      b.light(hero.x,hero.y,80*big,rose[0],.36*held(p.left,4-p.left))
      const k = soft(1-p.left/.45)
      if (k>0) for (const o of g.foes) if (o.cut>0 && o.hp>0) b.ring(o.x,o.y,o.r*(calm ? 1.5 : 2.9-1.5*k),rose[1],.8*k,3)
    },
    queen:p => b.light(p.x,p.y,70*big,violet[0],.34*held(p.left,12-p.left)),
    egg:p => b.light(p.x,p.y,15+22*clamp(1-p.left/.5,0,1),moss[0],.25+.5*clamp(1-p.left/.5,0,1)),
    // Time Loop: the stillness runs across the whole field, and around you lies a clock that goes backwards
    stop:p => {
      if (!p.loop) return
      const age = p.life-p.left, far = Math.hypot(g.width,g.height), k = calm ? 1 : out((age-.06)/.7), a = soft(p.left/.3)*(calm ? soft(age/.3) : 1), s = held(p.left,age,.4,.3)
      if (k<=0) return
      if (k<1) { b.spot(hero.x,hero.y,far*k,tint,.17*a); b.wave(hero.x,hero.y,far*k,dusk[0],.5*(1-k),.7); b.hoop(hero.x,hero.y,far*k,dusk[0],5,soft((1-k)/.4)) }
      else b.spot(hero.x,hero.y,far,tint,.17*a)
      b.light(hero.x,hero.y,110*big,dusk[1],.34*s)
      b.ring(hero.x,hero.y,78*big,dusk[1],.7*s,3)
      for (let i = 0; i<12; i++) { const q = ahead(hero,i/12*TAU,66*big); b.spot(q.x,q.y,i%3 ? 2.4 : 4.4,dusk[1],(i%3 ? .55 : .9)*s) }
      for (const [turn,r,w] of [[-age*1.7,56,4],[-age*.28-1,38,6]]) { const q = ahead(hero,turn-TAU/4,r*big); b.lane(hero.x,hero.y,q.x,q.y,w/2,dusk[1],.5*s) }
    },
    // Tower Clock: it gets drawn, and every hour that has passed shines
    bigclock:p => {
      const age = 4-p.left, done = calm ? 1 : soft(age/.45), a = soft(p.left/.1), late = soft(1-p.left/.4), {x,y,r} = p
      b.spot(x,y,r,sun[0],.08*a*done)
      b.light(x,y,r*(.5+.4*late),sun[0],(.16+.34*late)*a)
      for (let i = 0; i<p.n; i++) for (const [w,k] of [[.34,.12],[.17,.14]]) b.fan(x,y,r*.94,p.a+i/p.n*TAU-w,w,sun[0],k*a*done)
      b.hoop(x,y,r,sun[0],5,a,done)
      b.ring(x,y,r*.7,sun[1],.24*a*done,2)
    }
  }
  const above = {
    fury:p => {
      const s = held(p.left,4-p.left)
      pull(hero,(4-p.left)/.42,10,104*big,mint)
      for (let i = 0; i<3; i++) b.blade(hero.x,hero.y,8+i*5,(50+i*7)*big,i*TAU/3-(calm ? 0 : p.left*3.1),mint[i%2],.17,.2,s)
      b.belt(hero,hero.r*3,mint[0],2.5,p.left/4)
    },
    scope:p => {
      const k = clamp(1-p.left/.7,0,1), tip = ahead(hero,p.a,24), r = calm ? 46 : 104-62*soft(k), a = soft(k/.25)
      b.hoop(hero.x,hero.y,r,mint[1],3,a)
      for (let i = 0; i<4; i++) { const q = ahead(hero,p.a+i/4*TAU+(calm ? 0 : (1-k)*1.1),r); b.ball(q.x,q.y,4,4.4*a,mint[0]) }
      pull(tip,k,14,120*big,mint,16,1.2)
      b.glow(tip.x,tip.y,16,10+28*soft(k),mint[0],.75*soft(k))
    },
    fort:p => b.belt(hero,hero.r*3.1,gold[0],3+.6*Math.min(1,p.left)),
    oath:p => { // every hit it has caught rides on the ring
      const r = hero.r*3.3, late = calm ? 1 : soft(p.left/.34), a = soft((p.life-p.left)/.2)
      b.belt(hero,r,gold[0],4+3*clamp(1-(g.time-(p.rung ?? -9))/.25,0,1),1,0,a)
      pull(hero,(p.life-p.left)/.4,10,100,gold)
      for (let i = 0; i<p.n; i++) { const q = ahead(hero,i/12*TAU-TAU/4+(calm ? 0 : p.left*.8),r*late); b.ball(q.x,q.y,9+16*(1-late),4.6,gold[1]) }
    },
    seal:p => {
      const age = 3-p.left, late = calm ? 0 : soft(1-p.left/.42)
      if (!calm && age<.5) for (const s of [0]) { const q = ahead(p,soft(age/.5)*TAU-TAU/4,p.r); b.ball(q.x,q.y,6,6,violet[1]) }
      for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU+p.left*.5-late*1.2,p.r*(1-.8*late)); b.rune(q.x,q.y,12+(calm ? 0 : 3*Math.sin(time*2.6+i*2))+26*late,1.1*soft((age-.06*i)/.35),time*1.3+i) }
      pull(p,1-p.left/.5,16,p.r*.95,violet,34,1.9)
    },
    choir:p => {
      const s = held(p.left,6-p.left,.4)
      for (let i = 0; i<p.n; i++) {
        const q = runeAt(g,p,i), a = angle(hero,q), late = clamp((6-p.left-.08*i)/.4,0,1)
        b.blade(hero.x,hero.y,15,52,a-.5,violet[0],.13,.13,s)
        b.rune(q.x,q.y,18+(calm ? 0 : 3*Math.sin(time*3+i*2)),s*(1+.5*Math.sin(late*Math.PI)),time*1.6+i)
      }
      pull(hero,(6-p.left)/.42,10,110,violet)
    },
    cuts:() => {},
    curtain:p => { // two ribbons float around her
      const s = held(p.left,4-p.left), r = hero.r*2.9, turn = calm ? 0 : -p.left*4.2
      for (const [i,up,c] of [[0,7,0],[1,22,1]]) b.blade(hero.x,hero.y,up,r+9+i*5,turn+i*Math.PI,rose[c],.24,.3,s)
      b.belt(hero,r,rose[0],2.5,p.left/4)
      if (!calm) for (let i = 0; i<4; i++) { const a = turn*.6+i*TAU/4, q = ahead(hero,a,r+20+5*Math.sin(time*2+i)), d = ahead({x:0,y:0},a*2.3,7*s); if (s>.4) b.leaf(q.x-d.x,q.y-d.y,q.x+d.x,q.y+d.y,12+7*Math.sin(time*2.4+i*1.7),6.4*s,rose[i%2],1) }
    },
    // Dust stops in the air while time stands still. It falls when time goes on, see resume.
    stop:p => { if (p.loop) dust(p.life-p.left,1) },
    bigclock:p => {
      const age = 4-p.left, late = calm ? 0 : soft(1-p.left/.3), a = soft(p.left/.1)
      for (let i = 0; i<12; i++) { // the hours stand around it
        const k = calm ? 1 : soft((age-.035*i)/.16), q = ahead(p,i/12*TAU-TAU/4,p.r*.88), on = age/4*12>=i
        if (k>.1) b.ball(q.x,q.y,2+(k<1 ? 14*Math.sin(k*Math.PI) : 0)+12*late,(i%3 ? 4.6 : 7.4)*k,on ? sun[1] : '#a9855f')
      }
      for (let i = 0; i<p.n; i++) { const c = p.a+i/p.n*TAU, q = ahead(p,c+TAU/2,p.r*.13), e = ahead(p,c,p.r*.93*(calm ? 1 : soft(age/.35))); b.leaf(q.x,q.y,e.x,e.y,5,p.r*.12,sun[1],a) }
      b.ball(p.x,p.y,7,9,sun[0])
    }
  }
  // The same crumbs of dust for the whole time. fall: 1 they hang in the air, 0 they have fallen down
  function dust(t, fall) {
    if (!calm) for (let i = 0; i<16; i++) {
      const x = g.width*((i+.5)/16+.04*(chance(.3,i)-.5)), y = g.height*(.08+.84*chance(.61,i)), own = (t-.05-dist({x,y},hero)/1500)/.35
      if (own>0) b.ball(x,y,(14+22*chance(.8,i))*out(own)*fall,(2.6+1.9*chance(.17,i))*soft(own)*(fall<1 ? soft((fall+.25)/.5) : 1),dusk[i%2])
    }
  }

  // --- What happens in one moment: g.fx ---------------------------------------------------------------

  const below = {
    gather:(f, t) => b.light(hero.x,hero.y,70*f.k,f.c[0],.5*soft(t/.2)*soft((.5-t)/.25)),
    pop:(f, t) => { const r = (f.r ?? 36)*f.k; b.light(f.x,f.y,r*1.3,f.c[0],.6*soft((.35-t)/.3)); b.wave(f.x,f.y,calm ? r : r*(.3+.7*out(t/.2)),f.c[0],.5*soft((.45-t)/.3),.4) },
    lull:(f, t) => { b.light(hero.x,hero.y,100*f.k,f.c[0],.5*soft((.6-t)/.5)); last(hero,t,150*f.k,f.c[1],0,.6) },
    loose:(f, t) => { // the way of the arrow glows for a while
      const k = soft((1-t)/.85), e = ahead(f,f.a,f.far)
      flash(f,t,120*f.k,mint[0])
      b.lane(f.x,f.y,e.x,e.y,f.wide*(.25+.75*k),mint[0],.26*k)
      b.lane(f.x,f.y,e.x,e.y,f.wide*.35*k,mint[1],.4*k)
      last(f,t,130*f.k,mint[1],.06,.5)
    },
    quake:(f, t) => { flash(f,t,f.r*.62,gold[0],.6); b.spot(f.x,f.y,f.r*.96,clay[2],.2*soft((1-t)/.7)*soft(t/.15)); front(f,t,f.r,gold[0],6) },
    payback:(f, t) => { flash(f,t,f.r*.95,gold[0],.9); b.spot(f.x,f.y,f.r*.97,gold[2],.18*soft((1.1-t)/.8)*soft(t/.2)); front(f,t,f.r,gold[0],8,.7); last(f,t,f.r*.72,gold[1],.14,.6); last(f,t,f.r*1.04,gold[1],.4,.7) },
    bloom:(f, t) => { flash(f,t,f.r*.85,violet[0],.9); b.ring(f.x,f.y,f.r*.8,violet[1],.5*soft((1.15-t)/.9),3); b.ring(f.x,f.y,f.r*.57,violet[0],.4*soft((1.05-t)/.9),2); front(f,t,f.r,violet[0],6,.65); last(f,t,f.r*1.03,violet[1],.35,.75) },
    cut:(f, t) => b.light(f.x,f.y,34,rose[0],.5*soft((.3-t)/.25)),
    finale:(f, t) => { flash(f,t,150*f.k,rose[0],.8); front(f,t,120*f.k,rose[0],5); last(f,t,150*f.k,rose[1],.3) },
    open:(f, t) => { flash(f,t,f.r*1.5,rose[0],.55); b.wave(f.x,f.y,calm ? f.r : f.r*(.3+.7*out(t/.22)),rose[0],.55*soft((.5-t)/.35),.4) },
    bow:(f, t) => { b.light(hero.x,hero.y,110*f.k,rose[0],.5*soft((.5-t)/.45)); last(hero,t,120*f.k,rose[1],0,.6) },
    rise:(f, t) => { flash(f,t,130*f.k,violet[0],.8); b.spot(f.x,f.y,34*f.k,'#4b2f2a',.5*soft((1-t)/.5)*soft(t/.1)); front(f,t,112*f.k,moss[0],5); last(f,t,140*f.k,moss[1],.3) },
    chomp:(f, t) => b.wave(f.x,f.y,calm ? f.r : f.r*(.35+.65*out(t/.2)),violet[0],.5*soft((.45-t)/.3),.45),
    sink:(f, t) => { b.light(f.x,f.y,90,violet[0],.5*soft((.6-t)/.5)); last(f,t,92,moss[1],.05,.6) },
    splat:(f, t) => { // a soft stain of round drops
      const k = (calm ? 1 : out(t/.12))*soft((.95-t)/.45)
      b.light(f.x,f.y,f.r*1.2,moss[0],.6*soft((.35-t)/.3))
      b.spot(f.x,f.y,f.r*.36*k,moss[2],.75)
      for (let i = 0; i<5; i++) { const q = ahead(f,i/5*TAU+f.seed*9,f.r*(.34+.2*chance(f.seed,i))*k); b.spot(q.x,q.y,f.r*(.15+.1*chance(f.seed,i+9))*k,moss[2],.75) }
      b.wave(f.x,f.y,calm ? f.r : f.r*(.3+.7*out(t/.2)),moss[0],.6*soft((.5-t)/.35),.5)
    },
    resume:(f, t) => { b.light(hero.x,hero.y,110*f.k,dusk[1],.5*soft((.55-t)/.5)); last(hero,t,210*f.k,dusk[0],0,.7); last(hero,t,120*f.k,dusk[1],.16,.6) },
    twelve:(f, t) => { flash(f,t,f.r*.95,sun[0],.9); b.ring(f.x,f.y,f.r,sun[1],.5*soft((1.15-t)/.9),3); front(f,t,f.r,sun[0],8,.65); for (const i of [1,2]) last(f,t,f.r*(1-.24*i),sun[1],.15*i,.65) }
  }
  const over = {
    gather:(f, t) => pull(hero,t/.45,9,96*f.k,f.c,12,1.5,f.seed),
    pop:(f, t) => hop(f,t,6,(f.r ?? 36)*1.15*f.k,f.c,{size:.85,high:20,long:.55}),
    lull:(f, t) => hop({...f,x:hero.x,y:hero.y},t,12,104*f.k,mint,{from:30}),
    loose:(f, t) => {
      for (const [d,s] of [[34,1],[150,.8],[290,.66],[440,.54]]) { // the air opens in front of the arrow
        const e = t-d/1500, q = ahead(f,f.a,d+(calm ? 0 : 26*out(e/.3)))
        if (d<f.far && e>0 && e<.42) b.blade(q.x,q.y,13,f.wide*s*(calm ? 1.7 : 1+1.3*out(e/.26)),f.a,mint[1],.3,.34,soft((.42-e)/.26))
      }
      for (let i = 0; i<5; i++) if ((i+.6)*110<f.far) hop({...ahead(f,f.a,(i+.6)*110),seed:f.seed+i*.13},t,3,46,mint,{wait:(i+.6)*.073,from:f.wide*.6,long:.7})
    },
    quake:(f, t) => { // lumps of the ground jump up where the quake passes
      if (calm) return
      const n = 9+2*f.n
      for (let i = 0; i<n; i++) {
        const u = chance(f.seed,i), v = chance(f.seed,i+30), at = .34+.58*(i%2 ? u*.5 : .5+u*.5), e = (t-travel*at*at*1.2)/(.5+.16*v), q = ahead(f,(i+v*.6)/n*TAU+f.n,f.r*at)
        if (e>0 && e<1) b.ball(q.x,q.y,4*(15+18*v)*e*(1-e)-2,(7+5.5*u)*f.k*soft(e/.14)*soft((1-e)/.35),clay[i%3])
      }
      hop(f,t,7,f.r*.6,clay,{size:.9,from:34})
    },
    clang:(f, t) => b.blade(hero.x,hero.y,16,hero.r*3.3+6+12*(calm ? 0 : out(t/.16)),f.a,gold[1],.24,.2,soft((.3-t)/.22)),
    payback:(f, t) => { // everything it has caught flies back
      const n = 8+f.n, k = out(t/.34)
      if (!calm && t<.5) for (let i = 0; i<n; i++) { const a = (i+.5)/n*TAU, q = ahead(f,a,f.r*(.14+.8*k)), e = ahead(q,a,-(20+70*(1-k))*soft(t/.06)*soft((.5-t)/.2)), s = soft((.5-t)/.16); if (s>.15) b.leaf(e.x,e.y,q.x,q.y,14,13*s,gold[i%2],s,1) }
      hop(f,t,14,f.r*.95,gold,{size:1.2,high:38,from:50,wait:.1,long:1})
    },
    bloom:(f, t) => { // a flower of light opens
      const k = calm ? 1 : out(t/.22), a = soft((.62-t)/.3)
      if (a>0) for (const [n,r,turn,c] of [[8,.64,0,0],[6,.32,.3,1]]) for (let i = 0; i<n; i++) { const c0 = i/n*TAU+turn+f.seed, q = ahead(f,c0,f.r*r*k*.72); b.blade(q.x,q.y,10+c*12,f.r*r*.42*(.5+.5*k),c0,violet[c],.5,.34,a) }
      b.glow(f.x,f.y,34,f.r*.42,violet[1],.6*soft((.3-t)/.25)*(calm ? .4 : 1))
      hop(f,t,16,f.r*.95,violet,{size:1.15,high:44,from:20,long:1.1})
    },
    cut:(f, t) => { // one cut: the way she took and the sweep of the blade
      const a = angle(f,{x:f.tx,y:f.ty}), s = soft((.3-t)/.22)
      if (s>0) {
        if (f.way) b.leaf(f.x0,f.y0,f.tx,f.ty,12,15*s,rose[1],s)
        b.blade(f.x,f.y,16,(f.r+15)*(calm ? 1 : .75+.25*out(t/.12)),f.side*(1.15-2.3*(calm ? .5 : out(t/.2)))+a,rose[f.side>0 ? 1 : 0],.4,.3,s)
      }
      petals(f,t,2,44,rose,.5)
    },
    finale:(f, t) => { // two large blades cross
      const k = calm ? 1 : out(t/.2), a = soft((.5-t)/.3)
      if (a>0) for (const s of [-1,1]) b.blade(f.x,f.y,14+6*s,(54+26*k)*f.k,f.a+s*(1.7-.75*k),rose[s>0 ? 1 : 0],.42,.4,a)
      petals(f,t,16,132*f.k,rose,1.1,24)
    },
    open:(f, t) => { // the cuts on someone burst
      const k = calm ? 1 : out(t/.16), a = soft((.46-t)/.28)
      if (a>0) for (const s of [-1,1]) { const q = ahead(f,s*.8,-f.r*.55*k), e = ahead(f,s*.8,f.r*.95*k); b.leaf(q.x,q.y,e.x,e.y,20+s*3,f.r*.34*a,rose[s>0 ? 1 : 0],a) }
      petals(f,t,5,f.r*1.1,rose,.9)
      const e = (t-.18)/.5 // a drop of life comes back to you
      if (f.heal && !calm && e>0 && e<1) { const s = soft(e); b.ball(f.x+(hero.x-f.x)*s,f.y+(hero.y-f.y)*s,16+40*Math.sin(e*Math.PI),5.4*soft((1-e)/.15),'#9df0b4') }
    },
    bow:(f, t) => { const a = soft((.5-t)/.3); if (a>0) for (const s of [0,1]) b.blade(hero.x,hero.y,10+10*s,(50+(calm ? 20 : 34*out(t/.3)))*f.k,f.a+s*Math.PI,rose[s],.3,.34,a) },
    rise:(f, t) => { // the ground breaks up and she climbs out
      if (calm) return
      for (let i = 0; i<9; i++) { const u = chance(f.seed,i), e = (t-.02*i*u)/(.75+.2*u), q = ahead(f,(i+u*.5)/9*TAU,(34+12*out(e*2))*f.k); if (e>0 && e<1) b.ball(q.x,q.y,26*Math.max(0,Math.sin(Math.min(1,e*1.7)*Math.PI))-1,(7+4*u)*soft(e/.12)*soft((1-e)/.4),clay[i%3]) }
      hop(f,t,14,124*f.k,[...moss,violet[2]],{size:1.1,high:40,from:20})
    },
    chomp:(f, t) => { // two jaws snap shut
      const k = calm ? 1 : soft(t/.11), a = soft((.36-t)/.2)
      if (a>0) for (const s of [-1,1]) { const q = ahead(f,f.a+s*TAU/4,-10+26*(1-k)); b.blade(q.x,q.y,15,34,f.a+s*TAU/4,violet[1],.34,.33,a) }
      hop(f,t,5,62,violet,{wait:.1,long:.4,size:.85,high:18})
    },
    sink:(f, t) => hop(f,t,12,84,[...moss,violet[2]],{from:14,long:.75}),
    splat:(f, t) => hop(f,t,6,f.r*1.1,shells,{size:1.05,high:30,long:.8}),
    resume:(f, t) => dust(9,(1-clamp(t/.42,0,1)**2)-(t>.42 ? .25*soft((t-.42)/.4) : 0)),
    twelve:(f, t) => { // the bell strikes: all hours jump off the clock
      if (!calm) for (let i = 0; i<12; i++) { const a = i/12*TAU-TAU/4, e = t/(.8+.16*chance(f.seed,i)), q = ahead(f,a,f.r*(.88+.22*out(e))); if (e<1) b.ball(q.x,q.y,14+4*44*e*(1-e)-14*e,(i%3 ? 6 : 9)*soft((1-e)/.35),sun[i%2]) }
      b.glow(f.x,f.y,24,f.r*.4,sun[1],.55*soft((.3-t)/.25)*(calm ? .4 : 1))
      hop(f,t,12,f.r*.75,sun,{size:1.1,high:40,from:16,long:1})
    }
  }
  const run = list => f => list[f.look]?.({...f,k:big,c:tones[f.c]},clamp(f.end-f.left,0,f.end))
  return {ground,above,below:run(below),over:run(over)}
}
