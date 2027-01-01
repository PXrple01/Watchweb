// The stone of the field: how its surface looks from close by, and the sign of each place. The slabs themselves are made in slabs.mjs.
const TAU = Math.PI*2, mix = (a, b, k) => a+(b-a)*k, clamp = v => Math.max(0,Math.min(1,v)), soft = (a, b, v) => { const t = clamp((v-a)/(b-a)); return t*t*(3-2*t) }
const byte = v => Math.round(clamp(v)*255)

// --- The stone: a square that fits together at all sides ---------------------------------------------
// rg: how the surface leans · a: a bit brighter or darker
export const STONE = 768
export function stone() {
  const n = STONE, out = Buffer.alloc(n*n*4)
  let seed = 11
  const chance = () => (seed = seed*16807%2147483647)/2147483647
  const near = v => v-Math.round(v)
  // Somebody has hit it with a chisel: many small flat places, each leans another way, with soft ridges between them
  const flats = Array.from({length:64},(_, i) => [(i%8+.15+chance()*.7)/8,(Math.floor(i/8)+.15+chance()*.7)/8,(chance()-.5)*2,(chance()-.5)*2])
  const spots = Array.from({length:14},() => [chance(),chance(),.09+chance()*.13,chance()<.5 ? -1 : 1])
  for (let y = 0; y<n; y++) for (let x = 0; x<n; x++) {
    const u = x/n, v = y/n, o = (y*n+x)*4
    let all = 0, a = 0, b = 0, tone = 0
    for (const f of flats) { const p = near(u-f[0]), q = near(v-f[1]), d = p*p+q*q; if (d>.05) continue; const w = Math.exp(-d*620); all += w; a += w*f[2]; b += w*f[3] }
    for (const s of spots) { const p = near(u-s[0]), q = near(v-s[1]); tone += Math.exp(-(p*p+q*q)/(s[2]*s[2]))*s[3] }
    out[o] = byte(.5+a/all*.16); out[o+1] = byte(.5+b/all*.16); out[o+2] = 0; out[o+3] = byte(.5+tone*.28)
  }
  return out
}

// --- The signs: how far a point is inside what is carved, below 0 is outside. slabs.mjs cuts them into the stone ---
const ring = (r, w) => (x, y) => w-Math.abs(Math.hypot(x,y)-r)
const line = (ax, ay, bx, by, w, end = w) => (x, y) => { const dx = bx-ax, dy = by-ay, t = clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)); return mix(w,end,t)-Math.hypot(x-ax-dx*t,y-ay-dy*t) }
const shape = points => (x, y) => {
  let inside = false, d = 9
  for (let i = 0, j = points.length-1; i<points.length; j = i++) {
    const [ax,ay] = points[i], [bx,by] = points[j], dx = bx-ax, dy = by-ay, t = clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))
    d = Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t))
    if (ay>y!==by>y && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside = !inside
  }
  return inside ? d : -d
}
const around = (n, make, turn = 0) => Array.from({length:n},(_, i) => make(i*TAU/n+turn,i))
const at = (a, r) => [Math.sin(a)*r,-Math.cos(a)*r]
const star = (n, r, inner, turn = 0) => shape(around(n*2,(a, i) => at(a,i%2 ? inner : r),turn))
const drop = (a, from, to, w) => { const [x,y] = at(a,from), [u,v] = at(a,to), s = [Math.cos(a)*w,Math.sin(a)*w], m = mix(from,to,.42), [p,q] = at(a,m); return shape([[x,y],[p+s[0],q+s[1]],[u,v],[p-s[0],q-s[1]]]) } // a cut with four sides, as a carving knife makes it
const frame = [ring(1,.011),ring(.9,.007)]
export const signs = {
  dusk:[...frame,...around(32,a => drop(a,.925,.975,.012),TAU/64),star(4,.82,.17),...around(4,a => drop(a,.24,.54,.055),TAU/8)], // a compass
  frost:[...frame,...around(24,a => drop(a,.93,.97,.02),TAU/48),...around(6,a => line(...at(a,.05),...at(a,.8),.02,.012)), // a flake
    ...[.34,.5,.66].flatMap((r, i) => around(6,a => a).flatMap(a => [-1,1].map(s => { const [x,y] = at(a,r), [u,v] = at(a+s*.84,.2-.04*i); return line(x,y,x+u,y+v,.016,.008) })))],
  moss:[...frame,...around(28,(a, i) => drop(a+(i%2 ? .05 : -.05),.925,.975,.014)), // a leaf
    ...[-1,1].flatMap(s => Array.from({length:6},(_, i) => { const y = -.58+i*.2, wide = .4*Math.cos(Math.max(-1.5,Math.min(1.5,(y+.1)*1.75))), up = wide*.62; return shape([[s*.025,y+.02],[s*(wide*.55),y-up*.55-.01],[s*wide,y-up],[s*wide*.9,y-up*.55+.05],[s*wide*.45,y+.075],[s*.025,y+.15]]) })),line(0,.5,0,.74,.02,.012)],
  ember:[...frame,...around(24,a => drop(a,.925,.975,.018),TAU/48), // a flame in a sun
    ...around(12,(a, i) => drop(a,.5,i%2 ? .74 : .84,.06)),ring(.43,.014),shape([[0,-.34],[.07,-.2],[.17,-.07],[.19,.07],[.12,.2],[0,.26],[-.12,.2],[-.19,.07],[-.14,-.02],[-.07,.03],[-.05,-.12]])],
  reef:[...frame,...around(20,a => drop(a,.93,.97,.016),TAU/40),ring(.25,.014),line(-.1,-.07,.13,-.1,.016,.01),line(-.14,.05,.15,.02,.016,.01), // a planet and its way
    (x, y) => { const p = x*.94-y*.34, q = x*.34+y*.94, e = Math.hypot(p,q*2.6); return Math.hypot(x,y)<.285 ? -.1 : .016-Math.abs(e-.8)/Math.max(1,Math.hypot(p,q*6.76)/Math.max(.01,e)) },
    (x, y) => .052-Math.hypot(x-.6,y+.16)]
}
