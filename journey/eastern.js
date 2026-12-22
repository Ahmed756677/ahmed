// A compact interpretation of the Corniche. The promenade and its tower
// share an oyster, rose and sea-glass palette, with small brass fittings.
const tau = Math.PI * 2;
const ivory = 0xf3dec0, limestone = 0xd6bda0, coral = 0xb77865;
const brass = 0xc89b52, iron = 0x627b78, teal = 0x428482;
const radial = (radius, y, angle) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius];

function towerIsland(b) {
  const tx = 17.5, tz = -33;
  b.group(tx, 0, tz, 0, () => {
    b.cyl(0,-.52,0,5.4,6.9,1.3,0xbbae91,24);
    for (let i=0; i<40; i++) {
      const a = i*tau/40, r = 5.7+b.rand()*.4;
      b.rock(Math.sin(a)*r,-.42,Math.cos(a)*r,.79,.56,.81,
        [0xc9bba4,0xa99a85,0xe0c9ab,0xb7b0a3][i%4],0,a);
    }
    b.cyl(0,.12,0,5.52,5.62,.38,0xcfb398,28);
    b.cyl(0,.34,0,5.52,5.54,.12,ivory,28);
    b.cyl(0,.50,0,3.38,3.49,.24,limestone,24);
    b.cyl(0,.66,0,3.18,3.36,.12,ivory,24);
    b.cyl(0,.83,0,2.57,2.78,.25,0xe8c9a8,24);
    // Use a slight waist and run the diamond tilework with its taper.
    const shaft = [[.92,2.31],[2.05,2.10],[4.23,1.68],[7.35,1.49],
      [10.45,1.47],[12.20,1.59],[13.65,2.04],[14.8,3.09],[15.73,4.35],[16.3,4.88]];
    const radiusAt = y => {
      let i=1;
      while (i<shaft.length-1 && y>shaft[i][0]) i++;
      const [y0,r0]=shaft[i-1], [y1,r1]=shaft[i];
      return r0+(r1-r0)*(y-y0)/(y1-y0);
    };
    const shaftPoint = (y,a,pad=0) => radial(radiusAt(y)+pad,y,a);
    const tiles = 18;
    for (let i=0;i<tiles;i++) {
      const a=tau*i/tiles, e=tau*(i+1)/tiles;
      for (let j=1;j<shaft.length;j++) {
        const y0=shaft[j-1][0], y1=shaft[j][0];
        b.quad(shaftPoint(y0,a),shaftPoint(y1,a),shaftPoint(y1,e),shaftPoint(y0,e),
          [0xe1c0a6,0xe6c4ac,0xe8c9ae][i%3]);
      }
      for (let row=0;row<9;row++) {
        const y=2.27+row*1.23, phase=(row%2)*.5;
        const angle=tau*(i+.5+phase)/tiles, half=tau*.43/tiles;
        const point=(dy,da) => shaftPoint(y+dy,angle+da,.035);
        b.quad(point(-.48,0),point(-.03,-half),point(.48,0),point(.03,half),
          row%3===0 ? 0xbf8171 : 0xca9080);
        b.tri(point(-.42,0),point(-.02,-half*.85),point(.03,0),0xd69f8b);
      }
      b.beam(shaftPoint(12.46,a),shaftPoint(13.65,a),.06,ivory,5,.085);
      b.beam(shaftPoint(13.65,a),shaftPoint(14.80,a),.085,ivory,5,.12);
      b.beam(shaftPoint(14.80,a),shaftPoint(15.73,a),.12,ivory,5,.13);
    }
    // Two depressed galleries show through the scallops of the crown.
    b.cyl(0,16.92,0,4.75,4.43,1.61,0x82776a,36);
    b.cyl(0,17.99,0,4.93,4.77,.56,0x8e6d61,36);
    for (const y of [16.22,17.05,17.83]) b.cyl(0,y,0,4.84+(y-16)*.20,4.79+(y-16)*.20,.12,limestone,36);
    for (let i=0;i<36;i++) {
      const a=tau*i/36;
      b.beam(radial(4.50,16.23,a),radial(4.96,18.22,a),.054,0xebc7a5,5);
    }
    const bays = 12;
    const petal = (bay,t,h,offset=0) => radial(4.58+(h-15.59)*.41+offset,h,tau*(bay+t)/bays);
    const arch = t => 15.59+2.29*Math.sin(t*Math.PI)**.75;
    const rim = t => 19.52+.16*Math.sin(t*Math.PI)**2;
    for (let bay=0;bay<bays;bay++) {
      for (let j=0;j<8;j++) {
        const a=j/8, e=(j+1)/8, p=(t,y,n=0)=>petal(bay,t,y,n);
        b.quad(p(a,arch(a)),p(a,rim(a)),p(e,rim(e)),p(e,arch(e)),
          j===0||j===7 ? 0xf6d9b7 : 0xe9c4a5);
        b.beam(p(a,arch(a),.014),p(e,arch(e),.014),.107,ivory,6);
        b.quad(p(a,rim(a)-.15,.043),p(a,rim(a)+.05,.043),
          p(e,rim(e)+.05,.043),p(e,rim(e)-.15,.043),ivory);
        if (j>0 && j<7) {
          b.quad(p(a,arch(a)+.32,.024),p(a,rim(a)-.38,.024),
            p(e,rim(e)-.38,.024),p(e,arch(e)+.32,.024),0xce9e8d);
          const m=(a+e)*.5;
          b.tri(p(a,rim(a)-.42,.047),p(m,(rim(m)+arch(m))*.5,.047),
            p(e,rim(e)-.42,.047),j%2?0xe6bfa5:0xe0b29e);
        }
      }
      const a=tau*(bay+.5)/bays;
      if (bay%2===0) {
        const [x,y,z]=radial(5.64,17.32,a);
        b.glow(x,y,z,2.38,0xffd395,b.index);
      }
    }
    b.cyl(0,19.52,0,6.11,6.13,.20,ivory,48);
    b.cyl(0,19.66,0,5.69,6.12,.16,0xd7baa1,48);
    b.cyl(0,19.82,0,1.38,4.76,.18,0xd9b6a2,36);
    b.cyl(0,19.94,0,.66,.76,.20,0xc6a18c,16);
    b.block(0,0,10.6,10.6);
  });
  // An island causeway on piers. The open balustrade leaves water beneath it.
  const startX=6.21, startZ=-24.1, endX=14.95, endZ=-30.8;
  const dx=endX-startX, dz=endZ-startZ, len=Math.hypot(dx,dz);
  const point=(t, y, side) => [startX+dx*t+dz/len*side,y,startZ+dz*t-dx/len*side];
  b.quad(point(0,.24,-.87),point(1,.38,-.87),point(1,.38,.87),point(0,.24,.87),limestone);
  for (const side of [-.91,.91]) {
    b.beam(point(0,.17,side),point(1,.31,side),.125,0xc09d80,6);
    b.beam(point(0,1.09,side),point(1,1.23,side),.051,ivory,6);
    b.beam(point(0,.69,side),point(1,.83,side),.025,iron,5);
    for (let i=0;i<=9;i++) {
      const t=i/9;
      b.beam(point(t,.24+.14*t,side),point(t,1.1+.14*t,side),.040,ivory,6);
    }
  }
  for (const t of [.20,.56,.88]) {
    const [x,,z]=point(t,0,0);
    b.cyl(x,-.37,z,.38,.40,1.47,0xb9a38b,8);
  }
}

