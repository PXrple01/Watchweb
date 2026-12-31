// An item at its highest step can wake up, once in a run. You choose one of three things it can do from
// then on, and you get one more place. It leaves your bag, flies next to you and joins the fight.
//
// In the bag it is still the same item. b.live keeps what is new: {form, id, up, ...counters of the form}.
//
// row(id, name, text in both languages, what it does): the same words as in craft.js, there b is b.live.
//   move(g, b, p, dt): how it flies. Without it, it stays close to you
//   show: what your figure does in the little preview, see demo.js · still: there is nothing to show
import { again, alive, byId, cool, every, follow, mate, speed, thick } from './craft.js'
import { TAU, ahead, angle, dist } from './math.js'

const list = []
const row = (id, de, en, tde, ten, {move,show,still,...on}) => list.push({id,de,en,text:{de:tde,en:ten},show,still,on:{...on,
  tick:(g, b, dt) => {
    mate(g,b,{kind:'thing',id:b.id,r:17,high:14,awake:true,tick:(g, p, dt) => {
      p.high = 14+3*Math.sin(g.time*2.2)
      if (!move?.(g,b,p,dt)) follow(g,p,dt,2.5,40,speed(g)>25 ? 6 : 3)
    }})
    on.tick?.(g,b,dt)
  }}})
// About as much as you do in one second. That way it fits to every figure and stays strong until the end.
export const pace = g => g.v.ad*g.v.rate*(1+g.v.cr/100*(g.v.cd/100-1))+2*g.qDamage()/Math.max(.5,g.pause('q'))+20+1.5*g.wave
const own = (g, b) => g.pets.find(p => p.of===b) ?? g.hero
const hit = (g, o, k) => g.harm(o,k*pace(g),'item')
const busy = g => !g.wait && alive(g).length>0

// --- For attacks -----------------------------------------------------------------------------------------

row('carousel','Karussell','Carousel','Es kreist um dich und trifft alles, was es berührt.','It circles around you and hits everything it touches.',{
  move:(g, b, p, dt) => {
    b.a = ((b.a ?? 0)+dt*3.7)%TAU
    const to = ahead(g.hero,b.a,125+58*Math.sin(g.time*.9)), k = Math.min(1,dt*14)
    p.x += (to.x-p.x)*k
    p.y += (to.y-p.y)*k
    p.high = 5
    for (const o of g.near(p,p.r+5)) if (again(o,'spun',g.time,.45)) { hit(g,o,.5); g.spark(o.x,o.y,'#ffdc94',o.r*1.5,.2) }
    return true
  }})
row('boomerang','Bumerang','Boomerang','Alle 2 Sekunden fliegt es durch die Gegner hindurch und wieder zurück.','Every 2 seconds it flies right through the enemies and back again.',{
  move:(g, b, p, dt) => {
    if (!p.way) {
      cool(b,dt)
      const o = b.t>0 ? null : g.focus?.hp>0 ? g.focus : g.near(g.hero,460)[0]
      if (!o || !g.ready(o)) return false
      b.t = 2
      p.way = {out:true,met:new Set(),to:ahead(g.hero,angle(g.hero,o),Math.max(300,Math.min(480,dist(g.hero,o)+110)))}
      g.say('skill')
    }
    const w = p.way, to = w.out ? w.to : g.hero, from = {x:p.x,y:p.y}, d = dist(p,to), step = Math.min(d,820*dt)
    Object.assign(p,ahead(p,angle(p,to),step),{high:6})
    for (const o of g.along(from,p,p.r+3)) if (!w.met.has(o)) { w.met.add(o); hit(g,o,.45); g.spark(o.x,o.y,'#ffdc94',o.r*1.5,.2) }
    if (d<24) { if (w.out) { w.out = false; w.met.clear() } else p.way = null }
    return true
  }})
row('hand','Zweite Hand','Second Hand','Es kämpft mit: Zu jedem deiner Angriffe kommt einer von ihm dazu.','It fights along: every one of your attacks is joined by one of its own.',{show:'aa',
  shot:(g, o, b) => { const p = own(g,b); g.bolt(o,{x:p.x,y:p.y-(p.high ?? 0),first:false,r:5,speed:760,c:'#ffdc94',land:x => hit(g,x,.42/g.v.rate)}) }})
