// The models of the manga shelf. They are built from the fittings of the tapes, and from
// rounded surfaces whose light flows over the edges of the triangles.
const { PI, cos, sin } = Math
const [gap,gold,wood,red,black,paper,jade,ruby,seal,label,straw,ivory,steel,
  indigo,orange,green,yolk,pink,crimson,leather,silver,light,
  cobalt,violet,magenta,ember,stone,glass,globe] = Array.from({length:29},(_,i)=>i)
const sides=[-1,1]

const add=(a,b)=>a.map((v,i)=>v+b[i])
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const times=(a,s)=>a.map(v=>v*s)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const unit=v=>times(v,1/(Math.hypot(...v)||1))
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0)
// Where the outside of a surface is, if one line on it runs from b to a and another from d to c.
// It is asked for every corner of a skin, so it does without small lists.
const outside=(a,b,c,d)=>{
  const x=a[0]-b[0], y=a[1]-b[1], z=a[2]-b[2], u=c[0]-d[0], v=c[1]-d[1], w=c[2]-d[2]
  const i=y*w-z*v, j=z*u-x*w, k=x*v-y*u, size=Math.hypot(i,j,k), s=1/size
  return size<1e-9?null:[i*s,j*s,k*s]
}
const range=(from,to,n,fn)=>Array.from({length:n+1},(_,i)=>fn(from+(to-from)*i/n,i))
const circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*2*PI/n,i))
// Places a finished piece somewhere else: turned around an axis, then moved.
const at=(x=0,y=0,z=0)=>p=>[p[0]+x,p[1]+y,p[2]+z]
const around={
  x:a=>([x,y,z])=>[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)],
  y:a=>([x,y,z])=>[x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)],
  z:a=>([x,y,z])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z]
}
const star=(x,y,r,inner=.46,n=5)=>circle(n*2,(a,i)=>[x+(i%2?inner:1)*r*sin(a),y+(i%2?inner:1)*r*cos(a)])
// An outline with round corners. Every corner is a point and its radius. Each point of the
// outline knows where outside is, so the edges of a body can be rounded evenly.
const outline=corners=>corners.flatMap(([a,b,r],i)=>{
  const p=[a,b], [before,after]=[corners.at(i-1),corners[(i+1)%corners.length]].map(q=>unit(sub(q.slice(0,2),p)))
  const half=Math.acos(dot(before,after))/2, c=add(p,times(unit(add(before,after)),r/sin(half)))
  const [from,to]=[before,after].map(way=>sub(add(p,times(way,r/Math.tan(half))),c))
  const turned=Math.atan2(from[0]*to[1]-from[1]*to[0],dot(from,to))
  return range(0,turned,6,t=>{
    const out=times([from[0]*cos(t)-from[1]*sin(t),from[0]*sin(t)+from[1]*cos(t)],1/r)
    return {out,p:add(c,times(out,r))}
  })
})
const flat=(w,d,r)=>outline([[w,d,r],[-w,d,r],[-w,-d,r],[w,-d,r]].reverse())

