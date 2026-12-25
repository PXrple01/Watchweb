// Draws the capsule machine: light and colours for the shapes in model.js. Like the stamp it has
// the colours of the video recorder and follows the design of the page. It only draws when
// something changes, so a machine that nobody touches costs nothing.
import { geometry } from '../props/geometry.js'
import { eye, pitch, shift, size, steps, yaw } from '../space.js'
import { dyes, nameplate, reflections } from '../stamp.js'
import { begin, finish } from '../props/programs.js'
import { capsule, glass, knob, machine, mouth, reel, token } from './model.js'

// A camera in front of the machine. "scale" is how many pixels one unit has in the plane of the
// target, "far" how many units you stand away from it.
export function camera(width, height, {target = [0,1.33,0],scale = 100,far = 9,above = 7,side = -17}) {
  const distance = far*scale, turn = steps(pitch(-above),yaw(-side)), [,,,,,,,,x,y,z] = steps(yaw(side),pitch(above))
  return {
    screen:steps([2/width,0,0,0, 0,-2/height,0,0, 0,0,-.12/scale,0, 0,0,0,1],eye(distance),turn,size(scale,-scale,scale),shift(...target.map(v => -v))),
    eye:[target[0]+x*far,target[1]-y*far,target[2]+z*far]
  }
}

