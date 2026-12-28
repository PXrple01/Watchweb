import { doors, doorPoint } from './city-doors.js'

const {sin,cos,abs,exp,log,atan2,hypot,PI,max,min}=Math
const unit=.28
const arm=2.14
const back=(yaw,pitch)=>[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)]
const wrap=a=>atan2(sin(a),cos(a))

// The eye, angles and focal length are independent. Using a short fixed
// arm near the ground lets us follow a lane even whilst looking to the side.
function shot(eye,yaw,pitch,fov,bank=0) {
  return [yaw,pitch,...eye,log(arm),log(fov),bank,1]
}
function frame(k) {
  const [yaw,pitch,x,y,z,d,fov,bank,near]=k
  const centre=back(yaw,pitch).map((v,i)=>(k[2+i]-arm*v)*unit)
  return [yaw,pitch,...centre,near,1,unit*exp(d+fov),unit*exp(d),bank]
}
function key(lens) {
  const [yaw,pitch,x,y,z,near,,span,d,bank=0]=lens
  const eye=back(yaw,pitch).map((v,i)=>lens[i+2]/unit+arm*v)
  return [yaw,pitch,...eye,log(d/unit),log(span/d),bank,near]
}
export function cameraPosition(lens) {
  return back(lens[0],lens[1]).map((v,i)=>(lens[i+2]+lens[8]*v)/unit)
}
export function doorway(door,aspect,push=0,yaw=0,pitch=0,zoom=1) {
  const depth=2.24-2.002*push
  const angle=door.angle+yaw
  const eye=doorPoint(door,sin(yaw)*depth,.794-.104*push+pitch*depth,cos(yaw)*depth)
  return frame(shot(eye,angle,pitch-.116*(1-push),max(1.37,1.14/aspect)/zoom))
}

