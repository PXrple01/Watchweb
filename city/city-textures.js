import { venues, signRect } from './city-venues.js'

// Open sky above the sea, also reflected in the windows.
export function panorama(night) {
  const sky = document.createElement('canvas')
  const w = sky.width = 4096, h = sky.height = 768
  const p = sky.getContext('2d')
  let seed = 193
  const random = ()=>((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const {PI} = Math
  const colour = (light,dark)=>night ? dark : light
  const air = p.createLinearGradient(0,0,0,h)
  air.addColorStop(0,colour('#186dde','#070d36'))
  air.addColorStop(.51,colour('#369df8','#14255f'))
  air.addColorStop(.83,colour('#93e5ff','#4948a3'))
  air.addColorStop(1,colour('#fffbdf','#ff8994'))
  p.fillStyle = air
  p.fillRect(0,0,w,h)
  if (night) {
    p.fillStyle = '#d1f6ff'
    for (let i=0;i<1100;i++) {
      const r=random()*1.7
      p.fillRect(random()*w,random()*660,r,r)
    }
    const glow=p.createRadialGradient(1830,508,21,1830,508,102)
    glow.addColorStop(0,'#defaff7a')
    glow.addColorStop(1,'#e1fcff00')
    p.fillStyle=glow
    p.fillRect(1720,398,220,220)
    p.fillStyle='#fffee2'
    p.beginPath()
    p.arc(1830,508,23,0,2*PI)
    p.fill()
    seed=193
  }
  for (let i=0;i<19;i++) {
    const x=i*222+random()*140, y=459+random()*230, r=21+random()*64
    for(let k=0;k<19;k++) {
      const a=random()-.5, b=y+random()*r*.43
      const size=(1-Math.abs(a)*1.4)*r*(.39+random())
      for (const repeat of [-w,0,w]) {
        const px=x+a*r*5+repeat
        if(px+size<0 || px-size>w) continue
        p.fillStyle=colour('#fffef3','#7c87e5')
        p.beginPath()
        p.ellipse(px,b,size,size*.84,0,0,PI*2)
        p.fill()
        p.fillStyle=colour('#d7f0ff','#4856ae')
        p.beginPath()
        p.ellipse(px,b+size*.3,size*.82,size*.54,0,0,PI*2)
        p.fill()
      }
    }
    p.fillStyle=colour('#edfcff','#5b66ba')
    p.fillRect(x-2*r,y+r*.42,4*r,3)
  }
  p.strokeStyle=colour('#ffffffb0','#ccdfff3d')
  p.lineWidth=2
  for (const x of [1210,2670,3810]) {
    p.beginPath()
    p.moveTo(x-355,582)
    p.lineTo(x,433)
    p.stroke()
  }
  const mist=p.createLinearGradient(0,h-90,0,h)
  mist.addColorStop(0,colour('#e1faff00','#6162ad00'))
  mist.addColorStop(1,colour('#e1faff','#6162ad'))
  p.fillStyle=mist
  p.fillRect(0,h-90,w,90)
  return sky
}

// A single atlas keeps every billboard in the same draw call. All coordinates
// stay inside the frame to avoid pulling in the next poster at small sizes.
export function posters(labels=venues([],{}).labels) {
  const sheet=document.createElement('canvas')
  sheet.width=1024
  sheet.height=2048
  const p=sheet.getContext('2d')
  const designs=[
    ['#095dff','#27edff','湾岸','BAY  07'],
    ['#ee244d','#ff944e','夏','NATSU'],
    ['#5628ec','#ff41cf','夜空','NIGHT FM'],
    ['#088e90','#24e5c4','ミント','SODA'],
    ['#c52819','#ff8921','拉麺','RAMEN'],
    ['#172f44','#208ec5','中央駅','CENTRAL'],
    ['#c01439','#ff4844','拳','BOXING'],
    ['#3747cc','#47caff','青','KICK OFF'],
    ['#156b5a','#18c093','港','PORT'],
    ['#ff4a24','#ffc32a','ビデオ','KASSETTO'],
    ['#231345','#735eff','塔','LEVEL 01'],
    ['#e45705','#ffbb30','熱','STEEL'],
    ['#155fc2','#009ddd','TRAIN','EXPRESS'],
    ['#502074','#fc49d8','音楽','OPERA'],
    ['#1531a1','#009cf3','11','ARENA'],
    ['#1376b2','#39cbd5','旅','VOYAGE']
  ]
  designs.forEach(([base,bright,title,line],i)=>{
    p.save()
    p.translate(i%4*256,Math.floor(i/4)*256)
    p.beginPath()
    p.rect(0,0,256,256)
    p.clip()
    const g=p.createLinearGradient(42,0,148,220)
    g.addColorStop(0,base)
    g.addColorStop(1,bright)
    p.fillStyle=g
    p.fillRect(0,0,256,256)
    p.save()
    p.rotate(-.43)
    p.fillStyle='#ffefd949'
    for(let j=0;j<7;j++) p.fillRect(-120,146+j*17,460,7)
    p.restore()
    p.fillStyle='#fff0c8'
    p.beginPath()
    p.arc(191,63,38,0,Math.PI*2)
    p.fill()
    p.fillStyle=base
    p.fillRect(8,184,240,60)
    p.textAlign='center'
    p.font='900 128px system-ui, sans-serif'
    p.lineWidth=8
    p.strokeStyle=base
    p.strokeText(title,128,154,222)
    p.fillStyle='white'
    p.fillText(title,128,154,222)
    p.font='900 38px sans-serif'
    p.fillText(line,128,228,214)
    p.strokeStyle='#fff9'
    p.lineWidth=3
    p.strokeRect(7,7,242,242)
    p.restore()
  })
  labels.forEach(({title,light},i)=>{
    p.save()
    const {x,y,w,h}=signRect(i,labels.length)
    p.translate(x,y)
    p.scale(w/256,h/256)
    const enamel=p.createLinearGradient(0,0,0,240)
    enamel.addColorStop(0,'#081225')
    enamel.addColorStop(.42,'#24435d')
    enamel.addColorStop(1,'#0e1c34')
    p.fillStyle=enamel
    p.fillRect(0,0,256,256)
    for(let k=0;k<256;k+=5) {
      p.fillStyle='#080e292d'
      p.fillRect(0,k,256,1)
    }
    p.scale(.2,1)
    p.textAlign='center'
    p.font='900 148px "Barlow Condensed", sans-serif'
    p.fillStyle='#'+light
    p.fillRect(35,21,1210,6)
    p.fillRect(35,225,1210,6)
    p.shadowColor='#'+light
    p.shadowBlur=6
    p.fillStyle='#fff9e6'
    p.fillText(title,640,178,1160)
    p.restore()
  })
  return sheet
}

// An irregular rhythm of balconies, blinds, shopfronts and roof terraces.
export function facades(night) {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=2048
  const p=canvas.getContext('2d')
  let seed=341
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<16;i++) {
    p.save()
    p.translate(256*(i%4),Math.floor(i/4)*512)
    const brick=night ? ['#26345b','#303362','#183552','#242b4c'] : ['#ffb44d','#61c5af','#ffdf94','#4b9ed0','#f17e61','#bd8dec','#7cba67','#f09b88']
    p.fillStyle=brick[i%brick.length]
    p.fillRect(0,0,256,512)
    const rows=i<8?4:8, cols=i%2===0?5:4
    for(let j=0;j<rows;j++) {
      const rh=445/rows, top=12+rh*j, ww=238/cols
      p.fillStyle=night?'#101836':'#24405a'
      p.fillRect(8,top,240,rh*.58)
      for(let k=0;k<cols;k++) {
        const x=10+k*ww, lit=rnd()
        p.fillStyle=night ? (lit<.23?'#ffcb71':lit>.83?'#77dcfe':'#1c3559') :
          'hsl('+(196+lit*15)+' 57% '+(58-j/rows*30+10*lit)+'%)'
        p.fillRect(x,top+2,ww-7,rh*.49)
        p.fillStyle=night?'#182b4f99':'#e5f7ff6b'
        p.fillRect(x,top+2,ww-3,lit<.21?rh*.28:2)
      }
      p.fillStyle=night?'#476187':'#f1e8dc'
      p.fillRect(3,top+rh*.71,250,i%4===2?1:rh*.11)
      p.fillStyle='#15335267'
      p.fillRect(4,top+rh*.83,248,rh*.12)
    }
    p.fillStyle=night?'#0c1838':'#354863'
    p.fillRect(0,459,256,51)
    for(let k=0;k<6;k++) {
      p.fillStyle=k===3?'#1f3555':night?'#ffc486':'#6cb1c8'
      p.fillRect(5+42*k,477,37,33)
    }
    p.fillStyle=['#f3523d','#ffc047','#209587','#2397ea'][i%4]
    p.fillRect(0,463,256,12)
    p.restore()
  }
  return canvas
}

// Seamless material samples. Channels hold fine grit, weathering, long wood
// fibres and brushed metal. Mipmaps filter them out on distant buildings.
let grain
export function materialMap() {
  if(grain) return grain
  const {sin,cos,PI}=Math
  grain=new Uint8ClampedArray(256*256*4)
  let seed=1273
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  const field=Float32Array.from({length:65536},random)
  const curve=t=>t*t*(3-2*t)
  function noise(x,y,size) {
    const u=x*size, v=y*size, i=u|0, j=v|0
    const a=curve(u-i), b=curve(v-j)
    const row=h=>field[h*256+i]*(1-a)+field[h*256+(i+1)%size]*a
    return row(j)*(1-b)+row((j+1)%size)*b
  }
  for(let j=0;j<256;j++) {
    const line=random()
    for(let i=0;i<256;i++) {
      const x=i/256,y=j/256,k=(j*256+i)*4
      const cloud=noise(x,y,4)+.46*noise(x,y,8)+.31*noise(x,y,16)+.14*noise(x,y,64)
      const swirl=sin(PI*2*y+sin(PI*4*x))+.54*cos(4*PI*(x+y))
      const ring=sin(PI*2*(x*21+swirl*.52+cloud*.67))
      grain[k]=128+random()*219
      grain[k+1]=128+cloud*144
      grain[k+2]=139+cloud*66+ring*21-74*Math.max(0,ring)**5+random()*29
      grain[k+3]=128+line*133+random()*72
    }
  }
  return grain
}
