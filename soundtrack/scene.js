// The picture of a song: the panorama of the series stands on the horizon and a glossy tape runs
// out of it towards you. Every note is a strip of light on the tape. Drawn with WebGL, everything
// that never changes during a song lies in one buffer.
import { dice } from './dice.js'
import { lanes, within } from './rules.js'

const head = `#version 300 es
precision highp float;
uniform vec2 size;            // the window in pixels
uniform float line, rise, focus, middle;   // horizon, camera height, focal length, centre
`
// The picture on the horizon. Next to a small one its colours go on, soft and mirrored, until the
// night takes over.
const hanging = `uniform sampler2D view;
uniform vec4 frame;           // where the panorama hangs
uniform vec2 sides;           // how far its sides melt into the dark
uniform vec3 night;
uniform float cut;            // where the picture ends and the ground begins
vec3 picture(vec2 p, float blur) {
  vec2 uv = (p-frame.xy)/frame.zw;
  float inside = smoothstep(0.,sides.x,uv.x)*smoothstep(0.,sides.y,1.-uv.x);
  vec3 c = vec3(0.);
  if (inside>0.) c = textureLod(view,clamp(uv,.001,.999),blur).rgb*inside;
  if (inside<1.) {
    vec3 around = textureLod(view,clamp(vec2(1.-abs(1.-abs(uv.x)),uv.y),.001,.999),max(blur,7.5)).rgb;
    c += mix(night,around,.55*exp(-max(max(-uv.x,uv.x-1.),-.2)*3.2))*(1.-inside);
  }
  return c;
}
float hash(float n) { return fract(sin(n*91.7)*43758.5453); }
`
// A band across the whole window, "part" says from which height to which
const area = head+`in vec2 corner; out vec2 at; uniform vec2 part;
void main() { at = vec2((corner.x*.5+.5)*size.x,mix(part.x,part.y,.5-corner.y*.5)); gl_Position = vec4(corner.x,1.-at.y/size.y*2.,0.,1.); }`

const sky = {
  vertex:area,
  fragment:head+hanging+`in vec2 at; out vec4 color;
uniform float run, light, fuzz, tick;   // "fuzz" is how badly the tape is read while you play along
// A worn tape: lines slip sideways, most of all in a band that wanders through the picture.
vec3 worn(vec2 p) {
  float row = floor(p.y/size.y*230.), beat = floor(tick*11.), far = (fract(p.y/size.y*1.4-tick*.21)-.5)*5., band = exp(-far*far);
  p.x += size.x*((hash(row+beat*7.3)-.5)*.034*band+sin(p.y*.03+tick*4.)*.0015)*fuzz;
  vec2 off = vec2(size.x*.004*fuzz,0.);
  vec3 c = vec3(picture(p+off,0.).r,picture(p,0.).g,picture(p-off,0.).b);
  c += step(1.-.02*fuzz*band,hash(row*3.1+floor(p.x/size.y*70.)*1.7+beat))*.45;
  return mix(c,vec3(dot(c,vec3(.3,.59,.11))),.5*fuzz);
}
void main() {
  vec3 c = fuzz>.01 ? worn(at) : picture(at,0.);
  float grey = dot(c,vec3(.3,.59,.11));
  c = mix(vec3(grey),c,.86+.2*light)*(.6+.44*light);
  c *= mix(.5,1.,smoothstep(0.,size.y*.2,at.y))*mix(1.,.7,smoothstep(cut-size.y*.05,cut,at.y));
  vec2 corner = at/vec2(size.y*.62,size.y*.3); c *= 1.-.5*exp(-dot(corner,corner)*1.5);
  c += (hash(at.x*.37+at.y*7.13+run)-.5)*.012;
  color = vec4(c,1.);
}`}

// The mirror image gets softer the nearer it comes, like on polished lacquer. That takes ten looks
// at the picture for every point, so it is drawn only once and kept, see "reflect".
const mirror = {
  vertex:head+`in vec2 corner; out vec2 at; uniform vec2 part;
void main() { at = vec2((corner.x*.5+.5)*size.x,mix(part.x,part.y,corner.y*.5+.5)); gl_Position = vec4(corner,0.,1.); }`,
  fragment:head+hanging+`in vec2 at; out vec4 color; uniform float soft;
void main() {
  float down = at.y-cut, blur = soft*(1.2+4.6*smoothstep(0.,size.y*.3,down));
  vec3 sum = vec3(0.);
  for (int i=0; i<5; i++) { float k = float(i)/4.; sum += picture(vec2(at.x,cut-down*(.62+.5*k)-1.),blur)*(1.-.12*float(i)); }
  color = vec4(sum/3.8,1.);
}`}

