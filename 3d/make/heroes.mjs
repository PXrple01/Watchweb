// The six figures you can play, built by hand. They look to the front (+z), stand on 0 and are about 48 high.
// Every figure is a list of groups that move on their own: body, head, both arms from the shoulder, both legs from the hip,
// a cape or long hair that stays behind, and things that circle. scripts/actor.gd moves them.
import { TAU, ball, box, cone, drum, gem, lathe, mirror, mix, move, pair, pillow, plate, shift, solid, stretch, tube, turnX, turnY, turnZ } from './kit.mjs'

const night = '#141330', mint = '#5af4e1', gold = '#ffd68a'
const round = {smooth:true,line:0}
const orb = (r, c, more) => ball(r,c,{n:16,rows:10,...round,...more})
const turned = (profile, c, more) => lathe(profile,22,c,{...round,...more})
// More steps between the points of a profile, so that cloth can bend
const fine = (profile, step = 2.4) => profile.flatMap((p, i) => { const q = profile[i+1]; if (!q) return [p]; const n = Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/step)); return Array.from({length:n},(_, k) => [p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]) })
// Cloth that lies around a body from one side to the other: from and to in turns (0 is the front), also as rules of the height 0 to 1
function wrap(profile, from, to, color, {deep = .88, out = .6, thick = 1, n = 14, ...more} = {}) {
  const rows = fine(profile), high = rows.length-1, a = typeof from==='function' ? from : () => from, b = typeof to==='function' ? to : () => to
  const at = (k, i, d) => { const t = k/high, w = (a(t)+(b(t)-a(t))*i/n)*TAU, r = rows[k][0]+d; return [Math.sin(w)*r,rows[k][1],Math.cos(w)*r*deep] }, sides = []
  const closed = from===0 && to===1, up = rows[high][1]>rows[0][1] ? s => s : s => s.reverse()
  for (let k = 0; k<high; k++) {
    for (let i = 0; i<n; i++) sides.push(up([at(k,i,out),at(k,i+1,out),at(k+1,i+1,out),at(k+1,i,out)]),up([at(k,i+1,out-thick),at(k,i,out-thick),at(k+1,i,out-thick),at(k+1,i+1,out-thick)]))
    if (!closed) sides.push(up([at(k,0,out-thick),at(k,0,out),at(k+1,0,out),at(k+1,0,out-thick)]),up([at(k,n,out),at(k,n,out-thick),at(k+1,n,out-thick),at(k+1,n,out)]))
  }
  for (let i = 0; i<n; i++) sides.push(up([at(0,i+1,out),at(0,i,out),at(0,i,out-thick),at(0,i+1,out-thick)]),up([at(high,i,out),at(high,i+1,out),at(high,i+1,out-thick),at(high,i,out-thick)]))
  return solid(sides.map(s => s.filter((p, i) => { const q = s[(i+1)%s.length]; return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>1e-4 })).filter(s => s.length>2),color,{...round,...more})
}
const cape = (profile, from, color, more) => wrap(profile,from,typeof from==='function' ? t => 1-from(t) : 1-from,color,{n:18,...more})

// A leg from the hip down, with a boot. They swing on their own.
const leg = (c, boot, {long = 10.4, r = 2.5} = {}) => [tube([[0,1,0],[0,-long+3,0]],r,c,{n:10,...round}),
  move(stretch(orb(4,boot),.92,.86,1.3),([x,y,z]) => [x,Math.max(y,-2.1)-long+2.1,z+1.5]), shift(turned([[3.1,0],[3.7,.9],[3.1,1.9]],mix(boot,'#ffffff',.22)),0,-long+4.4,0)]
