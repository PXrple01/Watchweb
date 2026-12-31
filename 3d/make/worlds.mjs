// The five places around the field. Everything here is in the size of the world: 1 is as long as 40 points of the rules.
// models: the single things · lands: where they stand, once for a wide and once for an upright field
import { TAU, ball, box, chunk, cone, dice, drum, gem, lathe, mix, move, plate, rock, shift, stretch, tube, turnX, turnY, turnZ } from './kit.mjs'

export const deep = -1.7 // how far the land lies below the field
// All of it is clay like the figures: soft light over the edges, no lines on it
const clay = {smooth:true}
const fine = b => Array.isArray(b) ? b.map(fine) : {...b,line:0,smooth:true,crease:Math.max(b.crease,52)}
const at = (b, x, y, z, turn = 0) => shift(turnY(b,turn),x,y,z)
const many = (n, make) => Array.from({length:n},(_, i) => make(i))

// --- 1: a garden full of blossoms ---
function blossom(seed, pinks) {
  const r = dice(seed), lean = (r()-.5)*.5, h = 1.5+r()*.5, bark = '#4a2f4f', out = []
  const top = [lean,h,(r()-.5)*.2]
  out.push(tube([[0,-.1,0],[lean*.2,h*.4,0],[lean*.6+.06,h*.72,.03],top],.2,bark,{n:12,end:.1}))
  out.push(...many(4,i => { const a = i/4*TAU+r(); return cone(.09,.4,4,bark,{line:0}) && tube([[Math.cos(a)*.42,-.06,Math.sin(a)*.42],[Math.cos(a)*.12,.2,Math.sin(a)*.12]],.05,bark,{n:5,end:.09}) }))
  const n = 5
  for (let i = 0; i<n; i++) {
    const a = i/n*TAU+r()*.5, far = .72+r()*.25, y = h+(r()-.3)*.35, p = [top[0]+Math.cos(a)*far,y,Math.sin(a)*far*.85]
    out.push(tube([[lean*.5,h*.62,0],[top[0]+Math.cos(a)*far*.5,h*.86,Math.sin(a)*far*.4],p],.08,bark,{n:5,end:.05}))
    out.push(shift(chunk(.72+r()*.16,pinks[i%2],r,{squash:.78,rough:.26,...clay}),p[0],y+.2,p[2]))
  }
  out.push(shift(chunk(.94,pinks[2],r,{squash:.8,rough:.2,...clay}),top[0],h+.62,top[2]))
  out.push(...many(6,i => { const a = i/6*TAU+r(), y = h+.1+r()*.9, d = 1.05+r()*.2; return shift(rock(.12,'#ffe3ef',r,{n:5,rows:3,line:0,rim:.6}),top[0]+Math.cos(a)*d,y,Math.sin(a)*d) }))
  return out
}
const lantern = (stone, light, glow = .9) => [
  shift(box(.62,.16,.62,mix(stone,'#000000',.2)),0,0,0),shift(drum(.17,.62,16,stone,{cut:.08}),0,.14,0),shift(box(.56,.12,.56,stone),0,.74,0),
  shift(box(.4,.36,.4,light,{cut:.03,glow,line:0,rim:.4}),0,.86,0),...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z]) => shift(box(.09,.38,.09,stone,{cut:.015}),x*.19,.85,z*.19)),
  shift(lathe([[.4,0],[.52,.04],[.5,.11],[.33,.2],[.17,.33],[.07,.38],[0,.39]],20,mix(stone,'#000000',.2)),0,1.2,0),shift(ball(.09,mix(stone,'#000000',.1),{n:12,rows:8}),0,1.62,0)]