const ground = {
  vertex:area,
  fragment:head+hanging+`in vec2 at; out vec4 color;
uniform sampler2D clear, dull, dust;    // the mirror image on the tape and beside it, and grains
uniform vec4 clearly, dully;            // where the window lies in these two
uniform vec3 glow;
uniform float top, run, play, light, beat;
uniform float tracks;                   // playing along: the four tracks
uniform vec4 tap;
uniform vec3 tints[4];
vec3 image(sampler2D kept, vec4 fit, vec2 p) { return textureLod(kept,min(vec2(p.x,p.y-top)*fit.xy,fit.zw),0.).rgb; }
float grain(vec2 p) { return textureLod(dust,(p+.5)/vec2(512.,128.),0.).r; }
float noise(vec2 p) { vec2 i = floor(p), f = p-i; return grain(i+f*f*(3.-2.*f)); }
void main() {
  float down = at.y-cut, s = (at.y-line)/rise, x = (at.x-middle)/s, z = focus/s, u = z+run, d = down/(size.y-cut);
  float width = 1./s, on = 1.-smoothstep(1.-width,1.+width,abs(x));
  vec3 c = vec3(0.);
  if (on<1.) {
    vec3 dark = night*.6+image(dull,dully,vec2(at.x+sin(at.y*315.)*.8,at.y))*mix(.62,.0,pow(d,.42));
    // A soft shadow lifts the tape off the ground.
    c = dark*mix(1.,.35,exp(-max(0.,abs(x)-1.)*9.));
  }
  if (on>0.) {
    // The tape is never quite flat: slow waves in it bend the mirror image.
    float wave = sin(u*1.9)*.55+sin(u*4.7+x*1.1)*.3+(noise(vec2(x*2.,u*1.3))-.5)*.9, shine = mix(.62,.1,pow(d,.55));
    vec3 seen = image(clear,clearly,at+vec2(wave*3.,wave*7.*s/play)), tape = vec3(.034,.024,.02)+seen*shine*vec3(1.02,.95,.88);
    tape += (grain(vec2(x*210.,u*.7))*.6+grain(vec2(x*64.,u*.35))*.4-.5)*.05*(.35+shine)+vec3(.016)*smoothstep(.62,1.,sin(u*1.9+x*.7));
    float rim = smoothstep(1.-width*3.2-.012,1.-width,abs(x));
    tape += rim*(.13+shine*.5)*mix(vec3(.8),seen+.35,.6);
    if (tracks>0. && abs(x)<.895) {
      float lane = (x+.88)/.44, seam = abs(fract(lane+.5)-.5)*.44, deep = z-focus/play;
      int i = int(clamp(floor(lane),0.,3.));
      tape = tape*(1.-.5*tracks)+tracks*.13*(1.-smoothstep(width*.4,width*1.6,seam));
      // The track under your finger lights up.
      tape += tracks*tints[i]*tap[i]*.42*exp(-max(deep,0.)*1.3)*smoothstep(-.5,-.1,deep);
    }
    c = mix(c,tape,on);
  }
  c *= .62+.42*light;
  // The playhead: a thin line of light that breathes with the beat.
  float y = abs(at.y-(line+rise*play)), across = 1.-smoothstep(.97,1.03,abs(x)), seam = exp(-down/(size.y*.004))*.6;
  if (y<170.) c += glow*across*(exp(-y*.85)*(.5+.7*beat)+exp(-y/26.)*(.07+.16*beat));
  c *= mix(1.,.16,smoothstep(line+rise*play+size.y*.02,size.y*1.01,at.y));
  if (seam>.001) c = mix(c,picture(vec2(at.x,cut-1.),0.)*(.6+.44*light)*.7,seam);
  c += (hash(at.x*.37+at.y*7.13+run)-.5)*.012;
  color = vec4(c,1.);
}`}

