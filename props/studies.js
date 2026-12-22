// Details shared by the hinged, stamped and turned editions. The same part id
// is used for every mesh that moves with a hinge, even the smallest rivets.
const { PI, cos, sin } = Math
const [gap,gold,wood,red,black,paper,jade,ruby,seal,label,straw,ivory,steel,
  indigo,orange,green,yolk,pink,crimson,leather,silver,light] = Array.from({length:22},(_,i)=>i)
const sides=[-1,1]

export function fittings(mesh){
  const {turn,loft,tri}=mesh
  const rim=(rings,f,x=0,y=0)=>turn([x,y,0],'z',rings,f,64)
  function disk(x,y,z,r,f,n=32) {
    turn([x,y,z],'z',[[0,r],[0,0]],f,n)
  }
  function rivet(x,y,z,r,f){
    turn([x,y,z],'z',[[-.006,r],[.006,r],[r*.52,r*.7],[r*.61,0]],f,14)
  }
  // Rounded rectangular sections in the XY plane. Flat ends take ink cleanly.
  function plate(x,y,z,w,h,d,r,f) {
    const ring=(depth,s)=>{
      const points=[]
      for(let j=0;j<4;j++)for(let i=0;i<6;i++) {
        const a=(j+i/5)*PI/2
        points.push([x+(j===0||j===3?1:-1)*(w/2-r)+(r-s)*cos(a),
          y+(j<2?1:-1)*(h/2-r)+(r-s)*sin(a),z+depth])
      }
      return points
    }
    const e=Math.min(.019,r/2,d*.32)
    const rows=[ring(-d/2,e),ring(e-d/2,0),ring(d/2-e,0),ring(d/2,e)]
    loft(rows,f)
    for(const row of [rows[0],rows[3]])for(let i=2;i<row.length;i++)tri(row[0],row[i-1],row[i],f)
  }
  // Flattened links for chains and hanging eyes.
  function link(x,y,z,rx,ry,r,f,twist=0) {
    const rows=[]
    for(let i=0;i<=28;i++) {
      const t=2*PI*i/28
      rows.push(Array.from({length:8},(_,j)=>{
        const h=r*sin(j*PI/4),u=(rx+h)*cos(t),v=r*cos(j*PI/4)
        return [x+u*cos(twist)-v*sin(twist),y+(ry+h)*sin(t),z+v*cos(twist)+u*sin(twist)]
      }))
    }
    loft(rows,f)
  }
  return {...mesh,rim,disk,rivet,plate,link}
}

function zangetsu({turn,quad,loft,move}){
  // The wedge has a black spine, ground bevel and a second polished edge.
  const stations=[[-.59,-.106,.102],[-.508,-.266,.22],[-.324,-.324,.257],
    [.15,-.31,.26],[.43,-.294,.245],[.653,-.246,.212],[.92,-.109,.162],[1.13,.124,.125]]
  for(const s of sides) {
    const rings=stations.map(([x,heel,back])=>{
      const at=(t,z)=>[x,heel+(back-heel)*t,s*z*(x>1?.03:1)]
      return [at(0,0),at(.044,.018),at(.216,.04),at(.946,.04),at(1,.023),at(1,0)]
    })
    for(let i=1;i<rings.length;i++)for(let j=0;j<5;j++){
      quad(rings[i-1][j],rings[i][j],rings[i][j+1],rings[i-1][j+1],[ivory,silver,black,steel,gap][j])
    }
  }
  quad([-.496,-.177,-.041],[.49,-.177,-.041],[.49,.211,-.041],[-.496,.211,-.041],label)
  turn([0,0,0],'x',[[-1.152,0],[-1.152,.092],[-.53,.1],[-.53,0]],indigo)
  turn([0,0,0],'x',[[-.628,.112],[-.613,.137],[-.563,.137],[-.543,.107]],silver)
  for(let i=0;i<8;i++){
    const x=-1.14+i*.063
    turn([x,0,0],'x',[[0,.087],[.011,.111],[.054,.116],[.072,.09]],ivory,12)
  }
  move(1)
  const rows=[]
  for(let i=0;i<=36;i++){
    const t=i/36, x=-1.059+.94*t+.112*sin(5*t), y=-.05-.702*t+.063*sin(t*8)
    rows.push([[-1,-1],[-1,1],[1,1],[1,-1]].map(([k,j])=>[x+j*.054,y+j*(.044+.04*sin(t*6)),-.152*t+.011*k]))
  }
  loft(rows,ivory)
}

