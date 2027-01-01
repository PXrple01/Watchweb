// The five places around the field. Everything here is in the size of the world: 1 is as long as 40 points of the rules.
// models: the single things · lands: where they stand, once for a wide and once for an upright field
import { TAU, ball, box, dice, drum, gem, lathe, mix, move, plate, shift, stretch, turnX, turnY, turnZ } from './kit.mjs'
import { ball3, brick, lump, roll } from './clay.mjs'

export const deep = -1.7 // how far the land lies below the field
// All of it is clay like the figures. Rocks, trees and bushes are lumps pressed together, everything else gets round by itself (see clay.mjs).
const at = (b, x, y, z, turn = 0) => shift(turnY(b,turn),x,y,z)
const many = (n, make) => Array.from({length:n},(_, i) => make(i))
// Small dabs of clay on a lump, a bit flat
const dabs = (n, r, color, place, random, more) => many(n,i => { const [x,y,z,k = 1] = place(i); return shift(stretch(ball(r*(.8+random()*.45)*k,color,{n:12,rows:7,squash:.8,...more}),1,1,1),x,y,z) })

// --- Shapes that come again and again ---
// A stone: a few lumps and a dent. w, h: half as wide and as high as it is
function pebble(r, color, w = .5, h = .36, {seed = r()*99, cells = 17, ...more} = {}) {
  const turn = r()*TAU, side = (k, y, a, b) => ball3(Math.sin(turn+k)*w*.42,y,Math.cos(turn+k)*w*.42,[a,b,a*(.8+r()*.3)],{turn:r()*3})
  return lump([ball3(0,h*.32,0,[w*.82,h*.72,w*.76],{turn}),side(0,h*.2,w*.56,h*.62),side(2.2,h*.34,w*.5,h*.6),side(4.1,h*.16,w*.58,h*.5)],color,{blend:w*.5,bump:.035,wave:.4,cells,seed,...more})
}
const blade = (x, z, a, lean, h, w, c) => { const tip = [x+Math.sin(a)*lean*h,h,z+Math.cos(a)*lean*h], mid = [x+Math.sin(a)*lean*h*.3,h*.52,z+Math.cos(a)*lean*h*.3]; return lump([roll([x,-.05,z],mid,w,w*.86),roll(mid,tip,w*.86,w*.3)],c,{blend:w*.6,bump:.008,cells:15}) }
const tuft = (seed, c, h = .5, n = 6) => { const r = dice(seed); return many(n,i => { const a = i/n*TAU+r(), d = .05+r()*.12; return blade(Math.sin(a)*d,Math.cos(a)*d,a,.42+r()*.3,h*(.7+r()*.5),.062+h*.028,i%2 ? c : mix(c,'#ffffff',.16)) }) }
// A small bunch of grass, it stands around a lot and has to be light: a few fat blades
const sprig = (seed, c, h = .34, n = 6, w = .05) => { const r = dice(seed); return many(n,i => { const a = i/n*TAU+r()*.7, lean = i ? .55+r()*.35 : .08, tall = h*(i ? .6+r()*.4 : 1.1), d = i ? .05 : 0
  return {...shift(turnY(turnX(lathe([[w*.7,-.03],[w*1.15,tall*.35],[w*.9,tall*.72],[w*.3,tall*.96],[0,tall]],6,mix(c,'#ffffff',r()*.2)),lean),a),Math.sin(a)*d,0,Math.cos(a)*d),raw:true} }) }
const bush = (seed, c, dots) => {
  const r = dice(seed), hill = [ball3(-.4,.2,.02,[.42,.38,.4]),ball3(.02,.3,-.06,[.48,.44,.44]),ball3(.44,.18,.05,[.4,.34,.38]),ball3(.18,.12,.26,.3),ball3(-.2,.1,.26,.28)]
  return [lump(hill,c,{blend:.13,bump:.03,wave:.26,cells:24,seed}),...dots ? dabs(8,.075,dots,i => { const a = i*2.4+r(), k = .2+r()*.42; return [Math.cos(a)*k*1.25,.58-k*k*.55+r()*.05,Math.sin(a)*k*.8+.08] },r) : []]
}
const boulder = (seed, c, flat = .75, r0 = .5) => [pebble(dice(seed),c,r0*1.12,r0*flat*1.05,{seed})]
// A shape of ice or crystal, only that all edges have been stroked round
const shard = (w, h, c, glow, turn) => ({...lathe([[w*.7,-.06],[w,h*.3],[w*.82,h*.7],[w*.12,h]],6,c,{glow,turn,gloss:.8}),soft:.22})
const shardGroup = (seed, c, glow = .35, tall = 1) => { const r = dice(seed); return many(5,i => { const a = i/5*TAU+r(), h = tall*(i ? .5+r()*.45 : 1.1), w = .15+h*.085, tip = i ? .34+r()*.2 : .06; return shift(turnY(turnX(shard(w,h,i%2 ? c : mix(c,'#ffffff',.25),glow,r()),tip),a),i ? Math.sin(a)*.2 : 0,-.04,i ? Math.cos(a)*.2 : 0) }) }