const strips = {
  vertex:head+`in vec2 corner; in vec4 place; in vec4 ink;   // x, time, length, width · colour and kind
uniform float now, pace, front;
out vec2 local; out float z; flat out vec2 body; flat out vec4 tint; flat out vec3 state;
void main() {
  float reach = max(place.z*pace-.07,ink.a>1.5 ? place.z*pace : place.w), wide = place.w;
  body = vec2(wide,reach)*.5; tint = ink;
  // A bar line far away is thinner than a pixel. It gets one more on every side, see "cover".
  float deep = front+(place.y-now)*pace+reach*.5;
  vec2 spill = ink.a>1.5 ? .012+vec2(deep/focus,deep*deep/(rise*focus)) : vec2(.42,.5);
  local = corner*(body+spill);
  float x = place.x+local.x; z = deep+local.y;
  vec2 at = vec2(middle*z+x*focus,line*z+rise*focus);
  gl_Position = vec4((at.x/size.x*2.-z),(z-at.y/size.y*2.),0.,z);
  float t = now-place.y; state = vec3(step(0.,t),step(0.,t)*(1.-smoothstep(place.z,place.z+.18,t)),t>=0. ? exp(-t*7.) : 0.);
}`,
  fragment:head+`in vec2 local; in float z; flat in vec2 body; flat in vec4 tint; flat in vec3 state; out vec4 color;
uniform float far, front, near, show;
void main() {
  float curve = tint.a>1.5 ? .004 : min(body.x,body.y), soft = max(fwidth(local.x),fwidth(local.y));
  vec2 q = abs(local)-body+curve; float d = min(max(q.x,q.y),0.)+length(max(q,0.))-curve;
  float fog = smoothstep(far,far*.72,z)*smoothstep(near,mix(near,front,.8),z)*show, fill = 1.-smoothstep(-soft,soft*.6,d);
  if (tint.a>1.5) {   // bar lines and ticks, "cover" is how much of the pixel they fill
    vec2 fine = vec2(z/focus,z*z/(rise*focus)), p = local/fine, h = (body+.012)/fine, cover = clamp(min(p+.5,h)-max(p-.5,-h),0.,1.);
    color = vec4(tint.rgb*fill*cover.x*cover.y*fog*(tint.a-2.),0.);
    return;
  }
  float gold = step(.5,tint.a), after = state.x*(1.-state.y);
  // Light sits in the middle of the strip, like in a glass tube.
  float tube = 1.-smoothstep(-curve,0.,d);
  vec3 hot = mix(tint.rgb*(.55+.45*tube),vec3(1.),tube*tube*(.18+.42*state.y+.3*state.z));
  float power = mix(mix(.92,1.12,state.y)+.2*state.z,.3,after);
  float halo = (exp(-max(d,0.)*mix(20.,13.,state.y))*(.28+.12*gold+.26*state.y+.34*state.z)+exp(-max(d,0.)*5.)*(.05+.1*state.y+.1*state.z))*(1.-.85*after)*(1.-smoothstep(.2,.4,d));
  float alpha = fill*fog*mix(.95,.5,after);
  color = vec4((hot*fill*power+tint.rgb*halo*(1.-fill*.6))*fog,alpha);
}`}

// The melody as one thread of light, from note to note.
const thread = {
  vertex:head+`in vec4 point;   // x, time, side, slope
uniform float now, pace, front, thick; out float side; out float z; out float ahead;
void main() {
  z = front+(point.y-now)*pace; side = point.z; ahead = point.y-now;
  vec2 off = normalize(vec2(1.,-point.w/pace))*thick*point.z*vec2(1.,2.1);   // seen from up here, depth looks shorter
  float x = point.x+off.x; z += off.y;
  vec2 at = vec2(middle*z+x*focus,line*z+rise*focus); gl_Position = vec4(at.x/size.x*2.-z,z-at.y/size.y*2.,0.,z);
}`,
  fragment:head+`in float side; in float z; in float ahead; out vec4 color; uniform float far, near, front, show; uniform vec3 ink;
void main() {
  float fog = smoothstep(far,far*.6,z)*smoothstep(near,mix(near,front,.8),z)*show, d = abs(side), lit = exp(-abs(ahead)*3.2);
  float power = (exp(-d*d*42.)*.62+exp(-d*3.6)*.13)*(ahead<0. ? .55 : 1.)*(.62+1.1*lit)*smoothstep(1.,.75,d);
  color = vec4(mix(ink,vec3(1.),.25*lit)*power*fog,0.);
}`}

// Playing along: the notes are little keys that lie on the tape, and the frames they have to meet.
const keys = {
  vertex:head+`in vec2 corner; in vec4 spot; in vec4 ink;   // x, distance, half width, half depth · colour and kind
uniform float front;
out vec2 local; out float z; flat out vec2 body; flat out vec4 tint;
void main() {
  body = spot.zw; tint = ink; z = front+spot.y;
  local = corner*(body+vec2(.15,.3*z/rise)); z += local.y;
  vec2 at = vec2(middle*z+(spot.x+local.x)*focus,line*z+rise*focus);
  gl_Position = vec4(at.x/size.x*2.-z,z-at.y/size.y*2.,0.,z);
}`,
  fragment:head+`in vec2 local; in float z; flat in vec2 body; flat in vec4 tint; out vec4 color;
uniform float far, front, show;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
// A glow that has gone out where the square ends
float shed(float d, float quick) { d = max(d,0.); return exp(-d*quick)*(1.-smoothstep(.06,.145,d)); }
void main() {
  // Measured as the eye sees it: what lies flat looks shorter.
  float low = rise/z, fine = z/focus, kind = floor(tint.a), much = min(1.,fract(tint.a)/.98);
  vec2 p = vec2(local.x,local.y*low), b = vec2(body.x,body.y*low);
  float fog = smoothstep(far,far*.7,z)*smoothstep(front-.46,front-.17,z)*show, curve = min(b.x,b.y)*.96;
  vec3 c; float a;
  if (kind==1.) {   // a frame, "much" is how firmly it is pressed
    float d = box(p,b,curve), edge = 1.-smoothstep(fine*.4,fine*1.5,abs(d+.011)-.0085), hole = 1.-smoothstep(-fine,fine,d+.018);
    c = tint.rgb*(edge*(.62+.5*much)+hole*(.05+.6*much))+mix(tint.rgb,vec3(1.),.5)*edge*(.08+.3*much)+tint.rgb*shed(abs(d),24.)*(.08+.42*much);
    a = max(edge,hole*.72);
  } else if (kind==2.) {   // the tail of a long note, "much" is whether you hold it
    float d = box(p,b,b.x), fill = 1.-smoothstep(-fine,fine,d), core = 1.-smoothstep(0.,b.x,abs(p.x));
    c = mix(tint.rgb*.5,mix(tint.rgb,vec3(1.),.55*core),.35+.65*much)*fill+tint.rgb*shed(d,26.)*(1.-fill)*(.12+.4*much);
    a = fill*.92;
  } else {   // a note, "much" fades when it is lost
    float high = .052, side = box(p-vec2(0.,high*.5),b+vec2(0.,high*.5),curve), top = box(p-vec2(0.,high),b,curve);
    float fill = 1.-smoothstep(-fine*.6,fine*.6,side), face = 1.-smoothstep(-fine*.6,fine*.6,top), up = clamp((p.y-high)/b.y,-1.,1.);
    float cap = 1.-smoothstep(-fine,fine,box(p-vec2(0.,high),b*vec2(.6,.4),curve*.4)), shine = smoothstep(-.02,-.006,top)*smoothstep(-.2,.9,up);
    vec3 ink = mix(vec3(dot(tint.rgb,vec3(.3,.59,.11)))*.4,tint.rgb,much);
    c = mix(ink*.3,ink*mix(.74,1.04,up*.5+.5),face);
    c = mix(c,mix(ink,vec3(1.),.35+.5*much),face*cap*.9)+face*shine*.35*much;
    float halo = shed(side,mix(24.,13.,step(3.,kind)))*(1.-fill)*much;
    c = c*fill+ink*halo*mix(.34,.75,step(3.,kind));
    a = fill;
  }
  color = vec4(c,a)*fog;
}`}

