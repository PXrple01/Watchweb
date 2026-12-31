// The hero, all enemies and all bosses as small drawings, 48 x 48, light from the left, with thick
// black lines as in a comic. Every enemy has one colour, narrow eyes and one thing you know it by.
// More would only distract. draw.js turns each of them into a picture once.
import { kinds } from './foes.js'
import { ink, lines, outline } from './ink.js'
import { TAU } from './math.js'

const night = '#0c0e1e'
// Mixes two colours, k is how much there is of the second one
const mix = (a, b, k) => '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const p = (d, f = 'url(#a)') => `<path d="${d}" fill="${f}"/>`
const l = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const o = (x, y, r, f = 'url(#a)') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
const side = (d, f) => `<path d="${d}" fill="${f}" stroke="none"/>` // the bright side of the shape before it: no line in between
const turn = (a, x, y, s) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`
const both = s => s+`<g transform="matrix(-1 0 0 1 48 0)">${s}</g>` // on the left and on the right
const eyes = (x, y, f, k = 1) => both(p(`M${x} ${y}l${6*k} ${2.6*k}v${2*k}l${-5.4*k} ${-1.4*k}z`,f))
const star = (n, far, close, x = 24, y = 24, from = 0) => 'M'+Array.from({length:n*2},(_, i) => { const a = i/n/2*TAU-TAU/4+from, r = i%2 ? close : far; return (x+Math.cos(a)*r).toFixed(1)+' '+(y+Math.sin(a)*r).toFixed(1) }).join('L')+'z'

// c: its colour · dim, deep: darker · glow: the lightest one, for eyes and everything that shines
const shapes = {
  // --- Enemies --------------------------------------------------------------------------------------
  brawler:({glow}) => both(p('M4 25h7l3 3v9l-3 3H4l-3-3v-9z'))+p('M14 15h20l6 7v15l-6 8H14l-6-8V22z')+p('M18 4h12l3 4v10H15V8z')+p('M17 10h14v3H17z',glow),
  dummy:({glow,deep,dim}) => p('M22 34h4v13h-4z',dim)+p('M14 45h20v3H14z',dim)+p('M3 20h42v5H3z',dim)+p('M15 15h18l3 9-3 13H15l-3-13z')+o(24,9,8.5)+o(24,26,7.5,glow)+o(24,26,5,deep)+o(24,26,2.4,glow),
  jumper:({glow,dim}) => both(p('M15 27L2 32l5 14h7l-3-10 8-3z',dim))+p('M24 7l15 12-4 14H13L9 19z')+eyes(14,19,glow),
  fan:({glow,c}) => both(turn(-42,24,34,p('M24 3l5 13-5 14-5-14z')))+p('M24 0l5 14-5 14-5-14z',c)+p('M24 22l10 9-4 14H18l-4-14z')+eyes(17,31,glow,.8),
  beam:({glow,deep}) => both(p('M14 14L7 1l13 8z'))+o(24,27,18)+p('M24 13c7 8 7 20 0 28-7-8-7-20 0-28z',deep)+p('M24 17c3 6 3 14 0 20-3-6-3-14 0-20z',glow),
  swarm:({dim}) => both(p('M23 24C16 8 6 7-1 14c6 2 8 8 8 14 6-3 11-1 14 6z'))+p('M24 13l6 9-6 17-6-17z',dim),
  dasher:({glow,dim}) => p('M45 26L25 11 4 7l9 17z')+p('M45 26L13 24 4 40l23-3z',dim)+p('M25 18l9 5-1 1.5-9-2.5z',glow),
  frost:({glow,deep}) => p(star(6,23,11))+o(24,24,8.5,deep)+eyes(17,21.5,glow,.9),
  fuse:({glow,dim}) => l('M24 14V7',dim,4)+p('M24-1l3 4.5-3 4.5-3-4.5z',glow)+o(24,29,17)+eyes(14,26,glow),
  shield:({glow,dim}) => p('M14 14c0-17 20-17 20 0z',dim)+p('M17 6.5h14v3H17z',glow)+p('M5 14l19-4 19 4v12c0 11-8 17-19 21C13 43 5 37 5 26z'),
  miner:({glow,c}) => both(p('M10 26L5 12l13 8z',c))+p('M20 20l4-15 4 15z',c)+p('M3 42c0-15 9-24 21-24s21 9 21 24z')+eyes(13,29,glow),
  thief:({glow,deep}) => p('M24 3c12 0 17 12 17 25l3 18H4l3-18C7 15 12 3 24 3z')+p('M14 25c0-9 4-13 10-13s10 4 10 13-4 9-10 9-10 0-10-9z',deep)+eyes(16.5,22,glow,.8)+o(38,38,6.5,'#ffd257'),
  whirl:({glow,deep}) => [0,90,180,270].map(a => turn(a,24,24,p('M24 24C13 19 12 5 25 0c-3 8 3 12 6 18z'))).join('')+o(24,24,8,deep)+o(24,24,3.6,glow),
  cannon:({glow,dim}) => p('M14 31L28 3l15 7-13 27z')+p('M28 3l15 7-2 4.5-15-7z',dim)+p('M5 46l5-17h28l5 17z')+eyes(15,35,glow),
  healer:({glow}) => p('M15 4h18l11 11v18L33 44H15L4 33V15z')+p('M20 12h8v8h8v8h-8v8h-8v-8h-8v-8h8z',glow),
  splitter:({glow}) => both(p('M22 5C8 5 2 18 2 30c0 10 8 14 20 14z'))+eyes(10,23,glow),
  boomer:({glow,c}) => p('M13 20h22l5 26H8z')+l('M4 23C6 4 42 4 44 23',c,7)+eyes(16,27,glow,.9),
  poison:({glow,deep}) => `<ellipse cx="24" cy="42" rx="23" ry="5" fill="${deep}"/>`+p('M24 1c7 13 16 20 16 30 0 8-7 13-16 13S8 39 8 31C8 21 17 14 24 1z')+eyes(14,28,glow),
  grabber:({glow,c}) => o(18,32,14)+p('M25 24C18 8 32-2 47 5c-9 2-13 7-12 14z',c)+p('M29 30c11 3 19-3 19-14-5 5-10 7-15 5z',c)+`<g transform="translate(-7.5 0)">${eyes(16.5,31,glow,.85)}</g>`,
  drummer:({glow,c,dim}) => both(l('M18 13L8 2',dim,3.6))+p('M6 17h36v21l-6 7H12l-6-7z')+`<ellipse cx="24" cy="17" rx="18" ry="6" fill="${c}"/>`+eyes(14,29,glow),
  seeker:({glow,deep,c}) => both(o(4,27,5,c))+both(p('M14 15L11 4l10 6z'))+o(24,27,16)+o(24,27,9,deep)+o(24,27,4.5,glow),
  twins:({glow,deep}) => p('M18 9l6-10 6 10z')+o(24,27,19)+o(24,27,9.5,deep)+l('M18 27h12',glow,3.4),
  digger:({glow,c}) => p('M7 46C5 25 12 9 24 9s19 16 17 37z')+both(p('M11 32L0 45l6-1 1 3 4-3 3 3 4-12z',c))+p('M20 28h8l-4 9z',glow)+eyes(14,19,glow,.9),
  sniper:({glow,deep}) => p('M24-1l13 25 3 22H8l3-22z')+p('M24 13l7 9-7 6-7-6z',deep)+o(24,21,2.8,glow)+p('M-2 33h41l9 1.5v2L39 38H-2z','#8f98bd'),
  crystal:({glow,dim}) => p('M4 30l5-13 6 10-2 14z',dim)+p('M44 30l-5-13-6 10 2 14z',dim)+p('M24-1l12 15-4 27-8 7-8-7-4-27z')+l('M24 17v12',glow,3.4),
  beetle:({glow,deep}) => p('M20 10l4-11 4 11z')+p('M3 40c0-22 8-32 21-32s21 10 21 32z')+l('M24 9v31',deep,2)+eyes(10,30,glow),
  summoner:({glow,deep,c}) => l('M24 1a23 23 0 1 0 .1 0',mix(c,night,.35),1.8)+both(p('M14 17L4 1l16 9z',c))+p('M24 8c9 0 13 8 13 17l5 21H6l5-21C11 16 15 8 24 8z')+p('M15 24c0-7 4-10 9-10s9 3 9 10-4 8-9 8-9-1-9-8z',deep)+eyes(17,21,glow,.8),
  ghost:({deep}) => p('M24 3c12 0 17 9 17 21v22l-6-6-5 6-6-6-6 6-5-6-6 6V24C7 12 12 3 24 3z')+eyes(14,20,deep,1.1),
  hound:({glow}) => p('M5 1l13 11h12L43 1l-3 22-10 20-6 4-6-4L8 23z')+eyes(12,21,glow,1.1),
  weaver:({glow,deep}) => l('M3 7l42 34M45 7L3 41',mix(glow,night,.35),1.5)+p('M24 1l11 23-11 23-11-23z')+l('M18 17h12M16 24h16M18 31h12',deep,2),
  crow:({glow,dim}) => both(p('M23 20C17 6 7 4-3 11c7 2 9 9 9 16 5-3 10 0 13 7z'))+p('M24 7l8 10-3 18-5 11-5-11-3-18z',dim)+p('M20.5 23h7L24 32z',glow)+eyes(16.5,16,glow,.7),
  warden:({glow,c}) => `<circle cx="24" cy="25" r="23" fill="none" stroke="${mix(c,night,.25)}" stroke-width="2" stroke-dasharray="24 12"/>`+p('M15 6h18l5 9v22l-7 8H17l-7-8V15z')+p('M15 16h18v4.5h-6.6V33h-4.8V20.5H15z',glow),
  storm:({c}) => p('M11 33C0 33-1 20 8 17 9 3 26 0 32 11c10-2 17 4 15 13-1 6-5 9-11 9z','url(#b)')+p('M27 19L13 37h10l-3 12 16-19H26l5-11z',c),
  tower:({dim}) => both(p('M-1 15H9v7H-1z',dim))+p('M9 46l4-17h22l4 17z',dim)+p('M13 6h22l5 6v14l-5 5H13l-5-5V12z')+o(24,18.5,6,'#2a1022')+o(24,18.5,3.8,'#ff6a78'),
  clocker:({glow,dim}) => p('M10 6h28L27 24l11 18H10l11-18z',mix(dim,night,.35))+p('M24 25l9 17H15z')+p('M7 0h34v7H7zM7 41h34v7H7z')+eyes(15,11,glow,.95),
  giant:({glow,dim}) => both(p('M1 27h10l3 4v10l-3 5H1l-4-5V31z',dim))+p('M12 13h24l9 11-3 22H6L3 24z')+p('M17 5h14l3 5v10H14V10z',dim)+eyes(16.5,11,glow,.85),
  juggler:({glow,dim}) => both(p('M13 20C12 8 5 6-1 11 1-1 15-2 20 10z'))+p('M17 18l7-19 7 19z',dim)+p('M12 18h24l-3 18-9 11-9-11z')+eyes(15.5,24,glow,.95),

  // --- Their helpers --------------------------------------------------------------------------------
  imp:({glow}) => both(p('M13 14L6 0l15 9z'))+o(24,26,18)+eyes(13,22,glow,1.2),
  egg:({glow}) => p('M24 2c11 0 18 15 18 27 0 11-8 17-18 17S6 40 6 29C6 17 13 2 24 2z')+l('M8 28l7 4 5-6 6 7 6-6 7 4',glow,2.2),
  doll:({c}) => both(l('M14-3v31',mix(c,night,.3),1.2))+o(24,14,9.5)+p('M15 25h18l6 20H9z'),

  // --- Bosses ---------------------------------------------------------------------------------------
  nova:({glow,c,deep}) => p(star(8,25,13),mix(c,night,.3))+p(star(4,25,10))+o(24,24,8,deep)+eyes(17.5,21.5,glow,.85),
  crown:({glow,dim,deep}) => p('M3 39V9l11 11L24 1l10 19L45 9v30z')+p('M3 39h42v7H3z',dim)+o(24,28,7.5,deep)+p('M24 22c2.6 4 2.6 8 0 12-2.6-4-2.6-8 0-12z',glow),
  brood:({glow,c,dim}) => both(l('M13 26L2 15M11 33H-1M14 40L4 48',dim,3.2))+`<ellipse cx="24" cy="32" rx="16" ry="15" fill="url(#a)"/>`+o(24,12,9,dim)+eyes(17,10,glow,.85)+o(24,27,2.8,c)+o(18,35,2.8,c)+o(30,35,2.8,c),
  winter:({deep,glow}) => p('M5 24L1 2l13 11L24-3l10 16L47 2l-4 22z')+p('M11 24h26l-4 15-9 9-9-9z',mix(glow,night,.12))+eyes(15,27,deep,1.05),
  drake:({glow,dim}) => both(p('M12 24L-2 20l8 8-5 8 15-2z',dim))+both(p('M14 13L4-3l17 9z',dim))+p('M24 48l-7-15-8-9 4-12 11-4 11 4 4 12-8 9z')+eyes(13,20,glow,1.1),
  stone:({glow,dim}) => p('M3 22l7-15 15-6 15 7 6 17-6 17-15 6-16-3-6-11z')+l('M24 2l-3 11 6 5M40 39l-8-5-6 6M7 34l7-2',mix(dim,night,.45),2.2)+eyes(13,22,glow,1.15),
  clock:({glow,deep,dim}) => Array.from({length:8},(_, i) => turn(i*45,24,24,p('M20-2h8l1 9H19z',dim))).join('')+o(24,24,20)+o(24,24,14,deep)+l('M24 24V13M24 24l8 5',glow,3)+o(24,24,2.6,glow),
  kraken:({glow,dim}) => both(p('M8 30L-2 48l9-5zM15 34l-5 15 7-7z',dim))+p('M20 36h8l-4 13z',dim)+p('M24-1c15 0 21 11 19 23-1 7-4 10-6 15H11c-2-5-5-8-6-15C3 10 9-1 24-1z')+eyes(12,19,glow,1.25),
  puppeteer:({glow,dim,deep,c}) => both(l('M4 20v18',mix(c,night,.25),1.3)+p('M4 36l3 5-3 5-3-5z',c))+p('M13 14C13-3 35-3 35 14z',dim)+p('M1 14h46l-4 5H5z')+p('M13 21h22l-3 17-8 9-8-9z',mix(glow,night,.1))+eyes(15.5,25,deep,1.05),
  sun:({deep,c}) => Array.from({length:12},(_, i) => turn(i*30,24,24,p('M20 10h8l-4-13z',mix(c,night,i%2 ? .3 : .08)))).join('')+o(24,24,16)+eyes(14.5,20,deep,1.15),
  moon:({deep}) => p('M34 1C15 2 5 13 5 25s10 21 29 22c-9-5-14-13-14-22S25 6 34 1z')+p('M9 23l8 3v2.6l-7-2z',deep),
  shadow:() => archer('#1b1830','#2f2a52','#ff6d86','#4b3f7a','#ff6d86'),
  // A zero with its stroke through it
  zero:({glow,c}) => p('M45-3.8L38.6 10.7 14.8 42.1 3 51.8 9.4 37.3 33.2 5.9z',glow)+p('M32.7.4A20 26 0 0 0 6.1 35.6L11.4 28.6A13 19 0 0 1 28.4 6.1z',c)+p('M15.3 47.6A20 26 0 0 0 41.9 12.4L36.6 19.4A13 19 0 0 1 19.6 41.9z',mix(c,night,.27))+
    `<ellipse cx="24" cy="24" rx="10.4" ry="16" fill="${night}"/>`+eyes(16.8,20,glow,.85)
}
shapes.echo = shapes.shadow
// The boss that has defeated you once carries a scar from that fight. Where it lies on each of them:
const scars = {nova:[29,23],crown:[24,28],brood:[29,12],clock:[24,24],drake:[32,22],winter:[30,29],puppeteer:[30,27],kraken:[33,22],stone:[32,25],sun:[31,23],moon:[13,24]}
const scar = ([x,y]) => [[x,y,1],[x+5.2,y+1.5,.62]].map(([x,y,k]) => { // two cuts side by side
  const d = `M${x+5*k} ${y-12*k}l${-3*k} ${13.5*k} ${-7*k} ${10.5*k} ${3*k} ${-13.5*k}z`
  return `<path d="${d}" fill="#ff3b55" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>`
}).join('')
// The hero: a hooded archer. lit and dim: his cloak from both sides
function archer(dim, lit, eye, scarf, bow) {
  return p('M8 46c-1-15 4-22 16-22s17 7 16 22z',scarf)+p('M17 28h14l2 18H15z',dim)+side('M17 28h7v18h-9z',lit)+
    p('M11 20C10 8 16 1 24 1s14 7 13 19c-1 7-6 11-13 11s-12-4-13-11z',dim)+side('M24 1c-8 0-14 7-13 19 1 7 6 11 13 11z',lit)+
    p('M15 18c4-5 14-5 18 0 0 6-4 9-9 9s-9-3-9-9z','#141330')+eyes(16.5,18,eye,.95)+l('M39 24c6 5 6 15 0 20',bow,2.8)+l('M39 24v20','#ffffff',.9)
}

// The six figures you can play. Pale cloth and eyes that glow, so you never lose yourself in a crowd.
const face = '#141330'
const cast = {
  hunter:() => archer('#b9d3e6','#f1fbff','#5af4e1','#35c9b9','#ffd68a'),
  // Plate from head to foot and a shield as tall as the owner
  bulwark:() => p('M9 47c-1-12 2-20 15-21 13 1 16 9 15 21z','#8d95bf')+side('M24 26c-13 1-16 9-15 21h15z','#dfe5fb')+
    p('M12 26c1-5 6-7 12-7s11 2 12 7l-5 4H17z','#ffd68a')+p('M14 13C14-3 34-3 34 13v6c0 5-5 8-10 8s-10-3-10-8z','#98a1cd')+side('M24 1c-6 0-10 4-10 12v6c0 5 5 8 10 8z','#eef2ff')+p('M21.5-3h5L25.5 11h-3z','#ffd68a')+
    p('M15 13h18v4l-7 2v5h-4v-5l-7-2z',face)+eyes(16.5,12.8,'#5af4e1',.85)+p('M26 25l10-4 11 4v9c0 7-5 11-11 14-6-3-10-7-10-14z','#7d86b6')+side('M26 25l10-4v27c-6-3-10-7-10-14z','#c9d1f1')+p('M36 27l4 7-4 7-4-7z','#ffd68a'),
  // A wide robe and three signs that circle around the hand
  weaver:() => p('M7 47c2-14 7-21 17-21s15 7 17 21z','#a98bdc')+side('M24 26c-10 0-15 7-17 21h17z','#e9dcff')+p('M20 28h8l2 19H18z','#6d4fb0')+
    p('M10 21C10 8 15 3 22 2c5-4 12-3 14-1-4 1-5 2-5 4 5 3 7 9 7 16-1 7-7 10-14 10s-13-3-14-10z','#b196e2')+side('M24 31c-7 0-13-3-14-10C10 8 15 3 22 2z','#f3eaff')+
    p('M15 19c4-6 14-6 18 0 0 6-4 9-9 9s-9-3-9-9z',face)+eyes(16.5,19,'#ffb8f2',.95)+o(42,29,4.5,'#cf9bff')+o(42,29,2.2,'#ffffff')+p('M38 16l3-4 3 4-3 4z','#ffb8f2')+p('M46 40l2.5-3.5L51 40l-2.5 3.5z','#ffb8f2')+p('M36 42l2.5-3.5L41 42l-2.5 3.5z','#cf9bff'),
  // Slim, with a long ribbon of hair and a curved blade on each side
  dancer:() => p('M32 8c8-1 14 3 16 11-4-4-8-4-13-2z','#ff8fa6')+p('M35 14c7 1 11 6 11 13-3-5-7-7-12-7z','#e0677f')+
    p('M15 47l4-20h10l4 20-9-6z','#c9d9e8')+side('M15 47l4-20h5v14z','#ffffff')+p('M16 33h16l1 5-9 3-9-3z','#ff8fa6')+
    both(l('M15 30L8 34','#e9f3fb',3.5)+p('M9 32C0 32-4 39-2 48c2-6 6-9 12-11z','#d9f7ff'))+
    p('M13 17C13 7 18 2 24 2s11 5 11 15c0 7-5 11-11 11s-11-4-11-11z','#c97186')+side('M24 2c-6 0-11 5-11 15 0 7 5 11 11 11z','#ffb3c1')+p('M15 16c5-4 13-4 18 0l-1 7c-3 3-13 3-16 0z',face)+eyes(16.5,16.5,'#5af4e1',.95),
  // A hood like a shell, feelers, and a beetle that sits on the shoulder
  swarm:() => both(l('M19 6C17 0 13-3 8-2','#d8f29a',2.2)+o(8,-2,2.2,'#f1ffd0'))+p('M8 47c0-14 5-20 16-20s16 6 16 20z','#6fa06a')+side('M24 27C13 27 8 33 8 47h16z','#cfeeb4')+l('M24 30v17M13 38c7 3 15 3 22 0','#4a7350',1.8)+
    p('M10 21C9 9 15 3 24 3s15 6 14 18c-1 7-7 10-14 10s-13-3-14-10z','#7fb277')+side('M24 3C15 3 9 9 10 21c1 7 7 10 14 10z','#e4f9c8')+p('M15 19c4-5 14-5 18 0 0 6-4 9-9 9s-9-3-9-9z',face)+eyes(16.5,18.8,'#f1ff8a',.95)+
    p('M35 27c0-4 3-6 6-6s6 2 6 6-3 7-6 7-6-3-6-7z','#8a63d8')+side('M41 21v13c-3 0-6-3-6-7s3-6 6-6z','#c9a9ff')+o(41,20,2.6,'#efe4ff'),
  // A dial like a halo behind the head, hands of light, half of the face is a mask
  time:() => o(24,17,20,'#4b4170')+`<circle cx="24" cy="17" r="18.5" fill="none" stroke="#ffd98a" stroke-width="2.4"/>`+Array.from({length:12},(_, i) => turn(i*30,24,17,side('M23.2 0h1.6v3.6h-1.6z','#ffe9b8'))).join('')+
    p('M10 47c0-13 4-19 14-19s14 6 14 19z','#8f7fc9')+side('M24 28c-10 0-14 6-14 19h14z','#e4dbff')+p('M12 30l12 6 12-6-3 11-9 4-9-4z','#ffd98a')+
    p('M14 19C14 10 18 6 24 6s10 4 10 13c0 7-4 11-10 11s-10-4-10-11z',face)+side('M24 6c-6 0-10 4-10 13 0 7 4 11 10 11z','#f6f0ff')+p('M16.5 18l6 2.5v2l-5.5-1.5z','#5b3fae')+p('M31.5 18l-6 2.5v2l5.5-1.5z','#ffe08a')
}

// line: how thick the outline is, in parts of the drawing. The lines inside are thinner.
export function figure(full, box = '-4 -4 56 56', line = 2.5) {
  const old = full.startsWith('scar:'), id = old ? full.slice(5) : full // with its scar
  const c = kinds[id]?.c ?? '#5af4e1', calm = mix(c,'#8288ad',.12)
  const tones = {c:calm,dim:mix(calm,night,.42),deep:mix(calm,night,.8),glow:mix(c,'#ffffff',.72)}
  const half = (name, a, b) => `<linearGradient id="${name}"><stop offset=".5" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/></linearGradient>`
  const parts = id.startsWith('hero') ? (cast[id.slice(5)] ?? cast.hunter)() : shapes[id](tones)
  const inside = `<defs>${half('a',mix(calm,night,.02),mix(calm,night,.27))}${half('b','#a19cc9','#7771a0')}</defs>${outline(parts,line)}${lines(parts,line*.6)}${old ? scar(scars[id]) : ''}`
  // Several of them can be on one page, so the names of their colours must differ.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true">${inside.replace(/(id="|url\(#)([ab])/g,`$1${full.replace(':','-')}-$2`)}</svg>`
}
