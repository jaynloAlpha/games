if(typeof module==='object'&&module.exports)require('./heritage.js');
// World metres. The drawing, navigation, roof solver and camera all share
// the same piers, openings and stair flights. +Z is the approach side.
(function(T){
  'use strict';
  const W=T.wild,{abs,min,max,hypot}=Math;
  // name of inner landmark, sanctuary offset, span, vault height, bridge axis,
  // deck height, type of structure, towers (x,z,r,overall height,profile)
  const sites=[
    ['根下书库',-9,12,25,-25,9,'grove',[[26,-49,9,58,'tree'],[-34,-48,6,41,'tree'],[29,15,6,28,'manor'],[-26,8,7,36,'manor']]],
    ['蜂后育房',10,13,22,-26,11,'wax',[[-24,-49,10,58,'comb'],[-33,-36,7,37,'comb'],[36,-45,8,45,'comb'],[23,6,6,32,'comb'],[-24,12,7,26,'comb']]],
    ['旧机车库',-13,13,20,-27,9,'rail',[[20,-49,7,43,'mill'],[36,-44,5,56,'mill'],[-33,-53,6,32,'mill'],[-32,9,6,21,'shed']]],
    ['万灯戏台',5,12,23,-27,10,'pagoda',[[-27,-43,8,52,'pagoda'],[30,-44,7,37,'pagoda'],[-34,-62,5,29,'pagoda'],[-29,13,7,25,'pagoda'],[31,9,6,32,'pagoda']]],
    ['潮汐唱诗厅',16,11,28,-23,10,'gothic',[[-24,-48,8,68,'bell'],[-39,-42,5,37,'bell'],[37,-47,5,41,'bell'],[-29,11,6,33,'bell']]],
    ['鲸骨船坞',-12,12,26,-22,8,'hull',[[33,-47,7,51,'mast'],[-34,-41,6,46,'mast'],[-28,10,6,25,'shed'],[32,11,5,40,'mast']]],
    ['巨兽心室',0,14,27,-26,10,'bone',[[-34,-48,9,42,'crag'],[32,-53,8,47,'crag'],[-26,6,6,26,'crag'],[27,9,6,34,'crag']]],
    ['织风长廊',12,12,21,-30,12,'silk',[[-31,-46,7,53,'mast'],[35,-49,6,39,'mast'],[-20,-61,6,30,'pagoda'],[-31,15,6,29,'mast'],[24,12,6,42,'mast']]],
    ['凿山工坊',-12,12,20,-26,10,'mine',[[31,-55,8,51,'derrick'],[-35,-45,7,38,'derrick'],[27,15,7,28,'crag'],[-26,10,5,22,'mill']]],
    ['火种熔堂',13,11,26,-25,9,'kiln',[[-32,-48,8,53,'mill'],[-20,-54,5,66,'mill'],[36,-52,7,46,'mill'],[26,10,5,28,'mill'],[-26,11,6,35,'mill']]],
    ['树心议事厅',-7,13,28,-25,12,'grove',[[27,-51,10,65,'tree'],[-35,-43,7,58,'tree'],[-20,9,6,31,'tree'],[28,11,7,45,'tree']]],
    ['无声王庭',0,14,29,-28,10,'idol',[[-32,-51,8,56,'idol'],[32,-51,8,52,'idol'],[-24,13,7,31,'idol'],[24,13,7,36,'idol']]],
    ['霜羽大圣堂',0,14,31,-27,11,'gothic',[[-30,-47,7,69,'spire'],[30,-47,7,59,'spire'],[-34,-63,5,42,'spire'],[34,-63,5,48,'spire'],[-29,13,6,34,'spire'],[29,13,6,43,'spire']]],
    ['山泉浴殿',8,11,19,-26,9,'bath',[[-27,-48,8,42,'pagoda'],[31,-50,7,30,'pagoda'],[-30,10,6,23,'shed'],[28,11,6,25,'pagoda']]],
    ['黄道观测厅',0,13,27,-29,11,'stars',[[-29,-51,8,55,'dome'],[30,-46,6,41,'dome'],[-31,14,5,29,'dome'],[26,10,6,35,'dome']]],
    ['水月神殿',-7,12,25,-25,9,'moon',[[-32,-45,7,49,'dome'],[27,-57,9,60,'dome'],[35,-39,5,32,'dome'],[26,10,6,28,'dome']]]
  ];
  function plan(p){
    const [name,x,r,h,z,y,style,towers]=sites[p.j];
    const hall={name,x,r,h,z,y,style,towers,front:-39,back:-65};
    // Outward shelves of the valley, in walkable terrain metres. Their
    // centre lines also place the exposed rock and scree in landscape-view.
    hall.banks=({
      1:[[-21,-6,8,10,5.1],[18,-8,6,9,3.4]],
      6:[[-21,-5,9,13,6.8],[21,-8,9,11,7.4],[-16,12,6,10,2.8],[16,16,6,9,1.9]],
      9:[[-20,-8,9,10,3.1],[19,-7,8,9,4.2]],
      11:[[-19,-6,6,13,4.6],[22,-7,9,12,5.9],[-14,8,5,9,2.1],[15,8,5,9,2.4]],
      12:[[-20,0,6,12,3.9],[19,0,5,11,3.1]],
      13:[[-20,-6,6,12,3.3],[19,-5,5,13,2.4]]
    })[p.j]||[];
    // The upper route branches off the bridge and continues *inside* the
    // vault, above one side of the nave. It shares XY with two other floors.
    const side=[-1,1,1,-1,-1,-1,1,1,-1,1,-1,-1,1,1,-1,-1][p.j];
    hall.gallery={u:x+side*(r-3.82),end:-49-p.j%4*2.8,side,w:2.06};
    const spans=hall.spans=[],posts=hall.posts=[];
    function solid(u,v,w,d,height,bottom=0){
      const b={u,v,w,d,h:height,bottom,monument:true};p.blocks.push(b);return b;
    }
    W.heritage.plan(p,hall,solid);
    if(p.j===12){
    // Vaulted gallery with a central nave, side aisles and open transepts.
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const v=hall.front-i*6.5,u=x+s*r;
        posts.push(solid(u,v,1.25,1.25,h));
        if(i!==2)posts.push(solid(u+s*5,v,1.06,1.06,h*.55));
      }
      solid(x+s*(r+2.5),-52,2.53,13.9,h*.57,h*.47);
    }
    solid(x,-52,r,14,h+4.2,h*.81);
    solid(x,-65,4,1.02,h*.73);
    solid(x,-63,3.66,1.21,1.45);
    for(const d of [-1,1]){
      solid(x+d*(r+8)*.5,-65,(r-8)*.5,1,h*.7);
      solid(x+d*6,-65,2.18,1,h*.71,5);
      for(const v of [-44,-59])solid(x+d*(r-3.82),v,.91,2.12,1.3);
      for(const v of [-42.25,-61.75])solid(x+d*(r+5),v,.49,3.22,h*.52);
    }
    // A high crossing over a lower through-route. The two stairs face the
    // first court and extend up to the bridge from the south.
    for(const u of [-30,-18,-6,6,18,30])spans.push(solid(u,z,1.26,2.62,y-.78));
    solid(0,z,33,3.12,y,y-1.19);
    const a=hall.gallery;
    solid(a.u,(a.end+z-3)*.5,a.w,(z-3-a.end)*.5,y,y-1);
    for(const s of [-1,1])solid(30*s,z+14,2.65,11,y,1).stair=true;
      for(const s of [-1,1]){
        solid(s*18.7,-3,4.93,2.46,16);
      }
      solid(0,-3,4.42,4.2,29,10);
    }
    if(p.j===6){
      for(let k=0;k<9;k++){
        const v=15-k*4.25,r=8.4+Math.sin(k*.38)*3;
        for(const s of [-1,1])solid(s*r,v,.94,.95,20+Math.sin(k*.38)*6);
      }
      for(const s of [-1,1])solid(s*5.5,-15,1.84,3.91,18);
    }
    return hall;
  }
  function stairs(p,u,v){
    if(p.j!==12)return W.heritage.level(p,u,v,0);
    const {z,y}=p.hall,t=v-z-3;
    if(abs(abs(u)-30)>2.65||t<0||t>22)return null;
    return y*(1-t/22);
  }
  // Preserve a generous walkable court around both stair feet. The
  // old wet basins and the two nearby natural pools are left open.
  function court(p,u,v){
    const low=p.j===5||p.j===8;
    let h=0;
    for(const [x,z,w,d,rise] of p.hall.banks){
      if(abs(u-x)>=w||abs(v-z)>=d)continue;
      const radius=hypot((u-x)/w,(v-z)/d);
      const t=1-T.smooth(.08,.98,radius);
      h+=rise*t*(.89+.11*Math.cos(.57*v+.32*u))+rise*.13*T.smooth(.52,.76,t);
    }
    // Keep the full width of an approach free, including half a coarse
    // terrain cell beyond the deck. Ease the cut back into the hillside.
    if(h>0)for(const route of p.hall.walks)for(const a of route.steps){
      if(a.y>0&&a.b>0)continue;
      const dx=u-a.x,dz=v-a.z,t=max(0,min(a.d,a.c*dx+a.s*dz));
      const gap=hypot(dx-a.c*t,dz-a.s*t);
      h*=T.smooth(a.w+1.12,a.w+4.8,gap);
    }
    if(p.water){
      let k=p.j===13?hypot(u/6.6,(v-1)/6.9):hypot(u/15,(v+2)/13);
      if(p.j===5)k=min(k,hypot(u/19.2,(v+6)/9.9));
      if(p.j===4||p.j===15)k=min(k,hypot((u+15)/8,(v+10)/11));
      const bay=p.j===13?0:.041*Math.sin(u*.36+.29*v)+.037*Math.cos(.21*u-.55*v);
      h-=2.43*(1-T.smooth(.7,1.04,k+.034*Math.cos(u*.79)+bay));
    }
    if(low)h-=(p.base+1.8)*(1-T.smooth(3.2,8,hypot(u-11,v+(p.j===5?35:44))));
    if(p.j===3)h-=(p.base+1.8)*(1-T.smooth(3,6,hypot(u-48,v+57)));
    if(p.j===8)h+=T.smooth(13,24,hypot(u,v))*T.smooth(4,11,abs(u))*T.smooth(29,15,abs(u))*T.smooth(-25,-15,v)*3.3;
    if(p.j===6||p.j===1||p.j===9||p.j===13)h+=T.smooth(34,51,abs(u))*(12+3*Math.cos(v*.22));
    // Ease the courtyard back into the original slope outside each portal.
    if(p.j===8&&v< -12)h*=T.smooth(-18,-12,v);
    if(h>0)for(const t of p.hall.shafts)h*=T.smooth(t.r+2,t.r+7,hypot(u-t.u,v-t.v));
    return p.base+h;
  }
  function gallery(p,u,v){
    if(p.j!==12)return false;
    const {gallery:a,z}=p.hall;
    return abs(u-a.u)<=a.w&&v>=a.end&&v<=z-2.8;
  }
  // Sweep the chase camera through this floor only. An overhead gallery
  // should not close the camera on somebody walking underneath it.
  function clearance(p,x,y,z,vx,vy,vz){
    const ix=1/(vx||1e-8),iz=1/(vz||1e-8),iy=1/(vy||1e-8);
    let stop=1;
    // Restrict the camera to the hollow octagon during the whole ascent.
    const tower=W.heritage.towerAt(p,x,z);
    if(tower&&y<tower.level+5.5){
      for(let i=0;i<8;i++){
        const nx=Math.sin(i*Math.PI/4),nz=Math.cos(i*Math.PI/4);
        const ray=vx*nx+vz*nz;
        if(ray<.001)continue;
        const d=(tower.r-.68-(x-tower.u)*nx-(z-tower.v)*nz)/ray;
        if(d>0&&d<stop)stop=d;
      }
    }
    for(const b of p.blocks){
      if(b.stair||y>b.h+.16&&y+vy>b.h+.16||y<b.bottom-.16&&y+vy<b.bottom-.16)continue;
      const dx=b.u-x,dz=b.v-z;
      const u0=(dx-b.w-.19)*ix,u1=(dx+b.w+.19)*ix;
      const v0=(dz-b.d-.19)*iz,v1=(dz+b.d+.19)*iz;
      const h0=(b.bottom-y-.16)*iy,h1=(b.h-y+.16)*iy;
      const start=max(min(u0,u1),min(v0,v1),min(h0,h1));
      const end=min(max(u0,u1),max(v0,v1),max(h0,h1));
      if(start>=0&&start<=end&&start<stop)stop=start;
    }
    return stop;
  }
  W.monuments={plan,stairs,court,gallery,clearance};
})(globalThis.Trail);
