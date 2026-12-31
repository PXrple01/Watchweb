// What items and abilities bring into the fight: the rabbit, the beetles, the train, the tower out of a book and other small
// helpers. They look to the front (+z), stand on 0 and are as large as in the rules (one point is one point).
// round ones that roll have their middle on 0. rules/scene.js puts them on the field.
import { TAU, ball, bend, box, dice, drum, lathe, gem, pair, rock, shift, stretch, tube, turnX, turnY, turnZ } from './kit.mjs'

const ink = '#1b1838', paper = '#fff6ea', gold = '#ffd68a', random = dice(41)
const round = {smooth:true,line:0,crease:60}
const orb = (r, c, more) => ball(r,c,{n:22,rows:14,...round,...more})
const turned = (profile, c, more) => lathe(bend(profile,4),28,c,{...round,...more})
const eyes = (x, y, z, r = 1.1) => pair(shift(orb(r,ink),x,y,z))

const rabbit = () => [
  shift(stretch(orb(9,paper),.95,.92,1.15),0,8.4,-2),shift(orb(7.6,paper),0,17,5.4),shift(orb(3.6,'#ffffff'),0,9,-12.6),
  ...pair([tube(bend([[2.8,21.5,4.6],[4.2,28,3.4],[4,34,.8]],4),t => 1.7+1.1*Math.sin(t*Math.PI*.8),paper,{n:14,...round}),
    tube(bend([[3,23.5,6],[4.2,28,5.2],[4,31.6,3.4]],4),t => .5+.7*Math.sin(t*Math.PI),'#ffb3c8',{n:10,...round}),
    shift(stretch(orb(3.2,paper),.95,.7,1.5),4,2.2,4)]),
  ...eyes(3.1,18.2,12,1.3),shift(orb(1.1,'#ff8fa6'),0,15.8,13)]

// A beetle: a round back with a line in the middle, a lighter head and six legs
const beetle = (legs = '#5d3fae') => [
  shift(stretch(orb(6.6,'#8f63e6',{gloss:.7}),1,.8,1.15),0,5.6,-1.6),tube(bend([[0,9.7,4.2],[0,11,-1],[0,9,-7.2]],4),.55,legs,{n:8,...round}),
  shift(orb(4,'#dccbff'),0,5,6.6),...eyes(1.9,6.3,9.7,1.1),
  ...pair([...[-4.4,-.4,3.4].map(z => tube(bend([[4.4,4.4,z],[8.6,5,z*1.15],[10,.8,z*1.45]],3),.95,legs,{n:8,...round})),
    tube(bend([[1.2,8.2,8.2],[2.6,10.8,9.8],[4.4,11.6,11.4]],3),.5,legs,{n:8,...round}),shift(orb(1,gold,{glow:.3}),4.5,11.7,11.5)])]
const queen = () => [...stretch(beetle('#4b3391'),2.75),
  shift(turnX([turned([[7,0],[7.6,1.2],[7.4,3.6],[6.2,3.6],[6.2,.4]],gold,{hole:true,gloss:1}),...Array.from({length:5},(_, i) => shift(orb(1.9,gold,{gloss:1}),Math.sin(i/5*TAU)*6.9,5.4,Math.cos(i/5*TAU)*6.9))],-.2),0,24,17)]

// A tower that folds out of an open book
const tower = () => [shift(box(54,3.4,25,'#8a63dc'),0,1.8,1),...pair(shift(turnZ(box(24,4.4,21,paper),.1),12.6,5,1)),
  shift(drum(10.6,28,28,'#fff3dc',{cut:.05,...round}),0,5,0),shift(turned([[10.4,0],[14.8,.4],[14.6,2.2],[8,10],[0,18.5]],'#ff8fa6'),0,31.5,0),shift(orb(2.1,gold,{gloss:1}),0,50.4,0),
  shift(stretch(orb(3.4,ink),1,1.25,.4),0,21,10.4),shift(stretch(orb(4.2,'#a5835a'),1,1.4,.4),0,9.6,10.4)]

const wheel = r => [turnZ(shift(drum(r,4.4,24,'#3c3a55',{cut:.12,...round}),0,-2.2,0),TAU/4),shift(orb(r*.36,gold,{gloss:1}),2,0,0)]
const wheels = (r, list) => list.map(z => pair(shift(wheel(r),13.4,r,z))).flat(2)
const teal = '#6fd3c4', deep = '#4fa3a5', lamp = '#fff3b0'
const loco = () => [shift(box(22,11,72,'#3c3a55'),0,11.5,0),shift(turnX(drum(12.4,44,30,'#a8f0e4',{cut:.07,...round}),TAU/4),0,24,-8),
  ...[2,20].map(z => shift(turnX(turned([[12,-1.6],[13.4,-.6],[13.4,.6],[12,1.6]],gold,{hole:true,gloss:1}),TAU/4),0,24,z)),
  shift(box(28,33,25,teal),0,29,-21),shift(box(33,5.4,31,deep),0,48,-21),...pair(shift(box(2.6,11,12,lamp,{glow:.75}),14,34,-21)),
  shift(turned([[4.4,0],[4.4,9],[7,13],[7,16],[4.6,16.4]],deep),0,33,24),shift(orb(4.4,gold,{gloss:1}),0,36.4,9),
  shift(orb(4.8,lamp,{glow:.9}),0,25,37),shift(box(25,7.4,9,'#ff8fa6'),0,8.6,38),...wheels(7.4,[-25,-6,13,29])]