export function kit(mesh) {
  const {tri,loft}=mesh
  // Repeat a row for a sharp edge.
  function skin(rows,f,open=false) {
    const n=rows[0].length, last=rows.length-1
    const normals=rows.map((row,i)=>row.map((_,j)=>{
      const next=open?Math.min(n-1,j+1):(j+1)%n, before=open?Math.max(0,j-1):(j+n-1)%n
      return outside(rows[Math.min(last,i+1)][j],rows[Math.max(0,i-1)][j],row[next],row[before])
    }))
    // All points of a pole lie in one place. It looks where its neighbours look.
    normals.forEach((row,i)=>{
      if(!row.some(Boolean))row.fill(unit(normals[i?i-1:1].filter(Boolean).reduce(add)))
    })
    normals.forEach(row=>row.forEach((v,j)=>{ row[j]=v ?? row.find(Boolean) }))
    for(let i=1;i<=last;i++)for(let j=0;j<n-(open?1:0);j++) {
      const k=(j+1)%n
      tri(rows[i-1][j],rows[i-1][k],rows[i][k],f,[normals[i-1][j],normals[i-1][k],normals[i][k]])
      tri(rows[i-1][j],rows[i][k],rows[i][j],f,[normals[i-1][j],normals[i][k],normals[i][j]])
    }
  }
  const lathe=([x,y,z],axis,profile,f,n=40)=>skin(profile.map(([t,r])=>circle(n,a=>{
    const u=r*cos(a), v=r*sin(a)
    return axis==='x'?[x+t,y+u,z+v]:axis==='y'?[x+u,y+t,z+v]:[x+u,y+v,z+t]
  })),f)
  function tube(path,r,f,n=12,ref=[0,0,1]) {
    const rows=path.map((p,i)=>{
      const along=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]))
      const side=unit(cross(along,ref)), up=cross(side,along)
      const size=typeof r==='function'?r(i/(path.length-1)):r
      return circle(n,a=>p.map((v,k)=>v+size*(cos(a)*side[k]+sin(a)*up[k])))
    })
    skin(rows,f)
    for(const [row,p] of [[rows[0],path[0]],[rows.at(-1),path.at(-1)]])row.forEach((q,i)=>tri(p,q,row[(i+1)%n],f))
  }
  // A solid piece with any outline. e is the width of its ground edge.
  function prism(points,from,to,e,f,front=f,back=f) {
    const c=times(points.reduce(add),1/points.length), step=from<to?e:-e
    const ring=(z,s)=>points.map(p=>[...add(p,times(unit(sub(c,p)),s)),z])
    const rows=[ring(from,e),ring(from+step,0),ring(to-step,0),ring(to,e)]
    loft(rows,f)
    for(const [row,z,paint] of [[rows[0],from,back],[rows[3],to,front]])row.forEach((p,i)=>tri([...c,z],p,row[(i+1)%row.length],paint))
  }
  // A capsule or a pearl in two colours. Its axis can point anywhere.
  function ball(c,r,axis,top,bottom=top,n=18) {
    const up=unit(axis), u=unit(cross(up,Math.abs(up[1])<.9?[0,1,0]:[1,0,0])), v=cross(up,u)
    const row=a=>circle(n,b=>c.map((p,i)=>p+r*(cos(a)*up[i]+sin(a)*(cos(b)*u[i]+sin(b)*v[i]))))
    skin(range(0,PI/2,5,a=>row(a)),top)
    skin(range(PI/2,PI,5,a=>row(a)),bottom)
  }
  // A body with an outline and soft edges on both ends. "at" puts the outline into space.
  function solid(points,half,soft,f,at) {
    const ring=(t,inset)=>points.map(({p,out})=>at(add(p,times(out,-inset)),t))
    const bend=range(0,PI/2,5,a=>[half-soft+soft*sin(a),soft*(1-cos(a))])
    const rows=[...bend.map(([t,i])=>ring(-t,i)).reverse(),...bend.map(([t,i])=>ring(t,i))]
    skin(rows,f)
    const middle=times(points.map(({p})=>p).reduce(add),1/points.length)
    for(const [row,t] of [[rows[0],-half],[rows.at(-1),half]])loft([row,row.map(()=>at(middle,t))],f)
  }
  return {...mesh,skin,lathe,tube,prism,ball,solid,outline,flat}
}

function football({skin,loft,rim,disk,rivet,move}) {
  // Sewn like a real one: a pentagon on every corner of an icosahedron, a hexagon on
  // every face. The one in front opens like a flower.
  const R=.86, inside=R-.1, corners=[[0,0,1]]
  for(const s of [1,-1])for(let i=0;i<5;i++) {
    const a=PI/2+(s>0?0:PI/5)+i*PI*.4
    corners.push([.8944*cos(a),.8944*sin(a),.4472*s])
  }
  corners.push([0,0,-1])
  const near=(i,k)=>i!==k && Math.hypot(...sub(corners[i],corners[k]))<1.1
  const cut=(i,k)=>unit(mix(corners[i],corners[k],1/3))
  const six=(i,j,k)=>[cut(i,j),cut(j,i),cut(j,k),cut(k,j),cut(k,i),cut(i,k)]
  const edge=points=>points.flatMap((p,i)=>range(0,1,4,t=>unit(mix(p,points[(i+1)%points.length],t))).slice(0,-1))
  const rows=(outline,c,list)=>list.map(([s,r])=>outline.map(p=>times(unit(mix(c,p,s)),r)))
  function panel(outline,c,f,open) {
    skin(rows(outline,c,[[0,R],[.5,R],[.94,R]]),f,open)
    skin(rows(outline,c,[[.94,R],[.975,R-.014]]),f,open)
    skin(rows(outline,c,[[.975,R-.014],[1,R-.042]]),gap,open)
  }
  for(let i=1;i<12;i++) {
    const u=unit(cross(corners[i],[.3,.5,.8])), v=cross(corners[i],u)
    const angle=k=>Math.atan2(dot(corners[k],v),dot(corners[k],u))
    const five=corners.map((_,k)=>k).filter(k=>near(i,k)).sort((a,b)=>angle(a)-angle(b)).map(k=>cut(i,k))
    panel(edge(five),corners[i],black)
    for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++)if(near(i,j)&&near(j,k)&&near(i,k)) {
      const points=six(i,j,k)
      panel(edge(points),unit(points.reduce(add)),ivory)
    }
  }
  const pairs=range(0,4,4,i=>[1+i,1+(i+1)%5])
  const mouth=edge(pairs.flatMap(([j,k])=>[cut(j,0),cut(j,k),cut(k,j)]))
  loft([mouth.map(p=>times(p,R-.042)),mouth.map(p=>times(p,inside))],black)
  skin(range(.7,PI,10,a=>circle(40,b=>times([sin(a)*cos(b),sin(a)*sin(b),cos(a)],inside))),indigo)
  pairs.forEach(([j,k],i)=>{
    move(1+i)
    const points=six(0,j,k), c=unit(points.reduce(add))
    panel(edge(points),c,ivory)
    panel(range(0,1,4,t=>unit(mix(cut(0,j),cut(0,k),t))),corners[0],black,true)
    // The lining: leather again, with a blue piping around it
    const leaf=edge([corners[0],...points]), [d,e,g]=rows(leaf,c,[[.86,inside-.004],[.93,inside-.016],[1,inside]])
    skin(rows(edge(points),c,[[0,inside],[.5,inside],[.9,inside]]),ivory)
    const tip=edge([corners[0],cut(0,j),mix(cut(0,j),cut(0,k),.5),cut(0,k)]), m=unit(tip.reduce(add))
    skin(rows(tip,m,[[0,inside-.003],[.5,inside-.003],[.93,inside-.003]]),black)
    loft([d,e],cobalt)
    loft([e,g],cobalt)
    loft([g,leaf.map(p=>times(p,R-.042))],silver)
  })
  move(6)
  rim([[.16,0],[.16,.5],[.2,.56],[.32,.575],[.352,.56],[.352,.505],[.338,.498]],silver)
  disk(0,0,.34,.5,label,72)
  circle(30,(a,i)=>rivet(.533*sin(a),.533*cos(a),.352,.017,light))
}

