// The tournament tree of Blue Lock. Every arc is one round. In every round half of the players
// are out, so the tree has exactly as many rows as there are arcs. Your way shines, and the cup
// at the top stays white until the story has an end. The stadiums are invented.
// Before you draw it anew: read AGENTS.md in this folder and the plan in bluelock.md.
import { TAU, between, box, oval } from './kit.js'
import { frame } from './paper.js'
import * as m from './motifs.js'

const wide = 1700, middle = wide/2, step = 255, top = 804, foot = 470, spread = 424
export const fonts = {}
export const look = {face:'"Barlow Condensed", Manrope, sans-serif', style:'italic 900', names:{paper:'#f4f1e4', ink:'#0f1430', pale:'#6d7084', accent:'#d9f43a', desk:'#0a0c18', lit:'#ffffff', dark:'#0f1230'}, hand:{paper:'#f4f1e4', ink:'#0f1230'}}
export const colors = {
  night:'#1a2160', deep:'#10153f', neon:'#d9f43a', blue:'#4a5bea', violet:'#8a7bea', grass:'#6cc04a', stripe:'#8ed65c', leaf:'#3f9a5e', pine:'#2b3f9c', steel:'#8f9be0', cloud:'#ffffff',
  wall:'#cfd5f7', roof:'#4a5bea', red:'#ff4d5e', gold:'#ffd23d', orange:'#ff9a3d', wood:'#8a6a5c', stone:'#7a86d8', sand:'#e9e6d6', water:'#5fd0ee', pink:'#ff8fb1', ice:'#c4e6ff', dim:'#39449a', light:'#fbffd6'
}

const open = points => Object.assign(points,{closed:false})
// --- The pitch under every round: a field seen from a corner --------------------------------

