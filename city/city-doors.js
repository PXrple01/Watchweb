// Each address has its own street. The camera travels along the lane, turns at
// the kerb, then comes to rest in front of the ticket reader.
export const entry = (title,x,z,lane,side,wall,trim,light,angle=0)=>({title,x,z,lane,side,wall,trim,light,angle})
export const doors = {
  onepiece:entry('ONE PIECE',-3.59,8.99,2.38,1,'087996','b13624','ffc348'),
  naruto:entry('NARUTO SHIPPUDEN',-12.26,-9.41,1.41,1,'c65a29','28605e','ffa849'),
  bleach:entry('BLEACH',-20,-9.52,1.52,1,'ebddd1','2c3457','ff9ac6'),
  ippo:entry('HAJIME NO IPPO',-12,6.32,1.68,-1,'b02231','254275','ff5e39'),
  monster:entry('MONSTER',-20,-3.12,2.14,1,'905444','502f31','f7e2a2'),
  fmab:entry('FULLMETAL ALCHEMIST',-3.74,5.81,1.86,1,'af612a','236261','ffbe44'),
  shangrila:entry('SHANGRI-LA FRONTIER',20.25,-9.96,1.96,-1,'2d93a3','174566','52faff'),
  aoashi:entry('AO ASHI',-20,14.97,1.85,1,'077266','e37923','fcdb69'),
  shadow:entry('THE EMINENCE IN SHADOW',12,-9.6,1.6,-1,'332a58','321c3a','d781ff'),
  bluelock:entry('BLUE LOCK',23.16,-4,1.94,-1,'104a9f','172b44','48f4ff',Math.PI/2),
  pickmeup:entry('PICK ME UP',-4,-9.84,1.84,1,'322866','271b49','c889ff'),
  overgeared:entry('OVERGEARED',20,6.33,1.67,-1,'8b4028','312531','ff9948')
}
export const addresses = Object.values(doors)
export const rises=door=>door===doors.ippo || door===doors.pickmeup || door===doors.overgeared

export function doorPoint(door,x,y,z) {
  const {angle}=door, c=Math.cos(angle), s=Math.sin(angle)
  return [door.x+x*c+z*s,y,door.z+z*c-x*s]
}

