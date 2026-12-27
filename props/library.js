// The models of the shelf. They are built from the fittings of the tapes, and from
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

function trophy({lathe,box,plate,skin,prism,disk,rim,tube,rivet,move}) {
  const turn=(rows,metal=gold,n=56)=>lathe([0,0,0],'y',rows,metal,n)
  // Blue enamel plinth, little brass plate and turned stem
  box(0,-.726,0,.686,.251,.563,indigo,.038)
  box(0,-.844,0,.739,.064,.607,black,.023)
  box(0,-.801,0,.717,.022,.59,gold)
  box(0,-.619,0,.673,.042,.551,gold,.013)
  plate(0,-.709,.284,.434,.119,.021,.022,gold)
  for(const s of sides)rivet(.186*s,-.708,.295,.012,black)
  for(const i of [-1,0,1])prism(star(.09*i,-.708,i?.033:.046),.296,.3,.001,indigo)
  turn([[-.606,.269],[-.592,.281],[-.571,.272],[-.565,.241],[-.552,.237],[-.506,.16],
    [-.459,.114],[-.39,.093],[-.311,.088],[-.286,.095],[-.241,.132],[-.221,.133],[-.206,.11]])
  turn([[-.558,.242],[-.541,.247],[-.527,.219],[-.503,.17],[-.477,.148],[-.47,.112]],cobalt)
  turn([[-.433,.1],[-.419,.121],[-.401,.115],[-.395,.092]])
  turn([[-.34,.087],[-.327,.122],[-.308,.119],[-.301,.084]])
  turn([[-.223,.089],[-.209,.159],[-.165,.214],[-.127,.254],[-.081,.336],[-.011,.409],
    [.07,.466],[.166,.508],[.261,.535],[.454,.558],[.536,.583],[.631,.601],[.708,.605],
    [.751,.631],[.783,.61],[.782,.564],[.769,.547],[.689,.544],[.465,.522],[.402,.5],[.402,0]],gold,72)
  // Raised flutes around the foot of the bowl
  circle(24,a=>tube([[-.161,.207],[-.096,.317],[-.006,.41],[.089,.477],[.195,.512]].map(
    ([y,r])=>[sin(a)*r,y,cos(a)*r]),u=>.005+.019*sin(u*PI),gold,7,[cos(a),0,-sin(a)]))
  turn([[.561,.581],[.577,.597],[.682,.607],[.696,.6]],cobalt)
  turn([[.548,.58],[.552,.598],[.567,.606],[.579,.6],[.582,.588]])
  turn([[.686,.601],[.696,.623],[.708,.621],[.718,.605]])
  turn([[.727,.609],[.737,.637],[.765,.647],[.782,.63],[.791,.61],[.788,.569],[.781,.56]])
  turn([[.411,.503],[.448,.532],[.497,.532],[.508,.514],[.507,.498]],indigo)
  turn([[.505,.495],[.519,.503],[.516,.532],[.504,.537]])
  rim([[.49,.182],[.54,.21],[.564,.211],[.579,.194],[.578,.175]],gold,0,.36)
  disk(0,.36,.576,.176,seal,48)
  for(const s of sides){
    const handle=[[.542,.629],[.627,.645],[.704,.69],[.774,.702],[.831,.668],[.862,.61],
      [.86,.519],[.821,.424],[.751,.341],[.615,.239],[.554,.162],[.489,.117]]
    tube(handle.map(([x,y])=>[x*s,y,0]),u=>.032+.023*((1-u)**3+u**5),gold)
    lathe([.567*s,.629,0],'x',[[-.018,.084],[.034,.095],[.052,.07],[.062,.026]].map(([x,r])=>[x*s,r]),gold,24)
    // Tied satin streamers, lighter along the selvedge
    move(2)
    tube(range(0,2*PI,16,a=>[s*(.765-.011*sin(a)),.695+.057*sin(a),.058*cos(a)]),.031,cobalt,9,[1,0,0])
    for(const tail of sides) {
      const strip=u=>range(0,1,16,t=>[
        s*(.766+tail*.078*t+(.034+.023*t)*u+.036*cos(10*t)*t),
        .685-(tail>0?.81:.99)*t+.046*u*t**6,
        tail*(.065+.078*sin(PI*t)+.024*sin(11*t))+.031*u*cos(7*t)
      ])
      for(const [left,right,f] of [[-1,-.68,ivory],[-.68,1,cobalt]])skin([strip(left),strip(right)],f,true)
    }
    move(0)
  }
  // The number is enamelled onto the inner floor of the cup.
  move(1)
  disk(0,0,.506,.502,label,72)
}

