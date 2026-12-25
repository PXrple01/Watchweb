import { studyPrint } from './prints.js'
import { libraryPrint } from './pages.js'
import { decoration } from './decoration.js'

export const vertex = action => `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float kind;
layout(location=3) in float part;
uniform highp int item;
#define chest (item==0)
#define compass (item==2)
#define hat (item==3)
#define ramen (item==4)
#define headband (item==5)
uniform vec3 phase;
// The object as a figure of a pop-up book: how far it lies, its turn, its depth, its colours
uniform vec4 figure;
uniform float border;
// How far you have turned it on its stand
uniform float turn;
uniform float space;
out vec3 pos,N,v;
flat out float finish;
mat2 rotate(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
void spin(inout vec2 p,inout vec2 n,float angle){
  mat2 m=rotate(angle);
  p=m*p;
  n=m*n;
}
void hinge(inout vec2 p,inout vec2 n,vec2 pivot,float angle){
  p-=pivot;
  spin(p,n,angle);
  p+=pivot;
}
void main(){
  float t=phase.x, a=phase.y, b=phase.z;
  float sway=sin(1.57*t);
  float idle=1.-a;
  finish=kind;
  pos=v=point; N=normal;
  if(item>=6){
    ${action || ''}
  }else if(compass){
    if(part==1.){
      mat2 wind=rotate(-.47+.32*sin(t*2.26)+b*5.96);
      pos.xy=wind*pos.xy;
      N.xy=wind*N.xy;
    }
    if(part>0.||kind==8.){
      mat2 face=rotate(b*3.141593);
      pos.yz=face*pos.yz;
      N.yz=face*N.yz;
    }
    mat2 tilt=rotate(.354*idle);
    pos.yz=tilt*pos.yz;
    N.yz=tilt*N.yz;
    mat2 yaw=rotate(idle*(.383+.16*sway));
    pos.xz=yaw*pos.xz;
    N.xz=yaw*N.xz;
    mat2 turn=rotate((-.43+.075*cos(1.7*t))*idle);
    pos.xy=turn*pos.xy;
    N.xy=turn*N.xy;
    pos.xy-=vec2(.079*idle,.165-.028*sway*idle);
    pos*=.948;
  }else if(hat){
    mat2 tilt=rotate(.484+.083*sway-b*(2.055+.083*sway));
    pos.yz=tilt*pos.yz;
    N.yz=tilt*N.yz;
    mat2 rock=rotate(-.356*idle+.1*idle*sin(2.23*t)+.21*sin(3.14159*b));
    pos.xy=rock*pos.xy;
    N.xy=rock*N.xy;
    pos.y-=.107*idle+.042*idle*sway;
  }else if(headband){
    if(part>0.){
      float f=pow(clamp((-pos.y-.2)*1.3,0.,1.),1.33);
      pos.x+=.26*f*sin(t*2.8+pos.y*6.)*idle;
      pos.z+=.08*f*sin(t*3.+pos.y*5.+part*2.)*idle;
      pos.y+=f*.18;
    }
    mat2 spin=rotate(b*3.141593-(.333+.136*sway)*idle);
    pos.xz=spin*pos.xz;
    N.xz=spin*N.xz;
    mat2 pitch=rotate(.264*idle);
    pos.yz=pitch*pos.yz;
    N.yz=pitch*N.yz;
    mat2 wave=rotate((.318+.04*sway)*idle);
    pos.xy=wave*pos.xy;
    N.xy=wave*N.xy;
    pos.y+=.21+.034*idle*cos(2.13*t);
    pos*=1.025;
  }else if(ramen){
    vec3 pickup=vec3(.058*idle,.101+.46*b,.186*idle);
    if(part==1.){
      mat2 flip=rotate(-1.237-b*1.90459);
      pos.yz=flip*pos.yz;
      N.yz=flip*N.yz;
      pos*=1.+.45*b;
      pos+=pickup;
    }else if(part>1.){
      float side=part==2.?1.:-1.;
      mat2 lift=rotate(1.034-.765*b+.142*side*idle);
      pos.x*=1.-.33*b;
      pos.xy=lift*pos.xy;
      N.xy=lift*N.xy;
      pos+=pickup+vec3(.23+.085*b,.048*idle+.112*side-.054*b,-.057);
    }else{
      pos.y-=.04*b;
      mat2 tray=rotate(.048*idle*sway);
      pos.xz=tray*pos.xz;
      N.xz=tray*N.xz;
    }
    mat2 tilt=rotate(.51*idle+.199*a);
    pos.yz=tilt*pos.yz;
    N.yz=tilt*N.yz;
    pos.y+=.032*idle*sway-.047;
    pos*=1.02;
  }else if(chest){
    if(part==1.){
      // Rotate the lid about the long back hinge.
      mat2 hinge=rotate(-1.775*b);
      pos.z+=.433;
      pos.yz=hinge*pos.yz;
      pos.z-=.433;
      N.yz=hinge*N.yz;
    }
    if(part==2.) pos.y-=.245*(1.-b);
    mat2 yaw=rotate(-(.49+.105*sway)*idle);
    pos.xz=yaw*pos.xz;
    N.xz=yaw*N.xz;
    mat2 pitch=rotate((.32+.035*cos(1.78*t))*idle+.15*a);
    pos.yz=pitch*pos.yz;
    N.yz=pitch*N.yz;
    mat2 roll=rotate(idle*(.073+.024*sway));
    pos.xy=roll*pos.xy;
    N.xy=roll*N.xy;
    pos.y+=.078+.039*idle*sin(2.26*t)-.195*b;
    pos*=1.025+.075*a;
  } else {
    if(part==0.){
      mat2 roll=rotate(-3.14*b);
      pos.yz=roll*pos.yz;
      N.yz=roll*N.yz;
    }
    if(part==1.) pos.y=min(0.,(pos.y-b)*1.133);
    if(part==2.) pos.y-=b*1.133+.04;
    if(part==1.||part==2.) pos.z-=.332;
    float turnAngle=.773+.042*sway;
    if(part==3.){
      pos.xy=rotate(-turnAngle*idle+.14*sin(t*2.35)*idle+.14*sin(b*6.283)*(1.-b))*pos.xy;
      pos.x+=.792;
    }
    mat2 yaw=rotate((.51+.105*cos(t*1.43))*idle);
    pos.xz=yaw*pos.xz;
    N.xz=yaw*N.xz;
    mat2 pitch=rotate(-.146*idle);
    pos.yz=pitch*pos.yz;
    N.yz=pitch*N.yz;
    mat2 turn=rotate(turnAngle*idle);
    pos.xy=turn*pos.xy;
    N.xy=turn*N.xy;
    pos.y+=.433*b+.04*idle*sin(2.16*t)-.039*idle;
    pos.x-=.056*idle;
    pos*=1.125-.164*a-.05*sin(a*3.14159);
  }
  if(turn!=0.){
    mat2 around=rotate(turn);
    pos.xz=around*pos.xz;
    N.xz=around*N.xz;
  }
  // Light and colours stay those of the finished object, only its shape is flat at first.
  vec3 p=pos;
  if(figure.w<1.){
    p.xy+=normalize(N.xy+.0001)*border;
    p.z=p.z*figure.z-border*.6;
    p.xz=rotate(figure.y)*p.xz;
    p.y+=.95;
    p.yz=rotate(-figure.x)*p.yz;
    p.y-=.95;
  }
  gl_Position=vec4(p.xy/space,-.49*p.z,1.-.121*p.z);
}`

