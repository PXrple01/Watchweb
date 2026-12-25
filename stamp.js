// The number stamp of the lending library, a model like the objects in the pictures. Its
// shape is in props/library.js. This file gives it light and colours and lets it come down
// on a paper: the lending card in reading.js and the slip in night.js. Its colours are those
// of the video recorder and follow the design of the page.
import { geometry } from './props/geometry.js'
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
uniform vec4 wheels[7];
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
    // The paper around the stamp
    p=vec3(float(gl_VertexID%2)*9.-4.,0.,float(gl_VertexID/2)*8.-5.);
    pos=v=p;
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
uniform sampler2D digits,label;
in vec3 pos,N,v;
flat in float finish;
flat in vec4 wheel;
out vec4 color;
const vec3 sun=vec3(-.452,.843,.291);

// How much of a box is between the light and this point: a soft shadow without a picture.
float box(vec2 p,vec2 middle,vec2 size,float soft){
  vec2 q=p-middle, e=tanh(clamp((q+size)/soft,-9.,9.))-tanh(clamp((q-size)/soft,-9.,9.));
  return .25*e.x*e.y;
}
float ball(vec2 p,vec2 middle,float size,float soft){
  return smoothstep(size+soft,size-soft,length(p-middle));
}
${reflections}
void main(){
  if(scene==2){
    // Every part of the stamp throws its own shadow. The higher it is, the softer and farther.
    float high=place[3].y, dark;
    vec2 away=-sun.xz/sun.y, at=place[3].xz;
    dark=box(pos.xz,at+away*(high+.12),vec2(.97,.71),.05+.24*high);
    float sum=pow(dark,8.);
    for(int i=0;i<9;i++){
      float t=float(i)/8., y=high+.35+1.35*t;
      sum+=pow(box(pos.xz,at+vec2(0.,-.29*t*t)+away*y,vec2(.86,.58-.27*t*t),.12+.2*y),8.);
    }
    for(int i=0;i<4;i++){
      float y=high+1.9+.2*float(i)-press;
      sum+=pow(ball(pos.xz,at+vec2(0.,-.29)+away*y,i<1?.12:.41,.12+.13*y)*.8,8.);
    }
    dark=min(1.,pow(sum,.125)*.94);
    float touch=box(pos.xz,at,vec2(.95,.69),.07)*exp(-7.*high);
    // High up there is so much light around the stamp that no shadow is left.
    vec2 inside=min(pos.xz-edge.xy,edge.zw-pos.xz)/fwidth(pos.xz);
    float left=(1.-smoothstep(.6,2.4,high))*clamp(min(inside.x,inside.y)+.5,0.,1.);
    color=vec4(vec3(.09,.05,.09),1.)*(1.-(1.-.46*dark)*(1.-.5*touch))*left;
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

export function compile(gl, vertex, fragment) {
  const program = gl.createProgram()
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  return program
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

function build() {
  const canvas = document.createElement('canvas')
  canvas.className = 'stamper'
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
  if (!gl) return null
  const program = compile(gl,vertex,fragment), mesh = geometry('stamp'), at = name => gl.getUniformLocation(program,name)
  gl.useProgram(program)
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
  const uniform = Object.fromEntries(['scene','place','screen','press','view','edge','shell','lacquer','wheels'].map(name => [name,at(name)]))
  let dyed
  const machine = {
    canvas, lost:false,
    // Takes over the colours of the design. The canvas has to be on the page for that.
    dye() {
      const {names,mixed} = dyes(canvas,'case-4','case-1','key-2','key-1','print','stripe-1','stripe-2','stripe-3')
      if (names.join()===dyed) return
      dyed = names.join()
      const [dark,light,deep,shine] = mixed
      gl.uniform3fv(uniform.shell,[...dark,...light])
      gl.uniform3fv(uniform.lacquer,[...deep.map(v => v*.6),...shine])
      textures[0](digitStrip())
      textures[1](nameplate(names[4],names.slice(5)))
    },
    // place: from the stamp to the paper, screen: from the paper to the picture,
    // edge: where the paper ends (left, top, right, bottom)
    draw({place,screen,view,edge = [-9,-9,9,9],press = 0,wheels}) {
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix4fv(uniform.place,false,place)
      gl.uniformMatrix4fv(uniform.screen,false,screen)
      gl.uniform3fv(uniform.view,view)
      gl.uniform4fv(uniform.edge,edge)
      gl.uniform1f(uniform.press,press)
      // High above the paper it has no shadow, see the fragment shader.
      if (place[13]<2.4) {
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
  canvas.addEventListener('webglcontextlost',() => { machine.lost = true })
  // The graphics chip only gets ready with the first picture. A tiny one is enough.
  Object.assign(canvas,{width:8,height:8})
  const blank = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
  machine.draw({place:blank,screen:blank,view:[0,1,0],wheels:numberWheels('0').map(wheel => wheel(1))})
  return machine
}

let machine
// Is built once, the first time somebody looks at the manga. Without WebGL there is no stamp.
export function readyStamp() {
  if (machine?.lost) machine = undefined
  if (machine===undefined) {
    try { machine = build() } catch (error) { console.warn('3D',error); machine = null }
  }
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
export function strike({layer,animate}, {paper,turn,depth,top,side,edge,text,before,hit}) {
  const stamp = readyStamp(), {canvas} = stamp
  // The picture is as large as the space in which it moves, but never larger than the window.
  const reach = [[-3.4,0,1.6],[4,0,1.2],[-3.4,0,-2.4],[4,0,-2.4],[-3.4,4,-1],[3.4,4,-1]].map(point => project(paper,point))
  const [xs,ys] = [0,1].map(i => reach.map(point => point[i]))
  const left = Math.max(0,Math.floor(Math.min(...xs))), right = Math.min(innerWidth,Math.ceil(Math.max(...xs)))
  const bottom = Math.min(innerHeight,Math.ceil(Math.max(...ys)))
  const width = right-left, height = bottom-top, sharp = Math.min(3,Math.max(2,devicePixelRatio))
  Object.assign(canvas,{width:Math.round(width*sharp),height:Math.round(height*sharp)})
  Object.assign(canvas.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
  layer.append(canvas)
  stamp.dye()
  const screen = steps([2/width,0,0,0, 0,-2/height,0,0, 0,0,-1/depth,0, -1,1,0,1],shift(-left,-top),paper)
  const wheels = numberWheels(text,before), {before:early,after} = striking, duration = early+after
  // The way you look at the paper
  const view = [turn[2],turn[10],turn[6]]
  // How far it has to go until nothing of it is left on the screen
  const [x,y] = project(paper,[0,0,0]), size = Math.abs(project(paper,[1,0,0])[0]-x), far = Math.min(8,((y-top)/size+.6)/.9)
  const clock = animate(canvas,[{opacity:0},{opacity:1,offset:50/duration},{opacity:1,offset:1-50/duration},{opacity:0}],{duration,delay:hit-early})
  const draw = time => {
    const away = 1-arriving(part(time,-early,-150)), down = part(time,-140,0)**2, up = part(time,95,after)**2
    const gone = Math.max(away,up), lean = -side*(9*away+5*up)
    const spot = steps(shift(-side*gone*1.7,mix(.5,far,away)*(1-down)+far*up,-gone*far*.33),roll(lean),pitch(-8*gone))
    const give = soft(part(time,-14,40))*(1-soft(part(time,85,190)))
    stamp.draw({place:spot,screen,view,edge,press:give*.2,wheels:wheels.map(wheel => wheel(part(time,-430,-120)))})
  }
  // Somebody who taps quickly may already be at the next paper, with the same stamp.
  const mine = stamp.busy = {}
  const tick = () => {
    if (stamp.busy!==mine) return
    // A canvas that nobody sees needs no memory.
    if (!canvas.isConnected) return void Object.assign(canvas,{width:1,height:1})
    const time = (clock.currentTime ?? 0)-hit
    // Once it is gone the clock stands still. Drawing on would hold up whatever moves next.
    if (time>=-early && time<after) draw(time)
    requestAnimationFrame(tick)
  }
  draw(-early)
  requestAnimationFrame(tick)
  return canvas
}
