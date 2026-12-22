// Everything that falls, flies or glows. Each painter draws one picture for one
// moment. The time alone decides where things are, so nothing has to be remembered.
const random = (i, k) => { const n = Math.sin(i*127.1+k*311.7)*43758.5453; return n-Math.floor(n) }
const turn = Math.PI*2
// The way something has covered that is slowed down by air. "pull" is gravity.
const glide = (speed, pull, drag, time) => pull/drag*time+(speed-pull/drag)*(1-Math.exp(-drag*time))/drag
const pick = (list, i) => list[i%list.length]

export function snow(context, time, width, height, length) {
  const count = Math.min(760,width*height/1250)
  context.fillStyle = '#fff'
  for (let i=0; i<count; i++) {
    const near = .3+.7*random(i,1)**2, age = time-random(i,2)*(length-3.5), y = age*(48+92*near)-12
    if (age<0 || y>height+12) continue
    const x = random(i,3)*(width+120)-60+Math.sin(age*(.5+random(i,4))+i)*16*near+age*9
    context.globalAlpha = .5+.5*near
    context.beginPath()
    context.arc(x,y,1.1+4.2*near**1.6,0,turn)
    context.fill()
  }
}

export function rain(context, time, width, height) {
  const count = Math.min(460,width*height/2300), way = height+90
  context.strokeStyle = '#d5e6f7'
  for (const near of [.5,.75,1]) {
    context.globalAlpha = .22+.3*near
    context.lineWidth = .7+.8*near
    context.beginPath()
    for (let i=0; i<count/3; i++) {
      const seed = i+near*1000, y = (random(seed,1)*way+time*(620+560*near))%way-70, x = random(seed,2)*(width+140)-y*.13
      context.moveTo(x,y)
      context.lineTo(x-4.6*near,y+36*near)
    }
    context.stroke()
  }
  // Rings where the drops land
  context.globalAlpha = .5
  context.lineWidth = 1
  for (let i=0; i<Math.min(40,width/16); i++) {
    const age = (time*1.6+random(i,3))%1, round = Math.floor(time*1.6+random(i,3))
    context.beginPath()
    context.ellipse(random(i+round*50,4)*width,height-6-random(i+round*50,5)*34,2+age*13,1+age*3.5,0,0,turn)
    context.globalAlpha = .5*(1-age)
    context.stroke()
  }
}

// Leaves and petals cross the page in waves and show both sides.
function drift(context, time, width, height, length, {count, colors, size, shape}) {
  for (let i=0; i<count; i++) {
    const way = 3+2.4*random(i,2), age = time-random(i,1)*(length-way), u = age/way
    if (u<0 || u>1) continue
    const x = -50+(width+100)*(u+.05*Math.sin(u*10+i))
    const y = height*(1.15*random(i,3)-.2+.34*u+.08*Math.sin(u*(6+4*random(i,4))+i))
    context.save()
    context.translate(x,y)
    context.rotate(i+age*(1+2.4*random(i,5)))
    context.scale(.25+.75*Math.abs(Math.cos(age*(1.6+2*random(i,6))+i)),1)
    context.fillStyle = pick(colors,i)
    shape(context,size*(.55+.75*random(i,7)))
    context.restore()
  }
}

export const petals = (context, time, width, height, length) => drift(context,time,width,height,length,{
  count:Math.min(260,width*height/3200), size:9, colors:['#ffd3e2','#ffb7d0','#ff9dc0','#ffe6ef','#f989b2'],
  shape(context, size) {
    context.beginPath()
    context.moveTo(0,-size*.72)
    context.bezierCurveTo(size*.5,-size*1.15,size*1.05,-size*.2,0,size)
    context.bezierCurveTo(-size*1.05,-size*.2,-size*.5,-size*1.15,0,-size*.72)
    context.fill()
  }
})