function board({plate,rivet,lathe,tube,prism}) {
  // The sign of the fourth official, with a pole and two grips.
  plate(0,.16,0,1.7,1.16,.21,.19,black)
  plate(0,.16,0,1.76,1.22,.11,.22,cobalt)
  for(const s of sides) {
    plate(0,.16,s*.1,1.59,1.05,.036,.135,silver)
    plate(0,.16,s*.115,1.53,.99,.03,.11,s>0?seal:label)
    for(const x of sides)for(const y of sides)rivet(x*.804,.16+y*.535,s*.052,.024,silver)
    for(let i=0;i<13;i++)rivet((i-6)*.113,.16+.557,s*.106,.015,light)
    // Rubber grips
    const x=s*.86
    tube([[x,.5,0],[x+s*.07,.47,0],[x+s*.11,.4,0],[x+s*.115,.16,0],[x+s*.11,-.08,0],[x+s*.07,-.15,0],[x,-.18,0]],.038,silver)
    tube([[x+s*.112,.35,0],[x+s*.115,.16,0],[x+s*.112,-.03,0]],.058,black)
  }
  prism([[-.27,-.47],[.27,-.47],[.15,-.58],[-.15,-.58]],-.085,.085,.018,cobalt)
  lathe([0,0,0],'y',[[-.55,.075],[-.99,.075],[-.99,.075],[-.99,0]],silver,24)
  lathe([0,0,0],'y',[[-.655,0],[-.655,.1],[-.655,.1],[-.67,.112],[-.955,.112],[-.975,.1],[-.975,.1],[-.975,0]],black,24)
  for(let i=0;i<5;i++)lathe([0,-.7-i*.054,0],'y',[[-.012,.111],[0,.123],[.012,.111]],black,24)
}

function padlock({tri,plate,rivet,lathe,tube,rim,disk,box,move}) {
  plate(0,-.37,0,1.36,1.16,.36,.27,silver)
  plate(0,-.37,0,1.27,1.07,.47,.24,cobalt)
  plate(0,-.37,.22,1.17,.97,.06,.2,cobalt)
  for(const x of sides) {
    lathe([x*.41,.2,0],'y',[[-.02,.165],[.04,.165],[.04,.165],[.062,.145],[.062,.145],[.062,.09]],gold,28)
    for(const y of sides)rivet(x*.5,-.37+y*.4,.245,.034,gold)
  }
  // Window with four number wheels
  plate(0,-.38,.255,1.15,.56,.07,.085,gold)
  plate(0,-.38,.29,1.075,.485,.02,.05,gap)
  plate(0,.0,.25,.62,.14,.03,.045,seal)
  // Keyhole
  rim([[.23,0],[.23,.115],[.27,.115],[.285,.1],[.285,.07]],gold,0,-.775)
  disk(0,-.76,.279,.042,gap)
  box(0,-.8,.279,.036,.09,.004,gap,.001)
  for(let i=0;i<4;i++) {
    move(1+i)
    const x=(i-1.5)*.262, y=-.38, z=.12, r=.3, w=.123
    const point=(a,s)=>[x+s*w,y+r*cos(a),z+r*sin(a)], out=a=>[0,cos(a),sin(a)]
    circle(40,(a,k)=>{
      const b=a+PI/20, f=k<20?seal:label
      tri(point(a,-1),point(a,1),point(b,1),f,[out(a),out(a),out(b)])
      tri(point(a,-1),point(b,1),point(b,-1),f,[out(a),out(b),out(b)])
    })
    for(const s of sides)lathe([x,y,z],'x',[[s*w,r],[s*(w+.005),r-.007],[s*(w+.005),0]],steel)
  }
  move(5)
  tube([[-.41,.08,0],[-.41,.28,0],...range(PI,0,20,a=>[.41*cos(a),.45+.41*sin(a),0]),[.41,.28,0],[.41,.08,0]],.1,silver,20)
}