// Magnetic pitch with a hinged play sheet and two rows of counters
function tactics({plate,box,turn,rivet,move}) {
  plate(0,-.045,0,1.58,1.12,.114,.082,indigo)
  plate(0,-.045,.061,1.42,.99,.019,.029,ivory)
  box(0,-.045,.074,1.35,.938,.008,label,.001)
  for(const s of sides){
    for(const y of [-.54,.431])rivet(s*.734,y,.055,.021,silver)
    turn([.42*s,.49,.108],'x',[[-.122,0],[-.122,.05],[.122,.05],[.122,0]],gold)
    box(.42*s,.502,.06,.187,.055,.116,steel)
  }
  move(1)
  plate(0,-.045,.114,1.48,1.019,.051,.035,gold)
  plate(0,-.045,.143,1.462,1.002,.013,.028,seal)
  plate(0,-.045,.084,1.421,.975,.013,.028,indigo)
  for(const x of [-.42,.42])box(x,.415,.148,.176,.088,.022,steel)
  for(const x of [-.58,.58])for(const y of [-.427,.337])rivet(x,y,.077,.034,gold)
  turn([0,-.045,.072],'z',[[0,.255],[.014,.255],[.014,.275],[0,.275]],gold,40)
  for(const x of [-.42,.42])plate(x,-.045,.074,.188,.026,.008,.01,gold)
  for(const s of sides)plate(s*.006,-.045+s*.115,.073,.102,.164,.009,.009,gold)
  for(const s of sides)for(const [x,y] of [[.59,0],[.33,.18],[.3,-.25],[.102,-.062],[.075,.279]]){
    const c=s===1?crimson:cobalt
    turn([x*s,y*s-.045,.148],'z',[[0,.054],[.023,.054],[.03,.047],[.03,0]],ivory)
    turn([x*s,y*s-.045,.178],'z',[[0,.044],[.011,.039],[.014,0]],c)
  }
}

// A striped football shirt on a hanger inside a steel locker
function locker({plate,box,prism,turn,move,rivet,tube}) {
  box(0,0,-.167,1,1.57,.082,indigo)
  for(const s of sides){
    box(s*.479,0,.014,.066,1.58,.44,steel)
    box(0,s*.767,.013,.976,.065,.445,silver)
    box(.37*s,-.817,0,.164,.094,.291,black)
    turn([-.45,.326*s,.232],'y',[[-.106,0],[-.106,.037],[.106,.037],[.106,0]],silver)
  }
  box(0,-.514,.035,.92,.032,.354,silver)
  tube([[-.427,.664,0],[.427,.664,0]],.02,gold)
  tube([[-.052,.663,.04],[0,.69,.04],[.041,.627,.04],[0,.562,.04],[-.353,.408,.04],[.353,.408,.04],[0,.562,.04]],.016,ivory)
  prism([[-.123,.526],[.123,.526],[.402,.39],[.419,.149],[.321,.122],[.321,-.396],[-.321,-.396],[-.321,.122],[-.419,.149],[-.402,.39]],-.003,.123,.009,crimson,label)
  for(const x of [-.264,.264])box(x,-.61,.061,.254,.118,.292,leather,.05)
  move(1)
  plate(0,.002,.259,.917,1.48,.073,.04,crimson)
  plate(0,.294,.306,.56,.154,.023,.02,seal)
  for(const y of [-.604,-.529,-.454,.455,.531,.607]){
    plate(0,y,.295,.539,.038,.03,.015,black)
    plate(0,y+.016,.312,.54,.017,.024,.008,steel)
  }
  plate(.308,-.03,.302,.117,.314,.03,.022,indigo)
  box(.305,-.015,.344,.05,.18,.079,silver,.017)
  rivet(.305,-.141,.319,.021,gold)
}

// A runic gate with independent brass rings and twin leaves
function portal({rim,disk,prism,rivet,plate,move}) {
  rim([[-.164,0],[-.161,.71],[-.124,.773],[.026,.773],[.063,.63],[.063,0]],indigo)
  disk(0,0,.073,.552,label,72)
  rim([[.045,.537],[.09,.537],[.108,.571],[.112,.597],[.046,.6]],light)
  plate(0,-.739,.004,1.217,.118,.458,.046,stone)
  plate(0,-.825,0,1.452,.09,.513,.037,gold)
  for(const s of sides){
    plate(.564*s,-.503,0,.227,.385,.329,.038,stone)
    for(const y of [-.65,-.384])plate(.566*s,y,.005,.257,.068,.37,.017,gold)
    move(s===1?1:2)
    prism(range(-PI/2,PI/2,40,a=>[s*.548*cos(a),.548*sin(a)]),.081,.119,.006,seal)
    for(const i of [0,1,2]) {
      const x=s*(.038+i*.178), y=Math.sqrt(.285-x*x)
      plate(x,0,.124,.019,2*y,.017,.008,gold)
      for(const sign of sides)rivet(x,sign*.77*y,.136,.021,gold)
    }
    prism([[0,.294],[.215*s,0],[0,-.294]],.13,.178,.012,gold)
    prism([[0,.206],[.138*s,0],[0,-.206]],.177,.223,.026,jade)
    move(0)
  }
  move(3)
  rim([[.063,.574],[.136,.58],[.146,.626],[.119,.674],[.086,.688],[.044,.666]],gold)
  rim([[.114,.606],[.148,.613],[.149,.65],[.105,.671]],violet)
  circle(24,(a,i)=>rivet(.632*sin(a),.632*cos(a),.154,i%3?.015:.029,i%3?gold:light))
  move(4)
  circle(12,(a,i)=>{
    const point=(r,u)=>[r*sin(a+u),r*cos(a+u)]
    prism([point(.672,-.214),point(.74,-.191),point(i%3?.796:.884,0),point(.74,.191),point(.672,.214)],-.121,.106,.019,stone)
    prism([point(.677,0),point(.737,-.092),point(i%3?.776:.851,0),point(.737,.092)],.104,.141,.008,gold)
    rivet(...point(.741,0),.143,.031,jade)
  })
}

