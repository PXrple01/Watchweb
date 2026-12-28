// Alternate edition props, drawn with the same meshes and materials as the originals.
const { PI, cos, sin } = Math
const [gap, gold, wood, red, black, paper, jade, ruby, seal, label,
  straw, porcelain, steel, indigo, broth, green, yolk, pink] = Array.from({length:18},(_,i)=>i)

export function compass({turn,tri,move}) {
  const rim=(profile,f)=>turn([0,0,0],'z',profile,f,72)
  rim([[-.128,.65],[-.096,.732],[.09,.732],[.122,.65]],black)
  for(const s of [-1,1]) {
    const face=(profile,f)=>rim(profile.map(([z,r])=>[s*z,r]),f)
    face([[.04,.726],[.058,.768],[.112,.768],[.151,.734],[.151,.681],[.117,.653],[.098,.632]],gold)
    face([[.15,.72],[.155,.712],[.155,.701],[.15,.697]],gap)
    face([[.096,.658],[.105,.631],[.105,.608],[.097,.589]],gold)
    if(s>0)face([[.099,.61],[.099,0]],seal)
  }

  // A stationary shackle carries the case. The dial turns on two brass pins.
  turn([0,0,0],'y',[[.73,.131],[.811,.129],[.836,.084],[.872,.091],[.881,0]],gold)
  turn([0,.963,0],'z',[[0,.106],[.029,.124],[.043,.152],[.021,.18],[-.021,.18],[-.043,.152],[-.029,.124],[0,.106]],gold,36)
  move(1)
  for(const s of [-1,1]){
    const tip=[0,s*.543,.112], peak=[0,0,.186]
    for(const d of [-1,1]){
      const corner=[d*.106,0,.111]
      tri(peak,corner,tip,s>0?red:paper)
      tri([0,0,.111],corner,tip,black)
    }
  }
  turn([0,0,0],'z',[[.102,.098],[.172,.104],[.205,.068],[.205,0]],gold,28)
  turn([0,0,0],'z',[[.201,.049],[.227,.034],[.24,0]],jade,9)
  move(2)
  rim([[-.068,.65],[-.068,0]],label)
}

export function hat({turn,tri}) {
  const spin=(profile,f=straw)=>turn([0,0,0],'y',profile,f,72)
  spin([[.014,.883],[-.003,.85],[-.046,.65],[-.057,.469],[-.052,.423],[.094,.405],[.164,0]])
  spin([[.013,.884],[.046,.861],[.022,.791],[-.012,.631],[.006,.461],[.28,.45],
    [.369,.423],[.461,.369],[.525,.296],[.57,.196],[.594,.1],[.6,0]])
  spin([[.004,.888],[.018,.908],[.04,.892],[.053,.866],[.049,.849]],wood)
  spin([[.009,.466],[.045,.489],[.18,.475],[.219,.46],[.211,.451]],red)
  spin([[.013,.468],[.016,.482],[.036,.49],[.04,.476]],ruby)
  spin([[-.052,.438],[-.051,.408],[-.012,.39],[.089,.401]],red)
  spin([[.026,.401],[.026,0]],label)
  // Short, hand-staggered straw ends break up the silhouette.
  for(let i=0;i<48;i++){
    const t=i*.412, h=.8+.24*sin(t*9)
    tri([.88*cos(t),.037,.88*sin(t)],[.881*cos(t+.026),.025,.881*sin(t+.026)],
        [(.928+.028*h)*cos(t+.031),.041+.029*sin(i*31),(.928+.028*h)*sin(t+.031)],straw)
  }
}