function capsule({skin,lathe,ball,plate,prism,rim,rivet,move}) {
  // A capsule machine with a round body, a glass globe and a crank.
  lathe([0,0,0],'y',[[-.985,0],[-.985,.56],[-.985,.56],[-.95,.59],[-.905,.59],[-.88,.55],[-.88,.55],[-.88,.4]],violet)
  lathe([0,0,0],'y',[[-.885,.51],[-.87,.535],[-.85,.51]],gold)
  lathe([0,0,0],'y',[[-.87,.505],[-.8,.49],[-.36,.47],[-.27,.49]],magenta)
  lathe([0,0,0],'y',[[-.28,.47],[-.265,.55],[-.265,.55],[-.24,.57],[-.19,.57],[-.165,.54],[-.165,.54],[-.15,.5],[-.15,.5],[-.15,0]],gold)
  plate(0,-.575,.4,.66,.5,.22,.09,violet)
  plate(0,-.35,.49,.54,.125,.06,.035,gold)
  plate(0,-.35,.52,.5,.09,.012,.025,seal)
  rim([[.49,.15],[.52,.15],[.53,.135],[.53,0]],silver,-.1,-.53)
  plate(.19,-.53,.51,.13,.2,.03,.03,silver)
  plate(.19,-.505,.526,.028,.12,.01,.012,gap)
  plate(0,-.755,.5,.36,.2,.05,.055,gold)
  plate(0,-.76,.522,.28,.135,.015,.04,gap)
  for(const x of sides)rivet(x*.285,-.755,.51,.024,gold)
  // Sixteen capsules, stacked as close as they would lie
  const paint=[magenta,gold,jade,violet,ruby,cobalt,orange]
  let count=0
  for(const [n,y,r,turned] of [[5,-.26,.232,.3],[7,-.02,.345,.24],[1,-.02,0,0],[3,.205,.17,.9]])circle(n,a=>{
    const i=count++
    ball([r*sin(a+turned),.31+y,r*cos(a+turned)],.137,[sin(i*2.4),.7*cos(i*1.7),cos(i*3.1)],paint[i*3%7],ivory,14)
  })
  lathe([0,.31,0],'y',range(-.475,.455,18,t=>[t,Math.sqrt(.25-t*t)]),globe,56)
  lathe([0,0,0],'y',[[.745,.28],[.75,.34],[.75,.34],[.775,.355],[.8,.34],[.8,.34],[.85,.27],[.885,.15],[.895,.05]],violet)
  lathe([0,0,0],'y',[[.74,.25],[.738,.345],[.75,.36],[.762,.345]],gold)
  ball([0,.925,0],.062,[0,1,0],gold)
  move(1)
  plate(-.1,-.53,.56,.27,.075,.075,.036,ivory)
  rivet(-.1,-.53,.59,.05,gold)
  // The capsule that falls out, twice as big as life
  const r=.43, bowl=(from,to,f)=>skin(range(from,to,8,a=>circle(36,b=>[r*sin(a)*cos(b),r*cos(a),r*sin(a)*sin(b)])),f)
  const lip=(y,f)=>lathe([0,y,0],'y',[[-.035,r],[-.03,r+.02],[-.03,r+.02],[.03,r+.02],[.03,r+.02],[.035,r],[.035,r-.03],[0,r-.03]],f,48)
  move(2)
  bowl(PI/2,PI,magenta)
  lip(-.02,gold)
  move(3)
  bowl(0,PI/2,ivory)
  lip(.02,gold)
  move(4)
  // Its ticket has a bite on both ends.
  const bite=s=>range(-PI/2,PI/2,8,a=>[s*(.585-.07*cos(a)),-s*.07*sin(a)])
  prism([[.545,.4],[-.545,.4],[-.585,.36],...bite(-1).reverse(),[-.585,-.36],[-.545,-.4],[.545,-.4],[.585,-.36],...bite(1).reverse(),[.585,.36]],-.016,.016,.006,ivory,label)
}

function herocard({tri,turn,prism,rivet,move}) {
  // Two layers of gold and enamel. The chapter is on the other side.
  const outline=k=>[[.45,.8],[-.45,.8],[-.58,.67],[-.58,-.67],[-.45,-.8],[.45,-.8],[.58,-.67],[.58,.67]].map(p=>times(p,k))
  prism(outline(1),-.055,.055,.02,gold)
  prism(outline(.925),-.07,.07,.01,violet)
  prism(outline(.85),-.08,.08,.008,gold,seal,label)
  for(const s of sides) {
    prism([[s*.56,.24],[s*.69,.12],[s*.635,0],[s*.69,-.12],[s*.56,-.24]],-.04,.04,.015,gold)
    for(const y of sides) {
      prism(circle(4,a=>[s*.515+.055*sin(a),y*.735+.055*cos(a)]),-.085,.085,.02,gold)
      rivet(s*.545,y*.36,.055,.022,magenta)
    }
  }
  prism(star(0,.82,.18),-.095,.095,.03,gold)
  turn([0,-.83,0],'z',[[-.1,0],[-.1,.05],[-.04,.1],[.04,.1],[.1,.05],[.1,0]],magenta,6)
  // A cut stone in the middle of the front
  turn([0,.02,.075],'z',[[0,.27],[.03,.27],[.05,.235],[.05,0]],gold,8)
  turn([0,.02,.075],'z',[[.045,.215],[.08,.205],[.14,.115],[.14,0]],magenta,8)
  for(let i=0;i<5;i++) {
    move(1+i)
    prism(star(.352-.176*i,-.5,.092),-.125,-.082,.02,gold)
  }
  // Rays of a rare card
  move(6)
  circle(28,(a,i)=>{
    // They all reach out over the edge of the card.
    const edge=Math.min(.6/Math.abs(sin(a)),.8/Math.abs(cos(a))), far=Math.min(1.03,edge+(i%2?.17:.34))
    const point=(r,b,z)=>[r*sin(a+b),r*cos(a+b),z]
    tri(point(far,0,0),point(.6*edge,-.1,0),point(.6*edge,0,.09),gold)
    tri(point(far,0,0),point(.6*edge,0,.09),point(.6*edge,.1,0),gold)
  })
}