// Sand drains into the lower bulb. The upper cap tips toward the reader.
function hourglass({lathe,turn,rim,prism,move,tube,disk}) {
  const turnSand=(rows,finish,n=48)=>lathe([0,0,0],'y',rows,finish,n)
  for(const s of sides) {
    turnSand([[0,.62],[.032,.663],[.057,.663],[.078,.57],[.134,.58],[.156,.632],[.187,.625],[.203,.54],[.203,0]].map(([h,r])=>[s*(.55+h),r]),gold)
    turnSand([[.61,.578],[.62,.601],[.677,.603],[.69,.583]].map(([h,r])=>[s*h,r]),violet)
    turnSand([[.01,.058],[.083,.095],[.209,.251],[.318,.35],[.39,.373],[.492,.339],[.548,.258],[.55,.18]].map(([h,r])=>[s*h,r]),globe)
    for(const side of sides){
      tube([[side*.516,s*.55,.08],[side*.477,s*.36,.08],[side*.453,s*.13,.08],[side*.453,0,.08]],.038,gold)
      for(const h of [.11,.388,.514])turn([side*(.452+h*.106),s*h,.08],'y',[[-.038,.04],[-.022,.069],[.022,.069],[.038,.04]],gold)
    }
  }
  turnSand([[-.053,.063],[-.032,.101],[.032,.101],[.053,.063]],gold)
  turnSand([[-.53,0],[-.491,.349],[-.401,.378],[-.369,.378],[-.282,0]],ember)
  move(1)
  turnSand([[.014,0],[.21,.23],[.337,.333],[.364,.342],[.364,0]],ember)
  move(2)
  turnSand([[-.335,.012],[.07,.012]],gold,10)
  move(3)
  rim([[.752,.52],[.774,.542],[.787,.552],[.787,.592],[.749,.609]],gold)
  disk(0,0,.784,.555,label,64)
  circle(12,a=>prism(star(.574*sin(a),.574*cos(a),.023),.786,.795,.001,crimson))
}

// A toothy summoning chest. The chapter is sewn into the tongue.
function mimic({box,plate,prism,turn,rivet,move}) {
  for(const s of sides){
    box(0,s*.231,0,1.37,.452,.833,leather,.068)
    box(0,s*.088,.402,1.31,.128,.072,black)
    for(const x of [-.553,.553]){
      box(x,s*.233,0,.126,.461,.868,gold,.024)
      for(const y of [.086,.374])rivet(x,y*s,.438,.03,black)
    }
    for(const y of [.044,.413])box(0,y*s,0,1.401,.082,.871,gold,.018)
    box(0,s*.016,.026,1.263,.036,.734,violet)
    for(let i=-4;i<=4;i++) {
      const x=i*.132+(s===1?.033:-.033)
      turn([x,0,s===1?.348:.251],'y',[[.067*s,.07],[-.012*s,.061],[-s*(Math.abs(i)===3?.168:.087),0]],ivory,8)
    }
    if(s===-1){
      for(const x of [-.531,.531])box(x,-.506,0,.199,.122,.69,steel,.033)
      plate(0,-.277,.453,.342,.223,.05,.054,gold)
      prism(star(0,-.273,.114,.41,4),.474,.497,.008,magenta)
      move(1)
    }
  }
  for(const s of sides) {
    const eye=[[.068,.183],[.445,.332],[.388,.152],[.193,.116]].map(([x,y])=>[s*x,y])
    prism(eye,.435,.462,.009,black)
    prism(eye.map(([x,y])=>[x*.78+s*.057,y*.74+.059]),.461,.48,.006,yolk)
    plate(s*.263,.199,.482,.044,.126,.019,.016,black)
  }
  move(2)
  plate(0,-.097,.013,.935,.568,.063,.078,magenta)
  plate(0,-.097,.046,.882,.515,.015,.055,label)
}

// Jointed fingers uncurl from the palm of a smith's glove
function gauntlet({box,plate,turn,move,rivet,prism}) {
  for(const [y,w,h,d,c] of [[-.591,.815,.43,.509,steel],[-.81,.934,.102,.557,gold],[-.71,.876,.107,.554,cobalt],[-.459,.846,.076,.52,gold]]){
    box(0,y,-.059,w,h,d,c,.032)
  }
  for(const x of [-.32,-.17,.17,.32])rivet(x,-.705,.221,.028,gold)
  prism([[0,-.8],[.151,-.621],[0,-.442],[-.151,-.621]],.2,.26,.018,gold)
  prism([[0,-.744],[.1,-.621],[0,-.499],[-.1,-.621]],.254,.306,.02,cobalt)
  plate(0,-.074,-.028,.989,.809,.391,.113,steel)
  plate(0,-.06,.169,.913,.65,.053,.092,gold)
  plate(0,-.06,.194,.865,.597,.034,.069,label)
  for(const s of sides)for(const y of [-.271,.143])rivet(s*.417,y,.212,.023,gold)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.242, len=[.24,.287,.267,.208][i]
    move(i+1)
    turn([x,.282,.097],'x',[[-.116,0],[-.115,.115],[.115,.115],[.116,0]],indigo)
    for(const [y,w,h,c] of [[.348,.235,.133,gold],[.408,.223,.181,silver],[.492,.217,.062,steel],[.539,.224,.059,gold]]){
      box(x,y,.098,w,h,.256,c,.024)
    }
    move(i+5)
    box(x,.547+len/2,.095,.209,len,.239,silver,.05)
    box(x,.574,.095,.219,.047,.245,indigo,.017)
    plate(x,.533+len*.6,.207,.142,.094,.035,.025,steel)
  }
  move(10)
  plate(0,-.067,.223,.879,.61,.018,.069,indigo)
  move(9)
  box(-.542,-.13,.164,.211,.413,.255,steel,.047)
  box(-.542,.033,.164,.237,.086,.275,gold,.021)
  box(-.542,.167,.164,.212,.222,.239,silver,.051)
  rivet(-.542,.135,.283,.042,cobalt)
}