const legs = (c, boot, x = 4.2, more) => ({legL:leg(c,boot,more),legR:leg(c,boot,more),at:{legL:[x,more?.long ?? 10.4,0],legR:[-x,more?.long ?? 10.4,0]}})
const hand = (c, r = 2.9) => orb(r,c,{n:12,rows:8})
// An arm from the shoulder: a sleeve that gets wider, and what is in the hand. to: where the hand is
const arm = (c, to, held, {r = 2.5, end = 4, cuff} = {}) => [tube([[0,0,0],...[.35,.68,.86].map(k => to.map((v, i) => v*k-(i===1 ? Math.sin(k*3)*.8 : 0)))],r,c,{n:12,end,...round}),
  ...cuff ? [tube([.78,.9].map(k => to.map(v => v*k)),end+.3,cuff,{n:12,end:end+.7,...round})] : [], ...shift([held].flat(9),...to)]
const shoulder = {left:[8,19.4,.6],right:[-8,19.4,.6]}

// Two eyes that glow in a dark face. The face is a flat ball in the opening of the hood.
const eye = (w = 5.6, h = 2.5, slant = 1.3) => plate([[-w/2,h/2+slant],[-w/2,-h/2+slant*.4],[w/2,-h/2-slant*.25],[w/2,h/2-slant*.55]],1.6,mint,{cut:.3,line:0,rim:0})
function face(c, {y = 0, z = 6.4, r = 9.2, wide = 4.6, up = .2, w, h, slant} = {}) {
  const look = p => Math.sqrt(Math.max(0,1-((p[0])/r)**2-((p[1]-y)/(r*.92))**2))*r*.62+z
  const one = {...move(shift(eye(w,h,slant),wide,y+up,0),p => [p[0],p[1],p[2]+look(p)+.25]),color:c,glow:1}
  return [shift(stretch(orb(r,night),1,.92,.62),0,y,z),mirror(one),one]
}
// The front of a hood is open: everything there goes back behind the face
const open = b => move(b,([x,y,z]) => [x,y,z>5.4 ? 5.4 : z])
const opening = (c, y = -1.2, z = 6.6) => shift(turnX(turned([[9.4,-1.6],[11.2,-.4],[11,1.2],[9.8,1.8],[9,1.4],[9,-1]],c,{deep:.94}),TAU/4),0,y,z)


