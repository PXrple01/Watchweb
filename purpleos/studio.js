// The mesh is lit offline. Only the changing reflections and surface detail
// need the GPU. Merge adjacent visible batches before submitting a frame.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float group;
layout(location=3) in vec2 uv;
layout(location=4) in vec4 color;
layout(location=5) in vec4 light;
layout(location=6) in vec3 hairEdge;
layout(location=7) in vec3 hairTip;
uniform bool furPass;
uniform vec3 eye, right, up, forward;
uniform vec2 lens;
uniform float time, stepPawn, drive, blink;
uniform vec4 grip;

out vec3 P,N,base,lit;
out vec3 cassette;
out float ao;
out vec2 st;
flat out int surface;
flat out int part;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main() {
 P=point/4096.;
 if(furPass) P=(gl_VertexID==1?hairEdge:gl_VertexID==2?hairTip:point)/4096.;
 cassette=P;
 N=normal;
 part=int(group);
 surface=int(color.w);
 st=vec2(uv.x,1.-uv.y);
 if(furPass && gl_VertexID==2)st.x=65280./65535.;
 base=color.xyz/255.;
 lit=light.rgb/122.;
 ao=light.w/255.;
 if(part==1) P+=vec3(-.0393,.2893,0)*stepPawn+vec3(0,0,.045*sin(stepPawn*3.14159));
 if((part==7 && eye.x>3.28)||(part==8 && eye.y< -3.22)){gl_Position=vec4(3,3,3,1); return;}
 if(part==2){
   vec3 local=P-vec3(1.134,-1.313,.05);
   local.xy=rot(-.058)*local.xy;
   vec2 axis=vec2(local.x<0.?-.374:.381,.121)*.48;
   if(abs(local.y)>.144 && distance(local.xz,axis)<.058) {
     local.xz=axis+rot(-drive/.058)*(local.xz-axis);
     P=vec3(rot(.058)*local.xy,local.z)+vec3(1.134,-1.313,.05);
     N.xy=rot(-.058)*N.xy;
     N.xz=rot(-drive/.058)*N.xz;
     N.xy=rot(.058)*N.xy;
   }
   P+=vec3(1.,.058,0)*drive;
 }
 if(part==3){
   if(grip.w<-3.){gl_Position=vec4(3,3,3,1);return;}
   P.yz=rot(grip.w)*P.yz; N.yz=rot(grip.w)*N.yz;
   P+=grip.xyz;
   P.xy=rot(.785398)*P.xy+vec2(-2.155,1.576);
   N.xy=rot(.785398)*N.xy;
 }
 if(part==5) P.z=mix(P.z,1.711,blink);
 if(part==6) P.z+=.017*(1.+sin(time*1.78))*(1.-smoothstep(.86,1.21,P.y));
 if(surface==6) P.x+=.004*sin(1.7*time+3.*P.z+P.y)*pow(1.-abs(normal.z),2.);
 vec3 d=P-eye;
 float z=dot(d,forward);
 float nearZ=.012+.48*smoothstep(3.,16.,length(eye));
 gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,z+2.*nearZ*(z-42.)/(42.-nearZ),z);
}`
const fragment = `#version 300 es
precision highp float;
in vec3 P,N,base,lit;
in vec3 cassette;
in float ao;
in vec2 st;
flat in int surface;
flat in int part;
out vec4 outPixel;
uniform vec3 eye;
uniform float time, power, drive, stepPawn;
uniform vec4 grip;
uniform sampler2D atlas;
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
}
vec3 sheet(vec4 r,vec2 coord){
 return texture(atlas,(r.xy+clamp(coord,.002,.998)*r.zw)/2048.).rgb;
}
float line(float a,float w){return 1.-smoothstep(w,w+fwidth(a),abs(a));}
void main(){
 vec3 n=normalize(N),e=normalize(eye-P);
 if(dot(e,n)<0.)n=-n;
 float rim=pow(1.-max(.0,dot(n,e)),3.);
 vec3 albedo=base;
 int s=surface;
 vec2 p=abs(n.z)>.65?P.xy:vec2(abs(n.y)>.65?P.x:P.y,P.z);
 float grain=hash(floor(p*650.));
 float fine=1.-smoothstep(.002,.012,length(fwidth(p)));
 float spec=.055, gloss=24.;
 if(s==1 || s==10){
   vec2 xy=p;
   if(s==10){
     float row=floor(p.y*4.);
     xy.x+=hash(vec2(row,7.))*2.;
     float join=min(abs(fract(p.y*4.)-.5),abs(fract(xy.x*.64)-.5)*6.25);
     albedo*=.76+.31*hash(vec2(row,floor(xy.x*.64)));
     albedo*=.53+.47*smoothstep(.002,.025,join);
   }
   float curl=noise(xy*vec2(2.,11.));
   albedo*=.82+.2*curl+.15*noise(xy*vec2(8.,165.)+curl*3.);
   spec=.115;
 }
 if(s==3){spec=.52;gloss=48.;}
 if(s==5 || s==11 || s==12){
   if(s==11){
     vec2 thread=fract(st*vec2(6.,7.));
     vec2 band=abs(thread-.5);
     float plaid=.28*line(band.x,.128)+.24*line(band.y,.142);
     albedo=mix(albedo,vec3(.605,.184,.078),plaid);
     albedo+=vec3(.3,.27,.15)*max(line(band.y-.227,.019),line(band.x-.201,.02));
   }
   if(s==12) albedo=sheet(vec4(0,0,1200,1024),st);
   spec=.019;
   albedo*=1.+(grain-.5)*(.095+.14*fine);
 }
 if(s==6){
   float fibers=noise(p*vec2(103.,142.));
   albedo*=.79+fibers*.39;
   spec=.22;gloss=36.;
 }
 if(s==7||s==21){
   albedo*=.87+.28*noise(p*70.);
   spec=.084;
 }
 if(s==8){spec=.82;gloss=87.;}
 if(s==9){spec=.4;gloss=61.;}
 if(s==15) albedo=sheet(vec4(1208,1024,440,640),st);
 if(s==16) albedo=sheet(vec4(1656,1024,376,308),st);
 if(s==17) albedo=sheet(vec4(1656,1344,376,310),st);
 if(s==20)albedo=sheet(vec4(1208,672,238,336),st);
 if(s==19) albedo=sheet(vec4(0,1856,580,184),st);
 if(s==22) albedo=sheet(vec4(590,1856,606,62),st);
 if(s==23) albedo=sheet(vec4(1456,672,225,336),st);
 if(s==24) albedo=sheet(vec4(1690,672,350,120),st);
 vec3 h1=normalize(e+normalize(vec3(-2.8,-1.85,2.52)-P));
 vec3 h2=normalize(e+normalize(vec3(1.5,2.2,2.45)-P));
 vec3 reflected=vec3(1.,.65,.32)*pow(max(0.,dot(n,h1)),gloss)+vec3(.59,.51,1.)*pow(max(0.,dot(n,h2)),gloss*.57);
 vec3 col=albedo*lit*1.01+spec*reflected*ao;
 col+=rim*(s==7?.19:spec*.51)*vec3(.65,.58,.88)*ao;
 // Thin film on the framed print, matte stock on the unframed print.
 if(s==20 || s==15 || s==23 || s==24){
   col=albedo*clamp(lit,vec3(.69,.64,.84),vec3(1.,.96,1.08));
   if(s==20){
     float band=dot(reflect(-e,n),vec3(.76,.38,-.68));
     col+=vec3(.055,.058,.103)*smoothstep(.2,.8,band);
   }
 }
 if(s==7||s==21){
   vec3 tangent=normalize(cross(n,vec3(.057,.12,1.)));
   float hairLight=pow(max(0.,1.-dot(tangent,h2)*dot(tangent,h2)),12.);
   col+=vec3(.12,.078,.19)*hairLight*max(0.,dot(n,h2))*ao;
   if(s==21)col+=st.x*(.082+rim*.53)*vec3(.58,.42,.99)*ao;
 }
 if(s==6)col+=vec3(.18,.26,.06)*rim;
 if(s==8 || s==3 || s==9){
   vec3 R=reflect(-e,n);
   col+=spec*(vec3(.38,.47,.77)*smoothstep(.64,.98,R.z)+vec3(.56,.39,.2)*line(R.y-.69,.028))*ao;
 }
 if(s==4) col=albedo*1.21+vec3(.043);
 if(part==5 && s==4 && base.b<.41){
    float iris=noise(vec2(atan(n.z,n.x)*51.,n.y*6.));
    col=mix(vec3(.39,.119,.022),vec3(1.,.817,.18),.59-.33*n.z+.17*iris);
    col+=.24*reflected;
 }
 if(part==5 && s==0)col+=vec3(.071,.061,.14)*pow(max(0.,n.z),1.2);
 if(s==25)col=vec3(.62,.42,.75)+.38*cos(time*2.9+P.zzz*6.+P.xxx*3.+vec3(.5,2.1,4.4));
 if(part==3){
    col=col*vec3(1.06,1.15,1.18)+.046*reflected;
    if(s==3 && base.r>.31 && base.g<.26)col*=.44;
    if(s==19 || s==22)col=albedo*vec3(.99,.928,.91)*(.84+.19*ao);
    else col+=vec3(.048,.038,.071)*ao*(.76+.24*grain);
    vec2 reel=abs(vec2(abs(cassette.x)-.09,cassette.y-.043));
    if(max(reel.x,reel.y)<.052 && cassette.z>.009){
      float shade=smoothstep(.04,.053,max(reel.x+.001,reel.y));
      float ribbon=abs(cassette.x-.49*cassette.y+.14-.22*e.y-.04*sin(time*.8));
      col*=1.-.52*shade;
      col+=vec3(.35,.54,.73)*(.13+.32*(1.-smoothstep(.009,.027,ribbon))+.18*shade);
    }
    float glint=1.-smoothstep(.003,.051,abs(P.x-P.z*.3+1.246-.59*cos(time*1.41)));
    col+=vec3(.053,.04,.095)*glint;
 }
 if(s==30||s==31){
   float panel=s==30?P.y:P.x;
   float strip=abs(P.z-.143);
   float grooves=smoothstep(.04,.31,fract(panel*8.3));
   col=vec3(.162,.091,.231)*(.63+.37*grooves)*(.81+.19*cos(panel*4.));
   col+=vec3(.51,.19,.91)*(exp(-strip*6.)*.68+line(strip,.009));
   // Lacquered slats and three chevrons above the LED skirting.
   vec2 badge=vec2(panel+1.232,P.z-.697);
   float g=abs(badge.x)-.24;
   float chevron=abs(fract((badge.x+.68*abs(badge.y))*6.25)-.5);
   float arrow=(1.-smoothstep(.19,.21,chevron))*(1.-smoothstep(.25,.26,abs(badge.y)));
   col+=vec3(.98,.31,.162)*(arrow*step(g+.68*abs(badge.y),0.)+.49*exp(-dot(badge,badge)*7.));
   col*=smoothstep(-.04,.105,P.z);
 }
 if(s==18) col=sheet(vec4(1208,1678,808,349),st)*1.25;
 if(s==26) col=sheet(vec4(floor(base.r*255.+.5)*100.+4.,1035,92,405),st)*clamp(lit,vec3(.66,.59,.78),vec3(1.,.97,1.08));
 if(s==27) {
   // Jacquard borders catch the grazing light on the velvet pleats.
   float hem=min(abs(st.y-.893),abs(st.y-.909));
   float seam=min(min(hem,abs(st.y-.1)),abs(st.x-.036));
   vec2 cell=st*vec2(8.,14.);
   vec2 d=fract(cell)-.5;
   float star=1.-smoothstep(.21,.32,sqrt(abs(d.x))+sqrt(abs(d.y)));
   float glint=step(.73,hash(floor(cell)));
   float thread=line(seam,.0016)+star*glint;
   float crest=.839-.037*sin(fract(st.x*4.)*3.141593);
   thread+=line(st.y-crest,.0011);
   col=(vec3(.25,.135,.43)+vec3(.17,.11,.29)*rim)*lit;
   col+=vec3(.22,.15,.37)*(.3+.7*ao)*pow(abs(n.y),3.)+(.042*grain-.021)*fine;
   col+=vec3(.81,.59,.38)*thread*(.48+.38*ao);
 }
 if(s==28) col=sheet(vec4(0,1453,229,392),st)*clamp(lit,vec3(.76,.7,.84),vec3(1.,.97,1.08));
 if(s==29) col=sheet(vec4(239,1453,270,392),st)*clamp(lit,vec3(.76,.7,.84),vec3(1.,.97,1.08));
 if(s==14){
   vec2 q=vec2((P.x+2.155+P.y-1.576)*.707107+.069,1.214-P.z)/vec2(1.067,.839)+.5;
   col=sheet(vec4(1208,0,832,664),q);
   col=mix(col,vec3(.44,.8,.99),.06);
   col*=1.-.112*sin(q.y*409.)*(1.-smoothstep(.002,.01,fwidth(q.y)));
   col+=.12*vec3(1.)*pow(max(0.,dot(n,h2)),15.)+.38*rim;
   float sweep=exp(-abs(q.y+0.12-power*1.24)*34.);
   col=mix(col,vec3(.032,.035,.054),power)+sweep*vec3(.72,.23,.087);
 }
 // The violet strip under the side rail and the deck cast light on the floor.
 if(s!=4 && s!=14 && s!=18){
   vec3 bed=P-vec3(clamp(P.x,.31,3.073),.986,.218);
   vec3 deck=P-vec3(-2.127,1.355,.207);
   vec3 shelf=P-vec3(clamp(P.x,-.986,.11),2.62,2.38);
   col+=vec3(.47,.092,1.)*ao*(.74*exp(-dot(bed,bed)*6.7)+.63*exp(-dot(shelf,shelf)*6.));
   col+=vec3(.53,.19,1.)*.61*exp(-2.11*dot(deck,deck));
   if(s==10 || s==12) {
     vec2 under=P.xy-vec2(1.134+drive,-1.313+.058*drive);
     col*=1.-.49*exp(-dot(under*vec2(3.75,6.45),under*vec2(3.75,6.45))*1.55);
   }
   if(s==1 && abs(P.z-.718)<.002){
     // Board-local e4, projected with the wood grain, not the viewport.
     vec2 v=P.xy-vec2(-1.208,-1.47);
     vec2 sq=vec2(dot(v,vec2(.990901,.134590)),dot(v,vec2(-.134590,.990901)))-vec2(.073,-.073);
     float edge=max(abs(sq.x),abs(sq.y));
     float visible=(1.-smoothstep(.08,.38,distance(eye,vec3(-1.047,-2.114,1.081))))*(1.-smoothstep(0.,.4,stepPawn));
     float mark=.15*step(edge,.072)+.68*line(edge-.071,.001)+.8*(1.-smoothstep(.011,.012,length(sq)));
     col=mix(col,vec3(1.,.856,.46),mark*visible);
     vec2 d=P.xy-vec2(-1.0864,-1.822)+vec2(.0393,-.2893)*stepPawn;
     col*=1.-.6*exp(-dot(d,d)*179.);
   }
 }
 if(part!=3 && grip.w> -3. && grip.z>.1){
   vec3 deckLocal=P-vec3(-2.155,1.576,0.);
   vec3 tape=vec3((deckLocal.x+deckLocal.y)*.7071,(deckLocal.y-deckLocal.x)*.7071,P.z)-grip.xyz;
   // Falling shadow under the floating tape and into the slot.
   if(tape.z<.02 && tape.y>-.18){
     vec2 outside=max(abs(tape.xy)-vec2(.222,.125),vec2(0.));
     col*=1.-.59*exp(4.*min(0.,tape.z))*exp(-dot(outside,outside)*89.);
   }
 }
 // Cool shadows, warm highlights, gradual shoulder for bright lamps.
 col=col*(.98+.077*smoothstep(.35,1.,col))+vec3(.013,.005,.033)*(1.-smoothstep(.06,.55,col));
 // Preserve relative lens depth in the fourth channel for the ink pass.
 if(s==10) col=col*.88+vec3(.248,.189,.115)*(.31+.69*ao);
 if(s==1 && P.z < -.02)col+=vec3(.23,.164,.079);
 if(s==1 && P.z>3.35)col+=vec3(.35,.235,.133);
 if(s==6)col+=vec3(.125,.179,.116)*ao;
 if(s==5 && P.z>1.2)col+=vec3(.096,.079,.063);
 if(s==11)col+=vec3(.13,.129,.15)*ao;
 if(s==12)col*=vec3(1.,.945,.94);
 if(P.z>3.54 && s==4 && base.g<.55)col=vec3(.97,.32,.28);
 outPixel=vec4(col,.55-.105*log2(gl_FragCoord.w));
}`

const paperVertex = `#version 300 es
precision highp float;
void main(){
 vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`

// Midnight Sketchbook. Contours use camera depth as well as pigment contrast.
// Work in paper coordinates so ink and pencil grain never flicker over time.
const paperFragment = `#version 300 es
precision highp float;
uniform highp sampler2D wash;
out vec4 outPixel;
float seed(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float luma(vec3 x){return dot(x,vec3(.29,.50,.21));}
float hatch(vec2 q,float pitch,float weight){
 float x=q.x+sin(q.y*.093+q.x*.061)*.46+sin(q.y*.04)*.35;
 float pressure=seed(floor(vec2(x/pitch+.5,q.y*.023)));
 float d=abs(fract(x/pitch+.5)-.5)*pitch;
 return (1.-smoothstep(.06,1.27,d-weight*.4))*(.35+.65*pressure);
}
void main(){
 vec2 size=vec2(textureSize(wash,0));
 vec2 uv=gl_FragCoord.xy/size;
 vec4 c=texture(wash,uv);
 if(c.a<.08){outPixel=vec4(.035,.031,.047,1.);return;}
 vec2 p=uv*vec2(1680.,1176.);
 float grit=seed(floor(p));
 float pencil=seed(floor(p*vec2(.445,.517)));
 vec2 delta=(1.03+.25*(pencil-.5))/vec2(1680.,1176.);
 vec4 a=texture(wash,uv+vec2(delta.x,0.)), b=texture(wash,uv-vec2(delta.x,0.));
 vec4 d=texture(wash,uv+vec2(0.,delta.y)), e=texture(wash,uv-vec2(0.,delta.y));
 vec4 dif=max(abs(a-b),abs(d-e));
 float edge=max(smoothstep(.011,.039,dif.a),smoothstep(.122,.36,luma(dif.rgb))*(1.-.75*smoothstep(.55,.79,luma(c.rgb))));
 float y=luma(c.rgb);
 float light=dot(c.rgb,vec3(.5,.4,.1));
 float tone=clamp(.05+.72*y+.29*light,0.,1.);
 float value=tone+.016*sin(34.*tone);
 vec3 ink=vec3(.136,.071,.213), cream=vec3(1.,.91,.735);
 vec3 violet=vec3(.54,.399,.628);
 vec3 col=mix(ink,violet,smoothstep(.015,.309,value));
 col=mix(col,vec3(.84,.683,.773),smoothstep(.26,.521,value));
 col=mix(col,cream,smoothstep(.48,.84,value));
 vec3 tint=c.rgb-y;
 col+=tint*vec3(.43,.32,.334);
 float coral=smoothstep(.13,.74,c.r-c.g)*smoothstep(.07,.46,c.r-c.b);
 col=mix(col,vec3(.995,.367,.32)*(.64+.46*value),coral*.77);
 col=mix(col,cream,smoothstep(.8,.98,tone)*.77);
 // A fine tooth in the stock, a diagonal nib, then a second pencil in shade.
 vec2 q=mat2(.807,.59,-.59,.807)*p;
 float shade=1.-smoothstep(.18,.67,tone);
 float stroke=hatch(q,6.6,shade)*shade;
 stroke+=hatch(vec2(-q.y,q.x),8.1,shade)*(1.-smoothstep(.13,.42,tone))*.75;
 float tooth=(grit-.5)*.078+(pencil-.5)*.038;
 col+=tooth;
 float lip=smoothstep(.39,.61,light)*(1.-smoothstep(.07,.22,c.b-c.g));
 col=mix(col,cream,.28*lip);
 col=mix(col,ink,clamp(.50*stroke,0.,.54));
 col=mix(col,ink,.91*edge*(.86+.14*grit));
 // Thin cream line on the lit side of a pen stroke.
 float glint=smoothstep(.14,.46,y-.5*luma(b.rgb+e.rgb));
 col=mix(col,cream,.49*glint*(1.-edge));
 // The cream binding of the cutaway meets the dark page.
 float rim=min(min(a.a,b.a),min(d.a,e.a));
 col=mix(col,cream,(1.-smoothstep(.0,.48,rim))*.82);
 if(rim<.08)col*=smoothstep(.07,.82,c.a);
 outPixel=vec4(col,1.);
}`

const sub = (a, b) => a.map((n, i) => n - b[i])
const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0)
const unit = (a) => a.map((n) => n / Math.hypot(...a))
const cross = ([x, y, z], [r, s, t]) => [y * t - z * s, z * r - x * t, x * s - y * r]
const add = (a, b, t) => a.map((n, i) => n + b[i] * t)
const here = (path) => new URL(path, import.meta.url)

export async function studio(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance'
  })
  if (!gl || !window.DecompressionStream) throw Error('WebGL2')
  function compile(vs, fs) {
    const program = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      gl.attachShader(program, sh)
      gl.deleteShader(sh)
    }
    gl.linkProgram(program)
    return program
  }
  const program = compile(vertex, fragment)
  const paper = compile(paperVertex, paperFragment)
  // Overlap driver compilation with loading the scene. No synchronous
  // compile-status round trip for each shader.
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const ready = async (program) => {
    while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      if (gl.isContextLost()) throw Error('WebGL context lost')
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  }
  const tex = new Image()
  tex.src = here('prints.webp')
  const [data, groups] = await Promise.all([
    fetch(here('loft.bin')).then(async (r) => {
      if (!r.ok) throw Error(r.status)
      return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    }),
    fetch(here('batches.json')).then((r) => r.json()),
    ready(program),
    ready(paper),
    tex.decode()
  ])
  const [vertices, indices] = new Uint32Array(data, 0, 2)
  if (vertices !== groups.count || groups.batches.at(-1)[0] + groups.batches.at(-1)[1] !== indices)
    throw Error('Room batch version')
  gl.useProgram(program)
  const scene = gl.createVertexArray(),
    hairs = gl.createVertexArray()
  gl.bindVertexArray(scene)
  function upload(target, bytes) {
    gl.bindBuffer(target, gl.createBuffer())
    gl.bufferData(target, bytes, gl.STATIC_DRAW)
  }
  upload(gl.ARRAY_BUFFER, new Uint8Array(data, 8, vertices * 24))
  upload(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(data, 8 + vertices * 24, indices))
  const U = gl.UNSIGNED_BYTE
  const attributes = [
    [3, gl.SHORT, false, 0],
    [3, gl.BYTE, true, 6],
    [1, U, false, 9],
    [2, gl.UNSIGNED_SHORT, true, 10],
    [4, U, false, 14],
    [4, U, false, 18]
  ]
  function configure(layout, stride, start, instanced) {
    for (const [i, [len, type, norm, offset]] of layout.entries()) {
      gl.vertexAttribPointer(i, len, type, norm, stride, start + offset)
      gl.enableVertexAttribArray(i)
      gl.vertexAttribDivisor(i, instanced ? 1 : 0)
    }
  }
  configure(attributes, 24, 0, false)
  // One template triangle per hair. Normals, colour and baked light come
  // straight from the first vertex, with no second copy of the scene.
  gl.bindVertexArray(hairs)
  configure([...attributes, [3, gl.SHORT, false, 24], [3, gl.SHORT, false, 48]], 72, groups.hair * 24, true)
  const furPass = gl.getUniformLocation(program, 'furPass')
  gl.bindVertexArray(scene)
  // One resolved colour texture. The lens depth is packed into alpha, so
  // drawing the ink takes one triangle and no CPU pixel reads.
  const type = gl.TEXTURE_2D
  const buffer = gl.createFramebuffer(), resolved = gl.createFramebuffer()
  const wash = gl.createTexture(), shades = gl.createRenderbuffer(), depthBuffer = gl.createRenderbuffer()
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES))
  const target = gl.FRAMEBUFFER, rb = gl.RENDERBUFFER
  let size = ''
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(type, wash)
  gl.texParameteri(type, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(type, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(type, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.useProgram(paper)
  gl.uniform1i(gl.getUniformLocation(paper, 'wash'), 1)
  gl.activeTexture(gl.TEXTURE0)
  function allocate(w, h) {
    if (size === w + 'x' + h) return
    gl.activeTexture(gl.TEXTURE1)
    gl.texImage2D(type, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindFramebuffer(target, resolved)
    gl.framebufferTexture2D(target, gl.COLOR_ATTACHMENT0, type, wash, 0)
    gl.bindFramebuffer(target, buffer)
    for (const [object, format, point] of [
      [shades, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [depthBuffer, gl.DEPTH_COMPONENT16, gl.DEPTH_ATTACHMENT]
    ]) {
      gl.bindRenderbuffer(rb, object)
      gl.renderbufferStorageMultisample(rb, samples, format, w, h)
      gl.framebufferRenderbuffer(target, point, rb, object)
    }
    if (gl.checkFramebufferStatus(target) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Room framebuffer')
    size = w + 'x' + h
  }
  gl.bindTexture(type, gl.createTexture())
  gl.texImage2D(type, 0, gl.RGBA, gl.RGBA, U, tex)
  gl.generateMipmap(type)
  gl.texParameteri(type, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const ext = gl.getExtension('EXT_texture_filter_anisotropic')
  if (ext) gl.texParameterf(type, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4)
  gl.enable(gl.DEPTH_TEST)
  const u = Object.fromEntries(
    'lens right up forward eye grip time power drive blink stepPawn'
      .split(' ')
      .map((k) => [k, gl.getUniformLocation(program, k)])
  )
  const counts = new Int32Array(groups.batches.length),
    offsets = new Int32Array(counts.length)
  const multi = gl.getExtension('WEBGL_multi_draw')
  return function paint(
    { eye, look, roll = 0, span, time = 0, stepPawn = 0, drive = 0, grip = [0, 0, 0, -4], power = 0, blink = 0 },
    scale = 1
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    // Include the optical zoom in the drawing buffer. Never shrink it mid-flight.
    const px = Math.min(Math.max(1, devicePixelRatio) * scale, Math.sqrt(4200000 / (w * h)))
    if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(h * px)) {
      canvas.width = Math.round(w * px)
      canvas.height = Math.round(h * px)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    allocate(canvas.width, canvas.height)
    gl.useProgram(program)
    gl.bindVertexArray(scene)
    gl.bindFramebuffer(target, buffer)
    gl.enable(gl.DEPTH_TEST)
    const forward = unit(sub(look, eye))
    const across = unit(cross(forward, [0, 0, 1]))
    const right = unit(add(across, cross(across, forward), Math.tan(roll)))
    const up = cross(right, forward)
    const f = span
    gl.uniform2f(u.lens, (f * h) / w, f)
    for (const [name, v] of Object.entries({ eye, right, up, forward })) gl.uniform3fv(u[name], v)
    gl.uniform4fv(u.grip, grip)
    for (const [name, v] of Object.entries({ time, power, drive, blink, stepPawn })) gl.uniform1f(u[name], v)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const wide = (f * h) / w,
      side = Math.hypot(wide, 1),
      top = Math.hypot(f, 1)
    let batches = 0,
      strands = 0,
      triangles = 0
    for (const [start, count, x, y, z, r, group] of groups.batches) {
      const dx = x - eye[0],
        dy = y - eye[1],
        dz = z - eye[2]
      const project = (axis) => dx * axis[0] + dy * axis[1] + dz * axis[2]
      const depth = project(forward)
      if (
        group !== -1 &&
        (depth + r < 0 ||
          Math.abs(project(right)) * wide > depth + r * side ||
          Math.abs(project(up)) * f > depth + r * top)
      )
        continue
      if (group === 1000) {
        // Use the full groom in close-up. At a sub-pixel width increase
        // density gradually with projected size, without swapping models.
        const area = (canvas.height * f) / Math.max(0.05, depth)
        strands = Math.ceil((count / 3) * Math.min(1, 0.27 + area / 600))
        continue
      }
      triangles += count / 3
      if (batches && offsets[batches - 1] + counts[batches - 1] * 4 === start * 4) counts[batches - 1] += count
      else {
        offsets[batches] = start * 4
        counts[batches++] = count
      }
    }
    if (multi) multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, offsets, 0, batches)
    else for (let i = 0; i < batches; i++) gl.drawElements(gl.TRIANGLES, counts[i], gl.UNSIGNED_INT, offsets[i])
    if (strands) {
      gl.bindVertexArray(hairs)
      gl.uniform1i(furPass, 1)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, strands)
      gl.uniform1i(furPass, 0)
      gl.bindVertexArray(scene)
    }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved)
    gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
    gl.bindFramebuffer(target, null)
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
    gl.useProgram(paper)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    paint.triangles = triangles + strands
    return (pos) => {
      const delta = sub(pos, eye)
      return [
        w * 0.5 + (h * 0.5 * f * dot(delta, right)) / dot(delta, forward),
        h * 0.5 - (h * 0.5 * f * dot(delta, up)) / dot(delta, forward)
      ]
    }
  }
}