// A firebrick hearth. The grate rides up under the hood.
function furnace({box,plate,rivet,move,prism,turn}) {
  box(0,-.165,0,1.256,1.143,.754,indigo,.041)
  box(0,.622,-.134,.536,.455,.472,stone,.022)
  for(const y of [.704,.829])box(0,y,-.134,.661,.074,.57,steel,.02)
  for(const s of sides){
    box(s*.473,-.784,0,.323,.124,.736,black,.023)
    for(let i=0;i<5;i++)box(.563*s,-.491+.18*i,.02,.237,.174,.866,i%2?leather:steel,.017)
    for(const y of [-.5,.219])rivet(.566*s,y,.46,.046,gold)
  }
  prism([[-.711,.297],[-.57,.471],[-.234,.618],[.234,.618],[.57,.471],[.711,.297]],-.42,.46,.028,steel)
  box(0,.328,.066,1.432,.095,1.042,gold,.016)
  plate(0,-.12,.384,.91,.722,.052,.09,label)
  for(const s of sides)box(s*.45,-.12,.422,.044,.748,.064,ember)
  move(1)
  plate(0,-.12,.435,.89,.731,.044,.055,leather)
  for(const y of [-.407,.156])box(0,y,.477,.89,.088,.058,steel,.021)
  for(let i=-3;i<=3;i++){
    box(i*.119,-.128,.461,.066,.456,.024,black,.011)
    box(i*.119,-.128,.477,.043,.388-.023*i*i,.017,ember,.008)
    for(const y of [-.407,.156])rivet(i*.119,y,.506,.021,gold)
  }
  move(0)
  box(0,-.64,0,1.436,.15,1.043,steel,.023)
  box(0,-.55,.406,1.126,.064,.276,gold,.015)
  for(let i=-4;i<=4;i++)rivet(i*.139,-.636,.521,.027,gold)
  move(2)
  turn([0,.447,.53],'z',[[0,.127],[.028,.134],[.053,.111],[.054,0]],gold)
  prism(star(0,.447,.097,.465,4),.585,.606,.005,crimson)
}

// A bronze star boss rotates on the shield's transverse axle
function buckler({rim,disk,prism,turn,rivet,move,tube}) {
  rim([[-.174,.61],[-.151,.813],[-.107,.877],[.042,.886],[.092,.839],[.119,.61],[-.174,.61]],gold)
  rim([[.111,.654],[.099,.819],[.134,.794],[.153,.687],[.111,.654]],jade)
  for(const s of sides){
    turn([s*.595,0,0],'x',[[-.054,.051],[.054,.051]],steel)
    tube([[s*.317,-.609,-.146],[s*.342,-.586,-.249],[s*.34,-.279,-.314],[s*.34,.279,-.314],[s*.342,.586,-.249],[s*.317,.609,-.146]],.042,leather)
  }
  circle(24,(a,i)=>{
    const point=(r,u)=>[r*sin(a+u),r*cos(a+u)]
    prism([point(.668,0),point(.747,-.079),point(.81,0),point(.747,.079)],.13,.163,.008,gold)
    rivet(...point(.741,0),.168,i%3?.026:.046,i%3?indigo:jade)
  })
  move(1)
  rim([[-.095,.56],[-.083,.595],[.081,.595],[.133,.562],[.128,0]],gold)
  disk(0,0,-.093,.57,label,64)
  disk(0,0,.139,.55,seal,64)
  prism(star(0,0,.543,.378,4),.136,.193,.018,gold)
  circle(4,a=>{
    const point=(r,u)=>[r*sin(a+u),r*cos(a+u)]
    prism([point(.507,0),point(.194,-.749),[0,0]],.193,.197,.001,ivory)
  })
  rim([[.187,.192],[.219,.166],[.234,.139],[.234,0]],gold)
  turn([0,0,.23],'z',[[0,.124],[.072,.075],[.08,0]],jade,9)
}