export function entrance({at,block:b,face,rod,moving,tower:c,sphere:orb},door,id=addresses.indexOf(door)) {
  const {wall,trim,light,x,z,angle}=door
  const glow='+'+light, ink='151d32', white='fff4da'
  const red='d23321',stone='bbac8c'
  const {sin,cos,PI}=Math
  const side=[-1,1], brass='=d79a45', timber='^714126', paper='ffdfaa'
  function ring(x,y,z,r,thick,colour,n=20,offset=0) {
    const p=i=>[x+sin(offset+i*PI*2/n)*r,y+cos(offset+i*PI*2/n)*r,z]
    for(let i=0;i<n;i++) rod(p(i),p(i+1),thick,colour,thick,5)
  }
  function disk(x,y,z,r,colour,n=20) {
    rod([x,y,z],[x,y,z+.03],r,colour,r,n)
  }
  function cap(h,colour) {
    b(0,1.836,0,2.77,h,.93,colour,1.65,.17)
    b(0,1.815,0,2.82,.076,.96,ink)
    b(0,1.895+h,0,1.78,.057,.21,trim)
  }
  function jewel(x,y,z,h,tint) {
    c(x,y-h,z,0,h,tint,h*.57,6)
    c(x,y,z,h*.57,h,glow,0,6)
  }
  function framing() {
    // The harbour wheel sits between two shrouds of rope.
    if (door===doors.onepiece) {
      for(const j of side) {
        c(1.03*j,0,.24,.135,2.04,timber,.099,9)
        for(let i=0;i<5;i++) for(let k=0;k<3;k++) c(1.03*j,.08+i*.462+.032*k,.24,.145-i*.007,.03,paper)
        const buoy=a=>[1.035*j+.173*sin(a),1.14+.173*cos(a),.455]
        for(let k=0;k<24;k++) {
          const a=k*PI/12
          rod(buoy(a),buoy(a+PI/12),.048,k%6<2?white:'e6371c',.048,7)
        }
        rod([j*1.03,1.45,.338],[j*1.03,1.27,.455],.014,paper,.014,5)
        for(let k=0;k<3;k++) {
          const px=j*(1.23+k*.202)
          rod([.97*j,1.84,.182],[px,.15,.28],.022,paper)
          b(px,0,.28,.13,.168,.13,timber)
        }
        face(j>0?red:paper,[[j*.55,1.91,.286],[j*.96,1.85,.286],[j*.84,2.16,.286]])
      }
      for(let k=0;k<11;k++) {
        const z=k*.124+.3
        b(0,.026,z,1.72,.026,.115,k%3?'^9f6037':'^c57a42')
        for(const j of side) c(.764*j,.052,z,.015,.005,ink,.015,5)
      }
    } else if (door===doors.naruto) {
      cap(.27,'%da4b23')
      for(let i=-5;i<=5;i++) {
        const px=i*.223
        b(px,1.201,.382,.216,.174,.017,'c43024')
        disk(px,1.302,.394,.033,paper,8)
      }
      for(const j of side) {
        for(let k=0;k<4;k++) c((1.18+k*.078)*j,0,.05,.038,1.55-.16*(k%3),'778243')
        b(j*1.07,.42,.311,.55,.084,.48,'ae622e')
        c(j*1.085,.024,.62,.058,.285,timber)
        c(j*1.085,.3,.62,.155,.05,'ba2c1f')
      }
    } else if(door===doors.bleach) {
      cap(.41,'%293854')
      b(0,1.836,.45,2.78,.12,.16,'e53e28')
      for(const j of side) {
        c(1.05*j,0,.42,.104,1.94,'df4327',.085)
        c(1.05*j,0,.42,.14,.319,ink,.12)
        rod([1.13*j,1.964,.45],[1.53*j,2.07,.45],.081,ink)
        for(let i=0;i<3;i++) {
          b(j*(.76+.139*i),1.142,.42,.057,.18,.017,white)
          b(j*(.797+.139*i),1.081,.42,.049,.084,.017,white)
        }
      }
    } else if(door===doors.ippo) {
      for (const j of side) {
        b(1.14*j,.02,.29,.23,1.87,.21,j<0?red:'234694')
        for(let i=0;i<3;i++) {
          b(1.14*j,.55+i*.385,.31,.294,.31,.28,j<0?red:'234694')
          rod([j*1.14,.63+i*.385,.4],[j*2.35,.61+i*.385,.34],.022,[red,white,'3457af'][i])
        }
        for(let k=0;k<6;k++) disk(j*(.13+.159*k),1.871,.32,.034,glow)
      }
      b(0,0,.59,1.72,.041,1.09,'1e4586')
    } else if(door===doors.monster) {
      cap(.36,'%743335')
      for(const j of side) {
        for(let k=0;k<7;k++) b(1.036*j,.037+.2*k,.124,.23,.19,.3,k%2?'957664':'aa9483')
        b(1.036*j,1.4,.15,.36,.176,.35,stone)
        b(.447*j,1.26,.28,.15,.052,.082,ink)
      }
      disk(0,1.981,.296,.228,'c9c3aa')
      b(0,1.82,.336,.091,.315,.04,'8c1526')
      b(0,1.926,.336,.314,.092,.04,'8c1526')
    } else if(door===doors.fmab) {
      for (const j of side) {
        c(j*1.01,0,.2,.11,1.8,'c88549',.11,12)
        for(const h of [.13,.23,1.27,1.39]) c(j*1.01,h,.2,.156,.064,brass)
        ring(j*.91,1.2,.339,.183,.043,brass,12)
        for(let k=0;k<12;k++) {
          const a=k*PI/6
          b(j*.91+.23*sin(a),1.161+.23*cos(a),.34,.066,.076,.069,brass)
        }
      }
      disk(0,1.958,.317,.286,brass)
      disk(0,1.958,.35,.24,paper)
      for(const j of side) rod([0,1.958,.393],[.146*j,2.081,.393],.016,ink)
    } else if(door===doors.shangrila) {
      for(let i=0;i<=24;i++) {
        const p=k=>[1.37*cos(k*PI/24),.846+1.37*sin(k*PI/24),.389]
        if (i<24) rod(p(i),p(i+1),.101,i%3 ? stone : brass)
      }
      ring(0,.831,.45,1.27,.02,glow,32)
      for(const j of side) {
        b(j*1.18,0,.12,.34,.63,.36,stone,.24,.25)
        jewel(j*1.18,.951,.215,.328,'+067ccb')
      }
    } else if (door===doors.aoashi) {
      for(const j of side) {
        b(j*1.08,.03,.24,.096,1.88,.18,white)
        for(let k=0;k<6;k++) {
          const tint=k%2?white:'fc641e'
          face(tint,[[j*(1.12+k*.14),1.76,.18],[j*(1.26+k*.14),1.83,.18],[j*(1.19+k*.14),1.53,.18]])
          b(j*(1.16+.121*k),.26,.22,.025,1.29,.018,white)
          b(j*1.47,.33+k*.192,.22,.792,.016,.024,white)
        }
      }
      for(let k=0;k<8;k++) b(0,.044,.4+.18*k,1.9,.018,.18,k%2?'389653':'48b24c')
      b(0,.064,.985,1.9,.013,.047,white)
      b(0,1.9,.175,2.23,.09,.11,white)
    } else if (door===doors.shadow) {
      for(const j of side) {
        c(1.02*j,0,.23,.196,1.69,'28243e',.142,8)
        c(1.02*j,1.68,.23,.225,.77,'41255f',0,8)
        rod([j*1.04,1.72,.31],[0,2.313,.31],.074,'211e33')
        jewel(j*1.02,1.141,.406,.214,'+8c36ff')
      }
      disk(0,1.992,.309,.196,ink)
      for(let k=0;k<8;k++) rod([0,1.992,.352],[.169*sin(k*PI/4),1.992+.169*cos(k*PI/4),.352],.047,glow,.017)
    } else if (door===doors.bluelock) {
      for(let i=0;i<3;i++) {
        const r=.97+.18*i
        ring(0,.879,.297+i*.095,r,.078,'1a2949',6,PI/6)
        ring(0,.879,.376+i*.095,r,.021,i%2?'+2169ff':glow,6,PI/6)
      }
    } else if (door===doors.pickmeup) {
      for(let i=0;i<4;i++) b(0,1.867+i*.127,0,2.46-i*.39,.062,.64-i*.087,i%2?glow:ink)
      for(const j of side) for(let k=0;k<6;k++) {
        const h=.24+.153*k
        for(const m of side) rod([j*1.02+m*.091,h,.32],[j*1.02,h+.06,.32],.022,k<4?glow:ink)
      }
      jewel(0,2.229,.39,.19,'+794bfc')
    } else if(door===doors.overgeared) {
      for(const j of side) {
        c(j*1.071,.01,.267,.182,1.937,'874222')
        for(let k=0;k<5;k++) c(j*1.071,.14+k*.416,.267,.211,.085,brass)
        for(let k=0;k<6;k++) b(j*1.071,.41+k*.103,.441,.16,.046,.026,'+ff6109')
      }
      b(0,.065,.389,1.95,.016,.37,ink)
      for(let k=-6;k<=6;k++) b(k*.14,.087,.389,.072,.017,.33,glow)
    }
  }
  function panel(j) {
    b(0,0,0,.595,1.15,.049,ink)
    if(door.berth) {
      face(19,[[-.296,0,.043],[.296,0,.043],[.296,1.15,.043],[-.296,1.15,.043]])
      for(const x of [-.283,.283]) b(x,.017,.05,.012,1.12,.011,brass)
      for(const h of [.354,.596]) disk(-j*.218,h,.054,.03,brass,12)
      c(-j*.218,.345,.098,.017,.267,brass,.017,12)
    } else if(door.theatre) {
      b(0,0,.03,.587,1.14,.055,'89233c')
      face(20,[[-.259,.038,.086],[.259,.038,.086],[.259,1.108,.086],[-.259,1.108,.086]])
      for(const k of side) {
        b(k*.255,.044,.094,.017,1.06,.02,brass)
        for(let i=0;i<5;i++) rod([0,.31,.095],[k*.235,.56+.093*i,.095],.009,brass,.009,5)
      }
      disk(0,.321,.102,.111,brass,12)
      disk(0,.321,.139,.074,ink,12)
      b(-j*.193,.43,.134,.027,.206,.039,glow)
    } else if(door===doors.onepiece || door===doors.monster) {
      for(let k=-2;k<=2;k++) b(k*.117,.013,.042,.113,1.12,.032,k%2?timber:'^8f5534')
      for(const h of [.036,.498,1.021]) {
        b(0,h,.067,.58,.063,.029,ink)
        for(const k of side) disk(.217*k,h+.029,.081,.017,brass,8)
      }
      if(door===doors.onepiece) {
        disk(0,.774,.064,.178,brass)
        disk(0,.774,.097,.14,'*218ab4')
        for(let k=0;k<10;k++) {
          const a=k*PI/5
          disk(.157*sin(a),.774+.157*cos(a),.096,.009,ink,6)
        }
        for(const offset of [0,.043]) rod([-.097,.80-offset,.133],[-.016,.874-offset,.133],.008,'+bee9fc',.008,4)
      } else {
        for(let k=-1;k<=1;k++) b(k*.156,.576,.068,.132,.377,.018,'*365067')
      }
      disk(-j*.201,.431,.071,.036,brass)
    } else if(door===doors.naruto || door===doors.bleach) {
      const curtain=door===doors.naruto
      for(let i=0;i<3;i++) {
        const px=(i-1)*.192
        b(px,.022,.041,.18,1.097,.017,curtain ? i%2?'922221':'bf3123' : '*ffe8b7')
        if(curtain) {
          b(px,.092,.063,.177,.024,.018,paper)
          b(px,.965,.063,.177,.044,.018,paper)
          ring(px,.81,.065,.057,.013,paper,10)
        }
      }
      if(!curtain) {
        for(let k=1;k<7;k++) b(0,k*.16,.061,.58,.022,.022,timber)
        b(0,.021,.081,.57,.222,.017,timber)
        disk(-j*.204,.421,.078,.042,ink)
      }
    } else if(door===doors.ippo || door===doors.overgeared) {
      for(let i=0;i<11;i++) b(0,.027+i*.102,.036,.574,.092,.041,i===8 || i===2 ? wall : '=435369')
      for(const k of side) rod([k*.253,.22,.071],[-k*.253,.94,.071],.041,door===doors.ippo?white:brass)
    } else if(door===doors.shadow || door===doors.fmab) {
      b(0,.05,.034,.53,.98,.033,trim)
      for(let i=0;i<3;i++) {
        const x=(i-1)*.149
        b(x,.112,.067,.115,.686,.028,'*644794')
        b(x,.795,.067,.115,.183,.028,glow,0,.021)
        b(x,.191,.093,.017,.448,.025,brass)
      }
      for (const h of [.042,1.071]) b(0,h,.069,.551,.04,.034,brass)
    } else {
      b(0,.043,.039,.539,1.033,.033,'*184973')
      for(let k=0;k<3;k++) {
        const y=k*.353+.146
        rod([j*.244,y,.097],[-j*.203,y+.175,.097],.022,glow)
      }
      b(-j*.269,.04,.078,.025,1.08,.025,glow)
      if(door===doors.aoashi) {
        disk(0,.703,.118,.178,white)
        disk(0,.703,.151,.079,ink,5)
      }
    }
  }
  at(x,.02,z,angle,()=>{
    b(0,0,-.33,2.16,1.69,.64,'!'+wall)
    b(0,.01,0,1.83,.08,.51,'#aea997')
    b(0,.09,.024,1.26,1.17,.09,'+fff8da')
    for(const j of [-1,1]) {
      b(j*.92,.05,.016,.32,1.41,.2,trim)
      b(j*.92,.1,.118,.24,1.22,.018,'!'+wall)
      c(j*.749,.09,.15,.043,1.23,brass,.043,16)
      c(j*.749,.133,.182,.014,1.146,glow,.014,12)
      for(const h of [.106,.171,1.208,1.263]) c(j*.749,h,.15,.055,.022,brass,.055,16)
      b(j*.641,.09,.13,.09,1.23,.081,'='+ink)
      for(const h of [.171,.268,1.101,1.197]) b(j*.641,h,.174,.035,.035,.014,brass)
      for(let k=0;k<6;k++) b(j*.92,.23+k*.138,.139,.24,.016,.027,trim)
      b(j*1.04,.03,.021,.09,1.4,.28,trim)
      b(j*.946,1.42,.25,.083,.32,.07,glow)
      for(let k=0;k<4;k++) b(j*(.78+k*.106),1.83,.026,.057,.086,.34,trim)
      // Two warm lanterns under the awning.
      const lx=j*.883
      orb(lx,1.19,.309,.073,'+ffd087',.112,.073,16)
      for(let k=-3;k<=3;k++) {
        const r=.075*Math.sqrt(1-(k/4)**2)
        c(lx,1.19+k*.027,.309,r,.004,brass,r,16)
      }
      for(const h of [1.078,1.276]) c(lx,h,.309,.049,.027,ink,.049,12)
      c(lx,1.303,.309,.014,.078,brass,.014,9)
    }
    b(0,1.26,.11,1.46,.11,.21,trim)
    b(0,1.35,.04,2.28,.071,.7,ink)
    b(0,1.413,.022,2.09,.397,.38,'='+trim)
    for(const j of side) {
      b(0,1.588+j*.184,.219,1.816,.018,.024,brass)
      for(let i=0;i<3;i++) disk(.925*j,1.489+i*.106,.217,.024,i===1 ? glow : brass,7)
    }
    b(0,1.79,.029,2.41,.089,.51,trim,2.21,.33)
    b(0,1.355,.393,2.23,.035,.01,glow)
    face(48+id,[[-.855,1.441,.218],[.855,1.441,.218],[.855,1.769,.218],[-.855,1.769,.218]])
    b(.843,.636,.18,.227,.28,.116,ink)
    b(.843,.749,.244,.19,.021,.02,glow)
    b(.843,.815,.243,.11,.038,.02,'+7fffd3')
    for(let i=0;i<4;i++) b(.84,.655+i*.015,.24,.091,.005,.01,white)
    framing()
  })
  // Light and motion around each threshold continue after the camera stops.
  if (door===doors.naruto) {
    for(const j of side) moving(t=>[...doorPoint(door,.99*j,1.34,.358),angle,.108*sin(t*1.72+j)],()=>{
      orb(0,-.249,0,.132,'+f54b21',.238,.132,12)
      for(let k=-2;k<=2;k++) c(0,-.25+k*.081,0,.135-.012*k*k,.013,ink)
      c(0,-.563,0,.021,.111,red)
    })
  }
  if (door===doors.ippo) {
    moving(t=>[...doorPoint(door,1.412,1.94,.37),angle,.17*sin(1.43*t)],()=>{
      rod([0,0,0],[0,-.395,0],.016,ink)
      c(0,-1.34,0,.174,.992,'b61429',.176,12)
      for(const h of [-1.34,-.383]) c(0,h,0,.181,.067,ink,.181,12)
      c(0,-.773,0,.18,.19,paper,.18,12)
    })
  }
  if(door===doors.monster) {
    moving(t=>[...doorPoint(door,-1.45,.64,.65),angle+.095*sin(t)],()=>{
      b(0,0,0,.469,.571,.052,'394447')
      for(let i=0;i<8;i++) b(0,.086+i*.055,.034,.263+.06*sin(i*7),.018,.012,paper)
      for(const j of side) b(.181*j,-.633,0,.049,.65,.051,ink)
      b(0,.445,.033,.27,.078,.02,'ce3422')
    })
  }
  if(door===doors.pickmeup || door===doors.bluelock) {
    moving(t=>[...doorPoint(door,0,.21+1.013*(.5+.5*sin(t*1.32)),.23),angle],()=>{
      b(0,0,0,1.19,.011,.016,glow)
      b(0,.014,0,.912,.004,.015,white)
    })
  }
  if(door===doors.aoashi) {
    moving(t=>[...doorPoint(door,-1.24,.16+.46*Math.abs(sin(t*2.35)),.822),angle,t*1.92],()=>{
      orb(0,0,0,.129,white,.129,.129,10)
      disk(0,0,.106,.05,ink,5)
      for(let i=0;i<5;i++) disk(.083*sin(i*PI*.4),.083*cos(i*PI*.4),.073,.027,ink,5)
    })
  }
  if(door===doors.bleach || door===doors.shangrila || door===doors.shadow || door===doors.overgeared) {
    const petals=door===doors.bleach
    for(const j of side) moving(t=>{
      const phase=t*.21+j
      const up=phase-Math.floor(phase)
      return [...doorPoint(door,j*.669+.11*sin(t*1.08+j),petals ? 2*(1-up) : 1.99*up,.524),angle+t*.83,.36*sin(t)]
    },()=>{
      for(let i=0;i<11;i++) {
        const a=i*2.39
        orb(.41*sin(a),.44*cos(a),.18*cos(3*a),petals ? .026:.012,i%2 ? glow : '+fff0c8',.023,.01,4)
      }
    })
  }
  const raise=rises(door)
  const split=door===doors.shangrila || door===doors.bluelock
  for(const j of side) {
    moving((time,active,open)=>{
      const slide=active===door ? open : 0
      const lift=raise ? slide*1.3 : split ? j*slide*.68 : 0
      const shift=raise ? 0 : slide*.66
      return [...doorPoint(door,j*(.299+shift),.11+lift,.105),angle]
    },()=>panel(j))
  }
  if(door===doors.onepiece || door===doors.overgeared || door===doors.fmab) {
    const wheel=door===doors.onepiece
    moving((time,active,open)=>[...doorPoint(door,0,2.079+(active===door ? open*.19 : 0),.368),angle,
      (wheel ? .25:-.35)*time+(active===door?open*3:0)],()=>{
      const radius=wheel ? .264:.216
      ring(0,0,0,radius,.033,wheel?timber:brass,16)
      for(let k=0;k<12;k++) {
        const a=k*PI/6
        rod([0,0,0],[.324*sin(a),.324*cos(a),0],.014,wheel?timber:brass,wheel ? .022:.046)
      }
      disk(0,0,.011,.058,glow)
    })
  }
}