// --- 1: a garden full of blossoms ---
function blossom(seed, pinks) {
  const r = dice(seed), lean = (r()-.5)*.5, h = 1.45+r()*.4, bark = '#5a3a5c', top = [lean,h,(r()-.5)*.2], out = []
  const roots = many(4,i => { const a = i/4*TAU+r()*.8; return roll([Math.cos(a)*.46,-.04,Math.sin(a)*.46],[Math.cos(a)*.08,.26,Math.sin(a)*.08],.07,.13) })
  const arms = many(4,i => { const a = i/4*TAU+.4+r()*.5; return roll([lean*.55,h*.6,0],[top[0]+Math.cos(a)*.62,h+.15,Math.sin(a)*.5],.11,.07) })
  out.push(lump([roll([0,-.05,0],[lean*.2,h*.42,0],.22,.18),roll([lean*.2,h*.42,0],[lean*.6+.05,h*.74,.03],.18,.15),roll([lean*.6+.05,h*.74,.03],top,.15,.12),...roots,...arms],bark,{blend:.16,bump:.02,wave:.2,cells:30,seed}))
  // The crown: large soft clouds in three shades
  const cloud = (x, y, z, k, c, s) => lump([ball3(0,0,0,[k,k*.8,k*.94]),...many(5,i => { const a = i/5*TAU+r()*.7; return ball3(Math.cos(a)*k*.62,(r()-.35)*k*.42,Math.sin(a)*k*.58,k*(.42+r()*.13)) }),ball3((r()-.5)*k*.4,k*.44,(r()-.5)*k*.3,k*.5)],c,{blend:k*.16,bump:.022,wave:.24,cells:22,seed:s})
  const spots = many(4,i => { const a = i/4*TAU+.3+r()*.4, far = .78+r()*.18; return [top[0]+Math.cos(a)*far,h+.18+(r()-.4)*.3,top[2]+Math.sin(a)*far*.82,.64+r()*.12] })
  spots.forEach(([x,y,z,k], i) => out.push(shift(cloud(0,0,0,k,pinks[i%2],seed+i),x,y,z)))
  out.push(shift(cloud(0,0,0,.86,pinks[2],seed+9),top[0],h+.72,top[2]))
  // Single blossoms on it
  out.push(...dabs(14,.085,mix(pinks[2],'#ffffff',.55),i => { const a = i*2.4+r(), k = r()*.75; return [top[0]+Math.cos(a)*k*1.35,h+1.32-k*k*.95+r()*.05,top[2]+Math.sin(a)*k*1.1] },r))
  return out
}
const lantern = (stone, light, glow = .9) => [
  shift(box(.66,.2,.66,mix(stone,'#000000',.2)),0,0,0),shift(drum(.17,.42,16,stone,{cut:.08}),0,.16,0),shift(box(.6,.14,.6,stone),0,.54,0),
  shift(box(.5,.56,.5,light,{cut:.03,glow}),0,.66,0),...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z]) => shift(box(.12,.6,.12,stone,{cut:.015}),x*.23,.64,z*.23)),
  shift(lathe([[.3,0],[.4,.03],[.39,.12],[.26,.2],[.14,.3],[.06,.34],[0,.35]],24,mix(stone,'#000000',.2)),0,1.22,0),shift(ball(.09,mix(stone,'#000000',.1),{n:14,rows:9}),0,1.6,0)]
function gate(red, black, gold) {
  const beam = (w, h, d, y, up, c) => shift(plate([...many(13,i => { const k = i/6-1; return [k*w,up*k*k] }),...many(13,i => { const k = 1-i/6; return [k*(w+.12),h+up*k*k*1.1] })],d,c,{cut:.03}),0,y,0)
  return [...[-1,1].flatMap(s => [shift(drum(.21,2.9,20,red,{top:.17,cut:.02}),s*1.35,0,0),shift(drum(.3,.4,20,black,{cut:.15}),s*1.35,-.05,0)]),
    beam(1.75,.2,.3,2.12,0,red),beam(2.05,.26,.36,2.72,.16,red),beam(2.2,.18,.5,2.95,.2,black),shift(box(.42,.5,.16,black),0,2.28,.12),shift(box(.3,.38,.12,gold,{glow:.25,cut:.02}),0,2.34,.18)]
}