// Each run lines up with a real street or waterway. Heights are measured
// from the quay, not the roofs. The low run at the harbour clears both decks.
function approach(door,aspect,route) {
  const {side,angle,lane}=door
  const wide=max(1.32,1.02/aspect)
  const street=(x,y,z,pan,tilt,roll=0,fov=wide)=>
    shot(doorPoint(door,x*side,y,z),angle+pan*side,tilt,fov,roll*side)
  const finish=key(doorway(door,aspect))
  const end=[
    street(1.49,.87,lane+.19,.639,-.055,-.106),
    street(.49,.806,2.18,.207,-.093,-.032),
    finish
  ]
  // Cut between the loading cranes, then weave through the moored ships.
  if(route===2 && door===doors.onepiece) {
    return [
      street(26,12.9,1.9,1.59,.78,.15),
      street(22,5.17,1.91,1.62,.68,-.18),
      street(20.3,2.1,1.89,1.66,.28,.14),
      street(17.6,1.27,1.9,1.69,.13,.06),
      street(15.1,.71,2.23,1.84,.008,-.18),
      street(11,.49,3.54,1.68,-.044,.144),
      street(8.71,.56,3.95,1.48,-.069,-.143),
      street(6.51,.84,3.87,1.28,-.076,.22),
      street(4.66,.86,3.26,1.03,-.12,.19),
      street(3.12,.77,2.25,1.18,-.087,-.148),
      ...end
    ]
  }
  // Bank along the beach, then under the western span of the bridge.
  if(route===1 && door===doors.onepiece) {
    return [
      street(-21,12.4,11.9,-1.08,.79,.19),
      street(-16,4.2,9.3,-1.43,.53,-.17),
      street(-10.2,1.62,8.4,-1.27,.18,-.21),
      street(-5.41,.63,7.53,-.91,.042,.17),
      street(-4.12,.32,5.79,-.08,-.02,.18),
      street(-4.9,.49,4.32,-.19,-.12,-.14),
      street(-4.3,1.12,3,-.99,.07,-.217),
      street(-2.84,.9,2.25,-1.12,-.022,.109),
      street(-1.43,.768,1.96,-.666,-.062,.164),
      street(-.35,.846,2.18,-.16,-.1,.04),finish
    ]
  }
  if (route===1) {
    // Come down the other end of the same avenue, banking at each light.
    const level=door===doors.monster ? 2.71 : door===doors.aoashi ? 2.87 :
      door===doors.ippo || door===doors.shangrila ? 1.275 : .84
    return [
      street(-15,14.3,lane-4,-1.69,.99,-.21),
      street(-12.9,7.44,lane-1.1,-1.73,.86,-.137),
      street(-11.49,4.26,lane,-1.56,.74,.168),
      street(-10.04,level+(door===doors.pickmeup ? .21 : .76),lane+.16,-1.48,.37,.09),
      street(-8.39,level+.05,lane-.146,-1.71,.045,-.22),
      street(-6.65,level-.09,lane+.09,-1.62,-.13,.14),
      street(-4.77,level+.27,lane+.18,-1.33,.061,.16),
      street(-3.29,level+.04,lane-.14,-1.06,.04,-.16),
      street(-2.39,door===doors.monster ? 2.71 : 1.31,lane+(door===doors.monster ? .53 : 0),-.88,.18,-.171),
      street(-1.36,.82,door===doors.naruto ? 1.6 : 2.21,-.57,-.03,.092),
      street(-.39,.8,2.18,-.18,-.1,.048),finish
    ]
  }
  if (route===2) {
    // Descend past the roofs into a cross street and hook onto the last block.
    const high=door===doors.monster ? 2.71 : door===doors.bluelock ? .61 : .91
    const dive=door===doors.overgeared ? 6.4 : door===doors.bluelock ? 1.14 : 3.98
    const cross=door.berth ? 2.5 : door===doors.naruto ? 4.77 : door===doors.bluelock ? 2.86 : Math.abs(door.x-Math.round((door.x+side*4)/8)*8)
    return [
      street(cross-5.8,16.9,lane+10,-.27,.99,.19),
      street(cross-1.46,10.96,lane+7.82,-.23,1.05,-.21),
      street(cross,6.54,lane+6,.02,.98,-.19),
      street(cross,dive,lane+4.4,.1,.76,.054),
      street(cross,high+(door===doors.bluelock ? .21 : door===doors.naruto ? .55 : 1.68),lane+2.42,.405,.53,.233),
      street(cross,high+.19,lane+.43,1.163,.09,.173),
      street(cross-.67,high,lane-.16,1.364,-.07,-.19),
      street(2.51,high+.11,lane+.038,1,.112,-.157),
      ...end
    ]
  }
  if (door===doors.onepiece) {
    return [
      street(11.8,14.4,17.4,.74,.92,.16,wide*1.14),
      street(6.7,5.1,13.2,.53,.56,.236),
      street(4.99,2.64,10.38,.04,.39,.115),
      street(4.16,1.23,8.48,-.26,.24,-.151),
      street(5.45,.42,7.37,.045,.089,-.23),
      street(5.36,.27,6.12,.32,-.019,-.144),
      street(4.58,.338,4.47,.54,-.068,-.054),
      street(4.27,.63,2.7,.94,-.106,-.193),
      street(2.75,.92,2.34,1.13,-.073,-.074),
      street(1.05,.834,1.88,.524,-.05,.176),
      street(.35,.823,2.17,.155,-.1,.048),finish
    ]
  }
  if (door===doors.monster) {
    // Drop to the express line, skim its roof then bank behind the station.
    return [
      street(15.8,13.7,8,.95,.89,.21),
      street(13.13,5.93,3.8,1.36,.46,.165),
      street(10.21,3.26,2.94,1.58,.23,.05),
      street(8.29,2.38,3.41,1.62,.02,-.147),
      street(6.71,2.36,3.48,1.38,-.094,-.135),
      street(5.27,2.91,2.95,1.316,.15,.062),
      street(3.28,2.61,2.26,1.109,.256,-.11),
      street(2.36,1.78,1.65,.87,.084,-.174),
      ...end
    ]
  }
  if (door===doors.bluelock) {
    return [
      street(14,11,7,1.19,.89,-.21),
      street(11,5,lane+.63,1.33,.64,-.182),
      street(8,1.33,lane+.72,1.68,.19,.076),
      street(6.26,.65,lane+.14,1.59,.01,.183),
      street(5.02,.52,lane+.56,1.32,-.064,-.09),
      street(3.15,.59,lane+.24,.957,-.12,-.221),
      ...end
    ]
  }
  if (door===doors.aoashi) {
    return [
      street(14,11,7,1.19,.85,.153),
      street(11,4,lane+3.1,1.07,.62,-.09),
      street(8,1.18,lane+2.42,1.22,.21,-.19),
      street(6,.52,lane+1.81,1.37,.067,-.036),
      street(4.77,.57,lane+1.96,1.13,-.132,.144),
      street(3.15,1.027,lane+.94,.91,-.037,-.194),
      ...end
    ]
  }
  // Alternate which side of the boulevard we enter. Level out early
  // enough to pass below the overhead signs before the last turn.
  const bend=door===doors.naruto || door===doors.ippo || door===doors.shadow ? 1 : -1
  const run=(x,y,sway,pan,tilt,roll)=>street(x,y,lane+sway*bend,pan,tilt,roll*bend)
  const east=door===doors.shadow || door===doors.shangrila
  return [
    street(east ? 12.84 : 15.2,15,lane+5.4,1.01,.92,.2,wide*1.17),
    run(12.4,7.3,.47,1.46,.86,.21),
    run(10.85,3.04,.21,1.61,.62,.135),
    run(9.33,1.36,-.23,1.54,.18,-.087),
    run(7.46,.89,.04,1.44,.024,-.174),
    run(5.73,1.079,.246,1.49,-.103,.087),
    run(4.47,.786,-.136,1.336,-.031,.15),
    street(3,.972,lane+.013,1.07,-.044,-.19),
    ...end
  ]
}

