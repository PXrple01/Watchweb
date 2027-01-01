// The six figures you can play, built by hand. They look to the front (+z), stand on 0 and are about 48 high.
// Every figure is a list of groups that move on their own: body, head, both arms from the shoulder, both legs from the hip,
// a cape or long hair that stays behind, and things that circle. Both hands are groups too, with the weapon they hold.
// scripts/actor.gd moves them.
//
// Rules that keep them clean:
// - no black in here: the outline is only around the whole figure (scripts/bodies.gd). line is 0 everywhere
// - round things have many sides and go through bend() first, so nothing looks cut
// - what lies on something takes its line from it with part(), so it never sinks in or sticks out
// - nothing may go through something else while it moves: node make/clean.mjs looks for it
import { TAU, ball, bend, bun, dough, drum, gem, lathe, mirror, mix, move, pair, plate, shift, solid, stretch, tube, turnX, turnY, turnZ } from './kit.mjs'

const night = '#141330', mint = '#5af4e1', gold = '#ffd68a'
const round = {smooth:true,line:0,crease:60}, many = 40
const orb = (r, c, more) => ball(r,c,{n:r>7 ? many : 20,rows:r>7 ? 22 : 12,...round,...more})
const turned = (profile, c, more) => lathe(profile,many,c,{...round,...more})
// A piece of a profile between two heights, with ends exactly there
function part(profile, from, to) {
  const out = [], at = y => { for (let i = 0; i+1<profile.length; i++) { const [p,q] = [profile[i],profile[i+1]]; if ((p[1]-y)*(q[1]-y)<=0 && p[1]!==q[1]) return [p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]),y] } return profile.reduce((a, b) => Math.abs(b[1]-y)<Math.abs(a[1]-y) ? b : a) }
  for (const p of profile) if (p[1]>from+.05 && p[1]<to-.05) out.push(p)
  return [at(from),...out,at(to)]
}
const globe = (r, rows = 22) => Array.from({length:rows+1},(_, i) => { const a = i/rows*Math.PI; return [Math.sin(a)*r,-Math.cos(a)*r] })
// Cloth that lies around a body from one side to the other: from and to in turns (0 is the front), also as rules of the height 0 to 1
function wrap(profile, from, to, color, {deep = .88, out = .5, thick = 2.6, ...more} = {}) {
  const rows = profile, high = rows.length-1, a = typeof from==='function' ? from : () => from, b = typeof to==='function' ? to : () => to
  const low = rows[0][1], tall = rows[high][1]-low, share = k => (rows[k][1]-low)/tall, n = Math.max(3,Math.ceil(Math.max(...rows.map((_, k) => b(share(k))-a(share(k))))*many*1.1))
  const at = (k, i, d) => { const t = share(k), w = (a(t)+(b(t)-a(t))*i/n)*TAU, r = Math.max(0,rows[k][0]+d); return [Math.sin(w)*r,rows[k][1],Math.cos(w)*r*deep] }, sides = []
  const closed = from===0 && to===1, up = tall>0 ? s => s : s => s.reverse()
  for (let k = 0; k<high; k++) {
    for (let i = 0; i<n; i++) sides.push(up([at(k,i,out),at(k,i+1,out),at(k+1,i+1,out),at(k+1,i,out)]),up([at(k,i+1,out-thick),at(k,i,out-thick),at(k+1,i,out-thick),at(k+1,i+1,out-thick)]))
    if (!closed) sides.push(up([at(k,0,out-thick),at(k,0,out),at(k+1,0,out),at(k+1,0,out-thick)]),up([at(k,n,out),at(k,n,out-thick),at(k+1,n,out-thick),at(k+1,n,out)]))
  }
  for (let i = 0; i<n; i++) sides.push(up([at(0,i+1,out),at(0,i,out),at(0,i,out-thick),at(0,i+1,out-thick)]),up([at(high,i,out),at(high,i+1,out),at(high,i+1,out-thick),at(high,i,out-thick)]))
  return solid(sides.map(s => s.filter((p, i) => { const q = s[(i+1)%s.length]; return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>1e-4 })).filter(s => s.length>2),color,{...round,...more})
}
// A cape from the shoulders down, open in the front. from: how far to the side it begins, in turns
const cape = (profile, from, color, more) => { const f = typeof from==='function' ? from : () => from; return wrap(bend(profile,4),f,t => 1-f(t),color,{deep:.96,out:1,thick:2.4,...more}) }