function highRise(b,x,z,w,d,h,kind) {
  const y=b.ground(x,z);
  b.group(x,y,z,0,()=>{
    const glass=[0x548b9d,0x598c98,0x55819a][kind];
    const pane=[0x83b3bf,0x74a7b2,0x98bfbe,0x6395a7,0x78a9b6];
    b.box(0,.58,0,w+1.24,1.30,d+1.23,limestone);
    b.box(0,h/2,0,w,h,d,glass);
    for (let face=0;face<4;face++) {
      const width=face%2?d:w, depth=face%2?w:d;
      const cols=Math.max(3,Math.floor(width/1.23)), rows=Math.max(3,Math.floor(h/1.47));
      const unitX=(width-.36)/cols, unitY=(h-1.68)/rows;
      b.group(0,0,0,face*Math.PI*.5,()=>{
        const paneZ=depth*.5+.018;
        for (let col=0;col<cols;col++) {
          const u=-width*.5+.18+col*unitX;
          for(let row=0;row<rows;row++) {
            const v=1.48+row*unitY;
            const band=(col + Math.floor(row*.54)+face)%10;
            const tint=band<3 ? pane[2] : pane[(row%6===0?3:col+face)%pane.length];
            b.quad([u,v,paneZ],[u+unitX-.070,v,paneZ],
              [u+unitX-.070,v+unitY-.125,paneZ],[u,v+unitY-.125,paneZ],tint);
            const lit=Math.abs(Math.sin(row*217.3+col*21.2+x*7+face*45));
            if(lit>.925) b.windowPane(u+(unitX-.07)*.5,v+(unitY-.125)*.5,paneZ+.017,
              unitX-.15,unitY-.22,lit>.985?0xffca78:0x9adcfa);
          }
        }
        for(const sign of [-1,1]) b.box(sign*(width*.5-.065),h*.5+.16,paneZ,
          .14,h-.40,.16,kind===1?0x8faba7:0xd9d3bf);
        if (kind===1) for(let py=3.1;py<h-.4;py+=3.1) {
          b.box(0,py,paneZ,width+.19,.14,.26,0xd3d5c3);
        }
      });
    }
    b.box(0,h+.08,0,w+.38,.24,d+.38,kind===0?0xe3d8c1:0xabc1bf);
    if (kind===0) {
      b.box(0,h+.78,.14,w*.61,1.37,d*.59,0x83a4ad);
      for(const side of [-1,1]) b.box(side*w*.32,h+1.12,.14,.16,2.03,d*.66,ivory);
      b.cyl(-w*.26,h+2.45,0,.026,.061,1.83,0x8b9693,5);
    } else if (kind===1) {
      for(let i=0;i<3;i++) b.box(0,h+.26+i*.37,0,w*(.83-i*.15),.46,d*(.85-i*.13),i%2?glass:0xb3c7c3);
    } else {
      const a=-w*.44,e=w*.44,top=h+2.63;
      b.mesh([[a,h,0],[e,h,0],[a,top,0],[a,h,-d*.39],[e,h,-d*.39],[a,top,-d*.39]],
        [[0,1,2],[3,5,4],[1,4,5,2],[0,2,5,3]],0x8faeb6);
      b.beam([a,top,0],[e,h,0],.079,ivory,5);
    }
    b.block(0,0,w+1.24,d+1.23);
  });
}