row('blade','Fallbeil','Guillotine','Alle 4 Sekunden springt es auf den Gegner mit der meisten Health. Stirbt er daran, springt es gleich weiter.','Every 4 seconds it leaps onto the enemy with the most Health. If that defeats them, it leaps on at once.',{
  move:(g, b, p, dt) => {
    if (!p.leap) {
      cool(b,dt)
      const o = b.t>0 ? null : g.near(g.hero,620).sort((a, b) => b.hp-a.hp)[0]
      if (!o) return false
      b.t = 4
      p.leap = {o,x:p.x,y:p.y,k:0}
      g.say('skill')
    }
    const l = p.leap, {o} = l
    if (o.hp>0) { l.tx = o.x; l.ty = o.y }
    l.k = Math.min(1,l.k+dt/.5)
    Object.assign(p,{x:l.x+(l.tx-l.x)*l.k,y:l.y+(l.ty-l.y)*l.k,high:14+130*Math.sin(l.k*Math.PI)})
    if (l.k<1) return true
    p.leap = null
    g.say('thump')
    g.spark(p.x,p.y,'#ffdc94',82,.3,'burst')
    const before = o.hp>0
    if (g.ready(o)) hit(g,o,1.7)
    for (const x of g.near(p,76,o)) hit(g,x,.6)
    if (before && !(o.hp>0)) b.t = .12
    return true
  }})

// --- For magic -------------------------------------------------------------------------------------------

row('cloud','Wetterwolke','Storm Cloud','Jede Sekunde springt ein Blitz von ihm auf bis zu 4 Gegner.','Every second lightning jumps from it to up to 4 enemies.',{
  tick:(g, b, dt) => {
    cool(b,dt)
    if (b.t>0 || g.wait) return
    const p = own(g,b), at = {x:p.x,y:p.y-(p.high ?? 0)}
    if (!g.near(at,340)[0]) return
    b.t = 1
    g.chain(at,.23*pace(g),4,340,'item',.88)
  }})
row('meteor','Sternschauer','Meteors','Jedes Q lässt 3 kleine Abbilder auf Gegner fallen.','Every Q makes 3 small copies of it fall onto enemies.',{show:'q',
  cast:(g, b, key) => {
    if (key!=='q') return
    const all = g.near(g.hero,640), n = .25*Math.min(2.4,Math.max(.5,g.pause('q')))
    for (let i = 0; i<3 && all.length; i++) {
      const o = all.splice(Math.floor(g.random()*Math.min(6,all.length)),1)[0]
      g.plans.push({left:.12+.13*i,run:() => g.pets.push({kind:'thing',id:b.id,x:o.x,y:o.y,r:11,high:210,left:.4,life:.4,of:b,tick:(g, p) => { p.high = 210*Math.max(0,p.left/.4); if (o.hp>0) { p.x = o.x; p.y = o.y } },
        end:(g, p) => { g.blast(p.x,p.y,68,n*pace(g),'item','#cdb4ff'); g.say('boom') }})})
    }
  }})
row('whirl','Strudel','Whirlpool','Alle 7 Sekunden zieht es Gegner in der Nähe zusammen und platzt dann.','Every 7 seconds it pulls enemies nearby together and then goes off.',{
  move:(g, b, p, dt) => {
    if (!p.pull) {
      cool(b,dt)
      const o = b.t>0 ? null : thick(g,170)
      if (!o || dist(o,g.hero)>560) return false
      b.t = 7
      p.pull = {to:{x:o.x,y:o.y},left:.95}
      g.say('phase')
    }
    const w = p.pull, before = w.left, k = Math.min(1,dt*9)
    p.x += (w.to.x-p.x)*k
    p.y += (w.to.y-p.y)*k
    w.left -= dt
    if (before>.62 && w.left<=.62) {
      g.spark(w.to.x,w.to.y,'#cdb4ff',210,.6)
      for (const o of g.near(w.to,210)) if (!o.boss && !o.still) { const a = angle(o,w.to), d = Math.max(0,dist(o,w.to)-o.r-16); if (d>4) o.dash = {...ahead(o,a,d),speed:Math.max(260,d/.42),left:.5} }
    }
    if (w.left>0) return true
    g.blast(w.to.x,w.to.y,135,1.45*pace(g),'item','#cdb4ff')
    g.say('boom')
    p.pull = null
    return true
  }})

// --- For staying alive -----------------------------------------------------------------------------------

row('guard','Leibwache','Bodyguard','Alle 5 Sekunden fängt es einen Treffer ganz ab und schlägt zurück.','Every 5 seconds it catches one hit completely and strikes back.',{show:'hurt',
  tick:cool,
  hurt:(g, n, b) => {
    if (b.t>0 || n<=0) return n
    b.t = 5
    g.blast(g.hero.x,g.hero.y,165,1.1*pace(g)+.12*g.hero.max,'item','#d9ecff')
    g.say('block')
    return 0
  }})
row('heart','Zweites Herz','Second Heart','Alle 3 Sekunden schlägt es: Das heilt dich um 3 % Health und trifft alle in der Nähe.','Every 3 seconds it beats: that heals you by 3% Health and hits everyone nearby.',{
  tick:(g, b, dt) => {
    if (!busy(g) || !every(b,dt,3)) return
    g.heal(.03*g.hero.max,true)
    g.blast(g.hero.x,g.hero.y,175,.6*pace(g)+.06*g.hero.max,'item','#ff9aa8')
    g.say('pop')
  }})