function phone({plate,box,turn,disk,rivet,move}){
  plate(0,-.418,0,.852,.89,.204,.134,black)
  plate(0,-.435,-.055,.884,.87,.141,.129,orange)
  plate(0,-.439,.088,.786,.756,.06,.12,steel)
  turn([0,0,.123],'x',[[-.45,0],[-.438,.085],[.438,.085],[.45,0]],steel)
  for(const s of sides){
    turn([.308*s,0,.123],'x',[[-.083,.089],[.083,.089]],orange)
    plate(.212*s,-.218,.133,.178,.105,.043,.045,black)
    box(.212*s,-.218,.157,.093,.027,.012,s<0?jade:red)
  }
  rivet(0,-.218,.134,.127,silver)
  rivet(0,-.218,.202,.084,black)
  for(let i=0;i<3;i++)for(let j=-1;j<3;j++){
    const x=(i-1)*.211,y=-.473-j*.119
    plate(x,y,.124,.184,.094,.049,.043,black)
    box(x,y,.15,.045,.02,.004,ivory,.001)
  }
  move(1)
  plate(0,.429,.003,.88,.854,.169,.129,orange)
  plate(0,.432,.082,.808,.804,.062,.1,black)
  plate(0,.435,.115,.716,.53,.024,.044,label)
  for(let i=-2;i<=2;i++)box(.046*i,.766,.116,.024,.052,.016,steel)
  plate(0,.432,-.082,.731,.723,.062,.117,black)
  disk(0,.429,-.114,.308,seal)
  for(const s of sides)box(s*.33,.436,-.116,.016,.43,.01,orange,.002)
}

function badge({box,plate,link,rivet,disk,move}){
  plate(0,-.12,0,1.24,1.32,.224,.19,black)
  plate(0,-.12,0,1.27,1.245,.164,.127,leather)
  plate(0,-.115,.118,1.14,1.142,.044,.123,gold)
  plate(0,-.115,.14,1.082,1.084,.022,.097,seal)
  plate(0,-.115,-.12,1.144,1.146,.053,.136,gold)
  plate(0,-.115,-.145,1.07,1.07,.037,.097,label)
  for(const s of sides){
    for(const u of sides)rivet(.47*s,-.115+.47*u,.154,.038,gold)
    for(let j=0;j<5;j++)box(.633*s,.19-.144*j,.041,.046,.069,.061,black)
  }
  link(0,.595,0,.152,.159,.05,gold)
  move(1)
  link(0,.779,0,.1,.152,.04,crimson,1.045)
}