// Two curved daggers guarding the guild seal
function twinblades({move,place,prism,turn,rim,disk,rivet,quad}) {
  rim([[-.069,.482],[-.04,.569],[.032,.569],[.069,.482]],gold)
  rim([[-.018,.572],[.018,.572]],cobalt)
  disk(0,0,.068,.49,seal,56)
  disk(0,0,-.068,.49,label,56)
  circle(24,(a,i)=>rivet(.528*sin(a),.528*cos(a),.058,i%3?.014:.023,i%3?indigo:light))
  for(const s of sides) {
    move(s===1?1:2)
    place(([x,y,z])=>[x*s,y,z])
    const blade=[[0,-.36,.127],[0,-.265,.145],[.036,-.104,.13],[.066,.116,.106],[.081,.392,.075],[.052,.665,.038],[.018,.833,0]]
    for(const dir of sides){
      const shape=([x,y,w])=>[[x-w,y,0],[x-.66*w,y,w*.18*dir],[x+.23*w,y,w*.42*dir],[x+w,y,0]]
      for(let j=1;j<blade.length;j++){
        const a=shape(blade[j-1]),b=shape(blade[j])
        for(let i=0;i<3;i++)quad(a[i],a[i+1],b[i+1],b[i],[silver,s===1?jade:cobalt,steel][i])
      }
    }
    turn([0,0,0],'y',[[-.894,0],[-.854,.097],[-.794,.069],[-.357,.071],[-.352,0]],indigo)
    for(let i=0;i<6;i++)turn([0,-.798+.073*i,0],'y',[[0,.071],[.013,.079],[.025,.071]],i%2===0?gold:orange,16)
    turn([0,0,0],'y',[[-.905,0],[-.887,.075],[-.844,.104],[-.807,.067]],gold,8)
    prism([[-.231,-.266],[-.04,-.323],[.21,-.364],[.235,-.464],[.063,-.396],[-.19,-.37]],-.064,.064,.013,gold)
    prism([[0,-.188],[.101,-.367],[0,-.478],[-.101,-.367]],-.082,.082,.022,indigo)
    rivet(0,-.348,.092,.057,yolk)
    place()
  }
}

// The fractured beacon opens to expose the luminous heart
function waystone({move,turn,loft,prism,rivet}) {
  turn([0,0,0],'y',[[-.825,0],[-.82,.642],[-.745,.714],[-.689,.648],[-.603,.617],[-.58,.489],[-.563,0]],indigo,10)
  for(const y of [-.76,-.631])turn([0,y,0],'y',[[0,.618],[.015,.716],[.048,.681],[.052,.587]],gold,10)
  turn([0,-.574,0],'y',[[0,.459],[.02,.459],[.046,.379],[.046,0]],light)
  for(const s of sides){
    prism([[.491*s,-.62],[.622*s,-.372],[.768*s,-.28],[.694*s,-.607]],-.09,.128,.018,gold)
    rivet(.635*s,-.502,.137,.04,jade)
    move(s===1?1:2)
    const row=(y,w,d)=>[[0,y,d],[s*w*.658,y,.822*d],[s*w,y,.074*d],[s*w*.633,y,-.854*d],[0,y,-d]]
    const rows=[row(-.514,0,0),row(-.255,.367,.302),row(.431,.451,.306),row(.886,0,0)]
    loft(rows,jade)
    for(let j=1;j<rows.length;j++){
      const lo=rows[j-1],hi=rows[j]
      loft([[lo[4],lo[0]],[hi[4],hi[0]]],light)
    }
    prism([[0,.281],[.161,.066],[0,-.164]].map(([x,y])=>[s*x,y]),.252,.323,.012,gold)
    prism([[0,.192],[.096,.066],[0,-.066]].map(([x,y])=>[s*x,y]),.327,.349,.009,cobalt)
    move(0)
  }
  move(3)
  const hex=[[0,.598],[.445,.332],[.445,-.228],[0,-.495],[-.445,-.228],[-.445,.332]]
  prism(hex,-.083,.076,.027,gold)
  prism(hex.map(([x,y])=>[x*.913,y*.914]),.078,.091,.005,light,label)
}

// A snap case. The orange cover lifts sideways to expose the game card.
function cartridge({plate,box,turn,rivet,move}) {
  plate(0,0,-.088,1.336,1.526,.16,.085,indigo)
  plate(0,0,.003,1.16,1.312,.077,.066,black)
  plate(0,-.014,.06,1.029,1.055,.128,.045,cobalt)
  plate(0,.06,.133,.923,.765,.019,.04,label)
  box(0,-.472,.13,.739,.116,.02,indigo)
  for(let i=-6;i<=6;i++)box(.056*i,-.468,.147,.036,.092,.015,gold,.004)
  for(const side of sides){
    turn([-.593,.397*side,.091],'y',[[-.149,0],[-.149,.093],[.149,.093],[.149,0]],yolk)
    rivet(.579,.66*side,.012,.026,silver)
  }
  move(1)
  plate(.026,0,.215,1.232,1.456,.117,.088,yolk)
  plate(0,.088,.276,1.083,.855,.026,.072,indigo)
  plate(0,.088,.293,1.044,.806,.013,.046,seal)
  for(let i=-1;i<=1;i++)plate(0,-.501+.081*i,.276,.83,.038,.038,.014,orange)
  for(const s of sides)rivet(.482*s,.629,.273,.033,silver)
  plate(.623,-.012,.092,.119,.296,.21,.041,orange)
}

