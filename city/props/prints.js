// One 1024 square texture per model. The first half stays untouched while
// progress changes. Only the exposed second face receives a new imprint.
const night='#10172a', ivory='#fff4d6', gold='#ffc455', red='#d92724'
const palettes={
  zangetsu:[night,'#ecffff','#74e9ff'],
  phone:['#cdf8db','#0d3244','#11626d'],
  badge:['#41191b',ivory,gold],
  glove:[ivory,night,red],
  bell:['#9f2319',ivory,gold],
  timer:[ivory,night,red],
  casebag:[ivory,'#24324c','#bd262b'],
  book:['#f8e6bb','#351725','#963319'],
  tape:['#ffefc9',night,red],
  watch:['#edf7ff','#16253b','#385671'],
  journal:['#fef5d0','#491b29','#a63620'],
  circle:['#073055','#fffbea','#6aebff']
}
const round=['bell','timer','watch','circle']

export function pen(ctx){
  const rect=(x,y,w,h,paint)=>{
    ctx.fillStyle=paint
    ctx.fillRect(x,y,w,h)
  }
  function line(path,paint,w=0){
    const p=new Path2D(path)
    if(w){
      ctx.strokeStyle=paint
      ctx.lineWidth=w
      ctx.stroke(p)
    }else{
      ctx.fillStyle=paint
      ctx.fill(p)
    }
  }
  function ring(radius,paint,w=0,x=0,y=0){
    ctx.beginPath()
    ctx.arc(x,y,radius,0,Math.PI*2)
    if(w){
      ctx.lineWidth=w
      ctx.strokeStyle=paint
      ctx.stroke()
    }else{
      ctx.fillStyle=paint
      ctx.fill()
    }
  }
  function type(word,y,h,w,paint,weight=800){
    ctx.textAlign='center'
    ctx.font=weight+' '+h+'px "Barlow Condensed", sans-serif'
    ctx.fillStyle=paint
    ctx.fillText(word,0,y,w)
  }
  function rays(n,fn){
    ctx.save()
    for(let i=0;i<n;i++){
      fn(i)
      ctx.rotate(2*Math.PI/n)
    }
    ctx.restore()
  }
  return {rect,line,ring,type,rays}
}

