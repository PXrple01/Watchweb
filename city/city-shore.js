// Follow the outskirts from the stadium to the freight docks. Each cross
// section gives the inner edge, waterline, ridge height and amount of sand.
const outline=[
  [-10.3,15.2, -10.2,16.22,.04,0],
  [-11.5,15.5, -12.2,17.74,.22,.17],
  [-14,15.5, -14.46,18.16,.41,.26],
  [-17.2,15.6, -18.4,17.48,.21,.6],
  [-20.3,15.78, -21.4,18.34,.16,.98],
  [-22.2,15.68, -26.6,22.94,.26,1],
  [-23.65,15.4, -30.21,23.12,.28,1],
  [-23.68,13.8, -31.78,21.64,.24,1],
  [-23.69,11.98, -31.42,19.63,.19,1],
  [-23.6,10.5, -30.2,16.44,.15,1],
  [-23.57,9.15, -30.8,13.06,.14,1],
  [-23.61,7.67, -33.21,10.64,.23,1],
  [-26.97,7.56, -36.41,9.32,.19,1],
  [-27.61,5, -37.69,7.11,.14,1],
  [-27.56,2, -36.82,4.27,.14,1],
  [-27.58,-.34, -35.17,1.15,.25,1],
  [-31.78,-.57, -34.51,-2.62,.28,1],
  [-31.78,-4, -35.88,-5.24,.63,.54],
  [-31.78,-8.2, -37.21,-8.13,1.71,.04],
  [-31.73,-10.67, -36.49,-11.74,2.1,0],
  [-31.76,-13.6, -39.65,-14.5,3.54,.02],
  [-31.76,-15.86, -41.7,-19.7,4.07,0],
  [-30,-15.9, -38.72,-21.21,3.93,.01],
  [-27.41,-16, -35.96,-23.32,3.6,.01],
  [-27.43,-20.4, -33.53,-26.35,2.2,.09],
  [-27.42,-24.12, -32.41,-29.97,1.58,.13],
  [-24.19,-24.15, -28.07,-31.25,1.31,.27],
  [-22.38,-24.17, -25.64,-30.83,.8,.41],
  [-22.27,-28.11, -23.46,-30.69,.67,.67],
  [-18,-28.11, -19.62,-32.84,1.08,.44],
  [-15.36,-29.51, -14.75,-35.91,2.51,.01],
  [-11,-29.48, -9.74,-36.52,3.3,0],
  [-7.3,-29.49, -5.57,-34.75,2.25,.04],
  [-3.45,-29.47, -.6,-33.5,1.74,.13],
  [2.4,-29.54, 4.77,-31.51,.59,.63],
  [9,-29.51, 10.96,-31.96,.79,.38],
  [11.4,-28.05, 14.5,-33.65,1.17,.09],
  [14.96,-28.11, 20.86,-31.32,1.48,.31],
  [22.27,-28, 23.88,-29.54,.51,.73],
  [22.37,-24.19, 25.56,-27.5,.51,.82],
  [27.5,-24.1, 29.79,-25.99,.92,.3],
  [27.54,-21, 33.15,-21.59,1.21,.04],
  [27.65,-16, 29.83,-16,.54,.73],
  [27.66,-11.8, 30.98,-12.47,.72,1],
  [27.64,-8, 35.9,-11.22,1.46,.57],
  [31.76,-7.77, 41.53,-8.46,2,.05],
  [31.77,-4, 43.76,-4.42,3.05,.01],
  [31.78,-1.34, 41.47,-3.15,2.54,.03],
  [31.8,1.14, 38.63,-3.63,1.89,.12],
  [31.76,3.48, 35.79,-.56,.86,.54],
  [31.77,6.4, 34.84,4.53,.39,.83],
  [31.77,7.81, 35.45,8.72,.69,.34],
  [30.74,9.92, 34.06,11.93,1.17,.02],
  [30.68,12.32, 32.89,13.44,.74,.02],
  [30.71,12.42, 31.25,12.53,.04,0]
]