// A leg from the hip down, with a boot. They swing on their own.
const leg = (c, boot, {long = 10.4, r = 2.5} = {}) => [tube([[0,1,0],[0,-long/2,0],[0,-long+2.4,0]],r,c,{n:16,...round}),
  move(stretch(orb(4,boot),.92,.86,1.3),([x,y,z]) => [x,Math.max(y,-2.1)-long+2.1,z+1.5])]
const legs = (c, boot, x = 4.2, more) => ({legL:leg(c,boot,more),legR:leg(c,boot,more),at:{legL:[x,more?.long ?? 10.4,0],legR:[-x,more?.long ?? 10.4,0]}})
const hand = (c, r = 2.9) => orb(r,c)
// An arm from the shoulder: a sleeve that gets wider. to: where the hand is while the figure rests.
// The hand is a group of its own together with what it holds, toolL and toolR. scripts/actor.gd puts it anywhere and lets
// the sleeve reach for it, so a weapon always lies in the hand. It stands upright in its group: y is up along it, z to the enemy.
const arm = (c, to, {r = 2.5, end = 4, cuff} = {}) => { const way = Array.from({length:7},(_, i) => { const k = i/6*.88; return to.map((v, q) => v*k-(q===1 ? Math.sin(k*3)*.8 : 0)) }), wide = t => r+(end-r)*t*t*(cuff ? 1 : .8)
  return [orb(r*1.02,c),tube(way,wide,c,{n:20,...round}),...cuff ? [tube([.74,.8,.86,.92].map(k => to.map((v, q) => v*k-(q===1 ? Math.sin(k*3)*.8 : 0))),t => end+.25+t*.3,cuff,{n:24,...round})] : []] }
const sum = (a, b) => a.map((v, i) => v+b[i])
// Both arms at once. left and right: where the hands are, seen from the shoulders
const arms = (c, left, right, how, from = shoulder) => ({left:arm(c,left,how),right:arm(c,right,how),at:{...from,toolL:sum(from.left,left),toolR:sum(from.right,right)}})
const shoulder = {left:[8,19.4,.6],right:[-8,19.4,.6]}

// Two eyes that glow in a dark face. The face is a flat ball in the opening of the hood.
const eye = (w = 5.6, h = 2.5, slant = -1.1) => plate([[-w/2,h/2+slant],[-w/2,-h/2+slant*.4],[w/2,-h/2-slant*.25],[w/2,h/2-slant*.55]],1.6,mint,{cut:.3,line:0,rim:0})
function face(c, {y = 0, z = 6.4, r = 9.2, wide = 4.6, up = .2, w, h, slant} = {}) {
  const look = p => Math.sqrt(Math.max(0,1-((p[0])/r)**2-((p[1]-y)/(r*.92))**2))*r*.62+z
  const one = {...move(shift(eye(w,h,slant),wide,y+up,0),p => [p[0],p[1],p[2]+look(p)+.25]),color:c,glow:1}
  return [shift(stretch(orb(r,night,{rim:0,gloss:.35}),1,.92,.62),0,y,z),mirror(one),one]
}
const soft = (v, a, b) => { const t = Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t) }
// The front of a hood is open: everything there goes back behind the face
const open = b => move(b,([x,y,z]) => [x,y,z>5.4 ? 5.4 : z])
const opening = (c, y = -1.2, z = 6.6) => shift(turnX(turned(bend([[9.2,-2],[11.1,-.8],[11.3,.9],[10.1,2],[9,1.4],[8.8,-1]],4),c,{deep:.94}),TAU/4),0,y,z)
// What lies on a head: a piece of its own line, turned to the front
const flat = (points, depth, c, more) => plate(points,depth,c,{line:0,cut:.35,...more})
// The same with a round edge, like pressed out of clay
const slab = (points, depth, c, more) => dough(points,depth,c,{soft:.5,...more})

