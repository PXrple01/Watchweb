// Shelves behind plate glass, etched brass and padded theatre doors.
let sheet
export function shopGlass() {
  if(sheet) return sheet
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const p=canvas.getContext('2d')
  let seed=127
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function rect(x,y,w,h,paint) {
    p.fillStyle=paint
    p.fillRect(x,y,w,h)
  }
  function grad(x,y,u,v,...stops) {
    const g=p.createLinearGradient(x,y,u,v)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  function glow(x,y,r,colour) {
    const g=p.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,colour)
    g.addColorStop(1,'transparent')
    rect(x-r,y-r,2*r,2*r,g)
  }
  function disc(x,y,r,c) {
    p.fillStyle=c
    p.beginPath()
    p.arc(x,y,r,0,Math.PI*2)
    p.fill()
  }
  function stroke(colour,width) {
    p.lineWidth=width
    p.strokeStyle=colour
    p.stroke()
  }
  function wood(x,y,w,h) {
    rect(x,y,w,h,grad(x,y,x,y+h,'#381f28','#93503b','#4a2725'))
    for(let i=0;i<180;i++) rect(x+rnd()*w*.68,y+rnd()*h,rnd()*w*.31,.4+rnd(),rnd()<.5?'#ffc57940':'#200d2150')
    rect(x,y,w,1.9,'#db9862')
  }
  function reflection() {
    rect(0,0,400,640,grad(0,0,140,600,'#67acdf81','#519bb048','#0e354060'))
    for(let i=0;i<16;i++) {
      const x=i*27, y=86+rnd()*111
      rect(x,y,27,269-y,'#07395c42')
      for(let j=0;j<6;j++) rect(x+2,y+j*9+5,23,3,'#ecffff23')
    }
    p.save()
    p.transform(1,0,-.58,1,0,0)
    for(const [x,w] of [[121,9],[149,58],[352,5],[411,95],[521,12],[594,2]]) {
      rect(x,0,w,640,grad(x,0,x+w,0,'#fcfff819','#cdffff39','#ffffff10'))
    }
    p.restore()
  }
  function showcase(books) {
    rect(0,0,400,640,grad(0,0,0,640,'#533136','#db9055','#74352e','#1a2433'))
    for(let i=0;i<16;i++) rect(i*25,0,2,639,'#4119275e')
    for(let i=0;i<3;i++) {
      const y=281+i*125
      rect(0,y-120,400,120,grad(0,y-120,0,y,'#2c121dd1','#90402e84','#391d2f'))
      for(let x=6;x<395;) {
        const w=(books?8:13)+rnd()*12,h=49+rnd()*38
        const hue=[12,192,226,356,152,34,32][Math.floor(rnd()*7)]
        const ink='hsl('+hue+',54%,'+(18+rnd()*54)+'%)'
        if(!books && i===0) {
          rect(x,y-74,62,74,'#ffe7c6')
          rect(x+3,y-71,56,50,ink)
          disc(x+32,y-47,15,'#ffe6b4')
          rect(x+8,y-15,46,3,ink)
          x+=69
          continue
        }
        rect(x,y-h,w,h,ink)
        rect(x+1,y-h+1,2,h-2,'#ffecb761')
        rect(x+2,y-h+6,w-4,9,'#fff1c4bb')
        rect(x+3,y-9,w-6,3,'#ffcf91')
        for(let l=0;l<4;l++) rect(x+w/2-2,y-h+20+l*5,4,3,'#fbebcbac')
        x+=w+1
      }
      wood(0,y,400,13)
      rect(0,y+13,400,3,'#ffedab')
      rect(0,y-7,400,7,'#2508214d')
    }
    for(const x of [70,305]) {
      const y=x===70 ? 102 : 142
      rect(x-2,0,4,y,'#1c1524')
      glow(x,y,143,'#ffac48')
      disc(x,y,21,'#fffad3')
      p.beginPath()
      p.arc(x,y-5,40,Math.PI,2*Math.PI)
      p.fillStyle='#212238'
      p.fill()
      rect(x-44,y-6,88,4,'#ffb466')
    }
    wood(0,549,400,85)
    reflection()
    rect(0,0,400,640,grad(0,0,400,0,'#09131fcd','#06112a00','#07122700','#141627cc'))
    for(const x of [15,370]) wood(x,0,14,622)
    for(const y of [26,548]) wood(0,y,400,19)
    for(const x of [0,391]) rect(x,0,9,640,'#171725')
    rect(0,36,400,111,grad(0,36,0,147,'#0e061cca','#00000000'))
  }
  function panel(cinema) {
    const gold=grad(0,0,412,612,'#66361e','#ffd794','#ae602a','#ffe8a3','#7c3e22')
    rect(0,0,400,640,cinema?'#51213b':'#08263a')
    if(cinema) {
      for(let j=-1;j<12;j++) for(let i=-1;i<6;i++) {
        const x=i*80+j%2*40,y=j*54
        glow(x,y,51,'#c63a54')
        disc(x+40,y,2.7,'#ecba80')
      }
    } else {
      rect(22,9,356,622,grad(0,0,49,644,'#25161f','#1f5a70','#091b26','#183a3e'))
      reflection()
      for(const r of [98,105,144,153]) {
        p.beginPath()
        p.arc(200,254,r,0,Math.PI*2)
        stroke(gold,r===98?5:1.75)
      }
      for(let j=0;j<24;j++) {
        p.save()
        p.translate(200,254)
        p.rotate(j*Math.PI/12)
        rect(-.8,108,1.6,j%3?16:27,gold)
        p.restore()
      }
      for(let j=0;j<4;j++) {
        p.beginPath()
        p.moveTo(117+j*14,239+j*12)
        p.bezierCurveTo(180,205+j*11,220,282+j*11,283-j*14,239+j*12)
        stroke('#ffdb98',3)
      }
      for(let j=0;j<6;j++) wood(26+j*58,472,56,131)
      for(const h of [467,603]) rect(19,h,363,6,gold)
    }
    for(const a of [9,20,34]) {
      p.beginPath()
      p.roundRect(a,a,400-a*2,640-a*2,a===34?53:6)
      stroke(gold,a===20?5:2)
    }
    rect(0,0,400,640,grad(0,0,0,640,'#090712af','#04051500','#04051500','#27102d4a'))
  }
  for(let i=0;i<4;i++) {
    p.save()
    p.translate(i%2*768,Math.floor(i/2)*768)
    p.scale(768/400,768/640)
    p.beginPath()
    p.rect(0,0,400,640)
    p.clip()
    if(i<2) showcase(i===1)
    else panel(i===3)
    p.restore()
  }
  sheet=canvas
  return canvas
}