const wagon = () => [shift(box(22,11,64,'#3c3a55'),0,11.5,0),shift(box(28,31,62,teal),0,27,0),shift(box(32,5.4,66,deep),0,43,0),
  ...[-19,0,19].map(z => pair(shift(box(2.6,11.4,11.4,lamp,{glow:.75}),14,30,z))).flat(),...wheels(6.8,[-20,20])]

const snow = () => [rock(20,'#f4f9ff',random,{rough:.2,squash:.97})]
const wreck = () => [orb(19,'#5c5a78',{gloss:1}),shift(turned([[7,-1.6],[8,1],[6.6,3.4]],'#8d8ab0',{gloss:1}),0,16.6,0),shift(turnY(turnX(turned([[2.6,-1.3],[4.4,-1.3],[4.4,1.3],[2.6,1.3]],'#c3bfd6',{hole:true,gloss:1}),TAU/4),.5),0,22.4,0)]
const gun = () => [...[0,1,2].map(i => turnY(tube([[0,11,0],[0,6,5],[0,1.2,9.4]],1.5,'#a08cd8',{n:12,...round}),i/3*TAU+.5)),shift(orb(7.4,'#efe4ff',{gloss:.5}),0,14.6,0),
  shift(turnX(turned([[2.6,0],[3,10],[4.2,13],[4.2,16],[2.6,16.4]],gold,{gloss:1}),TAU/4),0,15,5),shift(orb(2.2,'#8a63dc',{glow:.3}),0,22,0)]
const egg = () => [shift(stretch(orb(8,'#e6f7c4'),1,1.25,1),0,9.8,0),...[[3.6,12,6.4,2],[-4,8,6,2.3],[-1,15.6,5,1.5],[6.6,7,2.6,1.7],[-6.6,13,-1,1.9],[2,8,-7.4,2.2]].map(([x,y,z,r]) => shift(stretch(orb(r,'#8fbf62'),1,1,.7),x,y,z))]
const dove = () => [stretch(orb(6.6,'#ffffff'),.86,.8,1.45),shift(orb(4.7,'#ffffff'),0,4.2,8.6),shift(stretch(orb(1.4,'#ffb35c'),1,.8,2),0,3.6,13.4),...eyes(2.6,5.6,11.8,.9),
  shift(stretch(orb(5,'#dfe8ff'),1,.3,1.3),0,1.2,-11.4),...pair(shift(turnZ(stretch(orb(8,'#e8efff'),1.35,.26,.78),.5),10,5.2,-.6)),
  shift(box(11,7.4,1.8,paper),0,.6,16),shift(orb(1.5,'#ff5f74'),0,.6,17)]
const corn = () => [[0,0,0,5],[4.4,2,1.6,4],[-4.2,1.6,-1,4.3],[.6,4,-3,3.6],[-.6,-1.6,4.2,3.8]].map(([x,y,z,r], i) => shift(orb(r,i%2 ? '#fff6d8' : '#ffffff'),x,y,z)).concat(shift(orb(2.6,'#ffc95a'),1.6,-3,2.4))
const glove = () => [stretch(orb(11,'#ff5564',{gloss:.6}),.92,.92,1.12),shift(orb(5.2,'#ff5564',{gloss:.6}),8.4,2.6,1.4),shift(turnX(turned([[7.4,0],[8.6,1.4],[8.6,5.4],[7.2,7]],'#e23b52'),TAU/4),0,0,-15.6),shift(turnX(turned([[8,-1],[9.2,0],[8,1]],paper),TAU/4),0,0,-15)]
// A drop out of a lava lamp
const drop = () => [stretch(orb(13,'#ff6fb6',{glow:.35,gloss:.8}),1,.96,1),shift(orb(3.6,'#ffb0d8',{glow:.5}),-6.4,6.6,8)]
const rune = () => [shift(gem(8,24,6,'#cf9bff',{low:.5,glow:.4,line:0,gloss:1}),0,-12,0)]

export const pets = Object.fromEntries(Object.entries({rabbit,beetle,queen,tower,loco,wagon,snow,wreck,gun,egg,dove,corn,glove,drop,rune}).map(([id,make]) => ['pet:'+id,() => ({body:make()})]))
