// The ink of the shelf models. All measures are thousandths of the model, so nothing gets
// stretched. The top half of the texture stays as it is, the bottom half shows the number.
import { faces } from './motion.js'
import { pen } from './prints.js'

const night='#0a1230', ivory='#fff4d6', gold='#ffc455', red='#e02a24', cobalt='#1840dc', sky='#8fd8ff'
const plum='#27104f', violet='#5a24b8', magenta='#ff2f92'
const sparkle='M0 -1Q.12 -.12 1 0Q.12 .12 0 1Q-.12 .12 -1 0Q-.12 -.12 0 -1Z'

// Digits in five times seven dots, one line of dots per letter.
const dots={0:'ehhhhhe',1:'4c4444e',2:'eh1248v',3:'v2421he',4:'26aiv22',5:'vgu11he',6:'68guhhe',7:'v124888',8:'ehhehhe',9:'ehhf12c'}
// Every lit dot of a number, with the whole width in dots. A decimal point is narrow.
function lit(value) {
  const cells=[]
  let left=0
  for(const sign of String(value)) {
    if(dots[sign])[...dots[sign]].forEach((line,y)=>{
      for(let x=0;x<5;x++)if(parseInt(line,32)>>(4-x)&1)cells.push([left+x,y])
    })
    else cells.push([left,6])
    left+=dots[sign]?6:2
  }
  return {cells,width:left-1}
}

export function libraryPrint(key,ctx) {
  const page=episodes[key] ?? pages[key]
  if(!page)return null
  const english=document.documentElement.lang==='en'
  const heading=episodes[key] ? (english?'E P I S O D E':'F O L G E') : (english?'C H A P T E R':'K A P I T E L')
  const draw=pen(ctx)
  // A twinkling star with four points
  draw.mark=(x,y,r,paint)=>{
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r,r)
    draw.line(sparkle,paint)
    ctx.restore()
  }
  // From here on 0/0 is the middle of the face.
  function open(half,fn) {
    const [,,w,h]=faces[key][half].map(v=>Math.abs(v)*1000)
    ctx.save()
    ctx.translate(512,256+half*512)
    ctx.scale(1024/w,512/h)
    ctx.beginPath()
    ctx.rect(-w/2,-h/2,w,h)
    ctx.clip()
    fn(w,h)
    ctx.restore()
  }
  const [front,number]=page({ctx,heading,...draw})
  open(0,front)
  return value=>{
    open(1,(w,h)=>number(String(value),w,h))
    return ctx.canvas
  }
}

// A panel of light bulbs: small ones that are off, and the lit ones.
function bulbs(ring,[left,top,columns,rows],pitch,off) {
  for(let x=0;x<columns;x++)for(let y=0;y<rows;y++)ring(pitch*.36,off,0,left+(x+.5)*pitch,top+(y+.5)*pitch)
}