function tower({lathe,turn,box,ball,prism,skin,move,place,rivet}) {
  // Three storeys turn around one axis. Their backs carry a slice of the number each.
  lathe([0,0,0],'y',[[-.99,0],[-.99,.77],[-.99,.77],[-.945,.77],[-.945,.77],[-.935,.71],[-.6,.665],[-.6,.665],[-.59,.7],[-.555,.7],[-.555,.7],[-.555,.2]],stone,56)
  for(let i=0;i<4;i++)lathe([0,-.54+.36*i,0],'y',[[-.02,.59],[-.013,.632],[-.013,.632],[.013,.632],[.013,.632],[.02,.59]],gold,56)
  for(let i=0;i<3;i++) {
    move(1+i)
    const y=-.54+.36*i
    lathe([0,y,0],'y',[[.01,.2],[.01,.6],[.35,.6],[.35,.2]],stone,56)
    for(const a of [-.78,0,.78]) {
      place(around.y(a+(i%2?.39:0)))
      prism(arch(0,y+.18,.17,.23),.57,.622,.012,gold)
      prism(arch(0,y+.18,.115,.175),.6,.632,.006,ember)
      box(0,y+.18,.635,.014,.17,.008,gold,.002)
      box(0,y+.17,.635,.11,.014,.008,gold,.002)
    }
    place()
    skin([.012,.348].map(h=>range(PI-1.2,PI+1.2,26,a=>[.614*sin(a),y+h,.614*cos(a)])),label,true)
  }
  move(0)
  lathe([0,0,0],'y',[[.55,.58],[.6,.7],[.6,.7],[.65,.7],[.65,.7],[.65,.1]],stone,56)
  for(let i=0;i<12;i++) {
    place(around.y(i*PI/6+PI/12))
    box(0,.685,.65,.18,.1,.09,stone,.012)
  }
  place()
  turn([0,0,0],'y',[[.64,.5],[.655,.545],[.7,.5],[.8,.28],[.9,.09],[.93,.045]],violet,12)
  ball([0,.95,0],.05,[0,1,0],gold)
  prism(arch(0,-.755,.45,.37),.62,.735,.02,gold)
  prism(arch(0,-.77,.36,.31),.7,.742,.004,ember)
  for(const s of sides) {
    move(s<0?4:5)
    // One half of the gate
    prism([[0,-.925],...arch(0,-.77,.356,.31).filter(([x])=>x>-.001)].map(([x,y])=>[s*x,y]),.75,.78,.006,wood)
    for(const y of [-.86,-.72])box(s*.09,y,.783,.16,.024,.012,gold,.003)
    rivet(s*.035,-.79,.785,.017,gold)
  }
}

// A window or a gate with a round top
function arch(x,y,w,h) {
  const r=w/2
  return [[x-r,y-h/2],[x+r,y-h/2],...range(0,PI,12,a=>[x+r*cos(a),y+h/2-r+r*sin(a)])]
}