const flares = {
  vertex:head+`in vec2 corner; in vec4 spot; in vec4 ink;   // x, age, size, kind
uniform float play;
out vec2 local; flat out vec4 what; flat out vec3 tint;
void main() { local = corner; what = spot; tint = ink.rgb; vec2 at = vec2(middle+spot.x*play,line+rise*play)+corner*vec2(1.,.62)*spot.z*play; gl_Position = vec4(at.x/size.x*2.-1.,1.-at.y/size.y*2.,0.,1.); }`,
  fragment:head+`in vec2 local; flat in vec4 what; flat in vec3 tint; out vec4 color;
void main() {
  float r = length(local), age = what.y, gone = 1.-age;
  float ring = exp(-pow((r-.16-.5*(1.-gone*gone*gone))*mix(30.,14.,age),2.))*gone*gone*mix(.4,.26,what.w);
  float core = exp(-r*r*34.)*gone*gone*.38+exp(-r*7.)*gone*gone*.22;
  float thin = mix(120.,220.,age), cross = what.w>.5 ? (exp(-abs(local.y)*thin)*exp(-abs(local.x)*5.)+exp(-abs(local.x)*thin)*exp(-abs(local.y)*4.))*gone*gone : 0.;
  color = vec4((tint*(ring+core)+mix(tint,vec3(1.),.6)*cross)*smoothstep(1.,.8,r),0.);
}`}

const prints = {
  vertex:head+`in vec2 corner; uniform vec4 lies; uniform float now, pace, front; out vec2 uv; out float z;   // middle, time, width, height
void main() {
  uv = vec2(corner.x*.5+.5,.5-corner.y*.5); z = front+(lies.y-now)*pace+lies.w*(corner.y*.5+.5);
  vec2 at = vec2(middle*z+(lies.x+corner.x*lies.z*.5)*focus,line*z+rise*focus); gl_Position = vec4(at.x/size.x*2.-z,z-at.y/size.y*2.,0.,z);
}`,
  fragment:head+`in vec2 uv; in float z; out vec4 color; uniform sampler2D text; uniform float far, near, front, strong;
void main() { float a = texture(text,uv).a*smoothstep(far,far*.6,z)*smoothstep(near,mix(near,front,.7),z)*strong; color = vec4(vec3(.93,.91,.86)*a,a*.9); }`}

// All programs start to get ready together, and only then the first one is asked whether it is.
// Asked one by one they would wait for each other.
const shaders = (gl, list) => {
  const tools = Object.entries(list).map(([name,source]) => [name,shader(gl,source)])
  for (const [,{program}] of tools) if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'WebGL')
  return Object.fromEntries(tools)
}
const shader = (gl, {vertex, fragment}) => {
  const program = gl.createProgram()
  for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const part = gl.createShader(kind)
    gl.shaderSource(part,source)
    gl.compileShader(part)
    gl.attachShader(program,part)
  }
  gl.bindAttribLocation(program,0,'corner')
  gl.linkProgram(program)
  const places = new Map()
  return {program, spot:name => gl.getAttribLocation(program,name), at(name) {
    if (!places.has(name)) places.set(name,gl.getUniformLocation(program,name))
    return places.get(name)
  }}
}
// Where the middle of a track lies on the tape, from -1 to 1
const middle = lane => -.66+lane*.44
const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
// The first place in a sorted list that is not before "value"
function reach(length, valueAt, value) {
  let low = 0, high = length
  while (low<high) {
    const middle = low+high>>1
    if (valueAt(middle)<value) low = middle+1
    else high = middle
  }
  return low
}