function gate(red, black, gold) {
  const beam = (w, h, d, y, up, c) => shift(plate([...many(9,i => { const k = i/4-1; return [k*w,up*k*k] }),...many(9,i => { const k = 1-i/4; return [k*(w+.12),h+up*k*k*1.1] })],d,c,{cut:.03}),0,y,0)
  return [...[-1,1].flatMap(s => [shift(drum(.21,2.9,20,red,{top:.17,cut:.02}),s*1.35,0,0),shift(drum(.3,.4,20,black,{cut:.15}),s*1.35,-.05,0)]),
    beam(1.75,.2,.3,2.12,0,red),beam(2.05,.24,.36,2.72,.16,red),beam(2.2,.13,.5,2.96,.2,black),shift(box(.42,.5,.14,black),0,2.28,.12),shift(box(.3,.38,.06,gold,{glow:.25,cut:.02}),0,2.34,.2)]
}
const tuft = (seed, c, h = .5, n = 6) => { const r = dice(seed); return many(n,i => { const a = i/n*TAU+r(), d = .1+r()*.13, k = h*(.65+r()*.5); return shift(turnY(turnX(cone(.07,k,4,i%2 ? c : mix(c,'#ffffff',.16),{line:.6}),.32+r()*.2),a),Math.sin(a)*d,0,Math.cos(a)*d) }) }
const bush = (seed, c, dots) => { const r = dice(seed); return [...many(3,i => shift(chunk(.4+r()*.12,i ? c : mix(c,'#ffffff',.12),r,{squash:.8,...clay}),(i-1)*.36,.2+(i===1)*.1,(r()-.5)*.2)),...many(dots ? 6 : 0,i => shift(rock(.07,dots,r,{n:5,rows:3,line:0,rim:.5}),(r()-.5)*1,.42+r()*.16,.12+r()*.26))] }
const boulder = (seed, c, flat = .75, r0 = .5) => { const r = dice(seed); return [shift(chunk(r0*1.1,c,r,{squash:flat,rough:.36,...clay}),0,r0*flat*.55,0)] }

// --- 2: ice and firs ---
function fir(seed, green, snow) {
  const r = dice(seed), h = 2.5+r()*.6, n = 4
  return [drum(.13,.5,6,'#3a3148'),...many(n,i => { const k = i/n, w = .92*(1-k*.72), y = .34+k*h*.72, turn = r(); return [shift(lathe([[w*.9,0],[w,.06],[w*.26,h*.3]],18,green,{turn}),0,y,0),shift(lathe([[w*.74,.17],[w*.8,.2],[w*.12,h*.34],[0,h*.36]],18,snow,{turn:turn+.25,line:.6}),0,y+.02,0)] }).flat()]
}
function cliff(seed, c, light, tall = 2.6) {
  const r = dice(seed)
  return many(5,i => { const h = tall*(.5+r()*.6)*(1-Math.abs(i-2)*.17), w = .42+r()*.22; return at(lathe([[w*1.06,0],[w,h*.55],[w*.62,h*.86],[w*.1,h]],6,i%2 ? c : light,{turn:r(),deep:.8}),(i-2)*.56,0,(r()-.5)*.5,r()) })
}
const shardGroup = (seed, c, glow = .35, tall = 1) => { const r = dice(seed); return many(5,i => { const a = i/5*TAU+r(), h = tall*(i ? .5+r()*.45 : 1.1), w = .13+h*.07, tip = i ? .34+r()*.2 : .06; return shift(turnY(turnX(lathe([[w*.7,0],[w,h*.3],[w*.8,h*.72],[0,h]],6,i%2 ? c : mix(c,'#ffffff',.25),{glow,line:.7}),tip),a),i ? Math.sin(a)*.2 : 0,-.04,i ? Math.cos(a)*.2 : 0) }) }
const heap = (seed, c) => { const r = dice(seed); return many(3,i => shift(rock(.5+r()*.2,c,r,{n:8,rows:4,squash:.45,rough:.14,line:0}),(i-1)*.5,.05,(r()-.5)*.4)) }
// A little house of snow with a warm window
const hut = [box(1.7,1,1.5,'#5b4263',{cut:.05}),...[-1,1].map(s => shift(turnZ(box(1.35,.2,1.9,'#c3d6f0',{cut:.07}),-s*.72),s*.5,.98,0)),shift(box(.42,.62,.06,'#33233d',{cut:.02}),-.35,.02,.76),shift(box(.42,.36,.06,'#ffd487',{glow:.9,cut:.02,rim:.7}),.38,.38,.76),shift(box(.3,.7,.3,'#6e6487',{cut:.04}),.5,1.25,-.2)]

