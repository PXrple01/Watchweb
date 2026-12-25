// The number stamp of the lending library, a model like the objects in the pictures. Its
// shape is in props/library.js. This file gives it light and colours and lets it come down
// on a paper: the lending card in reading.js and the slip in night.js. Its colours are those
// of the video recorder and follow the design of the page.
import { geometry } from './props/geometry.js'
import { begin, busy, finish } from './props/programs.js'
import { pitch, project, roll, shift, steps } from './space.js'

// In the space of the stamp x points right, y up from the paper and z down the page.
const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float kind;
layout(location=3) in float part;
uniform highp int scene;
uniform mat4 place,screen;
uniform float press;
uniform vec4 wheels[7],reach;
out vec3 pos,N,v;
flat out float finish;
flat out vec4 wheel;
const float slope=.5827, R=.9;
void main(){
  vec3 p=point, n=normal;
  finish=kind;
  if(scene==1){
    // A number wheel is a strip of a cylinder behind the window.
    wheel=wheels[gl_InstanceID];
    float side=float(gl_VertexID%2)*2.-1., a=(float(gl_VertexID/2)/10.-.5)*.68;
    v=vec3(side,a*R/.5,0.);
    p=vec3(wheel.x+side*wheel.y,R*sin(a),.062-R*(1.-cos(a)));
    n=vec3(0.,sin(a),cos(a));
    float s=sin(slope), c=cos(slope);
    p=vec3(p.x,p.y*c+p.z*s+1.3,p.z*c-p.y*s+.31);
    n=vec3(0.,n.y*c+n.z*s,n.z*c-n.y*s);
  }else if(scene==2){
    // As much of the paper as the shadow reaches
    v=vec3(float(gl_VertexID%2),float(gl_VertexID/2),0.);
    p=vec3(mix(reach.xy,reach.zw,v.xy),0.).xzy;
    pos=p;
    gl_Position=screen*vec4(p,1.);
    return;
  }else{
    v=p;
    if(part==1.)p.y-=press;
  }
  pos=(place*vec4(p,1.)).xyz;
  N=mat3(place)*n;
  gl_Position=screen*vec4(pos,1.);
}`

// What everything polished reflects. The capsule machine stands in the same room.
export const reflections = `
// The room that polished metal reflects: a bright window at the top left, dark walls, paper.
vec3 room(vec3 r){
  vec3 c=mix(vec3(.96,.92,.84),vec3(.07,.07,.1),smoothstep(-.2,.03,r.y));
  c=mix(c,vec3(.52,.55,.62),smoothstep(.02,.75,r.y));
  c+=vec3(1.,.98,.93)*smoothstep(.78,.86,dot(r,normalize(vec3(-.62,.62,.5))));
  c+=vec3(.34,.38,.46)*smoothstep(.86,.93,dot(r,normalize(vec3(.86,.42,.3))));
  return c;
}
// The window itself, as a sharp highlight on everything round and glossy
float window(vec3 r){
  vec3 to=normalize(vec3(-.5,.76,.42)), across=normalize(cross(vec3(0.,1.,0.),to));
  vec2 q=abs(vec2(dot(r,across),dot(r,cross(to,across))))-vec2(.15,.2);
  return dot(r,to)>0.?smoothstep(.035,-.035,max(q.x,q.y)):0.;
}`

const fragment = `#version 300 es
precision highp float;
uniform highp int scene;
uniform mat4 place;
uniform float press;
uniform vec3 view,shell[2],lacquer[2];
uniform vec4 edge;
uniform sampler2D digits,label,shadow;
in vec3 pos,N,v;
flat in float finish;
flat in vec4 wheel;
out vec4 color;
const vec3 sun=vec3(-.452,.843,.291);
${reflections}
void main(){
  if(scene==2){
    // The shadow lies on the paper and not on the air beside it.
    vec2 inside=min(pos.xz-edge.xy,edge.zw-pos.xz)/fwidth(pos.xz);
    color=vec4(vec3(.09,.05,.09),1.)*texture(shadow,v.xy).r*clamp(min(inside.x,inside.y)+.5,0.,1.);
    return;
  }
  // The triangle itself knows which of its sides you see.
  vec3 n=normalize(N), side=cross(dFdx(pos),dFdy(pos));
  if(dot(side,view)*dot(side,n)<0.)n=-n;
  vec3 r=reflect(-view,n);
  float facing=max(0.,dot(n,view)), rim=pow(1.-facing,4.);
  // The handle stands between the lamp and the case.
  vec3 local=pos-place[3].xyz;
  vec3 grip=vec3(0.,2.42-press,-.29)-local;
  float along=dot(grip,sun);
  float lamp=finish==2.||along<.3?1.:.45+.55*smoothstep(.27,.58,length(grip-along*sun));
  float light=smoothstep(-.45,1.,dot(n,sun))*lamp;
  // Close to the paper it gets darker, and the paper shines back.
  float ground=mix(.62,1.,smoothstep(.0,.5,pos.y));
  vec3 glow=vec3(.3,.27,.23)*max(0.,-n.y+.25)*.5;
  vec3 c;
  if(scene==1){
    c=vec3(1.,.965,.88);
    if(wheel.w<2.){
      // The next number comes from below.
      float ink=wheel.w<1.?texture(digits,vec2(.5+.5*v.x,(wheel.z-v.y+.5)/10.)).r:0.;
      c=mix(c,vec3(.09,.075,.1),ink);
    }else c=mix(c,vec3(.09,.075,.1),smoothstep(.62,.5,length(vec2(v.x*wheel.y,(v.y+.31)*.5)*13.)));
    float edge=abs(v.y);
    c*=(1.12-1.5*edge*edge)*mix(.78,1.,smoothstep(1.,.86,abs(v.x)))*(.8+.24*light);
    c*=1.-.45*smoothstep(.3,.62,v.y);
    float glass=v.y*.62+wheel.x+v.x*wheel.y;
    c+=.075*smoothstep(-.52,-.5,glass)*smoothstep(-.02,-.04,glass);
  }else if(finish==0.){
    c=mix(shell[0],shell[1],light);
    if(v.z>.597){
      vec4 ink=texture(label,vec2(.5+v.x/1.56,.5-(v.y-.6)/.36));
      if(v.y>.42&&v.y<.78)c=mix(c,ink.rgb*(.72+.34*light),ink.a);
    }
    c=c*ground+(.05+.55*rim)*room(r)*mix(.55,1.,lamp)+glow*shell[1];
  }else if(finish==2.){
    c=mix(lacquer[0],lacquer[1],light*light)+(.06+.55*rim)*room(r)+glow*.4;
    c+=.62*window(r)+.1*pow(max(0.,dot(n,normalize(sun+view))),12.);
  }else if(finish==3.){
    c=mix(vec3(.36,.035,.07),vec3(.85,.16,.2),light)+.12*rim;
  }else if(finish==4.){
    c=vec3(.045,.042,.055)+vec3(.13,.13,.15)*light+(.07+.5*rim)*room(r)*lamp;
  }else if(finish==8.){
    c=vec3(.02,.018,.026);
  }else if(finish==12.){
    c=mix(vec3(.24,.24,.28),vec3(.8,.8,.82),light)*ground+.26*room(r);
  }else{
    // Polished metal is dark at its edges and has long streaks of light.
    c=room(r)*vec3(.95,.96,1.);
    if(abs(n.y)<.3){
      float round=dot(n,normalize(vec3(view.x,0.,view.z))), way=n.x*view.z-n.z*view.x;
      c=mix(vec3(.12,.12,.16),vec3(.8,.8,.83),smoothstep(.1,.75,round));
      c=mix(c,vec3(1.,.99,.96),smoothstep(-.62,-.5,way)*smoothstep(-.22,-.34,way));
      c=mix(c,vec3(.34,.35,.41),smoothstep(.12,.3,way)*smoothstep(.6,.42,way));
    }
    c=c*mix(.6,1.,lamp)*ground+.08*light;
  }
  color=vec4(c,1.);
}`

// The shadow is soft everywhere, so it is worked out once for every picture as a small one of
// its own and then only laid on the paper. x and y run over its reach, see "shadowReach".
const shade = {size:[224,176], vertex:`#version 300 es
uniform vec4 reach;
out vec2 at;
void main(){
  vec2 corner=vec2(gl_VertexID%2,gl_VertexID/2);
  at=mix(reach.xy,reach.zw,corner);
  gl_Position=vec4(corner*2.-1.,0.,1.);
}`, fragment:`#version 300 es
precision highp float;
uniform vec3 stamp;
uniform float press;
in vec2 at;
out vec4 color;
// How much of a box is between the light and this point: a soft shadow without a picture.
float box(vec2 middle,vec2 size,float soft){
  vec2 q=at-middle, e=tanh(clamp((q+size)/soft,-9.,9.))-tanh(clamp((q-size)/soft,-9.,9.));
  return .25*e.x*e.y;
}
float ball(vec2 middle,float size,float soft){
  return smoothstep(size+soft,size-soft,length(at-middle));
}
void main(){
  // Every part of the stamp throws its own shadow. The higher it is, the softer and farther.
  float high=stamp.y;
  vec2 away=vec2(${[.452,-.291].map(way => (way/.843).toFixed(6))}), foot=stamp.xz;
  float dark=box(foot+away*(high+.12),vec2(.97,.71),.05+.24*high), sum=pow(dark,8.);
  for(int i=0;i<9;i++){
    float t=float(i)/8., y=high+.35+1.35*t;
    sum+=pow(box(foot+vec2(0.,-.29*t*t)+away*y,vec2(.86,.58-.27*t*t),.12+.2*y),8.);
  }
  for(int i=0;i<4;i++){
    float y=high+1.9+.2*float(i)-press;
    sum+=pow(ball(foot+vec2(0.,-.29)+away*y,i<1?.12:.41,.12+.13*y)*.8,8.);
  }
  dark=min(1.,pow(sum,.125)*.94);
  float touch=box(foot,vec2(.95,.69),.07)*exp(-7.*high);
  // High up there is so much light around the stamp that no shadow is left.
  color=vec4((1.-(1.-.46*dark)*(1.-.5*touch))*(1.-smoothstep(.6,2.4,high)));
}`}
const highest = 2.4
// Where the paper is dark at all: left, top, right and bottom. Beyond it nobody can see it.
export function shadowReach([x, high, z], press = 0) {
  const [across,down] = [.452/.843,-.291/.843], edge = 2.8
  const spots = [[0,.97,.71,.05+.24*high,high+.12],[0,.95,.69,.07,0]]
  for (let i=0; i<9; i++) {
    const t = i/8, y = high+.35+1.35*t
    spots.push([-.29*t*t,.86,.58-.27*t*t,.12+.2*y,y])
  }
  for (const i of [0,1,2,3]) {
    const y = high+1.9+.2*i-press, size = i<1 ? .12 : .41
    spots.push([-.29,size,size,(.12+.13*y)/edge,y])
  }
  const most = (way, list) => Math[way](...spots.map(list))
  return [
    x+most('min',([,wide,,soft,y]) => across*y-wide-edge*soft), z+most('min',([back,,deep,soft,y]) => back+down*y-deep-edge*soft),
    x+most('max',([,wide,,soft,y]) => across*y+wide+edge*soft), z+most('max',([back,,deep,soft,y]) => back+down*y+deep+edge*soft)
  ]
}

function sheet(width, height) {
  const canvas = document.createElement('canvas')
  Object.assign(canvas,{width,height})
  return canvas.getContext('2d',{willReadFrequently:true})
}
// All digits below each other. The strip is a ring: after the nine comes the zero.
function digitStrip() {
  const ctx = sheet(104,1600)
  ctx.fillRect(0,0,104,1600)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.font = '900 158px "Barlow Condensed", sans-serif'
  for (let i=0; i<10; i++) ctx.fillText(i,52,i*160+134,100)
  return ctx.canvas
}
export function nameplate(ink, stripes) {
  const ctx = sheet(1040,240)
  ctx.fillStyle = ink
  ctx.font = 'italic 900 190px "Barlow Condensed", sans-serif'
  ctx.fillText('KASSETTO',36,186,660)
  stripes.forEach((color,i) => {
    ctx.fillStyle = color
    ctx.beginPath()
    for (const [x,y] of [[48,44],[106,44],[58,190],[0,190]]) ctx.lineTo(760+i*76+x,y)
    ctx.fill()
  })
  return ctx.canvas
}

// Colours of the design as the browser writes them, and as three numbers for the graphics
// chip. The element has to be on the page for that.
export function dyes(element, ...list) {
  const names = list.map(name => {
    element.style.color = `var(--${name})`
    return getComputedStyle(element).color
  })
  element.style.color = ''
  const ctx = sheet(1,1), mixed = names.map(colour => {
    ctx.fillStyle = colour
    ctx.fillRect(0,0,1,1)
    return [...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v => v/255)
  })
  return {names,mixed}
}

// Builds the stamp in small steps, so that the page can go on between them. Whoever needs it
// at once answers a step with "true".
function* build() {
  const canvas = document.createElement('canvas')
  canvas.className = 'stamper'
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
  if (!gl) return null
  const program = begin(gl,vertex,fragment), shader = begin(gl,shade.vertex,shade.fragment), at = name => gl.getUniformLocation(program,name)
  yield
  const mesh = geometry('stamp')
  while (!(yield) && (busy(gl,program) || busy(gl,shader)));
  finish(gl,program)
  finish(gl,shader)
  // The small picture of the shadow
  const dark = gl.createFramebuffer(), spots = Object.fromEntries(['reach','stamp','press'].map(name => [name,gl.getUniformLocation(shader,name)]))
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,...shade.size)
  for (const [name,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,name,value)
  gl.bindFramebuffer(gl.FRAMEBUFFER,dark)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.useProgram(program)
  gl.uniform1i(at('shadow'),2)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
  for (const [index,offset] of [0,3,6,7].entries()) {
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,index<2 ? 3 : 1,gl.FLOAT,false,32,offset*4)
  }
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
  const textures = ['digits','label'].map((name,i) => {
    gl.uniform1i(at(name),i)
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,i ? gl.CLAMP_TO_EDGE : gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    if (sharp) gl.texParameteri(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,4)
    return picture => {
      gl.activeTexture(gl.TEXTURE0+i)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,picture)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
  })
  gl.enable(gl.DEPTH_TEST)
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  const uniform = Object.fromEntries(['scene','place','screen','press','view','edge','reach','shell','lacquer','wheels'].map(name => [name,at(name)]))
  const colours = ['case-4','case-1','key-2','key-1','print','stripe-1','stripe-2','stripe-3']
  let dyed
  const machine = {
    canvas,
    get lost() { return gl.isContextLost() },
    // Takes over the colours of the design. The canvas has to be on the page for that.
    dye() {
      const style = getComputedStyle(canvas), written = colours.map(name => style.getPropertyValue('--'+name)).join()
      if (written===dyed) return
      dyed = written
      const {names,mixed} = dyes(canvas,...colours)
      const [dark,light,deep,shine] = mixed
      gl.uniform3fv(uniform.shell,[...dark,...light])
      gl.uniform3fv(uniform.lacquer,[...deep.map(v => v*.6),...shine])
      textures[0](digitStrip())
      textures[1](nameplate(names[4],names.slice(5)))
    },
    // The graphics chip only gets ready with the first picture. A tiny one is enough.
    warm() {
      const blank = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
      Object.assign(canvas,{width:8,height:8})
      machine.draw({place:blank,screen:blank,view:[0,1,0],wheels:numberWheels('0').map(wheel => wheel(1))})
      gl.flush()
    },
    // place: from the stamp to the paper, screen: from the paper to the picture,
    // edge: where the paper ends (left, top, right, bottom)
    draw({place,screen,view,edge = [-9,-9,9,9],press = 0,wheels}) {
      const spot = place.slice(12,15), low = spot[1]<highest, reach = low && shadowReach(spot,press)
      if (low) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,dark)
        gl.viewport(0,0,...shade.size)
        gl.useProgram(shader)
        gl.uniform4fv(spots.reach,reach)
        gl.uniform3fv(spots.stamp,spot)
        gl.uniform1f(spots.press,press)
        gl.disable(gl.DEPTH_TEST)
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
        gl.enable(gl.DEPTH_TEST)
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        gl.useProgram(program)
        gl.uniform4fv(uniform.reach,reach)
      }
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix4fv(uniform.place,false,place)
      gl.uniformMatrix4fv(uniform.screen,false,screen)
      gl.uniform3fv(uniform.view,view)
      gl.uniform4fv(uniform.edge,edge)
      gl.uniform1f(uniform.press,press)
      if (low) {
        gl.enable(gl.BLEND)
        gl.depthMask(false)
        gl.uniform1i(uniform.scene,2)
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
        gl.disable(gl.BLEND)
        gl.depthMask(true)
      }
      gl.uniform1i(uniform.scene,0)
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/8)
      gl.uniform1i(uniform.scene,1)
      gl.uniform4fv(uniform.wheels,wheels.flat())
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,22,wheels.length)
    }
  }
  return machine
}

let machine, building
// One more step. The answer is "false" as long as something is left to do.
export function buildStamp(hurry) {
  if (machine?.lost) machine = building = undefined
  if (machine!==undefined) return true
  try {
    building ??= build()
    const {done,value} = building.next(hurry)
    if (done) machine = value
    return done
  } catch (error) {
    console.warn('3D',error)
    machine = null
    return true
  }
}
// Is built once, the first time somebody looks at the manga. Without WebGL there is no stamp.
export function readyStamp() {
  while (!buildStamp(true));
  return machine
}

// The number wheels: "text" is what the stamp prints, "before" the number from last time.
// Every wheel passes more digits than the one on its left. There are at least three.
export function numberWheels(text, before = '') {
  const signs = [...text], old = [...before.padStart(signs.length,'0')].slice(-signs.length)
  const list = signs.map((sign,i) => /\d/.test(sign) ? {from:Number(old[i]) || 0,to:Number(sign),turns:Math.floor(i/2)+1,kind:0} : {from:0,to:0,turns:0,kind:2})
  while (list.length<3) list.unshift({from:0,to:0,turns:0,kind:1})
  const wide = list.map(wheel => wheel.kind===2 ? .4 : 1), all = wide.reduce((sum,w) => sum+w), room = 1.25
  let x = -room/2
  return list.map(({from,to,turns,kind},i) => {
    const width = wide[i]/all*room, middle = x+width/2, way = turns ? (to-from+10)%10+10*turns : 0
    x += width
    // p runs from 0 to 1 while the wheels turn. The last wheel stops last.
    return p => {
      const own = Math.min(1,p/(.7+.3*(i+1)/list.length))
      return [middle,width/2-.008,from+way*(1-(1-own)**3),kind]
    }
  })
}

// The stamp comes down from the upper edge. On its way it sets the number, then it presses
// and leaves again. Its measures are half widths of its own foot, see props/library.js, and
// its time begins when it hits the paper.
//   paper: from the paper around the stamp to the window, turn: how the paper lies in space
//   top: where the free part of the window begins, side: where the stamp comes from
export const striking = {before:570,after:420}
const mix = (a, b, x) => a+(b-a)*x, part = (time, from, to) => Math.max(0,Math.min(1,(time-from)/(to-from)))
export const soft = x => x*x*(3-2*x)
const arriving = x => 1-(1-x)**2.2
// Its own size. The crank stands out on the right.
const corners = [-1,1.08].flatMap(x => [0,2.75].flatMap(y => [-.75,.75].map(z => [x,y,z])))
export function strike({layer,animate,begun}, {paper,turn,depth,top,side,edge,text,before,hit}) {
  const stamp = readyStamp(), {canvas} = stamp, {before:early,after} = striking, duration = early+after
  // How far it has to go until nothing of it is left on the screen
  const [x,y] = project(paper,[0,0,0]), size = Math.abs(project(paper,[1,0,0])[0]-x), far = Math.min(8,((y-top)/size+.6)/.9)
  // Where it stands at a moment, and how far you press it down
  const moment = time => {
    const away = 1-arriving(part(time,-early,-150)), down = part(time,-140,0)**2, up = part(time,95,after)**2
    const gone = Math.max(away,up), lean = -side*(9*away+5*up)
    return {
      place:steps(shift(-side*gone*1.7,mix(.5,far,away)*(1-down)+far*up,-gone*far*.33),roll(lean),pitch(-8*gone)),
      press:.2*soft(part(time,-14,40))*(1-soft(part(time,85,190)))
    }
  }
  // The picture is as large as the space in which it moves, but never larger than the window.
  let left = innerWidth, right = 0, bottom = top+1
  for (let i=0; i<=40; i++) {
    const {place,press} = moment(i/40*duration-early), spot = place.slice(12,15), pose = steps(paper,place)
    const points = corners.map(corner => project(pose,corner))
    if (spot[1]<highest) {
      const [a,b,c,d] = shadowReach(spot,press)
      points.push(...[[a,0,b],[c,0,b],[a,0,d],[c,0,d]].map(corner => project(paper,corner)))
    }
    const low = Math.max(...points.map(point => point[1]))
    if (low<top) continue
    left = Math.min(left,...points.map(point => point[0]))
    right = Math.max(right,...points.map(point => point[0]))
    bottom = Math.max(bottom,low)
  }
  left = Math.max(0,Math.floor(left)-2)
  right = Math.min(innerWidth,Math.ceil(right)+2)
  bottom = Math.min(innerHeight,Math.ceil(bottom)+2)
  const width = right-left, height = bottom-top, sharp = Math.min(3,Math.max(2,devicePixelRatio),Math.sqrt(3e6/(width*height)))
  Object.assign(canvas,{width:Math.round(width*sharp),height:Math.round(height*sharp)})
  Object.assign(canvas.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
  layer.append(canvas)
  stamp.dye()
  const screen = steps([2/width,0,0,0, 0,-2/height,0,0, 0,0,-1/depth,0, -1,1,0,1],shift(-left,-top),paper)
  const wheels = numberWheels(text,before)
  // The way you look at the paper
  const view = [turn[2],turn[10],turn[6]]
  const clock = animate(canvas,[{opacity:0},{opacity:1,offset:50/duration},{opacity:1,offset:1-50/duration},{opacity:0}],{duration,delay:hit-early})
  const draw = time => stamp.draw({...moment(time),screen,view,edge,wheels:wheels.map(wheel => wheel(part(time,-430,-120)))})
  // Somebody who taps quickly may already be at the next paper, with the same stamp.
  const mine = stamp.busy = {}
  const tick = () => {
    if (stamp.busy!==mine) return
    const time = (clock.currentTime ?? 0)-hit
    // A canvas that nobody sees needs no memory, and it holds up whatever moves next.
    if (time>=after || !canvas.isConnected) {
      canvas.remove()
      return void Object.assign(canvas,{width:1,height:1})
    }
    if (time>=-early) draw(time)
    requestAnimationFrame(tick)
  }
  // The first picture makes room for all others. The next one is only needed when it comes.
  draw(-early)
  begun.push(() => setTimeout(tick,Math.max(0,hit-early-30)))
  return canvas
}
