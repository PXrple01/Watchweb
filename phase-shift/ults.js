// The second ultimate ability of every figure. At level 6 you choose between the one in heroes.js and this one.
//
// They are written like the first ones: name, text, cd, scales (g.by('r','dmg') reads them) and use(g, pos, a).
// on: works like the effect of an item while you have chosen it
import { TAU, ahead, angle } from './math.js'
import { grow } from './scales.js'

const running = (g, kind) => g.pets.find(p => p.kind===kind && p.left>0)
const stay = (g, p) => { p.x = g.hero.x; p.y = g.hero.y }
// Where one of the runes floats around you
export const runeAt = (g, p, i) => ahead(g.hero,i/p.n*TAU-p.left*.9,52)

export const seconds = {
  // One shot that decides instead of many: Attack Damage and Crit
  hunter:{de:'Meisterschuss',en:'Master Shot',cd:40,sound:'charge',
    tde:'Du zielst kurz, dann fliegt ein riesiger Pfeil durch das ganze Feld. Er trifft immer kritisch.',ten:'You aim for a moment, then a giant arrow flies across the whole field. It always lands a critical hit.',
    scales:{dmg:grow('Schaden','Damage',360,{ad:11,ap:10},{wave:20,ult:true}),crit:grow('Crit Damage','Crit Damage',0,{cd:1},{unit:'%'}),wide:grow('Breite','Width',24,{cr:[1,3]},{max:52})},
    use:(g, pos, a) => {
      const o = g.near(pos,130)[0]
      g.pets.push({kind:'scope',c:'#5af4e1',x:g.hero.x,y:g.hero.y,a,left:.7,
        tick:(g, p) => { stay(g,p); if (o?.hp>0) p.a = angle(p,o) },
        end:(g, p) => { g.shoot(p.a,{n:g.by('r','dmg'),key:'r',sure:true,r:g.by('r','wide'),speed:1500,left:1.5,look:'arrow'}); g.flair('loose',g.hero,{a:p.a,far:1100,wide:g.by('r','wide')}); g.say('snipe'); g.say('laser') }})
    }},

  // For everyone who likes to stand in the middle of it all
  bulwark:{de:'Vergeltung',en:'Payback',cd:60,sound:'block',
    tde:'Kurz prallt jeder Treffer an dir ab. Dann schlägst du zurück, mit jedem davon 15 % härter.',ten:'For a moment every hit bounces off you. Then you strike back, 15% harder for each of them.',
    scales:{dmg:grow('Schaden','Damage',130,{hp:.18,ar:2.5},{wave:6,ult:true}),time:grow('Dauer','Duration',2.6,{ar:[.1,12]},{max:4.5,unit:'s'})},
    use:g => {
      const left = g.by('r','time')
      g.pets.push({kind:'oath',x:0,y:0,n:0,left,life:left,tick:stay,end:(g, p) => {
        g.say('boom')
        g.blast(p.x,p.y,250,g.by('r','dmg')*(1+.15*p.n),'r','#ffd68a')
        g.flair('payback',p,{r:250,n:p.n})
        for (const o of g.near(p,250)) g.stun(o,.9)
      }})
    },
    on:{hurt:(g, n) => { const p = running(g,'oath'); if (!p) return n; p.n = Math.min(12,p.n+1); p.rung = g.time; g.flair('clang',g.hero,{a:p.n*2.4,end:.3,left:.3}); return 0 }}},

  // Lives from casting Q as often as you can
  weaver:{de:'Runenchor',en:'Rune Choir',cd:50,sound:'ult',
    tde:'Sechs Sekunden lang schweben Runen um dich. Bei jedem Q wirft jede eine eigene Kugel, und Q ist doppelt so schnell bereit.',ten:'For six seconds runes float around you. With every Q each of them throws an orb of its own, and Q is ready twice as fast.',
    scales:{dmg:grow('Schaden pro Kugel','Damage per orb',22,{ap:.42,ad:.3},{wave:1.2,ult:true}),count:grow('Runen','Runes',2,{ap:[1,110]},{max:5})},
    use:g => { g.hero.cd.q = 0; g.pets.push({kind:'choir',x:0,y:0,n:Math.floor(g.by('r','count')),left:6,tick:(g, p, dt) => { stay(g,p); g.hero.cd.q -= dt }}) },
    on:{cast:(g, b, key) => {
      const p = key==='q' && running(g,'choir')
      if (p) g.flair('gather',g.hero,{c:'violet',end:.5,left:.5})
      for (let i = 0; p && i<p.n; i++) g.plans.push({left:.05+.07*i,run:() => {
        const at = runeAt(g,p,i), list = g.near(at,620), o = list[i%(list.length || 1)]
        if (o) g.shoot(angle(at,o),{...at,n:.2*g.by('r','dmg'),key:'r',single:true,r:8,c:'#cf9bff',touch:o => { g.blast(o.x,o.y,66,.8*g.by('r','dmg'),'r','#cf9bff'); g.flair('pop',o,{r:66,c:'violet',end:.6,left:.6}) }})
      }})
    }}},

  // The more you do in these four seconds, the harder the end
  dancer:{de:'Letzter Vorhang',en:'Final Curtain',cd:50,sound:'phase',
    tde:'Vier Sekunden lang bist du schneller, und jeder Treffer hinterlässt einen Schnitt. Dann brechen alle Schnitte auf und heilen dich.',ten:'For four seconds you are faster and every hit leaves a cut. Then all cuts burst open and heal you.',
    scales:{dmg:grow('Schaden am Ende','Damage at the end',70,{ad:1.8,ap:1.8},{wave:4,ult:true}),share:grow('Anteil deiner Treffer','Share of your hits',60,{as:[1,5]},{max:100,unit:'%'})},
    use:g => {
      for (const o of g.foes) o.cut = 0
      g.hero.fast = g.time+4
      g.pets.push({kind:'curtain',x:0,y:0,left:4,tick:stay,end:(g, p) => {
        const list = g.foes.filter(o => o.cut>0 && g.ready(o)), all = list.map(o => o.cut)
        list.forEach((o, i) => {
          const d = o.r+22
          for (const s of [-1,1]) g.fx.push({kind:'streak',x:o.x-d,y:o.y-d*s,tx:o.x+d,ty:o.y+d*s,c:'#ffd3dc',end:.34,left:.34})
          g.flair('open',o,{r:o.r*1.6,heal:i<5})
          g.spell(o,g.by('r','dmg')+all[i]*g.by('r','share')/100,'r')
          o.cut = 0
        })
        g.flair('bow',g.hero,{a:0})
        if (!list.length) return
        g.heal(.03*g.hero.max*Math.min(5,list.length),true)
        g.say('crit')
      }})
    },
    on:{dealt:(g, o, b, kind, full) => { if (running(g,'curtain')) o.cut = (o.cut || 0)+full }}},

  // Many beetles from many enemies at once
  swarm:{de:'Brutzeit',en:'Hatching Time',cd:55,sound:'phase',
    tde:'Du legst Eier auf die Gegner. Kurz danach platzen sie, und aus jedem schlüpft ein Käfer.',ten:'You lay eggs on the enemies. A moment later they burst, and a beetle hatches from each.',
    scales:{dmg:grow('Schaden pro Ei','Damage per egg',90,{ap:.75,ad:.9},{wave:3.5,ult:true}),count:grow('Eier','Eggs',8,{ap:[1,90]},{max:12})},
    use:g => {
      const list = g.near(g.hero,760)
      if (!list.length) return false
      for (let i = 0; i<Math.floor(g.by('r','count')); i++) {
        const o = list[i%list.length], at = ahead({x:0,y:0},i*2.4,o.r*.75)
        g.pets.push({kind:'egg',x:o.x+at.x,y:o.y+at.y,left:1.1+.07*i,born:g.time,
          tick:(g, p) => { if (o.hp>0) { p.x = o.x+at.x; p.y = o.y+at.y } else p.left = Math.min(p.left,.12) },
          end:(g, p) => { g.say('pop'); g.blast(p.x,p.y,60,g.by('r','dmg'),'item','#b4e08c'); g.flair('splat',p,{r:60}); g.bug(p.x,p.y,1,7,true) }})
      }
    }},

  // A place that belongs to you, for enemies that stand still
  time:{de:'Turmuhr',en:'Tower Clock',cd:60,sound:'freeze',
    tde:'Eine riesige Uhr auf dem Boden bremst alle darin. Ihr Zeiger verletzt, wen er streift. Um zwölf trifft sie alle doppelt so hart.',ten:'A giant clock on the ground slows everyone on it. Its hand hurts whoever it sweeps over. At twelve it hits everyone twice as hard.',
    scales:{dmg:grow('Schaden pro Zeiger','Damage per hand',90,{ap:2.4,ad:1.8},{wave:5,ult:true}),count:grow('Zeiger','Hands',1,{cdr:[1,22]},{max:3}),size:grow('Größe','Size',190,{ap:[1,4]},{max:290})},
    use:(g, pos) => {
      const o = g.near(pos,260)[0] ?? pos, n = Math.floor(g.by('r','count'))
      g.pets.push({kind:'bigclock',...g.point(o.x,o.y),r:g.by('r','size'),a:-TAU/4,n,left:4,
        tick:(g, p, dt) => {
          const step = TAU/4*dt
          for (const o of g.near(p,p.r)) {
            g.chill(o,.4,.3)
            const a = angle(p,o)
            for (let i = 0; i<n; i++) if (((a-p.a-i/n*TAU)%TAU+TAU)%TAU<step) { g.spell(o,g.by('r','dmg'),'r'); g.stun(o,.4) }
          }
          p.a += step
        },
        end:(g, p) => { g.say('boss'); g.blast(p.x,p.y,p.r,2*g.by('r','dmg'),'r','#ffd98a'); g.flair('twelve',p,{r:p.r}); for (const o of g.near(p,p.r)) g.stun(o,.8) }})
    }}
}
