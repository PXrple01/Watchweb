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
   float curl=noise(xy*vec2(2.,9.));
   albedo*=.94+.08*curl;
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
 }
 if(s==6){
   spec=.22;gloss=36.;
 }
 if(s==7||s==21){
   albedo*=.96;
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
    else col+=vec3(.048,.038,.071)*ao*.88;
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
   col+=vec3(.22,.15,.37)*(.3+.7*ao)*pow(abs(n.y),3.);
   col+=vec3(.81,.59,.38)*thread*(.48+.38*ao);
 }
 if(s==28) col=sheet(vec4(0,1453,229,392),st)*clamp(lit,vec3(.76,.7,.84),vec3(1.,.97,1.08));
 if(s==29) col=sheet(vec4(239,1453,270,392),st)*clamp(lit,vec3(.76,.7,.84),vec3(1.,.97,1.08));
 if(s==14){
   vec2 q=vec2((P.x+2.155+P.y-1.576)*.707107+.069,1.214-P.z)/vec2(1.067,.839)+.5;
   col=sheet(vec4(1208,0,832,664),q);
   col=mix(col,vec3(.44,.8,.99),.06);
   col*=1.-.039*sin(q.y*409.)*(1.-smoothstep(.002,.01,fwidth(q.y)));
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
   if(s==10) {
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
     // Free e2 of its baked contact shadow as the e-pawn lifts.
     vec2 origin=sq+vec2(0.,.292);
     float vacated=smoothstep(.0,.24,stepPawn)*(1.-smoothstep(.061,.073,max(abs(origin.x),abs(origin.y))));
     col=mix(col,albedo*vec3(.421,.342,.342)*(.92+1.23*origin.y),vacated);
     vec2 d=origin-vec2(0.,.292*stepPawn);
     col*=1.-(.6-.26*sin(3.14159*stepPawn))*exp(-dot(d,d)*179.);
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
 // Assign the light and shadow planes before resolving the pixel palette.
 bool wall=s==5 && (P.y>2.82 || P.x< -3.32);
 if(wall){
   float facing=step(.7,abs(n.x));
   float shadow=.15*(1.-ao)+.045*(1.-facing);
   col=vec3(.602,.244,.72)-shadow+vec3(.095,.046,.075)*step(1.47,P.z);
 } else if(s==10) {
   col=col*vec3(.76,.64,.78)+vec3(.145,.044,.116)*ao;
 } else if(s==1){
   col=col*vec3(.91,.67,.95)+vec3(.033,.014,.1)*ao;
   if(P.z<-.01 || P.z>3.30) col=vec3(.24,.074,.42)*(.56+.42*ao+.43*n.z);
 } else if(s==11) {
   col=col*vec3(.81,.77,.94);
 } else if(s==12){
   col=col*vec3(.87,.75,.91)+vec3(.054,.01,.063);
 }
 // Isolate pools of amber light from the violet bounce on wood and linen.
 if(s==10 || s==12) {
   vec2 offsetCar=(P.xy-vec2(.94,-1.47))*vec2(.77,1.14);
   float pool=1.-smoothstep(.31,1.14,length(offsetCar));
   col+=vec3(.24,.182,.164)*pool*ao;
 }
 if(s==12){
   float poolFloor=1.-smoothstep(.2,.88,length(P.xy-vec2(.94,-1.47)));
   float meadow=smoothstep(.03,.094,albedo.g-albedo.r);
   col=mix(col,vec3(.281,.315,.465)*(.24+.78*ao)+.06*poolFloor,meadow);
   float asphalt=1.-smoothstep(.035,.06,max(abs(albedo.g-albedo.r),abs(albedo.b-albedo.r)));
   col=mix(col,vec3(.226,.184,.333)*(.48+.62*ao)+poolFloor*vec3(.175,.133,.145),asphalt);
   vec2 under=P.xy-vec2(1.134+drive,-1.313+.058*drive);
   col*=1.-.49*exp(-dot(under*vec2(3.75,6.45),under*vec2(3.75,6.45))*1.55);
 }
 if(s==6){
   float side=clamp(dot(n,vec3(.6,-.62,.65)),0.,1.);
   col=vec3(.068,.086,.173)+vec3(.159,.376,.311)*(.21+.46*side+albedo.g)*ao;
 }
 if(s==7 || s==21){
   col=vec3(.049,.028,.107)+.42*col+vec3(.125,.059,.213)*smoothstep(.0,.9,n.z);
 }
 if(part==5 && s==4) col=vec3(1.,.964,.419);
 if(s==9 && base.r>.83) col=vec3(.44,.278,.462)+col*.72;
 if(s==9 && base.r<.25) col+=vec3(.032,.026,.087);
 if(s==8 && part==2 && base.r>.73) col+=vec3(.356,.037,.021)*ao;
 if(s==4 && P.z>3.54) {
   float litSide=step(.5,n.x);
   float top=step(4.09,P.z);
   col=base.g<.55 ? vec3(1.,.32+.228*top,.15) : vec3(1.,.744+.22*top,.516+.212*top);
   col=mix(vec3(.67,.179,.256),col,litSide);
 }
 if(s==4 && P.x>2.54 && P.z>2.56) {
   float heart=1.-smoothstep(.095,.29,abs(P.z-2.861)+.21*rim);
   col=vec3(1.,.53,.129)+vec3(.0,.4,.36)*heart;
 }
 if(wall){
   vec3 bulb=P-vec3(2.82,2.81,2.78);
   vec3 cap=P-vec3(-3.33,-2.085,2.34);
   col+=vec3(.21,.105,-.121)*(1.-smoothstep(.16,.88,min(length(bulb),length(cap))));
 }
 outPixel=vec4(col,.55-.105*log2(gl_FragCoord.w));
}`

const pixelVertex = `#version 300 es
precision highp float;
void main(){
 vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`

// The pixel grid is the final spatial sample. Resolve coverage BEFORE picking
// a palette entry so diagonal edges stay solid at every camera distance.
const pixelFragment = `#version 300 es
precision highp float;
uniform highp sampler2D wash;
out vec4 outPixel;
float luma(vec3 x){return dot(x,vec3(.3,.5,.2));}
vec3 swatch(int code) {
 return vec3(code>>16,(code>>8)&255,code&255)/255.;
}
// Colour ramps share their darks. Above the midtones the hue changes with
// the reflected light, rather than adding white to every material.
vec3 ramp(vec3 c, float y) {
 float hot=c.r-c.b, cool=c.b-c.r;
 float red=c.r-c.g;
 int i=int(clamp(floor(11.*pow(y,.78)),0.,10.));
 const int berry[11]=int[11](0x170c2a,0x2a103f,0x441858,0x622572,0x80358c,0xa049aa,0xb85bcc,0xd975d6,0xed9adb,0xffbadd,0xffe6ef);
 const int iris[11]=int[11](0x110b28,0x23113e,0x391963,0x4c2586,0x6534ad,0x864ed1,0xa96ae9,0xc389ff,0xdca9ff,0xf5c5fc,0xffedff);
 const int blue[11]=int[11](0x100b27,0x20183e,0x32265c,0x45377f,0x5a4cac,0x7164d1,0x878dec,0x98b7ff,0xb0dcff,0xd1edff,0xf2ffff);
 const int rose[11]=int[11](0x180b2a,0x321139,0x501746,0x702258,0x923162,0xb24870,0xd5627b,0xf18687,0xffab97,0xffcbab,0xffeacf);
 const int gold[11]=int[11](0x200d2d,0x391235,0x5a1b40,0x892449,0xb53346,0xe95241,0xff7c4c,0xffa45a,0xffc867,0xffe598,0xfff8cf);
 const int pale[11]=int[11](0x140b26,0x291238,0x431949,0x66265e,0x883b74,0xa64c83,0xc5679a,0xe68caa,0xffb498,0xffdcaf,0xfff1cf);
 const int teal[11]=int[11](0x110b28,0x21143f,0x2d2559,0x3e4073,0x3e5984,0x43788c,0x5494a2,0x73c6bb,0x95ead2,0xc0ffe4,0xeaffef);
 if(c.g>c.r+.033 && c.g>c.b*.77) return swatch(teal[i]);
 if(hot>.26 && red>.22) return swatch(gold[min(10,i+1)]);
 if(hot>.12 && c.g>c.b+.055) return swatch(gold[i]);
 if(hot>.06 || (red>.17 && hot>-.032)) return swatch(rose[i]);

 if(cool>.12 && c.g>c.r-.045) return swatch(blue[i]);
 if(cool>.139) return swatch(iris[i]);
 if(red>.055 || cool>.042) return swatch(berry[i]);
 return swatch(pale[i]);
}
void main() {
 ivec2 at=ivec2(gl_FragCoord.xy), hi=textureSize(wash,0)-1;
 vec4 c=texelFetch(wash,at,0);
 vec4 a=texelFetch(wash,min(at+ivec2(1,0),hi),0);
 vec4 b=texelFetch(wash,max(at-ivec2(1,0),ivec2(0)),0);
 vec4 d=texelFetch(wash,min(at+ivec2(0,1),hi),0);
 vec4 e=texelFetch(wash,max(at-ivec2(0,1),ivec2(0)),0);
 float farthest=max(max(a.a,b.a),max(d.a,e.a));
 float nearest=min(min(a.a,b.a),min(d.a,e.a));
 vec3 ink=swatch(0x160727);
 if(c.a<.08){
   outPixel=vec4(farthest>.42?ink:swatch(0x7631b6),1.);
   return;
 }
 float y=luma(c.rgb);
 vec3 col=ramp(c.rgb,y);
 float high=max(max(luma(a.rgb),luma(b.rgb)),max(luma(d.rgb),luma(e.rgb)));
 // A one-sided line on the occluded side keeps thin props legible.
 float stepZ=c.a-nearest;
 if((nearest<.09 && y<.26) || (c.a<.56 && farthest>.89 && y<.25)) col=ink;
 else if(nearest>.045 && stepZ>.018 && y<.65 && (farthest<.905 || stepZ<.12)) col=ink;
 else if(nearest>.045 && stepZ>.010 && y<.53 && (farthest<.905 || stepZ<.12)) col=swatch(0x290d3e);
 else if(high-y>.238 && y<.32) col=swatch(0x1d0a31);
 outPixel=vec4(col,1.);
}`

const sub = (a, b) => a.map((n, i) => n - b[i])
const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0)
const unit = (a) => a.map((n) => n / Math.hypot(...a))
const cross = ([x, y, z], [r, s, t]) => [y * t - z * s, z * r - x * t, x * s - y * r]
const add = (a, b, t) => a.map((n, i) => n + b[i] * t)
const revision = new URL(import.meta.url).search
const here = (path) => new URL(path + revision, import.meta.url)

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
  const pixels = compile(pixelVertex, pixelFragment)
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
    ready(pixels),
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
  // One resolved colour texture. Lens depth in alpha lets the palette
  // shader outline overlapping objects without any CPU pixel reads.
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
  gl.useProgram(pixels)
  gl.uniform1i(gl.getUniformLocation(pixels, 'wash'), 1)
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
      // Keep posters, speakers and the tape label separate even at grazing angles.
      [depthBuffer, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]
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
    { eye, look, roll = 0, span, time = 0, stepPawn = 0, drive = 0, grip = [0, 0, 0, -4], power = 0, blink = 0 }
  ) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    // A fixed physical grid keeps the same sprites at every zoom and DPR.
    if (canvas.width !== 640 || canvas.height !== 448) {
      canvas.width = 640
      canvas.height = 448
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
    gl.useProgram(pixels)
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