// --- 3: mushrooms and ruins ---
function mushroom(seed, cap, under, dots, h = 2) {
  const r = dice(seed), lean = (r()-.5)*.5, w = h*.46
  const hat = turnZ([shift(lathe([[w*.28,-.02],[w*.92,-.05],[w,.04]],22,under,{glow:.55,line:0}),0,0,0),lathe([[w*1.02,.02],[w*.98,h*.1],[w*.72,h*.25],[w*.3,h*.33],[0,h*.35]],22,cap,{crease:90}),...many(7,i => { const a = i/7*TAU+r(), k = i%2 ? .8 : .42; return shift(ball(w*(.09+r()*.06),dots,{n:10,rows:6,squash:.6,line:0,rim:.5}),Math.sin(a)*w*k,h*(k>.6 ? .17 : .31),Math.cos(a)*w*k) })],-lean*.3)
  return [tube([[0,-.1,0],[lean*.2,h*.35,0],[lean*.7,h*.75,0],[lean,h,0]],h*.12,'#d9d3bd',{n:14,end:h*.075}),shift(lathe([[h*.2,0],[h*.16,.05],[h*.1,.02]],14,'#c2bb9f',{line:0}),lean*.55,h*.66,0),shift(hat,lean,h,0)]
}
const pillar = (seed, c, h = 1.8, broken = true) => { const r = dice(seed), out = [box(.82,.2,.82,mix(c,'#000000',.15)),shift(drum(.3,h,20,c,{cut:.02}),0,.18,0)]; if (broken) out.push(shift(rock(.3,mix(c,'#ffffff',.08),r,{n:8,rows:3,squash:.5}),0,h+.16,0),at(turnX(drum(.29,.7,20,c,{cut:.03}),1.5),.75,.28,.2,.8)); else out.push(shift(box(.78,.2,.78,mix(c,'#ffffff',.08)),0,h+.18,0)); out.push(...many(3,i => shift(rock(.16,'#4f8f58',r,{n:6,rows:3,squash:.55,line:0}),(r()-.5)*.6,i ? .2 : h*.9+.2,.25)));return out }
const fern = (seed, c) => { const r = dice(seed); return many(7,i => { const a = i/7*TAU+r()*.4, l = .6+r()*.25; return turnY(move(plate([[0,0],[.1,.18],[.12,l*.55],[0,l],[-.12,l*.55],[-.1,.18]],.03,i%2 ? c : mix(c,'#ffffff',.12),{cut:0,line:.5}),([x,y,z]) => [x,y*.72-.42*(y/l)**2*l*.5,z+y*.75]),a) }) }
const root = (seed, c) => { const r = dice(seed); return [tube([[-1.3,-.2,0],[-.8,.34,.1],[-.1,.52+r()*.2,0],[.6,.3,-.1],[1.2,-.2,.05]],.2,c,{n:12,end:.12}),tube([[-.2,.4,0],[.1,.2,.4],[.3,-.2,.7]],.11,c,{n:10,end:.06}),shift(rock(.2,'#4f8f58',r,{n:6,rows:3,squash:.4,line:0}),-.4,.58,0)] }

// --- 4: fire and basalt ---
const columns = (seed, c, tall = 1.8) => { const r = dice(seed), out = []; for (let x = -2; x<=2; x++) for (let z = -1; z<=1; z++) { if (Math.abs(x)+Math.abs(z)>2) continue; const h = tall*(.35+r()*.75)*(1-Math.abs(x)*.14); out.push(shift(lathe([[.29,0],[.29,h-.05],[.24,h]],6,r()<.35 ? mix(c,'#ffffff',.1) : c),x*.47+(z&1)*.24,0,z*.42)) } return out }
const burnt = (seed, c) => { const r = dice(seed), h = 1.9+r()*.5, lean = (r()-.5)*.6; return [tube([[0,-.1,0],[lean*.3,h*.4,0],[lean,h*.75,.05],[lean*1.5,h,0]],.17,c,{n:12,end:.03}),...many(5,i => { const a = i/5*TAU+r(), y = h*(.42+i*.1), l = .5+r()*.4; return tube([[lean*(y/h),y,0],[lean*(y/h)+Math.cos(a)*l*.6,y+.16,Math.sin(a)*l*.6],[lean*(y/h)+Math.cos(a)*l,y+.45,Math.sin(a)*l]],.075,c,{n:8,end:.02}) }),...many(3,i => shift(gem(.06,.14,4,'#ff9a3d',{glow:1,line:0,rim:.4}),lean*.6+(r()-.5)*.2,.4+i*.35,.13))] }
const vent = (seed, c) => { const r = dice(seed); return [lathe([[1.15,0],[.95,.34],[.62,.86],[.5,.98],[.36,.84]],22,c,{crease:70}),shift(lathe([[.4,0],[.36,.02]],22,'#ffb13d',{glow:1,line:0,rim:0}),0,.82,0),...many(3,i => { const a = i*2.1+.4; return shift(rock(.14,'#ff7a2e',r,{n:5,rows:3,glow:.9,line:0,rim:.5}),Math.sin(a)*.78,.62-i*.12,Math.cos(a)*.78) }),...many(4,i => { const a = i*1.7+r(); return shift(rock(.24,mix(c,'#000000',.15),r,{n:6,rows:3}),Math.sin(a)*1.2,.08,Math.cos(a)*1.2) })] }
// An old bridge pier with a bowl of fire
const brazier = (c, light) => [box(.72,.2,.72,mix(c,'#000000',.2)),shift(drum(.2,.7,16,c),0,.16,0),shift(lathe([[.14,0],[.44,.2],[.48,.32],[.38,.3]],20,c),0,.8,0),...[[0,.62,0,.2],[.16,.4,.06,.13],[-.15,.42,-.04,.13]].map(([x,h,z,w]) => shift(gem(w,h,5,x ? light : '#ffe08a',{glow:1,line:0,rim:.6}),x,1.02,z))]

