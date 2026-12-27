// Centred local UV frames (x, y, width, height) for the illustration and the
// number. A reversed axis keeps a turned-over surface readable.
export const faces={
  twinblades: [[0,0,.98,.98],[0,0,-.98,.98]],
  waystone: [[0,0,1,1],[0,.065,.824,.902]],
  cartridge: [[0,.088,1.044,.806],[0,.06,.923,.765]],
  cleat: [[0,0,1,1],[-.029,0,.84,.59]],
  whistle: [[.274,.035,.832,.832],[.274,.035,.832,-.832]],
  pitch: [[0,0,1.2,.762],[0,0,1.112,.698]],
  piano: [[0,0,1,1],[0,.419,.895,.65]],
  moonrose: [[0,0,-.942,.942],[0,0,.942,.942]],
  purse: [[0,0,1,1],[0,0,.915,.915]],
  trophy: [[0,.36,.35,.35],[0,0,1.016,1.016]],
  tactics: [[0,-.045,1.464,1.004],[0,-.045,1.35,.938]],
  locker: [[0,.294,.56,.154],[0,.065,.804,.928]],
  portal: [[0,0,1.096,1.096],[0,0,1.116,1.116]],
  hourglass: [[0,0,1,1],[0,0,1.12,1.12]],
  mimic: [[0,0,1,1],[0,-.097,.882,.515]],
  gauntlet: [[0,0,1,1],[0,-.06,.865,.597]],
  furnace: [[0,0,1,1],[0,-.12,.91,.722]],
  buckler: [[0,0,1.1,1.1],[0,0,1.15,-1.15]],
  zangetsu: [[0,0,1,1],[0,.017,.986,-.388]],
  phone: [[0,.429,.616,-.616],[0,.435,.716,.53]],
  badge: [[0,-.115,1.08,1.08],[0,-.115,-1.07,1.07]],
  glove: [[0,-.589,.72,.284],[0,-.584,-.89,.38]],
  bell: [[0,0,1,1],[0,0,-1.174,1.174]],
  timer: [[0,0,1.162,1.162],[0,0,1.162,-1.162]],
  casebag: [[0,-.049,.468,.468],[0,.02,.959,.594]],
  book: [[.021,0,1.054,1.3],[.035,0,1.018,1.289]],
  tape: [[0,.08,1.39,.712],[0,.084,1.318,-.682]],
  watch: [[0,0,.914,.914],[0,0,1.086,1.086]],
  journal: [[.033,.035,.899,1.072],[.02,.296,.811,.642]],
  circle: [[0,0,.988,.988],[0,0,-1.076,1.076]],
  football: [[0,0,1,1],[0,0,1,1]],
  board: [[0,.16,1.53,.99],[0,.16,-1.53,.99]],
  padlock: [[0,-.28,1.1,.84],[0,-.38,1.048,-.6]],
  capsule: [[0,-.35,.5,.09],[0,0,1.17,.8]],
  herocard: [[0,0,.986,1.36],[0,0,-.986,1.36]],
  tower: [[0,0,1,1],[0,0,-1.145,1.08]],
  anvil: [[0,0,1.13,.77],[0,0,1.13,-.77]],
  helmet: [[0,0,1,1],[0,-.12,.8,.84]],
  headset: [[0,0,1,1],[0,0,1.3,.76]]
}