// --- 2: ice and firs ---
function fir(seed, green, snow) {
  const r = dice(seed), h = 2.4+r()*.6, n = 4, out = [lump([roll([0,-.05,0],[0,.6,0],.17,.13)],'#4a3a55',{bump:.02,cells:10,seed})]
  for (let i = 0; i<n; i++) {
    const k = i/n, w = .94*(1-k*.68), y = .34+k*h*.7, tall = h*.34, turn = r()*TAU, m = 7
    // A skirt of soft drops, and snow on top of it
    out.push(shift(lump([roll([0,.12,0],[0,tall,0],w*.66,.09),...many(m,q => { const a = q/m*TAU+turn; return ball3(Math.sin(a)*w*.68,.07+r()*.05,Math.cos(a)*w*.68,[w*.3,w*.22,w*.3]) })],green,{blend:w*.28,bump:.02,wave:.3,cells:20,seed:seed+i}),0,y,0))
    out.push(shift(lump([roll([0,tall*.42,0],[0,tall*1.02,0],w*.5,.09),...many(5,q => { const a = q/5*TAU+turn+.4; return ball3(Math.sin(a)*w*.46,.2+r()*.07,Math.cos(a)*w*.46,[w*.27,w*.17,w*.27]) })],snow,{blend:w*.26,bump:.02,wave:.3,cells:18,seed:seed+i+5}),0,y+.05,0))
  }
  return out
}
function cliff(seed, c, light, tall = 2.6) {
  const r = dice(seed)
  return many(5,i => { const h = tall*(.5+r()*.6)*(1-Math.abs(i-2)*.17), w = .44+r()*.2; return at({...lathe([[w*1.06,-.1],[w,h*.55],[w*.68,h*.86],[w*.2,h]],6,i%2 ? c : light,{turn:r(),deep:.8,gloss:.5}),soft:.3},(i-2)*.56,0,(r()-.5)*.5,r()) })
}
const heap = (seed, c) => { const r = dice(seed); return [lump([ball3(-.5,0,0,[.62,.34+r()*.1,.5]),ball3(.1,.05,-.1,[.7,.44+r()*.1,.56]),ball3(.62,0,.08,[.5,.28,.42]),ball3(.1,0,.34,[.52,.22,.36])],c,{blend:.3,bump:.02,cells:22,seed})] }
// A little house of snow with a warm window
const hut = [box(1.7,1,1.5,'#6b4d70',{cut:.05}),...many(5,i => shift(brick(1.76,.13,1.56,i%2 ? '#745479' : '#644769',{round:.45,bump:.02,seed:i}),0,.1+i*.17,0)),
  lump([roll([-.96,.92,-.86],[0,1.5,-.86],.15,.16),roll([.96,.92,-.86],[0,1.5,-.86],.15,.16),...many(5,i => roll([-.96+.02*i,.92,-.86+i*.43],[0,1.52,-.86+i*.43],.2,.22)),...many(5,i => roll([.96-.02*i,.92,-.86+i*.43],[0,1.52,-.86+i*.43],.2,.22))],'#cfe0f5',{blend:.2,bump:.012,cells:34}),
  shift(box(.42,.62,.1,'#3b2946',{cut:.02}),-.35,.02,.78),shift(box(.42,.36,.1,'#ffd487',{glow:.9,cut:.02}),.38,.38,.78),shift(box(.3,.7,.3,'#7d7397',{cut:.04}),.5,1.25,-.2)]