row('cocoon','Schutzhülle','Cocoon','Alle 8 Sekunden gibt es dir einen Schild von 18 % Health. Solange ein Schild hält, machst du 25 % mehr Schaden.','Every 8 seconds it gives you a shield of 18% Health. While a shield holds, you deal 25% more damage.',{show:'aa',
  tick:(g, b, dt) => { cool(b,dt); if (!(b.t>0) && busy(g)) { b.t = 8; g.guard(.18*g.hero.max,8) } },
  mul:g => g.hero.guard>0 ? 1.25 : 1})

// --- For the way there -----------------------------------------------------------------------------------

row('nose','Goldnase','Golden Nose','Alles bringt 30 % mehr Punkte, und in jeder Welle findet es 1 Kern.','Everything gives 30% more points, and it finds 1 core in every wave.',{
  stat:v => { v.pts += .3 },
  wave:(g, b) => { const p = own(g,b); g.core(1,p.x,p.y) }})
row('button','Pausentaste','Pause Button','Alle 12 Sekunden bleiben alle Gegner 1,5 Sekunden lang stehen. Bosse werden nur langsamer.','Every 12 seconds all enemies stand still for 1.5 seconds. Bosses only become slower.',{
  tick:(g, b, dt) => {
    cool(b,dt)
    if (b.t>0 || !busy(g)) return
    b.t = 12
    for (const o of alive(g)) g.stun(o,1.5)
    g.spark(g.hero.x,g.hero.y,'#bfe9ff',420,.6)
    g.say('freeze')
  }})
row('forward','Vorspulen','Fast Forward','Jeder Kill macht Q, deine Ult und deine Items 0,25 Sekunden früher bereit.','Every kill makes Q, your ult and your items ready 0.25 seconds sooner.',{show:'aa',
  kill:g => { for (const k of ['q','r','w','e','1','2','3']) if (g.hero.cd[k]>0) g.hero.cd[k] -= .25 }})
row('load','Doppelt geladen','Double Load','Du kannst es zweimal direkt nacheinander benutzen.','You can use it twice in a row.',{still:true,
  cast:(g, b, key) => { const at = g.bag.find(x => x.live===b); if ([at,at?.mate].some(x => x?.key===key) && (b.on = !b.on)) g.hero.cd[key] = Math.min(g.hero.cd[key],.4) }})
row('twin','Zwilling','Twin','Alles, was es von selbst kann, wirkt doppelt.','Everything it does on its own works twice.',{still:true})

export const forms = list
export const formOf = Object.fromEntries(forms.map(f => [f.id,f]))

// --- Who can do what -------------------------------------------------------------------------------------

const pools = {angriff:['carousel','boomerang','hand','blade'],magie:['cloud','meteor','whirl'],tank:['guard','heart','cocoon'],extra:['nose','button','forward']}
const sort = {ad:'angriff',as:'angriff',cr:'angriff',ls:'angriff',ap:'magie',ha:'magie',hp:'tank',ar:'tank',rg:'tank'}
// Does it do something by itself that can happen twice? Not if somebody else asks for its number. The ones in this
// list only switch something on, or a second time would do you no good.
const alone = ['blutmond','faecherlinse','wurfholz','leerennadel','winteruhr','stoppuhr','wuchtring','winzling','glaskanone']
const twice = i => !i.key && !i.boot && !i.lends && !i.holds && !i.count && !i.seed && !i.on.get && !alone.includes(i.id) && Object.keys(i.on).some(k => !['get','shop','again','sold','copy','aura'].includes(k))
const parts = b => [b,b.mate].filter(Boolean)
// The three it can choose from. The same item always has the same ones, so you can plan with it.
export function offers(b) {
  const i = byId[b.id], pool = pools[i.k] ?? pools[sort[Object.keys(i.s)[0]] ?? 'extra'], n = [...i.id].reduce((n, c) => n+c.charCodeAt(0),0)
  const first = parts(b).some(x => byId[x.id].key) ? ['load'] : parts(b).some(x => twice(byId[x.id])) ? ['twin'] : []
  return [...new Set([...first,pool[n%pool.length],pool[(n+1)%pool.length],pools.extra[n%3],pools.extra[(n+1)%3],pools.extra[(n+2)%3]])].slice(0,3)
}
// What it adds to everything that has an effect, see working in game.js
export function living(b) {
  const l = b.live
  l.id = b.id
  if (l.form!=='twin') return [[l,formOf[l.form].on,{s:{}}]]
  l.own ??= {}
  return [[l,formOf.twin.on,{s:{}}],...parts(b).filter(x => twice(byId[x.id])).map(x => [Object.assign(l.own[x.id] ??= {},{id:x.id,up:b.up,free:true}),byId[x.id].on,{s:{}}])]
}
