import { entry, entrance, addresses } from './city-doors.js'

export const cinema=entry('KASSETTO CINEMA',3.08,6.09,1.91,1,'83223c','341e37','ffd27c')
cinema.theatre=true
const colours=[
  ['dd6444','1f344e','ffca56'],['126785','213e56','6fead7'],['723675','272149','ffa8e4'],
  ['137265','263249','efeb8e'],['424494','1a294a','a2deff'],['953d39','462544','ff9854']
]

// Address by library id. Two imported titles may share a design, never a door.
export function venues(shows,districts) {
  const sites=new Map(), reserved=new Set()
  const labels=[...addresses,cinema], annex=[]
  const width=5, depth=6.4
  for(const show of shows) {
    const site=Object.hasOwn(districts,show.kind) && districts[show.kind]
    if(site?.door && !reserved.has(site.door)) {
      reserved.add(site.door)
      sites.set(show.id,site)
      continue
    }
    const i=annex.length
    const x=28.6+width*(i%5), z=15.83+depth*Math.floor(i/5)
    let seed=0
    for(const letter of show.id) seed=(31*seed+letter.codePointAt(0))>>>0
    const door=entry(show.name.toUpperCase(),x,z,2.1,1,...colours[seed%colours.length])
    door.berth=true
    door.books=show.media==='manga'
    sites.set(show.id,{x,z:z-1,y:2.41,door})
    labels.push(door)
    annex.push(door)
  }
  return {sites,labels,annex,theatre:{x:cinema.x,y:3.74,z:4.3,door:cinema}}
}

// Pack the shop names beside the permanent adverts in the lower half of the sheet.
export function signRect(i,count) {
  const cols=Math.ceil(Math.sqrt(count/12))
  const w=Math.floor(1024/cols), h=Math.floor(1024/Math.ceil(count/cols))
  return {x:(i%cols)*w,y:1024+Math.floor(i/cols)*h,w,h}
}

export function pictureHouse(g) {
  const {block:b,rod,at,moving,face}=g
  const ruby='962743', gold='=e6a14a', light='+ffdf89', black='2b2138'
  at(cinema.x,0,cinema.z,0,()=>{
    b(.48,0,-2.61,5.75,2.57,4.35,'!803045')
    b(.48,2.57,-2.61,5.83,.133,4.43,black)
    b(0,0,-.52,4.46,2.36,.62,ruby)
    for(const j of [-1,1]) {
      b(j*1.73,0,-.092,1.22,2.3,.46,black)
      for(let k=0;k<4;k++) {
        const x=j*(1.17+.081*k)
        b(x,0,.178,.043,2.71-.1*k,.087,k%2 ? light : gold)
      }
      const x=j*1.86
      b(x,.43,.132,.789,1.1,.112,gold)
      face(j<0 ? 1 : 8,[[x-.36,.47,.194],[x+.36,.47,.194],[x+.36,1.49,.194],[x-.36,1.49,.194]])
      b(x,1.57,.14,.95,.1,.31,light)
      for(let k=0;k<3;k++) {
        const z=.4+k*.34
        b(j*.905,0,z,.086,.34,.086,gold)
        b(j*.905,.328,z,.124,.077,.124,light)
        if(k) rod([j*.905,.308,z],[j*.905,.308,z-.34],.024,ruby)
      }
    }
    b(0,.01,.886,1.685,.047,1.71,'a51b36')
    for(let i=0;i<3;i++) {
      b(0,1.834+i*.124,.031,4.78-i*.29,.113,.92-i*.087,i===1 ? ruby : black)
      b(0,1.838+i*.124,.502-i*.043,4.78-i*.29,.031,.034,light)
    }
    for(let i=-16;i<=16;i++) b(i*.138,1.946,.474,.068,.07,.057,light)
    for(let i=-3;i<=3;i++) {
      const h=1.86-Math.abs(i)*.187
      b(i*.42,2.21,-.57,.4,h,.61,ruby)
      b(i*.42,2.21,-.245,.085,h,.05,light)
    }
    for(const j of [-1,1]) {
      const x=j*.42
      rod([x,2.83,-.23],[x,2.83,.06],.414,gold,.414,20)
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3
        rod([x+.251*Math.cos(a),2.83+.251*Math.sin(a),.06],[x+.251*Math.cos(a),2.83+.251*Math.sin(a),.082],.081,black,.081,8)
      }
    }
    b(0,2.267,.034,1.144,.217,.17,black)
    b(0,2.302,.134,.91,.068,.02,light)
  })
  for(const j of [-1,1]) moving(t=>[cinema.x+j*.42,2.83,6.19,0,t*.7],()=>{
    for(let i=0;i<3;i++) {
      const x=.35*Math.cos(i*Math.PI/3), y=.35*Math.sin(i*Math.PI/3)
      rod([-x,-y,0],[x,y,0],.014,light)
    }
  })
  entrance(g,cinema,addresses.length)
}