const W = 132, H = 62
// From the field to the sheet: "u" runs along the field and "v" across it, both from -1 to 1.
const at = (u, v) => [(u-v)*W/2,(u+v)*H/2]
const field = (a, b, c, d) => [at(a,b),at(c,b),at(c,d),at(a,d)]
function pitch(k) {
  k.form([at(-1.080,1.080),at(1.080,1.080),at(1.080,-1.080),[at(1.080,-1.080)[0],at(1.080,-1.080)[1]+15],[at(1.080,1.080)[0],at(1.080,1.080)[1]+15],[at(-1.080,1.080)[0],at(-1.080,1.080)[1]+15]],'dim',{line:1.800})
  k.dots([at(1.080,1.080),at(1.080,-1.080),[at(1.080,-1.080)[0],at(1.080,-1.080)[1]+15],[at(1.080,1.080)[0],at(1.080,1.080)[1]+15]],.46)
  k.form(field(-1.080,-1.080,1.080,1.080),'grass',{line:1.700})
  for (let i=0; i<6; i+=2) k.flat(field(-1.080+i*.36,-1.080,-1.080+(i+1)*.36,1.080),'stripe')
  const lines = [field(-.96,-.94,.96,.94),open([at(0,-.94),at(0,.94)]),field(-.96,-.5,-.62,.5),field(.62,-.5,.96,.5),field(-.96,-.24,-.82,.24),field(.82,-.24,.96,.24),
    Array.from({length:28},(_,i) => at(Math.cos(i*TAU/28)*.26,Math.sin(i*TAU/28)*.36))]
  k.strokes(lines,2,'cloud')
}
const goal = (k, u, back = 1) => {
  const [ax,ay] = at(u,-.26), [bx,by] = at(u,.26), dx = 9*back, tall = 27, net = []
  for (let i=1; i<6; i++) { const x = between(ax,bx,i/6), y = between(ay,by,i/6); net.push(open([[x,y-tall],[x+dx,y-tall+7],[x+dx,y+4]])) }
  for (let j=1; j<4; j++) net.push(open([[ax+dx,ay+4-j*6],[bx+dx,by+4-j*6]]))
  k.loose(() => k.strokes(net,.9))
  k.line(open([[ax,ay],[ax,ay-tall],[bx,by-tall],[bx,by]]),4.200,'ink',true)
  k.line(open([[ax,ay],[ax,ay-tall],[bx,by-tall],[bx,by]]),2.300,'cloud',true)
}
function ball(k, x, y, r) {
  k.at(x,y,r/10,() => {
    k.form(oval(0,0,10),'cloud',{line:1.500})
    k.flat('M0 -4.200L4 -1.300L2.500 3.400H-2.500L-4 -1.300Z M0 -10L3 -8.600L0 -6.800L-3 -8.600Z M9.600 -2.500L9 1.400L7 -.4L7.400 -3.600Z M-9.600 -2.500L-9 1.400L-7 -.4L-7.400 -3.600Z M5.800 8L2.600 9.600L3.600 6.600L6.600 5.600Z M-5.800 8L-2.600 9.600L-3.600 6.600L-6.600 5.600Z','ink')
    k.strokes(['M0 -6.800V-4.200','M4 -1.300L7 -.8','M-4 -1.300L-7 -.8','M2.500 3.400L4 6.200','M-2.500 3.400L-4 6.200'],.9)
    k.shade(oval(0,0,10),(u,v) => (u*.6+v*.7-.72)*.9)
  })
}
// A lamp on a mast throws its light down.
function lamp(k, x, y, h, s = 1, flip) {
  k.at(x,y,s,() => {
    k.strokes([`M-5 0L-2.500 ${-h}`,`M5 0L2.500 ${-h}`],1.700,'steel')
    const cross = [], n = Math.round(h/11); for (let i=0; i<n; i++) { const half = 5-2.500*i/n; cross.push(`M${-half} ${-i*h/n}L${half-.2} ${-(i+1)*h/n}`,`M${half} ${-i*h/n}L${.2-half} ${-(i+1)*h/n}`) } k.strokes(cross,.9,'steel')
    k.form(`M-17 ${-h-1}L15 ${-h-7}L17 ${-h-25}L-15 ${-h-19}Z`,'steel',{line:1.400})
    let d = ''; for (let i=0; i<4; i++) for (let j=0; j<2; j++) d += oval(-10.500+i*7.400,-h-6.500-j*7.500-i*1.400,2.700)
    k.form(d,'light',{line:.9})
  },{flip})
}
const flag = (k, x, y, h, fill) => k.at(x,y,1,() => {
  k.line(open([[0,0],[0,-h]]),3.200,'ink',true); k.line(open([[0,0],[0,-h]]),1.700,'cloud',true)
  k.form(`M0 ${-h}Q9 ${-h-4} 17 ${-h+1}T34 ${-h}L28 ${-h+8}L34 ${-h+16}Q25 ${-h+19} 17 ${-h+17}T0 ${-h+16}Z`,fill,{line:1.300})
})
const beam = (k, points, alpha = .5) => k.flat(points,'light',alpha)
// A player far away, only a shadow
const player = (k, x, y, s, flip) => k.at(x,y,s,() => { k.flat('M-3.500 -13Q0 -16 4 -13L6.500 -5L5 -4.500L3.500 -8L3 -4L5.500 3.500H3.300L.5 -3L-2 3.500H-4.200L-2.600 -4L-3 -8L-5 -4.500L-6.300 -5.300Z','ink'); k.flat(oval(.3,-17,2.900),'ink') },{flip})
// A stadium seen from above
function bowl(k, x, y, w, h, {roof = 'blue', stand = 'violet', tall = 26, lamps = true, windows = 15} = {}) {
  k.at(x,y,1,() => {
    const wall = `M${-w} ${-tall}V0A${w} ${h} 0 0 0 ${w} 0V${-tall}Z`
    if (lamps) for (const side of [-1,1]) lamp(k,side*w*.8,-tall-h*.42,w*.26,w/115,side>0)
    k.form(wall,roof,{line:1.800})
    const panes = []
    for (let i=0; i<windows; i++) { const a = (i+.5)/windows*Math.PI, b = a+Math.PI/windows*.36, p = angle => [-Math.cos(angle)*w,Math.sin(angle)*h]; const [x1,y1] = p(a-Math.PI/windows*.36), [x2,y2] = p(b); panes.push([[x1,y1-tall*.26],[x2,y2-tall*.26],[x2,y2-tall*.74],[x1,y1-tall*.74]]) }
    for (const pane of panes) k.form(pane,'neon',{line:1})
    k.shade(wall,u => (u-.5)*1.100)
    k.form(oval(0,-tall,w,h),roof,{line:1.700})
    k.form(oval(0,-tall+1,w*.84,h*.82),stand,{line:1.300})
    const seats = []; for (let i=0; i<30; i++) { const a = i*TAU/30; seats.push(`M${Math.cos(a)*w*.84} ${-tall+1+Math.sin(a)*h*.82}L${Math.cos(a)*w*.6} ${-tall+3+Math.sin(a)*h*.56}`) } k.strokes(seats,1)
    k.shade(oval(0,-tall+1,w*.84,h*.82),(u,v) => (.5-v)*.9)
    k.form(oval(0,-tall+3,w*.6,h*.56),'grass',{line:1.400})
    k.clip(oval(0,-tall+3,w*.6,h*.56),() => { for (let i=-3; i<4; i+=2) k.flat(box(i*w*.17-w*.085,-tall-h,w*.17,h*2),'stripe') })
    k.strokes([box(-w*.42,-tall+3-h*.3,w*.84,h*.6),`M0 ${-tall+3-h*.3}V${-tall+3+h*.3}`,oval(0,-tall+3,w*.11,h*.13),box(-w*.42,-tall+3-h*.15,w*.12,h*.3),box(w*.3,-tall+3-h*.15,w*.12,h*.3)],1.200,'cloud')
  })
}