function anvil({lathe,loft,quad,tri,skin,plate,prism,tube,rivet,move,place}) {
  // A tree trunk with an iron hoop
  lathe([0,0,0],'y',[[-.99,0],[-.99,.66],[-.99,.66],[-.94,.63],[-.8,.6],[-.78,.58],[-.78,.58],[-.78,0]],wood,40)
  lathe([0,-.88,0],'y',[[-.045,.6],[-.041,.647],[-.041,.647],[.041,.637],[.041,.637],[.045,.59]],black,40)
  circle(10,a=>{
    place(around.y(a+.3))
    rivet(0,-.88,.643,.024,gold)
  })
  place(at(0,-.15))
  // Sections from the feet to the face, every one a rectangle with ground corners
  const section=(y,w,d,c=.03,x=0)=>[[w-c,d],[w,d-c],[w,c-d],[w-c,-d],[c-w,-d],[-w,c-d],[-w,d-c],[c-w,d]].map(([u,v])=>[u+x,y,v])
  const body=[section(-.63,.44,.3),section(-.55,.44,.3),section(-.5,.33,.21),section(-.4,.235,.145),section(-.3,.235,.145),
    section(-.21,.36,.2),section(-.165,.47,.24),section(-.04,.47,.24)]
  loft(body,steel)
  loft([section(-.555,.455,.312),section(-.6,.455,.312)],black)
  loft([section(-.045,.5,.255),section(-.035,.515,.268),section(.0,.515,.268),section(.012,.5,.255)],silver)
  quad([-.49,.012,-.245],[.49,.012,-.245],[.49,.012,.245],[-.49,.012,.245],silver)
  // The horn on the left, a step and the heel on the right
  const horn=range(0,1,9,t=>{
    const r=.185*Math.sqrt(1-t*t*.97), y=-.15+.085*t
    return circle(20,a=>[-.46-.5*t,Math.min(.0,y+r*cos(a)*(cos(a)>0?.78:1)),r*sin(a)*.95])
  })
  skin(horn,silver)
  loft([[-.04,.47],[-.05,.66],[-.06,.68]].map(([y,x])=>[[x,.0,.2],[x,.0,-.2],[x,-.13,-.2],[x,-.13,.2]]),steel)
  quad([.68,.0,.2],[.68,.0,-.2],[.68,-.13,-.2],[.68,-.13,.2],steel)
  // The mark of the smith
  prism(circle(6,a=>[.13*sin(a),-.115+.075*cos(a)]),.23,.262,.008,gold)
  rivet(0,-.115,.262,.03,ruby)
  place()
  move(1)
  // The hammer. It turns around the end of its handle, at 0/0.
  tube([[0,0,0],[-.3,.012,0],[-.6,0,0],[-.98,0,0]],t=>.052-.012*sin(t*PI),leather,14)
  lathe([0,0,0],'x',[[-.02,0],[-.02,.06],[.03,.066],[.06,.05],[.06,.05],[.06,0]],gold,16)
  for(const x of [-.12,-.17,-.22])lathe([x,0,0],'x',[[-.018,.05],[0,.064],[.018,.05]],black,16)
  plate(-.9,0,0,.27,.34,.27,.05,black)
  for(const s of sides)plate(-.9,s*.205,0,.3,.13,.3,.045,steel)
  for(const s of sides)plate(-.9,s*.273,0,.27,.03,.27,.04,silver)
  plate(-.9,0,0,.3,.05,.3,.02,gold)
  move(2)
  // The hot plate on the anvil. The blow makes it jump and turn over.
  const sheet=[[.6,.33],[.52,.41],[-.52,.41],[-.6,.33],[-.6,-.33],[-.52,-.41],[.52,-.41],[.6,-.33]]
  prism(sheet,-.03,.03,.012,black)
  prism(sheet.map(p=>times(p,.95)),-.042,.042,.008,ember,seal,label)
  for(const z of sides) {
    if(z<0)place(around.y(PI))
    for(const x of sides)for(const y of sides)rivet(x*.515,y*.325,.044,.03,gold)
    place()
  }
  // Sparks wait inside the plate and fly from there.
  move(3)
  circle(34,(a,i)=>{
    const far=.018+.013*(i*7%5)/4, c=[far*sin(a),far*(.35+.65*Math.abs(cos(a*1.5))),far*cos(a)*.7], s=.0011+.0007*(i%3)
    const [x,y,z]=c
    for(const [u,v] of [[1,1],[1,-1],[-1,-1],[-1,1]]) {
      tri([x,y+2*s,z],[x+u*s,y,z+v*s],[x+v*s,y,z-u*s],i%3?ember:gold)
      tri([x,y-2*s,z],[x+u*s,y,z+v*s],[x+v*s,y,z-u*s],i%3?ember:gold)
    }
  })
}