// Laces and studs. A number is moulded into the sole.
function cleat({skin,tube,turn,move,plate,ball}) {
  const shape=[[-.875,-.136,-.112,.021],[-.834,-.244,-.038,.163],[-.711,-.285,.004,.269],
    [-.501,-.296,.057,.342],[-.301,-.299,.133,.35],[-.112,-.299,.257,.325],
    [.118,-.299,.441,.294],[.242,-.299,.456,.275],[.384,-.299,.268,.258],
    [.569,-.299,.314,.273],[.705,-.299,.388,.251],[.789,-.286,.402,.206],[.842,-.213,.336,.125],[.861,-.104,.158,.024]]
  const section=([x,low,top,w],v=1)=>circle(32,a=>{
    const f=z=>Math.sign(z)*Math.pow(Math.abs(z),.69)
    return [x,(top+low)/2+f(sin(a))*(top-low)/2,w*v*f(cos(a))]
  })
  const shoe=(rows,color)=>{
    const cap=row=>row.map(()=>mix(row[0],row[16],.5))
    skin([cap(rows[0]),...rows,cap(rows.at(-1))],color)
  }
  shoe(shape.map(row=>section(row)),black)
  shoe(shape.map(([x,low,,w])=>section([x*1.004,low-.048,low+.118,w],1.022)),yolk)
  shoe(shape.map(([x,low,,w])=>section([x*1.008,low-.062,low+.047,w],1.024)),ivory)
  // Lining and seam around the ankle
  const rim=a=>[.5+.29*cos(a),.358+.045*cos(2*a),.195*sin(a)]
  tube(range(0,2*PI,42,rim),.041,yolk,9,[0,1,0])
  skin(range(0,1,8,d=>circle(42,a=>[.5+d*.295*cos(a),.331+.035*d+.044*d*cos(2*a),d*.197*sin(a)])),indigo)
  // Sample the upper so that the laces follow the instep
  const lace=(x,z)=>{
    const i=shape.findIndex(point=>point[0]>x)
    const a=shape[i-1],b=shape[i]
    const [,low,top,w]=mix(a,b,(x-a[0])/(b[0]-a[0]))
    const height=(1-Math.abs(z/w)**(2/.69))**(.69/2)
    return [x,(top+low)/2+height*(top-low)/2+.011,z]
  }
  for(const s of sides){
    // Rising stripes beside the laces
    for(let i=0;i<3;i++){
      const rows=range(0,1,12,t=>[-1,1].map(side=>[.27+.127*i-.539*t+.036*side,
        -.215+.261*t+.058*t*t,.005+s*(.271+.081*t+.014*sin(t*4.4)-.016*i*t)]))
      skin(rows,yolk,true)
    }
    for(let i=0;i<5;i++){
      const x=-.408+.109*i
      const cord=range(0,1,6,t=>lace(x+.096*t,.171*s*(1-2*t)))
      tube(cord,.016,ivory,8,[0,1,0])
      ball(cord[0],.027,[0,1,0],gold,gold,10)
    }
    for(const x of [-.69,-.51,-.323,-.112,.478,.687]){
      const z=x<-.43||x>.4 ? .167 : .263
      turn([x,-.3,z*s],'y',[[-.168,0],[-.168,.041],[-.146,.053],[-.044,.068],[-.038,.08],[.029,.076]],steel,12)
      turn([x,-.3,z*s],'y',[[-.122,.057],[-.067,.073],[-.041,.079]],yolk,12)
    }
  }
  tube([[.721,.305,0],[.778,.462,0],[.856,.459,0],[.819,.235,0]],.03,yolk)
  move(1)
  plate(-.029,0,.37,.866,.515,.045,.099,black)
  plate(-.029,0,.398,.839,.495,.017,.091,label)
}

// Polished referee's whistle on a two-tone cord
function whistle({rim,disk,plate,box,link,rivet,tube,move}) {
  const x=.274,y=.035
  const body=(rows,c)=>rim(rows,c,x,y)
  body([[-.234,0],[-.234,.43],[-.204,.488],[-.181,.5],[.177,.5],[.22,.473],[.232,.423],[.232,0]],silver)
  body([[-.176,.497],[-.124,.512],[.14,.512],[.189,.499]],steel)
  // Mouthpiece with a recess in the top
  plate(-.259,.265,0,1.15,.326,.398,.064,silver)
  box(-.816,.265,0,.089,.242,.433,steel,.037)
  box(-.86,.268,0,.011,.147,.311,black)
  box(-.247,.427,0,.201,.026,.325,black)
  plate(-.71,.222,.193,.055,.189,.041,.018,gold)
  for(const s of sides){
    const row=(t,d)=>[t*s,d]
    body([row(.188,.455),row(.222,.504),row(.254,.473),row(.272,.419),row(.236,.402)],gold)
    for(const i of [-1,1])rivet(x+i*.451,y,s*.258,.028,indigo)
  }
  link(.731,.4,0,.077,.124,.026,silver,.64)
  move(2)
  const cord=[[.743,.476,0],[.764,.628,0],[.683,.728,-.05],[.494,.737,-.165],[.188,.703,-.261],
    [-.257,.686,-.29],[-.576,.601,-.307],[-.742,.463,-.354],[-.779,.245,-.372],
    [-.77,-.094,-.323],[-.64,-.42,-.25],[-.372,-.627,-.21],[.032,-.701,-.192],
    [.411,-.669,-.216],[.696,-.503,-.21],[.814,-.177,-.089],[.797,.169,0],[.731,.464,0]]
  const loop=cord.flatMap((p,i)=>i===cord.length-1 ? [p] : [mix(cord[Math.max(i-1,0)],p,.804),mix(p,cord[i+1],.214)])
  tube(loop,.045,jade)
  tube(loop.map(([a,b,c])=>[a,b,c+.041]),.009,ivory)
  move(1)
  body([[-.039,.396],[-.022,.412],[.022,.412],[.041,.394]],steel)
  disk(x,y,.041,.401,seal,56)
  disk(x,y,-.041,.401,label,56)
}

