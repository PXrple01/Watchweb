const navy='#101f37', red='#dc291d', cream='#fff7d1', gold='#ffc354'
const dialColors = {
  headband:['#d6e0e9',navy,'#354860'],
  ramen:['#fff9e0','#ad1646','#fa4e67'],
  compass:[navy,cream,gold],
  hat:['#ffda88','#481721','#c8341c']
}

export function decoration(key,ctx) {
  const box=(x,y,w,h,paint)=>{
    ctx.fillStyle=paint
    ctx.fillRect(x,y,w,h)
  }
  const line=(r,paint,width)=>{
    ctx.strokeStyle=paint
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.arc(0,0,r,0,Math.PI*2)
    ctx.stroke()
  }
  const type=(word,y,height,width,paint)=>{
    ctx.fillStyle=paint
    ctx.textAlign='center'
    ctx.font='700 '+height+'px "Barlow Condensed", sans-serif'
    ctx.fillText(word,0,y,width)
  }

  ctx.translate(512,256)
  ctx.scale(1,.5)
  if(key==='compass'){
    box(-512,-512,1024,1024,navy)
    line(474,gold,8)
    line(457,cream,3)
    line(260,gold,6)
    for(let i=0;i<64;i++){
      ctx.save()
      ctx.rotate(i*Math.PI/32)
      box(-4,-455,8,i%4===0?56:22,gold)
      if(i%8===0){
        const size=i%16===0?286:198
        for(const s of [-1,1]){
          ctx.fillStyle=s===1?cream:gold
          ctx.beginPath()
          ctx.moveTo(0,-size)
          ctx.lineTo(s*61,-46)
          ctx.lineTo(0,0)
          ctx.fill()
        }
      }
      ctx.restore()
    }
    for(const [letter,x,y] of [['N',0,-301],['W',-345,39],[document.documentElement.lang==='en'?'E':'O',345,39],['S',0,388]]){
      ctx.save()
      ctx.translate(x,y)
      type(letter,0,136,104,cream)
      ctx.restore()
    }
  }else if(key==='ramen'){
    box(-512,-512,1024,1024,'#fff9e7')
    ctx.strokeStyle='#ff5685'
    ctx.lineWidth=70
    ctx.lineCap='round'
    ctx.beginPath()
    for(let i=0;i<=320;i++){
      const a=i/20, r=8+24*i/20
      ctx.lineTo(r*Math.cos(a),r*Math.sin(a))
    }
    ctx.stroke()
  }else if(key==='headband'){
    box(-512,-512,1024,1024,'#ced4d9')
    ctx.save()
    ctx.scale(1.43,2.38)
    const leaf=new Path2D('M-110 114L-246 106L-134 -32C-57 -126 73 -158 144 -89C203 -32 169 105 53 130C-41 152 -126 110 -126 38C-126 -35 -38 -78 19 -46C77 -16 47 43 2 42L-35 8M116 -109Q143 -148 214 -150')
    ctx.strokeStyle='#fff'
    ctx.lineWidth=29
    ctx.lineJoin='round'
    ctx.lineCap='round'
    ctx.stroke(leaf)
    ctx.translate(0,-6)
    ctx.strokeStyle=navy
    ctx.stroke(leaf)
    ctx.restore()
  }

  return value=>{
    ctx.save()
    ctx.translate(0,1024)
    const [ground,text,accent]=dialColors[key]
    box(-512,-512,1024,1024,ground)
    if(key==='headband'){
      ctx.scale(1,2.7)
      type(document.documentElement.lang==='en'?'E P I S O D E':'F O L G E',-82,104,345,accent)
      type(String(value),152,315,750,text)
      for(const s of [-1,1])box(s*243,-122,s*182,9,accent)
    }else{
      line(433,accent,16)
      line(403,accent,6)
      type(document.documentElement.lang==='en'?'E P I S O D E':'F O L G E',-140,122,389,accent)
      type(String(value),172,404,655,text)
      for(const s of [-1,1])box(s*35,250,s*132,10,accent)
      ctx.rotate(Math.PI/4)
      box(155,155,44,44,accent)
    }
    ctx.restore()
    return ctx.canvas
  }
}
