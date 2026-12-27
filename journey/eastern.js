// North is local -Z. The city and the parallel park are west of the walk.
// The tower's offshore position is also the origin used by the beacon event.
const tau = Math.PI * 2;
const ivory = 0xf2e8d4, limestone = 0xd1bfa7;
const brass = 0xaa824b, iron = 0x42565a, teal = 0x477d76;
const radial = (radius, y, angle) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
const mix = (a,b,t)=>a+(b-a)*t;

function towerIsland(b) {
  const x=17.5,z=-33, gate=-25.4;
  const approach=Math.atan2(6.08-x,gate-z);
  b.group(x,0,z,0,()=>{
    // Sloping revetment, damp tide line and a continuous retaining wall.
    b.cyl(0,-.57,0,7.57,8.32,1.39,0x857866,56);
    for(let i=0;i<99;i++){
      const a=i*tau/99, size=.34+.32*b.rand();
      const [px,,pz]=radial(7.66+.31*b.rand(),0,a);
      b.rock(px,-.43-b.rand()*.14,pz,size,.75*size,.59,
        [0x857d71,0x635d53,0x988f7d,0x736d64][i%4],1,a,.45*Math.sin(i*1.72));
    }
    b.cyl(0,.112,0,7.51,7.59,.315,0xb7a187,56);
    b.cyl(0,.275,0,7.59,7.57,.084,ivory,56);
    b.cyl(0,.314,0,7.36,7.39,.037,0xcabdac,56);
    const edge=(a,h)=>radial(7.38,h,approach+a);
    for(let i=2;i<54;i++){
      const a=i*tau/56, e=(i+1)*tau/56;
      b.beam(edge(a,.32),edge(a,.94),.025,iron,4);
      b.beam(edge(a,.94),edge(e,.94),.026,0xb6b8ac,4);
      if(i%6===2)b.nightLamp(...edge(a,.45),.74);
    }
    b.beam(edge(54*tau/56,.32),edge(54*tau/56,.94),.025,iron,4);

    // Wide glazed lobby below a splayed skirt. The glass sits behind the
    // curved ribs, with a continuous shadow gap at the foot of each pier.
    const bays=16;
    // The dark travertine joint and two stair bands separate the low
    // glazed reception from the pierced skirt and concrete stem.
    b.cyl(0,.373,0,5.91,6.02,.087,0x716f61,56);
    b.cyl(0,.41,0,5.72,5.79,.085,0xd5c5b2,56);
    b.cyl(0,.40,0,5.49,5.61,.15,0xbba385,48);
    b.cyl(0,.49,0,5.22,5.40,.09,ivory,48);
    b.cyl(0,.97,0,4.69,4.8,.95,0x112c39,48);
    b.cyl(0,1.47,0,5.10,5.16,.114,0xc99c7a,48);
    b.cyl(0,1.59,0,4.92,5.15,.15,0xe2c7ae,48);
    for(let i=0;i<48;i++){
      const a=i*tau/48, p=(h,r)=>radial(r,h,a);
      b.beam(p(.53,4.86),p(1.48,4.82),.027,0xb7b7aa,4);
      if(i%3===0)b.beam(p(.53,5.1),p(1.47,4.97),.084,ivory,6,.125);
      if(i%5===2)b.group(0,0,0,a,()=>b.windowPane(0,.98,4.805,.47,.67,0xffdda9));
    }

    for(let i=0;i<16;i++) {
      b.group(0,0,0,(i+.5)*tau/16,()=>{
        const colour=[0x205267,0x21495a,0x132f3d,0x355862][i%4];
        b.box(0,.974,4.764,1.74,.896,.064,colour);
        b.box(0,.667,4.816,1.74,.046,.047,0xc3b593);
        b.box(0,1.381,4.827,1.74,.041,.058,0x7e826e);
        b.box(0,.97,4.805,.049,.907,.051,0x9a9178);
        if(i%3===0)b.windowPane(.392,.988,4.824,.63,.531,0xe9bd8d);
      });
    }

    // The real tower, its bridge and island are compressed together. Each
    // ring is sampled on the same profile used to place the diamond inlays.
    const profile=[[1.64,4.94],[1.88,4.18],[2.28,3.21],[2.76,2.52],[3.36,2.04],
      [4.07,1.79],[5.05,1.62],[6.25,1.50],[7.6,1.44],[8.6,1.425],
      [9.8,1.46],[10.9,1.57],[11.86,1.79],[12.46,2.07],[13.11,2.68],
      [13.70,3.56],[14.16,4.19],[14.86,4.66],[15.68,4.92],[16.08,4.99]];
    const radius=h=>{
      let i=1;
      while(i<profile.length-1 && profile[i][0]<h)i++;
      const [a,u]=profile[i-1], [e,v]=profile[i];
      return mix(u,v,(h-a)/(e-a));
    };
    const at=(h,a,pad=0)=>radial(radius(h)+pad,h,a);
    b.patch(0,0,64,profile.length-1,0xe5b093,(u,v)=>{
      const [h,r]=profile[Math.round(v*(profile.length-1))];
      const groove=Math.sin(bays*tau*u*.5)**2;
      return [...radial(r+.024*groove,h,tau*u),.78+.19*groove+.081*Math.cos(u*21.1)];
    });
    for(let i=0;i<bays;i++){
      const a=i*tau/bays, e=(i+1)*tau/bays;
      for(let j=0;j<7;j++){
        const y=4.23+j*1.11;
        const m=a+(e-a)*(.50+.5*(j%2)), half=(e-a)*.42;
        const p=(dy,t)=>at(y+dy,m+half*t,.043);
        const centre=at(y,m,.096);
        b.tri(p(-.431,0),p(0,1),centre,0x935e50);
        b.tri(p(0,1),p(.431,0),centre,0xae7861);
        b.tri(p(.431,0),p(0,-1),centre,0xf2ceb4);
        b.tri(p(0,-1),p(-.431,0),centre,0xc69175);
        b.quad(at(y-.19,m,.099),at(y,m+half*.43,.10),
          at(y+.19,m,.099),at(y,m-half*.43,.10),0xf3dfbe);
      }
      const border=(h,t)=>at(h,mix(a,e,t),.038);
      for(const [y,h] of [[1.67,1.88],[1.88,2.28],[2.28,2.76],[2.76,3.36],
        [11.86,12.46],[12.46,13.11],[13.11,13.70],[13.70,14.16],[14.16,14.86],[14.86,15.68]]){
        b.beam(border(y,0),border(h,0),.046+(y>12?.044:0),ivory,5);
        if(y<3.36) b.quad(border(y,.21),border(y,.79),border(h,.68),border(h,.32),0x8b584a);
        if(y>=11.86){
          // Projecting paired fins cast a narrow, deep shadow over the bowl.
          const p=(height,t,depth)=>at(height,a+(e-a)*t,.037+depth);
          const q=(v,t)=>p(v,t,.071+.172*Math.sin((v-11.86)*.748));
          for(const side of [-.081,.081]){
            b.quad(p(y,side,0),q(y,side),q(h,side),p(h,side,0),0xa2755d);
          }
          b.quad(q(y,-.081),q(y,.081),q(h,.081),q(h,-.081),0xeed6b4);
        }
      }
      for(let j=0;j<3;j++){
        const lo=11.38+j*.36, hi=lo+.275;
        b.quad(border(lo,.12),border(lo,.88),border(hi,.88),border(hi,.12),0x714e40);
      }
      for(const h of [13.15,13.52,13.9,14.28]){
        const p=(y,t)=>at(y,mix(a,e,t),.027);
        b.tri(p(h,.3),p(h,.7),p(h+.17,.5),0xbc8169);
      }
    }

    // Three stepped levels, with a recessed blue-grey glazing band under
    // the overhanging segmented lantern. Warm windows are batched for dusk.
    b.cyl(0,16.73,0,5.12,4.91,1.43,0x314147,64);
    b.cyl(0,17.81,0,5.27,5.12,.83,0x394c54,64);
    b.cyl(0,15.81,0,5.084,4.99,.139,0x794c3f,64);
    for(const h of [15.88,16.55,17.28,18.06]){
      const r=5.02+(h-15.88)*.15;
      b.cyl(0,h,0,r+.066,r+.019,.082,0xf2e7ce,64);
    }
    for(let i=0;i<64;i++){
      const a=i*tau/64,e=(i+1)*tau/64;
      const glass=(h,t)=>radial(4.99+(h-15.91)*.146,h,t);
      const shade=[0x193e55,0x446877,0x264859,0x325d72,0x122c3c][(i+Math.floor(i/8))%5];
      b.quad(glass(15.91,a),glass(15.91,e),glass(17.98,e),glass(17.98,a),shade);
      b.beam(glass(15.91,a),glass(17.98,a),.038,0x988360,5);
      if(i%5===1)b.group(0,0,0,(a+e)*.5,()=>b.windowPane(0,16.91,5.149,.39,.58,0xf7bc80,-.146));
    }
    // The arches pass below the glazing at their feet. Modelling the
    // soffit and the outer rib separately keeps a real recess in profile.
    for(let i=0;i<bays;i++){
      const petal=(t,h,pad=0)=>radial(4.49+(h-14.05)*.284+pad,h,tau*(i+t)/bays);
      const spring=t=>14.12+3.87*Math.sin(Math.PI*t)**.68;
      const lip=t=>19.67-.213*Math.sin(Math.PI*t)**2;
      const p=(u,v,off=0)=>petal(u,mix(spring(u),lip(u),v),off);
      b.patch(0,0,10,4,0xe8b18e,(u,v)=>[...p(u,v),.85+.14*v-.063*Math.cos(tau*u)]);
      b.patch(0,0,10,1,0x976e59,(u,v)=>[...p(u,0,-.22*v),.90-.3*v]);
      for(let j=0;j<10;j++){
        const a=j*.1,e=(j+1)*.1;
        b.beam(p(a,0,.056),p(e,0,.056),.082,0xfff6d8,5);
        b.quad(p(a,.9,.026),p(e,.9,.026),p(e,1,.026),p(a,1,.026),0xf1dfc9);
        if(j>0&&j<9){
          b.quad(p(a,.13,.022),p(e,.13,.022),p(e,.82,.022),p(a,.82,.022),0x965949);
          b.tri(p(a,.8,.047),p((a+e)/2,.21,.092),p(e,.8,.047),0xf4c6a3);
          b.tri(p(a,.13,.047),p((a+e)/2,.58,.091),p(e,.13,.047),0xc6896b);
        }
      }
      if(i%2===0)b.glow(...petal(.5,16.91,.10),2.07,0xffca88,b.index);
    }
    b.cyl(0,19.39,0,5.98,5.84,.13,0xc8a583,64);
    b.cyl(0,19.64,0,6.043,6.099,.124,0xf0d6af,64);
    b.cyl(0,19.719,0,5.872,6.018,.075,0x916f58,64);
    b.cyl(0,19.55,0,5.64,5.85,.18,ivory,64);
    b.cyl(0,19.79,0,3.76,5.67,.34,0xd4bfa5,64);
    b.cyl(0,20,0,1.17,3.77,.12,0xf0e3cd,48);
    b.block(0,0,14.75,14.75);
  });

  // A shallow arched span follows a curved centreline. It leaves the
  // promenade square to the quay and meets the island on a radial bearing.
  const abutment=radial(6.99,0,approach);
  const endX=x+abutment[0],endZ=z+abutment[2];
  const at=(t,side,h=0)=>{
    const u=1-t;
    const px=6.08*u*u*u+3*8.43*u*u*t+3*(endX+1.5*Math.sin(approach))*u*t*t+endX*t*t*t;
    const pz=gate*u*u*u+3*gate*u*u*t+3*(endZ+1.5*Math.cos(approach))*u*t*t+endZ*t*t*t;
    const dx=2.35*u*u+2*t*u*(endX+1.5*Math.sin(approach)-8.43)-1.5*t*t*Math.sin(approach);
    const dz=2*t*u*(endZ+1.5*Math.cos(approach)-gate)-1.5*t*t*Math.cos(approach);
    const l=Math.hypot(dx,dz);
    const y=.188+.151*t+.32*Math.sin(Math.PI*t);
    return [px+dz*side/l,y+h,pz-dx*side/l];
  };
  for(let i=0;i<16;i++){
    const a=i/16,c=(i+1)/16;
    b.quad(at(a,-1.47),at(a,1.47),at(c,1.47),at(c,-1.47),i%2?0xcec2ab:0xc8bda8);
    for(const side of [-1.44,1.44]){
      b.quad(at(a,side),at(a,side,-.25),at(c,side,-.25),at(c,side),limestone);
      b.beam(at(a,side,-.21),at(c,side,-.21),.058,iron,5);
      b.beam(at(a,side,.74),at(c,side,.74),.045,ivory,5);
      for(const y of [.24,.46])b.beam(at(a,side,y),at(c,side,y),.019,iron,4);
      if(i%2===0)b.beam(at(a,side),at(a,side,.72),.038,iron,5);
    }
  }
  for(const t of [.25,.75]){
    for(const side of [-.97,.97]){
      b.beam(at(t,side,-1.89),at(t,side,-.18),.178,0x9a8871,8);
      b.beam(at(t,side,-1.08),at(t,side,-.62),.20,0x4b5250,8);
      const pole=side<0?-1.44:1.44;
      b.beam(at(t,pole),at(t,pole,1.82),.046,iron,6);
      b.cyl(...at(t,pole,1.94),.088,.088,.24,ivory,8);
      b.nightLamp(...at(t,pole,1.94),.97);
    }
    b.beam(at(t,-1.56,-.22),at(t,1.56,-.22),.174,limestone,6);
  }
}