function paving(b) {
  const slabs=[0xe5d0ad,0xe0cba9,0xe8d3b2,0xdecaad,0xe5ceb0];
  const left=-4.55, right=6.18, start=-56, end=56;
  b.quad([left,.012,start],[right,.012,start],[right,.012,end],[left,.012,end],0xc7b797);
  for(let row=0;row<64;row++) {
    const z=start+row*1.75;
    for(let col=-1;col<5;col++) {
      const u=left+col*2.68+(row%2)*1.34;
      const a=Math.max(left,u+.013),e=Math.min(right,u+2.665);
      if(e<=a) continue;
      b.quad([a,.018,z+.012],[e,.018,z+.012],[e,.018,z+1.738],[a,.018,z+1.738],
        slabs[(row*7+3*col+8)%slabs.length]);
    }
  }
  for(const x of [-3.53,4.9,5.43]) {
    const w=x===4.9?.12:.056;
    b.quad([x-w,.023,start],[x+w,.023,start],[x+w,.023,end],[x-w,.023,end],x===5.43?brass:0x8caaa1);
  }
  for(let z=-53;z<56;z+=1.6) {
    b.quad([5.16,.024,z-.30],[5.35,.024,z],[5.16,.024,z+.30],[4.98,.024,z],0xb8ac8b);
  }
  // A scalloping middle rail recalls a fishing net hung out to dry.
  b.box(6.25,-.56,0,.83,1.32,116.3,0xc0a68c);
  b.box(6.21,.105,0,.91,.17,116.3,ivory);
  b.block(6.16,0,.62,116.4);
  for(let i=0;i<=38;i++) {
    const z=-57.95+i*3.05;
    if (i%3===0) {
      b.box(6.10,.53,z,.32,.79,.36,0xdbc6a5);
      b.box(6.10,.945,z,.45,.12,.49,ivory);
      b.cyl(6.10,1.047,z,.076,.097,.09,brass,8);
    } else {
      b.cyl(6.10,.59,z,.051,.066,.85,iron,7);
      b.cyl(6.10,.98,z,.079,.079,.10,brass,8);
    }
    if (i===38) break;
    const endZ=z+3.05;
    b.beam([6.10,.94,z],[6.10,.94,endZ],.057,iron,8);
    b.beam([6.10,.46,z],[6.10,.46,endZ],.035,iron,6);
    for (let j=0;j<4;j++) {
      const point=t=>[6.10,.80-.22*Math.sin(Math.PI*t),z+3.05*t];
      b.beam(point(j/4),point((j+1)/4),.025,0xa28d6b,5);
    }
    for(const dz of [.76,1.525,2.29]) b.beam([6.10,.46,z+dz],[6.10,.68,z+dz],.022,iron,5);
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
    const A=[-2.05,3.85,-2.7], B=[1.72,3.26,-2.12], C=[.71,2.95,2.92];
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
        const tint=[0xf6e2b8,0xf0d6a9,0xb8c8af,0x93b8ab,0xe9d5ad][i%5];
        if(j===5) b.tri(at(a,t),at(e,t),C,tint);
        else b.quad(at(a,t),at(e,t),at(e,u),at(a,u),tint);
      }
    }
    for(const edge of [A,B]) for(let j=0;j<6;j++)
      b.beam(at(edge,j/6),at(edge,(j+1)/6),.030,0xb19362,5);
    b.beam(A,B,.033,0xc3a779,6);
    b.shadow(0,.012,0,2.30,2.95,.16);
  });
}

