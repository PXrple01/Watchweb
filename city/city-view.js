import { shopGlass } from './city-glass.js'
import { partition, visibleBlocks } from './city-visibility.js'
import { flight, doorway, cameraPosition } from './city-flight.js'
import { panorama, posters, facades, materialMap } from './city-textures.js'

// Orbit camera and two light maps. Both renderers use exactly the same geometry.
const stride = 10
const {cos,sin,abs,min,max,round} = Math
const axis = (yaw,pitch) => [
  [cos(yaw),0,-sin(yaw)],
  [-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)],
  [sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)]
]
const dot = (p,v,i)=>p[0]*v[i]+p[1]*v[i+1]+p[2]*v[i+2]
function pose(part,time,active,open) {
  const [x,y,z,angle=0,roll=0] = part.pose?.(time,active,open) ?? [0,0,0]
  const c = cos(angle), s = sin(angle), a = cos(roll), b = sin(roll)
  return [[c*a,-c*b,s],[b,a,0],[-s*a,s*b,c],[x,y,z]]
}

// A street, bridge or wall can extend behind the eye. Clip the triangle
// to the near plane before dividing by depth, keeping its texture coordinates.
function clip(v,i,depth,out) {
  const polygon=[]
  for(let j=0;j<3;j++) {
    const k=(j+1)%3, a=depth[j]-.05, b=depth[k]-.05
    if(a>=0) polygon.push([j,j,0])
    if((a>=0)!==(b>=0)) polygon.push([j,k,a/(a-b)])
  }
  for(let j=2;j<polygon.length;j++) {
    for(const [a,b,t] of [polygon[0],polygon[j-1],polygon[j]]) {
      for(let k=i;k<i+stride;k++) out.push(v[k+a*stride]+t*(v[k+b*stride]-v[k+a*stride]))
    }
  }
}