// Pearl-coloured apartment blocks face the sea over a shaded retail podium.
// Recessed windows on the returns keep the buildings readable from the side.
function residence(b,x,z,width,depth,levels,style){
  const bayCount=Math.round(width/3.5), floor=2.92, h=3.55+levels*floor;
  const plaster=[0xdecfb7,0xc4b198,0xc3b39c,0xe2d6c3][style];
  const trim=[0x968273,0xc6b9a6,0x726f65,0xc4b39c][style];
  const glass=[0x24383e,0x678289,0x385461,0x59777d,0x344549,0x425c66];
  const blinds=[0x3e4b4b,0x81583b,0x425559,0x665646];
  const y=b.ground(x,z);
  b.group(x,y,z,Math.PI*.5,()=>{
    const face=depth*.5;
    b.box(0,h*.5-.68,-.31,width,h+1.36,depth-.62,plaster);
    b.box(0,1.57,face-.604,width-.11,3.14,.076,0x293c40);
    b.box(0,3.11,face,width+.3,.50,2.65,trim);
    b.box(0,3.39,face,width+.36,.094,2.69,ivory);
    b.box(0,.068,face,width+.24,.19,3.6,limestone);
    b.block(0,.37,width+.2,depth+1.11);
    for(let j=0;j<=bayCount;j++){
      const m=(width-.47)*(j/bayCount-.5);
      b.box(m,1.52,face+.59,.44,2.89,.58,plaster);
      b.box(m,.36,face+.59,.48,.41,.62,trim);
      if(j!==bayCount){
        const px=m+width/bayCount*.5;
        const tint=blinds[(style+j)%blinds.length];
        b.box(px,2.53,face-.48,width/bayCount-.28,.44,.27,tint);
        b.box(px,2.28,face-.25,width/bayCount-.31,.055,.92,0xaa885d);
        b.box(px,1.22,face-.53,.059,2.21,.064,0xaeb8b5);
        if((j+style)%3===0){
          b.box(px,1.10,face-.496,width/bayCount-.38,1.87,.066,0x6d6a5e);
          for(let k=0;k<6;k++)b.box(px,.29+k*.288,face-.457,width/bayCount-.4,.043,.029,0xa59782);
        }else{
          for(const sign of [-1,1])b.box(px+sign*.113,1.183,face-.446,.045,.53,.159,0xc39555);
          const shade=(style+j)%2===0?0x87513c:0x305653;
          b.box(px,2.62,face+.15,width/bayCount-.11,.068,1.38,shade,0,.233);
          b.box(px,2.374,face+.84,width/bayCount-.113,.216,.064,shade);
        }
        if((j+style)%3)b.windowPane(px,1.20,face-.552,width/bayCount-.43,1.99,0xe2bc8a);
      }
    }
    for(let i=0;i<bayCount;i++){
      const unit=width/bayCount, cx=(i+.5)*unit-width*.5;
      const balcony=style===1?i===0:style===2?i%2===0:i===bayCount-1;
      const screen=style!==2&&i===1&&!balcony;
      const span=unit*(screen?.61:balcony?.87:.72);
      const back=face-.537;
      b.box(cx-unit*.5+.165,3.53+floor*levels*.5,face-.23,.33,floor*levels+.23,.89,plaster);
      if(style===3&&i===bayCount-1)b.box(cx+unit*.42,h*.5+.6,face-.009,.573,h+.67,.93,trim);
      for(let k=0;k<levels;k++){
        const base=3.52+k*floor, ph=balcony?2.29:1.85, top=base+2.39;
        const light=Math.sin((k+7)*8.57+i*13.017+z*2.183);
        const tone=glass[(k+style*3+i+Math.round((light+1)*2))%6];
        b.box(cx,top-ph*.5,back,span+.23,ph+.22,.21,0x343d40);
        b.box(cx,top-ph*.5,back+.121,span,ph,.045,tone);
        b.box(cx,top-ph*.5,back+.172,.054,ph,.081,0xa8a595);
        if(light<-.33&&!screen){
          const drop=ph*(.28-.39*light);
          b.box(cx,top-drop*.5,back+.162,span-.047,drop,.026,light<-.71?0xc1b094:0x998a79);
        }
        if(light>.38)b.windowPane(cx,top-ph*.5,back+.155,span-.079,ph-.07,
          light>.8?0xeeba83:0xc8d4cd);
        b.box(cx,base-.078,face-.21,unit,.24,1.18,trim);
        if(balcony){
          b.box(cx,base,face+.056,unit-.11,.16,1.5,plaster);
          b.box(cx,base+.57,face+.704,unit-.13,.95,.085,style===1?0x50636b:0x857c6d);
          if(light>.68){
            b.box(cx+.07,base+1.07,face+.61,unit*.54,.24,.34,0x885f4a);
            for(let n=0;n<3;n++)
              b.leafSpray([cx+.59*(n-1),base+1.31,face+.61],n*.79,.51,.32,-.42,.13,2,0x4b693c);
          }
          b.box(cx,base+1.07,face+.701,unit-.08,.076,.126,0xbbb6ab);
          for(const sign of [-1,1]){
            b.box(cx+sign*(unit*.5-.151),base+.55,face+.11,.129,1.11,1.31,trim);
          }
        }else if(screen){
          for(let n=0;n<8;n++){
            b.box(cx+(n-3.5)*span/7,top-ph*.5,face-.027,.094,ph+.53,.246,0x906d4d,.32);
          }
        }else{
          b.box(cx,top+.113,face-.19,span+.38,.161,1.03,plaster);
          b.box(cx,top-ph-.063,face-.24,span+.29,.116,.81,trim);
        }
      }
    }
    for(const sign of [-1,1]){
      b.box(sign*(width*.5-.13),h*.5+.12,face-.18,.31,h+.28,.96,plaster);
      for(let k=0;k<levels;k++){
        const py=4.95+k*floor;
        for(let j=0;j<3;j++){
          const gap=depth/3,pz=(j-1)*gap-.32,px=width*.5;
          const w=style===2?gap*.82:gap*.43;
          const quad=(x,y,half,tint)=>b.quad([sign*x,py-y,pz-half],[sign*x,py-y,pz+half],
            [sign*x,py+y,pz+half],[sign*x,py+y,pz-half],tint);
          quad(px+.045,1,w*.58,trim);
          quad(px+.096,.86,w*.5,glass[(k+j*3+style)%6]);
          if(style!==2)b.box(sign*(px+.072),py+.97,pz,.51,.16,w+.39,plaster);
          if(Math.sin(k*3+j*17+z)>.58)b.group(sign*(px+.116),py,pz,sign*Math.PI*.5,
            ()=>b.windowPane(0,0,0,w-.082,1.62,0xe4cd9c));
        }
      }
    }
    // Flat roofs, service screens, shaded condensers and tank housings.
    b.box(0,h+.18,0,width+.32,.38,depth+.33,plaster);
    b.box(0,h+.419,0,width+.46,.104,depth+.48,ivory);
    b.box(width*.16,h+1.43,-.43,4.96,2.16,5.17,trim);
    b.box(width*.16,h+2.52,-.43,5.12,.16,5.36,plaster);
    for(let j=0;j<3;j++){
      b.box(-width*.29,h+.99,-1.67+1.29*j,1.91,1.13,.99,0x897e6c);
      b.box(-width*.29,h+1.55,-1.67+1.29*j,1.77,.19,.82,0x55544d);
    }
    if(style%2===0){
      b.cyl(1,h+3.61,0,.019,.063,2.37,0x8c8980,5);
      b.box(1,h+4.04,0,.114,.91,.31,0xa1a299);
    }
  });
}