// --- 3: mushrooms and ruins ---
function mushroom(seed, cap, under, dots, h = 2) {
  const r = dice(seed), lean = (r()-.5)*.5, w = h*.46, fat = h*.115
  const hat = turnZ([shift(lathe([[w*.2,-.03*h],[w*.88,-.045*h],[w*.97,.01*h],[w*.9,.05*h]],26,under,{glow:.4}),0,0,0),
    lump([ball3(0,h*.05,0,[w*1.02,h*.3,w*1.02]),...many(6,i => { const a = i/6*TAU+r(); return ball3(Math.sin(a)*w*.72,h*.05,Math.cos(a)*w*.72,[w*.34,h*.11,w*.34]) })],cap,{blend:w*.24,bump:.016,wave:.34,cells:26,seed,flat:0,gloss:.35}),
    ...many(8,i => { const a = i*2.4+r(), k = [0,.42,.5,.46,.78,.8,.82,.76][i], y = h*.05+h*.29*Math.sqrt(1-k*k*.96); return shift(turnY(turnX(ball(w*(.11+r()*.07),dots,{n:14,rows:7,squash:.42}),k*.8),a),Math.sin(a)*w*k,y,Math.cos(a)*w*k) })],-lean*.3)
  return [lump([roll([0,-.06,0],[lean*.2,h*.35,0],fat*1.35,fat),roll([lean*.2,h*.35,0],[lean*.7,h*.75,0],fat,fat*.78),roll([lean*.7,h*.75,0],[lean,h*1.02,0],fat*.78,fat*.8),ball3(0,.02,0,[fat*1.8,fat*.8,fat*1.8])],'#e2dac4',{blend:fat,bump:.015,cells:26,seed}),
    shift({...lathe([[h*.19,0],[h*.15,.06],[h*.08,.07],[h*.08,-.01]],22,'#cfc6a8'),soft:.2},lean*.55,h*.64,0),shift(hat,lean,h,0)]
}
const pillar = (seed, c, h = 1.8, broken = true) => { const r = dice(seed), out = [shift(brick(.84,.24,.84,mix(c,'#000000',.15),{round:.35,bump:.02,seed}),0,-.02,0),...many(Math.round(h/.44),i => shift(drum(.31-(i%2)*.012,.46,22,mix(c,i%2 ? '#ffffff' : '#000000',.05),{cut:.06}),(r()-.5)*.03,.2+i*.44,(r()-.5)*.03))], top = .2+Math.round(h/.44)*.44
  if (broken) out.push(shift(pebble(r,mix(c,'#ffffff',.08),.3,.2,{cells:12}),0,top-.06,0),at(turnX(drum(.29,.7,22,c,{cut:.07}),1.5),.75,.28,.2,.8)); else out.push(shift(brick(.82,.22,.82,mix(c,'#ffffff',.08),{round:.35,bump:.02,seed}),0,top,0))
  out.push(...many(4,i => shift(lump([ball3(0,0,0,[.2,.09,.17]),ball3(.1,0,.06,[.13,.08,.12])],'#5fa866',{blend:.1,cells:12,seed:i}),(r()-.5)*.6,i ? .2+(i%2)*.04 : top+.04,.2+r()*.1)));return out }
const fern = (seed, c) => { const r = dice(seed); return many(7,i => { const a = i/7*TAU+r()*.4, l = .62+r()*.25; return turnY(move({...plate([[0,-.05],[.09,.1],[.15,l*.45],[.1,l*.8],[0,l],[-.1,l*.8],[-.15,l*.45],[-.09,.1]],.085,i%2 ? c : mix(c,'#ffffff',.12),{cut:0}),soft:.3},([x,y,z]) => [x,y*.72-.42*(y/l)**2*l*.5+Math.abs(x)*.25,z+y*.75]),a) }) }
const root = (seed, c) => { const r = dice(seed), y = .5+r()*.2; return [lump([roll([-1.3,-.2,0],[-.8,.32,.1],.13,.2),roll([-.8,.32,.1],[-.1,y,0],.2,.21),roll([-.1,y,0],[.6,.3,-.1],.21,.17),roll([.6,.3,-.1],[1.2,-.2,.05],.17,.1),roll([-.2,y-.1,0],[.1,.2,.4],.13,.1),roll([.1,.2,.4],[.3,-.2,.7],.1,.06)],c,{blend:.14,bump:.012,wave:.14,cells:36,seed}),shift(lump([ball3(0,0,0,[.24,.1,.18]),ball3(.14,-.02,.04,[.16,.08,.13])],'#5fa866',{blend:.1,cells:12}),-.35,y+.13,0)] }