function kiosk(b,x,z) {
  b.group(x,0,z,Math.PI*.5,()=>{
    b.box(0,.11,0,5.45,.22,3.65,ivory);
    b.box(0,1.51,-.07,4.70,2.69,3.00,0xdfc5a2);
    b.box(0,1.67,1.46,3.42,1.52,.12,0x47716c);
    b.box(0,1.46,1.52,3.1,.98,.08,0x56665c);
    for(const side of [-1,1]) {
      b.box(side*1.68,1.56,1.57,.24,1.46,.10,teal);
      b.box(side*2.17,1.51,1.49,.16,2.61,.14,ivory);
    }
    b.box(0,1.0,1.67,3.57,.13,.54,0x997351);
    for(let i=0;i<13;i++) {
      const a=-2.46+i*.38,e=a+.38, tint=i%3===1?0x5b9994:0xf3e2bf;
      b.quad([a,2.64,1.24],[e,2.64,1.24],[e,2.32,2.17],[a,2.32,2.17],tint);
      b.quad([a,2.32,2.17],[e,2.32,2.17],[e,2.15,2.17],[a,2.15,2.17],tint);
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

function dhow(b,x,z,yaw,k) {
  b.group(x,-.60,z,yaw,()=>{
    const p=(x,y,z)=>[x*k,y*k,z*k];
    const hull=[[-2.1,.04,.82],[-1.48,.57,.47],[-.35,.76,.40],[.96,.69,.43],[1.67,.43,.57]];
    for (const side of [-1,1]) {
      for(let i=0;i<hull.length-1;i++) {
        const [z0,w0,y0]=hull[i], [z1,w1,y1]=hull[i+1];
        const top0=p(side*w0,y0,z0),top1=p(side*w1,y1,z1);
        b.quad(top0,top1,p(side*w1*.66,-.14,z1),p(side*w0*.66,-.14,z0),i%2?0xa9754b:0xb48253);
        b.quad(top0,top1,p(0,y1-.10,z1),p(0,y0-.10,z0),0x846545);
        b.beam(top0,top1,.043*k,ivory,6);
      }
    }
    b.quad(p(-.43,.57,1.67),p(.43,.57,1.67),p(.28,-.14,1.67),p(-.28,-.14,1.67),0xb48253);
    b.beam(p(0,.35,-.29),p(0,3.31,-.42),.043*k,0x835f45,7,.027*k);
    const a=p(0,3.63,-1.1),c=p(0,1.14,1.49),foot=p(-.08,.81,-.98);
    b.beam(a,c,.034*k,0x8f6d49,6);
    const belly=p(-.34,1.78,-.17);
    b.tri(a,belly,foot,0xf3dfb5); b.tri(a,c,belly,0xeed8af); b.tri(c,foot,belly,0xf7e8c5);
    b.beam(a,p(0,.77,-1.98),.014*k,0xb79d76,4);
    b.beam(c,p(0,.56,1.60),.015*k,0xa68761,4);
  });
}

export function buildEastern(b) {
  towerIsland(b);
  paving(b);
  navigationLamp(b);
  // Glass buildings recede inland, leaving a clear horizon around the crown.
  for (const spec of [
    [-10.4,-37,5.4,6.4,12.4,0],[-14.7,-52.3,6.8,7.0,24,2],[-23,-46,7.4,8.1,17.8,1],
    [-21.5,-27.1,5.6,7.4,17.2,0],[-16.4,-14,5.5,6.2,10.8,1],[-29,-12.4,7.8,9,19.8,2],
    [-22.8,6.8,7,8.5,9.6,1],[-30.2,18,7.2,8,15.9,0],[-24,36,6.4,7,12.7,1],
  ]) highRise(b,...spec);
  kiosk(b,-10,4.7);
  sailShade(b,-6.85,16.3,false);
  sailShade(b,-6.9,-8.2,true);
  for (const [x,z] of [[4.42,17.2],[4.40,-8.0],[4.48,39.4],[4.44,-39.2],[-5.87,17.6],[-5.65,-7.5]]) bench(b,x,z);
  for(const [i,z] of [-48,-35,-22,-10,2.8,15.5,28.1,40.6,52].entries()) {
    const x=i%2?-3.81:-4.12;
    b.cyl(x,.10,z,.74,.82,.15,0xcab894,14);
    b.cyl(x,.19,z,.64,.66,.055,0x978962,14);
    b.palm(x,.18,z,6.2+(i%3)*.54);
  }
  for(const [x,z,h] of [[-12,-31,6.5],[-12.4,14.8,7.3],[-13,26.5,6.6],[-16,41,7.4],
    [-8.5,47,7.1],[-9,-47,7],[-11.4,-5.5,6.4]]) b.palm(x,0,z,h);
  for(const z of [-45,-18,12.8,43]) {
    b.group(5.80,0,z,0,()=>{
      b.cyl(0,.20,0,.14,.24,.37,ivory,10);
      b.cyl(0,1.62,0,.058,.100,2.65,iron,8);
      b.beam([0,2.87,0],[-.26,3.11,0],.056,iron,6);
      b.beam([-.26,3.11,0],[-.52,3.08,0],.041,brass,6);
      b.cyl(-.49,2.98,0,.125,.20,.14,iron,10);
      b.cyl(-.49,2.89,0,.152,.115,.068,0xf8e0aa,10);
    });
  }
  // Farther from the busy city, flower beds soften the landward edge.
  for(const z of [-41,-23,29,39]) {
    b.group(-6.7,0,z,0,()=>{
      b.box(0,.145,0,2.83,.31,3.47,limestone);
      b.box(0,.303,0,2.94,.10,3.59,ivory);
      b.box(0,.367,0,2.62,.058,3.25,0x8a8655);
      for(let n=0;n<16;n++) {
        const x=(b.rand()-.5)*2.19, pz=(b.rand()-.5)*2.8;
        b.rock(x,.45,pz,.25+b.rand()*.16,.20,.30,n%2?0x789560:0x669065,0,n);
        if(n%2===0) b.rock(x+.09,.59,pz,.14,.10,.13,n%4===0?0xdc8078:0xefbc99,0,n);
      }
      b.block(0,0,2.94,3.59);
    });
  }
  dhow(b,20.1,5.8,-.82,.79);
  dhow(b,35.5,-8.2,-1.48,1.04);
  dhow(b,37,33.5,.48,.67);
}