// A small number of parked cars give the streets a consistent scale. Roof,
// shoulder, bonnet and glazing follow the same sections of each body.
function parked(b,x,z,yaw,paint,wagon){
  b.group(x,.024,z,yaw,()=>{
    const h=wagon?1.62:1.38;
    const stations=[[-2.14,.70,.68,.45],[-1.78,.84,.82,.53],[-.84,.86,.89,.64],
      [-.13,.82,h,.67],[wagon?1.47:.92,.84,h-.017,.66],[1.68,.83,.92,.68],[2.05,.74,.77,.56]];
    for(const side of [-1,1]){
      for(let i=0;i<stations.length-1;i++){
        const point=(k,j)=>{
          const [a,w,top,base]=stations[k];
          return [side*[w-.078,w,w*.98,w*.805,0][j],[.226,base,Math.min(top-.068,.88),top-.043,top][j],a];
        };
        for(let j=0;j<4;j++){
          const windscreen=j===3&&(i===2||i===4);
          const pane=j===2&&i>=2&&i<=4;
          const color=windscreen||pane?0x243641:j===0?0x51504a:paint;
          b.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),color);
        }
      }
      for(const t of [-1.37,1.38]){
        b.cyl(.77*side,.33,t,.326,.326,.23,0x272827,12,0,0,Math.PI*.5);
        b.cyl(.896*side,.33,t,.188,.188,.035,0x908e88,10,0,0,Math.PI*.5);
      }
      b.beam([side*.82,.82,.41],[side*.66,h-.056,.41],.056,paint,5);
      b.beam([side*.82,.83,-.84],[side*.66,h-.067,-.13],.047,paint,5);
      b.box(side*.836,.727,.118,.049,.026,2.31,0xafaca6);
      b.box(side*.848,.691,.18,.044,.051,.196,0x403e38);
      b.box(side*.903,.876,-.62,.152,.073,.19,paint);
      b.cyl(side*.926,.33,1.38,.116,.116,.037,0x494f4c,9,0,0,Math.PI*.5);
      b.cyl(side*.926,.33,-1.37,.116,.116,.037,0x494f4c,9,0,0,Math.PI*.5);
      b.box(side*.49,.648,-2.147,.39,.108,.045,0xe2e1ce);
      b.box(side*.54,.673,2.061,.34,.114,.044,0x983e34);
    }
    b.box(0,.46,-2.083,1.381,.424,.124,0x3c4140);
    b.box(0,.481,1.993,1.47,.571,.142,paint);
    b.shadow(0,.012,0,1.29,2.85,.58);
    b.block(0,0,1.81,4.22);
  });
}

