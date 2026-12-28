import { streetLife } from './city-life.js'
import { venues, signRect, pictureHouse, waterfront } from './city-venues.js'
import { streets } from './city-streets.js'
import { shore } from './city-shore.js'
import { coast } from './city-coast.js'
import { doors, entrance } from './city-doors.js'
import { model, tau } from './city-mesh.js'

const {sin,cos,PI} = Math
const ink = '26324a', slate = '425678', stone = 'c4b8a0', ivory = 'fff1cd', red = 'dc4433', gold = 'ffb739'
const wood = '^995336', beam = '^633d35', glass = '*376789', ice = '*86c9ce', leaf = '&578f48', sea = '~159fbd'

// All addresses belong to a single connected model. Aim above the roofs on arrival.
const site = (x,z,y,yaw,size=1,pitch=.45)=>({x,z,y,yaw,size,pitch})
export const districts = {
  onepiece:site(-3.59,8.34,1.97,-.82,1,.35),
  naruto:site(-12.26,-12,1.85,.13,.56,.63),
  bleach:site(-20,-12,2.19,-.32,.63,.54),
  ippo:site(-12,4,2.57,.29,.88,.51),
  monster:site(-20,-4,2.47,-.62,1,.48),
  fmab:site(-3.74,4,2.56,.42,.85,.44),
  shangrila:site(20.25,-12,2.57,.68,1,.54),
  aoashi:site(-20,12,.98,.44,1,.58),
  shadow:site(12,-12,3.02,.37,1,.67),
  bluelock:site(20,-4,2.36,.72,1,.79),
  pickmeup:site(-4,-12,6.12,2.78,1,.34),
  overgeared:site(20,4,2.43,.45,1,.43),
  custom:site(4,4,2,.5)
}

for (const [kind,door] of Object.entries(doors)) districts[kind].door=door