// --- 4: fire and basalt ---
const columns = (seed, c, tall = 1.8) => { const r = dice(seed), out = []; for (let x = -2; x<=2; x++) for (let z = -1; z<=1; z++) { if (Math.abs(x)+Math.abs(z)>2) continue; const h = tall*(.35+r()*.75)*(1-Math.abs(x)*.14); out.push(shift({...lathe([[.29,-.05],[.29,h-.06],[.24,h]],6,r()<.35 ? mix(c,'#ffffff',.12) : c,{turn:r()*.3}),soft:.34},x*.47+(z&1)*.24,0,z*.42)) } return out }
const burnt = (seed, c) => { const r = dice(seed), h = 1.9+r()*.5, lean = (r()-.5)*.6, arms = many(5,i => { const a = i/5*TAU+r(), y = h*(.42+i*.1), l = .5+r()*.4, x = lean*(y/h); return [roll([x,y,0],[x+Math.cos(a)*l*.6,y+.16,Math.sin(a)*l*.6],.09,.075),roll([x+Math.cos(a)*l*.6,y+.16,Math.sin(a)*l*.6],[x+Math.cos(a)*l,y+.45,Math.sin(a)*l],.075,.045)] }).flat()
  return [lump([roll([0,-.05,0],[lean*.3,h*.4,0],.2,.16),roll([lean*.3,h*.4,0],[lean,h*.75,.05],.16,.12),roll([lean,h*.75,.05],[lean*1.5,h,0],.12,.06),...many(4,i => { const a = i/4*TAU+r(); return roll([Math.cos(a)*.42,-.04,Math.sin(a)*.42],[0,.24,0],.06,.12) }),...arms],c,{blend:.1,bump:.01,wave:.12,cells:40,seed}),...many(3,i => shift(ball(.07,'#ff9a3d',{glow:1,n:12,rows:7}),lean*.6+(r()-.5)*.2,.4+i*.35,.15))] }
const vent = (seed, c) => { const r = dice(seed); return [lump([roll([0,-.1,0],[0,.86,0],1.02,.52),...many(6,i => { const a = i/6*TAU+r(); return roll([Math.sin(a)*1.02,-.05,Math.cos(a)*1.02],[Math.sin(a)*.42,.9,Math.cos(a)*.42],.24,.13) }),ball3(0,1.32,0,[.46,.52,.46],{cut:true})],c,{blend:.2,bump:.02,wave:.2,cells:34,seed}),shift(lathe([[.4,0],[.36,.05],[0,.06]],22,'#ffb13d',{glow:1}),0,.84,0),...many(3,i => { const a = i*2.1+.4; return shift(lump([ball3(0,0,0,[.16,.12,.14]),ball3(0,-.14,.08,[.1,.14,.08])],'#ff7a2e',{glow:.9,blend:.1,cells:12}),Math.sin(a)*.72,.68-i*.1,Math.cos(a)*.72) }),...many(4,i => { const a = i*1.7+r(); return shift(pebble(r,mix(c,'#000000',.12),.28,.2,{cells:12}),Math.sin(a)*1.3,0,Math.cos(a)*1.3) })] }
// An old bridge pier with a bowl of fire
const brazier = (c, light) => [shift(brick(.74,.24,.74,mix(c,'#000000',.2),{round:.35,bump:.02}),0,-.02,0),shift(drum(.2,.72,18,c),0,.14,0),shift(lathe([[.14,0],[.44,.18],[.5,.34],[.4,.34],[.34,.24]],24,c),0,.78,0),
  lump([ball3(0,1.08,0,[.36,.16,.36]),roll([0,1.1,0],[.03,1.62,0],.2,.03),roll([.17,1.1,.06],[.24,1.42,.08],.13,.03),roll([-.16,1.1,-.04],[-.22,1.46,-.04],.13,.03)],'#ffb54a',{glow:1,blend:.12,bump:.02,cells:22}),shift(lump([roll([0,1.12,0],[.02,1.42,0],.13,.03)],'#ffe9a8',{glow:1,cells:12}),0,0,.13)]

// --- 5: islands between the stars ---
function island(seed, stone, grass, w = 1.5) {
  const r = dice(seed), k = w*.7, round = many(6,i => { const a = i/6*TAU+r()*.6; return [Math.sin(a)*w*.52,Math.cos(a)*w*.5,w*(.42+r()*.12)] })
  return [lump([roll([0,-1.6*k,0],[0,-.3*k,0],w*.14,w*.74),...many(5,i => { const a = i/5*TAU+r(); return roll([Math.sin(a)*w*.3,-(.8+r()*.5)*k,Math.cos(a)*w*.3],[Math.sin(a)*w*.52,-.2*k,Math.cos(a)*w*.52],w*.1,w*.34) })],stone,{blend:w*.18,bump:.02,wave:.22,cells:24,seed}),
    lump([ball3(0,-.02,0,[w*.8,w*.15,w*.78]),...round.map(([x,z,q]) => ball3(x,-.03,z,[q,w*.15,q*.94]))],grass,{blend:w*.12,bump:.012,wave:.3,cells:26,seed})]
}
const arch = (seed, c) => { const r = dice(seed); return many(9,i => { const a = (i/8-.02)*Math.PI*1.04; return shift(turnZ(pebble(r,i%3 ? c : mix(c,'#ffffff',.1),.42+r()*.08,.42,{cells:13}),a),Math.cos(a)*1.3,Math.sin(a)*1.55-.1,(r()-.5)*.12) }) }
const planet = [ball(1.1,'#7a5fc4',{n:30,rows:18,gloss:.4}),stretch(shift(ball(1.12,'#9d80e6',{n:30,rows:18,gloss:.4}),0,.02,0),1,.26,1),turnZ(turnX(lathe([[1.5,-.05],[2.05,-.05],[2.05,.05],[1.5,.05]],36,'#ffd18a',{hole:true,glow:.25,gloss:.6}),.12),.34)]
const beacon = (c, light) => [drum(.38,.26,20,mix(c,'#000000',.2)),shift(lathe([[.22,0],[.13,.5],[.18,.92]],18,c),0,.2,0),shift({...gem(.26,.74,6,light,{glow:.85,low:.45,gloss:.8}),soft:.22},0,1.14,0)]