// --- The rounds ----------------------------------------------------------------------------

const rounds = [
  // The gate in the forest
  k => {
    for (const [x,y,s] of [[-104,-22,1.500],[-82,-38,1.900],[-54,-52,2.100],[56,-52,2.200],[84,-36,1.800],[106,-20,1.500]]) m.pine(k,x,y,s)
    k.form('M-58 -16V-84L-46 -92H46L58 -84V-16Z','blue',{line:1.800}); k.dots('M20 -16V-92H46L58 -84V-16Z',.42); k.form('M-48 -74H48V-66H-48Z','neon',{line:1.200})
    k.form('M-27 -14V-58H27V-14Z','light',{line:1.500}); k.form('M-27 -14V-58L-41 -52V-4Z','steel',{line:1.400}); k.form('M27 -14V-58L41 -52V-4Z','steel',{line:1.400}); k.dots('M27 -14V-58L41 -52V-4Z',.42)
    k.loose(() => { beam(k,'M-27 -14H27L62 36H-62Z',.9); k.strokes(['M-27 -14L-62 36','M27 -14L62 36'],1.200) }); player(k,2,18,1.600); k.flat('M-1 24L8 24L24 46H4Z','ink',.75); ball(k,17,16,5)
  },
  // Five teams in one house
  k => {
    goal(k,-.96,-1); goal(k,.96)
    for (const [i,fill] of ['red','gold','neon','orange','pink'].entries()) { const u = -.84+i*.42, [x,y] = at(u,-1.020); flag(k,x,y,46,fill) }
    for (const [u,v,s,flip] of [[-.5,-.2,1.350],[-.2,.5,1.350,1],[.3,-.4,1.350],[.5,.35,1.350,1],[-.1,-.1,1.350]]) { const [x,y] = at(u,v); player(k,x,y,s,flip) }
    ball(k,16,4,6)
  },
  // A wall of dummies, a target in the goal
  k => {
    const [x,y] = at(-.96,0); k.at(x-4,y-4,1,() => {
      k.form('M-37 24V-38L37 -72V-10Z','wall',{line:1.800}); k.strokes(['M-24 18V-44','M-12 12V-50','M0 6V-55','M12 1V-61','M24 -4V-66','M-37 9L37 -25','M-37 -7L37 -41','M-37 -23L37 -57'],.9)
      k.at(2,-25,1,() => { for (const [r,fill] of [[20,'red'],[14.500,'cloud'],[9.500,'red'],[4.300,'gold']]) k.form(oval(0,0,r*.86,r*1.020),fill,{line:1.200}) })
      k.line(open([[-37,24],[-37,-38],[37,-72],[37,-10]]),5.500,'ink',true); k.line(open([[-37,24],[-37,-38],[37,-72],[37,-10]]),3.200,'cloud',true)
    })
    for (let i=0; i<4; i++) { const [px,py] = at(-.05,-.5+i*.29); k.at(px,py,1.450,() => { k.form('M-5 1V-14Q-5 -18 -3 -19Q-5 -26 0 -26.500Q5 -26 3 -19Q5 -18 5 -14V1Z','orange',{line:1.200}); k.dots('M1 1V-26Q5 -26 3 -19Q5 -18 5 -14V1Z',.42) }) }
    k.loose(() => { k.strokes(['M74 26Q34 -52 -38 -40'],1.700); k.strokes(['M86 22l9 -2','M82 30l10 3'],1.500) }); ball(k,74,26,8.500)
  },
  // The board with the plan
  k => {
    for (const x of [-54,54]) { k.line(open([[x,2],[x,-34]]),6,'ink',true); k.line(open([[x,1],[x,-34]]),3,'steel',true) } k.form('M-82 -30V-108H82V-30Z','night',{line:2.200}); k.form('M-75 -37V-101H75V-37Z','grass',{line:1.300}); k.strokes(['M0 -37V-101',oval(0,-69,13),'M-75 -84H-56V-54H-75','M75 -84H56V-54H75'],1.300,'cloud')
    for (const [x,y] of [[-46,-88],[-34,-58],[-18,-76],[26,-52]]) k.strokes([`M${x-5} ${y-5}L${x+5} ${y+5}`,`M${x+5} ${y-5}L${x-5} ${y+5}`],3,'red')
    for (const [x,y] of [[20,-90],[40,-70],[-6,-52]]) k.line(oval(x,y,5),2.800,'neon')
    k.strokes(['M-12 -76Q8 -84 14 -68T44 -46','M40 -53L45 -45L35 -44'],2.500,'neon'); k.dots('M20 -37V-101H75V-37Z',.14)
    for (const [u,v,s,flip] of [[-.3,.3,1.350],[.2,.1,1.350,1],[.6,-.3,1.350],[.1,.7,1.350,1]]) { const [x,y] = at(u,v); player(k,x,y,s,flip) } ball(k,-6,26,6)
  },
  // The big match
  k => { bowl(k,0,4,118,56,{tall:32,roof:'blue',stand:'violet'}) },
  // Five houses play against each other
  k => {
    const homes = [[0,-40,'red'],[-76,-12,'gold'],[76,-12,'water'],[-46,28,'neon'],[46,28,'orange']]
    k.loose(() => k.strokes(homes.flatMap(([a,b],i) => homes.slice(i+1).map(([c,d]) => `M${a} ${b-6}L${c} ${d-6}`)),2.600,'cloud'))
    for (const [x,y,fill] of homes) { bowl(k,x,y,36,17,{tall:13,roof:'blue',stand:fill,lamps:false,windows:7}); flag(k,x+(x<0 ? -30 : 30),y-14,30,fill) }
    ball(k,0,-4,9)
  },
  // The whole world
  k => {
    for (const [x,y,r,fill] of [[-88,-118,24,'gold'],[92,-128,28,'neon'],[-52,-162,17,'pink'],[54,-172,16,'water']]) { const rays = []; for (let i=0; i<12; i++) { const a = i*TAU/12+.2; rays.push(`M${x+Math.cos(a)*r*.35} ${y+Math.sin(a)*r*.35}L${x+Math.cos(a)*r} ${y+Math.sin(a)*r}`) } k.strokes(rays,5); k.strokes(rays,3.400,fill) }
    bowl(k,0,6,116,55,{tall:28,roof:'blue',stand:'gold',lamps:false})
    k.at(0,-66,1,() => {
      k.form('M-24 48Q0 56 24 48L15 34H-15Z','gold',{line:1.600}); k.form(oval(0,0,44),'water',{line:1.900})
      k.clip(oval(0,0,44),() => { k.form('M-40 -24Q-24 -40 -6 -34Q2 -24 -10 -18Q-8 -8 -20 -4Q-22 8 -32 4Q-42 -6 -40 -24Z','leaf',{line:1.300}); k.form('M-14 8Q2 2 6 14Q0 24 -4 40Q-16 34 -18 20Z','leaf',{line:1.300}); k.form('M12 -36Q34 -34 44 -10Q42 6 30 2Q24 16 16 6Q8 0 14 -10Q4 -18 12 -36Z','leaf',{line:1.300}); k.form('M24 22Q36 18 40 24Q34 34 26 30Z','leaf',{line:1.300}) })
      k.shade(oval(0,0,44),(u,v) => (u*.7+v*.6-.72)*1.100); k.strokes(['M-30 -22Q-24 -34 -12 -38'],3,'cloud')
    })
  }
]
// A round that nobody knows yet
const unknown = k => { bowl(k,0,4,104,50,{tall:28}); k.write('?',0,-6,58,{align:'center',edge:'paper'}) }