const episodes={
  twinblades:({heading,ring,rays,line,type,mark})=>[()=>{
    ring(495,night)
    ring(423,cobalt,13)
    rays(8,()=>line('M0 -461L-106 -246L0 -64L106 -246Z',gold,17))
    ring(297,night)
    mark(0,0,295,ivory)
  },value=>{
    ring(495,night)
    ring(454,gold,14)
    rays(16,()=>mark(0,-412,26,sky))
    type(heading,-174,87,507,sky)
    type(value,217,452,667,ivory,900)
    mark(0,307,42,gold)
  }],
  waystone:({heading,rect,type,mark,line})=>[()=>{},value=>{
    rect(-412,-451,824,902,'#042741')
    for(const s of [-1,1])line('M'+s*355+' -215V215L'+s*326+' 0Z','#72faff')
    mark(0,-325,61,gold)
    type(heading,-153,91,431,sky)
    type(value,203,438,572,'#ebffff',900)
    mark(0,323,52,gold)
  }],
  cartridge:({heading,rect,ring,type,rays,line,mark})=>[()=>{
    rect(-526,-405,1052,810,night)
    rays(18,()=>line('M0 0L-66 -705H66Z',cobalt))
    ring(337,night)
    ring(313,gold)
    ring(255,'#b4591d')
    line('M-110 156L-132 40L-84 -12Q-198 -280 -95 -210L0 -42L78 -212Q174 -289 104 -2L160 62L82 165Z',ivory)
    for(const s of [-1,1]){
      ring(21,night,0,s*55,69)
      mark(s*360,-194,63,ivory)
      mark(s*402,119,38,gold)
    }
  },value=>{
    rect(-462,-383,924,766,night)
    rect(-462,-383,924,189,gold)
    type(heading,-235,113,651,night,900)
    type(value,222,471,771,ivory,900)
    for(let i=-6;i<=6;i++)rect(i*61-21,285,42,26,sky)
  }],
  cleat:({heading,rect,type,line})=>[()=>{},value=>{
    rect(-420,-296,840,592,night)
    for(const s of [-1,1])line('M'+s*393+' -218L'+s*331+' -121V121L'+s*393+' 218Z',gold)
    type(heading,-99,77,404,gold)
    type(value,173,367,572,ivory,900)
  }],
  whistle:({heading,ring,rays,line,type})=>[()=>{
    ring(419,night)
    ring(382,ivory,19)
    ring(298,'#009695')
    ring(275,night,21)
    line('M-191 -76L-75 -56L0 22L75 -56L191 -76L117 51L0 161L-117 51Z',ivory)
    rays(30,()=>line('M0 -373V-317',gold,12))
  },value=>{
    ring(416,night)
    ring(378,gold,13)
    type(heading,-145,72,416,'#92ffec')
    type(value,197,433,592,ivory,900)
  }],
  pitch:({heading,rect,line,ring,type})=>[()=>{
    rect(-606,-393,1212,786,'#147749')
    for(let i=-2;i<=2;i++)rect(i*240-60,-399,120,798,'#42a858')
    line('M-562 -341H562V341H-562ZM0 -341V341M-562 -169H-413V169H-562M562 -169H413V169H562',ivory,12)
    ring(91,ivory,11)
    ring(17,ivory)
  },value=>{
    rect(-556,-349,1112,698,night)
    for(let i=-7;i<=7;i++)for(let j=-4;j<=4;j++)ring(16,'#222753',0,i*74,j*74)
    type(heading,-173,107,593,ivory)
    type(value,246,499,844,gold,900)
    for(const s of [-1,1])rect(422*s-38,-232,76,45,ivory)
  }],
  piano:({heading,rect,type,mark})=>[()=>{},value=>{
    rect(-453,-334,906,668,ivory)
    for(const s of [-1,1])for(let i=-2;i<=2;i++)rect(-433,-10+241*s+25*i,866,5,'#936749')
    rect(-268,-298,536,121,ivory)
    type(heading,-197,119,444,night)
    type(value,146,416,713,night,900)
    rect(-98,154,196,154,ivory)
    mark(0,238,55,'#936749')
  }],
  moonrose:({heading,ring,rays,line,type,mark})=>[()=>{
    ring(476,plum)
    ring(437,gold,21)
    ring(272,gold)
    ring(242,plum,0,93,-85)
    mark(142,-76,126,ivory)
    mark(-33,-136,51,magenta)
  },value=>{
    ring(476,plum)
    ring(443,gold,13)
    rays(16,()=>line('M0 -439L-28 -389L0 -362L28 -389Z',magenta))
    type(heading,-146,89,422,ivory)
    type(value,181,421,655,'#fffae9',900)
    mark(0,282,61,gold)
  }],
  purse:({heading,ring,line,type})=>[()=>{},value=>{
    ring(459,'#ffdc77')
    ring(412,'#a24a10',13)
    type(heading,-152,82,495,'#41130c')
    type(value,187,426,653,'#41130c',900)
    line('M-151 255H151L0 305Z','#953f16')
  }],
}