// Only the selected choreography is inserted in the vertex program. Part 0
// is the body, while other parts are animated about local axes before posing.
export const motion={
  twinblades:`
    if(part==0.){
      spin(pos.xz,N.xz,3.141593*b);
      pos.y+=.018*b;
    }else{
      float s=part==1.?1.:-1.;
      spin(pos.xy,N.xy,s*(-.768+.045*sway*idle+.65*b));
      pos.z+=mix(.258+s*.075,.069*s,b)+.452*sin(3.141593*b);
      pos.x+=s*.703*b;
      pos.y+=.033*s;
    }
    spin(pos.xz,N.xz,(-.271+.157*sway)*idle);
    spin(pos.yz,N.yz,.204*idle);
    spin(pos.xy,N.xy,(.09+.049*sway)*idle);
    pos.y+=.037*idle*sway;
    pos*=.94-.014*b;
  `,
  waystone:`
    if(part==1.||part==2.){
      float s=part==1.?1.:-1.;
      float fan=smoothstep(.04,.89,b);
      spin(pos.xz,N.xz,s*.98*fan);
      pos.x+=s*.619*fan;
      pos.y+=.056*idle*sway-.051*fan;
    }else if(part==3.){
      pos.xy*=.1+.94*smoothstep(.23,.99,b);
      spin(pos.xz,N.xz,1.57*(1.-b));
      pos.z+=.191*b;
    }
    spin(pos.yz,N.yz,.188*idle+.053);
    spin(pos.xz,N.xz,(-.253+.275*sway)*idle);
    pos*=.946;
  `,
  cartridge:`
    if(part==1.)hinge(pos.xz,N.xz,vec2(-.593,.145),1.515*b);
    spin(pos.xz,N.xz,(-.426+.177*sway)*idle+.158*b);
    spin(pos.xy,N.xy,(-.24+.064*sway)*idle);
    spin(pos.yz,N.yz,.172*idle);
    pos.x+=.103*b;
    pos.y+=.038*idle*sway;
    pos*=.947-.069*sin(3.141593*b);
  `,
  cleat:`
    if(part==1.)spin(pos.yz,N.yz,1.570796);
    spin(pos.yz,N.yz,.343*idle-1.570796*b);
    spin(pos.xz,N.xz,(-.31+.161*sway)*idle);
    spin(pos.xy,N.xy,(.463+.07*sway)*idle);
    pos.y+=.038*idle*sway;
    pos*=.985;
  `,
  whistle:`
    if(part==1.){
      hinge(pos.yz,N.yz,vec2(.035,0.),3.141593*b);
      pos.z+=.277+.369*sin(3.141593*b);
    }else if(part==2.){
      hinge(pos.xy,N.xy,vec2(.731,.464),.079*idle*sway);
    }
    spin(pos.xz,N.xz,(.33+.126*sway)*idle);
    spin(pos.xy,N.xy,(.309+.08*sway)*idle);
    spin(pos.yz,N.yz,.182*idle);
    pos.y+=.037*idle*sway;
    pos.x-=.051*b;
    pos*=.923+.057*b;
  `,
  pitch:`
    if(part==1.)spin(pos.yz,N.yz,1.570796);
    float tilt=mix(.69+.045*sway*idle,.321,b);
    if(part==2.){
      float lift=smoothstep(.03,.93,b);
      pos.z=mix(-.514,pos.z,lift);
      pos.y=pos.y*lift+.052+.28*lift;
      hinge(pos.yz,N.yz,vec2(.05,-.514),-.246*lift);
    }
    spin(pos.yz,N.yz,tilt);
    spin(pos.xz,N.xz,(-.202+.11*sway)*idle);
    pos.y+=.035*sway*idle-.165*b;
    pos*=.963;
  `,
  piano:`
    if(part==1.){
      pos.z=mix(.319,pos.z,b);
      pos.y=.117+(pos.y-.117)*b;
      hinge(pos.yz,N.yz,vec2(.117,.319),-.68*(1.-b));
    }
    if(part>1.){
      float note=pow(max(0.,cos(4.1*t-.351*part)),8.);
      hinge(pos.yz,N.yz,vec2(-.076,.37),.084*idle*note);
    }
    pos.z+=.127*idle;
    spin(pos.xz,N.xz,(-.573+.151*sway)*idle);
    spin(pos.yz,N.yz,.279*idle+.087);
    pos.y+=.031*sway*idle;
    pos*=.839+.204*b;
  `,
  moonrose:`
    if(part==15.){
      float show=smoothstep(.15,.83,b);
      pos.xy*=.503+.497*show;
      spin(pos.xz,N.xz,3.141593*(1.-show));
      pos.z+=mix(.277,-.016,show)+.326*sin(3.141593*show);
    }else if(part>0.){
      float layer=step(8.,part);
      float i=mod(part-1.,7.);
      float open=smoothstep(.04+.231*layer,.713+.264*layer,b);
      float furl=(1.-open)*(1.77+.42*layer+.157*sin(t*1.93+i*.898)*idle);
      hinge(pos.yz,N.yz,vec2(.46,.036+.086*layer),furl);
      spin(pos.xy,N.xy,.897598*i+.438*layer+.237*open);
    }
    spin(pos.xy,N.xy,(.46+.21*sway)*idle+.887*sin(3.141593*b));
    spin(pos.xz,N.xz,(-.332+.172*sway)*idle);
    spin(pos.yz,N.yz,.053*idle);
    pos.y+=.039*sway*idle;
    pos*=.946;
  `,
  purse:`
    float open=smoothstep(.07,.89,b);
    if(part==1.){
      spin(pos.xz,N.xz,3.141593*(1.-open));
      pos.y+=1.063*open;
      pos.z+=.058*open;
    }else{
      pos.xz*=1.+.232*open*smoothstep(-.13,.345,pos.y);
      pos.y-=.151*open*smoothstep(.21,.596,pos.y);
    }
    pos.y-=.479*open;
    spin(pos.xz,N.xz,(.371+.21*sway)*idle);
    spin(pos.yz,N.yz,.189*idle);
    spin(pos.xy,N.xy,(-.155+.06*sway)*idle);
    pos.y+=.038*sway*idle;
    pos*=1.067-.215*open;
  `,
  trophy:`
    if(part==1.)spin(pos.yz,N.yz,-1.570796);
    if(part==2.){
      float loose=max(0.,.685-pos.y);
      pos.x+=loose*.041*sin(3.43*t+pos.y*7.)*idle;
      pos.z+=loose*.056*sin(3.21*t+pos.y*5.)*idle;
    }
    spin(pos.xz,N.xz,(-.31+.216*sway)*idle);
    spin(pos.yz,N.yz,(.159+.052*cos(t*1.25))*(1.-b)+1.570796*b);
    spin(pos.xy,N.xy,(-.139+.054*sway)*idle);
    pos.y+=.04*idle*sway;
    pos*=.94+.033*b-.076*sin(3.141593*b);
  `,
  tactics:`
    if(part==1.)hinge(pos.yz,N.yz,vec2(.49,.108),-2.37*b);
    spin(pos.xz,N.xz,(-.36+.145*sway)*idle);
    spin(pos.xy,N.xy,(-.21+.047*sway)*idle);
    spin(pos.yz,N.yz,.14*idle);
    pos.y+=.04*idle*sway-.345*b;
    pos*=.94-.061*b;
  `,
  locker:`
    if(part==1.)hinge(pos.xz,N.xz,vec2(-.45,.232),1.71*b);
    spin(pos.xz,N.xz,(.39+.128*sway)*idle-.12*b);
    spin(pos.yz,N.yz,.114*idle);
    spin(pos.xy,N.xy,(.108+.045*sway)*idle);
    pos.y+=.037*idle*sway;
    pos.x+=.109*b;
    pos*=.97;
  `,
  portal:`
    if(part==1.||part==2.){
      float s=part==1.?1.:-1.;
      hinge(pos.xz,N.xz,vec2(s*.548,.118),-s*1.61*b);
    }
    if(part==3.)spin(pos.xy,N.xy,.42*sway*idle+b*2.0944);
    if(part==4.)spin(pos.xy,N.xy,-.16*sway*idle-b*.5236);
    spin(pos.xz,N.xz,(-.31+.193*sway)*idle);
    spin(pos.yz,N.yz,.108*idle);
    pos.y+=.04*idle*sway;
    pos*=.978;
  `,
  hourglass:`
    if(part==1.)pos.y*=1.-.98*smoothstep(0.,.78,a);
    if(part==2.)pos.xz*=.74+.23*sin(9.*t);
    if(part==3.)spin(pos.yz,N.yz,-1.570796);
    spin(pos.xy,N.xy,(-.349+.086*sway)*idle);
    spin(pos.xz,N.xz,.21*idle);
    spin(pos.yz,N.yz,-.095*idle+1.570796*b);
    pos.y+=.04*sway*idle;
    pos*=.985-.13*sin(3.141593*b);
  `,
  mimic:`
    if(part==1.)hinge(pos.yz,N.yz,vec2(0.,-.405),-1.03*b-.081*pow(abs(sway),8.)*idle);
    if(part==2.){
      float extend=smoothstep(.15,.96,b);
      pos.y=pos.y*(.3+.7*extend)+.19*extend;
      pos.z+=.407*extend;
    }
    spin(pos.xz,N.xz,(-.343+.13*sway)*idle);
    spin(pos.yz,N.yz,.262*idle);
    spin(pos.xy,N.xy,.075*sway*idle);
    pos.y+=.055*idle*abs(sway)-.173*b;
    pos*=1.039-.123*b;
  `,
  gauntlet:`
    if(part>0.&&part<9.){
      float digit=mod(part-1.,4.);
      float fold=1.-smoothstep(.046*digit,.778+.065*digit,b);
      if(part>4.)hinge(pos.yz,N.yz,vec2(.547,.095),1.326*fold);
      hinge(pos.yz,N.yz,vec2(.282,.097),1.836*fold);
      hinge(pos.xy,N.xy,vec2((digit-1.5)*.242,.282),(.16-.11*digit)*(1.-fold));
    }
    if(part==10.)pos.z-=.046*smoothstep(.26,.9,b);
    if(part==9.){
      pos.z+=.314*(1.-a);
      hinge(pos.xy,N.xy,vec2(-.542,-.25),-1.207+1.756*a);
    }
    spin(pos.xy,N.xy,(-.319+.063*sway)*idle);
    spin(pos.xz,N.xz,(-.66+.16*sway)*idle);
    spin(pos.yz,N.yz,.313*idle);
    pos.y+=.157*idle+.029*sway*idle;
    pos.x+=.071*b;
    pos*=.956;
  `,
  furnace:`
    if(part==1.){
      float lift=pos.y+.78*b;
      float curve=max(0.,lift-.273);
      pos.y=min(.273,lift)+.122*sin(min(1.57,curve*7.));
      pos.z-=.88*curve;
    }
    if(part==2.)hinge(pos.xy,N.xy,vec2(0.,.447),1.571*a);
    spin(pos.xz,N.xz,(.424+.111*sway)*idle);
    spin(pos.yz,N.yz,.208*idle);
    pos.y+=.027*sway*idle;
    pos*=.951;
  `,
  buckler:`
    if(part==1.)spin(pos.yz,N.yz,3.141593*b);
    spin(pos.xy,N.xy,(-.21+.132*sway)*idle+1.571*sin(b*3.141593));
    spin(pos.xz,N.xz,(-.539+.196*sway)*idle);
    spin(pos.yz,N.yz,.148*idle);
    pos.y+=.038*sway*idle;
  `,
  zangetsu:`
    if(part==1.){
      float f=clamp(-pos.y,0.,1.);
      pos.x+=idle*.127*f*sin(t*3.+pos.y*6.);
      pos.z+=idle*.12*f*cos(t*4.+pos.y*5.);
    }
    spin(pos.yz,N.yz,.39*idle+3.141593*b);
    spin(pos.xz,N.xz,(-.27+.11*sway)*idle);
    spin(pos.xy,N.xy,(.836+.069*sway)*idle);
    pos.xy+=vec2(.044,.014+idle*.056*sway);
    pos*=1.016-.222*a;
  `,
  phone:`
    if(part==1.)hinge(pos.yz,N.yz,vec2(0.,.123),3.141593*(1.-b)+.12*b);
    pos.y+=.427*(1.-b);
    spin(pos.xz,N.xz,(-.38+.193*sway)*idle);
    spin(pos.yz,N.yz,-.114*a+.229*idle);
    spin(pos.xy,N.xy,(-.392+.064*sway)*idle);
    pos.y+=.037*idle*sway;
    pos*=1.462-.47*a-.153*sin(b*3.14159);
  `,
  badge:`
    if(part==1.)hinge(pos.xz,N.xz,vec2(0.),idle*.67*sway);
    spin(pos.xz,N.xz,(.35+.19*sway)*idle+3.141593*b);
    spin(pos.yz,N.yz,.154*idle);
    spin(pos.xy,N.xy,(-.213+.083*cos(t*2.15))*idle);
    pos.y+=.035*sway*idle-.035;
  `,
  glove:`
    float jab=sin(3.141593*b);
    spin(pos.xz,N.xz,(.518+.11*sway)*idle+3.141593*b);
    spin(pos.xy,N.xy,(.359+.076*sway)*idle-.19*jab);
    spin(pos.yz,N.yz,-.112*idle+.224*jab);
    pos.y+=.047*idle*sin(2.84*t)+.081*b;
    pos.z+=.45*jab;
    pos*=1.03;
  `,
  bell:`
    if(part==1.){
      float strike=.136*sin(16.*b)*(1.-b);
      spin(pos.xz,N.xz,3.141593*b+strike);
      pos.y+=.068;
      pos.z+=.453*b+.596*sin(3.141593*b);
    }
    if(part==2.)hinge(pos.xy,N.xy,vec2(0.,-.619),.081*sway*idle+.219*sin(b*12.566)*(1.-b));
    spin(pos.yz,N.yz,(.199+.044*sway)*idle);
    spin(pos.xz,N.xz,-.452*idle);
    spin(pos.xy,N.xy,(.138+.059*sway)*idle);
    pos.x-=.034;
    pos*=.985;
  `,
  timer:`
    if(part==1.||part==2.){
      if(part==2.)spin(pos.xy,N.xy,-.95-2.327*t-.39*a);
      hinge(pos.yz,N.yz,vec2(0.,.079),3.141593*b);
      pos.z+=.59*sin(3.141593*b);
    }
    if(part==3.)pos.y-=.088*sin(3.141593*a);
    spin(pos.xy,N.xy,(-.31+.054*sway)*idle);
    spin(pos.xz,N.xz,(.352+.098*sway)*idle);
    pos.y-=.097-.039*sway*idle;
    pos.x-=.041*idle;
  `,
  casebag:`
    if(part==1.||part==2.)hinge(pos.yz,N.yz,vec2(-.54,0.),(part==1.?1.:-1.)*a*1.292);
    if(part==3.)pos.y+=.427*b;
    spin(pos.xz,N.xz,(-.456+.083*sway)*idle);
    spin(pos.yz,N.yz,.257*idle+.142*a);
    spin(pos.xy,N.xy,(-.044+.061*sway)*idle);
    pos.y+=.042*sway*idle+.038*b;
    pos*=1.-.097*a;
  `,
  book:`
    if(part==1.)hinge(pos.xz,N.xz,vec2(-.56,.124),1.745*b);
    spin(pos.xz,N.xz,(-.47+.151*sway)*idle-.039*a);
    spin(pos.yz,N.yz,.164*idle);
    spin(pos.xy,N.xy,(-.2+.034*sway)*idle);
    pos.x+=.151*b;
    pos.y+=.043*idle*sway;
    pos*=1.053-.079*b;
  `,
  tape:`
    if(part==1.||part==2.)hinge(pos.xy,N.xy,vec2(part==1.?-.341:.341,.082),-1.727*t-.21*a);
    spin(pos.yz,N.yz,.236*idle+3.141593*b);
    spin(pos.xz,N.xz,(-.169+.127*sway)*idle);
    spin(pos.xy,N.xy,(.362+.071*sway)*idle);
    pos.y+=.036*sway*idle;
  `,
  watch:`
    if(part==1.)hinge(pos.yz,N.yz,vec2(-.607,.076),1.821*b);
    if(part==2.)pos.x+=.087*idle*sin(t*2.+pos.y*2.)*abs(pos.y-.893);
    spin(pos.xy,N.xy,(.41+.093*sway)*idle);
    spin(pos.xz,N.xz,(-.46+.111*sway)*idle);
    spin(pos.yz,N.yz,.218*idle);
    pos.y-=.134*idle-.026*sway*idle;
    pos*=1.023-.138*a;
  `,
  journal:`
    if(part==1.)pos.y+=.866*b;
    if(part==2.)pos.y-=.219*a;
    spin(pos.xz,N.xz,(.377+.129*sway)*idle);
    spin(pos.yz,N.yz,.242*idle);
    spin(pos.xy,N.xy,(.213+.042*sway)*idle);
    pos.y+=.043*sway*idle-.321*b;
    pos*=1.042-.219*a;
  `,
  circle:`
    if(part==1.)spin(pos.xy,N.xy,.421*t+2.094*b);
    if(part==2.)spin(pos.xy,N.xy,-.86*t-2.094*b);
    if(part==3.){
      hinge(pos.xz,N.xz,vec2(0.,.072),-3.141593*b);
      pos.z+=.635*sin(3.141593*b)+.064;
    }
    spin(pos.xz,N.xz,(.309+.084*sway)*idle);
    spin(pos.yz,N.yz,(.417+.088*sway)*idle);
    pos.y+=.029*sway*idle;
  `,
  football:`
    if(part>=1.&&part<=5.){
      // The petals open one after the other.
      float q=clamp(b*1.5-.1*(part-1.),0.,1.), f=2.19911+1.256637*(part-1.);
      q=q*q*(3.-2.*q);
      spin(pos.xy,N.xy,-f);
      hinge(pos.xz,N.xz,vec2(.7,.43),-3.36*q);
      spin(pos.xy,N.xy,f);
    }
    if(part==6.){
      float q=smoothstep(.12,.85,b);
      pos.xy*=1.+.34*q;
      pos.z+=.56*q;
    }
    spin(pos.xz,N.xz,6.283185*fract(.055*t+.04)*idle);
    spin(pos.yz,N.yz,.42*idle);
    spin(pos.xy,N.xy,(-.32+.06*sway)*idle);
    pos.y+=.03*sway*idle+.06*b;
    pos*=1.-.24*a-.18*sin(3.141593*b);
  `,
  board:`
    spin(pos.xz,N.xz,(.47+.15*sway)*idle+3.141593*b);
    spin(pos.yz,N.yz,.17*idle);
    spin(pos.xy,N.xy,(-.2+.055*cos(1.9*t))*idle);
    pos.y+=.03+.025*sway*idle-.05*b+.07*sin(3.141593*b);
    pos*=.925+.015*b;
  `,
  padlock:`
    if(part>=1.&&part<=4.){
      // The wheels stop from left to right.
      float q=clamp(b*1.6-.17*(part-1.),0.,1.);
      q=1.-(1.-q)*(1.-q);
      hinge(pos.yz,N.yz,vec2(-.38,.12),-3.141593*(1.+2.*part)*q+.07*idle*sin(2.3*t+part*1.9));
    }
    if(part==5.){
      float q=smoothstep(.7,1.,b);
      pos.y+=.23*q;
      hinge(pos.xz,N.xz,vec2(-.41,0.),.72*q);
    }
    spin(pos.xz,N.xz,(-.46+.14*sway)*idle);
    spin(pos.yz,N.yz,.19*idle);
    spin(pos.xy,N.xy,(.17+.05*cos(1.7*t))*idle);
    pos.y+=.025*sway*idle+.055-.155*b;
    pos*=.9-.03*b;
  `,
  capsule:`
    float fall=smoothstep(.0,.5,b), pop=smoothstep(.46,.96,b);
    if(part==1.)hinge(pos.xy,N.xy,vec2(-.1,-.53),-6.283185*a+.12*idle*sway);
    if(part<2.){
      pos.y+=.27*fall;
      pos.z-=.5*fall;
      pos*=1.-.3*fall;
    }else{
      vec3 way=mix(vec3(0.,-.76,.28),vec3(0.,-.53,.62),fall);
      way.y-=.12*sin(3.141593*fall);
      float size=mix(.28,.86,fall);
      if(part==3.){
        // The lid stays behind the ticket, on its right.
        spin(pos.yz,N.yz,.5*pop);
        spin(pos.xy,N.xy,-.62*pop);
        way+=vec3(.52,.72,-.8)*pop;
      }
      if(part==4.){
        size=mix(.1,1.03,pop);
        way.y+=.4*pop;
      }else spin(pos.xy,N.xy,2.4*sin(3.141593*fall)*(1.-pop)*.4);
      pos=pos*size+way;
    }
    spin(pos.xz,N.xz,(-.36+.17*sway)*idle);
    spin(pos.yz,N.yz,.13*idle);
    spin(pos.xy,N.xy,(.07+.04*cos(1.9*t))*idle);
    pos.x-=.05*b;
    pos.y+=.02*sway*idle+.04;
    pos*=.9+.1*b;
  `,
  herocard:`
    if(part==6.){
      float q=smoothstep(.55,.98,b);
      spin(pos.xy,N.xy,1.1*(1.-q));
      pos.xy*=1.05*q;
      pos.z-=.62;
    }else{
      if(part>0.){
        // The stars of the card light up in a row.
        float q=smoothstep(.45+.08*part,.6+.08*part,b);
        vec2 c=vec2(.528-.176*part,-.5);
        pos.xy=c+(pos.xy-c)*q*(1.+.7*sin(3.141593*q));
      }
      spin(pos.xz,N.xz,(.45+.2*sway)*idle+9.424778*b);
      spin(pos.yz,N.yz,.15*idle);
      spin(pos.xy,N.xy,(-.2+.06*cos(1.7*t))*idle);
      pos.y+=.03*sway*idle;
    }
    pos*=.9+.03*b-.05*sin(3.141593*b);
  `,
  tower:`
    if(part>=1.&&part<=3.){
      // The storeys stop one after the other and complete the number.
      float q=clamp(b*1.45-.2*(part-1.),0.,1.), way=part==2.?-1.:1.;
      q=1.-(1.-q)*(1.-q);
      spin(pos.xz,N.xz,way*(3.141593*(2.*part-1.)*q+.32*idle*sin(1.1*t+part)));
    }
    if(part>=4.){
      float side=part==4.?-1.:1.;
      hinge(pos.xz,N.xz,vec2(.17*side,.765),-1.9*side*b);
    }
    spin(pos.xz,N.xz,(.3+.16*sway)*idle);
    spin(pos.yz,N.yz,.24*idle+.05*b);
    spin(pos.xy,N.xy,(.05+.03*cos(1.7*t))*idle);
    pos.y+=.07-.03*b;
    pos*=.86+.02*b;
  `,
  anvil:`
    float blow=clamp(b*2.6,0.,1.), rise=smoothstep(.43,.98,b);
    if(part==1.){
      // Back a little, down on the plate, and up again.
      float swing=.54+.06*sway*idle+.14*sin(3.141593*min(1.,a*1.6))*(1.-step(.001,b));
      swing=mix(swing,-.02,blow*blow);
      swing=mix(swing,.54,smoothstep(.39,.6,b));
      spin(pos.xy,N.xy,-swing);
      pos+=vec3(.97,.16+.06*rise,-.02-.4*rise);
    }
    if(part==2.){
      pos*=mix(.8,1.2,rise);
      spin(pos.yz,N.yz,-1.5708+4.71239*rise);
      pos+=vec3(0.,mix(-.102,.05,rise),.62*smoothstep(0.,.45,rise));
      pos.y+=.34*sin(3.141593*rise);
    }
    if(part==3.){
      float fly=clamp((b-.36)*1.9,0.,1.);
      pos*=1.+34.*sqrt(fly);
      pos*=step(.001,fly)*(1.-smoothstep(.45,1.,fly));
      pos.y-=.1+.35*fly*fly;
    }
    if(part==0.)pos.y-=.05*exp(-40.*(b-.385)*(b-.385));
    spin(pos.xz,N.xz,(-.42+.15*sway)*idle);
    spin(pos.yz,N.yz,.27*idle+.06*b);
    spin(pos.xy,N.xy,.03*cos(1.7*t)*idle);
    pos.x+=.02*idle;
    pos.y+=.055;
    pos*=.87;
  `,
  helmet:`
    if(part==1.){
      hinge(pos.yz,N.yz,vec2(.06,0.),-1.52*b);
      pos.y+=.07*b;
    }
    if(part==2.)pos.x+=.05*sin(2.3*t+4.*pos.z)*clamp(-pos.z-.2,0.,1.);
    if(part==3.){
      pos.z+=.34*b;
      pos.xy=vec2(0.,-.12)+(pos.xy-vec2(0.,-.12))*(1.+.17*b);
    }
    spin(pos.xz,N.xz,(-.6+.17*sway)*idle);
    spin(pos.yz,N.yz,.12*idle);
    spin(pos.xy,N.xy,(.06+.04*cos(1.7*t))*idle);
    pos.x-=.03*idle;
    pos.y+=.075+.02*sway*idle-.015*b;
    pos*=.92+.04*a;
  `,
  headset:`
    if(part==1.){
      // The picture opens like on an old screen: first a line, then everything.
      pos.x*=smoothstep(.3,.6,b);
      pos.y*=max(.018,smoothstep(.6,.95,b));
    }
    spin(pos.xz,N.xz,(-.62+.17*sway)*idle);
    spin(pos.yz,N.yz,.24*idle);
    spin(pos.xy,N.xy,(.1+.05*cos(1.7*t))*idle);
    pos.xy+=vec2(.13,.03*sway-.05)*idle;
    pos.y-=.05*a;
    pos*=1.+.13*a;
  `
}