// --- 5: islands between the stars ---
function island(seed, stone, grass, w = 1.5) {
  const r = dice(seed), n = 22, bumps = [r()*TAU,r()*TAU], edge = many(n,i => .98+.1*Math.sin(i/n*TAU*2+bumps[0])+.07*Math.sin(i/n*TAU*3+bumps[1])), ring = (k, y, rough = 0) => many(n,i => { const a = i/n*TAU; return [Math.sin(a)*w*k*edge[i],y+Math.sin(a*3+bumps[1])*.5*rough,Math.cos(a)*w*k*edge[i]] })
  const rows = [ring(.12,-1.7*w*.7,.3),ring(.44,-1*w*.7,.3),ring(.84,-.4*w*.7,.12),ring(1,-.06),ring(1,.08),ring(.94,.14)]
  const wall = (a, b) => many(n,i => { const j = (i+1)%n; return [a[i],a[j],b[j],b[i]] }), body = (sides, c, more) => ({sides,color:c,glow:0,line:1,rim:1,smooth:false,crease:30,...more})
  return [body([[...rows[0]].reverse(),...wall(rows[0],rows[1]),...wall(rows[1],rows[2])],mix(stone,'#000000',.18)),body(wall(rows[2],rows[3]),stone),body([...wall(rows[3],rows[4]),...wall(rows[4],rows[5]),rows[5]],grass)]
}
const arch = (seed, c) => { const r = dice(seed); return [...many(9,i => { const a = (i/8-.02)*Math.PI*1.04; return shift(turnZ(rock(.36+r()*.12,i%3 ? c : mix(c,'#ffffff',.1),r,{n:7,rows:4,squash:.9,crease:36}),a),Math.cos(a)*1.3,Math.sin(a)*1.55,(r()-.5)*.12) })] }
const planet = [ball(1.1,'#7a5fc4',{n:30,rows:18,line:0}),stretch(shift(ball(1.11,'#9d80e6',{n:30,rows:18,line:0,rim:0}),0,.02,0),1,.26,1),turnZ(turnX(lathe([[1.5,-.02],[2.05,-.02],[2.05,.02],[1.5,.02],[1.5,-.02]],28,'#ffd18a',{line:0,glow:.25}),.12),.34)]
const beacon = (c, light) => [drum(.36,.24,6,mix(c,'#000000',.2)),shift(lathe([[.2,0],[.12,.5],[.16,.9]],6,c),0,.2,0),shift(gem(.24,.72,6,light,{glow:.85,line:.5,rim:.8,low:.45}),0,1.14,0)]

// --- The field itself: a stage of stone with a golden edge. hx, hz: half its size ---
const looks = {
  dusk:{stone:'#5a5389',dark:'#2f2b55',gold:'#e9b866',gem:'#78f6df'},
  frost:{stone:'#6d8bb3',dark:'#2c4263',gold:'#d8e6f7',gem:'#8fe3ff'},
  moss:{stone:'#5d7f6b',dark:'#27433c',gold:'#d9bf6b',gem:'#b7f27a'},
  ember:{stone:'#74505c',dark:'#3a2330',gold:'#f0a24e',gem:'#ff8a4a'},
  reef:{stone:'#6b5bab',dark:'#2f2660',gold:'#f3c777',gem:'#d79bff'}}