// --- The field itself: a stage of stone with a golden edge. hx, hz: half its size ---
const looks = {
  dusk:{stone:'#5a5389',dark:'#2f2b55',gold:'#d9943f',gem:'#78f6df'},
  frost:{stone:'#6d8bb3',dark:'#2c4263',gold:'#a9bfdc',gem:'#8fe3ff'},
  moss:{stone:'#5d7f6b',dark:'#27433c',gold:'#c79a35',gem:'#b7f27a'},
  ember:{stone:'#74505c',dark:'#3a2330',gold:'#d67f2c',gem:'#ff8a4a'},
  reef:{stone:'#6b5bab',dark:'#2f2660',gold:'#dc9c4a',gem:'#d79bff'}}
function podium(id, hx, hz) {
  const {stone,dark,gold,gem:light} = looks[id], r = dice(id.length*7+3), out = [], w = .5, tall = -deep+.4
  // The wall: blocks of slightly different size, a dark foot and a bright upper edge
  for (const [long,far,turn] of [[hx,hz,0],[hx,hz,Math.PI],[hz,hx,Math.PI/2],[hz,hx,-Math.PI/2]]) {
    const side = []
    let x = -long
    while (x<long-.01) { let l = 1.15+r()*.75; if (long-x-l<.8) l = long-x; const c = mix(stone,r()<.5 ? '#000000' : '#ffffff',r()*.08); side.push(shift(brick(l-.02,.36,w,c,{round:.32,bump:.018,seed:r()*50}),x+l/2,-.3,far+w/2)); x += l }
    x = -long
    while (x<long-.01) { let l = 1.5+r()*1.1; if (long-x-l<1) l = long-x; side.push(shift(brick(l-.03,.62,w*.8,mix(dark,'#ffffff',.05+r()*.07),{round:.3,bump:.03,seed:r()*50}),x+l/2,-.9,far+w*.42),shift(brick(l-.03,.62,w*.86,mix(dark,'#000000',r()*.12),{round:.3,bump:.03,seed:r()*50}),x+l/2,-1.5,far+w*.45)); x += l }
    side.push(shift(brick(long*2,.1,.12,gold,{round:.45,glow:.08,gloss:.8}),0,.0,far+.07))
    out.push(...turnY(side,turn))
  }
  for (const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const x = sx*(hx+w/2), z = sz*(hz+w/2), arm = (a) => ({...plate([[0,0],[1.15,0],[.95,.12],[.44,.18],[.18,.44],[.12,.95],[0,1.15]],.1,gold,{cut:.015,glow:.08,gloss:.8}),soft:.3})
    out.push(shift(brick(.86,tall,.86,mix(dark,'#ffffff',.08),{round:.14,bump:.02,n:6}),x,-tall+.02,z),shift(brick(1,.2,1,stone,{round:.42,bump:.015}),x,.0,z),shift(brick(.7,.12,.7,gold,{round:.45,glow:.08,gloss:.8}),x,.15,z),shift({...gem(.22,.46,6,light,{glow:.55,low:.4,gloss:.9}),soft:.22},x,.24,z))
    // the golden corner lies flat on the field
    out.push(move(arm(),([u,v,q]) => [sx*(hx-.12-u),.0+q,sz*(hz-.12-v)]))
  }
  return out
}
// The stones on the field, one size: radius 1. They are bright on top, so that you see where you can hide.
const moss = (c, seed, y) => lump([ball3(-.12,0,-.1,[.62,.16,.56]),ball3(.3,-.03,.12,[.4,.15,.36]),ball3(-.4,-.05,.24,[.3,.14,.26]),ball3(.1,-.12,.46,[.24,.13,.18])],c,{blend:.16,bump:.02,wave:.22,cells:24,seed})
const stones = {
  dusk:s => [pebble(dice(s),'#8177b4',1.06,.72,{cells:24,seed:s})],
  frost:s => { const r = dice(s); return [pebble(r,'#7ba6cf',1.04,.6,{cells:22,seed:s}),shift(moss('#f1f8ff',s),0,.56,-.06),...many(3,i => at(turnZ({...shard(.3,.8,i ? '#a9d6f2' : '#cfeeff',.12,r())},(i-1)*.42),(i-1)*.42,.16,.12*i+.1,i))] },
  moss:s => { const r = dice(s); return [pebble(r,'#74947f',1.06,.7,{cells:24,seed:s}),shift(moss('#66b567',s),0,.64,-.06),...many(4,i => shift(ball(.1+r()*.05,'#8fd383',{n:12,rows:7}),(i-1.5)*.36,.72-(i%2)*.06,.18+(i%2)*.2))] },
  ember:s => many(7,i => { const r = dice(s*9+i), a = i/6*TAU, h = i ? .42+r()*.32 : .84; return shift({...lathe([[.37,-.04],[.37,h-.08],[.3,h]],6,r()<.4 ? '#8a6471' : '#72505c',{turn:r()*.4}),soft:.34},i ? Math.sin(a)*.62 : 0,0,i ? Math.cos(a)*.62 : 0) }),
  reef:s => { const r = dice(s); return [pebble(r,'#6c5cb0',1,.46,{cells:20,seed:s}),...many(5,i => { const a = i/5*TAU+r(), h = i ? .5+r()*.22 : .9; return shift(turnY(turnX(shard(.27,h,i%2 ? '#a784f0' : '#cbaeff',.2,r()),i ? .42 : .05),a),i ? Math.sin(a)*.35 : 0,.12,i ? Math.cos(a)*.35 : 0) })] }}