const number = value => value.toFixed(4), spot = (x, y) => `vec2(${number(x)},${number(y)})`
// The number of capsules that can be seen at once: six in the reel and one on its way
const most = 7

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float kind;
layout(location=3) in float part;
uniform highp int scene;
uniform mat4 screen,poses[${most}];
uniform vec3 tints[${most}];
uniform vec2 turns;
uniform float open;
out vec3 pos,N,v;
flat out float finish;
flat out float half_;
flat out vec3 tint;
void main(){
  vec3 p=point, n=normal;
  finish=kind;
  half_=part;
  tint=vec3(1.);
  v=p;
  if(scene==0){
    if(part>0.){
      vec2 middle=part==1.?${spot(0,reel.y)}:${spot(knob.x,knob.y)};
      float a=part==1.?turns.x:turns.y, c=cos(a), s=sin(a);
      mat2 m=mat2(c,s,-s,c);
      p.xy=m*(p.xy-middle)+middle;
      n.xy=m*n.xy;
    }
  }else if(scene<3){
    if(scene==1){
      tint=tints[gl_InstanceID];
      if(open>0.){
        // The halves tilt away from each other and leave.
        float way=part==1.?1.:-1., a=way*open*(part==1.?-1.05:.55), c=cos(a), s=sin(a);
        p.y+=way*open*open*.35;
        p.yz=mat2(c,s,-s,c)*p.yz;
        n.yz=mat2(c,s,-s,c)*n.yz;
        p.y+=part==1.?open*(1.1+1.2*open):-open*(.6+.45*open);
        p.z+=open*.35;
      }
    }
    mat4 pose=poses[gl_InstanceID];
    p=(pose*vec4(p,1.)).xyz;
    n=mat3(pose)*n;
  }
  pos=p;
  N=n;
  gl_Position=screen*vec4(p,1.);
}`

const fragment = `#version 300 es
precision highp float;
uniform highp int scene;
uniform vec3 eye,shell[2],accent,stripes[3];
uniform sampler2D label;
uniform float alpha;
in vec3 pos,N,v;
flat in float finish;
flat in float half_;
flat in vec3 tint;
out vec4 color;
const vec3 sun=vec3(-.442,.7,.561);
const vec2 middle=${spot(0,reel.y)};
${reflections}
// How far a point is outside the opening in the front
float outside(vec2 p){
  float top=${number(mouth.high-mouth.half)};
  if(p.y>top)return length(p-vec2(0.,top))-${number(mouth.half)};
  return max(abs(p.x)-${number(mouth.half)},${number(mouth.low)}-p.y);
}
void main(){
  vec3 view=normalize(eye-pos);
  if(scene==3){
    // Glass: almost nothing but the light that falls on it
    float d=length(v.xy-middle), s=(v.x-middle.x)*.62+(v.y-middle.y)*.78;
    vec3 n=normalize(vec3((v.xy-middle)*.5,1.));
    float streak=smoothstep(.12,.14,s)*smoothstep(.33,.31,s)*.13+smoothstep(.37,.385,s)*smoothstep(.44,.425,s)*.09;
    float edge=smoothstep(.36,.61,d);
    float glow=(streak+.13*edge*smoothstep(-.3,.9,dot(normalize(v.xy-middle+1e-4),vec2(-.5,.86)))+.03)*alpha;
    color=vec4(vec3(1.,.985,.95)*glow,glow);
    return;
  }
  if(scene==0&&finish==0.&&v.z>.3&&v.y<1.&&outside(v.xy)<.01)discard;
  // The triangle itself knows which of its sides you see.
  vec3 n=normalize(N), side=cross(dFdx(pos),dFdy(pos));
  float inner=dot(side,view)*dot(side,n);
  if(inner<0.)n=-n;
  vec3 r=reflect(-view,n);
  float facing=max(0.,dot(n,view)), rim=pow(1.-facing,4.), light=smoothstep(-.45,1.,dot(n,sun));
  float ground=mix(.6,1.,smoothstep(.0,.45,pos.y));
  vec3 c;
  if(scene==1){
    // A capsule: one half is milky, the other has a colour.
    ground=1.;
    if(finish==11.&&half_==1.){
      c=mix(vec3(.5,.51,.6),vec3(.93,.915,.885),smoothstep(-.15,1.05,light))+.16*rim;
      // It lets a little of the colour through. Something is inside, you cannot see what it is.
      c=mix(c,c*mix(vec3(1.),tint,.55),smoothstep(.62,.0,v.y));
      c*=1.-.26*smoothstep(.8,.1,length(v.xy-vec2(.06,.22)));
    }else c=mix(tint*tint*.42,tint,light)+.22*tint*rim;
    if(inner<0.)c*=half_==1.?.8:.5;
    else c+=.85*window(r)+.1*pow(max(0.,dot(n,normalize(sun+view))),14.)+rim*.35*room(r);
    // Behind the glass the drum throws its shadow on them.
    if(pos.y>1.&&pos.z<.36)c*=mix(.62,1.,smoothstep(.62,.4,length(pos.xy-middle)))*mix(.8,1.06,smoothstep(1.1,2.1,pos.y));
  }else if(finish==0.){
    c=mix(shell[0],shell[1],light);
    if(v.y>2.4&&v.z>.05){
      vec4 ink=texture(label,vec2(.5+v.x/.96,.5-(v.y-2.53)/.2215));
      c=mix(c,ink.rgb*(.74+.32*light),ink.a);
    }
    // The drum darkens what lies under it.
    float under=v.y<1.05?.34*smoothstep(.66,.25,abs(v.x))*smoothstep(.84,1.,v.y):0.;
    c=c*ground*(1.-under)+(.05+.5*rim)*room(r)*(1.-under);
  }else if(finish==1.){
    float key=.55*light+.45*max(0.,dot(r,sun));
    c=mix(vec3(.42,.2,.05),vec3(1.,.77,.3),smoothstep(.02,.8,key))+.55*window(r)+.35*rim*vec3(1.,.8,.5);
  }else if(finish==3.){
    c=mix(accent*accent*.5,accent,light)+(.05+.5*rim)*room(r)+.55*window(r);
    c*=mix(.75,1.,ground);
  }else if(finish==4.){
    c=vec3(.045,.042,.055)+vec3(.13,.13,.15)*light+(.06+.45*rim)*room(r);
  }else if(finish==8.){
    // Inside it is dark. A little light falls in from the front.
    c=vec3(.03,.027,.038);
    if(v.y<1.)c+=vec3(.06,.055,.06)*smoothstep(.0,.42,v.z)*smoothstep(1.,.2,v.y);
    else c+=vec3(.05,.045,.055)*smoothstep(.6,.1,length(v.xy-middle));
  }else if(finish==11.){
    float d=length(pos.xy-middle);
    c=mix(vec3(.72,.66,.58),vec3(1.,.97,.89),light);
    c*=.985+.015*cos(v.x*0.+d*340.);
    c*=mix(.42,1.,smoothstep(.61,.45,d))*mix(.74,1.04,smoothstep(1.1,2.15,pos.y));
    c+=.05*room(r);
  }else if(finish==12.){
    c=mix(vec3(.24,.24,.28),vec3(.8,.8,.82),light)*ground+.26*room(r);
  }else if(finish>=23.){
    vec3 paint=stripes[int(finish)-23];
    c=mix(paint*paint*.55,paint,light)+.3*rim*room(r)+.25*window(r);
  }else{
    // Polished metal is dark at its edges and has long streaks of light.
    c=room(r)*vec3(.95,.96,1.)*mix(.75,1.,ground)+.1*light;
    if(pos.z>.05&&pos.z<.36&&pos.y>1.)c*=mix(.5,1.,smoothstep(.62,.45,length(pos.xy-middle)));
  }
  color=vec4(c,1.)*alpha;
}`

// Uniform names that belong together
const uniforms = ['scene','screen','poses','tints','turns','open','eye','shell','accent','stripes','alpha']

// One canvas with everything that can be drawn into it. Without WebGL there is no machine.
export function build(canvas) {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
  if (!gl) return null
  // The graphics chip translates the program while the shapes are made.
  const program = begin(gl,vertex,fragment)
  // All shapes lie behind each other in one buffer.
  const shapes = {machine,small:capsule(false),large:capsule(true),token,glass}, range = {}
  const meshes = Object.entries(shapes).map(([name,shape]) => [name,geometry(shape)])
  const all = new Float32Array(meshes.reduce((sum,[,mesh]) => sum+mesh.length,0))
  let end = 0
  for (const [name,mesh] of meshes) {
    all.set(mesh,end)
    range[name] = [end/8,mesh.length/8]
    end += mesh.length
  }
  finish(gl,program)
  const uniform = Object.fromEntries(uniforms.map(name => [name,gl.getUniformLocation(program,name)]))
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW)
  for (const [index,offset] of [0,3,6,7].entries()) {
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,index<2 ? 3 : 1,gl.FLOAT,false,32,offset*4)
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.enable(gl.DEPTH_TEST)
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  const instances = (shape, list) => {
    gl.uniformMatrix4fv(uniform.poses,false,list.flatMap(({pose}) => pose))
    gl.uniform3fv(uniform.tints,list.flatMap(({tint}) => tint ?? [1,1,1]))
    gl.drawArraysInstanced(gl.TRIANGLES,...range[shape],list.length)
  }
  let dyed
  const drawn = {
    lost:false,
    // Takes over the colours of the design. The canvas has to be on the page for that.
    dye() {
      const {names,mixed} = dyes(canvas,'case-4','case-1','stripe-1','stripe-2','stripe-3','print')
      if (names.join()===dyed) return false
      dyed = names.join()
      gl.uniform3fv(uniform.shell,mixed.slice(0,2).flat())
      gl.uniform3fv(uniform.accent,mixed[2])
      gl.uniform3fv(uniform.stripes,mixed.slice(2,5).flat())
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,nameplate(names[5],names.slice(2,5)))
      gl.generateMipmap(gl.TEXTURE_2D)
      return true
    },
    // screen: from the room to the picture, eye: where you stand, turns: of the reel and the
    // crank, balls: the capsules at the machine, coin: the token, prize: the large capsule in
    // front of everything, fade: how much of the machine is still there, clear: how much of the
    // token you see
    draw({screen,eye,turns = [0,0],balls = [],coin,clear = 1,prize,fade = 1}) {
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix4fv(uniform.screen,false,screen)
      gl.uniform3fv(uniform.eye,eye)
      gl.uniform2fv(uniform.turns,turns)
      gl.uniform1f(uniform.open,0)
      gl.uniform1f(uniform.alpha,fade)
      if (fade>0) {
        gl.uniform1i(uniform.scene,0)
        gl.drawArrays(gl.TRIANGLES,...range.machine)
        gl.uniform1i(uniform.scene,1)
        if (balls.length) instances('small',balls)
        gl.enable(gl.BLEND)
        if (coin) {
          gl.uniform1i(uniform.scene,2)
          gl.uniform1f(uniform.alpha,clear)
          instances('token',[{pose:coin}])
          gl.uniform1f(uniform.alpha,fade)
        }
        gl.depthMask(false)
        gl.uniform1i(uniform.scene,3)
        gl.drawArrays(gl.TRIANGLES,...range.glass)
        gl.depthMask(true)
        gl.disable(gl.BLEND)
      }
      if (prize) {
        gl.clear(gl.DEPTH_BUFFER_BIT)
        gl.uniform1i(uniform.scene,1)
        gl.uniform1f(uniform.alpha,prize.alpha ?? 1)
        gl.uniform1f(uniform.open,prize.open ?? 0)
        if (prize.alpha<1) gl.enable(gl.BLEND)
        instances('large',[prize])
        gl.disable(gl.BLEND)
      }
    }
  }
  canvas.addEventListener('webglcontextlost',() => { drawn.lost = true })
  return drawn
}
