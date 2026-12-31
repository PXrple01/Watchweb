// The six figures you can play, built by hand. They look to the front (+z), stand on 0 and are about 48 high.
// Every figure is a list of groups that move on their own: body, head, left, right, and orbit for things that circle.
import { TAU, ball, box, cone, drum, gem, lathe, mirror, mix, move, pair, pillow, plate, shift, stretch, tube, turnX, turnY, turnZ } from './kit.mjs'

const night = '#141330', mint = '#5af4e1', gold = '#ffd68a'
const boots = (c, x = 4.6) => pair([shift(box(6,5,9,c,{cut:1.6}),x,0,1.2)])
const hand = (c, r = 2.9) => ball(r,c,{n:7,rows:4})
// Two eyes that glow in a dark face. The face is a flat ball in the opening of the hood.
const eye = (w = 5.6, h = 2.5, slant = 1.3) => plate([[-w/2,h/2+slant],[-w/2,-h/2+slant*.4],[w/2,-h/2-slant*.25],[w/2,h/2-slant*.55]],1.6,mint,{cut:.3,line:0,rim:0})
function face(c, {y = 0, z = 6.4, r = 9.2, wide = 4.6, up = .2, w, h, slant} = {}) {
  const e = b => ({...b,color:c,glow:1}), look = p => Math.sqrt(Math.max(0,1-((p[0])/r)**2-((p[1]-y)/(r*.92))**2))*r*.62+z
  const on = b => move(b,p => [p[0],p[1],p[2]+look([p[0],p[1]])+.25])
  const one = e(on(shift(turnZ(eye(w,h,slant),0),wide,y+up,0)))
  return [shift(stretch(ball(r,night,{n:12,rows:7,line:0}),1,.92,.62),0,y,z),mirrorEye(one),one]
}
const mirrorEye = b => mirror(b)