function glove({loft,turn,move,plate,box}){
  // Padded knuckles and a separate curled thumb, with leather piping.
  function shape(sections,f){
    loft(sections.map(([x,y,z,w,d])=>Array.from({length:40},(_,i)=>{
      const a=i*PI/20
      return [x+w*cos(a),y,z+d*sin(a)]
    })),f)
  }
  shape([[0,-.426,0,.21,.2],[0,-.375,0,.447,.321],[0,-.29,.033,.456,.338],
    [.03,-.103,.026,.495,.39],[.104,.097,.023,.513,.419],[.103,.349,-.02,.534,.474],
    [.091,.556,-.029,.483,.43],[.071,.68,-.026,.394,.337],[.049,.789,-.019,.235,.225],
    [.036,.823,0,.116,.134],[.021,.84,0,0,0]],crimson)
  shape([[-.22,-.285,.074,.042,.062],[-.351,-.215,.101,.122,.163],[-.469,-.123,.133,.154,.212],
    [-.516,.044,.138,.178,.222],[-.566,.179,.057,.154,.205],[-.564,.219,.016,.136,.161],
    [-.536,.281,-.07,.075,.088],[-.536,.306,-.115,0,0]],crimson)
  for(let i=0;i<4;i++){
    const t=i*.035
    shape([[-.07,-.293+t,.338-t*.14,.06,.02],[-.04,-.287+t,.338+t*.15,.18,.01]],ruby)
  }
  for(const s of sides) {
    for(let i=0;i<4;i++){
      const y=-.23+i*.105
      turn([s*.092,y,-.352-i*.015],'z',[[0,.041],[-.03,.039],[-.03,.014],[-.024,.014]],gold,12)
      const rows=[[s*.096,y,-.386-i*.015],[-s*.096,y+.089,-.395-i*.015]]
      loft(rows.map(([x,Y,z])=>[[x,Y-.019,z],[x,Y+.019,z],[x,Y+.021,z-.019],[x,Y-.019,z-.017]]),ivory)
    }
  }
  plate(0,-.584,0,.955,.483,.669,.148,crimson)
  for(const y of [-.365,-.798])plate(0,y,0,.974,.066,.671,.031,black)
  plate(0,-.589,.332,.788,.341,.073,.068,ivory)
  plate(0,-.589,.37,.721,.284,.024,.021,seal)
  plate(0,-.584,-.33,.89,.38,.064,.062,label)
}

function bell({rim,plate,box,move,turn,rivet}){
  plate(-.044,-.139,-.289,1.434,1.3,.229,.175,black)
  plate(-.044,-.139,-.229,1.41,1.261,.16,.168,crimson)
  for(const s of sides)for(const d of sides)rivet(s*.593-.044,d*.531-.139,-.143,.053,silver)
  box(0,.098,-.15,1.268,.096,.246,black)
  move(1)
  rim([[-.077,.644],[-.067,.707],[-.026,.728],[.068,.727],[.204,.674],
    [.314,.557],[.381,.341],[.417,.106],[.417,0]],gold)
  rim([[.057,.733],[.076,.727],[.094,.718]],leather)
  rim([[.342,.485],[.362,.43]],crimson)
  rivet(0,0,.41,.163,black)
  rivet(0,0,.486,.086,silver)
  rim([[-.079,.648],[-.048,.609],[-.034,.587],[-.034,0]],label)
  move(2)
  turn([0,-.619,.407],'x',[[0,.055],[.734,.055]],silver)
  turn([.735,-.619,.407],'y',[[-.08,0],[-.08,.059],[.357,.067]],black)
  rivet(.735,-.262,.406,.144,black)
  rivet(0,-.619,.409,.084,gold)
}

function timer({rim,turn,disk,box,move,rivet}){
  rim([[-.135,0],[-.135,.632],[-.071,.724],[.106,.728],[.179,.669],[.179,.591],[.114,.578]],silver)
  rim([[.152,.682],[.192,.663],[.192,.629],[.183,.61]],crimson)
  rim([[.18,.625],[.16,.592],[.12,.575]],black)
  for(const s of sides)turn([s*.454,.47,0],'y',[[0,.101],[.165,.096],[.166,0]],black)
  move(1)
  disk(0,0,.106,.581,seal,72)
  disk(0,0,.052,.581,label,72)
  rim([[.052,.581],[.106,.581]],indigo)
  move(2)
  box(0,.142,.133,.036,.624,.014,crimson)
  rivet(0,0,.145,.076,gold)
  move(3)
  turn([0,.631,0],'y',[[0,.071],[.177,.074],[.18,.129],[.277,.129],[.289,.112],[.29,0]],crimson)
}