const pinks = ['#cf6a9d','#de82b0','#eb9cc0'], plum = ['#9a64bd','#b07dd0','#c79be0']
export const models = {}
const add = (id, bodies) => { models[id] = {body:[bodies].flat(9)} }
for (const s of [1,2,3]) { add('blossom'+s,blossom(s,pinks)); for (const id in stones) add(`stone:${id}:${s-1}`,stones[id](s)) }
add('blossom4',blossom(9,plum))
add('lantern',lantern('#7d779f','#ffcf7d')); add('gate',gate('#c8364a','#2b2442','#ffd98a'))
add('bush1',bush(1,'#3c6f7d')); add('bush2',bush(2,'#4a5f93','#f7a9c9')); add('tuft1',tuft(1,'#3fb8a9')); add('tuft2',tuft(2,'#57d3bd',.72,7))
add('stone1',boulder(1,'#5b5684')); add('stone2',boulder(2,'#6a6594',.5,.7)); add('step',[lump([ball3(0,.02,0,[.5,.11,.46]),ball3(.14,.02,.1,[.36,.11,.34])],'#8a83b3',{blend:.1,bump:.02,cells:18})]); add('lily',[lump([ball3(0,.03,0,[.32,.055,.3]),ball3(0,.05,0,[.2,.05,.18],{cut:true})],'#4aa88f',{blend:.06,cells:20,gloss:.4}),...many(6,i => at(shift(stretch(ball(.07,i%2 ? '#f9bcd4' : '#ffd9e8',{n:12,rows:7}),.75,.6,1.35),0,0,.07),.05,.09,0,i/6*TAU)),shift(ball(.045,'#ffe08a',{n:10,rows:6}),.05,.13,0)])
for (const s of [1,2,3]) { add('fir'+s,fir(s,['#2f6272','#376f7c','#2c5a70'][s-1],'#c3d6f0')); add('cliff'+s,cliff(s,'#6fa3cf','#9ccbea',2.2+s*.4)) }
add('ice1',shardGroup(1,'#7fd4f5')); add('ice2',shardGroup(2,'#a5b8ff',.35,1.4)); add('heap1',heap(1,'#a9c2e4')); add('heap2',heap(2,'#94b0d8')); add('hut',hut); add('coldlight',lantern('#6d86ab','#a6ecff'))
add('mushroom1',mushroom(1,'#c4577c','#ffd0a6','#ffe9d2',2.3)); add('mushroom2',mushroom(2,'#3f9f95','#c9ffd9','#d9fff0',1.7)); add('mushroom3',mushroom(3,'#8a63c9','#f0d0ff','#eddcff',1.1)); add('mushroom4',mushroom(4,'#e08b4a','#ffe7a3','#fff0cf',.7))
add('pillar1',pillar(1,'#8c9a86')); add('pillar2',pillar(2,'#7f8f80',2.6,false)); add('pillar3',pillar(3,'#8c9a86',1)); add('fern1',fern(1,'#3f8f58')); add('fern2',fern(2,'#58a85f')); add('root1',root(1,'#5b4636')); add('root2',root(2,'#6a5240')); add('mossrock1',boulder(3,'#56705f')); add('mossrock2',boulder(4,'#4c7a58',.5,.72)); add('bush3',bush(3,'#3f7f4f')); add('bush4',bush(4,'#4b9159','#ffe27a'))
add('columns1',columns(1,'#54404f')); add('columns2',columns(2,'#5f4753',2.6)); add('columns3',columns(3,'#4b3947',1)); add('burnt1',burnt(1,'#2e2029')); add('burnt2',burnt(2,'#35252d')); add('vent',vent(1,'#4c3440')); add('brazier',brazier('#6b4c58','#ff8f3a')); add('lavarock1',boulder(5,'#5a3f4a')); add('lavarock2',boulder(6,'#4a3340',.5,.75)); add('glowrock',shardGroup(4,'#ff8a3d',.8,.7))
add('island1',island(1,'#5d4d99','#6fb7c4',1.5)); add('island2',island(2,'#6a56a8','#8a78d6',1)); add('island3',island(3,'#54468c','#d184bf',2.1)); add('island4',island(4,'#6a56a8','#7ac7b9',.6)); add('arch',arch(1,'#6d5bb0')); add('planet',planet); add('beacon',beacon('#6d5cad','#e2b2ff')); add('crystal1',shardGroup(5,'#b98cff',.5,1.2)); add('crystal2',shardGroup(6,'#7fe6ff',.5,.8)); add('crystal3',shardGroup(7,'#ff9ed2',.5,1)); add('coral',[lump(many(7,i => { const a = i/7*TAU, k = i ? .22 : 0; return roll([Math.sin(a)*.05,-.05,Math.cos(a)*.05],[Math.sin(a)*k*1.4,.5+(i%3)*.12,Math.cos(a)*k*1.4],.09,.075) }),'#ff8fb8',{blend:.08,cells:24})]); add('starstone',boulder(8,'#5d4e9b'))
for (const id in looks) { models[`podium:${id}:wide`] = {body:podium(id,12,7.125)}; models[`podium:${id}:tall`] = {body:podium(id,7.125,12)} }

