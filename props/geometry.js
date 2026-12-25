import { studies, fittings } from './studies.js'
import * as models from './models.js'
import { library, kit } from './library.js'

// Axis convention: Y points up and Z comes out of the picture.
const { PI, cos, sin } = Math
const [gap, gold, wood, red, black, paper, jade, ruby, seal, label] = [0,1,2,3,4,5,6,7,8,9]

// "key" is one of the models, or a function that builds a new one with the same tools.
export function geometry(key) {
  let vertices = new Float32Array(1<<17), size = 0
  let part = 0, place = null

  // Runs for every corner of a model, so it does without small lists of its own.
  function corner(from, [x,y,z], own, i, j, k, finish) {
    if (own) {
      [i,j,k] = own
      if (place) {
        [i,j,k] = place([from[0]+i,from[1]+j,from[2]+k])
        i -= x
        j -= y
        k -= z
      }
    }
    vertices[size] = x
    vertices[size+1] = y
    vertices[size+2] = z
    vertices[size+3] = i
    vertices[size+4] = j
    vertices[size+5] = k
    vertices[size+6] = finish
    vertices[size+7] = part
    size += 8
  }
  // Without its own normals a triangle is flat.
  function tri(a,b,c,finish,normals) {
    const p = place ? place(a) : a, q = place ? place(b) : b, r = place ? place(c) : c
    const x = q[0]-p[0], y = q[1]-p[1], z = q[2]-p[2], u = r[0]-p[0], v = r[1]-p[1], w = r[2]-p[2]
    const i = y*w-z*v, j = z*u-x*w, k = x*v-y*u
    if (i*i+j*j+k*k < 1e-16) return
    if (size+24>vertices.length) {
      const more = new Float32Array(vertices.length*2)
      more.set(vertices)
      vertices = more
    }
    corner(a,p,normals?.[0],i,j,k,finish)
    corner(b,q,normals?.[1],i,j,k,finish)
    corner(c,r,normals?.[2],i,j,k,finish)
  }

  function quad(a,b,c,d,finish) {
    tri(a,b,c,finish)
    tri(a,c,d,finish)
  }

  function loft(rows, finish) {
    for(let i=1;i<rows.length;i++){
      const prev=rows[i-1], row=rows[i]
      for(let j=0;j<row.length;j++){
        const next=(j+1)%row.length
        quad(prev[j],prev[next],row[next],row[j],finish)
      }
    }
  }

  // Cylinders, beads, studs and spindles. Repeat the axial position for a flat step.
  function turn([x,y,z], axis, profile, finish, facets=24) {
    const sections=profile.map(([t,r]) => Array.from({length:facets}, (_,i)=>{
      const a=i*PI*2/facets, u=r*cos(a), v=r*sin(a)
      if(axis==='x')return [x+t,y+u,z+v]
      if(axis==='y')return [x+u,y+t,z+v]
      return [x+u,y+v,z+t]
    }))
    loft(sections,finish)
  }

  function box(x,y,z,w,h,d,f,e=.006) {
    function ring(t,W,D) {
      return [[-W,-D+e],[-W+e,-D],[W-e,-D],[W,-D+e],[W,D-e],[W-e,D],[-W+e,D],[-W,D-e]]
        .map(([u,v])=>[x+u,y+t,z+v])
    }
    const a=w/2, b=h/2, c=d/2
    const base=ring(-b,a-e,c-e), top=ring(b,a-e,c-e)
    loft([base,ring(-b+e,a,c),ring(b-e,a,c),top],f)
    for (const row of [base,top]) for(let i=2;i<8;i++)tri(row[0], row[i-1],row[i],f)
  }

  if (library[key] || typeof key==='function') {
    (library[key] ?? key)(kit(fittings({turn,box,loft,quad,tri,move:id=>{part=id},place:(...steps)=>{
      place = steps.length ? p => steps.reduce((spot,step) => step(spot),p) : null
    }})))
  } else if (studies[key]) {
    studies[key](fittings({turn,box,loft,quad,tri,move:id=>{part=id}}))
  } else if (models[key]) {
    models[key]({turn,box,loft,quad,tri,move:id=>{part=id}})
  } else if (key==='onepiece') {
    box(0,-.29,0,1.34,.59,.79,gap)
    for(let i=0;i<3;i++) box(0,-.485+.18*i,0,1.37,.176,.82,wood,.009)
    box(0,-.56,0,1.415,.077,.87,gold,.013)
    box(0,-.036,0,1.418,.062,.875,gold,.009)
    const rivet=[[0,.025],[.01,.026],[.02,.016],[.022,0]]
    for(const s of [-1,1]){
      for(const z of [-.32,.32]) box(.55*s,-.62,z,.19,.09,.19,black,.025)
      for(const [x,w] of [[.45,.107],[.67,.053]]) {
        box(x*s,-.3,0,x>.6?w-.006:w+.047,.567,.856,gap)
        box(x*s,-.3,0,w,.57,.889,gold,.01)
      }
      for(let i=0;i<3;i++) box(.698*s,-.485+.18*i,0,.013,.169,.615,wood,.003)
      for(const y of [-.515,-.32,-.117]) turn([s*.45,y,.445],'z',rivet,black,10)

      // Round bail and hinges on the carrying ends.
      for(const z of [-.15,.15]){
        box(.688*s,-.205,z,.067,.117,.094,black)
        turn([.72*s,-.206,z],'x',rivet.map(([t,r])=>[s*t,r]),gold,10)
      }
      const bail=[]
      for(let i=0;i<=24;i++) {
        const a=i*PI/24
        bail.push(Array.from({length:10},(_,k)=>{
          const b=k*PI/5, r=.15+.026*sin(b)
          return [s*(.722+.026*cos(b)),-.205-r*sin(a), r*cos(a)]
        }))
      }
      loft(bail,gold)
    }

    // Treasure sits under the lip and rises as the chest opens.
    part=2
    for(let i=-5;i<=5;i++) for(let j=-2;j<=2;j++){
      const x=.104*i, z=.102*j, h=.099-.19*x*x-.48*z*z+.027*sin(i+6*j)
      turn([x,h,z],'y',[[-.1,.067],[0,.067],[.01,.06],[.01,0]],gold,10)
    }
    for(const x of [-.31,.27,.12,-.15,.41,0]){
      const r=x===.12 ? .106 : .081
      turn([x,.088-.2*x*x,.185*sin(x*14)],'y',[[-.06,0],[.015,r],[.023,r],[.063,.033],[.063,0]],x<0?ruby:jade,7)
    }

    // A barrel-vaulted lid built from individually chamfered planks.
    part=1
    function arch(x,w,r,a,b,count,f){
      const rows=[]
      for(let i=0;i<=count;i++) {
        const t=a+(b-a)*i/count
        const reach=i===0||i===count?r-.008:r
        rows.push([[0,-w/2],[reach-.006,-w/2],[reach,-w/2+.006],[reach,w/2-.006],[reach-.006,w/2],[0,w/2]]
          .map(([d,u])=>[x+u,.042+d*sin(t),d*cos(t)]))
      }
      loft(rows,f)
    }
    arch(0,1.37,.398,0,PI,32,gap)
    for(let i=0;i<10;i++) arch(0,1.377,.415,i*PI/10+.004,(i+1)*PI/10-.004,3,wood)
    for(const s of [-1,1]){
      for(const [x,w] of [[.45,.109],[.677,.064]]) {
        arch(x*s,x>.6?w-.005:w+.048,.428,0,PI,30,gap)
        arch(x*s,w,.449,0,PI,30,gold)
      }
      for(let i=0;i<5;i++){
        const a=.235+i*.643
        turn([.45*s,.042+.448*sin(a),.448*cos(a)],'y',[[-.03,0],[0,.027],[.024,0]],black,10)
      }
      // Riveted semi-circular face under the rim.
      arch(s*.710,.012,.362,0,PI,30,wood)
      turn([s*.718,.182,0],'x',rivet.map(([t,r])=>[s*t,r*1.5]),gold,10)
    }
    box(0,.039,0,1.426,.073,.895,gold,.01)
    box(0,.008,0,1.317,.029,.789,gap)
    quad([-.645,-.009,-.379],[.645,-.009,-.379],[.645,-.009,.379],[-.645,-.009,.379],label)

    // The enamel lock escutcheon stays fixed to the front of the chest.
    part=0
    turn([0,-.21,.439],'z',[[-.038,.251],[.019,.251],[.025,0]],gap,36)
    turn([0,-.21,.439],'z',[[.021,.239],[.042,.239],[.054,.227],[.054,0]],gold,36)
    turn([0,-.21,.439],'z',[[.054,.204],[.059,.204],[.059,0]],seal,36)
  } else {
    // Illustrated outer wrapper. All the layers rotate together as it unwraps.
    turn([0,0,0],'x',[[-.686,0],[-.686,.323],[.686,.323],[.686,0]],paper,56)
    turn([0,0,0],'x',[[-.47,.328],[.47,.328]],seal,56)
    for(const s of [-1,1]) {
      function sleeve(f,...points) {
        turn([0,0,0],'x',points.map(([t,r])=>[s*t,r]),f,48)
      }
      sleeve(black,[.46,.32],[.464,.344],[.645,.344],[.653,.32])
      sleeve(red,[.5,.345],[.501,.348],[.608,.348],[.615,.344])
      sleeve(gold,[.449,.324],[.455,.341],[.468,.346],[.474,.338])
      sleeve(gold,[.633,.342],[.64,.35],[.656,.35],[.661,.32])
      for(const r of [.19,.223,.256,.289,.315])sleeve(wood,[.687,r],[.687,r+.009])
      sleeve(black,[.686,.175],[.728,.175],[.734,.14],[.734,0])
      sleeve(red,[.732,.124],[.887,.124],[.896,.109],[.896,0])
      sleeve(gold,[.746,.128],[.755,.142],[.785,.142],[.789,.124])
      sleeve(black,[.837,.124],[.844,.149],[.887,.149],[.91,.132],[.91,0])
      sleeve(gold,[.906,.089],[.92,.096],[.94,.075],[.941,0])
    }
    part=1
    for(let i=0;i<100;i++){
      const a=i*.01,b=a+.01
      quad([-.655,a,0],[.655,a,0],[.655,b,0],[-.655,b,0],label)
    }
    part=2
    turn([0,0,0],'x',[[-.673,.063],[.673,.063]],red)
    for(const s of [-1,1]) {
      turn([0,0,0],'x',[[.637,.06],[.65,.083],[.721,.083],[.731,0]].map(([x,r])=>[s*x,r]),black)
      turn([0,0,0],'x',[[.658,.083],[.663,.087],[.68,.087],[.684,.08]].map(([x,r])=>[s*x,r]),gold)
    }

    // Braided silk knot and loose tassel.
    part=3
    turn([0,0,0],'y',[[0,.03],[-.15,.029],[-.165,.051],[-.208,.055],[-.229,.028],[-.31,.036],[-.59,.099],[-.591,0]],red,12)
    turn([0,0,0],'y',[[-.1,.031],[-.108,.048],[-.14,.048],[-.143,.029]],gold,14)
    turn([0,0,0],'y',[[-.22,.04],[-.233,.057],[-.287,.057],[-.303,.035]],gold,14)
    for (let i=0;i<7;i++) {
      const t=i*.898
      tri([0,-.32,0],[.1*cos(t),-.654-.032*sin(3*t),.1*sin(t)],[.1*cos(t+1),-.576,.1*sin(t+1)],red)
    }
  }
  return vertices.slice(0,size)
}