function casebag({box,plate,link,rivet,move}){
  // The leather halves are joined at the lower rail, like a Gladstone bag.
  for(const s of sides) {
    move(s>0?1:2)
    const z=s*.178
    plate(0,-.116,z,1.58,1.013,.33,.173,leather)
    plate(0,-.156,s*.298,1.484,.808,.143,.129,leather)
    plate(0,-.508,s*.328,1.438,.133,.115,.065,black)
    box(0,.387,z,1.408,.09,.282,gold,.021)
    for(const d of sides){
      plate(.483*d,-.132,s*.368,.145,.912,.074,.042,black)
      plate(.483*d,.211,s*.411,.174,.159,.04,.019,gold)
      plate(.483*d,.211,s*.439,.096,.117,.034,.013,leather)
      rivet(.483*d,-.493,s*.407,.033,gold)
      box(d*.538,-.661,z,.144,.123,.155,black,.023)
      rivet(.12*d,.462,z,.049,gold)
    }
    link(0,.407,z,.328,.318,.053,black)
    for(const d of sides)box(d*.329,.455,z,.141,.129,.118,gold,.03)
  }
  move(1)
  plate(0,-.049,.371,.54,.541,.067,.117,gold)
  plate(0,-.049,.408,.468,.468,.026,.083,seal)
  move(3)
  plate(0,.02,0,1.042,.717,.037,.026,paper)
  plate(0,.02,.02,.959,.594,.016,.018,label)
  plate(0,.353,.03,.337,.089,.056,.03,silver)
}

function book({box,turn,move,plate}){
  plate(0,0,-.109,1.194,1.456,.081,.05,indigo)
  plate(.021,0,-.019,1.072,1.348,.206,.032,paper)
  for(const z of [-.086,-.041,.02,.057])box(.556,.003,z,.008,1.282,.011,leather,.002)
  turn([-.555,0,-.008],'y',[[-.725,0],[-.725,.113],[.725,.113],[.725,0]],indigo)
  for(const s of sides)for(const y of [.53,.6])turn([-.555,s*y,0],'y',[[-.014,.114],[.014,.114]],gold)
  plate(.035,0,.088,1.018,1.289,.011,.015,label)
  move(1)
  plate(0,0,.133,1.184,1.461,.084,.049,indigo)
  plate(.021,0,.177,1.054,1.3,.011,.019,seal)
  for(const s of sides)for(const d of sides)plate(s*.513,d*.66,.182,.097,.076,.01,.021,gold)
}

function tape({plate,box,turn,rivet,move}){
  plate(0,0,0,1.657,1.091,.192,.061,black)
  plate(0,.079,0,1.556,.807,.204,.061,indigo)
  for(const s of sides){
    for(const d of sides)rivet(.736*s,.467*d,.096,.031,silver)
    for(const d of sides)rivet(.736*s,.467*d,-.129,.031,silver)
    for(let i=0;i<5;i++)box(.66*s,-.495+i*.021,0,.086,.009,.207,steel,.002)
    box(0,-.397,s*.115,1.096,.269,.069,black)
    for(const d of sides)turn([d*.349,-.42,.155*s],'z',[[0,.079],[0,.048]],steel,24)
  }
  plate(0,.08,.113,1.39,.712,.04,.052,seal)
  plate(0,.084,.136,1.027,.34,.026,.161,black)
  plate(0,.084,.153,.381,.243,.017,.05,paper)
  plate(0,.084,-.116,1.318,.682,.043,.041,label)
  for(const s of sides){
    move(s===-1?1:2)
    const x=s*.341
    turn([x,.082,.163],'z',[[0,.151],[.002,.156],[.021,.151],[.021,.083],[.011,.072]],ivory)
    for(let i=0;i<6;i++)rivet(x+.079*cos(i*PI/3),.082+.079*sin(i*PI/3),.175,.025,ivory)
  }
}