// A clamped uniform cubic spline keeps speed and acceleration continuous
// through the bends. The control points are handles, not individual stops.
function spline(knots,u) {
  const i=min(knots.length-4,Math.floor(u)), t=u-i, s=1-t
  const a=s*s*s/6, b=(4-6*t*t+3*t*t*t)/6, d=t*t*t/6, c=1-a-b-d
  return knots[i].map((v,j)=>v*a+b*knots[i+1][j]+c*knots[i+2][j]+d*knots[i+3][j])
}
function speedWeight(a,b) {
  const pa=cameraPosition(frame(a)), pb=cameraPosition(frame(b))
  const altitude=(pa[1]+pb[1])*.5
  const height=max(2.35,.86*altitude)*(1+min(.77,max(0,altitude-3)*.089))
  return hypot(...pa.map((v,i)=>(v-pb[i])/height),1.04*(a[0]-b[0]),.95*(a[1]-b[1]),.46*(a[6]-b[6]),.68*(a[7]-b[7]))
}
export function flight(start,goal,from,to,aspect,variant=0,departure=0) {
  const route=to ? approach(to,aspect,variant) : []
  // A low or reversed orbit needs room to turn above the radio mast.
  if(!from && to && (start[1]<.32 || abs(wrap(start[0]))>1.74)) {
    const next=route[0]
    route.unshift(shot([next[2]*.58,26,next[4]*.58],start[0]+wrap(next[0]-start[0])*.65,.97,1.56))
  }
  if(from) {
    const exit=approach(from,aspect,departure).reverse().slice(1)
    route.unshift(...exit)
  }
  if(from && to) {
    const mid=approach(from,aspect,departure).length-1
    const a=route[mid-1], b=route[mid]
    route.splice(mid,0,shot([(a[2]+b[2])/2,24,(a[4]+b[4])/2],a[0]+wrap(b[0]-a[0])*.5,.92,1.5))
  }
  if(to) route.pop()
  const first=key(start), last=key(goal)
  const knots=[first,first,first,...route,last,last,last]
  for(let i=1;i<knots.length;i++) {
    const previous=knots[i-1][0]
    knots[i][0]=previous+wrap(knots[i][0]-previous)
  }
  const span=knots.length-3, n=span*32, cumulative=new Float64Array(n+1)
  let prev=first
  for(let i=1;i<=n;i++) {
    const next=spline(knots,i/32)
    cumulative[i]=cumulative[i-1]+speedWeight(prev,next)
    prev=next
  }
  // Ramp up just once, coast at a steady optical speed, brake at the door.
  const ramp=.134
  const ease=t=>t<ramp ? (t-ramp/PI*sin(PI*t/ramp))*.5 : t-ramp*.5
  const duration=from && to ? 6690 : to ? 4580 : 3270
  return {duration,sample(t) {
    if(t<=0) return start
    if(t>=1) return goal
    const at=(t>.5 ? 1-ramp-ease(1-t) : ease(t))*cumulative[n]/(1-ramp)
    let l=0,r=n
    while(r-l>1) {
      const m=(l+r)>>1
      if(cumulative[m]<at) l=m
      else r=m
    }
    const f=(at-cumulative[l])/(cumulative[r]-cumulative[l] || 1)
    const lens=frame(spline(knots,(l+f)/32))
    // Breathe out to a wider lens through the fast middle of the run.
    const rush=sin(PI*t)**2
    lens[7]*=1+.149*rush
    lens[10]=rush
    return lens
  }}
}