function boulevard(b){
  const paint=0x444540;
  b.box(-22.67,-.036,0,10.74,.117,117,paint);
  for(const x of [-28.97,-16.71]){
    b.box(x,-.081,0,1.52,.218,117,0xcebfac);
    b.box(x+(x< -20?.83:-.83),.019,0,.19,.094,117,0xb19d84);
  }
  for(let i=0;i<18;i++){
    b.box(-22.87,.026,-54.2+i*6.25,.12,.012,2.86,0xc4bda3);
    if(i%3===0)b.box(-26.02,.027,-52.8+i*6.25,.074,.012,4.28,0xd6d1bc);
  }
  for(const z of [-34,11]){
    for(let i=0;i<13;i++)b.box(-27.23+.76*i,.026,z,.341,.013,2.31,0xbebcb0);
  }
  for(const [z,paint,wagon] of [[-46,0xe5e0d6,true],[-39.2,0x8f918e,false],[-14,0xe8e6de,false],
    [5.3,0x2f414a,true],[28.6,0xded7c7,false],[35,0xbcae97,true]]){
    parked(b,-26.96,z,.025*Math.sin(z),paint,wagon);
  }
  for(const spec of [
    [-35.5,-51.45,13.1,11.55,6,2],[-35.56,-37.67,12.91,11.32,5,1],
    [-36.16,-23.86,13.83,12.22,3,3],[-36.5,-7.9,15.35,12.88,4,0],
    [-35.37,8.47,14.9,11.01,5,1],[-36.69,23.38,13.4,13.14,3,2],
    [-35.8,38.39,14.05,11.47,4,3],[-35.9,52.99,13.73,11.96,3,0],
  ])residence(b,...spec);
  // Varied long lots behind the front row. Keep the tall ends west, framing
  // the boulevard along the route rather than crossing the seaward skyline.
  for(let n=0;n<13;n++){
    const x=-51.5-(n%3)*9.23,z=-58+n*9.45,y=b.ground(x,z);
    if(n===9){ terrace(b,x,z,1.02,10,1.51); continue; }
    const h=8+(n%4)*4.58+7.1*Math.cos(n*3.9)**2;
    b.group(x,y,z,.044*Math.sin(n),()=>{
      b.box(0,.5*h-1.8,0,12,h+3.6,8.97,n%3?0xb5a484:0xd4c9b2);
      for(let j=3;j<h-.3;j+=3.12)b.box(0,j,0,12.08,1.53,9.058,0x536369);
      b.box(0,h+.21,0,12.3,.46,9.33,limestone);
      b.box(.21,h+1.28,.57,5.84,1.81,5.19,0x968676);
    });
  }
}

// Twin inlaid stone borders echo the pearl centres on the promenade.
// The split lines face one another across the plain limestone riding lane.
// All joints are horizontal geometry. They cast no artificial curb shadow.
function pearlWalk(b){
  const dark=0x45686c,blue=0x7c9b96,cream=0xf3e2bf;
  const across=(x,d,z)=>[x+d,.024,z];
  for(const sign of [-1,1]){
    const x=sign<0?-2.72:3.15;
    const p=(z,v)=>across(x,sign*v,z);
    for(const [start,stop] of [[-.226,-.194],[-.173,.173],[.194,.226]]){
      b.quad(p(-58,start),p(-58,stop),p(58,stop),p(58,start),start===-.173?0xb7a182:dark);
    }
    for(let i=-29;i<29;i++){
      const z=i*2+.16;
      if(sign>0&&i===2)continue;
      // The eye in each wave is mother-of-pearl. Both banks share vertices
      // along the crest, even at the join of two pieces of stone.
      const q=(s,v,h=.028)=>[x+sign*v,h,z+s];
      for(let j=0;j<10;j++){
        const t=j*.1,u=t+.1;
        const wave=t=>.078*Math.sin(t*tau);
        b.quad(q(t*1.68,-.161),q(t*1.68,wave(t)),q(u*1.68,wave(u)),q(u*1.68,-.161),dark);
        b.quad(q(t*1.68,wave(t)),q(t*1.68,.161),q(u*1.68,.161),q(u*1.68,wave(u)),blue);
      }
      b.quad(q(.219,.009,.032),q(.46,.138,.032),q(.763,.009,.032),q(.46,-.058,.032),cream);
      b.quad(q(.922,-.009,.032),q(1.218,-.138,.032),q(1.46,-.009,.032),q(1.218,.058,.032),cream);
    }
  }
  // Split shell medallions occur only at cross-paths and garden openings.
  for(const z of [-34.3,-18.54,.5,11.06,25.54,43.28]){
    for(const side of [-1,1]){
      const x=side===1?2.22:-1.79;
      const petal=(a,r,h)=>[x+side*r*Math.cos(a),h,z+1.12*r*Math.sin(a)];
      for(let i=0;i<16;i++){
        const a=i*tau/16,c=(i+1)*tau/16;
        b.quad(petal(a,.793,.022),petal(a,.854,.022),petal(c,.854,.022),petal(c,.793,.022),dark);
        b.quad(petal(a,.572,.022),petal(a,.753,.022),petal(c,.753,.022),petal(c,.572,.022),i%2?0xc3b398:0xaab9ab);
        const mid=(a+c)*.5;
        b.tri(petal(a,.169,.024),petal(mid,i%2?.376:.51,.024),petal(c,.169,.024),i%2?0x929887:0x617f7e);
        b.tri(petal(a,.149,.023),petal(c,.149,.023),petal(mid,0,.023),0xa98560);
      }
    }
  }
}

function paving(b) {
  const stone=[0xdcd2c1,0xdbd0bb,0xe5dcce,0xe0d4c2,0xdcccc1,0xe3d4c0];
  const strip=(left,right,lo,hi,h,tint)=>{
    b.quad([left,h,lo],[left,h,hi],[right,h,hi],[right,h,lo],tint);
  };
  // Jointed paving changes direction at the palm and seawall margins.
  // Keep the playing surface flush with a planted hoof and the net mender.
  strip(-4.61,6.14,-58,58,.008,0x887f73);
  for(let i=0;i<145;i++){
    const z=-58+i*.8;
    for(let col=-1;col<10;col++){
      const x=-4.61+1.135*(col+.5*(i%2));
      const a=Math.max(-4.61,x+.008),e=Math.min(6.19,x+1.127);
      if(e<=a)continue;
      const sample=Math.floor(76.1*Math.abs(Math.sin(i*5.97+col*.86)))%stone.length;
      strip(a,e,z+.008,z+.792,.016,stone[sample]);
    }
  }
  for(const [x,width,color] of [[-3.11,.062,0x716b5d],[-2.91,.133,0x746a62],
    [3.63,.06,0x758384],[3.74,.038,0xb29160],[4.99,.043,0xa39375],
    [5.35,.375,0x9e8c76],[5.76,.064,0x765d4c]])strip(x,x+width,-58,58,.021,color);
  for(let i=0;i<116;i++){
    const z=-58+i;
    b.quad([5.53,.024,z+.12],[5.41,.024,z+.5],[5.53,.024,z+.88],[5.65,.024,z+.5],0xdbccab);
  }
  // Salt-darkened tide line, coping and polished oval handrails. A narrow
  // controlled gate joins the island bridge and keeps the riding lane clear.
  b.box(6.25,-.56,0,.83,1.32,116.3,0xb7a58f);
  b.box(6.25,-.58,0,.86,.324,116.3,0x736955);
  b.box(6.21,.105,0,.91,.17,116.3,ivory);
  b.block(6.16,0,.62,116.4);
  const post=(z,wide)=>{
    b.cyl(6.11,.242,z,.095,.124,.112,0xa5a69c,8);
    b.cyl(6.11,.642,z,wide?.076:.044,wide?.114:.072,.851,iron,8);
    b.cyl(6.11,1.004,z,.072,.083,.101,0x969790,8);
  };
  for(const [from,to,n] of [[-58,-27.12,11],[-23.68,58,29]]){
    const span=(to-from)/n;
    for(let i=0;i<=n;i++){
      const z=from+i*span;
      const wide=i===0||i===n||i%5===0;
      post(z,wide);
      if(i===n)continue;
      const rail=(t,h,r)=>[6.11+r*4*t*(1-t),h,z+t*span];
      for(let j=0;j<4;j++)for(const [h,r,thick,tint] of [
        [1.055,.032,.052,0xb7b7aa],[.819,.128,.025,0x839391],[.611,.167,.025,iron],[.410,.097,.021,iron]]){
        b.beam(rail(j/4,h,r),rail((j+1)/4,h,r),thick,tint,5);
      }
      for(const t of [.25,.5,.75]){
        b.beam(rail(t,.41,.097),rail(t,.611,.167),.018,iron,4);
        b.beam(rail(t,.611,.167),rail(t,.819,.128),.018,iron,4);
      }
    }
  }
  for(const v of [.42,.93])b.box(6.062,v,-25.4,.072,.071,3.38,iron);
  for(let j=-7;j<=7;j++)b.box(6.056,.667,-25.4+j*.218,.03,.52,.03,iron);

  // The rescue rings hang wholly inside the footprint of the railing.
  for(const z of [-35.06,-10.7,19.8,44.23]){
    for(const side of [-1,1])b.box(6.02,.94,z+side*.129,.22,.057,.06,0x455b59);
    for(let segment=0;segment<8;segment++){
      const stripe=segment%2===0, start=Math.floor(segment/2)*.25;
      const from=start+(stripe?0:.058), sweep=stripe?.058:.192;
      b.patch(5.955,z,stripe?2:5,6,stripe?0xf6e5be:0xd95427,(u,v)=>{
        const a=tau*(from+sweep*u)+.58, t=tau*v;
        const r=.278+.066*Math.cos(t);
        return [5.955+.066*Math.sin(t),.69+r*Math.cos(a),z+r*Math.sin(a),
          .89+.13*Math.cos(t)];
      });
    }
  }
}