function podium(id, hx, hz) {
  const {stone,dark,gold,gem:light} = looks[id], r = dice(id.length*7+3), out = [], w = .5, tall = -deep+.4
  // The wall: blocks of slightly different size, a dark foot and a bright upper edge
  for (const [long,far,turn] of [[hx,hz,0],[hx,hz,Math.PI],[hz,hx,Math.PI/2],[hz,hx,-Math.PI/2]]) {
    const side = []
    let x = -long
    while (x<long-.01) { let l = 1.15+r()*.75; if (long-x-l<.8) l = long-x; const c = mix(stone,r()<.5 ? '#000000' : '#ffffff',r()*.08); side.push(shift(box(l,.34,w,c,{cut:.05,line:.7}),x+l/2,-.28,far+w/2)); x += l }
    x = -long
    while (x<long-.01) { let l = 1.5+r()*1.1; if (long-x-l<1) l = long-x; side.push(shift(box(l,.62,w*.8,mix(dark,'#ffffff',.05+r()*.07),{cut:.05,line:.7}),x+l/2,-.88,far+w*.42),shift(box(l,.62,w*.86,mix(dark,'#000000',r()*.12),{cut:.05,line:.7}),x+l/2,-1.48,far+w*.45)); x += l }
    side.push(shift(box(long*2,.06,.09,gold,{cut:.02,line:0,rim:.5,glow:.12}),0,.04,far+.07))
    out.push(...turnY(side,turn))
  }
  for (const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const x = sx*(hx+w/2), z = sz*(hz+w/2), arm = (a) => at(plate([[0,0],[1.15,0],[.95,.1],[.42,.16],[.16,.42],[.1,.95],[0,1.15]],.05,gold,{cut:.015,line:.5,rim:.6,glow:.12}),0,0,0)
    out.push(shift(box(.86,tall,.86,mix(dark,'#ffffff',.08),{cut:.08}),x,-tall+.02,z),shift(box(.98,.16,.98,stone,{cut:.05}),x,.02,z),shift(box(.7,.07,.7,gold,{cut:.03,glow:.12}),x,.17,z),shift(gem(.2,.44,6,light,{glow:.7,line:.6,rim:.8,low:.4}),x,.24,z))
    // the golden corner lies flat on the field
    out.push(move(arm(),([u,v,q]) => [sx*(hx-.12-u),.03+q,sz*(hz-.12-v)]))
  }
  return fix(out)
}
// A body that has been mirrored on the way would show its inside: turns its sides round if they point to the middle
function fix(bodies) {
  return [bodies].flat(9).map(b => {
    let mid = [0,0,0], n = 0
    for (const s of b.sides) for (const p of s) { mid = mid.map((v, i) => v+p[i]); n++ }
    mid = mid.map(v => v/n)
    let sum = 0
    for (const s of b.sides) { const q = [0,0,0]; for (let i = 0; i<s.length; i++) { const a = s[i], c = s[(i+1)%s.length]; q[0] += a[1]*c[2]-a[2]*c[1]; q[1] += a[2]*c[0]-a[0]*c[2]; q[2] += a[0]*c[1]-a[1]*c[0] } sum += q[0]*(s[0][0]-mid[0])+q[1]*(s[0][1]-mid[1])+q[2]*(s[0][2]-mid[2]) }
    return sum<0 ? {...b,sides:b.sides.map(s => [...s].reverse())} : b
  })
}

