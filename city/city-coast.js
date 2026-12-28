// The outer city shares the central boulevards and the elevated railway.
// Reuse the central shops, signs and trees along the waterfront.
export function coast({at,block:b,face,tower:c,moving,random},{tram,board,tree,lamp,flag,house,highrise}) {
  const {sin,PI}=Math
  const ivory='eee4d0', ink='293b59', road='@505768'
  const sides=[-1,1]
  function foundation(x,z,w,d) {
    b(x,-.34,z,w,.3,d,'435b71',w-.14,d-.12)
    b(x,-.04,z,w-.1,.046,d-.1,'#b3b9b8')
    b(x,-.069,z+d*.5,w,.068,.07,'+ffdba7')
  }
  function street(x,z,w,d=1.28) {
    b(x,.009,z,w,.034,d,road)
    for(const j of sides) b(x,.039,z+j*(d*.5-.066),w,.013,.064,ivory)
    for(let i=1;i<w;i+=1.17) b(x-w*.5+i,.044,z,.64,.008,.038,ivory)
  }
  const roofs=['cd3830','117e79','ec8d18','225fa4','dd512b','7853a1','178853','bb2552']
  const walls=['ffd695','eea45c','fff1cd','f8bb89','a6e4c4','ffd4b1','ebafa3','faf2cb']
  function shop(x,z,s,id,angle=0) {
    const tone=roofs[id%8]
    at(x,.013,z,angle,()=>{
      house(0,0,0,1,walls[id%8],tone,0,id%3===0 ? 3 : 2)
      // Canvas awnings above a lit shopfront.
      b(0,.02,.602,1.22,.47,.055,'*294460')
      for(let j=-3;j<=3;j++) b(j*.178,.479,.744,.18,.143,.393,j%2 ? tone : ivory,.18,.219)
      b(0,.641,.582,1.04,.191,.054,'+'+tone)
      if(id%2) board(-.52,.68,.641,.38,.72,id%16)
      else lamp(.56,0,.91,.74)
    },s)
  }
  function terrace(x,z,w,h,d,id,angle=0) {
    const roof=roofs[id%8], wall=walls[id%8]
    at(x,.014,z,angle,()=>{
      for(let i=0;i<4;i++) at(0,0,0,i*PI/2,()=>{
        const a=(i%2 ? d : w)*.5, b=(i%2 ? w : d)*.5
        face(32+(id%8)+(h>4?8:0),[[-a,0,b],[a,0,b],[a,h,b],[-a,h,b]])
      })
      b(0,h-.19,0,w+.03,.17,d+.03,roof)
      b(0,h-.02,0,w+.11,.12,d+.11,wall)
      for(const side of sides) b(side*(w*.5-.064),0,d*.5,.15,h,.096,roof)
      if(id%3===1) {
        // A timber roof with a lantern above the ridge.
        b(0,h+.1,0,w+.22,.64,d+.22,'%'+roof,.58*w,.13)
        b(0,h+.74,0,.63*w,.104,.21,'+ffbd4d')
        c(0,h+.84,0,.098,.42,ink,.05,6)
        c(0,h+1.24,0,.089,.148,'+ff5527',.048,6)
      } else if(id%3===2) {
        b(0,h+.1,0,w*.93,.12,d*.94,'6aab42')
        tree(-w*.27,h+.19,-d*.14,.83,'pink')
        tree(w*.21,h+.19,-d*.26,.69)
        for(let i=0;i<2;i++) {
          b(.19+i*.37,h+.21,.33,.13,.55,.13,ink)
          c(.19+i*.37,h+.75,.33,.32,.16,i ? roof : 'ff9c31',.04,7)
        }
      } else {
        c(0,h+.09,0,w*.39,.18,roof,w*.43,10)
        c(0,h+.27,0,w*.37,.55,'*2e7084',w*.37,10)
        c(0,h+.82,0,w*.47,.11,'+ffcc61',w*.45,10)
        c(0,h+.93,0,w*.46,.84,roof,.08,10)
        flag(0,h+1.74,0,.74,roof)
      }
      if(id%2===0 || h>3.1) board(.04,h*.24,d*.5+.04,.76*w,Math.min(h*.59,1.86),id%16)
      else b(0,.64,d*.5,.91*w,.25,.37,roof)
    })
  }
  function courtyard(x,z,id) {
    b(x,.012,z,2.1,.089,2.41,'609c43')
    b(x,.096,z,.45,.042,2.37,'dfbd8e')
    tree(x-.55,.09,z-.27,1.23,id%2 ? 'pink' : 'autumn')
    tree(x+.49,.09,z+.39,.96)
    lamp(x-.5,.09,z+.91)
  }
  function grove(x,z,height) {
    b(x,0,z,.083,.46,.085,'653e2c')
    c(x,.35,z,height*.31,height*.86,random()>.3?'3e8155':'71a443',.032,5)
  }
  // One continuous shore. The old canal ends in a basin at the foot of
  // the hill. Streets run straight into the new blocks without crossings.
  foundation(0,-20.3,55.8,8.6)
  foundation(0,-26.44,45.4,4.14)
  foundation(-4,-29.12,26.8,1.56)
  street(0,-19.05,54.1)
  for(let i=-3;i<3;i++) {
    const x=i*8+4
    const id=i+3
    const peak=[3.5,5.2,6.6,8.2,4.7,3.8][id]
    terrace(x-1.6,-23.9,2.45,peak,2.53,id+6)
    if(i===-3 || i===2) courtyard(x+1.56,-23.92,id)
    else highrise(x+1.53,-23.91,2.17,peak-.72,2.25,walls[id],0)
    if(i%2) terrace(x+1.46,-20.97,2.32,peak*.58,2.19,id)
    else shop(x+1.55,-21.26,1.43,id+4)
    if(id===1 || id===4) courtyard(x-1.53,-20.96,id)
    else shop(x-1.54,-21.34,1.55,id)
    for(let k=0;k<3;k++) {
      const px=x+(k-1)*1.84
      if(k===1) terrace(px,-26.91,1.76,peak+.65,2.2,13-id,PI)
      else if(k===id%4) tree(px,.01,-26.81,1.42,'pink')
      else shop(px,-26.76,1.07,id*3+k,PI)
    }
    if(i>-3) at(i*8,.043,-21.5,PI/2,()=>street(0,0,10.8))
  }
  for(let i=0;i<24;i++) if(random()>.43) grove(i*1.03-16,-29.12+random()*.62,.56+random()*.81)
  // The northern commuter line follows the park behind the station.
  b(0,2.14,-18.54,51.58,.2,1.11,ink)
  for(let i=-6;i<=6;i++) {
    b(i*4.08+.91,0,-18.54,.21,2.14,.33,'bcb8ad')
    b(i*4.08+.91,1.95,-18.54,.46,.19,1.08,'bcb8ad')
  }
  for(const side of sides) {
    b(0,2.34,-18.54+side*.54,51.58,.076,.057,'+fff4ca')
    moving(t=>[21*sin(t*.17+side)-1.44,2.34,-18.54+side*.26],()=>tram(0,0,0,side>0?'1d89bf':'ff7624',3))
    // Continuous quays on either side of the central districts.
    foundation(26*side,-7.77,4.24,31.77)
    foundation(30*side,side>0 ? 0 : -8,4.24,16.3)
    if(side>0) {
      foundation(29*side,10.24,4.26,4.6)
      foundation(25.24*side,12,2.78,8.35)
    }
    at(25.41*side,.011,-5.75,PI/2,()=>street(0,0,27.8))
    for(const z of (side>0 ? [-8,0,8] : [-8,0])) street(side*27.43,z,7)
    const angle=-side*PI/2
    for(const z of (side>0 ? [-4,4] : [-12,-4])) {
      const id=(z+12)/4+(side>0 ? 1 : 0)
      const peak=[3.71,4.85,3.16,4.07,2.57,2.96][id]
      terrace(30.24*side,z-1.6,2.16,peak,2.36,id+8,side>0 ? 0 : angle)
      if(id===1 || id===2 || id===5) courtyard(27.67*side,z+1.58,id)
      else shop(27.72*side,z+1.43,1.25,12+id,angle)
      if(id===3 || id===4) courtyard(27.65*side,z-1.57,id)
      else shop(27.75*side,z-1.62,1.18,id,angle)
      if(id%2) shop(30.18*side,z+1.38,1.4,id+2)
      else terrace(30.24*side,z+1.62,2.16,peak-.83,2.36,id+3)
      tree(31.52*side,.01,z+2.42,.84,'palm')
    }
    for(let i=0;i<4;i++) shop(26.77*side,-21.86+i*1.6,.91,i+2,angle)
    for(let i=0;i<20;i++) {
      const z=-15.23+i*1.2
      if(Math.abs(z%8)>1 && Math.abs(z)>.94) grove(26.48*side,z,.68+random()*.73)
    }
    if(side<0) continue
    for(let i=0;i<3;i++) {
      const x=(26.98+1.53*i)*side
      b(x,.011,9.97,1.45,1.07,2.5,'!'+walls[i])
      b(x,1.08,9.97,1.49,.63,2.62,'%'+roofs[i*2+(side>0 ? 1 : 0)],.11,2.62)
      b(x,.051,11.23,.99,.79,.07,'*28516b')
      b(x,.873,11.28,1.13,.116,.14,'+ffc165')
    }
    // Seawall with stepped jetties and a fleet of moored dinghies.
    for(let i=0;i<4;i++) {
      const x=side*(27.04+i*1.11)
      b(x,-.215,13.72,.24,.22,3.22,'^a66441')
      for(let k=0;k<2;k++) {
        const z=13.41+k*1.43
        b(x+.48*side,-.28,z,.42,.18,1.03,i%2?'f96734':'197697',.57,1.22)
        b(x+.48*side,-.1,z,.59,.071,1.17,ivory)
        b(x+.48*side,-.03,z,.431,.039,.89,ink)
        b(x+.48*side,.003,z,.046,1.38,.05,ivory)
      }
    }
  }
}
