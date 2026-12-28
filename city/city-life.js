import { doorPoint, doors } from './city-doors.js'

const {sin,cos,PI,abs}=Math
const tau=2*PI
const gold='=edb75c', dark='18233e', ivory='fff2d6'
const sides=[-1,1]

// A small number of moving groups carries the detail; the individual petals,
// embers and rivets are not separate draw calls.
export function streetLife({moving,block:b,face,rod,tower:c,sphere:orb}) {
  for(const [door,palette] of [
    [doors.naruto,['&91ac39','&c5cf48','&4b7829']],
    [doors.bleach,['+ffd9e2','+fff5f1','+ff83ba']],
    [doors.shadow,['+c36afc','582d74','27163a']]
  ]) {
    for(let i=0;i<4;i++) {
      const side=i%2 ? 1 : -1
      moving(t=>{
        const u=(t*.217+i*.271)%1
        const rise=door===doors.shadow
        return [...doorPoint(door,side*(1.09+.44*sin(4*tau*u+i)*.57),rise ? u*3.2-.45 : 2.98-u*3.53,
          .62+.24*cos(i+u*tau)),u*tau,.28*sin(t*2.71+i)]
      },()=>{
        for(let j=0;j<7;j++) {
          const x=.21*sin(j*1.98), z=.22*cos(j*2.4), y=.36*sin(j*1.42)
          const r=door===doors.shadow ? .073 : .039
          face(palette[j%3],[[x-r,y,z],[x,y+r*.69,z+.021],[x+r,y+r*.94,z],[x,y,z-.018]])
        }
      })
    }
  }

  // Working harbour, with a pennant that billows in the onshore breeze.
  moving(t=>[-3.59,2.44,9.28,.13*sin(t),.077*sin(t*2.1)],()=>{
    for(let i=0;i<8;i++) {
      const v=(j,h)=>[.12+j*.111,.063*sin(j*.64)-h,.08*cos(j*.76)]
      face(i%2 ? 'f34436' : ivory,[v(i,0),v(i+1,0),v(i+1,.24),v(i,.24)])
    }
  })
  for(const z of [9.4,12.34]) moving(t=>{
    const height=1.79+.519*sin(t*.71+z)
    return [14.96+.8*cos(t*.49+z),height,z,0,.033*sin(t+z)]
  },()=>{
    b(0,0,0,1.08,.46,.54,'!2f87a4')
    for(let j=-4;j<=4;j++) b(j*.112,.026,.284,.027,.41,.019,'=56adc5')
    for(const j of sides) rod([j*.5,.46,0],[0,.78,0],.017,dark)
    rod([0,.78,0],[0,2.83,0],.016,dark)
  })

  // A swinging speed bag above the ring.
  moving(t=>[-12,3.54,4.52,0,.48*Math.sin(t*5.2)*(.72+.28*sin(t))],()=>{
    rod([0,0,0],[0,-.374,0],.022,dark)
    orb(0,-.643,0,.192,'d82532',.294,.192,14)
    c(0,-.68,0,.196,.073,ivory,.196,16)
  })
  // Faulty lamp at the hospital, behind the hanging sign.
  b(-21.45,1.49,-2.36,.475,.041,.186,dark)
  moving(t=>[-21.45,1.472+.035*Number(sin(t*4.1)+sin(t*16.1)>1.43),-2.36],()=>{
    b(0,0,0,.426,.027,.139,'+c9f8ff')
  })

  function gear(x,y,z,r,rate) {
    moving(t=>[x,y,z,0,t*rate],()=>{
      for(let k=0;k<16;k++) {
        const a=k*tau/16
        const v=(q,d)=>[sin(q)*d,cos(q)*d,0]
        rod(v(a,r),v(a+tau/16,r),r*.082,gold,r*.082,5)
        rod(v(a,.98*r),v(a,1.19*r),r*.08,gold,r*.08,5)
        if(k%4===0) rod(v(a,0),v(a,r),.025,gold,.025,5)
      }
      orb(0,0,0,r*.21,gold,.041,.055,10)
    })
  }
  gear(-4.84,2.28,5.51,.302,.73)
  gear(-5.41,2.23,5.53,.215,-1.03)
  gear(21.33,1.736,6.18,.365,.642)
  gear(21.98,1.46,6.17,.264,-.88)

  // A seven-segment shot clock above the practice field. Each segment
  // retracts behind the panel for the digits in which it stays dark.
  b(20,2.77,-5.64,1.62,.68,.13,dark)
  for(const j of sides) {
    b(20+j*.705,2.403,-5.64,.056,.41,.071,'=8fa5bc')
    b(20+j*.53,2.89,-5.557,.19,.427,.02,'+2a9fee')
  }
  const digits=[63,6,91,79,102,109,125,7,127,111]
  for(let k=0;k<7;k++) {
    const x=[0,1,1,0,-1,-1,0][k]*.144
    const y=[2,1,-1,-2,-1,1,0][k]*.122
    moving(t=>[20+x,3.083+y,digits[9-Math.floor(t)%10]&(1<<k) ? -5.551 : -5.639],()=>{
      b(0,0,0,x ? .048 : .266,x ? .191 : .044,.024,'+80ffff')
    })
  }
  // Mechanical hammer in front of the forge.
  c(18.46,.01,6.37,.338,.409,'=472f37',.213,16)
  b(18.46,.419,6.37,.718,.126,.349,'=593c38')
  b(18.56,.547,6.37,.391,.052,.223,'+ff7416')
  moving(t=>[18.127,.807,6.37,0,.89*(.5-.5*cos(t*tau*.83))],()=>{
    rod([-.07,0,0],[.551,0,0],.053,'^88412c',.071,10)
    b(.482,-.199,0,.246,.343,.231,'=6f6770')
    b(.482,-.21,0,.261,.052,.255,'=bc9771')
  })
  // Passing drill on the stadium grass.
  for(const side of sides) {
    moving(t=>[-20+side*(1.24+.38*cos(t*2.2)),.219,12+.47*sin(t*1.1),side*1.57,.14*sin(t*4.4)],()=>{
      const shirt=side<0?'ff6c24':'198ce2'
      orb(0,.39,0,.081,'d0986b',.085,.08,9)
      orb(0,.433,-.015,.082,dark,.061,.082,9)
      c(0,.151,0,.066,.175,shirt,.094,9)
      for(const j of sides) {
        rod([j*.055,.289,0],[j*.116,.196,j*.098],.024,shirt)
        rod([j*.033,.159,0],[j*.042,.025,-j*.112],.031,dark)
      }
    })
    moving(t=>[20+side*2.17,2.61,-4+.77*sin(1.37*t),0,.05*sin(t)],()=>{
      b(0,0,0,.038,.516,.79,'+3ae6ff')
      for(let j=0;j<5;j++) b(0,.03+j*.096,0,.052,.025,.79,'1d559c')
    })
  }
  moving(t=>[-20+sin(2.2*t)*1.009,.279+.21*abs(cos(2.2*t)),12+.47*sin(t*1.1),t*4],()=>{
    orb(0,0,0,.073,ivory,.073,.073,10)
    b(0,0,0,.133,.066,.056,dark)
  })

  // Prisms orbiting the ring, satellite floors revolving above the tower.
  for(let i=0;i<4;i++) moving(t=>{
    const a=t*.589+i*PI*.5
    return [20.25+.94*sin(a),3.48+.937*cos(a),-11.81+.21*sin(a*2),a*3,.3*sin(a)]
  },()=>{
    c(0,-.33,0,0,.33,'+3fb1bd',.148,5)
    c(0,0,0,.148,.33,'+b0ffff',0,5)
  })
  for(let i=0;i<3;i++) moving(t=>[-4,7.15+i*1.19+.167*sin(t*1.36+i),-12,i*.422+t*(i%2?.28:-.24)],()=>{
    const r=1.65-i*.19
    b(0,0,0,r,.76,r,'=413671')
    b(0,.738,0,r+.39,.079,r+.39,'+9c67ff')
    b(0,.817,0,r+.47,.092,r+.47,'=444775')
    for(const j of sides) b(0,.196,j*r*.5,r*.62,.417,.05,'*6457b0')
  })
  for(const side of sides) moving(t=>{
    const f=(t*.83+side*.27)%1
    return [20+side*(1.03+.29*f),.23+1.692*f,6.687,.5*t,.22*sin(t*2)]
  },()=>{
    for(let i=0;i<14;i++) {
      const x=.183*sin(i*1.23),y=.143*cos(i*3),z=.126*sin(i*8)
      rod([x,y,z],[x+.013,y+.046,z],.007,i%2?'+ff842b':'+ffdc77',.003,4)
    }
  })
}