function helmet({skin,plate,tube,ball,lathe,move,place}) {
  // Rows from the neck to the crown: height, half the width, front, back
  const shape=[[-.9,.5,.5,.5],[-.82,.47,.46,.48],[-.68,.465,.47,.5],[-.4,.515,.52,.55],[-.05,.545,.55,.6],[.2,.535,.54,.6],
    [.38,.49,.49,.55],[.52,.4,.4,.46],[.62,.28,.28,.34],[.68,.14,.14,.18],[.695,0,0,0]]
  const at=y=>{
    const i=Math.max(1,shape.findIndex(row=>row[0]>=y-1e-6)), a=shape[i-1], b=shape[i]
    return mix(a,b,(y-a[0])/(b[0]-a[0]))
  }
  const point=(y,a,k=1)=>{
    const [,w,front,back]=at(y)
    return [w*k*sin(a),y,(cos(a)>0?front:back)*k*cos(a)]
  }
  // Half of the opening for the face, as an angle around the head
  const low=-.6, high=.34, wide=1.03
  const face=y=>y<low||y>high?0:y>.02?wide*Math.sqrt(Math.max(0,1-((y-.02)/(high-.02))**2)):wide
  for(const [from,to,n] of [[-.9,low,4],[high,.695,9]])skin(range(from,to,n,y=>circle(44,a=>point(y,a))),steel)
  for(const [from,to,n] of [[low,.02,8],[.02,high,10]])skin(range(from,to,n,y=>range(face(y),2*PI-face(y),44,a=>point(y,a))),steel,true)
  // It is dark inside.
  skin(range(-.7,.45,8,y=>range(1.04,2*PI-1.04,24,a=>point(y,a,.94))),gap,true)
  const border=[...range(low,.02,8,y=>y),...range(.06,high,12,y=>y)]
  tube([...border.map(y=>point(y,face(y),1.004)),...border.reverse().slice(1).map(y=>point(y,-face(y),1.004))],.024,gold,10,[.01,.02,1])
  tube(range(-wide,wide,20,a=>point(low,a,1.004)),.024,gold,10,[0,1,0])
  lathe([0,0,0],'y',[[-.97,.45],[-.975,.55],[-.975,.55],[-.94,.575],[-.905,.55],[-.905,.55],[-.89,.49]],gold,48)
  for(const s of sides) {
    lathe([s*.53,.06,0],'x',[[0,.15],[s*.05,.15],[s*.07,.13],[s*.07,.13],[s*.07,0]],gold,28)
    lathe([s*.6,.06,0],'x',[[0,.08],[s*.03,.07],[s*.045,.03],[s*.045,0]],crimson,20)
  }
  // Golden ridge from the forehead to the neck and a plume behind it
  place(around.y(-PI/2))
  const comb=range(0,1,16,t=>{
    const a=.5+t*2.2
    return [.02-.575*cos(a)*1.02,.06+.655*sin(a)]
  })
  loftBand(comb,.05)
  function loftBand(points,h) {
    const inner=points, outer=points.map(([x,y])=>{ const d=unit([x,y-.06]); return [x+h*d[0],y+h*d[1]] })
    skin([inner.map(([x,y])=>[x,y,.035]),outer.map(([x,y])=>[x,y,.02])],gold,true)
    skin([outer.map(([x,y])=>[x,y,.02]),outer.map(([x,y])=>[x,y,-.02])],gold,true)
    skin([outer.map(([x,y])=>[x,y,-.02]),inner.map(([x,y])=>[x,y,-.035])],gold,true)
  }
  place()
  move(2)
  for(let k=-1;k<=1;k++) {
    const path=range(0,1,14,t=>[k*.1*t,.64+.24*sin(PI*Math.min(1,t*1.1))-.62*t*t,-.12-.36*t-.5*t*t])
    skin(path.map(([x,y,z],i)=>{
      const t=i/14, w=.09*Math.sqrt(sin(PI*Math.min(1,.12+t*.88)))+.004
      return circle(8,a=>[x+w*.8*cos(a),y+w*1.5*sin(a)*(1-.3*t),z])
    }),k?ruby:crimson)
  }
  move(1)
  // The visor with a slit for the eyes and holes for the breath
  const brow=range(-1.2,1.2,28,a=>a)
  const nose=(y,a)=>1.1+.2*(1-Math.min(1,Math.abs(a)/.95))**1.3*(1-Math.max(0,y)*1.2)
  const front=(y,a,k=1)=>{
    const [x,,z]=point(y,a)
    return [x*1.1*k,y,z*nose(y,a)*k]
  }
  const shell=(from,to,n,f,k)=>skin(range(from,to,n,y=>brow.map(a=>front(y,a,k))),f,true)
  shell(-.66,-.03,7,silver)
  shell(.09,.4,5,silver)
  shell(-.05,.11,2,gap,.965)
  // Its edge is one golden band.
  const tall=range(-.66,.4,14,y=>y)
  tube([...brow.map(a=>front(-.66,a,1.004)),...tall.slice(1).map(y=>front(y,1.2,1.004)),...brow.slice(0,-1).reverse().map(a=>front(.4,a,1.004)),
    ...tall.slice(0,-1).reverse().map(y=>front(y,-1.2,1.004))],.03,gold,10,[.02,.04,1])
  for(const y of [-.03,.09])tube(brow.map(a=>front(y,a,1.004)),.02,gold,8,[0,1,0])
  tube(range(-.66,-.03,8,y=>front(y,0,1.006)),.022,gold,8,[1,0,0])
  for(const s of sides) {
    for(const [a,y] of [[.3,-.18],[.5,-.18],[.7,-.18],[.3,-.31],[.5,-.31],[.7,-.31],[.4,-.44],[.6,-.44]])ball(front(y,s*a),.027,[0,0,1],gap,gap,8)
    tube(range(0,1,6,t=>mix(front(.03,s*1.2),[s*.6,.06,0],t)),.055,silver,10,[0,0,1])
  }
  move(3)
  plate(0,-.12,.2,.86,.9,.05,.2,gold)
  plate(0,-.12,.222,.8,.84,.03,.17,label)
}