// Where everything stands in a window of this size: the picture and its cut, the horizon, the
// playhead and the depth of the tape. "ratio" is the shape of the picture. "tilt" goes from 0 to 1
// when you play along: the camera looks down a little, so there is more of the tape to see.
export function layout(W, H, look, ratio, tilt = 0) {
  const tall = H>=W, cut = H*(tall ? .47-.07*tilt : .545-.105*tilt), low = H*(tall ? .8 : .83), zoom = look.zoom ?? 1
  // The panorama fills the sky. A picture with something important at the top stays smaller than
  // a wide window and melts into the dark at its sides.
  const full = look.whole ? cut*zoom : Math.max(cut*zoom,W/ratio), wide = full*ratio
  const x = look.whole ? W/2-wide*look.focus : Math.min(0,Math.max(W-wide,W/2-wide*look.focus)), y = cut-full*look.floor
  // Some pictures are seen from high above. You would not see the notes coming there, so the tape
  // gets longer than the picture says.
  const high = full*(look.floor-look.horizon), line = cut-high+Math.max(0,high-(low-cut)/2.4)*tilt, half = Math.min(W*(tall ? .43 : .31),H*.44)
  const rise = (low-line)/half, focus = H*(tall ? .82 : .98)
  return {W,H,cut,low,line,rise,focus,middle:look.whole ? W/2 : (x+wide*look.focus)*.35+W/2*.65,frame:[x,y,wide,full],
    play:half,front:focus/half,far:focus*rise/(cut-line),near:focus*rise/(H-line)}
}

const corners = new Float32Array([-1,-1,1,-1,-1,1,1,1])

export class Scene {
  constructor(canvas) {
    // Every shape in here has soft edges of its own. Smoothing them a second time, and room for a
    // depth that nobody needs, would cost a tablet several times the memory of the picture.
    const gl = this.gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'})
    if (!gl) throw new Error('no WebGL')
    Object.assign(this,{canvas,hits:[],sharp:2,slip:0,tilt:0})
    this.build()
    // A tablet may take the memory away while the page is in the background.
    canvas.addEventListener('webglcontextlost',event => event.preventDefault())
    canvas.addEventListener('webglcontextrestored',() => {
      this.build()
      if (this.song) this.dress(this.song,this.look,this.image,this.title)
      this.restored?.()
    })
  }