// The stones on the field, one size: radius 1. They are bright on top, so that you see where you can hide.
const stones = {
  dusk:s => [shift(chunk(1.06,'#7a72ab',dice(s),{fine:true,squash:.46,rough:.2,...clay}),0,.2,0),...many(2,i => shift(rock(.3,'#5f9f8f',dice(s+i),{n:6,rows:3,squash:.4,line:0,rim:.5}),i ? .45 : -.4,i ? .48 : .42,.35))],
  frost:s => { const r = dice(s); return [shift(chunk(1,'#7ba6cf',r,{squash:.5,rough:.3,...clay}),0,.18,0),...many(3,i => at(turnZ(lathe([[.3,0],[.34,.35],[.2,.62],[0,.82]],6,i ? '#a9d6f2' : '#cfeeff',{glow:.12}),(i-1)*.42),(i-1)*.4,.1,.1*i,i)),shift(rock(.72,'#eef7ff',r,{n:8,rows:3,squash:.26,line:0}),0,.42,-.2)] },
  moss:s => { const r = dice(s); return [shift(chunk(1.06,'#6d8d7b',r,{fine:true,squash:.46,rough:.2,...clay}),0,.18,0),shift(rock(.82,'#5fae62',r,{n:9,rows:4,squash:.24,rough:.2,line:.5}),0,.5,-.08),...many(3,i => shift(rock(.22,'#7fc877',r,{n:6,rows:3,squash:.5,line:0,rim:.6}),(i-1)*.55,.4+(i%2)*.14,.45))] },
  ember:s => many(7,i => { const r = dice(s*9+i), a = i/6*TAU, h = i ? .42+r()*.32 : .84; return shift(lathe([[.37,0],[.37,h-.07],[.3,h]],6,r()<.4 ? '#7d5a66' : '#684853'),i ? Math.sin(a)*.62 : 0,0,i ? Math.cos(a)*.62 : 0) }),
  reef:s => { const r = dice(s); return [shift(chunk(.95,'#6c5cb0',r,{squash:.42,rough:.3,...clay}),0,.1,0),...many(5,i => { const a = i/5*TAU+r(), h = i ? .5+r()*.22 : .9; return shift(turnY(turnX(lathe([[.2,0],[.29,h*.3],[.22,h*.75],[0,h]],6,i%2 ? '#a784f0' : '#cbaeff',{glow:.2}),i ? .42 : .05),a),i ? Math.sin(a)*.35 : 0,.12,i ? Math.cos(a)*.35 : 0) })] }}

const pinks = ['#cf6a9d','#de82b0','#eb9cc0'], plum = ['#9a64bd','#b07dd0','#c79be0']
export const models = {}
const add = (id, bodies) => { models[id] = {body:fine(fix(bodies))} }
for (const s of [1,2,3]) { add('blossom'+s,blossom(s,pinks)); for (const id in stones) add(`stone:${id}:${s-1}`,stones[id](s)) }
add('blossom4',blossom(9,plum))
add('lantern',lantern('#7d779f','#ffcf7d')); add('gate',gate('#c8364a','#2b2442','#ffd98a'))
add('bush1',bush(1,'#3c6f7d')); add('bush2',bush(2,'#4a5f93','#f7a9c9')); add('tuft1',tuft(1,'#3fb8a9')); add('tuft2',tuft(2,'#57d3bd',.72,7))
add('stone1',boulder(1,'#5b5684')); add('stone2',boulder(2,'#6a6594',.5,.7)); add('step',[drum(.5,.12,20,'#7b75a3',{cut:.25})]); add('lily',[drum(.3,.05,18,'#4aa88f',{cut:.3,line:.4}),shift(gem(.12,.2,6,'#f9bcd4',{line:.4}),.06,.04,0)])
for (const s of [1,2,3]) { add('fir'+s,fir(s,['#2f6272','#376f7c','#2c5a70'][s-1],'#c3d6f0')); add('cliff'+s,cliff(s,'#6fa3cf','#9ccbea',2.2+s*.4)) }
add('ice1',shardGroup(1,'#7fd4f5')); add('ice2',shardGroup(2,'#a5b8ff',.35,1.4)); add('heap1',heap(1,'#a9c2e4')); add('heap2',heap(2,'#94b0d8')); add('hut',hut); add('coldlight',lantern('#6d86ab','#a6ecff'))
add('mushroom1',mushroom(1,'#c4577c','#ffd0a6','#ffe9d2',2.3)); add('mushroom2',mushroom(2,'#3f9f95','#c9ffd9','#d9fff0',1.7)); add('mushroom3',mushroom(3,'#8a63c9','#f0d0ff','#eddcff',1.1)); add('mushroom4',mushroom(4,'#e08b4a','#ffe7a3','#fff0cf',.7))
add('pillar1',pillar(1,'#8c9a86')); add('pillar2',pillar(2,'#7f8f80',2.6,false)); add('pillar3',pillar(3,'#8c9a86',1)); add('fern1',fern(1,'#3f8f58')); add('fern2',fern(2,'#58a85f')); add('root1',root(1,'#5b4636')); add('root2',root(2,'#6a5240')); add('mossrock1',boulder(3,'#56705f')); add('mossrock2',boulder(4,'#4c7a58',.5,.72)); add('bush3',bush(3,'#3f7f4f')); add('bush4',bush(4,'#4b9159','#ffe27a'))
add('columns1',columns(1,'#54404f')); add('columns2',columns(2,'#5f4753',2.6)); add('columns3',columns(3,'#4b3947',1)); add('burnt1',burnt(1,'#2e2029')); add('burnt2',burnt(2,'#35252d')); add('vent',vent(1,'#4c3440')); add('brazier',brazier('#6b4c58','#ff8f3a')); add('lavarock1',boulder(5,'#5a3f4a')); add('lavarock2',boulder(6,'#4a3340',.5,.75)); add('glowrock',shardGroup(4,'#ff8a3d',.8,.7))
add('island1',island(1,'#5d4d99','#6fb7c4',1.5)); add('island2',island(2,'#6a56a8','#8a78d6',1)); add('island3',island(3,'#54468c','#d184bf',2.1)); add('island4',island(4,'#6a56a8','#7ac7b9',.6)); add('arch',arch(1,'#6d5bb0')); add('planet',planet); add('beacon',beacon('#6d5cad','#e2b2ff')); add('crystal1',shardGroup(5,'#b98cff',.5,1.2)); add('crystal2',shardGroup(6,'#7fe6ff',.5,.8)); add('crystal3',shardGroup(7,'#ff9ed2',.5,1)); add('coral',tuft(5,'#ff8fb8',.8,8)); add('starstone',boulder(8,'#5d4e9b'))
for (const id in looks) { models[`podium:${id}:wide`] = {body:fine(podium(id,12,7.125))}; models[`podium:${id}:tall`] = {body:fine(podium(id,7.125,12))} }