function watch({turn,link,rim,disk,move,rivet}){
  rim([[-.103,0],[-.115,.557],[-.102,.639],[-.07,.663],[.001,.679],[.059,.658],
    [.074,.611],[.071,.55]],silver)
  rim([[.041,.672],[.05,.679],[.054,.68],[.065,.651]],steel)
  rim([[.079,.605],[.086,.599],[.081,.541],[.065,.528]],gold)
  disk(0,0,.059,.543,label,72)
  turn([0,-.607,.076],'x',[[-.198,0],[-.192,.076],[.195,.076],[.2,0]],steel)
  turn([0,.6,0],'y',[[0,.087],[.148,.079],[.153,.11],[.205,.108],[.214,.093],[.214,0]],silver,14)
  link(0,.806,0,.173,.153,.041,silver)
  move(1)
  rim([[.092,0],[.093,.568],[.099,.631],[.126,.648],[.163,.633],[.189,.593],
    [.223,.513],[.232,.451],[.232,0]],silver)
  rim([[.207,.568],[.214,.554],[.216,.535]],steel)
  rim([[.225,.507],[.23,.499],[.234,.484]],steel)
  rim([[.086,.523],[.086,.541],[.089,.568]],gold)
  rim([[.085,0],[.085,.469],[.077,.503]],steel)
  disk(0,0,.234,.457,seal,72)
  for(let i=0;i<40;i++)rivet(.477*cos(i*.05*PI),.477*sin(i*.05*PI),.222,.014,steel)
  move(2)
  for(let j=0;j<12;j++){
    const t=j/11
    link(.126+.67*sin(t*2.15),.945-.898*t*t+.004*sin(j),-.056*t,.066,.081,.021,silver,j%2?1.11:.18)
  }
}

function journal({plate,box,turn,rivet,move}){
  // A folded lab note is slipped between the pages, behind the cover.
  plate(0,0,-.099,1.141,1.377,.08,.078,leather)
  plate(.036,0,-.057,1.041,1.285,.092,.032,paper)
  plate(.037,0,.066,1.039,1.277,.081,.037,paper)
  plate(0,0,.124,1.141,1.377,.077,.068,crimson)
  plate(.033,.035,.163,.899,1.072,.012,.014,seal)
  turn([-.517,0,0],'y',[[-.692,0],[-.684,.148],[.684,.148],[.692,0]],leather)
  for(const s of sides)for(const y of [.44,.56])turn([-.517,y*s,0],'y',[[-.022,.15],[.022,.15]],gold)
  for(const s of sides)for(const d of sides)plate(.475*s,d*.594,.169,.128,.116,.015,.029,gold)
  box(-.264,-.714,-.031,.076,.22,.022,indigo)
  move(1)
  plate(.021,.263,0,.864,.926,.019,.016,ivory)
  plate(.02,.296,.011,.811,.642,.009,.014,label)
  move(2)
  plate(.022,-.351,.044,1.224,.226,.312,.067,leather)
  plate(.313,-.35,.2,.21,.201,.068,.071,gold)
  rivet(.313,-.35,.245,.068,steel)
}

function circle({rim,disk,rivet,move,quad,box}){
  rim([[-.154,0],[-.154,.859],[-.091,.911],[-.052,.911],[.017,.852],[.017,0]],indigo)
  rim([[-.074,.909],[-.049,.917],[-.032,.897]],gold)
  move(1)
  rim([[.018,.682],[.049,.655],[.086,.684],[.094,.836],[.061,.864],[.017,.851]],black)
  for(const r of [.693,.824])rim([[.092,r-.013],[.111,r],[.098,r+.012]],gold)
  for(let i=0;i<30;i++){
    const x=.759*cos(i*PI/15),y=.759*sin(i*PI/15)
    rivet(x,y,.099,i%5===0?.077:.027,i%5===0?gold:light)
    if(i%5===0)rivet(x,y,.138,.047,ruby)
  }
  move(2)
  rim([[.023,.618],[.044,.656],[.08,.612],[.08,.57]],silver)
  rim([[.069,.576],[.073,.59],[.082,.603]],light)
  move(3)
  rim([[.011,.552],[.109,.554],[.135,.529],[.135,.483]],gold)
  disk(0,0,.131,.494,seal,72)
  disk(0,0,.012,.538,label,72)
}

export const studies={zangetsu,phone,badge,glove,bell,timer,casebag,book,tape,watch,journal,circle}