export function waterfront(g,annex) {
  const {block:b,at,tower:c,face}=g
  for(const [i,door] of annex.entries()) {
    const {x,z,wall,trim,light,books}=door
    at(x,0,z,0,()=>{
      b(0,-.38,-.04,5,.36,6.4,'565972')
      b(0,-.02,-.04,5,.029,6.4,'#c7c0ad')
      b(0,.01,2.1,5,.016,1.47,'@45495e')
      for(let k=-2;k<=2;k++) b(k,.027,2.1,.56,.008,.047,'ffd77a')
      b(0,0,-1.58,4.23,2.05,2.21,'!'+wall)
      b(0,2.05,-1.58,4.42,.51,2.41,'%'+trim,books?3.5:1.9,.26)
      for(const j of [-1,1]) {
        const centre=1.575*j, brass='=d39651'
        b(centre,0,-.32,.99,1.91,.54,'!'+wall)
        face(books || j>0 ? 18 : 17,[[centre-.443,.266,.108],[centre+.443,.266,.108],[centre+.443,1.53,.108],[centre-.443,1.53,.108]])
        for(const k of [-1,1]) {
          const u=centre+.452*k
          c(u,.047,.124,.041,1.517,'^763e2a',.041,12)
          for(const h of [.066,.231,1.377]) c(u,h,.124,.051,.035,brass,.051,12)
        }
        b(centre,.173,.104,.963,.076,.25,'^7e4c32')
        b(centre,.249,.1,.97,.021,.259,brass)
        // Tailored canvas pulled over a bowed frame with a scalloped edge.
        for(let k=0;k<7;k++) {
          const x=centre-.51+k*.146, cloth=k%2 ? 'ffebbf' : wall
          const arc=(s,t)=>[x+s,1.43+.335*Math.cos(t*.15708),.09+.377*Math.sin(t*.15708)]
          for(let l=0;l<10;l++) {
            face(cloth,[arc(0,l),arc(.146,l),arc(.146,l+1),arc(0,l+1)])
            if(!k || k===6) {
              const offset=k===6?.146:0
              g.rod(arc(offset,l),arc(offset,l+1),.01,brass,.01,6)
            }
          }
          for(let l=0;l<6;l++) {
            const edge=n=>[x+n*.146/6,1.394-.048*Math.sin(Math.PI*n/6),.468]
            face(cloth,[arc(l*.146/6,10),arc((l+1)*.146/6,10),edge(l+1),edge(l)])
          }
        }
        c(centre,.02,.28,.138,.214,'!b96441',.178,20)
        c(centre,.205,.28,.19,.038,'^a55436',.19,20)
        for(let k=0;k<43;k++) {
          const a=k*2.4, r=.14+.127*Math.sin(k*4.32), h=.24+.236*(1-r/.27)+.086*Math.sin(k*3.93)
          const leaf=(w,d,y)=>[centre+Math.sin(a)*r*d+w*Math.cos(a),y,.28+Math.cos(a)*r*d-w*Math.sin(a)]
          const tip=leaf(0,1,h+.042), root=leaf(0,.15,.23)
          for(const side of [-1,1]) face(side>0?'&679345':'&387449',[root,leaf(.045*side,.61,h),tip,leaf(0,.6,h+.027)])
        }
        c(2.22*j,0,.7,.033,1.45,trim)
        g.sphere(2.22*j,1.47,.7,.107,'+'+light,.144,.107,16)
      }
      b(0,2.42,-1.61,.91,.22,.38,trim)
      b(0,2.64,-1.61,.94,.068,.42,'+'+light)
    })
    entrance(g,door,addresses.length+1+i)
  }
}