function bench(b,x,z) {
  b.group(x,0,z,0,()=>{
    for(const side of [-1,1]) {
      b.box(-.01,.23,side*.69,.56,.41,.16,0xc9b99c);
      b.beam([-.24,.29,side*.68],[-.33,.95,side*.68],.044,iron,6);
      b.beam([.21,.46,side*.81],[.16,.67,side*.81],.039,iron,6);
      b.beam([.16,.67,side*.81],[-.23,.67,side*.81],.039,iron,6);
    }
    for(let i=0;i<5;i++) b.box(-.23+i*.109,.47,0,.095,.061,1.82,i%2?0xb9885c:0xcb9a68);
    for(let i=0;i<3;i++) b.box(-.27-i*.018,.64+i*.116,0,.063,.093,1.80,0xb78558);
    b.shadow(0,.022,0,.44,1.05,.26);
    b.block(0,0,.62,1.89);
  });
}

function sailShade(b,x,z,flip) {
  b.group(x,0,z,flip?Math.PI:0,()=>{
    const A=[-2.05,4.58,-2.7], B=[1.72,4.13,-2.12], C=[.71,3.86,2.92];
    for(const [px,y,pz] of [A,B,C]) {
      b.cyl(px,y*.51,pz,.064,.099,y*1.02,0x8e8371,8);
      b.cyl(px,.14,pz,.16,.21,.28,limestone,8);
      b.block(px,pz,.19,.19);
    }
    const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
    const at=(side,t)=>{
      const v=lerp(side,C,t);
      v[1]-=.48*Math.sin(Math.PI*t);
      return v;
    };
    for(let i=0;i<10;i++) {
      const a=lerp(A,B,i/10),e=lerp(A,B,(i+1)/10);
      for(let j=0;j<6;j++) {
        const t=j/6,u=(j+1)/6;
        const tint=[0xefe4ca,0xe9dec2,0xf3e7d0,0xefe3c7,0xeae0c8][i%5];
        if(j===5) b.tri(at(a,t),at(e,t),C,tint);
        else b.quad(at(a,t),at(e,t),at(e,u),at(a,u),tint);
      }
    }
    for(const edge of [A,B]) for(let j=0;j<6;j++)
      b.beam(at(edge,j/6),at(edge,(j+1)/6),.030,0xb19362,5);
    b.beam(A,B,.033,0xc3a779,6);
    b.shadow(0,.018,0,2.30,2.95,.16);
  });
}

function kiosk(b,x,z) {
  b.group(x,0,z,Math.PI*.5,()=>{
    b.box(0,.11,0,5.45,.22,3.65,ivory);
    b.box(0,1.51,-.07,4.70,2.69,3.00,0xdfc5a2);
    b.box(0,1.67,1.46,3.42,1.52,.12,0x47716c);
    b.box(0,1.60,1.52,3.1,1.12,.08,0x293d3b);
    b.box(0,1.77,1.61,3.10,.055,.19,0x835630);
    for(let j=0;j<7;j++){
      const px=-1.26+j*.274, h=.13+.06*(j%3);
      b.cyl(px,1.796+h*.5,1.624,.071,.082,h,j%3?0xaa7047:0xdac698,8);
      b.cyl(px,1.81+h,1.624,.067,.079,.037,brass,8);
    }
    // Shuttered side door facing the approach, with a glazed transom.
    b.box(-2.37,1.29,-.45,.08,2.17,1.23,0x573f31);
    b.box(-2.42,1.12,-.45,.062,1.83,1.02,0x286062);
    b.box(-2.43,2.18,-.45,.049,.214,1.05,0x344748);
    b.windowPane(.89,1.95,1.58,.82,.28,0xffc689);
    for(const sign of [-1,1]){
      b.box(-2.47,1.13,-.45+sign*.45,.048,1.72,.068,0x738779);
      b.box(-2.47,2.18,-.45+sign*.18,.058,.224,.027,0xc8a46a);
      b.box(-2.49,1.12,-.45+sign*.081,.052,.182,.028,brass);
      b.box(-2.45,1.29,-.45+sign*.63,.21,2.24,.085,0xc8a581);
    }
    for(let k=0;k<9;k++)b.box(-2.476,1.307+.075*k,-.45,.052,.055,.84,0x497d76,0,0,.23);
    for(const y of [.43,1.20,1.98])b.box(-2.49,y,-.45,.046,.074,.93,0x668b7b);
    for(const y of [.48,2.56])b.box(-2.39,y,-.04,.12,.094,3.08,0xc5a584);
    b.box(-2.47,2.426,-.45,.35,.081,1.57,ivory);
    b.box(-2.48,1.51,.71,.25,.07,.36,0x5a4330);
    b.cyl(-2.5,1.69,.71,.087,.112,.31,0xe1bc78,8);
    b.cyl(-2.5,1.879,.71,.041,.15,.101,0x564131,8);
    b.nightLamp(-2.59,1.68,.71,.95);
    for(const side of [-1,1]) {
      b.box(side*1.68,1.56,1.57,.24,1.46,.10,teal);
      b.box(side*2.17,1.51,1.49,.16,2.61,.14,ivory);
      b.beam([side*2.18,1.95,1.55],[side*2.18,2.31,2.16],.024,brass,5);
      b.box(side*1.59,.70,1.51,.091,.54,.156,0x6d4b34);
    }
    b.box(0,1.0,1.67,3.57,.13,.54,0x997351);
    b.box(0,.94,1.92,3.59,.063,.052,0x613f2a);
    b.beam([-2.46,2.30,2.16],[2.48,2.30,2.16],.031,0x896b46,6);
    for(let i=0;i<13;i++) {
      const a=-2.46+i*.38,e=a+.38, tint=i%3===1?0x5b9994:0xf3e2bf;
      b.patch(a,1.67,2,3,tint,(u,v)=>[
        a+.38*u,2.65-v*.33-(.053+.021*Math.sin(u*Math.PI))*Math.sin(v*Math.PI),1.24+.93*v,
        .93+.079*Math.sin(u*Math.PI)+.03*Math.sin(i*31.2)
      ]);
      b.patch(a,2.17,4,1,tint,(u,v)=>[
        a+.38*u,2.32-v*(.127+.048*Math.sin(u*Math.PI)),2.17+.013*v*Math.sin(u*tau),.88+.1*v
      ]);
    }
    b.box(0,2.98,-.07,5.12,.23,3.39,ivory);
    b.box(0,3.14,-.07,4.75,.13,3.04,teal);
    for(const [px,r,h,paint] of [[-.95,.12,.28,brass],[-.56,.079,.14,ivory],[-.33,.079,.14,ivory],[.83,.12,.34,0xc38958]]) {
      b.cyl(px,1.07+h*.5,1.66,r*.72,r,h,paint,8);
      if(h>.20) b.cyl(px,1.07+h+.025,1.66,r*.26,r*.81,.063,brass,8);
    }
    b.block(0,0,5.27,3.5);
  });
}