  build() {
    const {gl} = this
    Object.assign(this,shaders(gl,{sky,mirror,ground,strips,flares,prints,thread,keys}),{
      corners:gl.createBuffer(),stripes:gl.createBuffer(),line:gl.createBuffer(),grid:gl.createBuffer(),sparks:gl.createBuffer(),view:null,sheet:null,place:null,kept:null,warm:false})
    gl.bindBuffer(gl.ARRAY_BUFFER,this.corners)
    gl.bufferData(gl.ARRAY_BUFFER,corners,gl.STATIC_DRAW)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    // The grains of the tape: chance, thrown once
    const roll = dice('dust')
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,128,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:512*128},() => roll()*256))
    for (const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR)
    gl.activeTexture(gl.TEXTURE0)
  }

  texture(source) {
    const {gl} = this, texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
    gl.generateMipmap(gl.TEXTURE_2D)
    for (const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,name,value)
    return texture
  }

  // Which song is on the tape, what stands on its horizon and what is printed on its leader.
  dress(song, look, image, title) {
    const {gl} = this, {speed, beat, bar:length} = song.style
    Object.assign(this,{song,look,image,title,pace:this.song ? this.pace : speed,hits:[],ratio:image.width/image.height})
    this.view = this.texture(image)
    const pitches = song.notes.map(note => note.pitch), low = Math.min(...pitches), high = Math.max(low+7,...pitches)
    this.across = pitch => Math.max(-.84,Math.min(.84,((pitch-low)/(high-low)-.5)*1.58))
    const deep = rgb(look.low), plain = rgb(look.note), gold = rgb(look.star), white = [1,1,1]
    this.shade = note => {
      if (note.star) return gold
      const t = Math.max(0,Math.min(1,(note.pitch-low)/(high-low)*1.15-.05)), dim = note.soft ? .6 : 1
      return plain.map((c,i) => (deep[i]+(c-deep[i])*t)*dim)
    }
    // The two tracks of each hand have the two colours of the picture.
    this.tints = [deep,plain,plain,deep]
    this.gold = gold
    const rows = song.notes.map(note => [note.time,this.across(note.pitch),note.time,note.last,note.star ? .125 : .096,...this.shade(note),note.star ? 1 : 0])
    // The pulses at the edge are what a recorder writes on a tape to keep its time.
    const grid = [], pulse = (time, light) => {
      for (const side of [-1,1]) for (const list of [rows,grid]) list.push([time,side*.945,time,.05/speed,.05,...white,2+light])
    }
    for (const bar of song.measures) {
      for (let at=0; at<length; at+=beat) {
        const time = song.when(bar.at+at)
        pulse(time,at ? .26 : .6)
        // Playing along you also see the beat across all tracks.
        grid.push([time,0,time,.016/speed,1.76,...white,2+(at ? .07 : bar.fresh ? .4 : .17)])
      }
      if (bar.fresh) rows.push([bar.time,0,bar.time,.022/speed,1.8,...white,2.34])
    }
    for (let i=1; i<14; i++) pulse(song.end+i*beat*song.measures.at(-1).pace,.3*Math.max(0,1-i/13))
    const store = (list, buffer) => {
      list.sort((a,b) => a[0]-b[0])
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list.flatMap(row => row.slice(1))),gl.STATIC_DRAW)
      return list.map(row => row[0])
    }
    this.times = store(rows,this.stripes)
    this.beats = store(grid,this.grid)
    this.longest = Math.max(1,...song.notes.map(note => note.last))
    // The thread rests on every note and swings over to the next one.
    const path = [], put = (x, time, slope) => path.push(x,time,-1,slope,x,time,1,slope)
    song.notes.forEach((note,i) => {
      const x = this.across(note.pitch), next = song.notes[i+1], from = note.time+Math.min(note.last*.62,.5)
      put(x,note.time,0)
      put(x,from,0)
      if (!next) return
      const to = this.across(next.pitch), wide = next.time-from
      for (let k=1; k<14; k++) {
        const t = k/14
        put(x+(to-x)*t*t*(3-2*t),from+wide*t,(to-x)*6*t*(1-t)/wide)
      }
    })
    this.points = path.length/4
    gl.bindBuffer(gl.ARRAY_BUFFER,this.line)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(path),gl.STATIC_DRAW)
    this.print(title,(song.notes[0]?.time ?? 2)*.4)
    this.place = null
    this.resize()
  }

  // The name of the series, printed on the empty tape before the first note.
  print(text, time) {
    const paper = document.createElement('canvas'), pen = paper.getContext('2d'), tall = 170, font = `800 ${tall}px "Barlow Condensed",sans-serif`
    pen.font = font
    paper.width = Math.min(2048,Math.ceil(pen.measureText(text).width+40))
    paper.height = tall+40
    Object.assign(pen,{font,textAlign:'center',fillStyle:'#fff'})
    pen.fillText(text,paper.width/2,tall*.94,paper.width-20)
    // Lying flat, letters have to be stretched to look right from up here.
    const width = Math.min(1.45,paper.width/paper.height*.5)
    this.sheet = {time,width,height:width*paper.height/paper.width*1.9,texture:this.texture(paper)}
  }

  resize() {
    const {canvas,look} = this, ratio = Math.min(devicePixelRatio || 1,this.sharp)
    const width = Math.round(canvas.clientWidth*ratio), height = Math.round(canvas.clientHeight*ratio), same = canvas.width===width && canvas.height===height
    // Even the same size again would empty the canvas.
    if (!same) Object.assign(canvas,{width,height})
    if (!look || !width || !height || same && this.place) return
    this.place = this.lay(this.tilt)
    this.keep()
  }

  // Room for the two mirror images. The camera sees most of the ground when you play along.
  keep() {
    const {gl,canvas:{width,height},kept} = this, tall = height-Math.floor(this.lay(1).cut)+8, share = Math.min(1,4096/width)
    for (const {texture,frame} of kept ?? []) {
      gl.deleteTexture(texture)
      gl.deleteFramebuffer(frame)
    }
    this.kept = [.62,1.1].map((soft,i) => {
      const texture = gl.createTexture(), frame = gl.createFramebuffer(), size = [width,tall].map(value => Math.ceil(value*share))
      gl.activeTexture(gl.TEXTURE1+i)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,...size)
      for (const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,name,value)
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
      return {soft,texture,frame,size,share}
    })
    gl.activeTexture(gl.TEXTURE0)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    this.stale = true
  }

  // Draws the mirror image of the picture, clear for the tape and dull for the ground beside it. As
  // long as window and camera stay as they are, so does the mirror image. While the camera moves it
  // has to be drawn every time, then a coarser one will do.
  reflect(moving) {
    const {gl,place:{W,H,cut}} = this, top = Math.floor(cut)-8
    this.top = top
    for (const image of this.kept) {
      const {soft,frame,size:[width,height]} = image, share = image.share/(moving ? 3 : 1), wide = Math.round(W*share), tall = Math.round((H-top)*share)
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
      gl.viewport(0,0,wide,tall)
      this.hang(this.mirror,[top,H],{soft})
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
      image.fit = [wide/W/width,tall/(H-top)/height,(wide-.5)/width,(tall-.5)/height]
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    this.stale = false
  }

  use({program, at}, values) {
    const {gl,place:v} = this
    gl.useProgram(program)
    gl.uniform2f(at('size'),v.W,v.H)
    for (const [name,value] of Object.entries({line:v.line,rise:v.rise,focus:v.focus,middle:v.middle,...values})) {
      const spot = at(name)
      if (spot!==null) gl.uniform1f(spot,value)
    }
  }
  // Everything that shows the picture of the series, between two heights of the window
  hang(tool, part, values) {
    const {gl,place:v,look} = this, {at} = tool
    this.use(tool,{cut:v.cut,...values})
    gl.uniform1i(at('view'),0)
    gl.uniform2f(at('part'),...part)
    gl.uniform4f(at('frame'),...v.frame)
    gl.uniform2f(at('sides'),...(look.whole ? look.sides ?? [.18,.18] : [.0001,.0001]))
    gl.uniform3f(at('night'),...rgb(look.night))
  }
  lay(tilt) {
    const {canvas:{width,height},look,ratio} = this
    return layout(width,height,look,ratio,tilt)
  }

  // How far you see while you play along, for the speed of a round, see rules.js
  get distance() {
    return this.lay(1)
  }
  // Heights and widths come as shares of the window. Does the tape lie there?
  holds(down) {
    return down*this.place.H>=this.place.cut
  }
  // How many seconds away from the camera is it at this height?
  depth(down) {
    const {place:v,pace} = this
    return v.focus*v.rise/(Math.max(v.cut+v.H*.01,down*v.H)-v.line)/pace
  }
  // Every finger belongs to the track above it, however far down it touches the glass.
  lane(across, down) {
    const {place:v} = this, y = down*v.H
    if (this.holds(down)) return within(Math.floor(((across*v.W-v.middle)/((Math.max(y,v.low)-v.line)/v.rise)+.88)/.44),0,lanes-1)
  }
  // Where the name of a key belongs while you play: right in front of its frame.
  cap(lane) {
    const v = this.lay(1), z = v.front-.24
    return [(v.middle+middle(lane)*v.focus/z)/v.W,(v.line+v.focus*v.rise/z)/v.H]
  }

  // A note crosses the playhead.
  hit(note, strength = 1) {
    this.hits.push({x:this.across(note.pitch),born:performance.now(),size:(note.star ? .56 : .34)*(.6+.4*strength),star:note.star,color:this.shade(note)})
    if (this.hits.length>16) this.hits.shift()
  }

  // Playing along: you hit the note of a track.
  flash(lane, star, strength = 1) {
    this.hits.push({x:middle(lane),born:performance.now(),size:(star ? .62 : .44)*strength,star,color:star ? this.gold : this.tints[lane]})
    if (this.hits.length>16) this.hits.shift()
  }
  // Another speed of the tape. What lies under the playhead stays there.
  tempo(pace, now) {
    this.slip += now*(this.pace-pace)
    this.pace = pace
  }

  // The notes that are still to be played, their tails, and the frames they are heading for. All
  // of this changes from moment to moment, but only a few dozen of them are in sight.
  playable(now, {gems}, taps, to) {
    const {pace,tints,gold} = this, seen = [], tails = [], tops = []
    for (let i=reach(gems.length,i => gems[i].time,now-5); gems[i]?.time<to; i++) seen.push(gems[i])
    for (const {lane,time,hold,star,state,until = time} of seen) {
      const tint = star ? gold : tints[lane], held = state==='held', lost = state==='missed', end = time+hold
      const from = held ? Math.max(now,time) : state==='hit' ? until : time
      if (hold && end-from>.05) tails.push([middle(lane),((from+end)/2-now)*pace,.045,(end-from)/2*pace,...tint.map(c => lost || state==='hit' ? c*.35 : c),held ? 2.98 : 2])
      if (state!=='hit') tops.unshift([middle(lane),held ? 0 : (time-now)*pace,.176,.125,...tint,(star ? 3 : 0)+(lost ? 0 : .98)])
    }
    return [...tails,...tints.map((tint,lane) => [middle(lane),0,.2,.155,...tint,1+.98*taps[lane]]),...tops]
  }

  // "tune" is how much you see of the tune itself, "tracks" how much of the four tracks. "chart" has
  // the notes to play, see rules.js, and "fuzz" says how badly the tape is read.
  draw(now, {light = 1, beat = 0, extra = null, words = 1, tune = 1, tracks = 0, tilt = 0, chart = {gems:[]}, taps = [0,0,0,0], fuzz = 0, tick = 0} = {}) {
    if (this.place && tilt!==this.tilt) {
      this.place = this.lay(this.tilt = tilt)
      this.stale = true
    }
    const {gl,place:v,look,pace} = this
    if (!v || !this.view || gl.isContextLost()) return
    const use = (tool, more) => this.use(tool,more)
    const square = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER,this.corners)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
      gl.vertexAttribDivisor(0,0)
    }
    // One square for every row of the buffer, eight numbers each
    const many = (tool, names, buffer, count, skip = 0) => {
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      const spots = names.map(name => tool.spot(name))
      spots.forEach((spot,i) => {
        gl.enableVertexAttribArray(spot)
        gl.vertexAttribPointer(spot,4,gl.FLOAT,false,32,skip*32+i*16)
        gl.vertexAttribDivisor(spot,1)
      })
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count)
      for (const spot of spots) {
        gl.vertexAttribDivisor(spot,0)
        gl.disableVertexAttribArray(spot)
      }
    }
    const few = numbers => {
      gl.bindBuffer(gl.ARRAY_BUFFER,this.sparks)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(numbers),gl.DYNAMIC_DRAW)
    }
    const run = now*pace+this.slip, [clear,dull] = this.kept, {at} = this.ground
    gl.disable(gl.BLEND)
    gl.bindTexture(gl.TEXTURE_2D,this.view)
    square()
    if (this.stale) this.reflect(tilt>0 && tilt<1)
    gl.viewport(0,0,v.W,v.H)
    this.hang(this.sky,[0,v.cut],{run,light,fuzz,tick})
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    this.hang(this.ground,[v.cut,v.H],{top:this.top,run,play:v.play,light,beat,tracks})
    for (const [name,unit] of [['clear',1],['dull',2],['dust',3]]) gl.uniform1i(at(name),unit)
    gl.uniform4f(at('clearly'),...clear.fit)
    gl.uniform4f(at('dully'),...dull.fit)
    gl.uniform4f(at('tap'),...taps)
    gl.uniform3fv(at('tints'),this.tints.flat())
    gl.uniform3f(at('glow'),...rgb(look.head))
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    gl.enable(gl.BLEND)
    // The graphics chip finishes a tool when it is used for the first time, and that takes a moment.
    // It should not be the moment in which you hit your first note, so these two start with nothing.
    if (!this.warm) {
      this.warm = true
      few([0,0,0,0,0,0,0,0])
      for (const tool of [this.keys,this.flares]) {
        use(tool,{front:v.front,far:v.far,show:0,play:0})
        many(tool,['spot','ink'],this.sparks,1)
      }
    }

    // Only what is in sight is drawn. Everything is sorted by time.
    const lane = {now,pace,front:v.front,far:v.far,near:v.near}, from = now-(v.front-v.near)/pace, to = now+(v.far-v.front)/pace
    const {sheet} = this
    if (sheet.time<to && sheet.time+sheet.height/pace>from) {
      use(this.prints,{...lane,strong:.75*words})
      gl.uniform4f(this.prints.at('lies'),0,sheet.time,sheet.width,sheet.height)
      gl.bindTexture(gl.TEXTURE_2D,sheet.texture)
      gl.uniform1i(this.prints.at('text'),0)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    }
    // Fifteen pairs of points belong to every note.
    const {notes} = this.song, seek = time => reach(notes.length,i => notes[i].time,time)
    const begin = Math.max(0,seek(from)-2)*30, end = Math.min(this.points,(seek(to)+1)*30)
    if (end>begin && tune>0) {
      use(this.thread,{...lane,thick:.05,show:tune})
      gl.uniform3f(this.thread.at('ink'),...rgb(look.note))
      const spot = this.thread.spot('point')
      gl.disableVertexAttribArray(0)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.line)
      gl.enableVertexAttribArray(spot)
      gl.vertexAttribPointer(spot,4,gl.FLOAT,false,16,0)
      gl.vertexAttribDivisor(spot,0)
      gl.drawArrays(gl.TRIANGLE_STRIP,begin,end-begin)
      gl.disableVertexAttribArray(spot)
      square()
    }
    const rows = (times, buffer, before) => {
      const row = time => reach(times.length,i => times[i],time), first = row(from-before), last = row(to)
      if (last>first) many(this.strips,['place','ink'],buffer,last-first,first)
    }
    if (tune>0) {
      use(this.strips,{...lane,show:tune})
      rows(this.times,this.stripes,this.longest)
    }
    if (tracks>0) {
      use(this.strips,{...lane,show:tracks})
      rows(this.beats,this.grid,0)
      const list = this.playable(now,chart,taps,to)
      use(this.keys,{front:v.front,far:v.far,show:tracks})
      few(list.flat())
      many(this.keys,['spot','ink'],this.sparks,list.length)
    }
    // The note that you are trying out
    if (extra) {
      use(this.strips,{...lane,show:1})
      few([this.across(extra.pitch),extra.time,extra.length,extra.star ? .125 : .096,...this.shade(extra),extra.star ? 1 : 0])
      many(this.strips,['place','ink'],this.sparks,1)
    }
    const time = performance.now(), life = hit => (time-hit.born)/(hit.star ? 900 : 440)
    this.hits = this.hits.filter(hit => life(hit)<1)
    if (this.hits.length) {
      use(this.flares,{play:v.play})
      few(this.hits.flatMap(hit => [hit.x,life(hit),hit.size,hit.star ? 1 : 0,...hit.color,1]))
      many(this.flares,['spot','ink'],this.sparks,this.hits.length)
    }
  }

  // The 3D object of the series needs the graphics card as well, so nothing stays behind.
  destroy() {
    this.view = null
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