// The cup at the top. The reel on it is the sign of this page.
function cup(k, x, y, s) {
  k.at(x,y,s,() => {
    k.form('M-46 0V-14H-36V-26H36V-14H46V0Z','night',{line:2}); k.dots('M10 0V-26H36V-14H46V0Z',.4)
    k.form('M-22 -26Q-8 -36 -9 -58H9Q8 -36 22 -26Z','gold',{line:1.800})
    for (const side of [-1,1]) k.at(0,0,1,() => { k.line(open([[40,-150],[66,-154],[74,-132],[60,-108],[30,-92]].flatMap((p,i,l) => i ? [[(l[i-1][0]+p[0])/2,(l[i-1][1]+p[1])/2],p] : [p])),11,'ink'); k.line(open([[40,-150],[66,-154],[74,-132],[60,-108],[30,-92]].flatMap((p,i,l) => i ? [[(l[i-1][0]+p[0])/2,(l[i-1][1]+p[1])/2],p] : [p])),7,'gold') },{flip:side<0})
    const body = 'M-48 -170H48C48 -112 34 -70 0 -56C-34 -70 -48 -112 -48 -170Z'
    k.form(body,'gold',{line:2.200}); k.shade(body,u => (u-.42)*1.200); k.form('M-52 -178H52V-166H-52Z','gold',{line:1.800})
    k.form(oval(0,-122,21),'cloud',{line:1.600}); for (let i=0; i<3; i++) k.at(0,-122,1,() => k.flat(oval(0,-10.500,5.400),'ink'),{turn:i*TAU/3}); k.flat(oval(0,-122,2.200),'ink')
    ball(k,0,-208,34)
  })
}