const pages={
  trophy:({heading,rect,ring,type,rays,line,mark})=>[()=>{
    ring(182,night)
    ring(161,gold,7)
    ring(133,ivory)
    rays(5,()=>{
      line('M0 -43V-91',night,8)
      line('M0 -139L-46 -111L-32 -77H32L46 -111Z',night)
    })
    line('M0 -49L47 -15L29 40H-29L-47 -15Z',night)
    ring(132,gold,9)
  },value=>{
    ring(513,night)
    ring(483,gold,9)
    ring(461,cobalt)
    rays(48,i=>line('M0 0L-29 -461L0 -461Z',i%2?'#1a51ed':'#214bea'))
    rays(4,()=>mark(0,-421,23,gold))
    type(heading,-204,83,507,ivory)
    type(value,166,465,756,night,900)
    type(value,153,465,756,'#fffdf3',900)
    for(const s of [-1,1])rect(s*168-65,271,130,11,gold)
    line('M0 209L19 252L69 257L31 290L41 337L0 312L-41 337L-31 290L-69 257L-19 252Z',gold)
  }],
  tactics:({rect,line,ring,type,heading})=>[()=>{
    rect(-740,-510,1480,1020,'#005347')
    for(let i=-4;i<=4;i+=2)rect(i*148-74,-500,148,1000,'#076253')
    line('M-671 -440H671V440H-671ZM0 -440V440M-671 -243H-458V243H-671M671 -243H458V243H671M-671 -117H-603V117H-671M671 -117H603V117H671',ivory,11)
    ring(132,ivory,11)
    ring(15,ivory)
    line('M-308 218Q-112 289 176 74L454 -127M343 -132L454 -127L415 -28',gold,19)
  },value=>{
    rect(-680,-480,1360,960,ivory)
    for(let y=-380;y<470;y+=76)rect(-680,y,1360,3,'#dcd7bd')
    rect(-540,-474,5,950,'#d54d40')
    type(heading,-244,115,685,'#005347')
    type(value,218,602,1004,night,900)
    line('M-387 340Q12 299 387 329L-335 373Z',red)
  }],
  locker:({rect,type,line,heading})=>[()=>{
    rect(-280,-77,560,154,ivory)
    type('BLUE LOCK',42,117,512,night)
  },value=>{
    rect(-405,-461,810,922,'#ab142e')
    for(const s of [-1,1])line('M'+s*405+' -416L'+s*280+' -459V460H'+s*406+'Z','#900d28')
    line('M-137 -464Q0 -241 137 -464Z',ivory)
    line('M-96 -460Q0 -298 96 -460Z',night)
    type(heading,-130,89,468,ivory)
    type(value,240,433,560,night,900)
    type(value,227,433,560,'#fffdf3',900)
    rect(-329,377,658,36,ivory)
  }],
  portal:({ring,rect,rays,heading,type,mark,line})=>[()=>{
    ring(558,'#074c67')
    for(const r of [169,316,455])ring(r,gold,9)
    rays(12,()=>line('M0 -459L-43 -323L0 -156L43 -323Z',sky,7))
  },value=>{
    ring(560,'#01253a')
    ring(526,'#36ebee',14)
    ring(464,'#21b5c0',6)
    rays(24,i=>mark(0,-495,i%3?14:32,gold))
    type(heading,-197,89,574,sky)
    type(value,156,460,791,'#ffffff',900)
    mark(0,300,88,gold)
    for(const s of [-1,1])rect(156*s-61,296,122,9,sky)
  }],
  hourglass:({ring,rect,rays,type,heading,line})=>[()=>{},value=>{
    ring(565,plum)
    ring(519,gold,11)
    rays(60,i=>rect(-5,-499,10,i%5?21:59,ivory))
    type(heading,-217,94,519,gold)
    type(value,168,454,823,ivory,900)
    line('M-78 231H78L-78 385H78Z',gold)
    rect(-92,218,184,9,ivory)
    rect(-92,388,184,9,ivory)
  }],
  mimic:({rect,ring,type,heading,mark})=>[()=>{},value=>{
    rect(-450,-260,900,520,'#850639')
    for(let i=-3;i<=3;i++)rect(i*104-34,196,68,7,'#ffbfa2')
    for(const s of [-1,1])mark(s*324,-166,46,gold)
    type(heading,-139,79,456,ivory)
    type(value,144,348,765,'#fff9dd',900)
  }],
  gauntlet:({rect,line,type,heading,mark})=>[()=>{},value=>{
    rect(-436,-301,872,602,night)
    for(const s of [-1,1]) {
      mark(298*s,-188,44,sky)
      line('M'+s*358+' -226L'+s*389+' 0L'+s*358+' 226Z',sky)
    }
    type(heading,-152,81,436,sky)
    type(value,151,369,699,ivory,900)
    line('M-307 221H307L0 246Z',sky)
  }],
  furnace:({rect,ring,type,heading,line})=>[()=>{},value=>{
    rect(-456,-363,912,726,'#350716')
    for(let x=-5;x<=5;x++)ring(142,'#750e07',0,x*96,417)
    for(let x=-5;x<=5;x++)ring(105,'#ff760e',0,x*93,401)
    for(const s of [-1,1])line('M'+s*422+' -350V255L'+s*398+' 108Z',gold)
    type(heading,-184,93,490,gold)
    type(value,167,430,731,'#fff9c9',900)
  }],
  buckler:({ring,rays,line,type,heading,mark})=>[()=>{
    ring(554,'#005142')
    ring(527,gold,9)
    rays(36,()=>line('M-17 -504L0 -461L17 -504Z',gold))
  },value=>{
    ring(580,'#063d34')
    ring(539,gold,12)
    ring(501,gold,4)
    rays(8,()=>mark(0,-518,33,gold))
    type(heading,-212,89,552,gold)
    type(value,172,476,840,ivory,900)
    for(const s of [-1,0,1])mark(132*s,313,s?39:83,gold)
  }],
  football:({heading,rect,ring,type,rays,line})=>[()=>rect(-500,-500,1000,1000,cobalt),(value,w,h)=>{
    rect(-w/2,-h/2,w,h,'#0f2cae')
    ring(452,cobalt)
    ring(452,sky,9)
    rays(60,i=>rect(-3,-492,i%5?5:11,i%5?17:30,i%5?sky:ivory))
    // Pieces of the ball shine through the ground.
    rays(5,()=>line('M0 -452L-92 -400L-57 -292H57L92 -400Z','#2350ee'))
    type(heading,-190,96,480,sky)
    type(value,222,498,730,ivory,900)
    for(const x of [-1,1])rect(x*200-60,304,120,12,sky)
    line('M0 276L31 295V325L0 344L-31 325V295Z',ivory)
  }],
  board:({ctx,heading,rect,ring,type})=>{
    const strip=(w,h,word,paint)=>{
      rect(-w/2,-h/2,w,h,'#070a16')
      rect(-w/2,-h/2,w,204,cobalt)
      rect(-w/2,204-h/2,w,9,sky)
      type(word,-h/2+158,138,w*.62,paint,900)
    }
    return [(w,h)=>{
      strip(w,h,'KASSETTO',ivory)
      const p=52, left=-13*p, top=-248
      bulbs(ring,[left,top,26,14],p,'#151b33')
      // One goes out, one comes in.
      for(let y=0;y<12;y++)for(let x=0;x<11;x++) {
        const d=Math.abs(x-5), on=y<6?d<=y:d<3
        if(on)for(const [side,dy,paint] of [[1,12-y,'#ff3a33'],[14,1+y,'#3dff7c']])ring(p*.42,paint,0,left+(side+x+.5)*p,top+(dy+.5)*p)
      }
    },(value,w,h)=>{
      strip(w,h,heading,ivory)
      // Every dot of the letters is made of four bulbs.
      const {cells,width}=lit(value), p=Math.min(92,1420/width)/2, middle=104, top=middle-7*p
      const columns=Math.ceil(w/2/p)*2, rows=Math.floor(388/p)*2
      bulbs(ring,[-columns/2*p,middle-rows/2*p,columns,rows],p,'#131a35')
      for(const [x,y] of cells)rect((2*x-width)*p,top+2*y*p,2*p,2*p,'#6fb9ff')
      for(const [x,y] of cells)for(const i of [0,1])for(const k of [0,1])ring(p*.46,'#f4fbff',0,(2*x+i+.5-width)*p,top+(2*y+k+.5)*p)
    }]
  },
  padlock:({ctx,heading,rect,ring,type})=>{
    const wheel=(i,y,sign,paint)=>{
      ctx.save()
      ctx.translate((i-1.5)*262,y)
      rect(-131,-300,262,600,ivory)
      type(sign,128,352,214,paint,900)
      const shade=ctx.createLinearGradient(0,-250,0,250)
      for(const [stop,alpha] of [[0,.72],[.2,.12],[.36,0],[.64,0],[.8,.12],[1,.72]])shade.addColorStop(stop,`rgb(10 14 44 / ${alpha})`)
      rect(-131,-300,262,600,shade)
      rect(-131,-300,6,600,'#0a0e2c55')
      rect(125,-300,6,600,'#0a0e2c55')
      ctx.restore()
    }
    return [(w,h)=>{
      rect(-w/2,-h/2,w,h,night)
      ;[...'LOCK'].forEach((sign,i)=>wheel(i,100,sign,cobalt))
      rect(-w/2,-h/2,w,220,night)
      type(heading,-246,96,540,sky)
    },(value,w)=>{
      const digits=value.replace(/\D/g,'').slice(-4), point=value.split('.')[1]?.length ?? 0
      ;[...digits.padStart(4,'0')].forEach((sign,i)=>wheel(i,0,sign,i<4-digits.length?'#a9a08d':night))
      if(point)ring(24,red,0,(2-point)*262,118)
    }]
  },
  capsule:({ctx,heading,rect,type,line,mark})=>[(w,h)=>{
    rect(-w/2,-h/2,w,h,plum)
    type('KASSETTO',26,72,300,ivory,900)
    for(const x of [-1,1])mark(x*200,0,26,gold)
  },(value,w,h)=>{
    rect(-w/2,-h/2,w,h,ivory)
    rect(-w/2,-h/2,w,46,magenta)
    // Rays behind the number, like on a prize ticket
    ctx.save()
    ctx.translate(0,40)
    for(let i=0;i<24;i++) {
      line('M0 0L-42 -900H42Z',i%2?'#ffe9b4':ivory)
      ctx.rotate(Math.PI/12)
    }
    ctx.restore()
    rect(-w/2,-h/2,w,40,magenta)
    for(const x of [-1,1]) {
      for(let y=-330;y<400;y+=34)rect(x*438-3,y,6,18,'#c98a4a')
      mark(x*505,-190,44,magenta)
      mark(x*505,150,44,violet)
    }
    type(heading,-218,108,520,violet,900)
    type(value,212,540,800,plum,900)
  }],
  herocard:({ctx,heading,rect,ring,type,line,rays,mark})=>{
    const frame=(w,h,paint)=>{
      ctx.strokeStyle=paint
      ctx.lineWidth=9
      ctx.stroke(new Path2D(`M${-w/2+128} ${42-h/2}H${w/2-128}L${w/2-42} ${128-h/2}V${h/2-128}L${w/2-128} ${h/2-42}H${128-w/2}L${42-w/2} ${h/2-128}V${128-h/2}Z`))
    }
    return [(w,h)=>{
      rect(-w/2,-h/2,w,h,plum)
      ctx.save()
      ctx.translate(0,-20)
      rays(24,()=>line('M0 0L-48 -900H48Z','#3b1878'))
      ctx.restore()
      for(let x=-4;x<=4;x++)for(let y=-6;y<=6;y++)if((x+y)%2)mark(x*108,y*108-20,20,'#6d37cc')
      ring(330,plum,0,0,-20)
      ring(330,gold,10,0,-20)
      ring(304,'#8d4dff',4,0,-20)
      ctx.save()
      ctx.translate(0,-20)
      rays(8,i=>line(i%2?'M0 -318L-40 -200H40Z':'M0 -430L-52 -200H52Z',gold))
      ctx.restore()
      frame(w,h,gold)
      type('KASSETTO',h/2-92,96,360,gold,900)
    },(value,w,h)=>{
      rect(-w/2,-h/2,w,h,'#fff0cf')
      ctx.save()
      ctx.translate(0,20)
      rays(24,()=>line('M0 0L-60 -1000H60Z','#ffe2a2'))
      ctx.restore()
      rect(-w/2,-h/2,w,268,violet)
      rect(-w/2,268-h/2,w,12,gold)
      frame(w,h,gold)
      type(heading,-492,120,560,ivory,900)
      type(value,268,600,800,plum,900)
      // Empty places for the five stars
      for(let i=0;i<5;i++)line(`M${range5(i*176-352,500,78)}Z`,'#d9b27a')
    }]
  },
  tower:({heading,rect,type,line,mark})=>[()=>rect(-500,-500,1000,1000,plum),(value,w,h)=>{
    rect(-w/2,-h/2,w,h,plum)
    for(let y=-540;y<540;y+=60)for(let x=-600;x<=600;x+=120)mark(x+(y/60&1)*60,y+30,9,'#4d2496')
    for(const x of [-1,1])rect(x*478-7,-h/2,14,h,gold)
    type(heading,-322,136,600,gold,900)
    type(value,408,770,870,ivory,900)
  }],
  anvil:({ctx,heading,rect,type,line})=>{
    // Red heat at the edge, yellow heat in the middle
    const iron=(w,h)=>{
      const heat=ctx.createRadialGradient(0,40,60,0,40,620)
      for(const [stop,paint] of [[0,'#fff3a6'],[.35,'#ffc93c'],[.68,'#ff7a1c'],[1,'#c42a10']])heat.addColorStop(stop,paint)
      rect(-w/2,-h/2,w,h,heat)
      ctx.strokeStyle='#5a120c'
      ctx.lineWidth=10
      ctx.stroke(new Path2D('M-470 -338H470L518 -290V290L470 338H-470L-518 290V-290Z'))
    }
    return [(w,h)=>{
      iron(w,h)
      // The outline of a sword, still to be forged
      ctx.save()
      ctx.rotate(-.42)
      line('M-420 0L-330 -46H150V46H-330Z','#8c2210')
      line('M150 -120H196V120H150ZM196 -26H350V26H196ZM350 -44H410V44H350Z','#8c2210')
      line('M-350 0H150','#ffb52e',12)
      ctx.restore()
    },(value,w,h)=>{
      iron(w,h)
      type(heading,-206,112,560,'#7a1a0d',900)
      for(const x of [-1,1])line(`M${x*300} -262H${x*430}V-246H${x*300}Z`,'#7a1a0d')
      type(value,272,570,880,'#2b0d10',900)
    }]
  },
  helmet:({ctx,heading,rect,type,line,rays})=>[()=>rect(-500,-500,1000,1000,'#2a1418'),(value,w,h)=>{
    rect(-w/2,-h/2,w,h,'#1c0a0e')
    ctx.save()
    ctx.translate(0,80)
    rays(20,()=>line('M0 0L-34 -900H34Z','#34110f'))
    ctx.restore()
    const flames=ctx.createLinearGradient(0,60,0,420)
    for(const [stop,paint] of [[0,'#ffd35a00'],[.5,'#ff7a1c99'],[1,'#ff3d14']])flames.addColorStop(stop,paint)
    line('M-420 430V250Q-380 330 -350 260Q-330 180 -350 90Q-250 170 -262 290Q-200 230 -214 130Q-120 220 -140 320Q-60 270 -60 170Q20 240 10 320Q80 260 76 150Q160 230 142 320Q210 270 206 170Q290 230 268 310Q340 230 336 110Q400 200 380 290L420 250V430Z',flames)
    type(heading,-220,122,600,gold,900)
    for(const x of [-1,1])rect(x*330-34,-268,68,12,gold)
    const glow=ctx.createLinearGradient(0,-150,0,290)
    for(const [stop,paint] of [[0,'#fffbe0'],[.55,'#ffd554'],[1,'#ff9a2a']])glow.addColorStop(stop,paint)
    ctx.shadowColor='#ff6a1c'
    ctx.shadowBlur=26
    type(value,286,590,720,glow,900)
    ctx.shadowBlur=0
  }],
  headset:({ctx,heading,rect,type,line})=>[()=>rect(-500,-500,1000,1000,'#2a1418'),(value,w,h)=>{
    const back=ctx.createLinearGradient(0,-h/2,0,h/2)
    back.addColorStop(0,'#0c2447')
    back.addColorStop(1,'#2a0c2c')
    rect(-w/2,-h/2,w,h,back)
    // A field of the game, seen in perspective
    for(let i=-9;i<=9;i++)line(`M${i*34} 70L${i*190} 390`,'#ff4d6d66',5)
    for(const y of [70,98,142,210,310])line(`M-650 ${y}H650`,'#ff4d6d66',5)
    for(const x of [-1,1])for(const y of [-1,1])line(`M${x*590} ${y*236}V${y*322}H${x*500}`,'#7ff3ff',11)
    type(heading,-206,104,620,'#7ff3ff',900)
    const {cells,width}=lit(value), p=Math.min(66,1060/width)
    for(const [dx,paint] of [[10,'#ff2f5a'],[-10,'#19c8ff'],[0,'#fff']])for(const [x,y] of cells)rect((x-width/2)*p+dx,64+(y-3.5)*p,p+1,p+1,paint)
    for(let y=-h/2;y<h/2;y+=16)rect(-w/2,y,w,5,'#00000030')
  }]
}
const range5=(x,y,r)=>Array.from({length:10},(_,i)=>{
  const s=i%2?r*.46:r, a=i*Math.PI/5
  return (x+s*Math.sin(a)).toFixed(1)+' '+(y-s*Math.cos(a)).toFixed(1)
}).join('L')