// --- Who stands where. Every entry: [model, x, y, z, turn, size] ---
// Big things stand behind the field, small ones in front of it: nothing may cover the place where you play.
const plans = {
  dusk:{big:[['blossom1',1.45],['blossom2',1.5],['blossom3',1.35],['blossom4',1.4]],low:[['bush1',1.1],['bush2',1.2],['stone1',1],['tuft2',1.2],['tuft1',1.3],['stone2',.9]],light:'lantern',water:[[0,-11.1,3.6,1.7],[14.8,5.6,1.6,2.4],[-20,-4,2.6,2]],
    scene:(hx, hz) => [['gate',0,deep,-hz-2.3,0,1.12],...many(5,i => ['step',Math.sin(i*2.1)*.22,deep+.03,-hz-1.1-i*1.05,i,.9]),['lily',1.8,deep+.05,-hz-3.6,1,1],['lily',-2,deep+.05,-hz-4.4,2,1.2],['lily',2.6,deep+.05,-hz-4.7,3,.8],['lily',hx+2.4,deep+.05,4.6,2,1.1],['lily',hx+3.2,deep+.05,6.4,2,.8]]},
  frost:{big:[['fir1',1.15],['cliff1',1.2],['fir2',1.2],['fir3',1.1],['cliff2',1.15],['fir1',.95]],low:[['heap1',1],['ice1',1],['heap2',1.1],['ice2',.8],['heap1',.8]],light:'coldlight',water:[[-7,-11.6,3.4,1.7],[-15.4,4.4,1.7,2.6],[19,-6,2.4,2]],
    scene:(hx, hz) => [['hut',5.4,deep,-hz-3.2,-.3,1.25],['cliff3',-1,deep,-hz-5,0,1.4],['cliff2',-10.6,deep,-hz-5.2,.2,1.5]]},
  moss:{big:[['mushroom1',1.35],['pillar2',1.1],['mushroom2',1.45],['fern2',1.6],['mushroom1',1],['pillar1',1.15]],low:[['fern1',1.1],['mushroom4',1],['mossrock1',1],['bush3',1.1],['fern2',1.2],['bush4',1.1],['mushroom3',.7],['mossrock2',.9]],light:'mushroom4',water:[[4.5,-11.4,4.2,1.6],[-14.9,5,1.6,2.6],[20,2,2.6,2.2]],
    scene:(hx, hz) => [['pillar2',-3.4,deep,-hz-2.9,0,1.35],['pillar2',-.9,deep,-hz-3.2,.2,1.35],['pillar1',-5.9,deep,-hz-3,.4,1.3],['root1',-8.6,deep,-hz-1.9,.3,1.5],['mushroom1',7.6,deep,-hz-3.5,1,1.7],['lily',3.5,deep+.05,-hz-4,1,1.1],['lily',5.6,deep+.05,-hz-4.6,2,1]]},
  ember:{big:[['columns1',1.15],['burnt1',1.25],['columns2',1.05],['burnt2',1.2],['columns3',1.3]],low:[['lavarock1',1],['glowrock',.9],['columns3',.8],['lavarock2',.9],['lavarock1',.7]],light:'brazier',water:[[-4,-11.4,5,1.3],[15,3.4,1.5,3.6],[-15.2,6,1.6,2.2],[-21,-6,2.6,2.6]],
    scene:(hx, hz) => [['vent',5.8,deep,-hz-3.4,0,1.7],['columns2',-9.6,deep,-hz-3.6,0,1.35],['burnt1',1.6,deep,-hz-2.6,.5,1.4]]},
  reef:{big:[['island1',1],['crystal1',1.5],['island2',1.1],['arch',1],['island3',.9]],low:[['island4',1.1],['starstone',.9],['island4',.8],['crystal2',.9],['starstone',.7]],light:'beacon',water:[],
    scene:(hx, hz) => [['planet',-7,deep-1.5,-hz-5.5,.3,1.5],['arch',6.4,deep+.4,-hz-3.2,-.2,1.25],['island3',6.4,deep+.3,-hz-3.2,.4,1]]}}