export const fragment = `#version 300 es
precision highp float;
uniform highp int item;
#define chest (item==0)
#define compass (item==2)
#define hat (item==3)
#define ramen (item==4)
#define headband (item==5)
uniform vec3 phase;
uniform vec4 figure;
uniform float border;
// The figures from the capsule machine: 1 is only printed in black, 2 is made of gold.
uniform float edition;
uniform sampler2D ink;
uniform vec4 faceA,faceB;
in vec3 pos,N,v;
flat in float finish;
out vec4 color;
void main(){
  // Lying paper gets less light than paper that stands in front of you.
  float lit=.6+.4*cos(figure.x);
  if(border>0.){
    color=vec4(vec3(1.,.965,.894)*lit,1.);
    return;
  }
  vec3 n=normalize(N);
  vec3 view=normalize(vec3(0.,0.,8.26)-pos);
  // Both sides of a surface are lit. The triangle itself knows which one is seen.
  vec3 facing=cross(dFdx(pos),dFdy(pos));
  float outside=dot(n,view);
  if(dot(n,facing)<0.)n=-n;
  vec3 r=reflect(-view,n);
  float sun=dot(n,normalize(vec3(-.72,.92,.6)));
  float light=smoothstep(-.44,.75,sun);
  float rim=1.-abs(n.z);
  float wave=.5+.5*cos(r.y*7.+3.*r.x+9.*pos.x-6.*pos.y);
  float shine=smoothstep(.86,.95,wave);
  float spec=pow(max(0.,dot(r,normalize(vec3(-.32,.72,.56)))),7.);
  float key=.51*light+.28*wave+.19*rim;
  vec3 c=vec3(.085,.044,.08);
  if(finish==1.){
    c=mix(vec3(.48,.16,.054),vec3(1.,.616,.124),smoothstep(.03,.46,key));
    c+=vec3(.22,.38,.32)*smoothstep(.47,.86,key)+vec3(.15,.16,.49)*(shine*light+spec);
    c+=.28*pow(rim,5.);
  }else if(finish==2.){
    // Grain follows the planks across the vault.
    float ring=v.y*76.-v.z*49.+1.68*sin(6.*v.x+sin(9.*v.y));
    float grain=.041*cos(ring)-.083*smoothstep(.8,1.,sin(1.77*ring));
    c=mix(vec3(.24,.065,.09),vec3(.815,.282,.088),light)+grain+vec3(.118,.07,.057)*spec;
    c*=.93+.07*cos(33.*v.y);
  }else if(finish==3.){
    c=mix(vec3(.47,.042,.105),vec3(1.,.24,.083),light);
    c+=vec3(.081,.28,.14)*(spec+.33*shine);
  }else if(finish==4.){
    c=vec3(.052,.026,.067)+vec3(.12,.153,.206)*(key+.64*shine+.65*spec);
  }else if(finish==5.){
    c=vec3(1.,.841,.57)*(.84+.19*light);
  }else if(finish==6.||finish==7.){
    c=(finish==6.?vec3(.038,.706,.72):vec3(.986,.062,.28))*(.45+key);
    c+=vec3(.43,.64,.59)*smoothstep(.6,.9,key);
  }else if(finish==10.){
    float angle=atan(v.x,v.z), d=length(v.xz);
    float strand=clamp(v.y,0.,1.)+min(.46,d)-max(.0,d-.461);
    float fiber=sin(59.*angle+sin(strand*131.));
    float line=smoothstep(.78,.93,sin(176.*strand+fiber*.55));
    c=mix(vec3(.615,.24,.055),vec3(1.,.823,.313),light);
    c+=.079*fiber-.135*line+.091*rim;
  }else if(finish==11.){
    c=mix(vec3(.61,.4,.405),vec3(1.,.982,.87),light)+.075*spec;
  }else if(finish==12.){
    c=vec3(.123,.15,.23)+(.754*key+spec+.251*shine);
  }else if(finish==13.){
    c=vec3(.052,.031,.091)+vec3(.105,.185,.347)*(.34+.68*light+.19*wave);
  }else if(finish==14.){
    c=vec3(.82,.267,.047)+.117*wave;
  }else if(finish==15.){
    c=vec3(.178,.384,.055)+vec3(.246,.415,.12)*light;
  }else if(finish==16.){
    c=vec3(.944,.337,.016)+vec3(.14,.37,.09)*light;
  }else if(finish==17.){
    c=vec3(.75,.151,.277)+.32*light;
  }else if(finish==18.){
    // Dyed leather, with a bright edge and a long soft highlight.
    c=mix(vec3(.26,.008,.051),vec3(.959,.038,.071),light);
    c+=vec3(.38,.17,.13)*pow(shine,2.)*light+.6*spec+vec3(.39,.15,.11)*rim*rim;
  }else if(finish==19.){
    c=mix(vec3(.11,.031,.048),vec3(.492,.179,.078),light)+.121*spec+.066*rim+.044*shine;
  }else if(finish==20.){
    c=mix(vec3(.16,.244,.391),vec3(.798,.931,1.),smoothstep(.19,.62,key));
    c+=.42*shine+.5*spec+.09*rim;
  }else if(finish==21.){
    c=vec3(.095,.68,.94)+vec3(.87,.41,.13)*(.53+.47*sin(4.*phase.x+v.x*6.));
  }else if(finish>=22.&&finish<=24.){
    // Enamel in cobalt, violet and magenta
    vec3 deep=finish==22.?vec3(.016,.045,.29):finish==23.?vec3(.13,.024,.3):vec3(.44,.008,.235);
    vec3 full=finish==22.?vec3(.095,.315,.985):finish==23.?vec3(.47,.17,.9):vec3(1.,.16,.56);
    c=mix(deep,full,light)+(.24*shine*light+.62*spec)*vec3(.7,.85,1.)+.3*full*rim*rim;
  }else if(finish==25.){
    // Hot iron. It glows by itself.
    float heat=.5+.5*sin(2.6*phase.x+6.*v.x+4.*v.y);
    c=mix(vec3(.96,.2,.02),vec3(1.,.79,.2),.55*light+.3*heat+.2*wave)+.35*spec;
  }else if(finish==26.){
    // Courses of cut stone around a tower
    float course=v.y*9.6, row=floor(course);
    float block=atan(v.x,v.z)*3.183+.5*mod(row,2.);
    float joint=max(smoothstep(.86,.93,fract(course)),smoothstep(.93,.965,fract(block)));
    float tone=fract(sin(row*12.9+floor(block)*78.2)*43.7);
    c=mix(vec3(.3,.21,.42),vec3(.97,.9,.93),light)*(.88+.15*tone)*(1.-.42*joint)+.05*spec;
  }else if(finish==27.){
    // Dark glass with the reflection of a window
    float s=pos.x*.8+pos.y*1.25+1.1*r.x;
    float band=smoothstep(.1,.12,s)*smoothstep(.36,.34,s)+smoothstep(.42,.44,s)*smoothstep(.5,.48,s);
    c=vec3(.028,.034,.085)+vec3(.05,.09,.17)*light+vec3(.2,.44,.62)*band+.5*spec;
  }else if(finish==28.){
    // A glass globe. From the front only its edge and two reflections are seen.
    if(outside>0.){
      float a=atan(n.y,n.x), d=length(n.xy);
      bool glint=d>.66&&d<.8&&a>1.95&&a<2.75 || d>.66&&d<.8&&a>1.7&&a<1.82 || d>.7&&d<.79&&a>-1.15&&a<-.62;
      if(d<.95&&!glint)discard;
      c=glint?vec3(1.):vec3(.72,.82,1.);
    }else c=mix(vec3(.07,.03,.17),vec3(.33,.16,.6),light)+.25*rim*rim;
  }else if((finish==8.||finish==9.) && item>=2){
    bool printFace=finish==9.;
    vec2 uv=vec2(0.);
    if(item>=6){
      vec4 mapping=printFace?faceB:faceA;
      uv=(v.xy-mapping.xy)/mapping.zw;
    }
    if(compass)uv=vec2(v.x,printFace?-v.y:v.y)/1.22;
    if(hat)uv=v.xz/.802;
    if(ramen){
      if(printFace||length(v.xz)<.5)uv=vec2(v.x,printFace?-v.y:v.y)/.622;
      else uv=vec2(fract(atan(v.x,v.z)*3.8197)-.5,(v.y+.141)/.134);
    }
    if(headband)uv=vec2((printFace?-v.x:v.x)/1.235,v.y/.453);
    uv=clamp(vec2(.5+uv.x,.5-uv.y),.002,.998);
    c=texture(ink,vec2(uv.x,.5*uv.y+(printFace?.5:0.))).rgb;
    if(item>=6 && !printFace)c*=.827+.218*light+.071*spec;
    if(headband)c*=.74+.28*light+.31*wave;
    if(ramen && length(v.xz)>.5){
      vec2 m=uv-.5;
      float w=max(abs(m.x),abs(m.y));
      bool band=w>.38 || (w<.24 && w>.095 && (m.y<.0 || m.x<.11));
      c=(band?vec3(.795,.074,.048):vec3(1.,.972,.88))*(.62+.4*light);
    }
  }else if(finish==8.){
    vec2 uv=chest?vec2(v.x/.409+.5,.5-(v.y+.21)/.409):vec2(v.x/.94+.5,.5-atan(v.y,v.z)/1.07);
    vec3 art=texture(ink,vec2(uv.x,.5*clamp(uv.y,.001,.999))).rgb;
    // Red sealing crest appears on the other side of the spool.
    if(!chest && v.z<0.){
      float a=atan(-v.y,-v.z);
      vec2 mark=vec2(.5+v.x/.94,.5-a/1.06);
      vec3 pigment=texture(ink,vec2(mark.x,.5*clamp(mark.y,.001,.999))).rgb;
      art=mix(vec3(.78,.117,.05),vec3(1.,.945,.794),pigment.r);
    }
    float lit=chest?.881+.22*light:.66+.38*light;
    c=art*lit+.069*spec;
  }else if(finish==9.){
    vec2 uv=chest?vec2(.5+v.x/1.29,.5-v.z/.758):vec2(.5+v.x/1.31,clamp(1.-v.y/.71,0.,1.));
    c=texture(ink,vec2(uv.x,.5+.5*uv.y)).rgb;
    if(!chest)c*=.69+.33*smoothstep(-.02,.16,.429-pos.y);
  }
  if(edition==2.){
    // What was dark stays dark, so everything on it can still be read.
    float tone=dot(c,vec3(.34,.5,.16));
    c=mix(vec3(.27,.1,.015),vec3(1.,.69,.17),smoothstep(.04,.8,.5*key+.62*tone));
    c+=vec3(.24,.3,.28)*smoothstep(.55,1.,key)*smoothstep(.1,.4,tone)+vec3(.42,.36,.16)*(shine*light+spec);
  }
  if(figure.w<1.||edition==1.){
    // Before it gets its colours it is printed like a page of a manga: ink, dots and paper.
    // The colours rise from its foot.
    float tone=dot(c,vec3(.34,.5,.16));
    vec2 grid=mat2(.7071,.7071,-.7071,.7071)*pos.xy*23.;
    float spot=length(fract(grid)-.5), size=.86-1.02*tone, soft=max(.09,length(fwidth(grid))*.5);
    float inked=max(smoothstep(size+soft,size-soft,spot),smoothstep(.8,.93,rim));
    vec3 print=mix(vec3(1.,.965,.894),vec3(.1,.075,.125),inked)*lit;
    float level=edition==1.?-9.:mix(-1.25,1.25,figure.w);
    c=mix(print,c,smoothstep(level+.14,level-.14,pos.y));
  }
  color=vec4(c,1.);
}`