// One unit is about one storey. Buildings and little streets are laid out by hand.
// The same seed always puts the same tree in front of the same house.
export function cityModel(plan=venues([],districts)) {
  const geometry = model(381)
  const {random,at,moving,face,block:b,tower:c,sphere:orb,rod,finish} = geometry
  const pick = arr=>arr[Math.floor(random()*arr.length)]
  const signs = [-1,1]
  function circle(n,r,y,draw,shift=0) {
    for (let i=0;i<n;i++) {
      const a = i*tau/n+shift
      at(r*sin(a),y,r*cos(a),a,()=>draw(i,a))
    }
  }
  function hill(x,z,r,h,grass='83b74e',rock='b87a50',y=0) {
    c(x,y,z,r,h*.78,rock,r*.86,12)
    c(x,y+h*.78,z,r*.86,h*.22,grass,r*.77,12)
    circleRock()
    function circleRock() {
      for (let i=0;i<13;i++) {
        const a = tau*i/13, size = r*(.1+random()*.11)
        c(x+r*.86*cos(a),y,z+r*.86*sin(a),size,h*(.15+random()*.59),pick([rock,'97664a','d09765']),size*.78,6)
      }
    }
  }
  function tree(x,y,z,s=1,type='oak') {
    at(x,y,z,random()*tau,()=>{
      c(0,0,0,.08,.82,beam,.05,5)
      if (type==='pine') {
        for (let i=0;i<3;i++) c(0,.27+i*.32,0,.47-i*.076,.75,['195351','246b55','419454'][i],0,7)
      } else if (type==='palm') {
        rod([0,.42,0],[.15,1.48,0],.09,wood,.063)
        at(.15,1.48,0,0,()=>circle(8,0,0,i=>{
          const h = i%2 ? .18 : .35, length = .75+.27*random()
          const a = [0,0,0], d = [0,h-.44,length], l = [-.21,h,length*.48], r = [.21,h,length*.48]
          const top = [0,h+.075,length*.48]
          const tone = pick(['388848','89bd32','50a943'])
          for (const [u,v] of [[a,l],[l,d],[d,r],[r,a]]) face(tone,[u,v,top],[0,-1,0])
        }))
      } else {
        const palette = type==='pink' ? ['fa91a1','ffbcc5','ffd2ca'] : type==='autumn' ? ['d6532c','f18926','ffbc30'] : ['247650','55a03d','96c83f']
        orb(0,.91,0,.52,'&'+palette[1],.62,.52,6)
        orb(.3,.81,.11,.34,'&'+palette[0],.34,.34,5)
        orb(-.22,1.18,.08,.35,'&'+palette[2],.35,.35,5)
      }
    },s)
  }
  // Roadside cherries pass right by the lens. Forked branches carry loose
  // sprays of petals along the silhouette, smaller near the tips.
  function cherry(x,y,z) {
    at(x,y,z,random()*tau,()=>{
      rod([0,0,0],[.037,.61,0],.075,beam,.045,10)
      for(let i=0;i<8;i++) {
        const a=i*2.39, r=i===7 ? .04 : .27+.074*sin(4*i)
        const h=i===7 ? 1.26 : .78+.058*i
        const base=[r*sin(a),h,r*cos(a)]
        rod([.037,.36+i*.038,0],base,.034,beam,.013,6)
        orb(...base,.258,'&e47f92',.206,.246,7)
        for(let j=0;j<4;j++) {
          const u=base[0]+.141*cos(j*1.57+i), v=base[2]+.143*sin(j*1.57+i)
          const b=h+.066+.08*cos(i*4+j*3)
          orb(u,b,v,.147,j%2?'&ffbcc5':'&ffdae1',.132,.15,5)
          for(let k=0;k<8;k++) {
            const angle=k*2.396+i
            const px=u+.146*sin(angle), py=b+.056+.074*cos(3.12*k+i), pz=v+.144*cos(angle)
            const d=.03+.017*sin(17*k+2*i)
            face(k%3?'fff0ec':'ff8ea2',[[px-d,py,pz],[px,py+d,pz-d],[px+d,py,pz],[px,py-d,pz+d]])
          }
        }
      }
    },.89)
  }
  function garden(x,y,z,r,s=.65,type='oak') {
    for (let i=0;i<6;i++) {
      const a = tau*i/6
      tree(x+sin(a)*r,y,z+cos(a)*r,s*(random()*.55+.68),type)
    }
  }
  function lamp(x,y,z,s=1) {
    c(x,y,z,.045,.85*s,ink,.028,6)
    c(x,y+.8*s,z,.09,.19,'*ffcc61',.11,6)
    c(x,y+.8*s+.19,z,.16,.12,ink,.02,6)
  }
  function flag(x,y,z,h,colour=red) {
    c(x,y,z,.023,h,wood,.022,6)
    orb(x,y+h,z,.046,gold)
    face(colour,[[x,y+h-.035,z],[x+.56,y+h-.11,z+.06],[x,y+h-.31,z]])
  }
  function windows(w,h,d,rows,cols,colour=glass) {
    for (const side of signs) {
      for (let j=0;j<rows;j++) {
        const y = h*(j+.45)/rows
        for (let i=0;i<cols;i++) {
          const x = w*((i+.5)/cols-.5)
          const light = pick([colour,colour,colour,'31465e'])
          b(x,y,side*d/2,w*.46/cols,h*.37/rows,.035,light)
        }
        for (let i=0;i<2;i++) b(w/2*side,y,d*(i-.5)*.49,.035,h*.37/rows,d*.22,colour)
      }
    }
  }
  function house(x,y,z,s,colour,roof,angle=0,floors=2) {
    at(x,y,z,angle,()=>{
      const h = floors*.57
      b(0,0,0,1.36,h,1.12,'!'+colour)
      windows(1.36,h,1.12,floors,3)
      b(0,0,.57,.27,.46,.05,beam)
      b(0,.43,.62,.36,.055,.18,roof)
      b(0,h,0,1.59,.08,1.36,beam)
      b(0,h+.078,0,1.6,.47,1.39,'%'+roof,1.12,.025)
      b(0,h+.52,0,1.21,.078,.1,roof)
      b(-.47,h+.18,-.21,.18,.51,.21,ivory)
      b(-.47,h+.68,-.21,.22,.07,.25,beam)
      if (floors>1) b(0,.55,0,1.4,.053,1.16,wood)
    },s)
  }
  function steps(x,y,z,w,h,d,n,colour=stone,angle=0) {
    at(x,y,z,angle,()=>{
      for(let i=0;i<n;i++) b(0,0,d*(1-(i+.5)/n),w,h*(i+1)/n,d/n,colour)
    })
  }
  function street(x,y,z,w,d,colour='687180') {
    b(x,y,z,w,.03,d,colour)
    for (let i=.45;i<w-.15;i+=.75) b(x-w/2+i,y+.031,z,.36,.01,.04,ivory)
    for (const side of signs) b(x,y+.024,z+(d/2-.06)*side,w,.03,.095,stone)
  }
  function tram(x,y,z,colour=red,n=2) {
    for (let j=0;j<n;j++) at(x+j*1.35,y,z,0,()=>{
      b(0,0,0,1.27,.14,.48,ink)
      b(0,.11,0,1.29,.21,.52,colour)
      b(0,.32,0,1.29,.23,.51,ivory)
      for (const side of signs) {
        b(.645*side,.35,0,.024,.15,.37,glass)
        for(let i=-2;i<=2;i++) b(i*.25,.342,side*.26,.19,.16,.026,glass)
      }
      b(0,.55,0,1.32,.1,.56,ivory,1.28,.45)
      b(0,.65,0,.46,.065,.33,slate)
    })
  }
  function gulls(x,y,z) {
    moving(t=>[x+.45*sin(t*.4),y+.2*cos(t*.85),z+.41*cos(t*.4),.15*sin(t*.6),.2*sin(t*.8)],()=>{
      for(const [a,d,h] of [[0,0,0],[.73,-.62,.36],[-.37,-1,.58]]) for(const j of signs) {
        rod([a,h,d],[a+.16*j,h+.105,d],.037,ivory,.027,4)
        rod([a+.16*j,h+.105,d],[a+.33*j,h+.089,d-.06],.027,ivory,0,4)
      }
    })
  }
  function boat(x,z,scale,angle,colour) {
    moving(t=>[x,-.334+.04*sin(t*1.4+x),z+.08*sin(t*.6),angle,.035*sin(t*1.4)],()=>at(0,0,0,0,()=>{
      c(0,0,0,.54,.25,beam,.74,10)
      c(0,.24,0,.76,.14,colour,.79,10)
      c(0,.38,0,.79,.07,ivory,.8,10)
      b(0,.4,0,1.29,.15,.84,wood)
      c(0,.55,0,.04,2,wood,.035,8)
      for(const [i,y,w,h] of [[0,.78,1.33,.79],[1,1.67,1.03,.47]]) {
        rod([-w*.58,y+h,0],[w*.58,y+h,0],.034,beam)
        for (let j=0;j<6;j++) {
          const row = k=>[w*(.56-k*.012),y+k*h/6,.27*sin(PI*k/6)]
          const [l,a,u] = row(j), [m,f,v] = row(j+1)
          face(j===4 && !i ? colour : ivory,[[-l,a,u],[l,a,u],[m,f,v],[-m,f,v]])
        }
      }
      flag(0,2.1,0,.48,colour)
    },scale))
  }
  function lighthouse(x,y,z,s=1) {
    at(x,y,z,0,()=>{
      c(0,0,0,.75,.32,'!'+stone,.68,32)
      for(let i=0;i<5;i++) {
        c(0,.32+i*.62,0,.62-i*.044,.62,'!'+(i%2 ? red : ivory),.576-i*.044,36)
        c(0,.32+i*.62,0,.63-i*.044,.034,'=d9cdb5',.63-i*.044,36)
        if (!(i%2)) b(0,.48+i*.62,.59-i*.044,.18,.28,.05,glass)
      }
      c(0,3.4,0,.42,.18,ink,.69,16)
      c(0,3.58,0,.66,.07,red,.66,16)
      c(0,3.65,0,.38,.6,'*ffcf52',.38,12)
      circle(8,.4,3.65,()=>b(0,0,0,.045,.61,.045,ink))
      circle(16,.63,3.65,()=>{ b(0,0,0,.03,.29,.03,ink); b(0,.27,0,.26,.03,.03,ink) })
      c(0,4.24,0,.55,.44,red,.065,16)
      orb(0,4.7,0,.095,gold)
    },s)
  }
  function drum(x,y,z,r,h,wall,cap) {
    c(x,y,z,r,h,wall,r,16)
    at(x,y,z,0,()=>{
      circle(12,r,h*.3,i=>b(0,0,0,r*.25,h*.43,.065,i%4===0 ? beam : glass))
      c(0,h*.87,0,r*1.07,h*.09,wood,r*1.07,16)
      c(0,h,0,r*1.16,.41*r,cap,r*.51,16)
      c(0,h+r*.4,0,r*.54,.06,gold,r*.54,16)
    })
  }
  function torii(x,y,z,s) {
    at(x,y,z,0,()=>{
      for (const j of signs) {
        c(j*.78,0,0,.135,.41,ink,.135)
        rod([j*.78,.41,0],[j*.69,2.1,0],.113,red)
        rod([j*1.08,2.21,0],[j*1.49,2.32,0],.085,ink)
        orb(j*.88,1.3,0,.116,'*ff9226',.178)
      }
      b(0,1.52,0,2.35,.13,.16,red)
      b(0,1.98,0,2.61,.22,.21,red)
      b(0,2.18,0,2.44,.115,.31,ink)
      b(0,1.6,.1,.29,.45,.085,gold)
      b(0,1.65,.15,.22,.35,.042,ink)
    },s)
  }
  function village() {
    circle(17,4.81,0,(i,a)=>{
      if (cos(a)>.08) return
      const h = 2.45+random()*1.04-cos(a)*.94
      c(0,0,0,1.27,h,'ab5838',1.04,7)
      c(0,h*.49,0,1.22,h*.46,'d57c48',1.13,7)
      c(0,h*.94,0,1.14,.28,'f3aa52',1.07,7)
      tree(0,h+.25,0,.61+random()*.65,'pine')
    })
    for(let i=0;i<5;i++) {
      const z = i*.07-2.16
      drum(-.16,i*.93,z,2-i*.225,1.02,i===2 || i===4 ? red : ivory,i%2 ? wood : red)
    }
    c(-.16,4.77,-1.88,1.42,.96,'26817a',.15,20)
    flag(-.16,5.63,-1.88,1.02)
    for (const j of signs) {
      drum(3.21*j,0,-1.23,1.02,2.39,'f8c679','2f9185')
      drum(3.21*j,2.64,-1.23,.69,.79,ivory,'469575')
      tree(j*4.77,0,.35,1.56)
      house(3.48*j,0,1.33,1.19,'fbb863',red,j*.68,2)
      house(2.15*j,0,.77,1.06,ivory,'24787e',-.23*j,3)
      drum(j*3.23,0,3.54,.87,2.03,ivory,'3a8071')
      for(let i=0;i<5;i++) tree(j*(4.7-i*.59),0,2.64+i*.66,.53+random()*.48)
      for(let i=0;i<4;i++) lamp(j*.84,0,1.21+i*1.24,.91)
    }
    for (let i=0;i<19;i++) b(0,.01,6-i*.37,1.38,.026,.325,'ffe1a0')
    // Round wall emblem and lanterns above the noodle counter.
    rod([-.16,2.36,-.4],[-.16,2.36,-.09],.86,red,.86,24)
    rod([-.16,2.36,-.09],[-.16,2.36,-.058],.69,gold,.69,24)
    for(let i=0;i<4;i++) {
      const a=i*PI/2
      rod([-.16,2.36,-.02],[sin(a)*.56-.16,2.36+cos(a)*.56,-.02],.14,red,.015)
    }
    at(-1.91,0,3.34,.27,()=>{
      house(0,0,0,1.38,'fa9c3a',red,0,1)
      for(let j=-2;j<=2;j++) {
        b(j*.36,.58,.84,.325,.31,.06,'f34123')
        orb(j*.36,.74,.886,.059,ivory)
        c(j*.36,.03,1.05,.112,.23,wood)
      }
    })
    board(-2.87,.31,4.07,.92,1.21,4)
    torii(0,0,3.54,.98)
    garden(1.69,0,3.19,.54,.71,'pink')
    torii(0,0,2.44,.73)
  }
  function pagoda(x,y,z,floors,s,roof) {
    at(x,y,z,0,()=>{
      b(0,0,0,3,.77,3,'928887',2.55,2.55)
      for(let i=0;i<floors;i++) {
        const w = 2.47-i*.32, h = .75+i*1.12
        at(0,h,0,0,()=>{
          b(0,0,0,w,.84,w,ivory)
          b(0,.14,0,w+.07,.08,w+.07,beam)
          circle(4,w/2,.27,()=>{
            for(let k=-2;k<=2;k++) b(k*w*.172,0,0,.12,.32,.045,k%2 ? glass : ink)
          })
          const edge = w/2+.39
          b(0,.74,0,2*edge,.11,2*edge,gold)
          b(0,.82,0,2*edge,.54,2*edge,roof,w*.58,w*.58)
          for(const j of signs) for(const k of signs) {
            rod([j*w*.3,1.32,k*w*.3],[j*edge,.9,k*edge],.057,slate)
            rod([j*edge,.9,k*edge],[j*(edge+.15),1.09,k*(edge+.15)],.066,gold,.02)
          }
        })
      }
      const top = 1+floors*1.12
      b(0,top,0,1.34,.42,1.34,roof,.36,.36)
      c(0,top+.39,0,.107,.82,gold,.018)
      orb(0,top+.72,0,.096,gold)
    },s)
  }
  function archBridge(x,y,z,s,colour) {
    at(x,y,z,0,()=>{
      for(let i=-9;i<=9;i++) {
        const h = .69-.0067*i*i
        b(i*.197,h,0,.206,.15,1.25,colour)
        if (i%2===0) for(const j of signs) {
          b(i*.197,h+.1,j*.58,.07,.45,.07,red)
          orb(i*.197,h+.55,j*.58,.071,gold)
        }
        if(i<9) for(const j of signs) rod([i*.197,h+.51,j*.58],[(i+1)*.197,1.2-.0067*(i+1)**2,j*.58],.038,red)
      }
    },s)
  }
  function court() {
    b(0,0,-1.19,9.3,.55,7.36,stone)
    b(0,0,3.77,9.33,.06,2.55,'258fb6')
    pagoda(0,.55,-1.96,4,.98,ink)
    for(const j of signs) {
      pagoda(j*2.88,.55,-1.21,3,.62,slate)
      at(j*1.76,.55,.72,0,()=>{
        b(0,0,0,2.51,.91,.26,ivory)
        b(0,.89,0,2.67,.26,.56,ink,2.47,.085)
        for(let i=-2;i<=2;i++) b(i*.54,0,0,.07,.92,.3,beam)
      })
      for(let i=0;i<4;i++) tree(j*(2.25+i*.49),.54,-3.89+i*.68,1.27+i*.09,'pink')
      garden(j*2.07,.51,1.34,.68,.92,'pink')
      lamp(j*.77,.55,2.13)
    }
    torii(0,.55,.84,1.1)
    at(0,.1,3.8,PI/2,()=>archBridge(0,-.31,0,.92,red))
  }
  // A shared street grid. The canal cuts through the west side and opens on the bay.
  function streetGrid() {
    face(sea,[[-145,-.28,145],[145,-.28,145],[145,-.28,-145],[-145,-.28,-145]])
    for (let i=0;i<180;i++) {
      const x = random()*49-24.5, z=8.4+random()*10.4
      b(x,-.276,z,.11+random()*.68,.014,.017+random()*.035,pick(['85e6df','47cad7','30bfcd']))
    }
    function land(x,z,w,d) {
      b(x,-.28,z,w,.24,d,'747680')
      b(x,-.04,z,w,.045,d,'#acaba9')
    }
    land(-16.75,0,14.7,32.4)
    land(8.7,-4,30.8,24.4)
    land(20,12.15,8.2,8.1)
    land(12,9.3,7.83,2.4)
    land(-3.59,9.18,6.21,2.08)
    for (const z of [-8,0,8]) {
      street(0,.01,z,48,1.44,'@525967')
      if (z!==0) archBridge(-8,-.18,z-1.42,.82,'d86039')
    }
    for (const x of [-16,0,8,16]) {
      const length = x===-16 ? 31.7 : 24.16
      at(x,.05,length/2-16.05,PI/2,()=>street(0,0,0,length,1.38,'@525967'))
      for (const z of [-8,0,8]) {
        if(z===8 && x!==-16) continue
        at(x,.091,z,0,()=>{
          circle(4,.98,0,()=>{
            for(let i=-2;i<=2;i++) b(i*.188,0,0,.088,.012,.29,'e1dfce')
          })
          lamp(.86,.01,.89)
        })
      }
    }
    for(const x of [-9.55,-6.52]) {
      b(x,.01,-3.87,.22,.11,24.19,ivory)
      for(let i=0;i<15;i++) tree(x,.06,-15+i*1.65,.42+random()*.3,i%4 ? 'pink' : 'oak')
    }
    // Raised tracks spanning the canal, level crossings stay clear underneath.
    for(const z of [-.3,.3]) {
      b(0,1.15,z,48,.15,.57,'798492')
      for(const j of signs) b(0,1.3,z+j*.176,48,.044,.055,ink)
    }
    for(let i=-11;i<12;i+=2) {
      b(2*i,0,0,.29,1.17,.23,stone)
      b(2*i,1,0,.58,.15,1.11,stone)
    }
    for(const j of signs) {
      moving(t=>[j*19.86*sin(.19*t+.48*j)-2.025,1.34,j*.3],()=>tram(0,0,0,j>0?red:'1aabb9',4))
      for (const z of [8,-8]) moving(t=>[j*22*sin(.132*t+z),.1,z+j*.29],()=>{
        b(0,0,0,.72,.18,.35,j===1 ? 'ffaa25' : ivory)
        b(.04,.18,0,.42,.13,.32,glass,.3,.28)
        b(-.362,.06,0,.018,.062,.28,'*fff4cd')
      })
    }
  }
  function bayBridge() {
    const z=14.32
    b(2.4,.95,z,29.3,.24,1.3,'516082')
    for(let i=0;i<36;i++) b(-11.8+.81*i,1.191,z,.41,.014,.039,ivory)
    for(const j of signs) {
      const x = j<0 ? -12.22 : 17.02
      for(let i=0;i<12;i++) b(x+j*(i+.48)*.18,.01,z,.181,1.17-.092*i,1.3,'657389')
      b(x+j*2.15,.011,z,1.6,.037,1.42,'647284')
    }
    for(const side of signs) {
      const lane = z+side*.6
      b(2.4,1.14,lane,29.4,.17,.086,ivory)
      b(2.4,1.26,lane,29.4,.044,.1,'+ffe7ad')
      for(const x of [-4.6,9.4]) {
        b(x,-.28,lane,.46,1.25,.48,stone)
        b(x,1.05,lane,.31,4.32,.34,ivory,.23,.27)
        b(x,5.37,lane,.25,.12,.27,'+ff4721')
        if (side===1) for(const y of [3.71,4.88]) b(x,y,z,.22,.21,1.25,ivory)
      }
      for(let i=-19;i<=19;i++) {
        const height = a=>1.36+3.68*(a/19)**2
        const x=2.4+14*i/38
        if(i<19) rod([x,height(i),lane],[x+14/38,height(i+1),lane],.041,ivory,.041,4)
        if (i%2===0) b(x,1.26,lane,.033,height(i)-1.2,.033,ivory)
      }
      for(const j of signs) rod([2.4+j*7,5.05,lane],[2.4+j*14.65,1.14,lane],.055,ivory)
      moving(t=>[12.7*sin(t*.23+side*2),1.2,z+side*.25],()=>tram(0,0,0,'fa7043',1))
    }
  }
  // Light and dark facade panels share the frame of a single wall.
  function pane(x,y,z,w,h,colour) {
    face(colour,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]])
  }
  function board(x,y,z,w,h,id) {
    b(x,y-.04,z+.04,w+.08,h+.08,.08,ink)
    pane(x,y,z+.082,w,h,id)
  }
  function highrise(x,z,w,h,d,colour,style=0) {
    const trim=pick(['c6d9d4','ece8d6','d8dfe0','bcc3c8'])
    const rows=Math.max(2,Math.floor(h/.49))
    at(x,0,z,0,()=>{
      const tower=h>6 && style!==2
      b(0,0,0,w,h,d,tower?'285378':'!'+colour)
      b(0,h,0,w+.09,.13,d+.09,trim)
      b(0,h+.13,0,w*.51,.32,d*.61,slate)
      if(tower) {
        b(0,h+.21,0,w*.82,.87,d*.82,'*5188bc',w*.63,d*.59)
        b(0,h+1.08,0,w*.64,.075,d*.6,'+9ee9ff')
        b(0,h+1.15,0,w*.53,.22,d*.46,trim)
      } else {
        for(const j of signs) b(w*.32*j,h+.13,d*.25,.18,.2,.26,stone)
      }
      if (h>4) {
        b(.27*w,h+.14,.29*d,.19,.59,.22,trim)
        if(h>6) {
          c(0,h+.45,0,.033,.81,ink,.02,5)
          orb(0,h+1.26,0,.055,'+ff6333')
        }
      }
      circle(4,0,0,i=>{
        const length=i%2?d:w, wall=(i%2?w:d)/2
        const cols = Math.max(2,Math.floor(length/.44))
        const windows = ['*82becd','*5084a1','34516e','4f7695','395378']
        for(let j=0;j<rows;j++) {
          const y=(j+.21)*h/rows
          if(style===1) pane(0,y,wall+.017,length+.04,tower ? .023:.07,trim)
          for(let k=0;k<cols;k++) {
            pane(length*((k+.5)/cols-.5),y+(tower ? .012:.08),wall+.012,length*(style===1 ? .93:.67)/cols,h*(tower ? .9:.52)/rows,pick(windows))
          }
        }
        if(tower) {
          for(const j of signs) {
            b(length*.47*j,0,wall,.09,h,.1,'aec8d7')
            pane(length*.47*j,1,wall+.052,.033,h-.9,'+81e8f9')
          }
          pane(0,h-.19,wall+.03,length,.046,'+5de6fd')
        }
        // Corner screens with a different station, shop or club on each block.
        const panel = Math.round(Math.abs(x*31+z*13+i*3))
        if (i<2 && h>2.6 && (panel%3===0 || (i===0 && style===0 && h>=3.3))) {
          board(0,h*.27,wall+.03,length*.89,Math.min(2.16,h*.57),panel%16)
        }
        if (style===2) for(const j of signs) b(length*.42*j,0,wall,.11,h,.12,trim)
        if (i===0 && style===0 && h<4.2) {
          const tint=pick([red,'16a48e','e6a023','439bc1'])
          b(0,.69,wall+.07,w*.93,.24,.21,tint)
          pane(0,.16,wall+.03,w*.89,.48,glass)
          b(0,.16,wall+.042,.04,.48,.054,ink)
          for(let j=0;j<5;j++) pane(w*(j-2)*.161,.76,wall+.18,.112,.096,'*ffe1af')
        }
      })
    })
  }
  function block(x,z,peak,colour) {
    const colours=['b4cbd1','e9e3cb','bd8560','7295aa','96a8c0','e6b492','9eb3b7']
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      const w=1.36+.56*random(), d=1.4+.49*random()
      const h=1.3+peak*(.18+random()*.82)*(j>0 ? .58:1)
      if (j===1 && i===0) {
        tree(x,.01,z+2,.98)
        lamp(x+.64,0,z+2.6)
      } else highrise(x+i*2.08,z+j*2.05,w,h,d,colour ?? pick(colours),i===j ? 2 : j===1 ? 0 : 1)
    }
  }
  function tokyo() {
    // Orange lattice tower. Four legs taper towards two observation decks.
    c(0,0,0,2.96,.17,leaf,2.92,16)
    for(const j of signs) for(const k of signs) {
      b(1.47*j,.12,1.47*k,.62,.65,.62,ivory)
      tree(1.8*j,.17,.37*k,.85)
    }
    const levels = [[1.48,.61],[.97,2.15],[.67,3.8],[.54,5.5],[.43,7.1],[.31,8.62],[.25,10.03]]
    for(let i=0;i<levels.length-1;i++) {
      const [a,y] = levels[i], [d,h] = levels[i+1]
      const tint=i===2 || i===5 ? ivory : 'fc481e'
      circle(4,0,0,()=>{
        rod([a,y,a],[d,h,d],.17-i*.019,tint,.145-i*.017,5)
        for(const j of signs) rod([a*j,y,a],[-d*j,h,d],.057,tint,.046,4)
        b(0,h,d,2*d,.11,.13,tint)
        for(const j of signs) rod([a*j,y,a+.141],[d*j,h,d+.114],.031,i===2?'+fff3c9':'+ff5325',.022,4)
      })
    }
    for(const [y,w] of [[5.4,2.07],[9.83,1.14]]) {
      b(0,y,0,w,.26,w,'ee4518')
      b(0,y+.26,0,w*.98,.42,w*.98,'*296487')
      b(0,y+.68,0,w,.13,w,'+ff9f3f')
    }
    for(let i=0;i<6;i++) c(0,10.62+i*.54,0,.25-i*.036,.56,i%2 ? red : ivory,.21-i*.036,8)
    orb(0,13.89,0,.102,'+ff2e1a')
    garden(-2.31,.1,-1.95,.58,.8)
    highrise(2.34,-2.14,1.56,3,1.64,ivory)
    for(const j of signs) house(j*2.12,0,2.2,.85,ivory,red,.2)
  }
  function harbour() {
    lighthouse(-1.85,0,1.47,1.08)
    for(let i=-2;i<=2;i++) {
      if(i) house(i*1.19,0,.49,.77,[ivory,'f6a343','ffebbb','fea56c','fff1cd'][i+2],
        ['df4923','147eaa','da4529','d03326','17a19d'][i+2],0,i===0 ? 3 : 2)
    }
    for (const x of [-2.39,1.52,2.34]) tree(x,0,.65,.82,'palm')
    for (let i=0;i<19;i++) b(1.78,-.16,2.12+i*.159,1.14,.18,.145,i%3 ? '^c9874c' : '^eda867')
    for(let i=0;i<5;i++) for (const x of [1.23,2.33]) c(x,-.28,2.3+.66*i,.061,.55,beam,.061,6)
    for(const x of [1.16,1.53,1.9,2.27]) {
      c(x,.02,1.9,.156,.32,wood,.16,8)
      for(const y of [.062,.25]) c(x,y,1.9,.163,.029,'=495055',.163,8)
    }
  }
  function park(x,z,w,d) {
    b(x,.011,z,w,.049,d,'7eb35b')
    for(let i=0;i<6;i++) tree(x+random()*(w-.4)-w*.5,.06,z+random()*(d-.4)-d*.5,.48+random()*.31)
  }
  function pitch(x,y,z,blue=false) {
    at(x,y,z,0,()=>{
      const paint = blue ? '+37d7ff' : ivory
      for(let i=0;i<12;i++) b(-2.2+i*.4,0,0,.4,.06,2.81,blue ? i%2 ? '1e558a' : '326995' : i%2 ? '58ac43' : '489438')
      b(0,.061,0,.032,.016,2.58,paint)
      circle(24,.342,.061,()=>b(0,0,0,.093,.017,.024,paint))
      for(const j of signs) {
        b(0,.061,j*1.29,4.52,.012,.033,paint)
        b(2.24*j,.061,0,.035,.01,2.61,paint)
        b(1.63*j,.061,0,.03,.01,1.43,paint)
        for(const k of signs) {
          b(1.94*j,.061,k*.71,.63,.01,.03,paint)
          b(2.24*j,.06,k*.33,.04,.32,.04,ivory)
        }
        b(2.3*j,.36,0,.15,.044,.71,ivory)
      }
    })
  }
  function stadium() {
    b(0,.009,0,7.36,.1,6.7,'90be56')
    pitch(0,.13,0)
    for (const j of signs) {
      for(let i=0;i<5;i++) {
        b(0,.1,j*(1.55+i*.19),5.13,.14+i*.14,.19,i===2 ? ivory : 'ef8629')
        b(j*(2.62+i*.15),.1,0,.15,.14+i*.14,3.8,i===2 ? ivory : '14909e')
      }
      b(0,.1,j*2.52,5.23,.81,.3,slate)
      for (let k=-3;k<=3;k++) {
        b(k*.8,.45,2.7*j,.36,.91,.08,ivory)
        b(k*.8,1.26,2.16*j,.786,.13,1.25,ivory)
        b(k*.8,1.39,2.16*j,.048,.062,1.34,'779aa6')
      }
      for(const k of signs) {
        const x=2.96*j,z=2.15*k
        c(x,.1,z,.059,2.43,slate,.042,6)
        b(x,2.52,z,.76,.44,.12,ink)
        for(let i=-1;i<=1;i++) b(x+i*.24,2.56,z-k*.07,.18,.36,.046,'*fff9cb')
        tree(x,.1,z+k*.71,.55)
      }
      flag(2.51*j,1.35,-2.61,.78,'e84f0d')
    }
    b(0,.1,-2.81,3.1,1.8,.61,ink)
    board(0,.54,-2.493,1.45,1.33,7)
    for(const j of signs) for(let k=0;k<6;k++) pane(j*(.93+k*.08),.65,-2.46,.049,1.11,'+4fefbc')
  }
  function training() {
    const blue = '+20c7ff'
    c(0,0,0,3.39,.27,slate,3.4,6)
    c(0,.27,0,3.03,1.65,'223457',3.43,6)
    c(0,1.92,0,3.46,.1,blue,3.44,6)
    c(0,2.02,0,3.42,.37,'1e2947',3.21,6)
    pitch(0,2.4,0,true)
    circle(6,2.71,0,i=>{
      b(0,.05,0,.67,2.55,.77,'152342')
      b(0,1,.41,.34,1.18,.06,blue)
      b(0,2.51,0,.72,.21,.78,'146baf')
      if(i===3) {
        b(0,2.69,0,2.49,.95,.18,'29334e')
        at(0,2.7,-.12,PI,()=>board(0,0,0,1.08,1.04,14))
        for(const j of signs) b(.45*j,2.91,-.1,.64,.41,.06,blue)
      }
    },PI/6)
    for(const j of signs) {
      highrise(2.02*j,-2.42,1.67,4.6,1.47,'274475',2)
      b(2.02*j,4.54,-2.42,1.75,.09,1.61,blue)
      tree(2.67*j,0,2.27,.86)
    }
  }
  function gym() {
    highrise(-1.83,-2.09,1.73,3.52,1.91,'ce6d47')
    highrise(.18,-2.1,1.89,4.45,1.79,'e8d4a9')
    b(0,0,.59,3.88,1.86,3.36,'!ce6840')
    board(0,.58,2.59,1.18,1.2,6)
    b(0,1.85,.59,4.14,.16,3.57,ivory)
    for (let j=-3;j<=3;j++) {
      pane(j*.5,1.08,2.285,.37,.45,glass)
      pane(j*.5,.21,2.285,.36,.57,ink)
    }
    b(0,.72,2.39,3.72,.24,.45,'cd2632')
    b(0,2.01,.57,2.82,.31,2.82,'1953ae')
    b(0,2.32,.57,2.77,.061,2.77,'6eb1df')
    for(const j of signs) {
      for(const k of signs) c(j*1.3,2.33,.57+k*1.3,.102,.99,j===k?red:'2444aa')
      for(let i=0;i<3;i++) {
        const y=2.61+i*.25, colour=[red,ivory,'3461b8'][i]
        b(0,y,.57+j*1.3,2.6,.045,.045,colour)
        b(j*1.3,y,.57,.045,.045,2.6,colour)
      }
      highrise(-2.99,1.04+j*1.1,1.73,2.48+j*.31,1.97,'7392a2')
    }
    // A red boxing glove on the rooftop sign.
    b(.18,4.58,-2.06,1.57,.96,.58,slate)
    orb(.16,5.92,-2, .78,'ed2925',.71,.56,10)
    orb(-.43,5.62,-1.86,.34,'b92829',.39,.37)
    b(.18,5.04,-2,1.04,.42,.8,red)
    b(.18,5.11,-1.59,.66,.23,.033,ivory)
    tree(1.66,0,-1.75,1.45)
    lamp(1.5,0,2.78)
  }
  function hospital() {
    const roof = 'aa3c31'
    for(const j of signs) {
      at(2.02*j,0,-.17,0,()=>{
        b(0,0,0,1.54,2.72,3.49,'eac196')
        windows(1.54,2.72,3.49,4,3)
        b(0,2.71,0,1.74,1.08,3.71,roof,.07,2.41)
      })
      for(let k=0;k<4;k++) tree(j>0 ? (k-1.5)*5.51/3 : (k-1.6)*1.46,0,j>0 ? 1.33 : -2.72,.85,k%2 ? 'autumn' : 'pine')
    }
    at(0,0,-1.07,0,()=>{
      b(0,0,0,2.73,3.45,1.65,'!'+ivory)
      windows(2.73,3.45,1.65,4,5)
      b(0,3.44,0,3.04,.91,1.97,roof,2.1,.15)
    })
    b(0,0,.12,1.49,4.38,1.1,stone)
    b(0,4.37,.12,1.86,1.27,1.37,roof,.24,.24)
    b(0,2.83,.692,1.31,1.31,.064,ivory)
    b(0,2.96,.736,.34,1.07,.06,red)
    b(0,3.31,.743,1.07,.36,.067,red)
    b(0,0,.69,.72,1.21,.062,beam)
    b(0,1.32,.81,1.35,.13,.69,slate)
    steps(0,0,.74,1.39,.37,.71,4)
    for(const j of signs) lamp(j*1.11,.01,1.61)
  }
  function station() {
    b(0,0,0,5.54,2,2.65,'!b45f3e')
    b(0,1.98,0,5.82,.56,3.08,'368b82',5.39,.53)
    for(const j of signs) {
      for(let i=1;i<=4;i++) {
        const x=(.53+.49*i)*j
        b(x,.12,1.33,.29,1.64,.08,glass)
        b(x,1,1.33,.49,.08,.14,ivory)
        b(x+.21,.06,1.35,.091,1.86,.18,ivory)
      }
      c(2.21*j,1.95,0,.76,1,ivory,.76,8)
      orb(2.21*j,2.95,0,.81,'24877e',.78,.81,12)
      c(2.21*j,3.61,0,.077,.62,gold,.024)
      lamp(j*2.2,0,2.11)
    }
    b(0,0,.99,1.72,4.74,1.57,'!d69543')
    board(0,1.48,1.79,1.24,1.13,5)
    for (let k=-1;k<=1;k++) {
      pane(.38*k,.06,1.798,.32,1.21,ink)
      pane(.38*k,.56,1.81,.26,.56,glass)
      b(.38*k,1.17,1.808,.38,.04,.12,gold)
    }
    for (const j of signs) b(.73*j,0,1.79,.16,4.78,.16,ivory)
    for(const y of [2.83,4.61]) b(0,y,1,1.93,.16,1.85,ivory)
    b(0,4.77,1,1.94,1.49,1.98,'197068',.39,.39)
    flag(0,6.17,1,.86)
    rod([0,3.73,1.79],[0,3.73,1.93],.656,ink,.656,24)
    rod([0,3.73,1.92],[0,3.73,1.94],.548,'*ffe2a6',.548,24)
    rod([0,3.73,1.99],[.28,4.12,1.99],.043,ink)
    rod([0,3.73,1.99],[-.32,3.84,1.99],.042,ink)
    b(0,0,1.78,1.05,1.39,.18,ink)
    b(0,1.51,1.86,1.42,.21,.49,'24877e')
    steps(0,0,1.92,1.65,.42,.86,5)
    for(const j of signs) tree(j*1.64,0,2.28,.97)
  }
  function spire(x,z,r,h,wall,cap) {
    c(x,0,z,r,h,wall,r,8)
    c(x,h-.41,z,r,.36,gold,1.18*r,8)
    c(x,h-.05,z,r*1.22,2.7*r,cap,.02,8)
    orb(x,h+2.7*r,z,.1,'+ffe249')
    at(x,0,z,PI/8,()=>circle(8,.93*r,h-1.42,()=>b(0,0,0,.26,.81,.043,'*9656be')))
  }
  function opera() {
    const velvet = '442765'
    b(0,0,-.8,4.2,3.8,3.27,'82799e')
    b(0,3.8,-.8,4.33,1.48,3.44,velvet,3.41,.03)
    b(0,.27,.54,2.83,3.18,1.31,ink)
    b(0,3.45,.54,3.21,1.41,1.61,velvet,.1,1.55)
    for(const j of signs) {
      spire(j*1.73,.95,.62,4.3,'afaac6',velvet)
      spire(j*1.87,-2.16,.54,5.17,'75648d',velvet)
      tree(2.61*j,0,1.48,1.23,'pink')
      for(let i=0;i<4;i++) tree(j*2.83,0,-2.96+i*.91,1.21,'pine')
    }
    for(let i=-2;i<=2;i++) b(i*.414,.42,1.21,.24,1.45,.08,'*d288ff')
    rod([0,2.76,1.15],[0,2.76,1.31],.68,'+af5aff',.68,16)
    at(0,2.76,1.34,0,()=>{
      for(let i=0;i<12;i++) rod([0,0,0],[.64*sin(i*PI/6),.64*cos(i*PI/6),0],.022,ink)
      orb(0,0,0,.16,'+ffdf9a')
    })
    steps(0,0,1.24,2.49,.47,1.53,7)
  }
  function gate() {
    hill(.25,-.61,3.04,1.7)
    spire(-1.41,-1.34,.66,3.4,ivory,'258cac')
    spire(1.69,-1.68,.74,4.36,ivory,'258cac')
    for(let i=0;i<24;i++) {
      const dot = j=>[1.6*sin(j*tau/24),3.48+1.6*cos(j*tau/24),.03]
      rod(dot(i),dot(i+1),.19,i%3 ? stone : gold)
      const glow = j=>[1.39*sin(j*tau/24),3.48+1.39*cos(j*tau/24),.03]
      rod(glow(i),glow(i+1),.054,'+27edfb')
    }
    b(0,1.67,.66,2,.19,2.49,ivory)
    steps(0,0,.48,1.65,1.72,1.23,9)
    for(const j of signs) {
      tree(2.71*j,0,-.47,1.32,'pine')
      tree(2.42*j,0,1.59,1.41,'pine')
      house(1.58*j,0,2.31,.84,ivory,'1d8a9c',.4*j)
    }
  }
  function tower() {
    for(let i=0;i<7;i++) {
      const r=2.57-i*.145
      at(0,i*.99,0,.118*i,()=>{
        b(0,0,0,r,.96,r,'303459')
        b(0,.84,0,r+.39,.125,r+.39,'+9c67ff')
        b(0,.96,0,r+.47,.14,r+.47,slate)
        circle(4,r*.5,.1,()=>b(0,0,0,.21,.6,.04,'*e1a3ff'))
      })
    }
    circle(4,1.31,1.07,()=>board(0,0,0,1.39,1.83,10))
    c(0,10,0,.92,1.18,'443674',.14,6)
    circle(4,2.53,0,i=>highrise(0,0,1.89,3.83+i*.5,1.46,'51486a',2),PI/4)
  }
  function works() {
    for(let i=0;i<3;i++) {
      const x=-1.87+1.46*i
      b(x,0,-1.73,1.46,2.29,1.94,'!a4482a')
      b(x,2.29,-1.73,1.43,.68,2.21,slate,.24,2.12)
      for(let k=0;k<6;k++) c(x,2.67+.55*k,-1.7,.41-k*.029,.56,k%2 ? 'b53220' : ivory,.38-k*.029)
      b(x,.46,-.74,1.19,1.25,.04,'*f98329')
    }
    for(const j of signs) {
      c(2.26*j,.01,1.43,.81,2.13,'a55128',.81)
      for(let i=0;i<3;i++) c(2.26*j,.53+i*.64,1.43,.84,.13,gold,.84)
      c(2.26*j,2.14,1.43,.88,.57,ink,.05)
      rod([j*2.25,1.47,1.46],[j*.21,1.47,1.46],.17,'b67837')
    }
    b(0,.01,1.21,1.91,2.32,1.5,ink)
    b(0,.01,1.98,1.41,1.24,.08,'+ff6e1d')
    for (let i=0;i<9;i++) b((i-4)*.16,.01,2.03,.046,1.24,.09,beam)
  }
  function wheel() {
    for (let i=0;i<28;i++) {
      const p = k=>[2.43*sin(k*PI/14),2.43*cos(k*PI/14),0]
      rod(p(i),p(i+1),.056,'+ff5551')
      rod([0,0,0],p(i),.021,ivory,.015,4)
      if(i%2===0) orb(...p(i),.213,i%4 ? '*e73936' : '*f5ac21',.252,.28,6)
    }
    rod([0,0,-.24],[0,0,.24],.39,red,.39,12)
  }
  function gear() {
    rod([0,0,-.17],[0,0,.17],.95,'e38426',.95,16)
    rod([0,0,.18],[0,0,.21],.57,ink,.57,16)
    rod([0,0,.21],[0,0,.23],.29,gold,.29,16)
    for (let i=0;i<12;i++) rod([.85*sin(i*PI/6),.85*cos(i*PI/6),0],[1.2*sin(i*PI/6),1.2*cos(i*PI/6),0],.16,gold,.15,4)
  }
  function dock() {
    for (let i=0;i<2;i++) {
      const z=9.4+i*2.94
      for(const j of signs) {
        b(17.91,0,z+j*.61,1.86,.19,.15,'663945')
        for(const k of signs) rod([17.94+k*.8,.18,z+.61*j],[17.94+k*.34,3.12,z+j*.46],.131,'ef552c')
      }
      b(16.93,3.06,z,5.93,.32,.71,'f77625')
      b(18.64,3.31,z,.78,.62,.86,ivory)
      b(18.07,3.29,z,.18,1.56,.36,red)
      rod([14,3.26,z],[18.07,4.79,z],.05,ink)

    }
    for(let i=0;i<4;i++) for(let j=0;j<6;j++) {
      const x=19.93+i*.93,z=9.48+j*1.11,h=1+Math.floor(random()*4)
      for(let k=0;k<h;k++) b(x,.02+k*.46,z,.81,.441,.95,pick([red,'147495',ivory,'dfa337','168176']))
    }
  }
  function suburb() {
    for(let i=0;i<3;i++) for(let k=0;k<3;k++) {
      const x=-2.21+2.21*i,z=-2.11+k*2.11
      house(x,0,z,1.11,pick([ivory,'e38b58','f0ca96']),pick([red,'418193',ink]),0,1+Number(random()>.49))
      tree(x+.82,0,z+.63,.63)
    }
  }
  function parkway() {
    for (const x of [-23.61,-16.94,-8.92,-.93,7.13,15.08,23.61]) {
      for(let i=0;i<9;i++) {
        const z=-14.62+i*2.48
        if((x < -16 && Math.abs(z+1)<1.3) || (x>23 && Math.abs(z+4)<1.9) || Math.abs(x+8)<2 || Math.abs(z%8)<.94) continue
        tree(x,0,z,.46+random()*.42)
      }
    }
    for (const x of [-14.91,-8.88,-1.77,2.1,10.43,18.75]) for(const z of [-7.19, .89,7.2]) {
      if(x!==2.1 || z!==7.2) lamp(x,0,z,1.12)
    }
    for(let j=0;j<29;j++) {
      const x=j*1.55-21.78
      c(x,-.29,-16.41,1.64,.52+random()*1.14,'4e875c',.72,7)
      tree(x,.81,-16.41,.86+random(),'pine')
    }
    for(const j of signs) {
      highrise(12+j*2.17,2.3,1.59,3.82,1.84,'eccb92')
      rod([12+j*1.21,0,5],[12,3,5],.13,red)
      tree(12+j*2.48,0,5.27,1.03)
      house(12+j*1.62,0,9.73,1.38,red,ink,0,1)
      house(-12+j*1.46,0,10.33,1.21,ivory,'226569',0,2)
      garden(-12+j*1.64,0,12.41,.48,.78,'pink')
    }
    moving(t=>[12,3,5,0,t*.066],wheel)
    moving(t=>[20,2.45,6.17,0,-.23*t],gear)
    moving(t=>[20.25,3.53+.22*sin(t),-12,t*.53],()=>{
      c(0,-.87,0,0,.87,'+3ac5fa',.46,6)
      c(0,0,0,.46,.9,'+97fff9',0,6)
    })
    moving(t=>[-4,12.19+.23*sin(t*.71),-12,-t*.54],()=>{
      c(0,-.79,0,0,.79,'+ca5bff',.62,5)
      c(0,0,0,.62,.8,'+eca2ff',0,5)
    })
    moving(t=>[13.23*sin(t*.126),-.28,20.44],()=>{
      b(0,0,0,3.1,.38,1.08,red,3.61,1.24)
      b(0,.38,0,2.84,.39,1.09,ivory)
      b(0,.77,0,2.39,.26,1.03,glass)
      b(0,1.03,0,2.46,.12,1.13,ivory)
      c(-.76,1.11,0,.17,.42,red)
      for (const j of signs) {
        b(0,.58,.55*j,2.93,.042,.044,'197aa9')
        for(let i=0;i<8;i++) pane(-1.07+i*.31,.63,.555*j,.22,.11,glass)
      }
      b(.74,1.12,0,.57,.29,.71,ivory)
      b(.74,1.27,0,.59,.109,.74,ink)
      c(.35,1.36,0,.039,.41,ink)
      b(.35,1.7,0,.074,.071,.11,'+ff6741')
    })
  }
  function traffic() {
    // Commuters on the boulevards and delivery vans near the rail crossings.
    for(const [x,side,length] of [[-16,1,14.87],[-16,-1,14.87],[0,1,11.44],[8,-1,11.52],[16,1,11.47]]) {
      moving(t=>{
        const progress=t*.223*side+x
        return [x+.32*side,.091,(length<12?-4:0)+length*sin(progress),cos(progress)*side>0?-PI/2:PI/2]
      },()=>{
        const paint=side<0?'ff6339':ivory
        b(0,.07,0,.704,.113,.311,paint)
        b(-.047,.17,0,.464,.154,.302,glass,.294,.256)
        b(-.047,.324,0,.31,.025,.269,paint)
        for(const j of signs) {
          b(-.353,.103,.101*j,.015,.059,.074,'+ff4721')
          b(.353,.103,.101*j,.015,.059,.074,'+fff8c7')
          for(const k of signs) rod([k*.219,.078,.114*j],[k*.219,.078,.166*j],.077,ink,.077,8)
        }
      })
    }
    moving(t=>[-43.62+2.17*sin(t*.17),-.22,14*cos(t*.087),.3*sin(t*.15),.034*sin(t*1.7)],()=>{
      b(0,0,0,.73,.239,2.4,'1388cb',1,2.96)
      b(0,.231,0,1,.084,2.96,ivory)
      b(0,.316,.14,.87,.374,1.69,glass,.69,1.38)
      b(0,.688,.14,.752,.126,1.51,ivory)
    })
    gulls(9,5.6,13)
    gulls(-17,5.1,-13)
  }
  function promenade() {
    // Looping service lines and little lit shops along the seafront.
    for(const x of [-13.55,9.11]) {
      const z=7.06
      for(const j of [0,1,2]) {
        const a=x+j*2.85
        b(a,0,z,.049,1.76,.051,slate)
        b(a,1.56,z,.066,.071,.51,ink)
        b(a,1.68,z,.26,.09,.16,'+ffd694')
        if (j<2) for(const k of signs) for(let m=0;m<5;m++) {
          const wire=i=>[a+i*.57,1.59-.19*sin(i*.2*PI),z+k*.21]
          rod(wire(m),wire(m+1),.01,ink,.01,3)
        }
      }
      at(x+.52,.01,z,0,()=>{
        b(0,0,0,.42,.72,.33,red)
        pane(0,.28,.17,.36,.38,'*79cffe')
        for(let i=0;i<3;i++) for(let j=0;j<4;j++) pane(.081*(j-1.5),.31+i*.113,.18,.05,.083,(i+j)%3 ? red : ivory)
        pane(0,.13,.17,.28,.083,ink)
      })
    }
    for (const x of [-5,1.34,6.31,10.06,14.23]) {
      for(let j=0;j<3;j++) {
        const a=x+j*.43
        b(a,.06,.95,.082,.58,.082,ink)
        b(a,.64,.95,.093,.092,.093,'+ffecbb')
      }
    }
    for(const [x,z,id,yaw] of [[4,-1.57,1,-.23],[-12,-1.5,12,.3],[10,-9.6,13,.1]]) {
      at(x,0,z,yaw,()=>{
        for(const j of signs) b(j*.38,0,0,.065,1.65,.084,ink)
        board(0,1.39,0,1.63,1.63,id)
        for(const j of signs) b(.67*j,3.17,.08,.28,.068,.19,'+fff8bb')
      })
    }
    for(const j of signs) {
      // Tiny safety bollards, striped quays and lamps at the water's edge.
      for(let i=0;i<19;i++) {
        const x=(j<0?-24:16)+i*.42
        b(x,.017,16.09,.408,.043,.15,i%2?gold:ink)
        if(i%3===0) c(x,.05,16.08,.068,.22,slate,.094,6)
      }
      for(let i=0;i<11;i++) {
        const z=6.9-i*2.17
        b(23.95*j,.02,z,.18,.26,.18,slate)
        b(23.95*j,.28,z,.18,.066,.18,'+ffcc82')
      }
    }
  }
  streetGrid()
  bayBridge()
  dock()
  for (const [x,z,height] of [[-12,-4,4],[-4,-4,10],[4,-12,9],[12,-4,6]]) block(x,z,height)
  at(4,0,-4,0,tokyo)
  boat(-.84,12.31,1.14,.36,red)
  boat(3,10.43,.88,-.52,'ffac29')
  gulls(-5.3,4.4,11.7)
  at(-20,0,4,0,suburb)
  parkway()
  park(-21,14.91,4.52,.83)
  park(-11.67,15.41,4,.78)
  const buildings={onepiece:harbour,naruto:village,bleach:court,monster:hospital,ippo:gym,fmab:station,
    shangrila:gate,aoashi:stadium,shadow:opera,bluelock:training,pickmeup:tower,overgeared:works}
  for(const [kind,draw] of Object.entries(buildings)) {
    const {x,z,size} = districts[kind]
    at(x,0,z,0,draw,size)
    entrance(geometry,doors[kind])
    const width = kind==='onepiece' ? 4.7 : 5.3
    const road = kind==='onepiece' ? 1.83 : 3.03
    for(const j of signs) {
      cherry(x+j*width*.51,.061,z+road)
      flag(x+j*width*.42,.071,z+road,1.56)
    }
  }
  promenade()
  traffic()
  coast(geometry,{tram,board,tree,lamp,flag,house,highrise})
  shore(geometry,{tree,flag})
  b(25.24,.019,12.12,1.08,.019,7.77,'^cb9274')
  for(let i=0;i<5;i++) {
    const z=8.99+1.48*i
    b(24.46,.01,z,.67,.096,1.32,'749d51')
    tree(24.46,.1,z,.69+random()*.31,i%2 ? 'pink' : 'palm')
    if(i%2===0) lamp(26,.01,z,.92)
    else b(26,.02,z,.37,.31,1.1,'d79662')
  }
  for(let i=0;i<13;i++) b(24.09+.195*i,.01,16.08,.18,.07,.17,i%2 ? gold : ink)
  streets(geometry,{board})
  streetLife(geometry)
  pictureHouse(geometry)
  waterfront(geometry,plan.annex ?? [])
  const signCount=plan.labels?.length ?? venues([],districts).labels.length
  const parts=finish()
  // Keep the entire bay inside the same shadow volume.
  for(const part of parts) {
    const v=part.vertices
    for(let i=0;i<v.length;i+=10) {
      if(v[i+6]===4 && v[i+5]>=48) {
        const {x,y,w,h}=signRect(v[i+5]-48,signCount)
        v[i+3]=(x+3+(w-6)*v[i+3])/1024
        v[i+4]=(y+2+(h-4)*v[i+4])/2048
        v[i+5]=16
      }
      v[i]*=.28
      v[i+1]*=.28
      v[i+2]*=.28
    }
    const pose=part.pose
    if(pose) part.pose=(...args)=>pose(...args).map((value,i)=>i<3?value*.28:value)
  }
  return parts
}