export const lands = {}
for (const [id,plan] of Object.entries(plans)) for (const [shape,hx,hz] of [['wide',12,7.125],['tall',7.125,12]]) {
  const r = dice(id.charCodeAt(0)+id.length), out = [], float = id==='reef'
  const water = plan.water.map(([x,z,a,b], i) => i ? [Math.sign(x)*(hx+Math.abs(x)-12),z,a,b] : [x*(hx/12),z-(hz-7.125),Math.min(a,hx*.6),b])
  const wet = (x, z, more) => water.some(([u,v,a,b]) => ((x-u)/(a+more))**2+((z-v)/(b+more))**2<1)
  const spots = []
  const free = (x, z, room) => { for (const [u,v,s] of spots) if (Math.hypot(u-x,v-z)<(room+s)*.86) return false; return true }
  const put = (name, x, z, size, room, y = deep) => { spots.push([x,z,room]); out.push([name,x,float ? y-.3-r()*1.3 : y,z,r()*TAU,size]) }
  for (const s of plan.scene(hx,hz)) { out.push(s); if (!['step','lily'].includes(s[0])) spots.push([s[1],s[3],1.5*s[5]]) }
  if (id==='dusk') spots.push([0,-hz-2,1.3])
  // Lights at even places along the edge
  const lights = shape==='wide' ? [[-hx-1.5,-3.4],[hx+1.5,-3.4],[-hx-1.6,3.2],[hx+1.6,1.6],[-hx*.5,-hz-1.5],[hx*.46,-hz-1.5]] : [[-hx-1.4,-6],[hx+1.4,-6],[-hx-1.4,4],[hx+1.4,4],[-hx*.6,-hz-1.5],[hx*.6,-hz-1.5]]
  for (const [x,z] of lights) if (free(x,z,.5)) { spots.push([x,z,.6]); out.push([plan.light,x,float ? deep+.2 : deep,z,r()*.4-.2,1.05]); if (float) out.push(['island4',x,deep+.1,z,r()*6,1]) }
  for (let i = 0, tries = 0; tries<(float ? 420 : 1500); tries++) {
    const x = (r()*2-1)*(hx+11), z = -hz-13+r()*(2*hz+20), dx = Math.abs(x)-hx-.9, dz = z<0 ? -z-hz-.9 : z-hz-.9
    if (dx<0 && dz<0) continue
    const front = z>hz+.6, near = Math.max(dx,dz), back = z<-hz
    const tall = !front && near>.7 && (back || near>1) && r()<.5
    const [name,size] = tall ? plan.big[i%plan.big.length] : plan.low[i%plan.low.length], k = size*(.85+r()*.3), room = tall ? 1.25*k : .55*k
    if (tall && z>hz-3.5) continue // nothing tall stands so far in front that it hides the edge
    if (near<room*.75 || wet(x,z,float ? 0 : room*.5) || !free(x,z,room*(front ? 1.15 : 1))) continue
    i++
    put(name,x,z,k,room)
  }
  lands[id+':'+shape] = {things:out.map(o => o.map(v => typeof v==='number' ? Math.round(v*1000)/1000 : v)),water,lights}
}