// Rasterise depth at the sample centres. Also used for the software view on devices
// without WebGL. Sun and sky maps only need to be made once per city.
function raster(vertices,basis,offset,width,height,scale,depth,paint,perspective=0,flat,packed,cut) {
  const sx = width/2, sy = height/2
  for (let i=0;i<vertices.length;i+=3*stride) {
    if (paint && vertices[i+6]===3) continue
    const aZ=offset[2]+dot(basis[2],vertices,i)
    const bZ=offset[2]+dot(basis[2],vertices,i+stride)
    const cZ=offset[2]+dot(basis[2],vertices,i+2*stride)
    const aW=1-perspective*aZ, bW=1-perspective*bZ, cW=1-perspective*cZ
    if(min(aW,bW,cW)<.04999) {
      if(cut && max(aW,bW,cW)>.05) clip(vertices,i,[aW,bW,cW],cut)
      continue
    }
    const ax = sx+(offset[0]+scale*dot(basis[0],vertices,i))/aW
    const ay = sy+(offset[1]+scale*dot(basis[1],vertices,i))/aW
    const bx = sx+(offset[0]+scale*dot(basis[0],vertices,i+stride))/bW
    const by = sy+(offset[1]+scale*dot(basis[1],vertices,i+stride))/bW
    const cx = sx+(offset[0]+scale*dot(basis[0],vertices,i+2*stride))/cW
    const cy = sy+(offset[1]+scale*dot(basis[1],vertices,i+2*stride))/cW
    const det = (bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
    if (paint ? det>(flat ? -.6 : -.04) : abs(det)<.001) continue
    const l = max(0,Math.ceil(min(ax,bx,cx))), r = min(width-1,Math.floor(max(ax,bx,cx)))
    const t = max(0,Math.ceil(min(ay,by,cy))), b = min(height-1,Math.floor(max(ay,by,cy)))
    if (r<l || t>b) continue
    const z=aZ/aW, dz=bZ/bW-z, ez=cZ/cW-z
    const du = (cy-ay)/det, dv = (ay-by)/det
    // A long thin triangle can cross the entire island. Walk only the portion
    // of each scanline between its two edges, even on the large sundial.
    let x0=ax, y0=ay, x1=bx, y1=by, x2=cx, y2=cy
    if (y0>y1) { [x0,x1] = [x1,x0]; [y0,y1] = [y1,y0] }
    if (y1>y2) { [x1,x2] = [x2,x1]; [y1,y2] = [y2,y1] }
    if (y0>y1) { [x0,x1] = [x1,x0]; [y0,y1] = [y1,y0] }
    const slope = (x2-x0)/(y2-y0), a = (x1-x0)/(y1-y0 || 1), e = (x2-x1)/(y2-y1 || 1)
    const colour=flat && vertices[i+6]!==4 ? flat(i) : 0
    const step=du*dz+dv*ez
    for (let y=t;y<=b;y++) {
      const first = x0+(y-y0)*slope, end = y<y1 ? x0+(y-y0)*a : x2+(y-y2)*e
      const start = max(l,Math.ceil(min(first,end)-.0001))
      const stop = min(r,Math.floor(max(first,end)+.0001))
      let u = (start-ax)*du-(y-ay)*(cx-ax)/det, v = (start-ax)*dv+(y-ay)*(bx-ax)/det
      if (colour) {
        let d=z+u*dz+v*ez
        const end=y*width+stop
        for(let k=y*width+start;k<=end;k++,d+=step) {
          if(d<=depth[k]) continue
          depth[k]=d
          packed[k]=colour
        }
        continue
      }
      for (let x=start;x<=stop;x++,u+=du,v+=dv) {
        if (u<-.00001 || v<-.00001 || u+v>1.00001) continue
        const d = z+u*dz+v*ez, k = y*width+x
        if (d<=depth[k]) continue
        depth[k] = d
        if (paint) {
          const weight = 1+perspective*d
          paint(k,i,u/(bW*weight),v/(cW*weight))
        }
      }
    }
  }
}
function lightMap(vertices,size,oblique) {
  const map = new Float32Array(size*size).fill(-10)
  const basis = oblique ? [[1,.68,0],[0,-.46,1],[0,1,0]] : [[1,0,0],[0,0,1],[0,1,0]]
  raster(vertices,basis,[-.5,-.5,0],size,size,size/32,map)
  return map
}
// Estimate distance to the actual shoreline once, from the top-down height
// map. The two sweeps keep the shallows curved around headlands and coves.
function shallows(map,size) {
  const dist=new Float32Array(map.length)
  for(let i=0;i<map.length;i++) dist[i]=map[i]>-.068 ? 0 : 80
  for(const step of [1,-1]) {
    const row=step*size
    for(let i=step>0 ? size+1 : map.length-size-2;i>size && i<map.length-size-1;i+=step) {
      dist[i]=min(dist[i],1+min(dist[i-step],dist[i-row]),
        Math.SQRT2+min(dist[i-row-1],dist[i-row+1]))
    }
  }
  return Uint8Array.from(dist,n=>min(255,n*3.5))
}

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec4 pigment;
layout(location=2) in vec3 normal;
uniform mat3 camera, rotation;
uniform vec3 origin, scale, centre;
uniform float perspective;
uniform bool mirror;
out vec3 world, n;
out vec4 colour;
out float depth;
void main(){
  world=point*rotation+origin;
  n=normal*rotation;
  colour=pigment;
  vec3 p=world;
  if(mirror) p.y=-.1568-p.y;
  vec3 eye=(p-centre)*camera;
  depth=eye.z;
  gl_Position=vec4(eye*scale,1.-eye.z*perspective);
  if(pigment.a==3.){
    vec2 uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    gl_Position=vec4(uv,.9999,1.);
  }
}`
const fragment = `#version 300 es
precision highp float;
in vec3 world,n;
in float depth;
uniform float perspective,night,clock;
uniform bool mirror,moving;
in vec4 colour;
uniform highp sampler2D sunMap,skyMap;
uniform sampler2D coast,atlas,reflection,facade,shore,materials,displayCase;
uniform vec2 viewport;
uniform float horizon,yaw;
uniform mat3 camera;
uniform vec3 centre,scale;
out vec4 result;

float hash(vec2 p){
  vec3 k=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  k+=dot(k,k.yzx+33.33);
  return fract((k.x+k.y)*k.z);
}
vec3 bay(vec2 uv) {
  vec2 q=uv-.5;
  float u=(q.x*viewport.x/viewport.y)*.159+.5-yaw*.159155;
  float h=horizon-uv.y-q.x*viewport.x/viewport.y*camera[0].y/max(.25,camera[1].y);
  vec3 air=texture(coast,vec2(u,1.-abs(h)*1.48)).rgb;
  float sun=pow(max(0.,cos((u-.39)*6.283)),28.);
  if(h<0.) return air+sun*.16*(1.-night);
  // Intersect the view ray with the surface at quay height.
  vec3 r=2.*(q.x*camera[0]/scale.x+q.y*camera[1]/scale.y);
  vec3 d=camera[2]-r*perspective;
  vec3 p=centre+r-d*(centre.y+r.y+.0784)/max(.04,d.y);
  vec2 swell=vec2(sin(dot(p.xz,vec2(1.7,.54))+clock*.36),sin(dot(p.xz,vec2(.51,-2.36))-clock*.41));
  vec2 sea=p.xz*vec2(10.,49.)+swell*vec2(2.72,4.81);
  float a=sin(sea.y+2.*sin(sea.x*.18)+clock)*sin(sea.x+sin(sea.y*.37)+clock*.8);
  float b=sin(sea.y*.59-sea.x*.35-clock*.81)*sin(sea.x*.48+sea.y*.05+clock*.33);
  float wave=(a*.57+b*.43)*(.87+.16*swell.x+.11*swell.y);
  vec2 bend=vec2(wave*.003,wave*.009+b*.004)*smoothstep(0.,.09,h);
  vec4 refl=texture(reflection,uv+bend);
  float mass=texture(skyMap,clamp(p.xz*.03125+.5+wave*.0006,0.,1.)).r;
  float shadow=texture(sunMap,clamp(p.xz*.03125+.5+vec2(-.0027,.0018),0.,1.)).r;
  float offshore=texture(shore,p.xz*.03125+.5).r;
  float rim=1.-smoothstep(.0,.84,offshore+.022*swell.y+.026*wave);
  float lit=1.-smoothstep(-.07,.04,shadow);
  float sparkle=smoothstep(.66,.93,wave)*(.17+.55*sun)*smoothstep(0.,.062,h);
  float crest=abs(offshore-.058-.024*swell.x-.019*wave);
  float foam=(1.-smoothstep(.0,.024,crest))*(.45+.42*swell.y);
  vec3 clear=mix(vec3(.024,.38,.72),vec3(.052,.85,.86),rim)*(.76+.31*lit);
  vec3 deep=mix(vec3(.023,.055,.20),vec3(.045,.23,.49),rim);
  vec3 water=mix(clear,deep,night)+.056*wave;
  water+=vec3(.02,.047,.03)*(swell.x*.54+swell.y*.46)+foam*.32*(1.-night*.78);
  water=mix(water,air,.62*(1.-smoothstep(0.,.17,h)));
  water=mix(water,refl.rgb*vec3(.79,.94,.99),refl.a*(.46+.21*night+.11*b));
  water+=step(-.063,mass)*mix(.28,.047,night);
  return water+sparkle*(1.-.7*night)+sun*(1.-night)*.09;
}
void main(){
  if(colour.a>2.5 && colour.a<3.5) {
    result=vec4(bay(gl_FragCoord.xy/viewport),1.);
    return;
  }
  vec3 base=colour.rgb;
  bool windowPane=colour.a>.5 && colour.a<1.5;
  bool signFace=colour.a>3.5 && colour.a<4.5;
  if(signFace && colour.b>31.5) {
    float index=floor(colour.z+.5)-32.;
    vec2 uv=(vec2(mod(index,4.),floor(index/4.))+.012+.976*colour.xy)*.25;
    base=texture(facade,uv).rgb;
    signFace=false;
  } else if(signFace && colour.b>16.5) {
    float index=floor(colour.z+.5)-17.;
    vec2 uv=(vec2(mod(index,2.),floor(index/2.))+.003+.994*colour.xy)*.5;
    base=texture(displayCase,uv).rgb;
  } else if(signFace) {
    float index=floor(colour.z+.5);
    vec2 coord=vec2(mod(index,4.),floor(index/4.));
    vec2 uv=(coord+.016+.968*colour.xy)*vec2(.25,.125);
    if(index>=16.) uv=colour.xy;
    base=texture(atlas,uv).rgb;
  }
  if(mirror){
    vec3 tint=windowPane ? vec3(1.,.75,.34) : base*vec3(.36,.51,.75);
    result=vec4(mix(base,colour.a>1.5 && colour.a<4.5?base:tint,night),1.);
    return;
  }
  vec3 p=world+n*.012;
  vec2 s=(p.xz+vec2(.68,-.46)*p.y)*.03125+.5;
  float shadow=0.,ao=0.;
  vec2 q=vec2(1.,0.);
  int taps=moving?4:8;
  for(int i=0;i<taps;i++){
    q=mat2(-.737,.675,-.675,-.737)*q;
    float f=(float(i)+1.)/float(taps);
    float cover=texture(sunMap,s+q*.00125*f).r;
    shadow+=smoothstep(.006,.033,cover-p.y);
    float h=texture(skyMap,p.xz*.03125+.5+q*.013*f).r;
    ao+=smoothstep(.006,.22*f+.01,h-p.y);
  }
  ao/=float(taps);
  float sun=dot(n,normalize(vec3(-.68,1.,.46)));
  float lit=(1.-shadow/float(taps))*smoothstep(.0,.32,sun)*(.62+.38*sun);
  vec3 ray=normalize(camera[2]-perspective*(world-centre));
  float fresnel=pow(1.-clamp(abs(dot(n,ray)),0.,1.),4.);
  vec2 plane=abs(n.y)>.77 ? world.xz : vec2(abs(n.z)>.65?world.x:world.z,world.y);
  float glint=0.;
  if(colour.a>4.5) {
    vec4 textureSample=texture(materials,plane*3.4)-.5;
    float grit=textureSample.r, stain=textureSample.g;
    if(colour.a<7.5) {
      // Mortar, glazed overlapping tiles and cut paving stones.
      vec2 tile=plane*vec2(18.,33.);
      if(colour.a<5.5) tile.x+=.5*mod(floor(tile.y),2.);
      else if(colour.a<6.5) tile=plane*vec2(22.,19.);
      else tile=plane*vec2(8.,11.);
      vec2 uv=fract(tile);
      vec2 edge=min(uv,1.-uv);
      float fade=1.-smoothstep(.19,.62,length(fwidth(tile)));
      float seam=1.-smoothstep(.01,.084,min(edge.x,edge.y));
      float relief=(hash(floor(tile))-.5)*.136;
      if(colour.a<5.5) {
        base=mix(base,vec3(.69,.61,.52),fade*seam*.63);
        relief+=.096*(1.-uv.y);
      } else if(colour.a<6.5) {
        relief+=.19*sin(uv.x*6.28)-.29*pow(uv.y,5.)-.19*seam;
        glint=.1*pow(max(0.,sin(uv.x*6.28)),5.)*fade;
      } else relief-=.21*seam;
      base*=1.+fade*relief+.124*grit+.18*stain;
    } else if(colour.a<8.5) {
      base*=1.+textureSample.b*.76+stain*.13;
    } else if(colour.a<9.5) {
      base*=1.+textureSample.a*.31+stain*.17;
      glint=.27*pow(max(0.,dot(n,normalize(ray+vec3(-.52,.77,.35)))),18.)+.13*fresnel;
    } else if(colour.a<10.5) {
      vec2 leaves=vec2(plane.x+.43*plane.y,plane.y)*78.;
      float far=1.-smoothstep(.15,.83,length(fwidth(leaves)));
      float fleck=smoothstep(.22,.39,length(fract(leaves)-.5));
      base*=1.+stain*.43+grit*.14+far*(.18*(hash(floor(leaves))-.5)-.12*fleck);
    } else if(colour.a<11.5) {
      base*=1.+stain*.087+grit*.14;
      base+=.024*sin(plane.y*89.+sin(plane.x*26.)+stain*3.)*(1.-smoothstep(.01,.06,length(fwidth(plane))));
    } else {
      base*=1.+stain*.34+grit*.29;
      glint=.13*fresnel*(.47+stain);
    }
  }
  if(colour.a<.5) {
    vec4 micro=texture(materials,plane*3.1)-.5;
    base*=1.+micro.r*.077+micro.g*.18;
    glint=.047*pow(max(0.,dot(n,normalize(ray+vec3(-.52,.77,.35)))),13.);
  }
  vec3 diffuse=vec3(.56,.69,.95)*(.91+.15*n.y-.38*ao);
  vec3 day=base*(diffuse+lit*vec3(.83,.64,.31))+.033*lit;
  vec3 moon=base*(diffuse*vec3(.42,.54,.88)+lit*vec3(.21,.29,.45))+vec3(.018,.021,.081);
  day+=vec3(.08,.14,.19)*fresnel+glint*(.42+.58*lit);
  moon+=glint*vec3(.23,.36,.53);
  if(windowPane) {
    vec3 v=reflect(-ray,n);
    vec2 uv=vec2(.5+atan(v.x,v.z)*.15915+plane.x*.034,.96-.105*max(0.,p.y)+v.y*.16);
    vec3 reflected=texture(coast,uv).rgb;
    day=mix(day,reflected,.33+.28*fresnel)+vec3(.01,.047,.061)*max(0.,world.y);
    moon=mix(vec3(1.,.54,.18),vec3(1.,.94,.66),.5+.5*sin(p.z*4.+p.x*6.+p.y*4.));
  }
  if((colour.a>1.5 && colour.a<2.5) || signFace) {
    moon=base*1.35+.06;
    day=base*1.08;
  }
  if(colour.a>3.5 && colour.a<4.5 && colour.b>31.5) moon=base;
  if((colour.a>6.5 && colour.a<7.5) || colour.a>11.5){
    vec2 grid=abs(mod(world.xz+1.12,2.24)-1.12);
    float lamps=1.-smoothstep(.0,.36,length(grid-.22));
    moon+=lamps*vec3(.37,.19,.037);
    moon+=pow(1.-ray.y,3.)*vec3(.13,.21,.31);
  }
  // Ground fog at the hospital and warm vapour at the station vents.
  vec2 street=world.xz/.28;
  if(street.x< -16. && street.y> -8. && street.y<1.){
    float fog=(1.-smoothstep(1.,4.,length(street-vec2(-20.,-3.))))*(1.-smoothstep(.01,.49,world.y));
    fog*=.23+.14*texture(materials,world.xy*.6-vec2(clock*.042,0.)).g;
    day=mix(day,vec3(.63,.74,.83),fog);
    moon=mix(moon,vec3(.38,.47,.63),fog);
    if(street.x< -21.15 && street.x> -21.75 && street.y> -2.54 && street.y< -2.18 && world.y>.39){
      moon+=vec3(.54,.78,.85)*step(sin(clock*4.1)+sin(clock*16.1),1.43);
    }
  }
  if(street.y>4. && street.y<7. && street.x> -6. && street.x< -2.){
    float u=abs(street.x+3.74);
    float steam=texture(materials,world.xy*1.41-vec2(clock*.03,clock*.129)).g;
    float plume=(1.-smoothstep(.08,.69,abs(u-1.42+.2*sin(clock+world.y*16.))))*steam;
    plume*=smoothstep(.035,.14,world.y)*(1.-smoothstep(.15,.65,world.y));
    day=mix(day,vec3(.97,.95,.89),plume*.51);
    moon=mix(moon,vec3(.53,.58,.67),plume*.7);
  }
  if(street.y< -8. && street.y> -14. && street.x>8. && street.x<16.){
    float pulse=.55+.19*sin(clock*1.8+street.x*2.+street.y);
    float glow=pulse*(1.-smoothstep(1.,4.,length(street-vec2(12.,-10.))));
    day+=vec3(.072,.01,.123)*glow;
    moon+=vec3(.25,.02,.46)*glow;
  }
  float haze=smoothstep(0.,10.,-depth);
  day=mix(day,vec3(.73,.88,1.),haze*min(.94,.39+perspective*3.));
  moon=mix(moon,vec3(.35,.34,.7),haze*.68);
  // The final pass reads proximity from alpha before presenting opaque colour.
  float focus=moving ? 1.-smoothstep(.18,.56,depth) : 1.;
  result=vec4(mix(day,moon,night),focus);
}`

function compile(gl,vertex,fragment) {
  const program = gl.createProgram()
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  return program
}

// Resolve the anti-aliased image first. Its lower levels supply broad pools
// of light without blurring the actual windows or the fine lines on the roofs.
function finishLight(gl) {
  const post=compile(gl,`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`,`#version 300 es
    precision highp float;
    uniform sampler2D view;
    uniform float night, rush, turn;
    in vec2 uv;
    out vec4 paint;
    void main(){
      vec4 source=textureLod(view,uv,0.);
      vec3 sharp=source.rgb;
      if(rush>0.){
        vec2 delta=uv-.5;
        float edge=smoothstep(.12,.67,length(delta));
        vec2 streak=rush*edge*(delta*.023+vec2(.008*turn,0.));
        vec3 trail=textureLod(view,uv-streak,0.).rgb+textureLod(view,uv+streak,0.).rgb;
        trail+=textureLod(view,uv-streak*.46,0.).rgb+textureLod(view,uv+streak*.46,0.).rgb;
        sharp=mix(sharp,trail*.25,.56*edge*rush);
        sharp=mix(sharp,textureLod(view,uv,1.65).rgb,.66*(1.-source.a)*rush);
      }
      vec3 soft=textureLod(view,uv,2.4).rgb;
      vec3 wide=textureLod(view,uv,4.6).rgb;
      vec3 day=sharp*vec3(1.,.992,.97);
      day=mix(day,vec3(dot(day,vec3(.24,.58,.18))),.065);
      day+=max(soft-.62,vec3(0.))*.24+max(wide-.52,vec3(0.))*.12;
      vec3 blue=sharp+max(soft-.39,vec3(0.))*.46+max(wide-.26,vec3(0.))*.29;
      vec3 lit=mix(day,blue,night);
      float rim=dot(uv-.5,uv-.5);
      paint=vec4(lit*(1.025-.32*rim),1.);
    }`)
  const screen=gl.createTexture()
  gl.activeTexture(gl.TEXTURE5)
  gl.bindTexture(gl.TEXTURE_2D,screen)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  let width, height
  return {
    apply(w,h,night,rush,bank) {
      gl.useProgram(post)
      gl.activeTexture(gl.TEXTURE5)
      if (width!==w || height!==h) {
        width=w
        height=h
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      }
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.uniform1f(gl.getUniformLocation(post,'rush'),rush)
      gl.uniform1f(gl.getUniformLocation(post,'turn'),bank*5)
      gl.uniform1i(gl.getUniformLocation(post,'view'),5)
      gl.uniform1f(gl.getUniformLocation(post,'night'),Number(night))
      gl.disable(gl.DEPTH_TEST)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.enable(gl.DEPTH_TEST)
    },
    destroy(){
      gl.deleteTexture(screen)
      gl.deleteProgram(post)
    }
  }
}

function webgl(gl,labels) {
  const program = compile(gl,vertex,fragment)
  const glow = finishLight(gl)
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  const locations = new Map()
  function uniform(key) {
    if (!locations.has(key)) locations.set(key,gl.getUniformLocation(program,key))
    return locations.get(key)
  }
  const matrix = (key,v)=>gl.uniformMatrix3fv(uniform(key),false,v.slice(0,3).flat())
  const textures = ['sunMap','skyMap'].map((name,i)=>{
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    for (const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
    gl.uniform1i(uniform(name),i)
    return texture
  })
  // Use one half-resolution colour buffer for all the reflections in the bay.
  const ocean = gl.createFramebuffer(), depth = gl.createRenderbuffer()
  const extras = ['coast','atlas','reflection','facade','shore'].map((name,i)=>{
    const texture=gl.createTexture()
    gl.activeTexture(gl.TEXTURE2+i+(i>=3?1:0))
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.uniform1i(uniform(name),2+i+(i>=3?1:0))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i===2||i===4?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    if(i===2 || i===4) gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    return texture
  })
  function upload(i,canvas) {
    gl.activeTexture(gl.TEXTURE2+i+(i>=3?1:0))
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  const surface=gl.createTexture()
  gl.activeTexture(gl.TEXTURE8)
  gl.bindTexture(gl.TEXTURE_2D,surface)
  gl.uniform1i(uniform('materials'),8)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(materialMap().buffer))
  gl.generateMipmap(gl.TEXTURE_2D)
  const display=gl.createTexture()
  gl.activeTexture(gl.TEXTURE9)
  gl.bindTexture(gl.TEXTURE_2D,display)
  gl.uniform1i(uniform('displayCase'),9)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,shopGlass())
  gl.generateMipmap(gl.TEXTURE_2D)
  upload(1,posters(labels))
  let meshes = [], dim, rw, rh, pending, reflectedAt=-1, reflectedView
  function buffer(w,h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,ocean)
    gl.activeTexture(gl.TEXTURE4)
    if (rw!==w || rh!==h) {
      rw=w
      rh=h
      gl.bindTexture(gl.TEXTURE_2D,extras[2])
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,extras[2],0)
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
    }
    gl.bindTexture(gl.TEXTURE_2D,null)
    gl.viewport(0,0,w,h)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  }
  function clear() {
    for (const mesh of meshes) {
      gl.deleteVertexArray(mesh.vao)
      gl.deleteBuffer(mesh.buffer)
    }
    reflectedView=null
  }
  return {
    // Avoid a long queue of obsolete camera frames on slower devices.
    busy() {
      if (!pending) return false
      if (gl.clientWaitSync(pending,0,0)===gl.TIMEOUT_EXPIRED) return true
      gl.deleteSync(pending)
      pending=null
      return false
    },
    load(parts) {
      clear()
      textures.forEach((tex,i)=>{
        const size = i ? 768 : 1536
        gl.activeTexture(gl.TEXTURE0+i)
        const height=lightMap(parts[0].vertices,size,!i)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,size,size,0,gl.RED,gl.FLOAT,height)
        if(i) {
          gl.activeTexture(gl.TEXTURE7)
          gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,size,size,0,gl.RED,gl.UNSIGNED_BYTE,shallows(height,size))
        }
      })
      meshes = parts.map(({vertices,pose,blocks})=>{
        const vao = gl.createVertexArray()
        gl.bindVertexArray(vao)
        const buffer = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
        gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
        for (const [i,size,offset] of [[0,3,0],[1,4,3],[2,3,7]]) {
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i,size,gl.FLOAT,false,40,offset*4)
        }
        return {vao,buffer,pose,blocks,count:vertices.length/stride}
      })
    },
    draw(w,h,camera,scale,centre,night,time,perspective,horizon,yaw,active,open,moving,rush,bank) {
      if (dim!==night) {
        upload(0,panorama(night))
        upload(3,facades(night))
        dim=night
      }
      gl.uniform1i(uniform('moving'),Number(moving))
      gl.uniform2f(uniform('viewport'),w,h)
      gl.uniform1f(uniform('yaw'),yaw)
      gl.uniform1f(uniform('horizon'),horizon)
      matrix('camera',camera)
      gl.uniform3f(uniform('scale'),2*scale/w,2*scale/h,-.06)
      gl.uniform3fv(uniform('centre'),centre)
      gl.uniform1f(uniform('perspective'),perspective)
      gl.uniform1f(uniform('clock'),time)
      gl.uniform1f(uniform('night'),Number(night))
      function pass(mirror) {
        gl.cullFace(mirror ? gl.FRONT : gl.BACK)
        gl.uniform1i(uniform('mirror'),mirror ? 1 : 0)
        for (const mesh of meshes) {
          const m = pose(mesh,time,active,open)
          matrix('rotation',m)
          gl.uniform3fv(uniform('origin'),m[3])
          gl.bindVertexArray(mesh.vao)
          if (mesh.blocks) {
            visibleBlocks(mesh.blocks,camera,centre,w,h,scale,perspective,mirror,moving ? 1.65 : .55,
              (first,count)=>gl.drawArrays(gl.TRIANGLES,first,count))
            if (!mirror) gl.drawArrays(gl.TRIANGLES,0,3)
          } else gl.drawArrays(gl.TRIANGLES,0,mesh.count)
        }
      }
      // Only the water ripples at full speed when the camera rests.
      const view=[w,h,scale,perspective,...centre,...camera.flat(),night]
      if (!reflectedView || time-reflectedAt>.19 || view.some((v,i)=>v!==reflectedView[i])) {
        reflectedView=view
        reflectedAt=time
        buffer(Math.ceil(w/2),Math.ceil(h/2))
        pass(true)
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        gl.bindTexture(gl.TEXTURE_2D,extras[2])
      }
      gl.viewport(0,0,w,h)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      pass(false)
      gl.bindVertexArray(null)
      glow.apply(w,h,night,rush,bank)
      gl.useProgram(program)
      pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    },
    destroy(){
      clear()
      if (pending) gl.deleteSync(pending)
      glow.destroy()
      gl.deleteFramebuffer(ocean)
      gl.deleteRenderbuffer(depth)
      textures.concat(extras,surface,display).forEach(t=>gl.deleteTexture(t))
      gl.deleteProgram(program)
    }
  }
}

// Same turntable without a GPU. Bake colours and cast shadows once per view.
function software(ctx,labels) {
  let models, sun, dim, sky, walls, image, depth
  const signs = posters(labels).getContext('2d').getImageData(0,0,1024,2048).data
  const shop=shopGlass().getContext('2d').getImageData(0,0,1536,1536).data
  const grain=materialMap()
  const scene = document.createElement('canvas')
  const foreground = scene.getContext('2d')
  return {
    load(parts) {
      models = parts
      sun = lightMap(parts[0].vertices,512,true)
    },
    draw(w,h,camera,scale,centre,night,time,perspective,horizon,yaw,active,open,moving) {
      if (dim!==night) {
        dim=night
        sky=panorama(night)
        walls=facades(night).getContext('2d').getImageData(0,0,1024,2048).data
      }
      if(!image || scene.width!==w || scene.height!==h) {
        scene.width=w
        scene.height=h
        image=ctx.createImageData(w,h)
        depth=new Float32Array(w*h)
      }
      const pixels = image.data, packed=new Uint32Array(pixels.buffer)
      pixels.fill(0)
      depth.fill(-Infinity)
      const view = [camera[0],camera[1].map(n=>-n),camera[2]]
      for (const part of models) {
        const m = pose(part,time,active,open)
        let v = part.vertices
        const local = view.map(p=>p.map((_,j)=>p[0]*m[0][j]+p[1]*m[1][j]+p[2]*m[2][j]))
        const offset = view.map((p,j)=>(dot(p,m[3],0)-dot(p,centre,0))*(j===2 ? 1 : scale))
        const light = local[0].map((_,j)=>(-.68*m[0][j]+m[1][j]+.46*m[2][j])*.77)
        const cast = (p,i)=>dot(p,v,i)
        const sx = m[0].map((n,j)=>(n+.68*m[1][j])*16)
        const sz = m[2].map((n,j)=>(n-.46*m[1][j])*16)
        const ox = 256+(m[3][0]+.68*m[3][1])*16, oz = 256+(m[3][2]-.46*m[3][1])*16
        let last = -1, direct, ambient, x,y,z,dx,dy,dz,ex,ey,ez
        // During a flight shade a facet once, keeping the shop signs textured.
        function flat(i) {
          const type=v[i+6]
          if (night && type===1) return 0xff70bcff
          const x=(cast(sx,i)+cast(sx,i+10)+cast(sx,i+20))/3+ox
          const z=(cast(sz,i)+cast(sz,i+10)+cast(sz,i+20))/3+oz
          const shadow=sun[(z|0)*512+(x|0)]>cast(m[1],i)+m[3][1]+.065
          const gain=type===2 ? 1.18 : .61+.15*dot(m[1],v,i+7)+(shadow ? 0 : .57*max(0,dot(light,v,i+7)))
          const dark=night && type!==2
          return 0xff000000|min(255,v[i+3]*gain*(dark ? 106 : 254))|
            min(255,v[i+4]*gain*(dark ? 145 : 255))<<8|min(255,v[i+5]*gain*(dark ? 211 : 263))<<16
        }
        const paint=(k,i,u,b)=>{
          if (last!==i) {
            last = i
            direct = max(0,dot(light,v,i+7))
            ambient = .58+.15*dot(m[1],v,i+7)
            x = cast(sx,i)
            z = cast(sz,i)
            y = cast(m[1],i)
            dx = cast(sx,i+10)-x
            dz = cast(sz,i+10)-z
            dy = cast(m[1],i+10)-y
            ex = cast(sx,i+20)-x
            ez = cast(sz,i+20)-z
            ey = cast(m[1],i+20)-y
          }
          if (v[i+6]===4) {
            const sample = j=>v[i+j]*(1-u-b)+u*v[i+j+10]+b*v[i+j+20]
            const col = v[i+5]%4*256+round(255*sample(3))
            const row = Math.floor(v[i+5]/4)*256+round(255*sample(4))
            const tower = v[i+5]>=32
            const panel=v[i+5]-17, detail=panel>=0 && !tower
            const sheet = tower ? walls : detail ? shop : signs
            const ink = tower ? (Math.floor((v[i+5]-32)/4)*512+round(511*sample(4)))*4096+col*4 :
              detail ? ((Math.floor(panel/2)*768+round(767*sample(4)))*1536+panel%2*768+round(767*sample(3)))*4 :
              v[i+5]<16 ? (row*1024+col)*4 :
              (Math.floor(2048*sample(4))*1024+Math.floor(1024*sample(3)))*4
            pixels[4*k] = sheet[ink]
            pixels[4*k+1] = sheet[ink+1]
            pixels[4*k+2] = sheet[ink+2]
            pixels[4*k+3] = 255
            return
          }
          // Four depth comparisons soften close shadows across the texel boundary.
          const su=x+ox+u*dx+b*ex, sv=z+oz+u*dz+b*ez
          const sy=y+u*dy+b*ey+m[3][1]+.049, offset=(sv|0)*512+(su|0)
          const fx=su-(su|0), fy=sv-(sv|0)
          const shadow=(1-fy)*((sun[offset]>sy)*(1-fx)+(sun[offset+1]>sy)*fx)
            +fy*((sun[offset+512]>sy)*(1-fx)+(sun[offset+513]>sy)*fx)
          let bright = v[i+6]===2 ? 1.18 : ambient+(1-shadow)*.57*direct
          if(scale>110 && v[i+6]!==2) {
            const a=abs(v[i+9])>.65 || abs(v[i+8])>.77 ? i : i+2
            const d=abs(v[i+8])>.77 ? i+2 : i+1
            const px=v[a]*(1-u-b)+u*v[a+10]+b*v[a+20]
            const py=v[d]*(1-u-b)+u*v[d+10]+b*v[d+20]
            const index=4*(((py*870)&255)*256+((px*870)&255))
            const type=v[i+6]
            bright*=1+(grain[index]-128)*.00057+(grain[index+1]-128)*.0011
            if(type===8) bright*=1+(grain[index+2]-128)*.003
            if(type===9) bright*=1+(grain[index+3]-128)*.00165
            if(type>=5 && type<=7) {
              const tile=py*(type===5?33:type===6?19:11)
              const brick=px*(type===5?18:type===6?22:8)+(type===5?(Math.floor(tile)&1)*.5:0)
              const h=tile-Math.floor(tile), w=brick-Math.floor(brick)
              const joint=min(h,w,1-h,1-w)
              bright*=1+.067*(1-h)+(joint<.037 ? -.26 : joint<.065 ? .15 : 0)
            }
          }
          const window = night && v[i+6]===1, dark = night && v[i+6]!==2
          pixels[4*k] = window ? 255 : v[i+3]*bright*(dark ? 106 : 254)
          pixels[4*k+1] = window ? 191 : v[i+4]*bright*(dark ? 145 : 255)
          pixels[4*k+2] = window ? 90 : v[i+5]*bright*(dark ? 211 : 263)
          pixels[4*k+3] = 255
        }
        const cut=[]
        function render(data,edges) {
          last=-1
          v=data
          raster(v,local,offset,w,h,scale,depth,paint,perspective,moving && flat,packed,edges)
        }
        if(part.blocks) {
          visibleBlocks(part.blocks,camera,centre,w,h,scale,perspective,false,moving ? 3.5 : .6,(first,count)=>{
            render(part.vertices.subarray(first*stride,(first+count)*stride),cut)
          })
        } else render(part.vertices,cut)
        if(cut.length) render(new Float32Array(cut))
      }
      foreground.putImageData(image,0,0)
      const waterline = h*(1-horizon)
      const sea = ctx.createLinearGradient(0,0,0,h)
      sea.addColorStop(0,night ? '#414785' : '#3d82cc')
      sea.addColorStop(.64,night ? '#213f8a' : '#1ebbcf')
      sea.addColorStop(1,night ? '#101740' : '#12739b')
      ctx.fillStyle=sea
      ctx.fillRect(0,0,w,h)
      if (waterline>0) {
        const length=6.28*h
        const start=(w-length)/2+yaw*h%length
        for(let x=start-2*length;x<w;x+=length) ctx.drawImage(sky,x,waterline-h*.676,length,h*.676)
      }
      ctx.drawImage(scene,0,0)
    },
    destroy(){ models = sun = null }
  }
}

// Only visits count. Repainting, changing language or returning from a series
// must not advance the route or cause a second fly-in.
const visits=new Map()
function nextRoute(door) {
  if(!door) return 0
  const key=door.title+'@'+door.x+','+door.z
  const index=visits.get(key) ?? 0
  visits.set(key,(index+1)%3)
  return index
}

export function turntable(canvas,signal,project,{labels,listen,annexCount=0}={}) {
  const options = {signal}
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true})
  let renderer = gl ? webgl(gl,labels) : software(canvas.getContext('2d'),labels)
  const info=gl?.getExtension('WEBGL_debug_renderer_info')
  const emulated=info && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  let parts, night, frame, timeout, visible = true, time = 0, last = 0
  let width = 0, height = 0, trip, home
  let preview, overlay, waiting=0, slow=0, drawn=0, quality=950000
  // Some browsers emulate WebGL on the CPU. Don't queue a whole flight
  // behind a slow frame. Use the same geometry in the lighter renderer.
  function flightView() {
    if (!preview) {
      overlay=document.createElement('canvas')
      overlay.className='city-motion'
      overlay.setAttribute('aria-hidden','true')
      overlay.hidden=true
      canvas.after(overlay)
      preview=software(overlay.getContext('2d'),labels)
      preview.load(parts)
    }
    return preview
  }
  const portrait = ()=>canvas.clientHeight>canvas.clientWidth*1.22
  const growth=Math.max(1,annexCount/5)
  const extra=Math.min(.13,annexCount*.03)
  const fit=1+extra+Math.max(0,growth-4)*.09
  const overview = ()=>portrait() ? [1.53,.975,extra*6,.19,-1.41,0,.531/fit] : [.26,.65,extra*6,1.06,-.88,0,.631/fit]
  let camera = overview(), tall=portrait()
  // Convert a satellite view into a lens, then follow a smooth curve along
  // the appropriate street. Physical lens positions keep the last turn low.
  let entrance, entering, atDoor=false
  function lens(c) {
    const [yaw,pitch,,,,near,zoom]=c
    const span = tall ? (14.2*abs(cos(yaw))+9.9*abs(sin(yaw))) : 16.8
    const vertical = tall ? max(6.7,14800/canvas.clientHeight-11) : 3.19
    const full = min(width/span,height/(14.7*sin(pitch)+vertical))
    const close = min(width/3.62,height/(home?.y>5 ? 4.52 : 2.64))
    const scale = full*(close/full)**near*zoom
    return c[7] ? c : [...c,height/scale,height/((.15+.33*near)*scale)]
  }
  let orbit=0, tilt=0, zoomDoor=1, arrivedBy=0
  const doorstep=door=>doorway(door,width/height,0,orbit,tilt,zoomDoor)
  function travel(from,to) {
    const goal=to ? doorstep(to) : lens(overview())
    last=0
    const variant=nextRoute(to)
    trip={...flight(lens(camera),goal,from,to,width/height,variant,arrivedBy),variant,elapsed:0,from,to,reverse:false}
    atDoor=false
    invalidate()
  }
  function draw(now) {
    frame = null
    if (!parts || !width || !height || !visible || document.hidden || gl?.isContextLost()) return
    const animate = !media.matches
    const inMotion=animate && (trip || entering)
    if (inMotion && emulated) flightView()
    if (gl && !(inMotion && preview)) {
      if (renderer.busy()) {
        if (!waiting) waiting=now
        if (!inMotion || now-waiting<100) return invalidate()
        flightView()
      } else {
        waiting=0
        if (inMotion && drawn && last) {
          const cost=now-drawn
          if(cost>38) quality=max(320000,quality*.62)
          slow=cost>81 ? slow+1 : 0
          if(slow>=2) flightView()
        }
      }
    }
    const delta=last ? min(now-last,80) : 0
    if (animate) time+=delta/1000
    last=now
    if (trip) {
      trip.elapsed+=trip.reverse ? -delta*1.48 : delta
      const t=max(0,min(1,trip.elapsed/trip.duration))
      camera=trip.sample(t)
      if (!animate || (trip.reverse ? t===0 : t===1)) {
        const reached=trip.reverse ? trip.from : trip.to
        if(!trip.reverse) arrivedBy=trip.variant
        trip=null
        if(animate && reached!==entrance) travel(reached,entrance)
        else {
          camera=entrance ? doorstep(entrance) : overview()
          atDoor=!!entrance
        }
      }
    }
    let open=0, step=0
    if (entering) {
      entering.elapsed+=max(0,min(70,now-entering.start))
      entering.start=now
      step=animate ? min(1,entering.elapsed/1190) : 1
      const ease=n=>n*n*(3-2*n)
      const centre=ease(min(1,step/.27))
      const push=ease(max(0,(step-.28)/.72))
      open=ease(max(0,min(1,(step-.22)/.46)))
      camera=doorway(entrance,width/height,push,orbit*(1-centre),tilt*(1-centre),1+(zoomDoor-1)*(1-centre))
      if (step===1) {
        const {done,through}=entering
        entering=null
        if(animate) through(null,1,1)
        done(animate)
        return
      }
    }
    const [yaw,pitch,x,y,z,near,zoom,span,distance,bank=0,rush=0] = lens(camera)
    const axes = axis(yaw,pitch), centre = [x,y,z]
    if(bank) {
      const [a,b]=axes
      axes[0]=a.map((v,i)=>v*cos(bank)-b[i]*sin(bank))
      axes[1]=b.map((v,i)=>v*cos(bank)+a[i]*sin(bank))
    }
    const scale=height/span, perspective=1/distance
    const satellite=(tall ? 1.01 : 1.46)*sin(pitch)+.024
    const horizon=.5+satellite*(1-near)*zoom+near*(sin(pitch)*distance/span+.063)
    const moving=!!(trip || entering)
    const fast=moving && preview
    const target=fast ? overlay : canvas
    const budget=fast || !gl ? 151000 : quality
    const stillScale=!gl && atDoor ? min(1.48,Math.sqrt(1500000/(width*height))) : 1
    const ratio=moving ? min(1,Math.sqrt(budget/(width*height))) : stillScale
    const w=round(width*ratio), h=round(height*ratio)
    if(target.width!==w || target.height!==h) {
      target.width=w
      target.height=h
    }
    if(overlay) overlay.hidden=!fast
    drawn=moving ? now : 0
    const display=fast || renderer
    display.draw(w,h,axes,h/span,centre,night,time,perspective,horizon,yaw,entrance,open,moving,rush,bank)
    listen?.(cameraPosition(lens(camera)),yaw,rush,time)
    const screen=point=>{
      const p=point.map((n,i)=>n*.28-centre[i])
      const k=scale/(1-perspective*dot(axes[2],p,0))
      return [.5+dot(axes[0],p,0)*k/width,.5-dot(axes[1],p,0)*k/height]
    }
    project?.(screen,near,atDoor,!!trip)
    entering?.through(screen,open,step)
    clearTimeout(timeout)
    if (trip || entering) invalidate()
    else if (animate && gl) timeout = setTimeout(invalidate,time ? (emulated ? 900 : 37) : 1500)
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    if (tall!==portrait()) {
      tall=portrait()
      if (!home && !trip) camera=overview()
    }
    const budget = gl ? 1800000 : 810000
    const ratio = min(gl ? 2 : 1.5,devicePixelRatio,Math.sqrt(budget/(canvas.clientWidth*canvas.clientHeight)))
    width = round(canvas.clientWidth*ratio)
    height = round(canvas.clientHeight*ratio)
    if (entrance && !trip && !entering) {
      camera=doorstep(entrance)
      atDoor=true
    }
    invalidate()
  }
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  const watch = new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting
    if (visible) invalidate()
  })
  watch.observe(canvas)
  document.addEventListener('visibilitychange',invalidate,options)
  media.addEventListener('change',invalidate,options)
  canvas.addEventListener('webglcontextlost',event=>event.preventDefault(),options)
  canvas.addEventListener('webglcontextrestored',()=>{
    renderer = webgl(gl,labels)
    renderer.load(parts)
    invalidate()
  },options)
  const focus = (district,instant=false)=>{
    if (entering) return
    const previous=atDoor ? entrance : undefined
    orbit=tilt=0
    zoomDoor=1
    home=district
    entrance=district?.door
    atDoor=false
    if (media.matches || instant || !width) {
      trip=null
      if (!district) camera=overview()
      else if (entrance && width) {
        camera=doorstep(entrance)
        atDoor=true
      } else {
        const {x,y,z,yaw,pitch}=district
        camera=[yaw,pitch,.28*x,.28*y,.28*z,1,1]
      }
      invalidate()
    } else if (trip) {
      // A new destination mid-flight must not cut through the nearby roofs.
      // Retrace the current lane to the overview, or finish the way out.
      trip.reverse=entrance===trip.from || (entrance!==trip.to &&
        (!trip.from || (trip.to && trip.elapsed<trip.duration/2)))
      invalidate()
    } else if (entrance || !district) {
      travel(previous,entrance)
    } else focus(district,true)
  }
  function enter(done,through) {
    if (entering) return
    if (!atDoor || media.matches) return done()
    entering={done,through,start:performance.now(),elapsed:0}
    invalidate()
  }
  const reset = ()=>focus(home,true)
  const turn = (dx,dy)=>{
    if (entering || trip) return
    if (atDoor) {
      orbit=max(-.41,min(.41,orbit-dx))
      tilt=max(-.126,min(.32,tilt+dy))
      camera=doorstep(entrance)
      return invalidate()
    }
    if (camera[7]) {
      atDoor=false
      camera=home ? [home.yaw,home.pitch,.28*home.x,.28*home.y,.28*home.z,1,1] : overview()
    }
    camera[0] -= dx
    camera[1] = min(1.27,max(.12,camera[1]+dy))
    invalidate()
  }
  const magnify = factor=>{
    if (entering) return
    if (trip) return
    if (atDoor) {
      zoomDoor=max(.72,min(1.38,zoomDoor*factor))
      camera=doorstep(entrance)
    }
    else camera[6] = min(home ? 2 : 4,max(tall ? .36 : .42,camera[6]*factor))
    invalidate()
  }
  const pointers = new Map()
  const distance = ()=>{
    const [a,b] = pointers.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  canvas.addEventListener('pointerdown',e=>{
    if (e.button!==0) return
    pointers.set(e.pointerId,e)
    canvas.setPointerCapture(e.pointerId)
  },options)
  canvas.addEventListener('pointermove',e=>{
    const p = pointers.get(e.pointerId)
    if (!p) return
    const span = pointers.size===2 && distance()
    pointers.set(e.pointerId,e)
    if (span) magnify(distance()/span)
    else turn(5*(e.clientX-p.clientX)/canvas.clientWidth,1.8*(e.clientY-p.clientY)/canvas.clientHeight)
  },options)
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(event,e=>pointers.delete(e.pointerId),options)
  }
  canvas.addEventListener('wheel',e=>{
    if (e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    magnify(Math.exp(max(-.23,min(.23,-.0017*e.deltaY))))
  },{signal,passive:false})
  canvas.addEventListener('keydown',e=>{
    const keys = {ArrowLeft:()=>turn(-.21,0),ArrowRight:()=>turn(.21,0),ArrowUp:()=>turn(0,.1),
      ArrowDown:()=>turn(0,-.1),'+':()=>magnify(1.2),'-':()=>magnify(1/1.2),Home:reset}
    if (!Object.hasOwn(keys,e.key)) return
    e.preventDefault()
    keys[e.key]()
  },options)
  signal.addEventListener('abort',()=>{
    size.disconnect()
    watch.disconnect()
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    preview?.destroy()
    overlay?.remove()
    renderer.destroy()
  })
  return {
    show(model,district,dim) {
      parts = [partition(model[0].vertices),...model.slice(1)]
      night = dim
      renderer.load(parts)
      preview?.load(parts)
      if(emulated && !media.matches) flightView()
      focus(district,true)
    },
    focus,enter,
    light(dim) { night = dim; invalidate() },
    reset,magnify
  }
}
