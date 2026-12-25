// The shape of the capsule machine. Behind its round glass turns a film reel, and the six holes
// of the reel carry the capsules. The one that comes to the bottom falls through the shaft into
// the dish. The machine stands on y=0 and looks along z. It is built with the tools of the
// objects, see props/library.js.
const {PI,sin,cos} = Math
const [shell,gold,,lacquer,black,,,,dark,,,ivory,steel] = Array.from({length:13},(_,i) => i), chrome = 20, stripe = 23

// Where everything is. machine.js needs the same places to move it.
export const reel = {y:1.66,z:.19,far:.34,hole:.168,ball:.142}
export const knob = {x:.385,y:.7}
export const slot = {x:-.385,y:.76,z:.45}
export const dish = {y:.345,z:.6}
// The opening in the front: a window above, a mouth below, with a round top
export const mouth = {half:.185,low:.2,high:.93}

const sides = [-1,1]
const around = (n, fn) => Array.from({length:n},(_,i) => fn(i*2*PI/n,i))
// The hole of a cassette hub: a circle with six teeth
export const hub = r => around(6,a => [[-.42,1],[-.21,1.02],[0,1.02],[.21,1.02],[.42,1],[.44,.7],[.6,.7]].map(([turn,far]) => [r*far*sin(a+turn),r*far*cos(a+turn)])).flat()

export function machine({solid,flat,lathe,plate,loft,tri,prism,move}) {
  const level = y => ([x,z],t) => [x,y+t,z], stud = (x, y, z, r, finish) => lathe([x,y,z],'z',[[0,r],[r*.45,r*.8],[r*.6,0]],finish,12)
  for (const x of sides) for (const z of sides) lathe([x*.47,0,z*.29],'y',[[0,.085],[.04,.095],[.06,.09]],black,16)
  solid(flat(.655,.47,.16),.07,.035,black,level(.125))
  solid(flat(.622,.434,.15),.013,.007,chrome,level(.204))
  solid(flat(.6,.41,.14),.405,.06,shell,level(.615))

  // The drum, like a can for a film. Three stripes run around it.
  const drum = [0,reel.y,0]
  lathe(drum,'z',[[-.34,.63],[-.33,.675],[-.3,.705],[-.25,.72],[-.25,.72],[.25,.72],[.25,.72],[.3,.715],[.34,.7]],shell,72)
  for (const i of [0,1,2]) lathe(drum,'z',[[-.17+i*.115,.72],[-.165+i*.115,.727],[-.1+i*.115,.727],[-.095+i*.115,.72]],stripe+i,72)
  lathe(drum,'z',[[.33,.7],[.375,.7],[.39,.695],[.4,.68],[.4,.68],[.4,.635],[.4,.635],[.385,.615],[.36,.605]],chrome,80)
  lathe(drum,'z',[[.37,.606],[.02,.6],[.02,.6],[.02,0]],dark,64)
  around(12,a => stud(.657*sin(a+PI/12),reel.y+.657*cos(a+PI/12),.402,.0135,black))

  // The way out: walls behind the opening and a frame around it
  const {half,low,high} = mouth, round = half
  const arch = (w, y0, y1) => [[-w,y0],[w,y0],...Array.from({length:17},(_,i) => [w*cos(i*PI/16),y1-round+w*sin(i*PI/16)])]
  const ring = (w, y0, y1, z) => arch(w,y0,y1).map(([x,y]) => [x,y,z])
  loft([ring(half,low,high,.42),ring(half,low,high,.02)],dark)
  const back = ring(half,low,high,.02)
  back.forEach((p,i) => tri([0,.5,.02],p,back[(i+1)%back.length],dark))
  loft([ring(half+.056,low-.02,high,.405),ring(half+.056,low-.02,high,.414),ring(half+.04,low-.02,high,.416)],black)
  loft([ring(half+.045,low-.02,high,.405),ring(half+.045,low-.02,high,.428),ring(half+.032,low-.01,high,.44),ring(half+.012,low,high,.44),ring(half-.004,low+.004,high,.425),ring(half-.004,low+.004,high,.36)],chrome)
  // A bar divides it: above it is glass, below it the capsule rolls out.
  lathe([0,.53,.4],'x',[[-half,.017],[half,.017]],chrome,12)
  // The dish
  lathe([0,.165,.47],'y',[[0,0],[0,.2],[.012,.245],[.05,.272],[.1,.28],[.1,.28],[.112,.276],[.112,.262],[.06,.25],[.035,.21],[.03,.0]],lacquer,48)

  // The slot for the token
  plate(slot.x,slot.y-.03,.411,.208,.348,.012,.058,black)
  plate(slot.x,slot.y-.03,.417,.19,.33,.035,.05,chrome)
  plate(slot.x,slot.y,.4335,.032,.19,.005,.013,dark)
  for (const y of sides) stud(slot.x,slot.y-.03+y*.135,.434,.014,steel)
  // What the crank turns on
  lathe([knob.x,knob.y,0],'z',[[.4,.18],[.415,.18],[.418,.176],[.418,.16]],black,44)
  lathe([knob.x,knob.y,0],'z',[[.4,.17],[.425,.17],[.437,.158],[.437,.158],[.437,.13],[.437,.13],[.45,.118],[.462,.11],[.462,.11],[.462,0]],chrome,44)

  // The sign on top
  for (const x of sides) lathe([x*.3,0,0],'y',[[2.33,.04],[2.36,.026],[2.45,.026]],chrome,18)
  plate(0,2.53,0,1.06,.25,.1,.085,chrome)
  plate(0,2.53,.012,1.02,.21,.1,.068,shell)

  move(1)
  // The reel. Every hole sits in its own sixth of the disc.
  const {far,hole,z} = reel, inner = .1, outer = .562, front = z+.012, behind = z-.018
  around(6,turn => {
    const at = ([x,y], depth) => [x*cos(turn)-y*sin(turn),reel.y+x*sin(turn)+y*cos(turn),depth]
    const corners = [[-PI/6,inner],[-PI/6,outer],[PI/6,outer],[PI/6,inner]].map(([a,r]) => Math.atan2(r*sin(a),r*cos(a)-far))
    const angles = [...around(44,a => a > PI ? a-2*PI : a),...corners].sort((a,b) => a-b)
    // From the middle of the hole to the edge of its sixth
    const reach = b => {
      const dx = sin(b), dy = cos(b), found = []
      for (const s of sides) {
        // x*cos(30°) = s*y*sin(30°)
        const t = (s*far*sin(PI/6))/(dx*cos(PI/6)-s*dy*sin(PI/6))
        if (t > 1e-6 && far+t*dy > 0) found.push(t)
      }
      for (const [r,sign] of [[outer,1],[inner,-1]]) {
        const middle = far*dy, rest = middle*middle-far*far+r*r
        if (rest < 0) continue
        const t = -middle+sign*Math.sqrt(rest)
        if (t > 1e-6) found.push(t)
      }
      return Math.min(...found)
    }
    const edge = angles.map(b => { const t = reach(b); return [t*sin(b),far+t*cos(b)] }), rim = angles.map(b => [hole*sin(b),far+hole*cos(b)])
    loft([edge.map(p => at(p,front)),rim.map(p => at(p,front)),rim.map(p => at(p,behind))],ivory)
    const [cx,cy] = at([0,far],0)
    lathe([cx,cy,0],'z',[[behind,hole+.012],[behind+.02,hole-.002],[front+.006,hole-.002],[front+.014,hole+.007],[front,hole+.02]],chrome,32)
    const [hx,hy] = at([.185*sin(PI/6),.185*cos(PI/6)],0)
    stud(hx,hy,front,.017,dark)
  })
  lathe(drum,'z',[[behind,.55],[behind,.575],[behind+.01,.58],[front+.008,.58],[front+.018,.572],[front+.014,.555],[front,.548]],chrome,72)
  lathe(drum,'z',[[front-.01,.118],[front+.02,.118],[front+.034,.108],[front+.034,.108],[front+.034,0]],chrome,44)
  prism(hub(.066).map(([x,y]) => [x,y+reel.y]),front+.03,front+.0355,.001,dark)

  move(2)
  // The grip of the crank
  plate(knob.x,knob.y,.51,.31,.1,.1,.048,lacquer)
  lathe([knob.x,knob.y,0],'z',[[.45,.074],[.565,.074],[.572,.068],[.576,.054],[.576,.054],[.576,0]],lacquer,30)
  lathe([knob.x,knob.y,0],'z',[[.574,.036],[.582,.033],[.588,.02],[.589,0]],chrome,20)
}