// --- The sheet -----------------------------------------------------------------------------

// The winner comes from the middle, swings to the left and then up to the cup.
const column = depth => { let x = middle; for (let i=1; i<=depth; i++) x += (i>1 ? 1 : -1)*spread/2**(i-1); return x }
// The rounds stand beside the way by turns, the last two right on it.
const beside = (i, n) => i>n-3 ? 0 : i%2 ? -283-i*5 : 270+i*12

export function plan(arcs) {
  const n = arcs.length, h = top+foot+step*(n-1), y = i => h-foot-step*i+(i===0 ? 0 : Math.sin(i*2.7)*21)
  const places = arcs.map(({id},i) => ({id, round:i, knot:column(n-1-i), x:column(n-1-i)+beside(i,n), y:y(i), r:W}))
  const way = list => list.map((p,i) => {
    if (!i) return [[p.knot,p.y+foot-86],[p.knot,p.y]]
    const q = list[i-1], half = q.y-step*.6
    return [[q.knot,q.y],[q.knot,half],[p.knot,half],[p.knot,p.y]].flatMap(([x,y],j,l) => j ? Array.from({length:12},(_,s) => [between(l[j-1][0],x,(s+1)/12),between(l[j-1][1],y,(s+1)/12)]) : [[x,y]])
  })
  return {size:[wide,h], folds:[4,2], zoom:.91, tall:true, places, way}
}