const hunter = () => {
  const lit = '#f3fbff', dim = '#b9d3e6', cloak = '#35c9b9', dark = '#2b2c55', deep = mix(cloak,'#0c0e1e',.28)
  const {at,...feet} = legs('#3b3d6e',dark)
  return {
    ...feet,
    body:[turned(fine([[10.4,5.6],[11,6.6],[9.4,14],[6.6,22]]),lit,{deep:.88}),
      wrap([[11,6.4],[9.4,14],[7,21]],-.075,.075,'#8fb0c9',{n:6}),
      wrap([[10.1,11.2],[9.7,13]],0,1,dark,{n:22,out:.7}),
      shift(turned([[7.6,-.6],[10.2,1.2],[9.4,4],[6.6,5.4]],deep,{deep:.92}),0,18.8,0)],
    cape:[cape([[14.6,-15.4],[12.8,-9],[10.4,-3.6],[7.6,0]],t => .15+t*.02,cloak,{deep:.94,out:1}),
      // his quiver
      shift(turnZ([drum(3.2,13,14,'#7a5a86',{cut:.1,...round}),shift(turned([[3.3,0],[3.7,.9],[3.3,1.8]],gold),0,10,0),...[[-1,.6],[1.2,-.4],[.2,1.3]].map(([x,z]) => shift(gem(1.5,5,4,mint,{low:.3,glow:.35,line:0}),x,12.4,z))],.62),5.6,-13.4,-13)],
    head:[open(move(ball(12.6,lit,{n:24,rows:14,...round}),([x,y,z]) => [x*(y>4 ? 1-(y-4)*.018 : 1),y+Math.max(0,-z-3)*.34*Math.max(0,y)/9,z*1.02-Math.max(0,y-6)*.34])),
      opening(dim),
      ...face(mint,{y:-1.2,z:3.8,r:9.6,wide:4.5,up:.6}),
      // feathers at the side of the hood, so you see at once where he looks
      ...pair(shift(turnY(turnZ([plate([[0,-2],[4,1.5],[5.2,9],[1.4,6]],1.5,cloak,{cut:.4,line:.6}),shift(plate([[0,-3],[4.6,-.4],[7.8,5.6],[2,3]],1.4,mix(cloak,'#ffffff',.35),{cut:.4,line:.6}),0,-1,.8)],-.55),.5),10.6,2.5,-3))],
    left:arm(dim,[3.6,-5.6,5.4],[hand(dark),
      tube(Array.from({length:13},(_, i) => { const a = (i/12-.5)*2.5; return [0,Math.sin(a)*13,Math.cos(a)*9-5.6] }),1.15,gold,{n:8,...round}),
      ...[1,-1].map(s => shift(turnX(cone(1.7,4,8,'#fff3d0',round),s>0 ? .5 : Math.PI-.5),0,s*12.2,-2.8)),
      tube([[0,12.3,-2.7],[0,0,-3.4],[0,-12.3,-2.7]],.28,'#ffffff',{n:4,glow:.6,rim:.3})]),
    right:arm(dim,[-2.8,-6.2,4.4],[hand(dark)]),
    hold:{...shoulder,head:[0,31,0],cape:[0,21.4,0],...at}
  }
}
const bulwark = () => {
  const lit = '#eef2ff', dim = '#98a1cd', dark = '#5b6496', blue = '#4a55a8'
  const {at,...feet} = legs(dark,dim,5,{r:3.1})
  return {
    ...feet,
    body:[turned([[10.4,5.4],[12.4,7],[12.8,12],[11.6,17],[8.4,22]],lit,{deep:.86}),
      wrap([[12.6,5],[12.8,11.4]],-.09,.09,dim,{n:6,out:.8}),
      wrap([[13,12.6],[11.8,17],[9.4,20.6]],t => -.05-.05*t,t => .05+.05*t,dim,{n:8,out:.7}),
      shift(turned([[10.8,0],[12.6,1.4],[12.4,2.8],[10.6,3.8]],gold,{deep:.88}),0,9.4,0)],
    cape:[cape([[12.6,-14],[11.8,-8],[10.4,-3],[7.8,0]],t => .3-t*.04,blue,{deep:.98,out:1.4})],
    head:[turned([[8.6,-10],[10.8,-7],[11.6,-2],[11.2,3],[9.4,8],[5.6,11.8],[0,13]],lit,{deep:.96}),
      // the slit he looks through
      shift(plate([[-9,3],[9,3],[8.4,-1.6],[2.2,-3],[2,-9],[-2,-9],[-2.2,-3],[-8.4,-1.6]],3,night,{cut:.4,line:0,at:(x) => Math.sqrt(Math.max(0,1-(x/12)**2))*10.4}),0,0,.2),
      ...pair({...shift(plate([[2,1.8],[7.6,2.4],[7,-.2],[2.4,.2]],1.4,mint,{cut:.3,at:x => Math.sqrt(1-(x/12)**2)*10.4,line:0,rim:0}),0,0,1.8),glow:1}),
      shift(turnY(plate([[-12,2],[-8,12],[0,16.4],[7,14],[11,6],[7,9],[0,11.6],[-6,8]],3.4,gold,{cut:1,line:0}),TAU/4),0,1.6,-1)],
    left:[...arm(dim,[3,-5.6,7],[],{r:3,end:3.6}), // a shield as tall as he is
      ...shift([shift(plate([[-10,-14],[0,-19],[10,-14],[11.4,8],[0,13],[-11.4,8]].map(([x,y]) => [x,-y]),4.2,dim,{cut:1.4,line:0}),0,-1,3),
        shift(plate([[-7.4,-11],[0,-14.8],[7.4,-11],[8.4,6],[0,10],[-8.4,6]].map(([x,y]) => [x,-y]),2.4,lit,{cut:.8,line:0}),0,-1,5.6),
        shift(turnX(gem(4.4,3.6,4,gold,{low:.3,glow:.25,line:.7}),TAU/4),0,1.6,6.4)],2.4,-5.4,8),
      ...pauldron(lit,1)],
    right:[...arm(dim,[-3.4,-6.4,3.4],[hand(dark,3.3),turnX([shift(drum(1.4,19,10,'#7a5a86',round),0,-6,0),shift(turnZ(shift(drum(4.4,11,8,dim,{line:.6}),0,-5.5,0),TAU/4),0,13.4,0),shift(turnZ(shift(drum(4.8,2.4,8,gold,{line:0}),0,-1.2,0),TAU/4),0,13.4,0)],.35)],{r:3,end:3.6}),...pauldron(lit,-1)],
    hold:{left:[9.4,19,.6],right:[-9.4,19,.6],head:[0,32,0],cape:[0,21,0],...at}
  }
}
const pauldron = (c, s) => { const b = turnZ([turned([[6.2,-1],[6.6,1],[5,4.4],[2.6,6.2],[0,6.8]],c),turned([[6.6,-1.4],[7.2,-.4],[6.6,.8]],gold)],-.42*s); return shift(b,1.6*s,-1.4,0) }
const weaver = () => {
  const lit = '#f3eaff', dim = '#b196e2', deep = '#6d4fb0', pink = '#ffb8f2'
  const rune = (c, k = 1) => [stretch(shift(gem(4.2,12,6,c,{low:.5,glow:.5,line:.6}),0,-6,0),k)]
  const sleeve = {r:2.6,end:5.4,cuff:dim}
  return {
    // she does not walk, she floats
    body:[turned(fine([[13.4,1.4],[14.6,2.6],[10.8,10],[7.8,17],[6.2,22]]),lit,{deep:.88}),
      wrap([[14.2,1.8],[14.5,3.2],[13.7,4.9]],0,1,dim,{n:24,out:.5}),
      wrap([[14.6,2.4],[10.8,10],[7.8,17],[6.6,21]],-.07,.07,deep,{n:6,out:.8}),
      shift(turned([[7.2,-.4],[9.6,1.6],[8.6,3.6],[6.4,4.8]],dim),0,18.4,0)],
    cape:[cape([[13.8,-17],[11.6,-10],[9.8,-4],[7.4,0]],t => .33-t*.08,deep,{deep:.96,out:1.2})],
    head:[open(move(ball(12.6,lit,{n:24,rows:14,...round}),([x,y,z]) => [x*(y>5 ? 1-(y-5)*.045 : 1),y+Math.max(0,y-6)*.8,z-Math.max(0,y-5)*.5])),
      opening(dim),
      ...face(pink,{y:-1.2,z:3.8,r:9.6,wide:4.5,up:.3,h:2.9,slant:.7})],
    // the tip of the hood bends and swings
    tail:[tube([[0,-3,.6],[0,0,0],[.6,3,-1.4],[2.6,5.4,-2.6],[5.4,6,-2.8],[7.6,4.4,-2.2]],4.6,lit,{end:.7,n:12,...round})],
    left:arm(lit,[4.6,-7.4,5.4],[hand(deep,2.5)],sleeve),right:arm(lit,[-4.6,-7.4,5.4],[hand(deep,2.5)],sleeve),
    orbit:[...[[pink,.9],['#cf9bff',1.05],['#a6d8ff',.8]].map(([c,k], i) => { const a = i/3*TAU; return shift(turnY(rune(c,k),-a),Math.sin(a)*19,0,Math.cos(a)*19) })],
    hold:{...shoulder,head:[0,31,0],tail:[0,17,-4.4],cape:[0,21.2,0],orbit:[0,19,0]},on:{tail:'head'}
  }
}
const dancer = () => {
  const lit = '#ffb3c1', dim = '#c97186', hair = '#ff8fa6', cloth = '#f4f9ff', skin = '#39305c'
  const blade = () => plate([[-1.2,2],[-7.4,.6],[-12.6,-5],[-13.6,-13.4],[-9.8,-7.4],[-4.6,-3.4],[-.6,-2.4]],1.8,'#d9f7ff',{cut:.8,glow:.18,line:.7})
  const {at,...feet} = legs(skin,hair,3.4,{long:12,r:2.2})
  return {
    ...feet,
    body:[turned(fine([[5.4,9.6],[6.8,12.4],[5.4,16],[6.6,21.4]]),cloth,{deep:.84}),
      ...Array.from({length:8},(_, i) => { const a = i/8; return wrap([[11.6,6+(i%2)*1.2],[9.6,10],[6.4,14.4]],t => a-.056+t*.01,t => a+.056-t*.01,i%2 ? lit : hair,{n:4,deep:.9,out:i%2 ? .9 : .5}) }),
      shift(turned([[6,0],[7.2,1.4],[5.8,2.8]],dim),0,13,0)],
    head:[turned([[5.6,-10.4],[9.4,-7.4],[11.2,-3],[11.4,1],[10.4,6],[7,10.4],[3.4,11.8],[0,12]],lit),
      shift(plate([[-8.6,3.4],[0,5.6],[8.6,3.4],[7.8,-4.4],[0,-6.4],[-7.8,-4.4]],3,night,{cut:.5,line:0,at:x => Math.sqrt(Math.max(0,1-(x/12)**2))*10}),0,0,.4),
      ...pair({...shift(plate([[1.6,1],[7.2,3],[7,.4],[2,-.8]],1.4,mint,{cut:.3,at:x => Math.sqrt(1-(x/12)**2)*10,line:0,rim:0}),0,-.4,2.1),glow:1}),
      wrap([[11.5,4.4],[10.8,6.6]],0,1,dim,{n:24,deep:1,out:.5}),
      shift(orb(4.2,hair),0,8.4,-8.8)],
    // two long ribbons of hair
    tail:[band([[0,0,0],[2.2,-1.6,-5],[4.4,-6.4,-9.4],[5,-13,-11.4],[7,-19,-13]],[4,5.4,5,3.6,.8],hair)],
    tail2:[band([[0,0,0],[-2.4,-3.4,-3.6],[-3.6,-9,-6],[-2.6,-15,-7.6]],[3.4,4.6,3.8,.8],'#e0677f')],
    left:arm(cloth,[2.8,-5.2,4.4],[hand(cloth,2.4),shift(turnY(mirror(blade()),-.55),0,0,1)],{r:1.9,end:2.2}),
    right:arm(cloth,[-2.8,-5.2,4.4],[hand(cloth,2.4),shift(turnY(blade(),.55),0,0,1)],{r:1.9,end:2.2}),
    hold:{left:[6.8,19.4,.4],right:[-6.8,19.4,.4],head:[0,31.6,0],tail:[0,7.6,-10.6],tail2:[-1,7,-10.4],...at},on:{tail:'head',tail2:'head'}
  }
}
// A flat band along points in space, w: how wide it is at each of them. It is bent softly from point to point.
function band(points, w, color) {
  const at = (list, t) => { const i = Math.min(list.length-2,Math.floor(t)), k = t-i, p = [list[Math.max(0,i-1)],list[i],list[i+1],list[Math.min(list.length-1,i+2)]], f = (a, b, c, d) => .5*(2*b+(c-a)*k+(2*a-5*b+4*c-d)*k*k+(3*b-a-3*c+d)*k*k*k); return Array.isArray(p[0]) ? p[0].map((_, q) => f(p[0][q],p[1][q],p[2][q],p[3][q])) : f(...p) }
  const steps = 14, sides = [], row = Array.from({length:steps+1},(_, i) => { const t = i/steps*(points.length-1), p = at(points,Math.min(t,points.length-1.0001)), k = Math.max(.2,at(w,Math.min(t,w.length-1.0001)))/2, d = Math.min(1.2,.4+k*.3); return [[p[0]-k,p[1],p[2]],[p[0],p[1]+d*.6,p[2]+d],[p[0]+k,p[1],p[2]],[p[0],p[1]-d*.6,p[2]-d]] })
  for (let k = 0; k<steps; k++) for (let i = 0; i<4; i++) { const j = (i+1)%4; sides.push([row[k][i],row[k][j],row[k+1][j],row[k+1][i]].reverse()) }
  sides.push(row[0],[...row.at(-1)].reverse())
  return solid(sides,color,{smooth:true,line:0,crease:75})
}
const swarm = () => {
  const lit = '#e4f9c8', dim = '#7fb277', deep = '#4a7350', glow = '#f1ff8a'
  const {at,...feet} = legs(deep,'#5d4a86'), shell = [[11.4,5.6],[12.2,7],[11.2,11.4],[8.8,16.6],[6.6,21.4]], sleeve = {end:4.6,cuff:deep}
  // One wing case: it lies on the back and is round to the outside
  const wing = () => mirror(move(pillow([[.4,0],[5.6,-2.6],[8,-9.6],[6.4,-15.4],[1,-17.4]],3.6,dim,{top:.62,line:.5}),([x,y,z]) => [-x,y,-z+y*.2+x*x*.045-1.4]))
  return {
    ...feet,
    body:[turned(fine(shell),lit,{deep:.9}),
      ...[[5.8,8.2],[10.4,12.6],[14.8,16.8]].map(([a,b], i) => { const r = y => { const k = shell.findIndex((p, n) => shell[n+1]?.[1]>=y), [p,q] = [shell[k],shell[k+1]]; return p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]) }; return wrap([[r(a),a],[r(b),b]],0,1,i%2 ? dim : deep,{n:24,deep:.9}) }),
      shift(turned([[7,-.4],[9.2,1.4],[8,3.4],[6.2,4.6]],dim),0,18.4,0)],
    // two wing cases on the back that open a little when he runs
    wingL:[wing()],
    wingR:[mirror(wing())],
    head:[open(lathe([[7,-11],[11,-8.4],[13,-1],[12.2,5],[8.4,10.4],[4,12.6],[0,13]],24,lit,round)),
      // ribs on the hood, like a shell
      ...[-.62,0,.62].map(a => wrap([[12.2,-7],[13,-1],[12.2,5],[8.4,10.4]],.5+a*.16-.022,.5+a*.16+.022,dim,{n:4,deep:1,out:.5,rim:0})),
      opening(dim,-1.6,7),
      ...face(glow,{y:-1.6,z:4.2,r:9.6,wide:4.5,up:.4,h:3,slant:.9})],
    feelers:pair([tube([[0,0,0],[1.6,4,1.2],[3.6,7.4,3],[6.6,9.4,5]],.9,'#d8f29a',{end:.6,n:8,...round}),shift(orb(2.1,'#f1ffd0',{n:12,rows:8,glow:.7}),6.8,9.8,5.4)]).map(b => shift(b,0,0,0)),
    left:arm(dim,[4,-8,5.4],[hand(deep,2.6),tube([[0,-12,1],[0,0,0],[0,12,-1],[-1,15.4,-.6],[-3.4,17.6,0],[-6,16.8,0],[-6.6,13.6,0]],1.2,'#a5835a',{n:8,...round}),shift(gem(2.4,6,6,glow,{low:.5,glow:.7,line:.5}),-3.4,11.4,0)],sleeve),
    right:arm(dim,[-4,-8,5.4],[hand(deep,2.6)],sleeve),
    // the beetle that sits on the shoulder
    pet:[orb(4.6,'#8a63d8',{squash:.8}),shift(orb(2.8,'#c9a9ff',{n:12,rows:8}),0,.6,4.4),...pair({...shift(ball(.8,'#ffffff',{n:6,rows:4,line:0,rim:0}),1.2,1.4,6.6),glow:1}),...pair(shift(pillow([[0,0],[3.4,-1.6],[4.2,-6],[.6,-8]],1.8,'#a582ec',{line:.5}),.2,3.6,-1)).map(b => turnX(b,-1.2))],
    hold:{...shoulder,head:[0,31,0],feelers:[0,10.6,3],wingL:[.4,20,-7.6],wingR:[-.4,20,-7.6],pet:[-12,26.5,-1],...at},on:{feelers:'head'}
  }
}
const time = () => {
  const lit = '#e4dbff', dim = '#8f7fc9', deep = '#4b4170', yellow = '#ffd98a', sleeve = {end:4.8,cuff:yellow}
  const {at,...feet} = legs(deep,yellow)
  return {
    ...feet,
    body:[turned(fine([[11.2,5],[12.2,6.4],[9.8,13],[7.2,19],[5.8,22]]),lit,{deep:.88}),
      wrap([[12.2,6],[9.8,13],[7.6,18.6]],-.075,.075,dim,{n:6,out:.8}),
      wrap([[10.6,11.6],[9.6,15],[8.2,19.4]],t => -.02-.2*t,t => .02+.2*t,yellow,{n:14,out:1.2}),
      shift(turned([[6.6,-.4],[8.8,1.6],[7.6,3.4],[5.8,4.4]],yellow),0,18.6,0)],
    cape:[cape([[13.4,-15],[11.6,-9],[9.6,-3.6],[7.2,0]],t => .28-t*.04,dim,{deep:.96,out:1.2})],
    head:[orb(10.8,night,{n:22,rows:14}),
      // one half of the face is a mask
      move(ball(11.6,'#f6f0ff',{n:24,rows:14,...round}),([x,y,z]) => [Math.min(x*1.02,-.3),y,z]),
      {...shift(plate([[-7.8,1.6],[-2,-.6],[-2.4,-2.4],[-7.4,-.6]],1.6,'#5b3fae',{cut:.3,at:x => Math.sqrt(1-(x/12.6)**2)*11.4,line:0,rim:0}),0,.6,.6),glow:.5},
      {...shift(plate([[7.8,1.6],[2,-.6],[2.4,-2.4],[7.4,-.6]],1.6,'#ffe08a',{cut:.3,at:x => Math.sqrt(1-(x/12)**2)*10.6,line:0,rim:0}),0,.6,.5),glow:1}],
    // the dial behind the head turns slowly
    dial:[turnX(shift(drum(17.6,2.2,40,deep,{cut:.04,line:0}),0,-1.1,0),TAU/4),
      turnX(lathe([[16.4,-1.7],[18.8,-1.7],[18.8,1.7],[16.4,1.7]],40,yellow,{line:0,smooth:true}),TAU/4),
      ...Array.from({length:12},(_, i) => turnZ(shift(box(i%3 ? 1 : 1.7,i%3 ? 2.6 : 4.2,1.2,'#ffe9b8',{cut:.3,glow:.4,line:0,rim:0}),0,i%3 ? 13 : 11.6,1.2),i/12*TAU))],
    left:arm(lit,[4,-8.2,5.2],[hand('#fff3d0',2.6)],sleeve),
    right:arm(lit,[-4.2,-7.6,5.4],[hand('#fff3d0',2.6),plate([[-.9,-9],[.9,-9],[1.6,9],[3.8,10],[0,19],[-3.8,10],[-1.6,9]],1.8,yellow,{cut:.6,glow:.35,line:0}),shift(turnX(turned([[2,-1],[3.6,-1],[3.6,1],[2,1]],yellow),TAU/4),0,-11,0)],sleeve),
    hold:{...shoulder,head:[0,30.6,0],dial:[0,31.4,-13.4],cape:[0,21,0],...at}
  }
}
export const heroes = {hunter,bulwark,weaver,dancer,swarm,time}
