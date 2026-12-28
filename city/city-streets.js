// Street furniture and clearances are in the same units as the flight lanes.
export function streets({at,block:b,rod,tower:c,face},{board}) {
  const {PI}=Math
  const sides=[-1,1]
  const steel='=34435c', aluminium='=96b1bd', red='d73925', pearl='fff1d5', wood='^905033'
  function bunting(span,h,colour,flags) {
    const n=flags ? 9 : 6
    const cable=i=>[span*(2*i/n-1),h-.23*(1-(2*i/n-1)**2),0]
    for(let i=0;i<n;i++) {
      const a=cable(i), d=cable(i+1)
      rod(a,d,.013,steel,.013,4)
      if(flags) {
        face(i%2 ? pearl : colour,[a,d,[(a[0]+d[0])/2,d[1]-.247,.063]])
      } else {
        const [x,y]=cable(i+.5)
        c(x,y-.23,0,.094,.195,i%2 ? '+ffac55' : colour,.095,7)
        for(const y0 of [y-.245,y-.039]) b(x,y0,0,.121,.043,.118,steel)
      }
    }
  }
  function festival(x,z,h,tint,flags=false) {
    at(x,0,z,PI/2,()=>{
      for(const j of sides) {
        b(.896*j,0,0,.072,h+.143,.073,wood)
        b(.896*j,h+.144,0,.098,.067,.095,'+ffcf72')
        b(.896*j,.04,0,.144,.35,.146,steel)
      }
      bunting(.9,h,tint,flags)
    })
  }
  function shrine(x,z,h,paint,roof) {
    at(x,0,z,PI/2,()=>{
      for(const j of sides) {
        c(.824*j,0,0,.112,h+.12,paint,.077,8)
        c(.824*j,0,0,.143,.39,steel,.12,8)
        b(j*.824,h-.14,0,.267,.115,.22,'=e5ae49')
        b(j*1.126,h+.352,0,.373,.094,.41,roof)
        for(const k of sides) {
          b(j*.657,h-.28,k*.09,.118,.24,.14,'+ffce83')
          b(j*.657,h-.312,k*.09,.137,.04,.16,steel)
        }
      }
      b(0,h,0,2.2,.091,.119,paint)
      b(0,h+.164,0,2.45,.123,.27,paint)
      b(0,h+.276,0,2.52,.118,.4,roof)
      b(0,h-.031,0,.211,.318,.188,'=d9a64e')
    })
  }
  function gantry(x,z,h,light,id,angle=PI/2) {
    at(x,0,z,angle,()=>{
      for(const j of sides) {
        b(j*.98,0,0,.103,h+.27,.16,steel)
        b(j*.98,0,0,.221,.28,.29,aluminium)
        rod([j*.98,h-.59,0],[j*.45,h,0],.051,steel,.051,5)
        b(j*.949,h-.7,0,.087,.43,.182,light)
        b(j*.91,h-.26,0,.15,.314,.215,steel)
        for(const k of sides) b(j*.91,h-.088,k*.116,.089,.092,.02,'+37ffad')
      }
      b(0,h,0,2.11,.18,.27,steel)
      b(0,h-.016,0,1.58,.037,.177,light)
      for(const side of [0,PI]) at(0,0,0,side,()=>{
        board(.06,h+.038,.098,1.38,.447,id)
        b(.06,h+.46,.18,1.49,.045,.18,aluminium)
      })
    })
  }
  // The shrine avenue, arcade, sports lanes and the foundry.
  festival(-17.56,-8,1.98,'+ff9cbe')
  shrine(-13.71,-8,1.76,'bf432d','%25425b')
  shrine(-8.04,-8,1.64,'d44324','%203448')
  festival(-4.77,-8,2.19,'+ff5332')
  gantry(-.98,-8,1.74,'+af73ff',9)
  festival(3.64,-8,2.39,'+d265f6')
  shrine(7.23,-8,1.88,'53305c','%322946')
  festival(12.38,-8,2.23,'18a7ac',true)
  shrine(15.06,-8,1.74,'d9ac52','%006b88')
  gantry(-19.89,8,2.01,'+ff654b',7)
  festival(-16.93,8,2.14,'d33834',true)
  gantry(5.43,8,2.03,'+ffb753',5)
  festival(.59,8,2.01,'+fff099')
  gantry(11.62,8,2.22,'+ff8f2f',0)
  for(const x of [14.37,15.14]) {
    const pipe='=ae5731'
    for(const j of sides) {
      c(x,0,8+j*.91,.091,1.79,pipe,.091,7)
      for(const y of [.29,1.37,1.74]) c(x,y,8+j*.91,.123,.076,steel,.123,7)
    }
    rod([x,1.79,7.01],[x,1.79,8.99],.11,pipe,.11,8)
  }
  // Signals across the tracks. The eastern line ends over the arena road.
  for(const x of [-12.03,-15.08]) gantry(x,0,3.55,'+fdd05a',5)
  b(25.71,1.15,0,3.56,.188,1.18,aluminium)
  for(const z of [-.511,.511]) {
    b(25.71,1.34,z,3.56,.173,.1,steel)
    b(25.71,1.48,z,3.56,.065,.14,'+5ae3ed')
  }
  for(const x of [24.42,26.49]) b(x,0,0,.195,1.166,.93,steel)
  gantry(25.41,2.04,1.58,'+56c9ff',7,0)

  function pier(x,z,tint) {
    b(x,-.073,z,.46,.185,.73,wood)
    for(const j of sides) c(x,-.28,z+.251*j,.087,.49,wood,.077,7)
    c(x,.1,z,.082,1.63,pearl,.05,7)
    for(const y of [.39,.87,1.35]) c(x,y,z,.086,.222,tint,.082,7)
    c(x,1.74,z,.14,.208,'+fff3c8',.122,8)
    c(x,1.94,z,.155,.141,steel,.01,8)
  }
  // Tall striped navigation lights frame the gap below the suspension bridge.
  at(1.73,0,16.33,0,()=>{
    for(const j of sides) pier(j*1.21,0,j<0?red:'1aa480')
    bunting(1.21,1.71,'e13a2b',true)
  })
  for(const j of sides) {
    const x=.66+j*1.02, z=12.45-j*.14
    c(x,-.28,z,.187,.134,j<0?'ff822b':'0e9897',.127,9)
    c(x,-.146,z,.058,.493,pearl,.034,6)
    c(x,.34,z,.07,.111,'+ffe476',.055,7)
  }
  // Offshore race markers at the stadium. Keep the ferry channel clear.
  at(-14.21,0,18.75,PI/2,()=>{
    for(const j of sides) {
      const x=j*1.025
      c(x,-.28,0,.241,.15,'f6622c',.187,8)
      c(x,-.126,0,.031,1.96,aluminium,.024,6)
      face(j<0 ? '158571' : 'ee5931',[[x,1.79,0],[x+j*.39,1.68,.16],[x+j*.32,.42,.13],[x,.36,0]])
    }
    bunting(1.02,1.81,'137965',true)
  })
}
