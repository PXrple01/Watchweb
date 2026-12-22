// Centred local UV frames (x, y, width, height) for the illustration and the
// number. A reversed axis keeps a turned-over surface readable.
export const faces={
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
  circle: [[0,0,.988,.988],[0,0,-1.076,1.076]]
}

// Only the selected choreography is inserted in the vertex program. Part 0
// is the body, while other parts are animated about local axes before posing.
export const motion={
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
  `
}