// The front of a hood is open: everything there goes back behind the face
const open = b => move(b,([x,y,z]) => [x,y,z>5.4 ? 5.4 : z])
const hunter = () => {
  const lit = '#f3fbff', dim = '#b9d3e6', scarf = '#35c9b9'
  return {
    body:[boots('#2b2c55'),
      lathe([[11.5,4],[12.6,6],[10.6,14],[7.2,22]],9,lit,{deep:.86,turn:.5}),
      shift(plate([[-3.4,4.5],[3.4,4.5],[2.4,20],[-2.4,20]],2.4,'#8fb0c9',{cut:.6}),0,0,9.2),
      shift(lathe([[8.4,0],[10.4,2.2],[9,5],[6.6,6]],10,scarf,{deep:.9}),0,18.6,0),
      // the two ends of the scarf fly behind him
      ...[[-3.4,-.35,0],[3.2,-.1,1]].map(([x,a,i]) => shift(turnX(turnY(plate([[-2.6,0],[2.6,0],[3.6,-13-i*3],[0,-16-i*3],[-3.2,-12.5-i*3]],1.8,i ? scarf : mix(scarf,'#0c0e1e',.18),{cut:.5}),a),.62),x,21,-6)),
      // his quiver
      shift(turnZ([drum(3.4,13,7,'#7a5a86',{cut:.1}),...[[-1,.6],[1.2,-.4],[.2,1.3]].map(([x,z]) => shift(gem(1.5,5,4,mint,{low:.3,glow:.35}),x,12.4,z))],.5),4.4,11,-9.4)],
    head:[open(move(ball(12.6,lit,{n:11,rows:8}),([x,y,z]) => [x*(y>4 ? 1-(y-4)*.018 : 1),y+Math.max(0,-z-3)*.34*Math.max(0,y)/9,z*1.02-Math.max(0,y-6)*.34])),
      // the opening of the hood
      shift(turnX(lathe([[9.4,-1.6],[11.4,-.2],[10.6,1.8],[9,1.6],[9,-1]],12,dim,{deep:.94}),TAU/4),0,-1.2,6.6),
      ...face(mint,{y:-1.2,z:3.8,r:9.6,wide:4.5,up:.6}),
      // feathers at the side of the hood, so you see at once where he looks
      ...pair(shift(turnY(turnZ([plate([[0,-2],[4,1.5],[5.2,9],[1.4,6]],1.5,scarf,{cut:.4}),shift(plate([[0,-3],[4.6,-.4],[7.8,5.6],[2,3]],1.4,mix(scarf,'#ffffff',.35),{cut:.4}),0,-1,.8)],-.55),.5),10.6,2.5,-3))],
    left:[hand('#2b2c55'),
      tube(Array.from({length:9},(_, i) => { const a = (i/8-.5)*2.5; return [0,Math.sin(a)*13,Math.cos(a)*9-5.6] }),1.15,gold,{n:6,end:1.15}),
      ...[1,-1].map(s => shift(turnX(cone(1.7,4,5,'#fff3d0'),s>0 ? .5 : Math.PI-.5),0,s*12.2,-2.8)),
      tube([[0,12.3,-2.7],[0,0,-3.4],[0,-12.3,-2.7]],.28,'#ffffff',{n:4,glow:.6,rim:.3})],
    right:[hand('#2b2c55')],
    hold:{left:[11.5,14,6],right:[-10.5,13,5],head:[0,31,0]}
  }
}
const bulwark = () => {
  const lit = '#eef2ff', dim = '#98a1cd', dark = '#5b6496'
  return {
    body:[boots(dark,5.4),
      lathe([[11,4],[13,7],[12.6,15],[9,22]],8,lit,{deep:.84,turn:.5}),
      shift(plate([[-4,5],[4,5],[5.4,18],[0,21],[-5.4,18]],2.6,dim,{cut:.8}),0,0,10.6),
      shift(lathe([[9.6,0],[11.4,1.6],[9.4,3.4]],8,gold,{deep:.86,turn:.5}),0,8,0),
      ...pair([shift(turnZ(lathe([[6.4,0],[6.8,2],[4.6,5.4],[0,6.8]],7,dim),-.42),11.4,17,0),shift(turnZ(lathe([[7,0],[7.4,1.2],[6.8,2.2]],7,gold),-.42),11.2,16.2,0)])],
    head:[lathe([[8.6,-10],[10.8,-7],[11.4,2],[9.4,8.6],[5,12],[0,13]],10,lit,{deep:.96}),
      // the slit he looks through
      shift(plate([[-9,3],[9,3],[8.4,-1.6],[2.2,-3],[2,-9],[-2,-9],[-2.2,-3],[-8.4,-1.6]],3,night,{cut:.4,at:(x) => Math.sqrt(Math.max(0,1-(x/12)**2))*10.4}),0,0,.2),
      ...pair({...shift(plate([[2,1.8],[7.6,2.4],[7,-.2],[2.4,.2]],1.4,mint,{cut:.3,at:x => Math.sqrt(1-(x/12)**2)*10.4,line:0,rim:0}),0,0,1.8),glow:1}),
      shift(plate([[-12,2],[-8,12],[0,16.4],[7,14],[11,6],[7,9],[0,11.6],[-6,8]],3.4,gold,{cut:1}),0,0,0)].map((b, i) => i===4 ? shift(turnY(b,TAU/4),0,1.6,-1) : b),
    left:[ // a shield as tall as he is
      shift(plate([[-10,-14],[0,-19],[10,-14],[11.4,8],[0,13],[-11.4,8]].map(([x,y]) => [x,-y]),4.2,dim,{cut:1.4}),0,-1,3),
      shift(plate([[-7.4,-11],[0,-14.8],[7.4,-11],[8.4,6],[0,10],[-8.4,6]].map(([x,y]) => [x,-y]),2.4,lit,{cut:.8}),0,-1,5.6),
      shift(turnX(gem(4.4,3.6,4,gold,{low:.3,glow:.25}),TAU/4),0,1.6,6.4)],
    right:[hand(dark,3.3),shift(turnX([shift(drum(1.4,19,6,'#7a5a86'),0,-6,0),shift(turnZ(shift(drum(4.4,11,6,dim),0,-5.5,0),TAU/4),0,13.4,0),shift(turnZ(shift(drum(4.8,2.4,6,gold),0,-1.2,0),TAU/4),0,13.4,0)],.35),0,0,0)],
    hold:{left:[9.4,14,9],right:[-13.6,13,3],head:[0,32,0]}
  }
}
const weaver = () => {
  const lit = '#f3eaff', dim = '#b196e2', deep = '#6d4fb0', pink = '#ffb8f2'
  const rune = (c, k = 1) => [stretch(shift(gem(4.2,12,4,c,{low:.5,glow:.5}),0,-6,0),k)]
  return {
    body:[lathe([[14.6,0],[15.6,1.8],[11.4,9],[8,17],[6.4,22]],9,lit,{deep:.88,turn:.5}),
      shift(turnX(plate([[-4.2,0],[4.2,0],[2.6,20],[-2.6,20]],2.2,deep,{cut:.6}),-.34),0,1.6,13.4),
      shift(lathe([[15,0],[16,1.4],[14.6,3]],9,dim,{deep:.88,turn:.5}),0,.6,0),
      shift(lathe([[7.6,0],[9.6,1.8],[6.8,4.6]],9,dim),0,18.6,0),
      // wide sleeves
      ...pair(shift(turnZ(turnX(lathe([[5.4,-10],[4.8,-8.6],[2.8,0]],7,dim),-.5),.62),7.4,18,1.4))],
    head:[open(move(ball(12.6,lit,{n:11,rows:8}),([x,y,z]) => [x*(y>5 ? 1-(y-5)*.045 : 1),y+Math.max(0,y-6)*.8,z-Math.max(0,y-5)*.5])),
      // the tip of the hood bends forward
      tube([[0,14.5,-3.4],[1.4,18.4,-4.6],[4.6,19.8,-3],[7,17.4,-1]],3,lit,{end:.9,n:7,line:1}),
      shift(turnX(lathe([[9.4,-1.6],[11.4,-.2],[10.6,1.8],[9,1.6],[9,-1]],12,dim,{deep:.94}),TAU/4),0,-1.2,6.6),
      ...face(pink,{y:-1.2,z:3.8,r:9.6,wide:4.5,up:.3,h:2.9,slant:.7})],
    left:[hand(deep,2.6)],right:[hand(deep,2.6)],
    orbit:[...[[pink,.9],['#cf9bff',1.05],['#a6d8ff',.8]].map(([c,k], i) => { const a = i/3*TAU; return shift(turnY(rune(c,k),-a),Math.sin(a)*19,0,Math.cos(a)*19) })],
    hold:{left:[12.4,9.5,6],right:[-12.4,9.5,6],head:[0,31,0],orbit:[0,19,0]}
  }
}
const dancer = () => {
  const lit = '#ffb3c1', dim = '#c97186', hair = '#ff8fa6', cloth = '#f4f9ff'
  const blade = () => plate([[-1.2,2],[-7.4,.6],[-12.6,-5],[-13.6,-13.4],[-9.8,-7.4],[-4.6,-3.4],[-.6,-2.4]],1.8,'#d9f7ff',{cut:.8,glow:.18})
  return {
    body:[pair([shift(box(4.4,9,6,'#39305c',{cut:1.2}),3.6,0,.6)]),
      lathe([[10.8,6.4],[11.4,8],[6.8,13.4],[5.2,16],[6.8,21.4]],8,cloth,{deep:.82,turn:.5}),
      ...[-.9,-.3,.3,.9,2.2,3.1,4].map((a, i) => shift(turnY(turnX(plate([[-2.8,0],[2.8,0],[3.4,-8.4],[0,-11.4],[-3.4,-8.4]],1.4,i%2 ? lit : hair,{cut:.4}),-.36),a),Math.sin(a)*6.4,14.4,Math.cos(a)*5.4)),
      shift(lathe([[6,0],[7,1.6],[5.8,3]],8,hair),0,13,0)],
    head:[lathe([[5.6,-10.4],[9.4,-7.4],[11.4,-1],[10.8,5],[7,10.4],[0,12]],10,lit),
      shift(plate([[-8.6,3.4],[0,5.6],[8.6,3.4],[7.8,-4.4],[0,-6.4],[-7.8,-4.4]],3,night,{cut:.5,at:x => Math.sqrt(Math.max(0,1-(x/12)**2))*10}),0,0,.4),
      ...pair({...shift(turnZ(plate([[1.6,1],[7.2,3],[7,.4],[2,-.8]],1.4,mint,{cut:.3,at:x => Math.sqrt(1-(x/12)**2)*10,line:0,rim:0}),0),0,-.4,2.1),glow:1}),
      // a long ribbon of hair
      shift(ball(4.4,hair,{n:8,rows:5}),0,8.4,-8.4),
      shift(ribbon([[0,7,-10],[2.6,5,-16],[5.6,-1,-21],[6,-9,-24],[9,-16,-28]],[4,5,4.4,3,.8],hair),0,0,0),
      shift(ribbon([[-1,7,-10],[-3.4,2,-15],[-5,-6,-18],[-3.4,-13,-20]],[3.4,4,3.2,.8],'#e0677f'),0,0,0)],
    left:[hand(cloth,2.5),shift(turnY(mirror(blade()),-.55),0,0,1)],
    right:[hand(cloth,2.5),shift(turnY(blade(),.55),0,0,1)],
    hold:{left:[10.4,14.4,4.4],right:[-10.4,14.4,4.4],head:[0,31.6,0]}
  }
}
// A flat band along points in space, w: how wide it is at each of them
function ribbon(points, w, color) {
  const sides = [], row = points.map((p, i) => { const k = w[i]/2, t = Math.min(1,.5+k*.2); return [[p[0]-k,p[1],p[2]+t],[p[0]+k,p[1],p[2]+t],[p[0]+k,p[1]-t,p[2]-t],[p[0]-k,p[1]-t,p[2]-t]] })
  for (let k = 0; k+1<row.length; k++) for (let i = 0; i<4; i++) { const j = (i+1)%4; sides.push([row[k][j],row[k][i],row[k+1][i],row[k+1][j]]) }
  sides.push(row[0],[...row.at(-1)].reverse())
  return {sides,color,glow:0,line:1,rim:1}
}
const swarm = () => {
  const lit = '#e4f9c8', dim = '#7fb277', deep = '#4a7350', glow = '#f1ff8a'
  return {
    body:[lathe([[12.6,0],[13.8,2],[12.8,8],[9.8,16],[7,21]],9,lit,{deep:.88,turn:.5}),
      ...[3.4,9,14.4].map((y, i) => shift(lathe([[13.4-i*1.7,0],[14.4-i*1.8,1.4],[12.6-i*1.9,3]],9,i%2 ? dim : deep,{deep:.88,turn:.5}),0,y,0)),
      ...pair(shift(turnZ(turnX(lathe([[4.8,-9],[4.4,-7.6],[2.6,0]],7,dim),-.5),.62),7.4,18,1.4)),
      // two wing cases on the back
      ...pair(shift(turnY(turnX(pillow([[0,0],[6,-3],[7.4,-12],[2.6,-19],[-.6,-10]],4,dim),.3),Math.PI-.18),-.6,20,-8))],
    head:[open(lathe([[7,-11],[11,-8.4],[13,-1],[12.2,5],[8.4,10.4],[0,13]],10,lit)),
      // ribs on the hood, like a shell
      ...[-.62,0,.62].map(a => shift(tube(Array.from({length:7},(_, i) => { const b = .5+i*.42; return [Math.sin(a)*Math.sin(b)*13.2,Math.cos(b)*13.2+.2,-Math.sin(b)*Math.cos(a)*13.2*.96+1] }),1.1,dim,{n:5}),0,0,0)),
      shift(turnX(lathe([[9.4,-1.6],[11.4,-.2],[10.6,1.8],[9,1.6],[9,-1]],12,dim,{deep:.94}),TAU/4),0,-1.6,7),
      ...face(glow,{y:-1.6,z:4.2,r:9.6,wide:4.5,up:.4,h:3,slant:.9}),
      ...pair([tube([[4,10,3],[6.4,16,5],[10.6,19,8]],.9,'#d8f29a',{end:.6}),shift(ball(2.1,'#f1ffd0',{n:7,rows:4,glow:.7}),10.8,19.6,8.4)])],
    left:[hand(deep,2.6),tube([[0,-12,1],[0,0,0],[0,12,-1],[-2,17,0],[-6,17.4,0],[-6.6,13.6,0]],1.2,'#a5835a',{n:6}),shift(gem(2.4,6,5,glow,{low:.5,glow:.7}),-3.4,11.4,0)],
    right:[hand(deep,2.6)],
    // the beetle that sits on the shoulder
    pet:[ball(4.6,'#8a63d8',{n:8,rows:5,squash:.8}),shift(ball(2.8,'#c9a9ff',{n:7,rows:4}),0,.6,4.4),...pair({...shift(ball(.8,'#ffffff',{n:5,rows:3,line:0,rim:0}),1.2,1.4,6.6),glow:1}),...pair(shift(turnZ(pillow([[0,0],[3.4,-1.6],[4.2,-6],[.6,-8]],1.8,'#a582ec'),0),.2,3.6,-1)).map(b => turnX(b,-1.2))],
    hold:{left:[12,10,6],right:[-12,10,6],head:[0,31,0],pet:[-12,24.5,1]}
  }
}
const time = () => {
  const lit = '#e4dbff', dim = '#8f7fc9', deep = '#4b4170', yellow = '#ffd98a'
  return {
    body:[lathe([[13.4,0],[14.4,2],[10.8,10],[7.6,18],[6,22]],8,lit,{deep:.86,turn:.5}),
      shift(turnX(plate([[-4.6,0],[4.6,0],[2.8,17],[-2.8,17]],2.2,dim,{cut:.6}),-.32),0,1.4,12.2),
      shift(plate([[-11,7],[0,1],[11,7],[8.4,-3],[0,-8],[-8.4,-3]],3,yellow,{cut:1,at:x => 9-Math.abs(x)*.62}),0,15.6,0),
      shift(lathe([[6.6,0],[8.6,1.8],[6,4]],8,yellow),0,18.6,0),
      ...pair(shift(turnZ(turnX(lathe([[5,-9.4],[4.6,-8],[2.8,0]],7,dim),-.5),.62),7.4,18,1.4))],
    head:[ball(10.8,night,{n:11,rows:8}),
      // one half of the face is a mask
      move(ball(11.6,'#f6f0ff',{n:12,rows:8}),([x,y,z]) => [Math.min(x*1.02,-.3),y,z]),
      {...shift(plate([[-7.8,1.6],[-2,-.6],[-2.4,-2.4],[-7.4,-.6]],1.6,'#5b3fae',{cut:.3,at:x => Math.sqrt(1-(x/12.6)**2)*11.4,line:0,rim:0}),0,.6,.6),glow:.5},
      {...shift(plate([[7.8,1.6],[2,-.6],[2.4,-2.4],[7.4,-.6]],1.6,'#ffe08a',{cut:.3,at:x => Math.sqrt(1-(x/12)**2)*10.6,line:0,rim:0}),0,.6,.5),glow:1}],
    // the dial behind the head turns slowly
    dial:[turnX(shift(drum(17.6,2.2,24,deep,{cut:.04,line:.4}),0,-1.1,0),TAU/4),
      turnX(lathe([[16.4,-1.7],[18.8,-1.7],[18.8,1.7],[16.4,1.7]],24,yellow,{line:.4}),TAU/4),
      ...Array.from({length:12},(_, i) => turnZ(shift(box(i%3 ? 1 : 1.7,i%3 ? 2.6 : 4.2,1.2,'#ffe9b8',{cut:.3,glow:.4}),0,i%3 ? 13 : 11.6,1.2),i/12*TAU))],
    left:[hand('#fff3d0',2.6)],
    right:[hand('#fff3d0',2.6),plate([[-.9,-9],[.9,-9],[1.6,9],[3.8,10],[0,19],[-3.8,10],[-1.6,9]],1.8,yellow,{cut:.6,glow:.35}),shift(turnX(lathe([[2,-1],[3.6,-1],[3.6,1],[2,1]],9,yellow),TAU/4),0,-11,0)],
    hold:{left:[12,9.6,6],right:[-12.4,11,6.4],head:[0,30.6,0],dial:[0,31.4,-9.6]}
  }
}
export const heroes = {hunter,bulwark,weaver,dancer,swarm,time}