export function headband({turn,loft,quad,move}) {
  // A curved shinobi plate with folded cloth seams and six rivets.
  const bulge=x=>.2-.315*x*x
  function arc(radius,half,back,front,f) {
    const rows=[]
    for(let i=0;i<=40;i++) {
      const x=radius*(i/20-1), q=bulge(x)
      const h=half-(i===0||i===40?.04:0)
      rows.push([[x,h,q+back],[x,h,q+front],[x,-h,q+front],[x,-h,q+back]])
    }
    loft(rows,f)
    for (const edge of [rows[0],rows.at(-1)])quad(...edge,f)
  }
  arc(.813,.339,-.146,-.075,indigo)
  arc(.804,.304,-.158,-.061,indigo)
  arc(.637,.258,-.059,.024,black)
  arc(.629,.244,.024,.044,steel)
  arc(.62,.226,.044,.047,seal)
  arc(.628,.248,-.181,-.161,steel)
  arc(.608,.225,-.186,-.181,label)
  for(const s of [-1,1])for(const y of [-.157,0,.157]){
    turn([.553*s,y,bulge(.553)+.045],'z',[[-.018,.032],[.019,.032],[.022,0]],black,12)
    turn([.553*s,y,bulge(.553)+.045],'z',[[.019,.027],[.032,.025],[.043,.014],[.043,0]],steel,12)
  }
  for(const s of [-1,1]) {
    move(s===1?1:2)
    const rows=[]
    for(let i=0;i<=42;i++) {
      const t=i/42, x=s*(.721-.942*t+.26*sin(t*PI)), y=-.176-.668*t+.068*sin(t*PI*2)
      const z=bulge(.71)-.102-.152*sin(t*PI)
      rows.push([[-1,-1],[-1,0],[-1,1],[1,1],[1,0],[1,-1]].map(([k,j])=>[
        x+j*.107, y+.059*j-.111*t*t*j*j, z+.01*k+.034*j*j
      ]))
    }
    loft(rows,indigo)
  }
}

export function ramen({turn,box,loft,tri,move}) {
  const dish=(rows,f)=>turn([0,0,0],'y',rows,f,64)
  dish([[-.69,0],[-.69,.325],[-.599,.331],[-.565,.416],[-.486,.519],[-.277,.676],[-.046,.788],[.015,.794],[.024,.743],[-.201,.569]],porcelain)
  dish([[.023,.744],[.04,.761],[.034,.798],[-.045,.804],[-.052,.787]],red)
  dish([[-.074,.779],[-.208,.716]],seal)
  dish([[-.224,.715],[-.245,.699]],red)
  dish([[-.656,.328],[-.67,.33]],gold)
  dish([[-.031,.733],[-.031,0]],broth)
  // Scallions, a soft egg, roasted seaweed, and tangled noodles.
  for(let i=0;i<22;i++){
    const t=2.4*i,r=.425+.189*sin(i*9)
    turn([r*sin(t),-.024,r*cos(t)],'y',[[0,.058],[.049,.063],[.049,.032],[0,.031]],green,10)
  }
  for(let i=0;i<7;i++){
    const r=.26+.042*i
    const strand=[]
    for(let k=0;k<=70;k++){
      const t=k*.091
      strand.push(Array.from({length:6},(_,j)=>{
        const w=r+.019*cos(j*PI/3)+.033*sin(t*7)
        return [w*cos(t),-.012+.019*sin(j*PI/3)+.013*sin(t*4+i),w*sin(t)]
      }))
    }
    loft(strand,paper)
  }
  turn([-.382,.01,-.116],'y',[[-.088,.143],[.058,.203],[.075,.174],[.075,0]],porcelain,32)
  turn([-.382,.01,-.116],'y',[[.071,.11],[.099,.103],[.117,.061],[.119,0]],yolk,26)
  for(let i=0;i<2;i++)box(-.32+i*.242,.127,-.445,.228,.43,.031,black)

  // A fluted fish cake. The chopsticks lift it from the soup and turn it over.
  move(1)
  for(let i=0;i<80;i++){
    const edge=(j,z)=> {
      const t=j*PI/40,r=.295+.016*sin(16*t)
      return [cos(t)*r,sin(t)*r,z]
    }
    for(const s of [-1,1]){
      tri([0,0,s*.031],edge(i,s*.031),edge(i+1,s*.031),s===1?seal:label)
    }
    tri(edge(i,.031),edge(i+1,.031),edge(i,-.031),pink)
    tri(edge(i+1,-.031),edge(i+1,.031),edge(i,-.031),pink)
  }
  for(let i=0;i<2;i++){
    move(2+i)
    const stick=(rows,f)=>turn([0,0,0],'x',rows,f,12)
    stick([[0,0],[0,.014],[.816,.034],[.885,.03],[.892,0]],black)
    stick([[.587,.032],[.832,.036]],red)
    for (const x of [.606,.637,.817])stick([[x,.038],[x+.014,.038]],gold)
  }
}