// A football ground with four banks of lights and a scoreboard on folding supports
function pitch({skin,plate,box,turn,tube,move}) {
  const ring=(w,d,y)=>circle(80,a=>{
    const side=z=>Math.sign(z)*Math.pow(Math.abs(z),.604)
    return [w*side(cos(a)),y,d*side(sin(a))]
  })
  const tier=(a,b,color)=>skin([ring(...a),ring(...b)],color)
  tier([0,0,-.343],[.788,.561,-.343],indigo)
  tier([.788,.561,-.343],[.816,.585,-.309],silver)
  tier([.816,.585,-.309],[.894,.652,-.08],cobalt)
  tier([.894,.652,-.08],[.919,.676,-.048],ivory)
  tier([.919,.676,-.048],[.916,.676,-.003],steel)
  tier([.916,.676,-.003],[.834,.61,.006],ivory)
  for(let i=0;i<5;i++){
    const step=(u,h)=>[.834-u*.032,.61-u*.031,h]
    const y=.006-.041*i
    tier(step(i,y),step(i+1,y),[cobalt,ivory,cobalt,yolk,cobalt][i])
    tier(step(i+1,y),step(i+1,y-.041),indigo)
  }
  tier([.674,.455,-.199],[0,0,-.199],green)
  for(const x of [-1,1]){
    for(const z of [-1,1]){
      const a=.689*x,b=.462*z
      tube([[a,-.25,b],[a,.338,b]],.024,steel)
      box(a,.341,b,.216,.145,.06,indigo)
      for(const row of [-1,1])for(let i=-1;i<=1;i++)box(a+i*.062,.34+row*.032,b+.031,.052,.043,.033,ivory)
    }
    const a=.564*x
    tube([[a,-.182,-.104],[a,-.073,-.104],[a,-.073,.104],[a,-.182,.104]],.009,ivory,8,[1,0,0])
    for(let i=-3;i<=3;i++)tube([[a,-.076,.032*i],[a+.08*x,-.192,.032*i]],.005,ivory,6)
    box(.273*x,.011,-.54,.073,.201,.057,steel)
  }
  box(0,.044,-.513,1.203,.048,.118,indigo)
  box(0,.066,-.513,1.133,.014,.088,gold)
  move(1)
  plate(0,0,.176,1.209,.773,.022,.035,seal)
  move(2)
  plate(0,0,-.514,1.205,.784,.09,.062,indigo)
  plate(0,0,-.457,1.154,.745,.045,.038,yolk)
  plate(0,0,-.426,1.112,.698,.021,.029,label)
}

// A small grand piano. Its keys settle and the music stand folds up.
function piano({move,prism,turn,place,box,plate,tube,rivet}) {
  const shape=[[-.649,.389],[.651,.389],[.651,-.184],[.621,-.308],[.581,-.371],[.494,-.431],
    [.229,-.511],[.107,-.604],[.013,-.774],[-.103,-.919],[-.181,-.957],[-.342,-.97],
    [-.478,-.939],[-.578,-.864],[-.649,-.71]]
  const woodwork=(y,h,f,s=1)=>prism(shape.map(([x,z])=>[x*s,-z*s]),y,y+h,.01,f)
  place(around.x(-PI/2))
  woodwork(-.184,.292,glass)
  woodwork(-.182,.026,gold,1.008)
  woodwork(.107,.025,gold,1.005)
  woodwork(.131,.012,wood,.91)
  place()
  // Legs, casters and pedals
  for(const [x,z] of [[-.534,.341],[.534,.341],[-.399,-.691]]){
    turn([x,0,z],'y',[[-.725,0],[-.725,.044],[-.282,.079],[-.241,.108],[-.162,.108]],black,12)
    turn([x,0,z],'y',[[-.761,0],[-.761,.046],[-.741,.058],[-.661,.056],[-.653,.042]],gold)
    turn([x,0,z],'y',[[-.298,.07],[-.294,.096],[-.242,.105],[-.234,.09]],gold,12)
  }
  for(const x of [-.077,.077])box(x,-.37,.044,.035,.416,.058,gold)
  box(0,-.572,.048,.278,.091,.143,glass)
  for(const x of [-.075,0,.075])box(x,-.556,.16,.038,.043,.15,gold)
  for(let i=0;i<26;i++){
    const x=-.521+.041*i
    const end=Math.min(.823,.36+(.57-x)*.532)
    tube([[x,.146,.267],[x,.147,-end]],.006,gold,5,[0,1,0])
  }
  box(0,-.14,.453,1.285,.093,.37,glass)
  box(0,-.172,.635,1.257,.021,.029,gold)
  for(const x of [-.604,.604])box(x,-.064,.479,.081,.235,.335,black,.022)
  for(let i=0;i<21;i++){
    const x=-.53+i*.053
    move(i+2)
    box(x,-.067,.511,.048,.093,.259,ivory)
    if(![2,6].includes(i%7))box(x+.027,-.006,.472,.029,.052,.176,black)
  }
  move(0)
  box(0,.039,.368,1.117,.166,.064,glass)
  box(0,.108,.406,1.143,.021,.026,gold)
  for(const x of [-.206,.206])rivet(x,.036,.399,.018,gold)
  // Lid and prop stick
  place(around.x(-PI/2),around.z(.606),at(-.108,.515,-.183))
  woodwork(0,.041,glass)
  woodwork(-.012,.013,gold,1.013)
  place()
  tube([[.447,.122,-.247],[.334,.715,-.241]],.021,gold)
  move(1)
  plate(0,.419,.319,.967,.686,.054,.03,black)
  plate(0,.419,.354,.895,.65,.031,.023,label)
  box(0,.121,.394,1.003,.049,.156,gold)
}