export const leaves = (context, time, width, height, length) => drift(context,time,width,height,length,{
  count:Math.min(110,width*height/7000), size:15, colors:['#4f9d3a','#6fbb45','#3a7f36','#93c94f','#d0b544'],
  shape(context, size) {
    context.beginPath()
    context.moveTo(0,-size)
    context.quadraticCurveTo(size*.95,-size*.1,0,size)
    context.quadraticCurveTo(-size*.95,-size*.1,0,-size)
    context.fill()
    context.strokeStyle = '#1f4a2388'
    context.lineWidth = 1.2
    context.beginPath()
    context.moveTo(0,-size*.8)
    context.lineTo(0,size*1.3)
    context.stroke()
  }
})

const party = ['#e4372a','#fbbb35','#1c6fd6','#129e8c','#ee5c8c','#7a45c8','#fff1d2']

// Two cannons in the lower corners
export function confetti(context, time, width, height) {
  const reach = Math.max(width*.72,height*.5)
  const count = Math.min(520,width*height/1500)
  for (let i=0; i<count; i++) {
    const right = i%2, age = time-(i%6)*.32-random(i,1)*.12
    if (age<0) continue
    const x = glide(reach*(.25+1.5*random(i,2)),0,1.5,age), y = height+10+glide(-height*(1.5+1.5*random(i,3)),height*.42,1.5,age)
    if (y>height+20) continue
    context.save()
    context.translate(right ? width-x : x,y)
    context.rotate(i+age*(random(i,4)-.5)*9)
    context.scale(1,Math.cos(age*(5+6*random(i,5))+i))
    context.fillStyle = pick(party,i)
    if (i%5) context.fillRect(-5,-7.5,10,15)
    else { context.beginPath(); context.arc(0,0,6.5,0,turn); context.fill() }
    context.restore()
  }
}

export function embers(context, time, width, height, length, {x = width/2, y = height, spread = width} = {}) {
  context.globalCompositeOperation = 'lighter'
  for (let i=0; i<320; i++) {
    const life = 1.5+1.9*random(i,1), age = time-random(i,2)*(length-life), u = age/life
    if (u<0 || u>1) continue
    const side = random(i,3)-.5
    context.globalAlpha = Math.min(1,u*8)*(1-u)
    context.fillStyle = u<.25 ? '#ffe9a0' : u<.55 ? '#ffb13d' : u<.8 ? '#ff6a24' : '#b5230b'
    context.beginPath()
    context.arc(x+side*spread+side*340*u*u+Math.sin(age*4+i)*17*u,y-(120+280*random(i,4))*age*(1-.24*u),1+4.6*(1-u)*(.35+random(i,5)),0,turn)
    context.fill()
  }
}

// When the rockets burst, in seconds. The sound in sound.js uses the same list.
export const shots = [.1,.75,1.2,1.75,2.3,2.7,3.2,3.75,4.15]
const letters = new Map()
// Places on the outline of a text, to send the last sparks there.
function dots(text) {
  if (!letters.has(text)) {
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d',{willReadFrequently:true}), found = []
    canvas.width = 200
    canvas.height = 70
    context.font = '900 84px "Barlow Condensed",sans-serif'
    context.textAlign = 'center'
    context.fillText(text,100,64)
    const {data} = context.getImageData(0,0,200,70)
    for (let y=0; y<70; y+=3) for (let x=0; x<200; x+=3) if (data[(y*200+x)*4+3]>120) found.push([x-100,y-35])
    letters.set(text,found)
  }
  return letters.get(text)
}