// Two faces in one texture. The top half wraps the cylinder or the enamel lock,
// the bottom half is printed inside the lid or on the exposed paper.
export function makePrint(key) {
  const chest=key==='onepiece'
  const page=document.createElement('canvas')
  page.width=page.height=1024
  // Drawn in ordinary memory. From the memory of the graphics card, Safari's engine
  // sometimes loses it on the way to the model, and the model keeps an old number.
  const ctx=page.getContext('2d',{willReadFrequently:true})
  const study=studyPrint(key,ctx) ?? libraryPrint(key,ctx)
  if(study)return study
  if(!chest && key!=='naruto')return decoration(key,ctx)
  const dark='#15152b', cream='#fff2ca'
  function fill(color,x,y,w,h){
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  function disk(x,y,r,color){
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }

  if(chest){
    fill(dark,0,0,1024,512)
    ctx.save()
    ctx.scale(2,1)
    ctx.translate(256,256)
    for (const sign of [-1,1]){
      ctx.save()
      ctx.rotate(sign*.755)
      fill(cream,-176,-16,352,32)
      for(const x of [-177,177])for(const y of [-18,18])disk(x,y,25,cream)
      ctx.restore()
    }
    disk(0,-29,146,dark)
    fill(dark,-94,56,188,100)
    disk(0,-29,124,cream)
    fill(cream,-70,66,140,68)
    for(const x of [-23,23])fill(dark,x-6,99,12,39)
    for(const x of [-52,52])disk(x,-27,38,dark)
    ctx.fillStyle=dark
    ctx.fill(new Path2D('M0 10L20 50H-20Z'))
    ctx.restore()
  } else {
    fill(cream,0,0,1024,512)
    for(const x of [30,953]){
      fill('#c44423',x,0,40,512)
      fill('#932524',x+17,0,6,512)
    }
    ctx.save()
    // Lacquered side pinstripes and short registration marks.
    for(const s of [-1,1]){
      fill(dark,512+420*s,0,12,512)
      for(let j=0;j<6;j++){
        fill('#783614',512+391*s,79+j*61,-s*(j%3===0?36:20),9)
      }
    }
    ctx.translate(515,257)
    ctx.scale(1.24,1.26)
    ctx.strokeStyle=dark
    ctx.lineWidth=32
    ctx.lineJoin='round'
    ctx.lineCap='round'
    ctx.stroke(new Path2D('M-110 114L-246 106L-134 -32C-57 -126 73 -158 144 -89C203 -32 169 105 53 130C-41 152 -126 110 -126 38C-126 -35 -38 -78 19 -46C77 -16 47 43 2 42L-35 8M116 -109Q143 -148 214 -150'))
    ctx.restore()
  }

  const width=chest?1024:730
  const border=chest?'#ffcd60':'#af291e'
  ctx.translate(512,512)
  ctx.scale(1024/width,1)
  fill(chest?'#242039':cream,-width/2,0,width,512)
  for(const s of [-1,1]){
    fill(border,s*width*.47-6,0,12,512)
    fill(border,s*width*.453-2,0,4,512)
    for(const y of [81,440]) {
      ctx.save()
      ctx.translate(s*width*.414,y)
      ctx.rotate(Math.PI/4)
      fill(border,-14,-14,28,28)
      ctx.restore()
    }
    fill(border,s*width*.31-width*.058,78,width*.116,6)
  }
  ctx.textAlign='center'
  ctx.font='700 91px "Barlow Condensed", sans-serif'
  ctx.fillStyle=border
  ctx.fillText(document.documentElement.lang==='en'?'E P I S O D E':'F O L G E',0,108,width*.455)
  return function(value) {
    fill(chest?'#242039':cream,-width*.406,128,width*.812,338)
    ctx.fillStyle=chest?'#fff5ce':dark
    ctx.font='700 440px "Barlow Condensed", sans-serif'
    ctx.fillText(String(value),0,451,width*.732)
    return page
  }
}