function headset({skin,plate,box,rivet,lathe,move}) {
  plate(0,0,-.02,1.5,.96,.44,.3,ivory)
  plate(0,0,.09,1.55,1.01,.075,.32,red)
  plate(0,0,.19,1.45,.91,.14,.27,black)
  plate(0,0,.25,1.37,.83,.05,.23,glass)
  plate(0,-.01,-.29,1.36,.84,.17,.27,black)
  for(const s of sides) {
    // Cameras, vents and the joints of the strap
    for(const y of sides) {
      lathe([s*.61,y*.37,.262],'z',[[0,.05],[.018,.05],[.018,.05],[.026,.036],[.026,0]],black,20)
      rivet(s*.61,y*.37,.288,.018,light)
    }
    for(let i=0;i<4;i++)box(s*.755,.13-i*.085,-.09,.03,.035,.17,black,.008)
    lathe([s*.74,0,-.17],'x',[[0,.17],[s*.07,.165],[s*.085,.14],[s*.085,.14],[s*.085,0]],black,28)
    lathe([s*.815,0,-.17],'x',[[0,.08],[s*.02,.07],[s*.02,0]],red,20)
  }
  for(let i=0;i<3;i++)box(-.12+i*.12,.495,-.06,.075,.03,.09,i===1?red:black,.012)
  // One strap around the head, one over it
  const strap=(path,out,h,d,f)=>{
    const rows=path.map((p,i)=>{
      const along=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]))
      const n=unit(out(p)), side=unit(cross(along,n))
      return [[h,d],[h,-d],[-h,-d],[-h,d]].map(([u,v])=>p.map((x,k)=>x+u*side[k]+v*n[k]))
    })
    for(let j=0;j<4;j++)skin(rows.map(row=>[row[j],row[(j+1)%4]]),f,true)
  }
  const loop=range(0,PI,30,a=>[.8*cos(a),-.02*sin(a),-.17-.95*sin(a)])
  strap(loop,([x,,z])=>[x,0,z+.17],.095,.018,black)
  strap(loop.slice(3,-3).map(([x,y,z])=>[x*1.027,y,z-.017]),([x,,z])=>[x,0,z+.17],.02,.006,red)
  strap(range(.12,PI-.25,22,a=>[0,.33+.43*sin(a),-.62+.56*cos(a)]),([,y,z])=>[0,y-.25,z+.62],.085,.016,black)
  strap(loop.slice(11,-11).map(([x,y,z])=>[x*.97,y,z+.03]),([x,,z])=>[x,0,z+.17],.17,.035,red)
  move(1)
  plate(0,0,.283,1.3,.76,.012,.2,label)
}

// The number stamp of the lending library, see stamp.js. It stands on y=0, its base is two
// units wide and the display looks up to you. Part 1 is the handle, it gives way.
function stamp({solid,loft,lathe,turn,plate,rivet,move,place}) {
  const level=y=>([x,z],t)=>[x,y+t,z]
  solid(flat(.92,.66,.12),.07,.025,red,level(.07))
  solid(flat(1,.74,.16),.095,.05,black,level(.225))
  solid(flat(.93,.67,.14),.02,.012,silver,level(.335))
  // The case: a straight back, a round top and a sloping front
  solid(outline([[-.6,.33,.05],[-.6,1.74,.26],[.02,1.74,.2],[.6,.86,.12],[.6,.33,.05]]),.88,.1,gap,([z,y],x)=>[x,y,z])
  for(const s of sides)solid(outline([[-.42,.5,.1],[-.42,1.56,.16],[-.02,1.56,.14],[.42,.84,.1],[.42,.5,.1]]),.02,.015,steel,([z,y],x)=>[s*(.885+x),y,z])
  // Everything on the sloping front
  const slope=Math.atan2(.58,.88)
  place(around.x(-slope),at(0,1.3,.31))
  const frame=(w,h,r,z)=>flat(w,h,r).map(({p})=>[...p,z])
  loft([frame(.7,.36,.1,0),frame(.7,.36,.1,.05),frame(.685,.345,.09,.07),frame(.65,.31,.06,.07),frame(.635,.295,.05,.012)],black)
  plate(0,0,0,1.3,.62,.024,.07,seal)
  for(const s of sides)rivet(s*.785,.4,.012,.035,silver)
  place()
  // A knurled wheel on the right side sets the number.
  lathe([0,.98,-.08],'x',[[.88,.14],[.93,.14],[.93,.14],[.93,0]],silver,28)
  loft([[.92,.2],[.93,.215],[1.05,.215],[1.07,.19],[1.07,0]].map(([x,r])=>circle(72,(a,i)=>{
    const d=r-(i%2 && r>.2?.018:0)
    return [x,.98+d*cos(a),-.08+d*sin(a)]
  })),steel)
  lathe([0,1.72,-.29],'y',[[0,.26],[.03,.25],[.05,.2],[.05,.2],[.1,.19],[.12,.16],[.12,.16],[.12,.09]],silver,44)
  move(1)
  lathe([0,0,-.29],'y',[[1.4,.095],[2.2,.095]],silver,32)
  lathe([0,0,-.29],'y',[[2.06,.095],[2.06,.16],[2.08,.175],[2.12,.175],[2.14,.16],[2.14,.16],[2.14,.1]],silver,40)
  lathe([0,0,-.29],'y',[[2.14,.13],[2.17,.17],[2.21,.28],[2.27,.37],[2.34,.412],[2.42,.42],[2.51,.402],[2.6,.352],[2.67,.27],[2.715,.17],[2.735,.07],[2.738,0]],wood,56)
}

export const library={football,board,padlock,capsule,herocard,tower,anvil,helmet,headset,stamp}