export async function draw(k, {size:[w,h], places, tone, count, pause, t, words, arcs}) {
  const {pen} = k, n = places.length, seen = places.filter(p => tone(p.id)>0), last = seen.at(-1), all = seen.length===n
  const level = !last ? h : all ? -300 : last.y-150
  k.tone = 1
  k.flat(box(0,0,w,h),'paper')
  k.dots(box(0,0,w,h),.05,'blue')
  // The night goes up as far as you have come.
  if (last) {
    k.flat(box(0,Math.max(0,level+250),w,h),'night')
    k.shade(box(0,Math.max(0,level),w,255),(u,v,x,y) => (y-level)/250,{tint:'night'})
  }
  await pause()
  // Fine lines of a pitch run over the whole sheet.
  for (const p of places) {
    k.tone = tone(p.id)>0 ? 1 : 0
    pen.strokeStyle = k.color(k.tone ? 'dim' : 'ink')
    pen.globalAlpha = k.tone ? 1 : .3
    pen.lineWidth = 1.500
    pen.setLineDash([14,10])
    pen.beginPath(); pen.moveTo(70,p.y+step*.4); pen.lineTo(w-70,p.y+step*.4); pen.stroke()
    pen.setLineDash([])
    pen.globalAlpha = 1
  }
  // The spectator stands taper towards the far end of the ground.
  for (const p of places) {
    const far = p.round/Math.max(1,n-1)
    k.tone = tone(p.id)
    for (const side of [-1,1]) {
      const length = 243+far*77
      k.at(side>0 ? w-49 : 49,p.y+112,1,() => k.stand(p.id,() => stand(k,length,p.round)),{flip:side>0})
    }
  }
  for (const side of [-1,1]) {
    k.tone = tone(places.at(-1).id)
    k.at(middle,places.at(-1).y-212,1,() => {
      for (let i=0;i<20;i++) {
        const a = i*.076
        k.line(open([[133+Math.sin(a)*510,-Math.cos(a)*287],[155+Math.sin(a)*624,-Math.cos(a)*319]]),i%4 ? 2 : 5,'steel')
      }
      k.line('M130 -286Q567 -268 647 -12',9,'steel')
      k.line('M152 -316Q703 -299 775 -20',9,'blue')
      for (const x of [348,577]) lamp(k,x,96,88,2.4)
      for (let j=0;j<20;j++) {
        const a = j*.314
        k.at(359,-154,1,() => {
          k.line(open([[0,27],[0,81+j%4*10]]),j%2 ? 3 : 6,j%3 ? 'gold' : 'cloud')
          k.flat(oval(0,128,4),'ice')
        },{turn:a})
      }
    },{flip:side<0})
  }

  // Two masts and their light
  k.tone = last ? 1 : 0
  const field = h-250, head = places[Math.min(4,n-1)].y-46, mast = (field-head)/4.250
  if (last) for (const flip of [false,true]) k.at(flip ? w-128 : 128,head,1,() => {
    k.shade([[40,-20],[64,36],[330,field-head-40],[1010,field-head-40]],(u,v) => .46-v*.38,{tint:'violet'})
  },{flip})
  for (const flip of [false,true]) k.at(flip ? w-128 : 128,field+22,1,() => lamp(k,0,0,mast,4.250),{flip})
  await pause()

  // The tree. A branch that does not lead to you stays dark.
  const node = (row, i) => { const count = 2**(n-1-row); let x = middle; for (let d=0, size=count; size>1; d++) { size /= 2; x += (i>=size ? 1 : -1)*spread/2**d; i %= size } return x }
  for (let row=0; row<n-1; row++) {
    const y = places[row].y, half = y-step*.6, up = places[row+1].y, number = 2**(n-1-row), path = [], low = row ? y : y+110
    k.tone = tone(places[row+1].id)>0 ? 1 : 0
    for (let i=0; i<number; i+=2) { const a = node(row,i), b = node(row,i+1), c = node(row+1,i/2); path.push(open([[a,low],[a,half],[b,half],[b,low]]),open([[c,half],[c,up]])) }
    pen.lineJoin = 'round'
    const d = new Path2D(); for (const points of path) points.forEach(([x,y],i) => d[i ? 'lineTo' : 'moveTo'](x,y))
    pen.strokeStyle = k.color('ink'); pen.lineWidth = Math.max(6,12-(n-2-row)*.9); if (k.tone) pen.stroke(d)
    pen.strokeStyle = k.color(k.tone ? 'blue' : 'ink'); pen.lineWidth = k.tone ? Math.max(3,8-(n-2-row)*.8) : 2; pen.stroke(d)
  }
  // Everybody starts at the bottom.
  const players = 2**(n-1), mine = places[0].knot
  k.tone = last ? 1 : 0
  for (let i=0; i<players; i++) { const x = node(0,i), you = Math.abs(x-mine)<1; if (!you) k.form(oval(x,places[0].y+118,Math.min(8,1300/players/2.500)),'steel',{line:1.200}) }
  await pause()
  // The trunk to the cup
  const crown = places.at(-1)
  // The pitch where it all begins, with boards around it
  k.tone = last ? 1 : 0
  const down = (u, v) => [middle+(u-.5)*between(1500,2500,v),between(field,h-20,v)]
  k.form([[30,field-34],[w-30,field-34],[w-30,field+4],[30,field+4]],'deep',{line:1.600})
  for (let i=0; i<14; i++) k.form([[44+i*115.500,field-28],[44+i*115.500+106,field-28],[44+i*115.500+106,field-3],[44+i*115.500,field-3]],['blue','violet','neon'][i%3],{line:1})
  k.flat([[20,field],[w-20,field],[w-20,h-20],[20,h-20]],'grass')
  for (let i=-3; i<17; i+=2) k.flat([down(i/14,0),down((i+1)/14,0),down((i+1)/14,1),down(i/14,1)],'stripe')
  k.line([[20,field],[w-20,field]].map(p => p),1.800)
  const mid = places[0].knot
  k.line(open([[36,field+17],[w-36,field+17]]),3.200,'cloud',true); k.line(open([[mid,field+17],[mid,h-30]]),3.800,'cloud',true); k.line(oval(mid,h-86,250,68),3.800,'cloud')
  k.shade([[20,field],[w-20,field],[w-20,h-20],[20,h-20]],(u,v) => Math.abs(u-.5)*.75-.12)
  k.tone = 0
  k.strokes([open([[crown.knot,crown.y-60],[crown.knot,crown.y-230]])],2)
  // Near goal, with cord netting and individual blades of grass.
  k.tone = tone(places[0].id)
  k.at(39,h-41,1,() => {
    for (let j=0;j<19;j++) {
      k.line(open([[j*19,-284-j*5],[j*16,-12]]),2,'steel')
      k.line(open([[0,-j*15],[295+j*3,-j*19]]),2,'steel')
    }
    const post = 'M0 -283L363 -387L311 -11'
    k.line(post,32,'ink')
    k.line(post,19,'wall')
    k.line('M358 -373L307 -22',4,'cloud')
    for (let i=0;i<61;i++) {
      const x = 28*i
      k.flat([[x,-2],[x-8,-10-i%9*6],[x+10,-16],[x+26,-30],[x+21,-2]],i%3 ? 'leaf' : 'deep')
    }
    k.form('M443 -51L492 -44L502 -12H402Q393 -32 428 -34Z','deep')
    k.strokes(['M433 -44L461 -22M448 -49L476 -28M405 -18H499'],4,'light')
  })

  // Your way
  const line = (from, to, done) => {
    const d = new Path2D(); let first = true
    for (let i=from; i<to; i++) { const p = places[i], q = places[i-1]; for (const [x,y] of i ? [[q.knot,q.y],[q.knot,q.y-step*.6],[p.knot,q.y-step*.6],[p.knot,p.y]] : [[p.knot,p.y+foot-86],[p.knot,p.y]]) { d[first ? 'moveTo' : 'lineTo'](x,y); first = false } }
    pen.lineJoin = 'round'; pen.lineCap = 'round'
    for (const [size,color] of done ? [[35,'ink'],[25,'neon'],[7,'cloud']] : [[7,'ink'],[4,'paper']]) { pen.strokeStyle = k.color(color); pen.lineWidth = size; pen.stroke(d) }
  }
  k.tone = 0
  line(Math.max(1,count),n,false)
  // From the way to the rounds beside it
  for (const p of places) if (p.x!==p.knot) {
    const known = tone(p.id)>0
    k.tone = known ? 1 : 0
    k.line(open([[p.knot,p.y],[p.x,p.y]]),known ? 15 : 5,'ink',true)
    k.line(open([[p.knot,p.y],[p.x,p.y]]),known ? 9 : 3,known ? 'neon' : 'paper',true)
  }
  k.tone = 1
  if (count) line(0,count,true)
  for (const [i,p] of places.entries()) if (p.x!==p.knot) {
    const known = tone(p.id)>0
    k.tone = known ? 1 : 0
    k.form(oval(p.knot,p.y,21),known ? 'ink' : 'paper',{line:1.500}); k.line(oval(p.knot,p.y,16),2.500,known ? 'neon' : 'ink')
    k.write(String(i+1),p.knot-1,p.y+9,26,{align:'center',tint:known ? 'neon' : 'ink'})
  }
  k.tone = last ? 1 : 0
  ball(k,places[0].knot,h-86,31)
  await pause()

  // First the pitch folds up at the tree, then everything on it.
  for (const p of places.toReversed()) {
    k.tone = tone(p.id)===.5 ? .74 : tone(p.id)
    k.seed(p.id+4)
    k.boxes.set(p.id,k.bounds(() => k.at(p.x,p.y,1.04+Math.min(p.round,6)*.112,() => { k.stand(p.id,() => pitch(k)); k.stand(p.id,() => (rounds[p.round] ?? unknown)(k),{late:true}) })))
    await pause()
  }
  k.tone = 0
  const final = all && !arcs.at(-1).ongoing
  if (final) k.tone = 1
  // Leave the prize on paper until the last round actually ends.
  const prize = () => cup(k,middle,crown.y-342,1.36)
  if (!final) prize()
  else k.stand(crown.id,prize,{late:true})
  // Rounds on the left, players on the right
  for (const p of places) {
    const known = tone(p.id)>0, number = 2**(n-1-p.round), y = p.y+step*.4-12, one = number===1
    k.tone = known ? 1 : 0
    k.write(t('Runde','Round')+' '+(p.round+1),74,y-24,31,{tint:known ? 'neon' : 'ink'})
    k.write(arcs[p.round].range,74,y,20,{tint:known ? 'cloud' : 'ink'})
    k.write(String(number),w-74,y-22,42,{align:'right',tint:known ? 'neon' : 'ink'})
    k.write(one ? t('Stürmer bleibt','striker is left') : t('Stürmer','strikers'),w-74,y,20,{align:'right',tint:known ? 'cloud' : 'ink'})
  }
  // The scoreboard with the title
  k.tone = 1
  k.at(300,178,1,() => {
    for (const x of [-150,150]) { k.line(open([[x,60],[x,126]]),13,'ink',true); k.line(open([[x,60],[x,124]]),7,'steel',true) }
    k.form('M-226 -92H226V66H-226Z','ink',{line:2}); k.form('M-214 -80H214V54H-214Z','night',{line:1.600})
    k.dots('M-214 -80H214V54H-214Z',.2,'deep')
    k.write('BLUE LOCK',0,22,96,{align:'center',tint:'neon',most:396})
    k.write(t('TURNIERBAUM','TOURNAMENT TREE'),0,-52,24,{align:'center',tint:'cloud',space:5})
    k.write(words[0],0,46,20,{align:'center',tint:'cloud'})
  })
  frame(k,w,h)
}

