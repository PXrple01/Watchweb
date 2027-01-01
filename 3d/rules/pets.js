// The helpers of items and abilities that are bodies of clay here (make/pets.mjs), instead of the flat drawings of props.js.
// One table for each kind of thing in the rules: stand and above for g.pets, flying for g.bolts, effects for g.fx.
import { TAU, ahead, clamp, dist } from '../../phase-shift/math.js'
import { runeAt } from '../../phase-shift/ults.js'
import { U } from './brush.js'

const none = 0, smooth = t => { t = clamp(t,0,1); return t*t*(3-2*t) }
export function pets(b, g, {bodies, lie, fly, air, wx, wz, calm}) {
  const {hero} = g, {line, disc, arc, ball, shape, puff, shade, under} = b, time = calm ? 0 : g.time
  // up: how high its lowest point is · k: its size · yaw: where it looks, as an angle of the rules
  const put = (id, x, y, {up = 0, k = 1, yaw = 0, roll = 0, tone = none, flat, dark = 0} = {}) => {
    if (dark) { lie(); under(x,y,dark*k) }
    if (k>.03) bodies.push({id:'pet:'+id,x:wx(x),z:wz(y),y:up*U,k,yaw,roll,a:1,tone,...flat ? {flat} : {}})
  }
  const grow = (p, long = .3) => calm ? 1 : smooth(Math.min(((p.life ?? 1e9)-p.left)/long,p.left/.25))

  const stand = {
    rabbit:p => put('rabbit',p.x,p.y,{up:calm ? 0 : (p.hop ?? 0)*15,k:1.05,yaw:p.a,dark:10}),
    tower:p => put('tower',p.x,p.y,{k:grow(p,.35),yaw:Math.PI/2,dark:22}),
    snow:p => put('snow',p.x,p.y,{up:p.r*.93,k:p.r/19,yaw:Math.PI/2,roll:p.a,dark:19}),
    wreck:p => {
      const up = hero.r, far = Math.max(1,dist(hero,p)), n = Math.max(3,Math.round(far/11))
      for (let i = 1; i<n; i++) { const t = i/n, sag = Math.sin(t*Math.PI)*Math.max(0,1-far/170)*9; fly(Math.max(2,up+(p.r*1.9-up)*t-sag)); ball(hero.x+(p.x-hero.x)*t,hero.y+(p.y-hero.y)*t,2.6,'#b9b5d2') }
      put('wreck',p.x,p.y,{up:p.r*.98,k:p.r/19,yaw:Math.PI/2,roll:calm ? 0 : clamp((p.vx ?? 0)/900,-.5,.5),dark:19})
    }
  }
  const above = {
    gun:p => put('gun',p.x,p.y,{yaw:p.a ?? 0,dark:11}),
    queen:p => put('queen',p.x,p.y,{k:grow({life:12,left:p.left}),yaw:p.a,roll:calm ? 0 : Math.sin(time*13)*.035,dark:26}),
    bug:p => {
      const k = 1.05*(p.big ?? 1)
      put('beetle',p.x,p.y,{k,yaw:p.a,roll:calm ? 0 : Math.sin(time*24+p.x*.1)*.07,tone:p.c && p.c!=='#b78bff' ? p.c.slice(0,7)+'70' : none,dark:8})
      if (p.shell) { fly(6); b.hoop(p.x,p.y,11*k,'#d9ecff',1.5) }
    },
    egg:p => { const late = calm ? 0 : clamp(1-p.left/.35,0,1); put('egg',p.x,p.y,{k:(calm ? 1 : clamp((g.time-p.born)/.2,.2,1))*(1+.25*late),yaw:Math.PI/2,roll:Math.sin(time*46)*.22*late,dark:8}) },
    lava:p => { const s = calm ? 0 : Math.sin(time*5+p.life)*.12; lie(); under(p.x,p.y+p.r+7,p.r*.8,.4); put('drop',p.x,p.y+p.r+7,{up:p.r*2+9,yaw:Math.PI/2,flat:1-s}) },
    choir:p => { for (let i = 0; i<p.n; i++) { const q = runeAt(g,p,i); put('rune',q.x,q.y,{up:18+(calm ? 0 : 3*Math.sin(time*3+i*2)),k:smooth(p.left/.4),yaw:time*1.6+i,dark:8}) } },
    // The train comes out of the edge of the field and is gone at the other one
    train:p => {
      const s = p.way, inside = x => calm ? 1 : smooth(Math.min(x+10,g.width+10-x)/64)
      for (const [id,at] of [['loco',27],['wagon',-55],['wagon',-133]]) { const x = p.x+s*at, k = x<0 || x>g.width ? 0 : inside(x); put(id,x,p.y,{k,up:calm ? 0 : Math.abs(Math.sin(time*21+at))*1.2,yaw:s>0 ? 0 : Math.PI,dark:30}) }
      for (let i = 0; i<5; i++) { const x = p.x+s*(48-i*25), k = x<0 || x>g.width ? 0 : inside(x); if (k>.1) { fly(58+i*7); puff(x,p.y,(5.5+i*2.3)*k,shade('#f4fbff',.85-.15*i)) } }
    },
    // A wave across the whole field, its foam is made of round lumps
    flood:p => {
      const n = 22, edge = (d, h, s) => Array.from({length:n+1},(_, i) => [p.x+p.way*(d+Math.sin(i*.85+s+time*5)*h),i/n*g.height]), front = edge(12,8,0)
      fly(3)
      shape([...front,...edge(-90,9,2).reverse()],'#2f74c9')
      shape([...edge(6,8,.3),...edge(-70,9,2.2).reverse()],'#4a9aec')
      shape([...edge(-12,7,.4),...edge(-48,9,2.4).reverse()],'#8cccff')
      const foam = front.map(([x,y], i) => [x-p.way*3,y,11+i%3*2.6])
      for (const [x,y,r] of foam) puff(x,y,r+2.6,'#070815',1)
      for (const [x,y,r] of foam) puff(x,y,r,'#ffffff')
    }
  }
  const flying = {
    corn:q => put('corn',q.x,q.y,{up:15,yaw:time*5+q.vx,dark:6}),
    chunk:(q, a) => { lie(); under(q.x,q.y,q.r*1.1); bodies.push({id:'crumb1',x:wx(q.x),z:wz(q.y),y:0,k:q.r/15,yaw:a+Math.PI/2,roll:(q.way ?? 0)/26,a:1,tone:'#b3adcaff'}) },
    dove:(q, a) => put('dove',q.x,q.y,{up:20+(calm ? 0 : Math.sin(time*7)*3),k:1.05,yaw:a,roll:calm ? 0 : Math.sin(time*13)*.2,dark:10})
  }
  const effects = {
    spring:(f, t) => { // a boxing glove on a spring
      const d = Math.max(16,f.d)*Math.sin(Math.PI*Math.min(1,(1-t)*1.25+.05)), n = 11
      if (d<4) return
      const dots = Array.from({length:n+1},(_, i) => { const q = ahead(hero,f.a,d*i/n); return i && i<n ? ahead(q,f.a+TAU/4,i%2 ? 7 : -7) : q })
      fly(14)
      for (const [c,w,more] of [['#070815',8.4,0],['#d8d3ea',4,1]]) for (let i = 1; i<=n; i++) line(dots[i-1].x,dots[i-1].y,dots[i].x,dots[i].y,c,w,more ? 5 : 2,more)
      const q = ahead(hero,f.a,d+9)
      put('glove',q.x,q.y,{up:14,yaw:f.a,dark:10})
    },
    // The key of a typewriter. It stands in front of the enemy, or its body would hide half of it.
    type:(f, t) => {
      const s = calm ? 1 : 1+Math.max(0,t-.72)*2.4, a = Math.min(1,t*3)
      b.stand(air,f.y+16,19)
      b.seen('',a,() => { b.disc(f.x,f.y+16,19.6*s,'#070815'); b.disc(f.x,f.y+16,17*s,'#4a4180'); b.disc(f.x,f.y+14.5,13.5*s,'#fff6ea')
        b.ctx.font = `700 ${Math.round(17*s)}px Jost,Manrope,sans-serif`; b.ctx.fillStyle = '#2a2350'; b.ctx.fillText(f.text,f.x,f.y+15.5)
      })
    }
  }
  return {stand,above,flying,effects,put}
}