export function fireworks(context, time, width, height, length, {text}) {
  context.globalCompositeOperation = 'lighter'
  context.lineCap = 'round'
  const unit = Math.min(1,Math.max(.62,width/1100))
  shots.forEach((start,k) => {
    const x = width*(.5+(k%2 ? 1 : -1)*(.08+.33*random(k,1))), top = height*(.16+.26*random(k,2)), age = time-start-.66
    if (time<start) return
    if (age<0) {
      const u = (time-start)/.66
      for (let i=0; i<9; i++) {
        const back = Math.max(0,u-i*.028)
        context.globalAlpha = (1-i/9)*.9
        context.fillStyle = '#ffe2a6'
        context.fillRect(x-1.2,height-(height-top)*(1-(1-back)**2),2.4,5)
      }
      return
    }
    if (age>1.9) return
    for (let i=0; i<96; i++) {
      const angle = turn*i/96+random(k,3), speed = (210+210*random(i+k*100,4))*unit*(i%3 ? 1 : .55)
      const at = moment => [x+glide(Math.cos(angle)*speed,0,1.8,moment),top+glide(Math.sin(angle)*speed,115,1.8,moment)]
      context.globalAlpha = Math.max(0,1-age/1.9)**1.2*(age>1 && Math.floor(age*24+i)%3===0 ? .25 : 1)
      context.strokeStyle = i%3 ? pick(party,k*2) : pick(party,k*2+3)
      context.lineWidth = 3.2
      context.beginPath()
      context.moveTo(...at(Math.max(0,age-.1)))
      context.lineTo(...at(age))
      context.stroke()
    }
  })
  // The last rocket writes into the sky.
  const age = time-shots.at(-1)-1.3, scale = Math.min(4.6,width*.9/200)
  if (!text || age<0) return
  dots(text).forEach(([x,y],i) => {
    const reach = 1-Math.exp(-5*age), fall = Math.max(0,age-1.7)
    context.globalAlpha = Math.max(0,1-fall/1.3)*(.7+.3*Math.sin(age*14+i))
    context.fillStyle = i%4 ? '#ffd36a' : '#fff6da'
    context.beginPath()
    context.arc(width/2+x*scale*reach,height*.36+y*scale*reach+fall*fall*(50+60*random(i,6)),.8+scale*.44,0,turn)
    context.fill()
  })
}

// Round cartoon smoke at a list of places {x, y, size, at}. It lasts for a second.
export function puffs(context, time, places) {
  for (const [color,shift] of [['#c9ced8',.05],['#fff',0]]) {
    context.fillStyle = color
    places.forEach(({x,y,size,at = 0},k) => {
      const age = time-at
      if (age<0 || age>1) return
      const grown = 1-Math.exp(-7*age)
      for (let i=0; i<13; i++) {
        const angle = turn*i/13+random(k,1)*6, away = i ? size*(.2+.42*random(i+k*20,2))*grown : 0
        const radius = size*(i ? .15+.17*random(i+k*20,3) : .4)*(.45+.65*grown)*Math.max(0,1-age**3)
        context.beginPath()
        context.arc(x+Math.cos(angle)*away,y+Math.sin(angle)*away-size*.28*age*age+shift*size,radius,0,turn)
        context.fill()
      }
    })
  }
}

// Steam along the edges of the page
export function steam(context, time, width, height, length) {
  const size = Math.min(170,width*.24), places = []
  for (let i=0; i<34; i++) {
    const at = random(i,1)*(length-1.2), side = i%3
    places.push({x:side===2 ? random(i,2)*width : side ? width-size*.25*random(i,2) : size*.25*random(i,2),
      y:side===2 ? height-size*.1 : height*(.2+.85*random(i,3)), size:size*(.6+.6*random(i,4)), at})
  }
  puffs(context,time,places)
}

// A band of tape through a list of points. Seen from its edge it becomes thin.
export function ribbon(context, points, amount, [dx,dy]) {
  const last = amount*(points.length-1)
  for (let i=0; i<last; i++) {
    const [x,y] = points[i], [nx,ny] = points[i+1], part = Math.min(1,last-i)
    const ex = x+(nx-x)*part, ey = y+(ny-y)*part, slope = Math.sin(Math.atan2(ny-y,nx-x)*2+.7), shine = Math.max(0,slope)**6*70
    context.fillStyle = `rgb(${70+slope*36+shine},${43+slope*23+shine},${31+slope*16+shine})`
    context.beginPath()
    context.moveTo(x,y)
    context.lineTo(ex,ey)
    context.lineTo(ex+dx,ey+dy)
    context.lineTo(x+dx,y+dy)
    context.closePath()
    context.fill()
    // Close the hairlines between the pieces.
    context.strokeStyle = context.fillStyle
    context.lineWidth = .8
    context.stroke()
  }
}