export function studyPrint(key,ctx){
  if(!Object.hasOwn(palettes,key))return null
  const [ground,text,accent]=palettes[key]
  const english=document.documentElement.lang==='en'
  const heading=english?'E P I S O D E':'F O L G E'
  const {rect,line,ring,type,rays}=pen(ctx)
  function border(paint){
    for(const s of [-1,1]){
      rect(-464,s*455,928,9,paint)
      rect(s*455,-460,9,921,paint)
      for(const d of [-1,1])ring(19,paint,0,419*s,419*d)
    }
  }
  function dial(){
    ring(506,accent)
    ring(477,ground)
    ring(321,accent,7)
    rays(60,i=>rect(-4,-467,i%5?7:13,i%5?38:81,text))
    rays(12,()=>ring(14,accent,0,0,-353))
  }
  function flame(){
    line('M-29 370Q-379 356 -355 69Q-347 -22 -264 -121Q-266 -28 -202 12Q-263 -125 -15 -419Q-29 -295 40 -232Q104 -166 88 -67Q177 -104 212 -235Q315 -119 275 64Q316 29 344 -28Q409 243 161 341Z',ivory)
    ring(222,night,0,0,106)
    ring(178,ivory,0,0,105)
    rect(-106,150,212,183,ivory)
    for(const s of [-1,1]){
      ring(54,night,0,85*s,100)
      rect(32*s-8,238,16,101,night)
    }
    line('M0 142L35 205H-35Z',night)
  }
  ctx.translate(512,256)
  ctx.scale(1,.5)
  rect(-512,-512,1024,1024,night)
  if(key==='phone'||key==='badge'){
    if(key==='badge')border(gold)
    ring(428,key==='badge'?red:'#eb591a')
    ring(408,night,7)
    flame()
  } else if(key==='glove'){
    rect(-512,-512,1024,1024,ivory)
    ctx.transform(1,0,-.095,1,0,0)
    type('K A M O G A W A',-84,383,872,night)
    rect(-408,-31,816,51,red)
    type('B O X I N G',313,309,566,red)
  } else if(key==='timer'){
    dial()
    ring(147,night,4)
    type('60',-179,135,202,red)
    type('30',269,135,202,night)
    ring(24,red)
  } else if(key==='casebag'){
    rect(-512,-512,1024,1024,ivory)
    rect(-126,-379,252,758,red)
    rect(-379,-126,758,252,red)
  } else if(key==='book'){
    border(gold)
    ring(298,'#d69945',0,11,-52)
    ring(241,'#f9d895',0,42,-72)
    line('M-423 360Q-77 187 429 340L430 428H-424Z',red)
    line('M-200 363Q-54 244 -140 82Q-177 6 -133 -104L-89 -282L-92 -120L-55 -4Q-2 78 -54 163L-41 371Z',night)
    for(let i=0;i<5;i++){
      ctx.save()
      ctx.translate(-79,57-i*40)
      ctx.rotate((i%2?.79:-.74)-.42+i*.15)
      line('M0 0L45 -85L38 -179L76 -247M41 -143L-13 -199L-19 -252M45 -85L137 -126L154 -191M41 -181L17 -234',night,14)
      ctx.restore()
    }
    for(const x of [98,180,255])line('M'+x+' 27q24 -19 40 4q27 -18 44 -8q-28 1 -47 27Z',night)
    type('MONSTER',-304,131,627,ivory)
  } else if(key==='tape'){
    rect(-512,-512,1024,1024,ivory)
    for(const [i,c] of [red,'#fc7213',gold,night].entries())rect(-512,253+i*66,1024,53,c)
    type('S T E R E O   •   60',-329,153,580,night)
    rect(-469,-472,114,169,night)
    ctx.save()
    ctx.translate(-411,0)
    type('A',-327,192,114,ivory)
    ctx.restore()
  }else if(key==='watch'){
    const steel='#b2c7d7',ink='#213047'
    rect(-512,-512,1024,1024,steel)
    ring(480,ink,8)
    ring(455,ivory,7)
    // Raised heraldic engraving with mirrored wings and a pointed shield.
    for(const s of [-1,1]){
      ctx.save()
      ctx.scale(s,1)
      line('M26 -108Q85 -227 222 -180L351 -242Q335 -177 243 -144L365 -156Q325 -87 206 -74L328 -58Q237 3 109 -37L72 25Z',ink)
      line('M16 -137L67 -219L25 -211L66 -318L113 -253L116 -374L46 -331L0 -411L-24 -140Z',ink)
      ctx.restore()
    }
    line('M-189 -101L0 -147L189 -101L161 162L0 325L-161 162Z',ink)
    line('M-144 -79L0 -112L144 -79L125 143L0 268L-125 143Z',steel)
    line('M0 -101V216M-102 -14H102',ink,31)
    line('M-43 56Q72 40 85 81Q89 118 -36 125L-70 151',ink,23)
  } else if(key==='journal'||key==='circle'){
    if(key==='journal'){
      rect(-512,-512,1024,1024,'#a11c21')
      border(gold)
    }
    const ink=key==='journal'?gold:'#78f5fd'
    ring(387,ink,16)
    ring(337,ink,6)
    ring(188,ink,16)
    rays(2,()=>line('M0 -374L324 187H-324Z',ink,19))
    rays(6,()=>ring(23,ink,7,0,-301))
    ring(83,ink,5)
    line('M0 -128V128M-104 0H104',ink,12)
  }

  return value=>{
    ctx.save()
    ctx.translate(0,1024)
    rect(-512,-512,1024,1024,ground)
    if(round.includes(key)){
      dial()
      type(heading,-111,102,358,accent)
      type(String(value),177,393,541,text)
    } else {
      const narrow=key==='book'
      const wide=key==='glove'||key==='zangetsu'
      border(accent)
      type(heading,-204,wide?193:161,514,accent)
      type(String(value),narrow?212:303,narrow?427:637,768,text)
      for(const s of [-1,1])rect(293*s,-276,s*105,17,accent)
      if(narrow)line('M-155 309H155M-28 308L0 280L28 308L0 336Z',accent,8)
    }
    ctx.restore()
    return ctx.canvas
  }
}