function navigationLamp(b) {
  b.group(2.25,.024,5,0,()=>{
    // A compass rose in the pavement directs the eye from the pearl lamp
    // out towards the full-size beacon on its island.
    b.cyl(0,.008,0,1.10,1.10,.012,0xb39d79,32);
    b.cyl(0,.018,0,1.04,1.04,.013,0xc4d0b8,32);
    for(let i=0;i<16;i++) {
      const a=tau*i/16, len=i%2?.68:.96;
      b.tri(radial(.32,.030,a-.24),radial(len,.030,a),radial(.37,.030,a),
        i%2?0xb39b74:0x668b83);
      b.tri(radial(.37,.030,a),radial(len,.030,a),radial(.32,.030,a+.24),0xdac39a);
    }
    b.cyl(0,.104,0,.39,.47,.15,limestone,12);
    b.cyl(0,.47,0,.23,.31,.62,0x53837b,12);
    b.cyl(0,.81,0,.35,.22,.16,brass,12);
    b.cyl(0,.91,0,.27,.35,.08,ivory,16);
    b.cyl(0,.99,0,.16,.19,.10,0x976e41,10);
    b.rock(0,1.21,0,.193,.212,.193,0xffdf9a,2);
    for(const a of [0,tau/3,2*tau/3]) {
      b.beam(radial(.195,1.035,a),radial(.203,1.22,a),.019,brass,5);
      b.beam(radial(.203,1.22,a),radial(.115,1.375,a),.020,brass,5);
    }
    b.cyl(0,1.393,0,.052,.131,.065,brass,10);
    b.glow(0,1.22,.19,1.04,0xffd28a,b.index);
    b.block(0,0,.66,.66);
  });
}

export function dhow(b,x,z,yaw,k) {
  b.group(x,-.60,z,yaw,()=>{
    const p=(x,y,z)=>[x*k,y*k,z*k];
    const hull=[[-2.1,.04,.82],[-1.48,.57,.47],[-.35,.76,.40],[.96,.69,.43],[1.67,.43,.57]];
    const hullPaint=x>30?0x874327:0x684534;
    for (const side of [-1,1]) {
      for(let i=0;i<hull.length-1;i++) {
        const [z0,w0,y0]=hull[i], [z1,w1,y1]=hull[i+1];
        const top0=p(side*w0,y0,z0),top1=p(side*w1,y1,z1);
        const plank=(w,y,z,t)=>p(side*w*(1-.23*t*t),y*(1-t)-.15*t,z);
        for(let j=0;j<4;j++){
          const a=j*.25,e=(j+1)*.25;
          b.quad(plank(w0,y0,z0,a),plank(w1,y1,z1,a),plank(w1,y1,z1,e),
            plank(w0,y0,z0,e),[0x3d605a,0xad6b42,hullPaint,0x4d352a][j]);
        }
        b.quad(top0,top1,p(0,y1-.10,z1),p(0,y0-.10,z0),0x846545);
        b.beam(top0,top1,.035*k,ivory,5);
      }
      b.beam(p(0,3.16,-.41),p(side*.73,.43,.18),.012*k,0x7d6442,4);
    }
    for(const zz of [-.96,.22,.92])b.box(0,.454*k,zz*k,1.12*k,.056*k,.22*k,0xba8b5e);
    b.quad(p(-.43,.57,1.67),p(.43,.57,1.67),p(.33,-.15,1.67),p(-.33,-.15,1.67),hullPaint);
    b.beam(p(0,.35,-.29),p(0,3.31,-.42),.043*k,0x835f45,7,.027*k);
    const a=p(0,3.63,-1.1),c=p(0,1.14,1.49),foot=p(-.08,.81,-.98);
    b.beam(a,c,.034*k,0x8f6d49,6);
    // Force the cloth back to the straight yard and the two clews. A small
    // roach on its trailing edge helps distinguish the boats from each other.
    const thrust=.41+.09*Math.sin(x);
    b.patch(0,0,8,6,x>30?0xf2ddb9:0xe4c89a,(u,v)=>{
      const l=1-v, along=t=>a[t]*(1-u)+c[t]*u;
      const belly=4*v*l*Math.sin(Math.PI*u);
      const seam=.031*Math.cos(8*Math.PI*u);
      return [l*along(0)+foot[0]*v-k*(thrust*belly+.27*u*v*l),
        l*along(1)+foot[1]*v-.11*k*u*v*l,l*along(2)+foot[2]*v,
        .84+.17*belly+seam+.095*u];
    });
    b.beam(a,foot,.015*k,0xb39761,4);
    b.beam(foot,p(0,.45,-1.31),.017*k,0x9d8462,4);
    b.beam(a,p(0,.77,-1.98),.014*k,0xb79d76,4);
    b.beam(c,p(0,.56,1.60),.015*k,0xa68761,4);
  });
}
// A continuous park separates the open Corniche from the road. Paths cross
// the lawn to the old diving weights, the kiosk and the two pearl stations.
function palmPark(b){
  const turf=(x0,x1,z0,z1,base)=>{
    const radius=Math.min(1.14,(x1-x0)*.44);
    const points=[];
    for(const [x,z,k] of [[x1-radius,z1-radius,0],[x0+radius,z1-radius,1],
      [x0+radius,z0+radius,2],[x1-radius,z0+radius,3]]){
      for(let j=0;j<6;j++){
        const a=(k+j/5)*Math.PI*.5;
        points.push([x+radius*Math.cos(a),.028,z+radius*Math.sin(a)]);
      }
    }
    const center=[(x0+x1)*.5,.029,(z0+z1)*.5];
    const inset=p=>[mix(p[0],center[0],.034),.031,mix(p[2],center[2],.014)];
    for(let i=0;i<points.length;i++){
      const a=points[i],e=points[(i+1)%points.length], u=inset(a),v=inset(e);
      b.quad(a,e,v,u,0xcfc1a2);
      b.tri(u,v,center,base);
    }
  };
  b.box(-10.38,-.07,0,11.59,.149,116,0xc9b99e);
  for(const [a,e] of [[-57,-35.7],[-32.9,-19.8],[-17.41,-.3],[1.55,9.67],[12.21,23.45],[27.6,42],[44.3,57]]){
    turf(-15.74,-11.92,a,e,0x637041);
    if(e<0||a>12)turf(-10.37,-8.57,a,e,0x6e783e);
    const side=a<0?-14.48:-14.24;
    for(let j=0;j<14;j++){
      const x=side+.66*Math.sin(j*9.83+e), z=mix(a+.55,e-.58,j/13);
      const h=.169+b.rand()*.28;
      b.grass(x,.025,z,h,0x6d853b);
      if(j%3===0)b.leafSpray([x+.26,h*.66,z],j*.91,h,h*.72,-.44,.18,2,0x56703d);
    }
  }
  // Tall clipped palms alternate with lower, younger plantings inland.
  for(const [n,z] of [-53,-43.36,-32.2,-22.74,-12.15,-2.61,7.6,16.35,28.1,40.61,52.6].entries()){
    const x=n%2?-3.93:-4.14;
    b.cyl(x,.084,z,.798,.871,.139,0xb2a38b,20);
    b.cyl(x,.162,z,.723,.783,.067,ivory,20);
    b.cyl(x,.198,z,.669,.679,.023,0x74684b,20);
    b.palm(x,.195,z,6.05+.86*Math.sin(n*8.1)+.29*(n%3));
    for(let j=0;j<7;j++){
      const a=j*tau/7;
      b.grass(x+.48*Math.cos(a),.21,z+.48*Math.sin(a),.11+.091*b.rand(),0x697a39);
    }
  }
  for(const [x,z,h] of [[-13.63,-53.8,6.4],[-13.25,-40.8,6.7],[-13.96,-31.26,5.31],[-14.24,-22.7,7.32],
    [-12.96,-12.54,7.1],[-13.96,-3.01,6.2],[-13.51,6.67,8.2],[-13.9,15.3,7.03],[-13.8,31.87,6.58],
    [-13.82,39.25,6.2],[-13.62,46.3,7.03],[-13.41,54.31,6.19],[-9.57,-49.36,5.9],[-9.5,44.97,7.02]]){
    b.palm(x,.029,z,h);
  }
  for(const z of [-41,-23,29,39]){
    b.group(-6.72,0,z,0,()=>{
      b.box(0,.14,0,2.44,.28,3.45,limestone);
      b.box(0,.31,0,2.56,.074,3.56,ivory);
      b.box(0,.351,0,2.31,.044,3.26,0x786647);
      for(let j=0;j<26;j++){
        const x=(b.rand()-.5)*1.86, pz=(b.rand()-.5)*2.83;
        const h=.16+.29*b.rand();
        b.grass(x,.351,pz,h,0x788441);
        b.leafSpray([x,.355+h*.51,pz],j*1.28,.29,h*.72,-.31,.08,2,0x526c3c);
        if(j%3===0)b.leafSpray([x,.355+h,pz],j*.7,.193,.126,-.49,.08,1,j%2?0xbb5245:0xc06168);
      }
      b.block(0,0,2.56,3.56);
    });
  }
  // Slim park lights over the walk, taller light standards at the kerb.
  for(const [i,z] of [-51,-36,-20,-4.5,10,25,40.8,54].entries()){
    const x=-5.26;
    b.group(x,0,z,0,()=>{
      b.cyl(0,.16,0,.116,.176,.276,0x736957,8);
      b.cyl(0,1.96,0,.041,.081,3.48,iron,8);
      b.beam([0,3.48,0],[.31,3.85,0],.049,iron,6);
      b.beam([.31,3.85,0],[.92,3.91,0],.045,iron,6);
      b.box(.864,3.874,0,.58,.066,.227,iron,0,0,.057);
      b.box(.883,3.83,0,.438,.029,.173,0xf6dfac);
      b.nightLamp(.86,3.78,0,1.49);
      b.block(0,0,.24,.24);
    });
    if(i%2===0){
      b.cyl(-17.03,3.14,z,.067,.105,6.27,0x797b76,8);
      b.beam([-17.03,6.23,z],[-18.27,6.69,z],.072,0x797b76);
      b.box(-18.62,6.67,z,1.11,.16,.24,iron);
      b.nightLamp(-18.62,6.57,z,1.73);
      b.block(-17.03,z,.24,.24);
    }
  }
}