// A magical flower. The two wreaths of petals bow independently.
function moonrose({skin,move,prism,rim,disk,rivet}) {
  rim([[-.272,0],[-.188,.387],[-.108,.506],[-.032,.511],[.012,.458]],gold)
  move(15)
  rim([[-.049,.463],[-.029,.495],[.028,.495],[.047,.465]],gold)
  disk(0,0,.046,.471,label,60)
  disk(0,0,-.048,.471,seal,60)
  move(0)
  circle(12,(a,i)=>{
    const point=(r,u)=>[r*sin(a+u),r*cos(a+u)]
    prism([point(.39,-.242),point(.601,-.144),point(i%2?.806:.929,.074),point(.57,.154),point(.389,.19)],-.157,-.102,.015,gold)
    prism([point(.404,-.169),point(.584,-.109),point(i%2?.741:.849,.061),point(.564,.127)],-.103,-.082,.009,indigo)
    rivet(...point(.668,.006),-.078,.028,violet)
  })
  for(let layer=0;layer<=1;layer++)circle(7,(a,i)=>{
    move(1+layer*7+i)
    // Each petal is a curled sheet with a contrasting fold along its lip.
    const leaf=(u,v)=>{
      const w=v*(.47+.11*sin(PI*u))+.129*u
      const r=.454+u*(.317-.086*layer)+.116*sin(PI*u)-.114*v*v*u
      const z=.086*layer+.032+.088*u-.091*v*u+.039*sin(PI*u)+.073*v*v
      return [r*sin(w),r*cos(w),z]
    }
    const row=u=>range(-1,1,12,v=>leaf(u,v))
    skin(range(0,.94,9,row),layer?magenta:violet,true)
    skin([row(.94),row(1)],layer?pink:magenta,true)
  })
}

// A gathered velvet bag. A gold coin surfaces as the drawstring slackens.
function purse({move,skin,tube,ball,rim,disk,rivet,prism}) {
  const rings=[[-.604,0],[-.591,.312],[-.545,.541],[-.404,.684],[-.118,.714],[.075,.637],
    [.241,.466],[.302,.342],[.377,.328],[.447,.358],[.63,.546],[.67,.531],[.591,.461],[.381,.278],[.269,.278],[.072,.454]]
  const body=(y,r)=>circle(84,a=>{
    const f=r*(1+(.029+.061*Math.max(0,y))*sin(9*a+.6*y)+.034*sin(14*a))
    return [f*cos(a),y+.061*Math.max(0,y)*sin(7*a),f*sin(a)*.821]
  })
  const rows=rings.map(pair=>body(...pair))
  skin(rows.slice(0,11),crimson)
  skin(rows.slice(10,12),gold)
  skin(rows.slice(11),indigo)
  for(const y of [.336,.395])tube(range(0,2*PI,38,a=>[.373*sin(a),y,.317*cos(a)]),.034,gold,8,[0,1,0])
  for(const s of sides){
    tube(range(0,2*PI,32,a=>[s*(.249-.246*cos(a)),.331+.123*sin(a)+.045*(1-cos(a)),.361+.023*sin(a)]),.029,gold,9)
    tube([[0,.357,.351],[s*.14,.257,.411],[s*.327,.154,.509],[s*.421,.087,.526]],.03,gold)
    ball([s*.419,.073,.521],.063,[0,1,0],gold)
    prism([[s*.421,.061],[s*.512,-.133],[s*.341,-.114]],.505,.561,.017,gold)
  }
  ball([0,.376,.366],.085,[0,1,0],gold)
  rim([[.545,.225],[.598,.29],[.642,.28],[.663,.237],[.663,0]],gold,0,-.199)
  rim([[.664,.237],[.678,.215],[.679,0]],indigo,0,-.199)
  prism(star(0,-.199,.204,.387,4),.681,.723,.013,gold)
  rivet(0,-.199,.722,.072,ruby)
  move(1)
  rim([[-.068,0],[-.068,.469],[-.048,.522],[.048,.522],[.068,.461]],gold)
  disk(0,0,.069,.458,label,52)
  circle(24,a=>rivet(.484*sin(a),.484*cos(a),.065,.017,leather))
}

export const library={
  twinblades,waystone,cartridge,cleat,whistle,pitch,piano,moonrose,purse,
  football,board,padlock,capsule,herocard,tower,anvil,helmet,headset,stamp,
  trophy,tactics,locker,portal,hourglass,mimic,gauntlet,furnace,buckler
}