// An arrow from its end (0) to the front. The one that flies is the same, see bits.mjs
export const arrow = () => [tube([[0,0,0],[0,0,9],[0,0,18]],.85,'#fff3d6',{n:12,...round}),
  shift(turnX(turned(bend([[0,-1],[2.5,-.4],[1.9,2.2],[0,6.6]],4),mint,{glow:.55}),TAU/4),0,0,17.4),
  ...[0,1,2].map(i => turnZ(shift(turnY(slab(bend([[-6.4,.2],[-5,3],[-.4,3.4],[-1.2,.2]],3,true),1.1,'#35c9b9'),TAU/4),0,0,0),i/3*TAU))]

const hunter = () => {
  const lit = '#f3fbff', dim = '#b9d3e6', cloak = '#35c9b9', dark = '#2b2c55', deep = mix(cloak,'#0c0e1e',.28)
  const {at,...feet} = legs('#3b3d6e',dark), {at:held,...sleeves} = arms(dim,[3.6,-5.6,5.4],[-2.8,-6.2,4.4]), robe = bend([[9.8,5.4],[11,6.4],[10.4,10],[9.2,14.4],[7.6,18.6],[6.6,22]],4)
  const feather = (k, c) => stretch(bun(bend([[0,-1.4],[2.6,-.6],[5.4,3],[6.8,8.6],[3.6,7],[1,3.4]],4,true),2.4,c,{rings:3}),k)
  return {
    ...feet,
    body:[turned(robe,lit,{deep:.88}),
      wrap(part(robe,6.1,20),-.08,.08,'#8fb0c9',{out:.35}),
      wrap(part(robe,10.4,13),0,1,dark,{out:1,thick:2}),
      shift(turned(bend([[7.2,-1],[9.8,.6],[9.6,2.8],[7.8,5]],4),deep,{deep:.94}),0,18.8,0)],
    cape:[cape([[14.4,-15.4],[13,-9.6],[10.8,-4],[7.8,0]],t => .285-t*.05,cloak),
      // his quiver
      shift(turnZ([drum(3.1,12,20,'#7a5a86',{cut:.08,...round}),shift(turned(bend([[3.2,0],[3.7,.8],[3.2,1.6]],3),gold),0,9.6,0),...[[-1.1,.7],[1.2,-.5],[.2,1.2]].map(([x,z]) => shift(orb(1.05,mint,{squash:1.3}),x,12.2,z))],.6),4.4,-14.6,-13.2)],
    head:[open(move(orb(12.6,lit),([x,y,z]) => { const up = soft(y,1,12.6); return [x*(1-up*.16),y+up*up*2.6,z*1.02-up*3.4] })),
      opening(dim),
      ...face(mint,{y:-1.2,z:3.8,r:9.6,wide:4.5,up:.6,slant:-1.1}),
      // feathers at the side of the hood, so you see at once where he looks
      ...pair(shift(turnY(turnZ([feather(1.12,cloak),shift(turnZ(feather(.94,mix(cloak,'#ffffff',.38)),-.62),.6,-1.6,1)],-.42),.5),10.8,2.6,-2.6))],
    ...sleeves,
    toolL:[hand(dark),
      tube(Array.from({length:21},(_, i) => { const a = (i/20-.5)*2.6; return [0,Math.sin(a)*13,Math.cos(a)*9-5.6] }),t => .5+1.05*Math.sin(t*Math.PI)**.5,gold,{n:12,...round})],
    toolR:[hand(dark)],
    // both halves of the string, from the ends of the bow to the middle, so that it can be drawn
    ...Object.fromEntries([[1,-1],[2,1]].map(([i,s]) => ['string'+i,[tube([[0,0,0],[0,6.15*s,0],[0,12.3*s,0]],.42,'#ffffff',{n:8,glow:.6,rim:.3})]])),
    arrow:arrow(),
    hold:{head:[0,31,0],cape:[0,21.4,0],...at,...held,string1:[0,12.3,-3],string2:[0,-12.3,-3],arrow:[0,16,8]},on:{string1:'toolL',string2:'toolL'}
  }
}
const bulwark = () => {
  const lit = '#eef2ff', dim = '#98a1cd', dark = '#5b6496', blue = '#4a55a8'
  const {at,...feet} = legs(dark,dim,5,{r:3.1}), {at:held,...sleeves} = arms(dim,[3,-5.6,7],[-3.4,-6.4,3.4],{r:3,end:3.6},{left:[9.4,19,.6],right:[-9.4,19,.6]}), coat = bend([[10.8,5.2],[12.4,6.6],[12.8,11.4],[11.8,16.6],[8.4,22]],5)
  const metal = {gloss:.75}, helm = bend([[7.8,-10.4],[10.6,-7.6],[11.7,-2],[11.3,3.4],[9.3,8.4],[5.4,11.9],[0,13]],5), on = {deep:.96}
  const tall = (k, up = 0) => bend([[0,17.6],[7.4,15.6],[10.9,9.6],[10.6,1],[7,-9.4],[0,-18],[-7,-9.4],[-10.6,1],[-10.9,9.6],[-7.4,15.6]],5,true).map(([x,y]) => [x*k,(y-1)*(k*.98)+1+up])
  return {
    ...feet,
    body:[turned(coat,lit,{deep:.86}),
      wrap(part(coat,5.6,20),t => -.1+t*.03,t => .1-t*.03,dim,{deep:.86,out:.4}),
      wrap(part(coat,9.4,13.2),0,1,gold,{gloss:1,deep:.86,out:1.2,thick:2.4})],
    cape:[cape([[13.6,-14.6],[12.8,-9],[11.2,-4],[8.6,0]],t => .3-t*.05,blue,{deep:1.02,out:1.4})],
    head:[turned(helm,lit,{...on,...metal}),
      // the slit he looks through
      wrap(part(helm,-3.2,3),-.17,.17,night,{...on,out:.4,rim:0}),wrap(part(helm,-9.6,-2),t => -.022-.01*t,t => .022+.01*t,night,{...on,out:.4,rim:0}),
      ...pair({...shift(flat([[2,1.7],[7.6,2.5],[7,-.5],[2.4,-.3]],1.4,mint,{at:x => Math.sqrt(1-(x/12)**2)*10.9,rim:0}),0,0,.7),glow:1}),
      stretch(tube(bend([[0,2.6,12.4],[0,10,10],[0,14.6,4],[0,15,-3],[0,11.4,-9.4],[0,4,-12.8]],5),t => .5+3.2*Math.sin(Math.PI*(.12+t*.8)),gold,{n:18,...round}),.72,1,1)],
    ...sleeves,
    padL:pauldron(lit,1),padR:pauldron(lit,-1),
    toolL:[hand(dark,3.1),...shift([slab(tall(.96),1.8,dark,{at:.9}),slab(tall(1.07),3.6,gold,{at:3,gloss:1}),slab(tall(.9),3.6,dim,{at:4.8,gloss:.7}),slab(tall(.68),3.2,lit,{at:6.5,gloss:.7}), // a shield as tall as he is. Every layer comes half out of the one below, or its edge would fray
      shift(turnX(lathe(bend([[4.6,0],[4.2,1.4],[2.4,2.6],[0,3]],4),4,gold,{line:0,glow:.15,gloss:1}),TAU/4),0,1.6,7.4)],-.6,.2,1)],
    toolR:[hand(dark,3.3),shift(drum(1.4,17.4,14,'#7a5a86',round),0,-4.4,0),shift(turnZ(shift(drum(4.4,11,24,dim,{...round,...metal}),0,-5.5,0),TAU/4),0,13.4,0),shift(turnZ(shift(drum(4.9,2.6,24,gold,{...round,gloss:1}),0,-1.3,0),TAU/4),0,13.4,0)],
    turn:{toolR:b => turnZ(turnX(b,.3),.42)},
    hold:{head:[0,32,0],cape:[0,21,0],...at,...held,padL:held.left,padR:held.right}
  }
}
const pauldron = (c, s) => { const b = turnZ([turned(bend([[6.4,-1],[6.5,1.4],[5,4.6],[2.6,6.3],[0,6.8]],4),c,{gloss:.75}),turned(bend([[6.2,-1.9],[7.1,-1.2],[7.1,-.2],[6.2,.4]],3),gold,{gloss:1})],-.42*s); return shift(b,1.6*s,-1.4,0) }
const weaver = () => {
  const lit = '#f3eaff', dim = '#b196e2', deep = '#6d4fb0', pink = '#ffb8f2'
  const rune = (c, k = 1) => [stretch(shift(gem(4.2,12,6,c,{low:.5,glow:.35,line:0,gloss:1}),0,-6,0),k)]
  const {at:held,...sleeves} = arms(lit,[4.6,-7.4,5.4],[-4.6,-7.4,5.4],{r:2.6,end:5.2,cuff:dim}), robe = bend([[13,1.2],[14.6,2.6],[12.8,6.4],[10.4,11],[8,17],[6.2,22]],5)
  return {
    // she does not walk, she floats
    body:[turned(robe,lit,{deep:.88}),
      wrap(part(robe,4.8,20.6),t => -.08-.01*t,t => .08+.01*t,deep,{out:.4}),
      wrap(part(robe,1.7,4.9),0,1,dim,{out:.55}),
      shift(turned(bend([[7.2,-.8],[9.4,1],[9,3],[6.8,5]],4),dim),0,18.4,0)],
    cape:[cape([[14.4,-16],[12.6,-10],[10.2,-4],[7.4,0]],t => .32-t*.07,deep,{deep:.98,out:1.2})],
    head:[open(move(orb(12.6,lit),([x,y,z]) => { const up = soft(y,-1,12.6); return [x*(1-up*.42),y+up*up*5.6,z*(1-up*.42)-up*up*4.4] })),
      opening(dim),
      ...face(pink,{y:-1.2,z:3.8,r:9.6,wide:4.5,up:.3,h:2.9,slant:-.95})],
    // the tip of the hood bends and swings
    tail:[tube(bend([[-.2,-4.4,.5],[0,-1,-.3],[.8,2.4,-1.2],[2.8,5,-2],[5.6,5.6,-2.2],[7.8,3.8,-1.6]],5),t => 4.3*(1-t)**.8+.9,lit,{n:22,...round}),shift(orb(1.5,dim),7.9,3.6,-1.5)],
    ...sleeves,toolL:[hand(deep,2.6)],toolR:[hand(deep,2.6)],
    // the light she gathers in her hand before she throws it
    spell:[orb(4.2,'#ffd9f7',{glow:.85}),shift(turned(bend([[5.4,-.7],[6.7,0],[5.4,.7]],3),pink,{glow:.5,hole:true}),0,0,0)],
    orbit:[...[[pink,.9],['#cf9bff',1.05],['#a6d8ff',.8]].map(([c,k], i) => { const a = i/3*TAU; return shift(turnY(rune(c,k),-a),Math.sin(a)*20,0,Math.cos(a)*20) })],
    hold:{...held,head:[0,31,0],tail:[0,17,-4.6],cape:[0,21.2,0],orbit:[0,19,0],spell:[0,18,16]},on:{tail:'head'}
  }
}
const dancer = () => {
  const lit = '#ffb3c1', dim = '#c97186', hair = '#ff8fa6', cloth = '#f4f9ff', skin = '#39305c'
  // It points up and cuts to the front
  const blade = () => turnY(turnZ(slab(bend([[-1,2.2],[-6.6,1],[-11.6,-3.4],[-14.4,-13.6],[-10,-8],[-5,-3.6],[-.6,-2]],4,true),2.2,'#d9f7ff',{glow:.1,gloss:1}),-2.33),-TAU/4)
  const {at,...feet} = legs(skin,hair,3.4,{long:12,r:2.2}), {at:held,...sleeves} = arms(cloth,[3.4,-5.2,4.4],[-3.4,-5.2,4.4],{r:1.9,end:2.2},{left:[6.8,19.4,.4],right:[-6.8,19.4,.4]}), waist = bend([[6.2,9.6],[6.4,12.4],[5.4,16],[6.6,21.4]],4)
  const skirt = bend([[11,5.6],[11.4,6.8],[9.4,10.4],[6.2,14.6]],5), folds = b => move(b,([x,y,z]) => { const w = Math.max(0,1-(y-5.6)/9), k = 1+Math.cos(Math.atan2(x,z)*8)*.07*w; return [x*k,y+Math.cos(Math.atan2(x,z)*8)*-.5*w*w,z*k] })
  const scarf = bend([[5.6,-10.4],[9.2,-7.8],[11.2,-3],[11.4,1],[10.4,6],[7,10.4],[3.4,11.9],[0,12.2]],5), on = {deep:1}
  return {
    ...feet,
    body:[turned(waist,cloth,{deep:.84}),
      folds(lathe(skirt,64,hair,{...round,deep:.9})),
      ...Array.from({length:4},(_, i) => folds(wrap(part(skirt,5.7,13.6),i/4-.0625,i/4+.0625,lit,{deep:.9,out:.3}))),
      shift(turned(bend([[6,-.4],[7.2,.6],[7,2],[5.6,2.8]],4),dim),0,13,0)],
    head:[turned(scarf,lit),
      wrap(part(scarf,-5.4,4.2),t => -.18-.02*Math.sin(t*Math.PI),t => .18+.02*Math.sin(t*Math.PI),night,{...on,out:.8,thick:3,rim:0}),
      ...pair({...shift(flat([[1.6,1],[7.2,3.1],[7,.3],[2,-1]],1.4,mint,{at:x => Math.sqrt(1-(x/12)**2)*11.1,rim:0}),0,-.6,1),glow:1}),
      wrap(part(scarf,4,7.2),0,1,dim,{...on,out:1.3,thick:3.4}),
      shift(orb(4.2,hair),0,8.4,-8.8)],
    // two long ribbons of hair
    tail:[band([[0,0,0],[2.2,-1.6,-5],[4.4,-6.4,-9.4],[5,-13,-11.4],[7,-19,-13]],[4,5.4,5.2,4.2,2.6],hair)],
    tail2:[band([[0,0,0],[-2.4,-3.4,-3.6],[-3.6,-9,-6],[-2.6,-15,-7.6]],[3.4,4.6,4,2.4],'#e0677f')],
    ...sleeves,toolL:[hand(cloth,2.4),blade()],toolR:[hand(cloth,2.4),blade()],
    turn:Object.fromEntries([['toolR',1],['toolL',-1]].map(([k,s]) => [k,b => turnY(turnZ(turnY(b,s*TAU/4),s*2.33),s*.55)])),
    hold:{...held,head:[0,31.6,0],tail:[0,7.6,-10.6],tail2:[-1,7,-10.4],...at},on:{tail:'head',tail2:'head'}
  }
}
// A flat band along points in space, w: how wide it is at each of them. It is bent softly from point to point.
function band(points, w, color) {
  const at = (list, t) => { const i = Math.min(list.length-2,Math.floor(t)), k = t-i, p = [list[Math.max(0,i-1)],list[i],list[i+1],list[Math.min(list.length-1,i+2)]], f = (a, b, c, d) => .5*(2*b+(c-a)*k+(2*a-5*b+4*c-d)*k*k+(3*b-a-3*c+d)*k*k*k); return Array.isArray(p[0]) ? p[0].map((_, q) => f(p[0][q],p[1][q],p[2][q],p[3][q])) : f(...p) }
  const steps = 20, around = 14, sides = [], row = Array.from({length:steps+1},(_, i) => { const t = i/steps*(points.length-1), p = at(points,Math.min(t,points.length-1.0001)), q0 = at(points,Math.max(0,Math.min(t,points.length-1.0001)-.05)), q1 = at(points,Math.min(t+.05,points.length-1.0001)), long = Math.hypot(q1[1]-q0[1],q1[2]-q0[2]) || 1, up = [(q1[2]-q0[2])/long,-(q1[1]-q0[1])/long], k = Math.max(.3,at(w,Math.min(t,w.length-1.0001)))/2, d = Math.min(1.4,.6+k*.35); return Array.from({length:around},(_, q) => { const a = q/around*TAU; return [p[0]-Math.cos(a)*k,p[1]+Math.sin(a)*d*up[0],p[2]+Math.sin(a)*d*up[1]] }) })
  for (let k = 0; k<steps; k++) for (let i = 0; i<around; i++) { const j = (i+1)%around; sides.push([row[k][i],row[k][j],row[k+1][j],row[k+1][i]].reverse()) }
  sides.push(row[0],[...row.at(-1)].reverse())
  return solid(sides,color,{smooth:true,line:0,crease:75})
}
const swarm = () => {
  const lit = '#e4f9c8', dim = '#7fb277', deep = '#4a7350', glow = '#f1ff8a'
  const {at,...feet} = legs(deep,'#5d4a86'), shell = bend([[10.8,5.2],[12.2,6.8],[11.4,11],[9,16.6],[6.4,21.8]],5), {at:held,...sleeves} = arms(dim,[4,-8,5.4],[-4,-8,5.4],{end:4.4,cuff:deep})
  const hood = bend([[7,-11],[11,-8.4],[13,-1],[12.2,5],[8.8,10.2],[4.4,12.7],[0,13.4]],5)
  // One wing case: it lies on the back and is round to the outside
  const wing = () => mirror(move(bun(bend([[.4,0],[5.6,-2.6],[8,-9.6],[6,-15.4],[1,-17.4]],5,true),3.2,dim),([x,y,z]) => [-x,y,-z+y*.17+x*x*.045-2.2]))
  return {
    ...feet,
    body:[turned(shell,lit,{deep:.9}),
      ...[[5.7,8.2],[10.4,12.6],[14.8,16.8]].map(([a,b], i) => wrap(part(shell,a,b),0,1,i%2 ? dim : deep,{deep:.9,out:.4})),
      shift(turned(bend([[7,-.8],[9,1],[8.6,2.8],[6.4,4.8]],4),dim),0,18.4,0)],
    // two wing cases on the back that open a little when he runs
    wingL:[wing()],
    wingR:[mirror(wing())],
    head:[open(turned(hood,lit)),
      // stripes on the hood, like a shell
      ...[-.62,0,.62].map(a => wrap(part(hood,-7,10.4),.5+a*.16-.022,.5+a*.16+.022,dim,{deep:1,out:.35,rim:0})),
      opening(dim,-1.6,7),
      ...face(glow,{y:-1.6,z:4.2,r:9.6,wide:4.5,up:.4,h:3,slant:-.95})],
    feelers:pair([tube(bend([[0,0,0],[1.6,4,1.2],[3.6,7.4,3],[6.6,9.4,5]],5),t => .95-.3*t,'#d8f29a',{n:12,...round}),shift(orb(2.1,'#f1ffd0',{glow:.7}),6.8,9.8,5.4)]),
    ...sleeves,
    toolL:[hand(deep,2.6),tube([[0,-12,1],[0,-5,.5],...bend([[0,0,0],[0,12,-1],[1,15.4,-.6],[3.4,17.6,0],[6,16.8,0],[6.6,13.6,0]],5)],1.2,'#a5835a',{n:14,...round}),shift(orb(2.7,glow,{glow:.7}),3.7,13.7,0)],
    toolR:[hand(deep,2.6)],
    // the beetle that sits on the shoulder
    pet:[orb(4.6,'#8a63d8',{squash:.8}),shift(orb(2.8,'#c9a9ff'),0,.6,4.2),...pair({...shift(ball(.8,'#ffffff',{n:10,rows:6,line:0,rim:0}),1.2,1.4,6.4),glow:1}),wrap(globe(4.6).map(([r,y]) => [r,y*.8]).slice(3,-3),.485,.515,'#5d3fae',{deep:1,out:.2,rim:0})],
    hold:{...held,head:[0,31,0],feelers:[0,10.6,3],wingL:[.4,20,-7.6],wingR:[-.4,20,-7.6],pet:[-13.4,26,-1],...at},on:{feelers:'head'}
  }
}
const time = () => {
  const lit = '#e4dbff', dim = '#8f7fc9', deep = '#4b4170', yellow = '#ffd98a', {at:held,...sleeves} = arms(lit,[4,-8.2,5.2],[-4.2,-7.6,5.4],{end:4.6,cuff:yellow})
  const {at,...feet} = legs(deep,yellow), robe = bend([[11,5],[12.2,6.4],[11,10],[9.2,14.4],[7.2,19],[5.8,22]],5), ball0 = globe(10.8), mask = globe(11.4)
  return {
    ...feet,
    body:[turned(robe,lit,{deep:.88}),
      wrap(part(robe,5.8,18.6),-.08,.08,dim,{out:.4}),
      wrap(part(robe,11,20.4),t => -.02-.2*t,t => .02+.2*t,yellow,{out:.9,thick:1.4}),
      shift(turned(bend([[6.6,-.8],[8.8,1],[8.2,2.8],[6,4.6]],4),yellow),0,18.6,0)],
    cape:[cape([[14,-15],[12.2,-9],[9.8,-3.6],[7.4,0]],t => .28-t*.04,dim,{deep:1,out:1.2})],
    head:[turned(ball0,night),
      // one half of the face is a mask
      wrap(mask.slice(1,-1),-.5,0,'#f6f0ff',{deep:1,out:0,thick:3.4}),
      {...shift(flat([[-7.8,1.6],[-2,-.6],[-2.4,-2.4],[-7.4,-.6]],1.4,'#5b3fae',{at:x => Math.sqrt(1-(x/12.6)**2)*11.2,rim:0}),0,.6,.3),glow:.5},
      {...shift(flat([[7.8,1.6],[2,-.6],[2.4,-2.4],[7.4,-.6]],1.4,'#ffe08a',{at:x => Math.sqrt(1-(x/12)**2)*10.6,rim:0}),0,.6,.3),glow:1}],
    // the dial behind the head turns slowly
    dial:[turnX(shift(drum(17.6,2.2,56,deep,{cut:.04,line:0}),0,-1.1,0),TAU/4),
      turnX(lathe([[15.8,-1.4],[16.6,-1.9],[18.4,-1.9],[19.2,-1.1],[19.2,1.1],[18.4,1.9],[16.6,1.9],[15.8,1.4]],56,yellow,{...round,hole:true,gloss:1}),TAU/4),
      ...[1.2,-1.5].flatMap(z => Array.from({length:12},(_, i) => turnZ(shift(flat([[-1,-2],[1,-2],[1,2],[-1,2]].map(([x,y]) => i%3 ? [x*.55,y*.7] : [x*.9,y*1.2]),1.2,'#ffe9b8',{glow:.4,rim:0}),0,13,z),i/12*TAU))),
      // from behind you see its hands
      ...[[8.6,1.5,.5],[11,1.1,-1.75]].map(([l,w,a]) => turnZ(shift(flat([[-w,-1.6],[w,-1.6],[w*.8,l-2],[0,l],[-w*.8,l-2]],1.4,'#ffe9b8',{glow:.3,rim:0}),0,0,-1.9),a)),shift(ball(1.9,yellow,{n:16,rows:12,gloss:1}),0,0,-1.8)],
    ...sleeves,
    toolL:[hand('#fff3d0',2.6)],
    toolR:[hand('#fff3d0',2.6),slab([[-.9,-9],[.9,-9],[1.5,9],[4,10.4],[0,19.6],[-4,10.4],[-1.5,9]],2.2,yellow,{glow:.1,gloss:1}),shift(turnX(lathe([[2,-1],[3.4,-1],[3.4,1],[2,1]],24,yellow,{...round,crease:41,hole:true}),TAU/4),0,-11,0)],
    hold:{...held,head:[0,30.6,0],dial:[0,31.4,-13.6],cape:[0,21,0],...at}
  }
}
export const heroes = {hunter,bulwark,weaver,dancer,swarm,time}