function seawall(b) {
  // Rip-rap and a low wave-break taper away from each end of the walk.
  // Keep the water between the fisherman, his skiff and the signal clear.
  for(const dir of [-1,1]){
    for(let i=0;i<45;i++){
      const t=i/44, x=6.91+26*t, z=dir*(56.1+3.01*Math.sin(Math.PI*t));
      const y=-.61+.11*Math.sin(i*19.41);
      const k=.74+.29*Math.cos(i*7.48);
      b.rock(x,y,z,1.14*k,.76*k,1.57*k,i%3?0x908477:0x726655,1,i,.22*Math.sin(i));
      if(i%3===0)b.rock(x-.14,y-.21,z-1.05*dir,.83,.68,1,0x534e48,1,i);
    }
    b.cyl(32.73,.018,dir*56.06,.65,.86,1.48,0xb3a790,12);
    b.cyl(32.73,1.13,dir*56.06,.068,.123,1.44,iron,6);
    b.cyl(32.73,1.89,dir*56.06,.124,.107,.189,dir>0?0xe76a4d:0x559d8b,9);
    b.nightLamp(32.73,1.94,dir*56.06,1.47);
  }
  // Narrow mooring for the returning signal dhow, south of the causeway.
  for(let j=0;j<22;j++){
    const x=6.69+j*.216;
    b.box(x,.056,-20.45,.208,.13,1.52,j%3?0x88725a:0x947960);
  }
  for(const x of [7.33,9.24,11.04])for(const z of [-21.05,-19.86]){
    b.cyl(x,-.22,z,.083,.124,1.54,0x705b44,7);
    b.cyl(x,.465,z,.091,.094,.055,0xd6c4a8,7);
  }
}

// A garden café follows the last bend before the inland trail. Its open
// arcade, climbing shade and roof parapet break the long straight horizon.
function headland(b) {
  const x=-11.9,z=-61.68;
  b.group(x,b.ground(x,z),z,.052,()=>{
    b.block(0,0,10.68,8.16);
    b.box(0,1.91,-.55,10.32,6.65,6.48,0xd9c4a1);
    b.box(.34,4.36,-.47,9.69,3.37,6.13,0xbca384);
    b.box(0,1.37,2.75,9.96,2.62,.093,0x274246);
    b.box(0,2.95,.19,10.82,.246,8.47,ivory);
    b.box(0,.056,3.33,10.67,.19,2.21,0xaca48e);
    for(const px of [-4.96,-2.48,0,2.48,4.96]){
      b.box(px,1.49,3.95,.37,2.91,.372,ivory);
      b.box(px,1.42,2.87,.067,2.68,.116,0x906946);
      b.box(px,4.59,3.096,.23,3.08,.26,0xeee1cd);
    }
    for(const [k,px] of [-3.72,-1.24,1.24,3.72].entries()){
      b.box(px,4.54,2.80,2.24,2.38,.142,k%2?0x3d5354:0x6c7777);
      b.box(px,4.54,2.879,.088,2.44,.076,0xd5c7aa);
      b.windowPane(px,1.49,2.811,2.24,2.33,k===2?0xd39567:0xc59675);
      if(k%2===0)b.windowPane(px,4.55,2.882,2.15,2.25,0xf5cd93);
      for(let j=0;j<9;j++){
        b.box(px+(j-4)*.256,5.94,3.27,.109,.159,1.25,0x775540);
      }
      b.nightLamp(px,2.734,3.63,1.15);
    }
    for(const pz of [-2.61,-.39,1.83]){
      b.box(5.204,1.55,pz,.14,2.51,1.94,0x36484a);
      b.box(5.22,4.47,pz,.14,2.36,1.57,0x455a5b);
      b.box(5.29,5.77,pz,.72,.131,1.78,ivory);
      for(let i=0;i<7;i++)b.box(5.354,4.55,pz+.247*(i-3),.22,2.54,.085,0x91684b);
    }
    b.box(0,6.079,-.169,10.73,.287,7.39,ivory);
    b.box(.43,6.609,-.51,9.44,.817,5.14,0xbcac96);
    b.box(.43,7.026,-.51,9.61,.078,5.33,ivory);
    b.box(-1.54,3.559,3.871,7.32,.916,.22,0x9c8367);
  });
  for(const [x,z,h] of [[-5.9,-57.8,6.68],[3.65,-59.75,5.51],[1.16,-64.2,6.36],[-1.39,-70.71,4.46],
    [6.65,-68.69,5.8],[10.97,-67.29,4.8],[13.8,-70.03,6.09],[18.67,-67.33,5.47],[24.76,-68.92,4.33],
    [28.35,-67.41,5.3],[32.55,-69.53,4.51],[35.73,-68.7,4.79]]){
    b.palm(x,b.ground(x,z)-.17,z,h);
  }
  // Shade on the upper revetment, beyond the low breakwater.
  for(let i=0;i<16;i++){
    const x=4.65+2*i,z=-65.25-.47*Math.sin(.73*i);
    const y=b.ground(x,z);
    b.box(x,y-.2,z,2.04,.78,1.32,0x958771);
    b.box(x,y+.21,z,2.048,.093,1.56,0xc0b397);
    const h=.43+.24*Math.cos(.86*i);
    for(let k=0;k<3;k++){
      b.leafSpray([x-.69+k*.6,y+.23+.68*h,z],.17*k,.76,h,-.49,.04,2,0x566438);
    }
  }
}