export function shore({at,block,face,tower,sphere,random},{tree,flag}) {
  const {min,max,sin,cos,PI}=Math
  const pick=list=>list[Math.floor(random()*list.length)]
  const grass=['71a641','74ac40','78ae46','72a844']
  const stone=['536175','66697b','786e69','746657']
  const sand=['f2cc82','f6d692','f7d08b']
  // Leave wide stretches of open sand between small, staggered groups.
  const palms=new Map([[27,.94],[29,.63],[30,1.21],[44,1.11],[45,.74],[58,.84],[59,1.04],[69,.67],[71,1.15],[74,.95]])
  const umbrellas=new Map([[31,'ef4728'],[34,'0ea9ad'],[42,'f99219'],[51,'eb3138'],[54,'176ebb'],[64,'f89618'],[67,'ef4728']])
  function parasol(tint) {
    tower(0,-.074,0,.033,.78,'895229',.03,5)
    const edge=i=>[.61*sin(i*PI/6),.65,.61*cos(i*PI/6)]
    for(let i=0;i<12;i++) face(i%2?tint:'fff9e2',[edge(i),edge(i+1),[0,.96,0]],[0,0,0])
    block(.14,.016,-.09,.34,.044,1.08,tint)
    block(.14,.062,.27,.34,.04,.16,'fffaf0')
  }
  const point=(k,t)=>outline[k].map((a,i)=>{
    const b=outline[k+1][i]
    const before=outline[max(0,k-1)][i], after=outline[min(k+2,outline.length-1)][i]
    if(i<2) return a+t*(b-a)
    return a+(b-a)*t*t*(3-2*t)+.5*t*(1-t)*((b-before)*(1-t)-(after-a)*t)
  })
  let last
  for(let k=0;k<outline.length-1;k++) {
    for(let j=0;j<5;j++) {
      const [x,z,u,v,h,s]=point(k,j/5)
      const dx=u-x, dz=v-z
      const pos=(f,y)=>[x+dx*f,y,z+dz*f]
      const distance=k+j/5, span=Math.hypot(dx,dz)
      const beach=distance>=3.65 && distance<16.75
      const peak=h*(.96+.06*sin(distance*3.75)+.035*random())
      const rim=beach ? 1+.013*sin(distance*4.2) : .962+.074*random()
      const a=beach ? .16+.041*sin(distance*2) : .48-.18*s
      const b=beach ? .29+.041*sin(distance*2) : .73-.28*s
      const d=beach ? .59 : .86-.23*s
      const track=a*(.59+.157*sin(distance*1.61)+.082*sin(distance*2.7))
      const half=min(a*.094,.114/span)
      const slope=f=>pos(f,-.025+(peak*.84+.025)*f/a)
      const row=[slope(0),slope(track-half),slope(track+half),slope(a),
        pos(b,peak),pos(d,peak*.73),pos(rim-.073,-.16),pos(rim,-.277)]
      if(last) {
        for(let i=0;i<row.length-1;i++) {
          const palette=i===6 || (i>=4 && s>.68) || (i===5 && s>.4) ? sand : i>=5 ? stone : grass
          const material=beach && i>=3 || palette===sand ? '$' : i!==1 && palette===grass ? '&' : ''
          const colour=material+(beach && i>=3 ? ['eab868','f7d28a','ffe19d','d99b58'][i-3] :
            i===1 ? 'ddba7c' : pick(palette))
          const inside=[x,-10,z]
          face(colour,[last[i],last[i+1],row[i]],inside)
          face(colour,[row[i],last[i+1],row[i+1]],inside)
        }
      }
      last=row
      if(span<1.6 || k===0 || k===outline.length-2) continue
      if(beach) {
        const index=k*5+j
        if(palms.has(index)) {
          const f=a+random()*(b-a)
          tree(...pos(f,peak*.88-.04),palms.get(index),'palm')
        }
        if(umbrellas.has(index)) {
          const f=.42+random()*.168
          const p=pos(f,peak*(1-.27*(f-b)/(d-b)))
          at(...p,-.5+random(),()=>parasol(umbrellas.get(index)))
        }
        continue
      }
      if(s<.6 && random()>.29) {
        const r=.18+random()*min(1.02,h*.55)
        sphere(...pos(rim-.05,-.2),r,pick(stone),r*(.8+random()),r*.84,6)
      }
      if(s>.66 && j===2 && span>3.7) {
        const [px,y,pz]=pos((d+rim-.073)*.5,peak*.365-.106)
        tower(px,y,pz,.032,.53,'a86541',.026,5)
        tower(px,y+.53,pz,.39,.22,pick(['e74636','ff9824','129dad']),.04,8)
      }
      // Patches of woodland separated by clearings, with trees set back
      // from the cliff instead of tracing the edge of the water.
      const cover=.46+.27*sin(distance*2.39)+.17*cos(distance*4.5)
      if(span>2.7 && random()<cover) {
        const f=track+half+random()*(b-track-half)
        const p=f<a ? slope(f) : pos(f,peak*(.84+.16*(f-a)/(b-a)))
        const size=min(1.59,.48+.054*span+random()*.67)
        tree(p[0],p[1]-.13,p[2],size,random()>.42 ? 'pine' : 'oak')
        if(span>5.3 && random()>.36) {
          const q=slope((track-half)*(.43+.51*random()))
          tree(q[0],q[1]-.08,q[2],size*.7,random()>.81 ? 'pink' : 'oak')
        }
      }
      if(span>5 && random()>.33) {
        const p=slope(track+(a-track)*(.21+.56*random()))
        sphere(...p,.42,pick(['336749','679936','426f41']),.4,.51,5)
      }
    }
  }
  // An old lookout on the high cape.
  const x=-36.72, z=-18.51
  tower(x,2.1,z,.9,2.2,'bb925c',.68,8)
  tower(x,4.3,z,.99,.14,'803328',.99,8)
  for(let i=0;i<6;i++) tower(x+.61*sin(i*PI/3),4.4,z+.61*cos(i*PI/3),.067,.81,'ad2917',.054,5)
  tower(x,5.21,z,1.18,.74,'%146456',.124,8)
  flag(x,5.9,z,1.21)
}