add('sprig1',sprig(1,'#3f9f98')); add('sprig2',sprig(2,'#8a5fb0',.26,5)); add('sprig3',[pebble(dice(31),'#c9dcf2',.2,.13,{cells:9})]); add('sprig4',sprig(4,'#7fb6d6',.3,5)); add('sprig5',sprig(5,'#58b05c',.36,7)); add('sprig6',sprig(6,'#8fcf5f',.26,6,.06)); add('sprig7',[pebble(dice(71),'#6a4a56',.17,.12,{cells:9})]); add('sprig8',sprig(8,'#a8502f',.24,5))
// --- Who stands where. Every entry: [model, x, y, z, turn, size] ---
// Big things stand behind the field, small ones in front of it: nothing may cover the place where you play.
// little: what grows or lies in between everywhere
const little = {dusk:['sprig1','sprig2','sprig1'],frost:['sprig3','sprig4'],moss:['sprig5','sprig6','sprig5'],ember:['sprig7','sprig8'],reef:[]}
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
  // Grass in small groups
  for (let i = 0, tries = 0; little[id].length && i<44 && tries<900; tries++) {
    const x = (r()*2-1)*(hx+9), z = -hz-9+r()*(2*hz+14), dx = Math.abs(x)-hx-.75, dz = Math.abs(z)-hz-.75
    if (dx<0 && dz<0 || wet(x,z,.25) || !free(x,z,.12)) continue
    i++
    for (let q = 0; q<3+r()*3; q++) { const a = q*2.4+r(), far = q ? .2+r()*.35 : 0, u = x+Math.cos(a)*far, v = z+Math.sin(a)*far; if ((Math.abs(u)<hx+.65 && Math.abs(v)<hz+.65) || wet(u,v,.15)) continue; out.push([little[id][i%little[id].length],u,deep,v,r()*TAU,.8+r()*.6]) }
  }
  lands[id+':'+shape] = {things:out.map(o => o.map(v => typeof v==='number' ? Math.round(v*1000)/1000 : v)),water,lights}
}