// A capsule with the radius 1. Part 1 is the milky half, part 2 the coloured one.
export const capsule = fine => ({skin,lathe,move}) => {
  const n = fine ? 56 : 24, rows = fine ? 11 : 6
  const half = (sign, r) => Array.from({length:rows+1},(_,i) => around(n,a => {
    const b = i/rows*PI/2
    return [r*sin(b)*cos(a),sign*r*cos(b),r*sin(b)*sin(a)]
  }))
  for (const sign of [1,-1]) {
    move(sign > 0 ? 1 : 2)
    // The order of the rows makes both halves look outside.
    skin(sign > 0 ? half(1,1).reverse() : half(-1,1),ivory)
    // The seam: one half grips around the other.
    lathe([0,0,0],'y',sign > 0 ? [[.0,.97],[.0,1.03],[.0,1.03],[.045,1.03],[.055,1.02],[.06,.995]] : [[-.09,.99],[-.085,1.035],[-.075,1.045],[.0,1.045],[.0,1.045],[.0,.97]],ivory,n)
  }
}

// The token of a day, as thick as a real coin
export function token({lathe,prism,move}) {
  move(0)
  const face = [[.05,0],[.05,.74],[.05,.74],[.05,.78],[.075,.8],[.08,.84],[.08,.94],[.075,.98],[.06,1]]
  lathe([0,0,0],'z',[...face.map(([t,r]) => [-t,r]),...face.reverse()],gold,48)
  for (const side of [1,-1]) prism(hub(.44),side*.049,side*.053,.004,dark)
}

// The pane in front of the reel
export function glass({turn}) {
  turn([0,reel.y,0],'z',[[.385,.612],[.385,0]],shell,64)
}