// A second line of glazed apartments rises on dry land. Their curved
// balcony edges follow the headland. Even from the kiosk, the dark reveal
// under each deck separates the terrace from the neighbouring glass.
function terrace(b,x,z,scale,levels,angle){
  const y=b.ground(x,z);
  b.group(x,y,z,angle,()=>{
    const lift=2.31*scale;
    const floors=levels*lift;
    const plaster=0xe7ddc6, shadow=0x6a695c;
    b.box(0,.42,0,9.41*scale,6.8,8.2*scale,0xb8a684);
    b.box(0,3.48,0,9.59*scale,.228,8.38*scale,plaster);
    b.box(-.46*scale,3.41+floors*.5,-.82*scale,7.51*scale,floors,5.24*scale,0x455a65);
    b.box(-3.43*scale,4.1+floors*.5,-2.09*scale,2.23*scale,floors+1.15,3.37*scale,0xb8ab98);
    const curve=(a,y,s)=>[4.44*scale*s*Math.sin(a),y,scale*(4.29*Math.cos(a)*s-.53)];
    const shades=[0x406171,0x214553,0x415e68,0x637e8b,0x314652];
    for(let i=0;i<levels;i++){
      const top=3.55+(i+1)*lift;
      const radius=1-.124*(i/levels)**3;
      for(let j=0;j<12;j++){
        const a=(j-6)*.258,c=(j-5)*.258;
        const point=(t,h,r)=>curve(t,top+h,r*radius);
        const tint=shades[Math.floor(i*.35+j*.57+1.1*Math.sin((i+4)*j)+10)%5];
        b.quad(point(a,-lift,.855),point(c,-lift,.855),point(c,-.167,.855),point(a,-.167,.855),tint);
        b.quad(point(a,-.331,.852),point(c,-.331,.852),point(c,-.331,1),point(a,-.331,1),shadow);
        b.quad(point(a,-.331,1),point(c,-.331,1),point(c,-.09,1),point(a,-.09,1),plaster);
        b.quad(point(a,-.09,.854),point(c,-.09,.854),point(c,-.09,1),point(a,-.09,1),0xc5b395);
        b.quad(point(a,-lift,.973),point(c,-lift,.973),point(c,.60-lift,.973),point(a,.60-lift,.973),
          i%3===1?0x558082:0x758e8b);
        if((j+2*i)%8===1){
          // Place each night pane on the chord of its actual glass bay.
          const [px,,pz]=point(a,0,.855),[qx,,qz]=point(c,0,.855);
          b.group((px+qx)*.5,top-.54*lift,(pz+qz)*.5,Math.atan2(pz-qz,qx-px),()=>{
            b.windowPane(0,0,.016,.52,.94,0xffd6a8);
          });
        }
        if(i===levels-1){
          const cap=3.63+floors;
          b.tri([0,cap,0],point(c,.08,1),point(a,.08,1),plaster);
          b.quad(point(a,-.09,1),point(c,-.09,1),point(c,.08,1),point(a,.08,1),plaster);
        }
      }
    }
    for(const sign of [-1,1]){
      b.box(sign*4.196*scale,3.65+floors*.5,-1.98*scale,.43*scale,floors+1.23,3.56*scale,plaster);
      for(let row=0;row<levels;row++){
        b.box(sign*4.259*scale,4.43+row*lift,-1.88*scale,.434,1.016,2.48*scale,0x51636b);
      }
    }
    b.box(-.24,3.48+floors,-.52,7.94*scale,.33,6.68*scale,plaster);
    b.box(-.92,4.35+floors,-.72,4.15*scale,1.69,3.94*scale,0x948570);
    b.nightLamp(-.96,5.24+floors,-.75,1.02);
  });
}

// A low fan of shaded apartments connects the taller curved building
// back to the palm belt. Each sits on the dry side of the breakwater.
function northFront(b) {
  const plates=[0x344e59,0x4b6c7c,0x4c625c,0x223946,0x59767b];
  const walls=[0xe3cfad,0xc4ab89,0xd4cab5];
  for(const [k,[x,z,angle,w,d,levels]] of [
    [10.31,-77.5,.12,8.8,6.38,4],
    [19.42,-76.7,-.055,7.68,5.77,3],
    [29.42,-79.16,-.17,10.43,7.63,5],
    [38.44,-78.54,-.27,5.58,6.5,2],
  ].entries()){
    const y=Math.max(b.ground(x,z),b.ground(x,z-d*.44));
    const plaster=walls[k%walls.length];
    b.group(x,y,z,angle,()=>{
      b.block(0,0,w+.08,d+.19);
      b.box(0,-.37,0,w,5.21,d,plaster);
      b.box(0,1.04,.5*d,w-.38,2.11,.128,0x3a524f);
      for(let j=-2;j<=2;j++)b.box(j*w*.234,1.06,.51*d,.26,2.32,.51,plaster);
      for(let i=0;i<levels;i++){
        const top=2.32+i*2.36;
        const step=k===2&&i>2?(i-2)*1.04:0;
        const width=w-step;
        b.box(-.5*step,top+1.14,0,width,2.37,d,plaster);
        b.box(-.5*step,top,.21,width+.21,.216,d+.49,ivory);
        const suites=width>8?4:3, span=width/suites;
        for(let j=0;j<suites;j++){
          const u=-w*.5+span*(.5+j);
          b.box(u,top+1.23,d*.5,span*.82,1.71,.101,plates[(i+j*2+k)%5]);
          b.box(u,top+1.21,d*.5+.052,.05,1.64,.087,limestone);
          b.box(u,top+.53,d*.5+.38,span*.92,.64,.061,i%2?0x65706d:0x617377);
          if((3*i+j+2*k)%7===2)b.windowPane(u-.27,top+1.37,d*.5+.068,.59,.89,0xffc680);
        }
        for(const sign of [-1,1]){
          const flank=sign*width*.5-.5*step;
          b.box(flank,top+1.09,.031,.19,1.646,d*.76,0x42545e);
          for(let n=-2;n<=2;n++)b.box(flank,top+1.1,n*d*.19,.34,2.26,.19,plaster);
        }
      }
      const h=2.3+levels*2.36;
      const cap=k===2?2.08:0;
      b.box(-.5*cap,h,0,w+.4-cap,.36,d+.48,ivory);
      b.box(-1.01,h+.91,-.48,w*.42,1.62,d*.6,0x998974);
      b.box(-1.01,h+1.72,-.48,w*.43,.126,d*.62,plaster);
      b.beam([-.94,h+1.72,-.81],[-.94,h+3.18,-.81],.046,iron,5);
    });
  }
}

function cornicheBend(b){
  // The coast curves away north of the tower. Follow the sampled shelf
  // with a low stepped seawall and leave the rest of the Gulf open.
  const wall=(t,h)=>[36.03+16.32*t,h,-65.13-11.1*t*t];
  for(let i=0;i<29;i++){
    const a=i/29,c=(i+1)/29;
    const y=.637+a*.57;
    b.quad(wall(a,-1.05),wall(c,-1.05),wall(c,y),wall(a,y),i%3?0x8d826e:0x827760);
    b.beam(wall(a,y),wall(c,y),.091,ivory,5);
    const [x,,z]=wall(a,0);
    b.rock(x-.31,-.37,z+.29,.432+.26*Math.abs(Math.cos(i*7.5)),.519,.708,0x726253,0,i*1.9);
    const py=b.ground(x-1,z-2.2);
    if(py>.049)b.leafSpray([x-1,py+.35,z-2.2],i*.51,.79,.64,.17,.09,2,0x4f5e3a);
  }
  for(const [x,z] of [[40.21,-68.26],[42.84,-69.97],[46.01,-71.23],[48.25,-72.7]]){
    const y=b.ground(x,z);
    const l=3.89+.41*Math.cos(z);
    b.cyl(x,y+l*.5,z,.041,.088,l,iron,6);
    b.box(x,y+l,z,.32,.115,.32,ivory);
    b.nightLamp(x,y+l,z,1.66);
  }
  northFront(b);
  terrace(b,46.47,-79.26,.89,8,.31);
  terrace(b,-47.9,-73.18,1.035,11,-.35);
}

export function buildEastern(b) {
  towerIsland(b);
  paving(b);
  pearlWalk(b);
  navigationLamp(b);
  palmPark(b);
  boulevard(b);
  seawall(b);
  headland(b);
  cornicheBend(b);
  kiosk(b,-10,4.7);
  sailShade(b,-6.85,16.3,false);
  sailShade(b,-6.9,-8.2,true);
  for(const [x,z] of [[4.42,17.2],[4.40,-8.0],[4.48,39.4],[4.44,-39.2],[-5.87,17.6],[-5.65,-7.5]]){
    bench(b,x,z);
  }
  // The closest dhow follows the pier signal in encounters.js.
  dhow(b,35.5,-8.2,-1.48,1.04);
  dhow(b,37,33.5,.48,.67);
}