function stand(k,w,i) {
  const rim = [[0,-256],[w,-167],[w-18,-41],[0,5]]
  k.form(rim,'deep')
  const rows = 6+i%3
  for (let j=0;j<rows;j++) {
    const f = j/rows, a = -245+f*240, b = -163+f*115
    k.line(open([[0,a],[w-21,b]]),7,'dim')
    for (let n=0;n<21;n++) {
      const u = (n+.6)/22
      const x = u*(w-21), y = between(a,b,u)-8
      const light = (j*23+i*11+n)%17
      k.form(oval(x,y,3.8,5.6),light<2 ? 'cloud' : light<6 ? 'steel' : 'blue',{line:1})
    }
  }
  k.form([[0,-256],[w+3,-179],[w+6,-162],[0,-231]],'blue')
  k.line(open([[2,-242],[w,-168]]),4,'ice')
  k.form([[0,-26],[w-19,-57],[w-16,-37],[0,7]],'night')
  for (let j=0;j<5;j++) k.line(open([[21+j*41,-14-j*6],[46+j*41,-18-j*6]]),6,'violet')
  if (i===3) {
    k.form('M169 -196V-102L182 -114L198 -103V-187Z','ice')
    for (let j=0;j<4;j++) k.flat(box(170,-181+j*17,27,6),'blue')
  }
}

export function air({drift,here,places,tone,h}) {
  for (const p of places.slice(0,10)) {
    if (!tone(p.id) && p!==here) continue
    for (const x of [196,1504]) drift('star',x,p.y-21,35,'#f2fcff',3+p.round%4,0,-1,50)
    drift('light',p.knot,p.y,51,'#f3ffa2',4+p.round%2,0,-93,0,.79)
  }
  // A row of camera flashes and small rising lights on either side of the pitch.
  for (let i=0;i<6;i++) {
    const side = i%2 ? 1 : -1
    const x = here.x+side*(72+Math.floor(i/2)*43)
    drift('spark',x,here.y-91-i%3*32,36+i%3*6,i%2 ? '#d9f43a' : '#d1f6ff',3.5+i*.27,side*15,-42,31)
    if (tone(307)) drift('ember',540+i*124,409,18,i%2 ? '#fcee92' : '#f5faff',5.3+i*.29,42,128,290)
    drift('light',x,here.y+8,48,tone(here.id) ? '#f1ff87' : '#4354c2',3.7+i*.22,side*18,-162,4)
  }
  drift('light',621,h-135,137,'#f3ffb2',7,317,0,0,.53)
}
